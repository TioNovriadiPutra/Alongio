import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  signOut,
  updatePassword,
} from "@react-native-firebase/auth";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "@react-native-firebase/firestore";
import { ResType } from "@src/interfaces/responseInterface";
import {
  NotificationPreferences,
  UserMode,
} from "@src/interfaces/stateInterface";
import { deleteDiaryPhotoInBackground } from "@src/services/diaryService";
import { emitSelfLittleUpdate } from "@src/services/littleUpdateService";
import { firebaseAuth, firebaseDb } from "@src/utils/firebase";
import {
  mapChangePasswordError,
  mapError,
  successResponse,
} from "@src/utils/serviceHelper";

export type UpdateProfileInput = {
  username: string;
  profile_pic: string | null;
};

export type ChangeAccountPasswordInput = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export async function updateExperienceMode(
  mode: UserMode,
): Promise<ResType<UserMode>> {
  try {
    const user = firebaseAuth.currentUser;

    if (!user) throw { status: 401 };

    // Only update mode so partner connection (coupleId) remains untouched.
    await setDoc(
      doc(firebaseDb, "profiles", user.uid),
      {
        mode,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    return successResponse(
      mode === "personal"
        ? "Switched to Personal Mode"
        : "Switched to Couple Mode",
      mode,
    );
  } catch (error) {
    throw new Error(
      mapError(
        error,
        "Couldn't switch your experience mode. Please try again.",
      ),
    );
  }
}

export async function updateProfile(
  body: UpdateProfileInput,
  coupleId: string | null = null,
  activeInviteCode: string | null = null,
): Promise<ResType> {
  let uploadedPhotoPath: string | null = null;
  let uploadedPhotoUrl: string | null = null;

  try {
    const user = firebaseAuth.currentUser;

    if (!user) throw { status: 401 };

    const trimmedName = body.username.trim();
    if (!trimmedName) {
      throw new Error("Enter a display name to save.");
    }

    const profileRef = doc(firebaseDb, "profiles", user.uid);
    const existingSnap = await getDoc(profileRef);
    const existingData = existingSnap.exists()
      ? (existingSnap.data() as Record<string, unknown>)
      : {};
    const prevPhotoUrl =
      typeof existingData.profile_pic === "string"
        ? existingData.profile_pic
        : null;
    const prevPhotoPath =
      typeof existingData.profile_pic_path === "string"
        ? existingData.profile_pic_path
        : null;

    let nextPhotoUrl = body.profile_pic;
    let nextPhotoPath: string | null | undefined =
      body.profile_pic === null ? null : undefined;

    if (nextPhotoUrl && nextPhotoUrl.startsWith("data:")) {
      const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
      const uploadPreset =
        process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();
      if (!cloudName || !uploadPreset) {
        throw new Error("Couldn't upload your profile photo.");
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20_000);
      try {
        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              file: nextPhotoUrl,
              upload_preset: uploadPreset,
              asset_folder: `alongio/avatars/${user.uid}`,
            }),
            signal: controller.signal,
          },
        );

        const json = (await response.json().catch(() => null)) as {
          secure_url?: unknown;
          public_id?: unknown;
        } | null;
        if (!response.ok || typeof json?.secure_url !== "string") {
          throw new Error("Couldn't upload your profile photo.");
        }

        nextPhotoUrl = json.secure_url;
        uploadedPhotoUrl = json.secure_url;
        uploadedPhotoPath =
          typeof json.public_id === "string" ? json.public_id : null;
        nextPhotoPath = uploadedPhotoPath;
      } finally {
        clearTimeout(timeoutId);
      }
    }

    await setDoc(
      profileRef,
      {
        username: trimmedName,
        ...(nextPhotoUrl !== undefined ? { profile_pic: nextPhotoUrl } : {}),
        ...(nextPhotoPath !== undefined
          ? { profile_pic_path: nextPhotoPath }
          : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    // Clean up previous avatar in background when replaced or removed.
    const photoChanged =
      nextPhotoUrl !== undefined && nextPhotoUrl !== prevPhotoUrl;
    if (photoChanged && (prevPhotoPath || prevPhotoUrl)) {
      deleteDiaryPhotoInBackground(prevPhotoPath, prevPhotoUrl);
    }
    uploadedPhotoPath = null;
    uploadedPhotoUrl = null;

    if (coupleId) {
      try {
        await updateDoc(doc(firebaseDb, "couples", coupleId), {
          [`members.${user.uid}.name`]: trimmedName,
          ...(nextPhotoUrl !== undefined
            ? { [`members.${user.uid}.photo`]: nextPhotoUrl }
            : {}),
          updatedAt: serverTimestamp(),
        });
        if (__DEV__) {
          console.log("[profileService] synced profile to couple:", coupleId);
        }
      } catch (syncError) {
        // Non-blocking: couple may have just been disconnected while saving profile.
        if (__DEV__) {
          console.error(
            "[profileService] couple member sync skipped:",
            syncError,
          );
        }
      }
    }

    if (activeInviteCode) {
      try {
        await updateDoc(doc(firebaseDb, "coupleInvites", activeInviteCode), {
          inviterName: trimmedName,
          ...(nextPhotoUrl !== undefined ? { inviterPhoto: nextPhotoUrl } : {}),
          updatedAt: serverTimestamp(),
        });
      } catch (syncError) {
        // Non-blocking: invite may already be accepted, canceled, or expired.
        if (__DEV__) {
          console.error(
            "[profileService] active invite sync skipped:",
            syncError,
          );
        }
      }
    }

    if (__DEV__) {
      console.log("[profileService] updateProfile ok");
    }

    return successResponse("Your profile changes are saved.");
  } catch (error) {
    if (uploadedPhotoPath || uploadedPhotoUrl) {
      deleteDiaryPhotoInBackground(uploadedPhotoPath, uploadedPhotoUrl);
    }
    if (__DEV__) {
      console.error("[profileService] updateProfile error:", error);
    }
    if (
      error instanceof Error &&
      (error.message === "Enter a display name to save." ||
        error.message === "Couldn't upload your profile photo.")
    ) {
      throw error;
    }
    throw new Error(
      mapError(error, "Couldn't save your profile. Please try again."),
    );
  }
}

export async function changeAccountPassword(
  body: ChangeAccountPasswordInput,
): Promise<ResType> {
  try {
    const user = firebaseAuth.currentUser;

    if (!user || !user.email) throw { status: 401 };

    const credential = EmailAuthProvider.credential(
      user.email,
      body.currentPassword,
    );
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, body.newPassword);

    void emitSelfLittleUpdate({
      category: "security",
      title: "Password updated",
      body: "Your Alongio password was changed.",
      targetKind: "account",
    });

    return successResponse("Your new password is ready to use.");
  } catch (error) {
    throw new Error(mapChangePasswordError(error));
  }
}

export async function logoutAccount(): Promise<ResType> {
  try {
    await signOut(firebaseAuth);
    return successResponse("You’ve been signed out.");
  } catch (error) {
    throw new Error(
      mapError(error, "Couldn't sign out right now. Please try again."),
    );
  }
}

export async function updateNotificationPreferences(
  notifications: NotificationPreferences,
): Promise<ResType<NotificationPreferences>> {
  try {
    const user = firebaseAuth.currentUser;

    if (!user) throw { status: 401 };

    await setDoc(
      doc(firebaseDb, "profiles", user.uid),
      {
        notifications,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    return successResponse("Notification preferences updated.", notifications);
  } catch (error) {
    throw new Error(
      mapError(
        error,
        "Couldn't save your notification preferences. Please try again.",
      ),
    );
  }
}

export async function updatePersonalizeSparks(
  personalizeSparks: boolean,
): Promise<ResType<boolean>> {
  try {
    const user = firebaseAuth.currentUser;

    if (!user) throw { status: 401 };

    await setDoc(
      doc(firebaseDb, "profiles", user.uid),
      {
        personalizeSparks,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    if (__DEV__) {
      console.log("[profileService] updatePersonalizeSparks:", personalizeSparks);
    }

    return successResponse(
      "Spark personalization updated.",
      personalizeSparks,
    );
  } catch (error) {
    if (__DEV__) {
      console.error("[profileService] updatePersonalizeSparks error:", error);
    }
    throw new Error(
      mapError(
        error,
        "Couldn't save your privacy preference. Please try again.",
      ),
    );
  }
}
