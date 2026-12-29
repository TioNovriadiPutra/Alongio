import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import {
  ArrowSwapHorizontal,
  Calendar,
  Profile2User,
} from "iconsax-react-nativejs";
import { PressableScale } from "@src/components/shared";
import {
  LittleUpdateCategory,
  LittleUpdateItem,
} from "@src/interfaces/littleUpdateInterface";
import { colors } from "@src/styles/colors";

type LittleUpdateRowProps = {
  item: LittleUpdateItem;
  showQuickOptionsHint?: boolean;
  onPress: (item: LittleUpdateItem) => void;
  onOpenOptions: (item: LittleUpdateItem) => void;
};

const BADGE_BG: Record<LittleUpdateCategory, string> = {
  task: colors["yellow"],
  routine: colors["yellow"],
  growth: colors["yellow"],
  diary: colors["pink"],
  spark: colors["green"],
  partner: colors["pink"],
  security: colors["indigo"],
};

const LittleUpdateRow = ({
  item,
  showQuickOptionsHint = false,
  onPress,
  onOpenOptions,
}: LittleUpdateRowProps) => {
  const renderBadgeIcon = () => {
    switch (item.category) {
      case "task":
        return <Calendar size={22} color={colors["ink"]} />;
      case "routine":
        return <ArrowSwapHorizontal size={22} color={colors["ink"]} />;
      case "diary":
        return (
          <View pointerEvents="none">
            <Svg width={22} height={22} viewBox="0 0 22 22" accessible={false}>
              <Rect
                x={4}
                y={3}
                width={14}
                height={16}
                rx={2.5}
                fill="none"
                stroke={colors["ink"]}
                strokeWidth={1.8}
              />
              <Path
                d="M8 3.5V18.5"
                stroke={colors["ink"]}
                strokeWidth={1.8}
                strokeLinecap="round"
              />
            </Svg>
          </View>
        );
      case "spark":
        return (
          <View pointerEvents="none">
            <Svg width={22} height={22} viewBox="0 0 22 22" accessible={false}>
              <Path
                d="M11 2.5C11 7.6 13.4 11 19.5 11C13.4 11 11 14.4 11 19.5C11 14.4 8.6 11 2.5 11C8.6 11 11 7.6 11 2.5Z"
                fill={colors["ink"]}
              />
            </Svg>
          </View>
        );
      case "partner":
        return (
          <>
            <Profile2User size={22} color={colors["ink"]} />
            <View style={styles.partnerAccentDot} />
          </>
        );
      case "security":
        return (
          <View pointerEvents="none">
            <Svg width={22} height={22} viewBox="0 0 22 22" accessible={false}>
              <Path
                d="M11 2.75L17.5 5.4V10.8C17.5 14.8 14.7 17.8 11 19.25C7.3 17.8 4.5 14.8 4.5 10.8V5.4L11 2.75Z"
                fill="none"
                stroke={colors["ink"]}
                strokeWidth={1.8}
                strokeLinejoin="round"
              />
              <Path
                d="M8.3 11.1L10.2 13L14 9.2"
                fill="none"
                stroke={colors["ink"]}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </View>
        );
      case "growth":
        return (
          <View pointerEvents="none">
            <Svg width={22} height={22} viewBox="0 0 22 22" accessible={false}>
              <Path
                d="M11 17.5V9.5"
                stroke={colors["ink"]}
                strokeWidth={1.8}
                strokeLinecap="round"
              />
              <Path
                d="M11 10.5C11 7.2 8.4 5 5 5.2C5.2 8.7 7.6 11 11 10.5Z"
                fill="none"
                stroke={colors["ink"]}
                strokeWidth={1.8}
                strokeLinejoin="round"
              />
              <Path
                d="M11 10.5C11 7.2 13.6 5 17 5.2C16.8 8.7 14.4 11 11 10.5Z"
                fill="none"
                stroke={colors["ink"]}
                strokeWidth={1.8}
                strokeLinejoin="round"
              />
            </Svg>
          </View>
        );
    }
  };

  return (
    <PressableScale
      scaleTo={0.985}
      haptic
      style={[styles.card, item.isRead ? styles.cardRead : styles.cardUnread]}
      onPress={() => onPress(item)}
      onLongPress={() => onOpenOptions(item)}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}. ${item.body}. ${item.timeLabel}. ${item.isRead ? "Read" : "Unread"}`}
      accessibilityHint="Double tap to open or long press for update options"
    >
      <View style={[styles.badge, { backgroundColor: BADGE_BG[item.category] }]}>
        {renderBadgeIcon()}
      </View>

      <View style={styles.copy}>
        <Text
          style={[styles.title, item.isRead && styles.titleRead]}
          numberOfLines={2}
        >
          {item.title}
        </Text>
        <Text style={styles.body} numberOfLines={3}>
          {item.body}
        </Text>
      </View>

      <View style={styles.meta}>
        <Text style={styles.timeLabel} numberOfLines={1}>
          {item.timeLabel}
        </Text>

        <TouchableOpacity
          style={styles.statusButton}
          onPress={() => onOpenOptions(item)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Options for ${item.title}`}
        >
          {item.isRead ? (
            <View pointerEvents="none">
              <Svg width={20} height={20} viewBox="0 0 20 20" accessible={false}>
                <Path
                  d="M4.5 10.5L8.2 14.2L15.8 6.4"
                  fill="none"
                  stroke={colors["ink"]}
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          ) : showQuickOptionsHint ? (
            <View style={styles.unreadOptionsCluster}>
              <View style={styles.unreadDot} />
              <View style={styles.miniDot} />
              <View style={styles.miniDot} />
              <View style={styles.miniDot} />
            </View>
          ) : (
            <View style={styles.unreadDot} />
          )}
        </TouchableOpacity>
      </View>
    </PressableScale>
  );
};

export default LittleUpdateRow;

const styles = StyleSheet.create({
  card: {
    minHeight: 88,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardUnread: {
    backgroundColor: colors["lavender"],
  },
  cardRead: {
    backgroundColor: colors["cream"],
    borderWidth: 1,
    borderColor: colors["lavender"],
  },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  partnerAccentDot: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors["indigo"],
  },
  copy: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontFamily: "DMBold",
    fontSize: 16,
    lineHeight: 20,
    color: colors["ink"],
  },
  titleRead: {
    fontFamily: "DMMedium",
  },
  body: {
    fontFamily: "DMRegular",
    fontSize: 13.5,
    lineHeight: 18,
    color: colors["ink"],
  },
  meta: {
    alignItems: "flex-end",
    justifyContent: "space-between",
    alignSelf: "stretch",
    minWidth: 58,
  },
  timeLabel: {
    fontFamily: "DMRegular",
    fontSize: 11.5,
    lineHeight: 16,
    color: colors["ink"],
  },
  statusButton: {
    minWidth: 36,
    minHeight: 36,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors["ink"],
  },
  unreadOptionsCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  miniDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors["ink"],
  },
});
