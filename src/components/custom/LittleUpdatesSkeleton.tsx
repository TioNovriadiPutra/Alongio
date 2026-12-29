import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { colors } from "@src/styles/colors";

const SKELETON_ROWS = [0, 1, 2, 3, 4];

const LittleUpdatesSkeleton = () => {
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(1);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  useEffect(() => {
    if (reducedMotion) {
      pulse.value = 1;
      return;
    }

    pulse.value = withRepeat(
      withSequence(
        withTiming(0.55, {
          duration: 750,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(1, {
          duration: 750,
          easing: Easing.inOut(Easing.ease),
        }),
      ),
      -1,
      false,
    );
  }, [pulse, reducedMotion]);

  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading updates"
    >
      <Text style={styles.heading}>Loading updates</Text>

      {SKELETON_ROWS.map((row) => (
        <Animated.View key={row} style={[styles.card, pulseStyle]}>
          <View style={styles.badge} />

          <View style={styles.lines}>
            <View style={styles.titleBar} />
            <View style={styles.bodyBar} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
};

export default LittleUpdatesSkeleton;

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  heading: {
    fontFamily: "SpaceBold",
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.5,
    color: colors["ink"],
    marginBottom: 2,
  },
  card: {
    height: 84,
    borderRadius: 20,
    backgroundColor: colors["lavender"],
    paddingHorizontal: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors["cream"],
  },
  lines: {
    flex: 1,
    gap: 10,
  },
  titleBar: {
    width: "62%",
    height: 11,
    borderRadius: 6,
    backgroundColor: colors["cream"],
  },
  bodyBar: {
    width: "78%",
    height: 11,
    borderRadius: 6,
    backgroundColor: colors["cream"],
  },
});
