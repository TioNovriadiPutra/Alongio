import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { LittleUpdateStateVariant } from "@src/interfaces/littleUpdateInterface";
import { colors } from "@src/styles/colors";

type LittleUpdateStateCardProps = {
  variant: LittleUpdateStateVariant;
};

type StateContent = {
  art: "envelope" | "alert" | "bell";
  title: string;
  body: string;
};

const STATE_CONTENT: Record<LittleUpdateStateVariant, StateContent> = {
  empty: {
    art: "envelope",
    title: "Nothing new for now",
    body: "Reminders and shared updates will appear here when there’s something to see.",
  },
  error: {
    art: "alert",
    title: "Couldn’t load updates",
    body: "Your inbox couldn’t open. Try again when you’re ready.",
  },
  "permission-denied": {
    art: "bell",
    title: "Device alerts are off",
    body: "You chose not to allow device alerts. Your Little Updates inbox is still here.",
  },
  "device-disabled": {
    art: "bell",
    title: "Device alerts are off",
    body: "You can still read Little Updates. Open notification preferences if you want reminders and updates on this device.",
  },
  deleted: {
    art: "alert",
    title: "This task is gone",
    body: "It may have been deleted. The rest of your updates are still here.",
  },
  inaccessible: {
    art: "alert",
    title: "This item is unavailable",
    body: "You don’t have access to this item. You can return to your other updates.",
  },
  unshared: {
    art: "alert",
    title: "Memory no longer shared",
    body: "Its details aren’t available from Little Updates. Return to the inbox to read your other updates.",
  },
};

const LittleUpdateStateCard = ({ variant }: LittleUpdateStateCardProps) => {
  const content = STATE_CONTENT[variant];

  return (
    <View style={styles.container}>
      <View style={styles.banner}>
        <View pointerEvents="none" style={styles.artWrapper}>
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 350 180"
            preserveAspectRatio="xMidYMid slice"
            accessible={false}
          >
            <Circle cx={304} cy={22} r={74} fill={colors["cream"]} />
            <Circle cx={68} cy={156} r={34} fill={colors["pink"]} />
            <Circle cx={178} cy={92} r={54} fill={colors["indigo"]} />
            <Path
              d="M105 144A54 54 0 0 1 206 144Z"
              fill={colors["yellow"]}
            />
            <Path
              d="M124 68C124 72 126 74 130 74C126 74 124 76 124 80C124 76 122 74 118 74C122 74 124 72 124 68Z"
              fill={colors["cream"]}
            />
            <Path
              d="M230 34C230 40 233 43 239 43C233 43 230 46 230 52C230 46 227 43 221 43C227 43 230 40 230 34Z"
              fill={colors["ink"]}
            />

            {content.art === "envelope" && (
              <G transform="translate(175 96) rotate(6)">
                <Rect
                  x={-48}
                  y={-31}
                  width={96}
                  height={62}
                  rx={14}
                  fill={colors["cream"]}
                  stroke={colors["ink"]}
                  strokeWidth={1.8}
                />
                <Path
                  d="M-43 -22L0 6L43 -22"
                  fill="none"
                  stroke={colors["ink"]}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path
                  d="M0 12C-4 8-12 2-12 -3.5C-12 -8.5-5 -10 0 -4.5C5 -10 12 -8.5 12 -3.5C12 2 4 8 0 12Z"
                  fill={colors["pink"]}
                  stroke={colors["ink"]}
                  strokeWidth={1.6}
                  strokeLinejoin="round"
                />
              </G>
            )}

            {content.art === "alert" && (
              <G transform="translate(175 92) rotate(7)">
                <Rect
                  x={-38}
                  y={-41}
                  width={76}
                  height={82}
                  rx={18}
                  fill={colors["cream"]}
                  stroke={colors["ink"]}
                  strokeWidth={1.8}
                />
                <Path
                  d="M0 -18V6"
                  stroke={colors["ink"]}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                />
                <Circle cx={0} cy={18} r={2.2} fill={colors["ink"]} />
                <Circle
                  cx={32}
                  cy={24}
                  r={12}
                  fill={colors["pink"]}
                  stroke={colors["ink"]}
                  strokeWidth={1.8}
                />
              </G>
            )}

            {content.art === "bell" && (
              <G transform="translate(175 92) rotate(6)">
                <Rect
                  x={-34}
                  y={-34}
                  width={68}
                  height={68}
                  rx={18}
                  fill={colors["pink"]}
                  stroke={colors["ink"]}
                  strokeWidth={1.8}
                />
                <Path
                  d="M0 -17C-8.5 -17-13 -11.2-13 -3.5V4.5L-16.5 10.5H16.5L13 4.5V-3.5C13 -11.2 8.5 -17 0 -17Z"
                  fill="none"
                  stroke={colors["ink"]}
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                />
                <Path
                  d="M-4.5 14.5C-3.5 17-1.9 18.2 0 18.2C1.9 18.2 3.5 17 4.5 14.5"
                  fill="none"
                  stroke={colors["ink"]}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
              </G>
            )}
          </Svg>
        </View>
      </View>

      <Text style={styles.title}>{content.title}</Text>
      <Text style={styles.body}>{content.body}</Text>
    </View>
  );
};

export default LittleUpdateStateCard;

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  banner: {
    width: "100%",
    height: 180,
    borderRadius: 24,
    backgroundColor: colors["lavender"],
    overflow: "hidden",
  },
  artWrapper: {
    flex: 1,
  },
  title: {
    marginTop: 4,
    fontFamily: "SpaceBold",
    fontSize: 24,
    lineHeight: 29,
    letterSpacing: -0.55,
    color: colors["ink"],
  },
  body: {
    fontFamily: "DMRegular",
    fontSize: 15,
    lineHeight: 21,
    color: colors["ink"],
  },
});
