import { useEffect } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { useLoading } from "@src/stores/pageStore";
import BackButton from "./BackButton";
import { Image } from "expo-image";

type Props = {
  withBack?: boolean;
  onBack?: () => void;
  disabled?: boolean;
};

const AuthHeader = ({ withBack = true, onBack, disabled }: Props) => {
  const isLoading = useLoading((state) => state.show);
  const backDisabled = Boolean(disabled || isLoading);

  useEffect(() => {
    if (!backDisabled) return;
    // Block Android hardware back while an auth mutation is in flight.
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, [backDisabled]);

  return (
    <View style={styles.header}>
      {withBack && <BackButton onPress={onBack} disabled={backDisabled} />}

      <Image
        source={require("@src/assets/images/logoFull.webp")}
        style={styles.logo}
      />
    </View>
  );
};

export default AuthHeader;

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logo: {
    width: 110,
    height: 40,
  },
});
