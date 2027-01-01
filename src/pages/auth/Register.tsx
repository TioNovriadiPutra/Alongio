import { useCallback } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { colors } from "@src/styles/colors";
import {
  AuthHeader,
  Button,
  PressableScale,
  UITextInput,
} from "@src/components/shared";
import { Image } from "expo-image";
import { useNavigation } from "@react-navigation/native";
import { AuthNavigationProp } from "@src/utils/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Sms } from "iconsax-react-nativejs";
import useAuthController from "@src/controllers/authController";
import { RegisterInput } from "@src/interfaces/authInterface";
import { useLoading, useToast } from "@src/stores/pageStore";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TERMS_OF_SERVICE_URL = "https://alongio.id/terms";
const PRIVACY_POLICY_URL = "https://alongio.id/privacy";

type RegisterFormValues = RegisterInput & {
  acknowledge_privacy: boolean;
};

const Register = () => {
  const loadingState = useLoading((state) => state.show);
  const showToast = useToast((state) => state.showToast);

  const nav = useNavigation<AuthNavigationProp>();
  const insets = useSafeAreaInsets();
  const { control, handleSubmit } = useForm<RegisterFormValues>({
    defaultValues: {
      email: "",
      password: "",
      confirm_password: "",
      acknowledge_privacy: false,
    },
  });
  const password = useWatch({
    control,
    name: "password",
  });
  const { registerService } = useAuthController();

  const handleOpenExternalLink = useCallback(
    async (url: string) => {
      try {
        await Linking.openURL(url);
      } catch {
        showToast("failed", "Couldn't open link right now.");
      }
    },
    [showToast],
  );

  const onSubmit = ({
    email,
    password: userPassword,
    confirm_password,
  }: RegisterFormValues) => {
    Keyboard.dismiss();
    registerService({ email, password: userPassword, confirm_password });
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardContainer}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: Math.max(insets.top, 47),
            paddingBottom: Math.max(insets.bottom + 16, 37),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AuthHeader onBack={() => nav.replace("Greeting")} />

        <View style={styles.headingContainer}>
          <View style={styles.heading}>
            <Text style={styles.title}>Create your{"\n"}account.</Text>

            <Image
              source={require("@src/assets/images/registerStar.webp")}
              style={styles.registerStar}
              contentFit="contain"
              contentPosition="center"
            />
          </View>

          <Text style={styles.subTitle}>
            Start with an email address and password.
          </Text>
        </View>

        <View style={styles.formContainer}>
          <Controller
            control={control}
            name="email"
            rules={{
              validate: (val) => {
                const trimmed = val.trim();
                if (!trimmed) return "Email must be filled!";
                return EMAIL_REGEX.test(trimmed) || "Invalid email format!";
              },
            }}
            render={({ field, fieldState: { error } }) => (
              <UITextInput
                field={field}
                label="Email address"
                placeholder="Input your email address"
                type="email-address"
                error={error}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            rules={{
              required: "Password must be filled!",
              minLength: {
                value: 8,
                message: "Password must at least 8 characters!",
              },
            }}
            render={({ field, fieldState: { error } }) => (
              <UITextInput
                field={field}
                label="Password"
                placeholder="Create your password"
                mode="password"
                error={error}
              />
            )}
          />

          <Controller
            control={control}
            name="confirm_password"
            rules={{
              required: "Password confirmation must be filled!",
              validate: (val) =>
                val === password || "Password confirmation failed!",
            }}
            render={({ field, fieldState: { error } }) => (
              <UITextInput
                field={field}
                label="Confirm password"
                placeholder="Input your password"
                mode="password"
                error={error}
              />
            )}
          />

          <View style={styles.box}>
            <Sms size={20} color={colors["ink"]} />

            <Text style={styles.boxDesc}>
              We’ll email you a code to verify your address.
            </Text>
          </View>

          <Controller
            control={control}
            name="acknowledge_privacy"
            rules={{
              validate: (val) =>
                val || "Please agree to the Terms & Privacy Policy to continue.",
            }}
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <View style={styles.privacySection}>
                <View style={styles.privacyRow}>
                  <PressableScale
                    scaleTo={0.94}
                    haptic
                    disabled={loadingState}
                    onPress={() => onChange(!value)}
                    style={styles.checkboxHitArea}
                    accessibilityRole="checkbox"
                    accessibilityLabel="I agree to the Terms and Privacy Policy"
                    accessibilityState={{ checked: value }}
                  >
                    <View
                      style={[
                        styles.checkboxBox,
                        value && styles.checkboxBoxChecked,
                        !value && error && styles.checkboxBoxError,
                      ]}
                    >
                      {value && (
                        <View pointerEvents="none">
                          <Svg width={14} height={12} viewBox="0 0 14 12">
                            <Path
                              d="M 2 6.5 L 5.2 9.7 L 11.5 2.5"
                              fill="none"
                              stroke={colors["ink"]}
                              strokeWidth={2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </Svg>
                        </View>
                      )}
                    </View>
                  </PressableScale>

                  <View style={styles.privacyCopy}>
                    <Text
                      style={styles.privacyLabel}
                      onPress={() => {
                        if (!loadingState) onChange(!value);
                      }}
                    >
                      I agree to the{" "}
                      <Text
                        style={styles.privacyLink}
                        onPress={() =>
                          void handleOpenExternalLink(TERMS_OF_SERVICE_URL)
                        }
                        accessibilityRole="link"
                      >
                        Terms
                      </Text>
                      {" & "}
                      <Text
                        style={styles.privacyLink}
                        onPress={() =>
                          void handleOpenExternalLink(PRIVACY_POLICY_URL)
                        }
                        accessibilityRole="link"
                      >
                        Privacy Policy
                      </Text>
                      .
                    </Text>

                    <Text
                      style={styles.privacyHint}
                      onPress={() => {
                        if (!loadingState) onChange(!value);
                      }}
                    >
                      You can turn off de-identified AI personalization anytime
                      in Me → Privacy.
                    </Text>
                  </View>
                </View>

                {error?.message && (
                  <Text style={styles.privacyError}>{error.message}</Text>
                )}
              </View>
            )}
          />
        </View>

        <View style={styles.footer}>
          <Button
            label="Create account"
            disabled={loadingState}
            isLoading={loadingState}
            onPress={handleSubmit(onSubmit)}
          />

          <View style={styles.linkContainer}>
            <Text style={styles.link}>Already have an account? </Text>

            <TouchableOpacity
              disabled={loadingState}
              hitSlop={10}
              onPress={() => nav.replace("Login")}
            >
              <Text style={styles.link}>Log in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default Register;

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: colors["cream"],
  },
  container: {
    flexGrow: 1,
    backgroundColor: colors["cream"],
    paddingHorizontal: 20,
  },
  headingContainer: {
    paddingTop: 37,
    gap: 8,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontFamily: "SpaceBold",
    fontSize: 36,
    color: colors["ink"],
    lineHeight: 39,
    letterSpacing: -1.18,
  },
  registerStar: {
    width: 76,
    height: 76,
  },
  subTitle: {
    fontFamily: "DMRegular",
    fontSize: 16,
    color: colors["muted"],
    lineHeight: 22,
  },
  formContainer: {
    flex: 1,
    paddingTop: 60,
    gap: 14,
  },
  box: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 15.5,
    paddingTop: 13,
    paddingRight: 13,
    paddingBottom: 9,
    backgroundColor: colors["lavender"],
    marginTop: 6,
    borderRadius: 16,
    gap: 12.5,
  },
  boxDesc: {
    flex: 1,
    fontFamily: "DMRegular",
    fontSize: 14,
    color: colors["ink"],
    lineHeight: 19,
  },
  privacySection: {
    paddingTop: 2,
    gap: 4,
  },
  privacyRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 2,
  },
  checkboxHitArea: {
    width: 32,
    minHeight: 44,
    paddingTop: 1,
    alignItems: "flex-start",
    justifyContent: "flex-start",
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors["ink"],
    backgroundColor: colors["cream"],
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxBoxChecked: {
    backgroundColor: colors["green"],
  },
  checkboxBoxError: {
    borderColor: colors["pink"],
  },
  privacyCopy: {
    flex: 1,
    gap: 3,
  },
  privacyLabel: {
    fontFamily: "DMRegular",
    fontSize: 14,
    lineHeight: 19,
    color: colors["ink"],
  },
  privacyLink: {
    fontFamily: "DMBold",
    textDecorationLine: "underline",
    color: colors["ink"],
  },
  privacyHint: {
    fontFamily: "DMRegular",
    fontSize: 12,
    lineHeight: 17,
    color: colors["muted"],
  },
  privacyError: {
    paddingLeft: 34,
    fontFamily: "DMRegular",
    fontSize: 13,
    lineHeight: 18,
    color: colors["pink"],
  },
  footer: {
    paddingTop: 24,
    gap: 12,
  },
  linkContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
  },
  link: {
    fontFamily: "DMBold",
    fontSize: 14,
    color: colors["ink"],
  },
});
