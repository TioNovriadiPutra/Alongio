import { useEffect, useRef } from "react";
import { useNavigation } from "@react-navigation/native";
import {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  SetupProfileInput,
  VerifyOtpInput,
  VerifyResetOtpInput,
} from "@src/interfaces/authInterface";
import { UserMode } from "@src/interfaces/stateInterface";
import {
  login,
  register,
  resendOtp,
  resetPassword,
  sendResetOtp,
  setupProfile,
  setupSpace,
  verifyOtp,
  verifyResetOtp,
} from "@src/services/authService";
import { useLoading, useToast } from "@src/stores/pageStore";
import { firebaseAuth } from "@src/utils/firebase";
import { AuthNavigationProp } from "@src/utils/navigation";
import { useMutation } from "@tanstack/react-query";
import { useAuthStore } from "@src/stores/authStore";

function useAuthController() {
  const { showLoading, hideLoading } = useLoading();
  const showToast = useToast((state) => state.showToast);
  const setReady = useAuthStore((state) => state.setReady);

  const nav = useNavigation<AuthNavigationProp>();
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loginMutation = useMutation({
    mutationKey: ["login"],
    mutationFn: async (body: LoginInput) => {
      await setReady(false);
      return login(body);
    },
    onMutate: showLoading,
    onSettled: hideLoading,
    onError: (error) => {
      if (!isMountedRef.current) return;
      showToast("failed", error.message);
    },
    onSuccess: (response) => {
      if (!isMountedRef.current) return;
      if (response.data!.nextStep) {
        showToast("info", response.message);

        if (response.data!.nextStep === "VerifyEmail") {
          nav.navigate("VerifyEmail", {
            email: response.data!.email,
          });
        } else if (response.data!.nextStep === "ProfileSetup") {
          nav.navigate("ProfileSetup");
        } else if (response.data!.nextStep === "SpaceSetup") {
          nav.navigate("SpaceSetup");
        }
      } else {
        void setReady(true, firebaseAuth.currentUser?.uid ?? null);
        showToast("success", response.message);
      }
    },
  });

  const registerMutation = useMutation({
    mutationKey: ["register"],
    mutationFn: async (body: RegisterInput) => {
      await setReady(false);
      return register(body);
    },
    onMutate: showLoading,
    onSettled: hideLoading,
    onError: (error) => {
      if (!isMountedRef.current) return;
      showToast("failed", error.message);
    },
    onSuccess: (response) => {
      if (!isMountedRef.current) return;
      showToast(
        response.data!.otpSent ? "success" : "info",
        response.message,
      );
      nav.navigate("VerifyEmail", {
        email: response.data!.email,
      });
    },
  });

  const resendOtpMutation = useMutation({
    mutationKey: ["resendOtp"],
    mutationFn: () => resendOtp(),
    onMutate: showLoading,
    onSettled: hideLoading,
    onError: (error) => {
      if (!isMountedRef.current) return;
      showToast("failed", error.message);
    },
    onSuccess: (response) => {
      if (!isMountedRef.current) return;
      showToast("success", response.message);
    },
  });

  const verifyOtpMutation = useMutation({
    mutationKey: ["verifyOtp"],
    mutationFn: (body: VerifyOtpInput) => verifyOtp(body),
    onMutate: showLoading,
    onSettled: hideLoading,
    onError: (error) => {
      if (!isMountedRef.current) return;
      showToast("failed", error.message);
    },
    onSuccess: () => {
      if (!isMountedRef.current) return;
      nav.replace("EmailVerified");
    },
  });

  const setupProfileMutation = useMutation({
    mutationKey: ["setupProfile"],
    mutationFn: (body: SetupProfileInput) => setupProfile(body),
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: (response) => {
      if (!isMountedRef.current) return;
      showToast("success", response.message);
      nav.replace("SpaceSetup");
    },
    onError: (error) => {
      if (!isMountedRef.current) return;
      showToast("failed", error.message);
    },
  });

  const setupSpaceMutation = useMutation({
    mutationKey: ["setupSpace"],
    mutationFn: (body: UserMode) => setupSpace(body),
    onMutate: showLoading,
    onSettled: hideLoading,
    onSuccess: (response) => {
      if (!isMountedRef.current) return;
      void setReady(true, firebaseAuth.currentUser?.uid ?? null);
      showToast("success", response.message);
    },
    onError: (error) => {
      if (!isMountedRef.current) return;
      showToast("failed", error.message);
    },
  });

  const sendResetOtpMutation = useMutation({
    mutationKey: ["sendResetOtp"],
    mutationFn: (body: ForgotPasswordInput) => sendResetOtp(body),
    onMutate: showLoading,
    onSettled: hideLoading,
    onError: (error) => {
      if (!isMountedRef.current) return;
      showToast("failed", error.message);
    },
    onSuccess: (response) => {
      if (!isMountedRef.current) return;
      showToast("success", response.message);
      nav.navigate("CheckInbox", {
        email: response.data!.email,
      });
    },
  });

  const resendResetOtpMutation = useMutation({
    mutationKey: ["resendResetOtp"],
    mutationFn: (body: ForgotPasswordInput) => sendResetOtp(body),
    onMutate: showLoading,
    onSettled: hideLoading,
    onError: (error) => {
      if (!isMountedRef.current) return;
      showToast("failed", error.message);
    },
    onSuccess: (response) => {
      if (!isMountedRef.current) return;
      showToast("success", response.message);
    },
  });

  const verifyResetOtpMutation = useMutation({
    mutationKey: ["verifyResetOtp"],
    mutationFn: (body: VerifyResetOtpInput) => verifyResetOtp(body),
    onMutate: showLoading,
    onSettled: hideLoading,
    onError: (error) => {
      if (!isMountedRef.current) return;
      showToast("failed", error.message);
    },
    onSuccess: (response) => {
      if (!isMountedRef.current) return;
      showToast("success", response.message);
      nav.replace("ChangePassword", {
        token: response.data!.token,
      });
    },
  });

  const resetPasswordMutation = useMutation({
    mutationKey: ["resetPassword"],
    mutationFn: (body: ResetPasswordInput) => resetPassword(body),
    onMutate: showLoading,
    onSettled: hideLoading,
    onError: (error) => {
      if (!isMountedRef.current) return;
      showToast("failed", error.message);
    },
    onSuccess: (response) => {
      if (!isMountedRef.current) return;
      showToast("success", response.message);
      nav.replace("Login");
    },
  });

  const isAuthBusy = () =>
    loginMutation.isPending ||
    registerMutation.isPending ||
    resendOtpMutation.isPending ||
    verifyOtpMutation.isPending ||
    setupProfileMutation.isPending ||
    setupSpaceMutation.isPending ||
    sendResetOtpMutation.isPending ||
    resendResetOtpMutation.isPending ||
    verifyResetOtpMutation.isPending ||
    resetPasswordMutation.isPending;

  return {
    loginService: (body: LoginInput) => {
      if (isAuthBusy()) return;
      loginMutation.mutate(body);
    },
    registerService: (body: RegisterInput) => {
      if (isAuthBusy()) return;
      registerMutation.mutate(body);
    },
    resendOtpService: () => {
      if (isAuthBusy()) return;
      resendOtpMutation.mutate();
    },
    verifyOtpService: (body: VerifyOtpInput) => {
      if (isAuthBusy()) return;
      verifyOtpMutation.mutate(body);
    },
    setupProfileService: (body: SetupProfileInput) => {
      if (isAuthBusy()) return;
      setupProfileMutation.mutate(body);
    },
    setupSpaceService: (body: UserMode) => {
      if (isAuthBusy()) return;
      setupSpaceMutation.mutate(body);
    },
    sendResetOtpService: (body: ForgotPasswordInput) => {
      if (isAuthBusy()) return;
      sendResetOtpMutation.mutate(body);
    },
    resendResetOtpService: (body: ForgotPasswordInput) => {
      if (isAuthBusy()) return;
      resendResetOtpMutation.mutate(body);
    },
    verifyResetOtpService: (body: VerifyResetOtpInput) => {
      if (isAuthBusy()) return;
      verifyResetOtpMutation.mutate(body);
    },
    resetPasswordService: (body: ResetPasswordInput) => {
      if (isAuthBusy()) return;
      resetPasswordMutation.mutate(body);
    },
  };
}

export default useAuthController;
