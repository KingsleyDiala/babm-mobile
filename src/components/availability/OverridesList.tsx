/**
 * OverridesList Component
 * List of upcoming availability overrides
 */

import { useRef, useEffect } from "react";
import { View, Text, Pressable, Animated } from "react-native";
import { format, parseISO, isToday, isTomorrow } from "date-fns";
import { de, enUS } from "date-fns/locale";
import { Ban, Clock, ChevronRight, CalendarX } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { getCurrentLocale, useTranslation } from "@/i18n";
import type { AvailabilityOverride } from "@/types/availability-override";

/**
 * Animated list item with fade-in animation
 */
function AnimatedOverrideItem({
  override,
  index,
  onPress,
  styles,
  colors,
  formatOverrideDate,
  t,
  locale,
}: {
  override: AvailabilityOverride;
  index: number;
  onPress: () => void;
  styles: ReturnType<typeof useListStyles>;
  colors: ReturnType<typeof useStyles>["colors"];
  formatOverrideDate: (dateStr: string) => string;
  t: ReturnType<typeof useTranslation>["t"];
  locale: "de" | "en";
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        delay: index * 50,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        delay: index * 50,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim, index]);

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
      }}
    >
      <Pressable
        style={({ pressed }) => [styles.overrideItem, pressed && styles.overrideItemPressed]}
        onPress={onPress}
      >
        {/* Icon */}
        <View
          style={[
            styles.iconContainer,
            override.type === "BLOCK"
              ? { backgroundColor: `${colors.error}20` }
              : { backgroundColor: `${colors.success}20` },
          ]}
        >
          {override.type === "BLOCK" ? (
            <Ban size={20} color={colors.error} />
          ) : (
            <Clock size={20} color={colors.success} />
          )}
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.topRow}>
            <Text style={styles.dateText}>{formatOverrideDate(override.date)}</Text>
            <View
              style={[
                styles.typeBadge,
                override.type === "BLOCK"
                  ? { backgroundColor: `${colors.error}15` }
                  : { backgroundColor: `${colors.success}15` },
              ]}
            >
              <Text
                style={[
                  styles.typeText,
                  { color: override.type === "BLOCK" ? colors.error : colors.success },
                ]}
              >
                {override.type === "BLOCK"
                  ? t("instructor.availability.overrides.blocked")
                  : t("instructor.availability.overrides.addition")}
              </Text>
            </View>
          </View>

          {/* Time or reason */}
          <Text style={styles.detailText} numberOfLines={1}>
            {override.type === "ADDITION"
              ? `${override.from_time} - ${override.till_time}`
              : override.reason ||
                (locale === "de" ? "Ganzer Tag blockiert" : "Entire day blocked")}
          </Text>
        </View>

        {/* Chevron */}
        <ChevronRight size={20} color={colors.textTertiary} />
      </Pressable>
    </Animated.View>
  );
}

interface OverridesListProps {
  /** List of overrides to display */
  overrides: AvailabilityOverride[];
  /** Handler when an override is pressed */
  onPressOverride?: (override: AvailabilityOverride) => void;
  /** Handler when a date is pressed */
  onPressDate?: (date: Date) => void;
  /** Maximum number of items to show (default: all) */
  maxItems?: number;
}

export function OverridesList({
  overrides,
  onPressOverride,
  onPressDate,
  maxItems,
}: OverridesListProps) {
  const styles = useListStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const locale = getCurrentLocale() as "de" | "en";
  const dateLocale = locale === "de" ? de : enUS;

  // Sort by date and limit if needed
  const sortedOverrides = [...overrides]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, maxItems);

  // Format date for display
  const formatOverrideDate = (dateStr: string): string => {
    const date = parseISO(dateStr);
    if (isToday(date)) {
      return locale === "de" ? "Heute" : "Today";
    }
    if (isTomorrow(date)) {
      return locale === "de" ? "Morgen" : "Tomorrow";
    }
    return format(date, "EEE, d. MMM", { locale: dateLocale });
  };

  // Handle press
  const handlePress = (override: AvailabilityOverride) => {
    Haptics.selectionAsync();
    if (onPressOverride) {
      onPressOverride(override);
    } else if (onPressDate) {
      onPressDate(parseISO(override.date));
    }
  };

  if (overrides.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <CalendarX size={48} color={colors.textTertiary} />
        <Text style={styles.emptyTitle}>{t("instructor.availability.overrides.noOverrides")}</Text>
        <Text style={styles.emptyDescription}>
          {t("instructor.availability.overrides.noOverridesDesc")}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {sortedOverrides.map((override, index) => (
        <AnimatedOverrideItem
          key={override.id}
          override={override}
          index={index}
          onPress={() => handlePress(override)}
          styles={styles}
          colors={colors}
          formatOverrideDate={formatOverrideDate}
          t={t}
          locale={locale}
        />
      ))}
    </View>
  );
}

const useListStyles = createThemedStyles((colors) => ({
  container: {
    gap: spacing[2],
  },
  overrideItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing[3],
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    gap: spacing[3],
  },
  overrideItemPressed: {
    opacity: 0.8,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: spacing[1],
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  typeBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  typeText: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  detailText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[8],
    gap: spacing[3],
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textSecondary,
    textAlign: "center",
  },
  emptyDescription: {
    fontSize: 14,
    color: colors.textTertiary,
    textAlign: "center",
    maxWidth: 280,
  },
}));

export default OverridesList;
