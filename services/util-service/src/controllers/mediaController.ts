import crypto from "crypto";
import { Response } from "express";
import { env } from "../config/env";
import { AuthenticatedRequest } from "../middlewares/verifyFirebaseToken";

type DeleteImageBody = {
  publicId?: unknown;
};

type CloudinaryDestroyResponse = {
  result?: string;
  error?: { message?: string };
};

type CloudinaryResourceResponse = {
  public_id?: string;
  asset_folder?: string;
};

const SAFE_PUBLIC_ID_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9/_-]{0,254}$/;
const USER_SCOPED_PREFIXES = ["alongio/diaries/", "alongio/avatars/"] as const;
const SAFE_UID_REGEX = /^[a-zA-Z0-9_-]{6,128}$/;

const signCloudinaryDestroy = (publicId: string, timestamp: number): string => {
  // Cloudinary requires signed parameters sorted alphabetically before appending the API secret.
  const payload = `invalidate=true&public_id=${publicId}&timestamp=${timestamp}${env.cloudinary.apiSecret}`;
  return crypto.createHash("sha1").update(payload).digest("hex");
};

const extractOwnerUidFromFolder = (value: string | undefined): string | null => {
  if (!value) return null;
  const normalized = value.replace(/^\/+|\/+$/g, "");
  for (const prefix of USER_SCOPED_PREFIXES) {
    if (!normalized.startsWith(prefix)) continue;
    const remainder = normalized.slice(prefix.length);
    const candidate = remainder.split("/")[0] ?? "";
    return SAFE_UID_REGEX.test(candidate) ? candidate : null;
  }
  return null;
};

const extractOwnerUidFromPublicId = (publicId: string): string | null => {
  for (const prefix of USER_SCOPED_PREFIXES) {
    if (!publicId.startsWith(prefix)) continue;
    const remainder = publicId.slice(prefix.length);
    const segments = remainder.split("/");
    if (segments.length < 2) return null;
    return SAFE_UID_REGEX.test(segments[0]) ? segments[0] : null;
  }
  return null;
};

async function fetchCloudinaryAsset(
  publicId: string,
): Promise<
  | { status: "found"; resource: CloudinaryResourceResponse }
  | { status: "not_found" }
  | { status: "error" }
> {
  const encodedPath = publicId
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const authHeader = Buffer.from(
    `${env.cloudinary.apiKey}:${env.cloudinary.apiSecret}`,
  ).toString("base64");

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/resources/image/upload/${encodedPath}`,
    {
      method: "GET",
      headers: {
        Authorization: `Basic ${authHeader}`,
      },
      signal: AbortSignal.timeout(12_000),
    },
  );

  if (response.status === 404) {
    return { status: "not_found" };
  }
  if (!response.ok) {
    return { status: "error" };
  }

  const resource = (await response.json()) as CloudinaryResourceResponse;
  return { status: "found", resource };
}

export async function deleteCloudinaryImage(
  req: AuthenticatedRequest,
  res: Response,
) {
  const requesterUid = req.user?.uid;
  if (!requesterUid) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access!",
      data: {},
    });
  }

  const body = (req.body ?? {}) as DeleteImageBody;
  const publicId =
    typeof body.publicId === "string" ? body.publicId.trim() : "";

  if (
    !publicId ||
    publicId.includes("..") ||
    !SAFE_PUBLIC_ID_REGEX.test(publicId)
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid publicId is required.",
      data: {},
    });
  }

  try {
    const assetLookup = await fetchCloudinaryAsset(publicId);
    if (assetLookup.status === "not_found") {
      return res.status(200).json({
        success: true,
        message: "Media asset already removed.",
        data: {
          publicId,
          result: "not found",
        },
      });
    }
    if (assetLookup.status === "error") {
      return res.status(502).json({
        success: false,
        message: "Failed to verify media asset.",
        data: {},
      });
    }

    const assetFolder = assetLookup.resource.asset_folder ?? "";
    const resolvedPublicId = assetLookup.resource.public_id ?? publicId;

    if (
      env.cloudinary.allowedPrefix &&
      !resolvedPublicId.startsWith(env.cloudinary.allowedPrefix) &&
      !assetFolder.startsWith(env.cloudinary.allowedPrefix)
    ) {
      return res.status(403).json({
        success: false,
        message: "Not allowed to delete this asset.",
        data: {},
      });
    }

    // Fail-closed: only the asset owner can delete diary or avatar photos.
    const ownerUid =
      extractOwnerUidFromFolder(assetFolder) ??
      extractOwnerUidFromPublicId(resolvedPublicId);

    if (!ownerUid || ownerUid !== requesterUid) {
      return res.status(403).json({
        success: false,
        message: "Not allowed to delete this asset.",
        data: {},
      });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryDestroy(publicId, timestamp);

    const formBody = new URLSearchParams({
      public_id: publicId,
      timestamp: String(timestamp),
      invalidate: "true",
      api_key: env.cloudinary.apiKey,
      signature,
    });

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/image/destroy`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formBody.toString(),
        signal: AbortSignal.timeout(12_000),
      },
    );

    const json = (await response.json()) as CloudinaryDestroyResponse;

    if (
      !response.ok ||
      (json.result !== "ok" && json.result !== "not found")
    ) {
      return res.status(502).json({
        success: false,
        message: "Failed to delete media asset.",
        data: {},
      });
    }

    return res.status(200).json({
      success: true,
      message:
        json.result === "not found"
          ? "Media asset already removed."
          : "Media asset deleted.",
      data: {
        publicId,
        result: json.result,
      },
    });
  } catch {
    return res.status(502).json({
      success: false,
      message: "Failed to delete media asset.",
      data: {},
    });
  }
}
