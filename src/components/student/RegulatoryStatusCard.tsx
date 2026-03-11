/**
 * RegulatoryStatusCard
 * Displays exam readiness / regulatory compliance status per class
 * Used in student progress screen and instructor student detail screen
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, View, Text, Pressable } from "react-native";
import ReAnimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
} from "react-native-reanimated";
import {
  BookOpen,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ChevronDown,
  GraduationCap,
  Car,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { SkeletonBox, SkeletonText } from "@/components/ui";
import type { RegulatoryStatus } from "@/api/regulatory.api";

// Fix 6: Removed unused `isLoading` prop from interface
interface RegulatoryStatusCardProps {
  status: RegulatoryStatus;
  className?: string;
  style?: import("react-native").StyleProp<import("react-native").ViewStyle>;
}

// Fix 7: labelMap moved to module-level constant
const PRACTICAL_PROGRESS_LABEL_MAP: Record<string, string> = {
  THEORY: "regulatory.theory",
  PRACTICAL: "regulatory.practical",
  SPECIAL_RURAL: "regulatory.specialRural",
  SPECIAL_HIGHWAY: "regulatory.specialHighway",
  SPECIAL_NIGHT: "regulatory.specialNight",
  SIMULATOR: "regulatory.simulator",
  BASIC_DRIVING_TASK: "regulatory.basicDrivingTask",
  MANUAL_TRANSMISSION: "regulatory.manualTransmission",
  MANUAL_COMPETENCY: "regulatory.manualCompetency",
  EXAM_DRIVE: "regulatory.examDrive",
};

// Fix 5: ProgressBarMini with animated width
function ProgressBarMini({
  completed,
  required,
  color,
}: {
  completed: number;
  required: number;
  color: string;
}) {
  const { colors } = useStyles();
  const percentage = required > 0 ? Math.min((completed / required) * 100, 100) : 0;
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: percentage,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [percentage, widthAnim]);

  const animatedWidth = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"],
    extrapolate: "clamp",
  });

  return (
    <View
      style={{ height: 10, borderRadius: 5, backgroundColor: colors.border, overflow: "hidden" }}
    >
      <Animated.View
        style={{
          height: 10,
          borderRadius: 5,
          backgroundColor: color,
          width: animatedWidth,
        }}
      />
    </View>
  );
}

function StatusBadge({ ready }: { ready: boolean }) {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const styles = useBadgeStyles();

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: ready ? `${colors.success}15` : `${colors.warning}15` },
      ]}
    >
      {ready ? (
        <CheckCircle size={16} color={colors.success} />
      ) : (
        <AlertTriangle size={16} color={colors.warning} />
      )}
      <Text style={[styles.badgeText, { color: ready ? colors.success : colors.warning }]}>
        {ready ? t("regulatory.ready") : t("regulatory.notReady")}
      </Text>
    </View>
  );
}

export function RegulatoryStatusCard({ status, className, style }: RegulatoryStatusCardProps) {
  const styles = useCardStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const [measured, setMeasured] = useState(false);

  const rotation = useSharedValue(0);
  const heightProgress = useSharedValue(0);

  // Fix 4: Press animation for expand/collapse
  const pressScale = useRef(new Animated.Value(1)).current;

  // Fix 2: Null safety with optional chaining and nullish coalescing
  const isTheoryReady = status?.theoryEligibility?.eligible ?? false;
  const isPracticalReady = status?.practicalEligibility?.eligible ?? false;
  const grundstoffComplete = status?.grundstoff?.isComplete ?? false;

  const handlePressIn = useCallback(() => {
    Animated.spring(pressScale, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();
  }, [pressScale]);

  const handlePressOut = useCallback(() => {
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }, [pressScale]);

  const handleToggle = useCallback(() => {
    Haptics.selectionAsync();
    const willExpand = !expanded;
    setExpanded(willExpand);

    rotation.value = withSpring(willExpand ? 1 : 0, {
      damping: 14,
      stiffness: 120,
    });

    heightProgress.value = withTiming(willExpand ? 1 : 0, {
      duration: 350,
      easing: Easing.bezier(0.4, 0.0, 0.2, 1),
    });
  }, [expanded, rotation, heightProgress]);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value * 180}deg` }],
  }));

  const detailsStyle = useAnimatedStyle(() => ({
    height: contentHeight > 0 ? heightProgress.value * contentHeight : undefined,
    opacity: heightProgress.value,
    overflow: "hidden" as const,
  }));

  const onContentLayout = useCallback(
    (e: { nativeEvent: { layout: { height: number } } }) => {
      const h = e.nativeEvent.layout.height;
      if (h > 0 && !measured) {
        setContentHeight(h);
        setMeasured(true);
      }
    },
    [measured]
  );

  // Details content (rendered for measurement + display)
  const detailsContent = (
    <View style={styles.details}>
      {/* Grundstoff */}
      <View style={styles.detailSection}>
        <View style={styles.detailHeader}>
          <Text style={styles.detailTitle}>{t("regulatory.grundstoff")}</Text>
          {grundstoffComplete ? (
            <CheckCircle size={18} color={colors.success} />
          ) : (
            <XCircle size={18} color={colors.error} />
          )}
        </View>
        {/* Fix 2: Null safety for grundstoff nested access */}
        <Text style={styles.detailSubtext}>
          {t("regulatory.topicsCompleted", {
            completed: status?.grundstoff?.completedCount ?? 0,
            required: status?.grundstoff?.requiredCount ?? 0,
          })}
        </Text>
        <ProgressBarMini
          completed={status?.grundstoff?.completedCount ?? 0}
          required={status?.grundstoff?.requiredCount ?? 0}
          color={grundstoffComplete ? colors.success : colors.warning}
        />
        {!grundstoffComplete && (status?.grundstoff?.missingTopics ?? []).length > 0 && (
          <View style={styles.missingTopics}>
            <Text style={styles.missingLabel}>{t("regulatory.missingTopics")}:</Text>
            {(status?.grundstoff?.missingTopics ?? []).slice(0, 3).map((topic) => (
              <Text key={topic.topicNumber} style={styles.missingItem}>
                {/* Fix 3: topic.name comes from the backend which returns localized German names.
                    If multi-language support is needed, the backend should return a translation key instead. */}
                • {t("regulatory.grundstoff")} {topic.topicNumber}: {topic.name}
              </Text>
            ))}
            {(status?.grundstoff?.missingTopics ?? []).length > 3 && (
              <Text style={styles.missingItem}>
                +{(status?.grundstoff?.missingTopics ?? []).length - 3} ...
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Theory Eligibility */}
      <View style={styles.detailSection}>
        <View style={styles.detailHeader}>
          <Text style={styles.detailTitle}>{t("regulatory.theoryReady")}</Text>
          {isTheoryReady ? (
            <CheckCircle size={18} color={colors.success} />
          ) : (
            <XCircle size={18} color={colors.error} />
          )}
        </View>
        {/* Fix 2: Null safety for theoryEligibility nested access */}
        <View style={styles.progressRow}>
          <Text style={styles.progressLabel}>{t("regulatory.grundstoff")}</Text>
          <Text style={styles.progressValue}>
            {status?.theoryEligibility?.grundstoffProgress?.completed ?? 0}/
            {status?.theoryEligibility?.grundstoffProgress?.required ?? 0}
          </Text>
        </View>
        <ProgressBarMini
          completed={status?.theoryEligibility?.grundstoffProgress?.completed ?? 0}
          required={status?.theoryEligibility?.grundstoffProgress?.required ?? 0}
          color={status?.theoryEligibility?.grundstoffComplete ? colors.success : colors.warning}
        />
        <View style={[styles.progressRow, { marginTop: 10 }]}>
          <Text style={styles.progressLabel}>{t("regulatory.zusatzstoff")}</Text>
          <Text style={styles.progressValue}>
            {status?.theoryEligibility?.zusatzstoffProgress?.completed ?? 0}/
            {status?.theoryEligibility?.zusatzstoffProgress?.required ?? 0}
          </Text>
        </View>
        <ProgressBarMini
          completed={status?.theoryEligibility?.zusatzstoffProgress?.completed ?? 0}
          required={status?.theoryEligibility?.zusatzstoffProgress?.required ?? 0}
          color={status?.theoryEligibility?.zusatzstoffComplete ? colors.success : colors.warning}
        />
      </View>

      {/* Practical Eligibility */}
      <View
        style={[
          styles.detailSection,
          // Fix 2: Null safety for reasons access
          !isTheoryReady && (status?.theoryEligibility?.reasons?.length ?? 0) > 0
            ? undefined
            : styles.detailSectionLast,
        ]}
      >
        <View style={styles.detailHeader}>
          <Text style={styles.detailTitle}>{t("regulatory.practicalReady")}</Text>
          {isPracticalReady ? (
            <CheckCircle size={18} color={colors.success} />
          ) : (
            <XCircle size={18} color={colors.error} />
          )}
        </View>
        {/* Fix 2: Null safety for practicalEligibility.progress */}
        {Object.entries(status?.practicalEligibility?.progress ?? {}).map(([key, value]) => {
          // Fix 7: Using module-level PRACTICAL_PROGRESS_LABEL_MAP
          const label = PRACTICAL_PROGRESS_LABEL_MAP[key]
            ? t(PRACTICAL_PROGRESS_LABEL_MAP[key] as never)
            : key;
          const isComplete = value.completed >= value.required;
          return (
            <View key={key} style={{ marginBottom: 12 }}>
              <View style={styles.progressRow}>
                <Text style={styles.progressLabel}>{label}</Text>
                <Text
                  style={[
                    styles.progressValue,
                    { color: isComplete ? colors.success : colors.text },
                  ]}
                >
                  {t("regulatory.hoursCompleted", {
                    completed: value.completed,
                    required: value.required,
                  })}
                </Text>
              </View>
              <ProgressBarMini
                completed={value.completed}
                required={value.required}
                color={isComplete ? colors.success : colors.warning}
              />
            </View>
          );
        })}
      </View>

      {/* Reasons (if not ready) */}
      {/* Fix 2: Null safety for reasons array */}
      {!isTheoryReady && (status?.theoryEligibility?.reasons?.length ?? 0) > 0 && (
        <View style={[styles.reasonsBox, { backgroundColor: `${colors.warning}10` }]}>
          <AlertTriangle size={16} color={colors.warning} />
          <View style={styles.reasonsList}>
            {(status?.theoryEligibility?.reasons ?? []).map((reason, i) => (
              <Text key={i} style={[styles.reasonText, { color: colors.warning }]}>
                {reason}
              </Text>
            ))}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={[styles.card, style]}>
      {/* Header - Fix 4: Added press animation */}
      <Animated.View style={{ transform: [{ scale: pressScale }] }}>
        <Pressable
          onPress={handleToggle}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={styles.header}
        >
          <View style={styles.headerLeft}>
            <View style={[styles.iconBg, { backgroundColor: `${colors.primary}15` }]}>
              <GraduationCap size={20} color={colors.primary} />
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={styles.cardTitle}>{t("regulatory.title")}</Text>
              {className ? <Text style={styles.className}>{className}</Text> : null}
            </View>
          </View>
          <ReAnimated.View style={chevronStyle}>
            <ChevronDown size={22} color={colors.textSecondary} />
          </ReAnimated.View>
        </Pressable>
      </Animated.View>

      {/* Summary (always visible) */}
      <View style={styles.summaryColumn}>
        <View style={styles.summaryItem}>
          <View style={styles.summaryItemLeft}>
            <BookOpen size={20} color={isTheoryReady ? colors.success : colors.warning} />
            <Text
              style={[
                styles.summaryLabel,
                { color: isTheoryReady ? colors.success : colors.warning },
              ]}
            >
              {t("regulatory.theoryReady")}
            </Text>
          </View>
          <StatusBadge ready={isTheoryReady} />
        </View>
        <View style={styles.summaryItem}>
          <View style={styles.summaryItemLeft}>
            <Car size={20} color={isPracticalReady ? colors.success : colors.warning} />
            <Text
              style={[
                styles.summaryLabel,
                { color: isPracticalReady ? colors.success : colors.warning },
              ]}
            >
              {t("regulatory.practicalReady")}
            </Text>
          </View>
          <StatusBadge ready={isPracticalReady} />
        </View>
      </View>

      {/* Hidden measure view - renders once offscreen to capture height */}
      {!measured && (
        <View
          style={{ position: "absolute", opacity: 0, pointerEvents: "none" }}
          onLayout={onContentLayout}
        >
          {detailsContent}
        </View>
      )}

      {/* Animated Expanded Details */}
      {(expanded || measured) && (
        <ReAnimated.View style={detailsStyle}>{detailsContent}</ReAnimated.View>
      )}
    </View>
  );
}

// Fix 8: Replaced static View-based skeleton placeholders with SkeletonBox/SkeletonText
export function RegulatoryStatusCardSkeleton() {
  const styles = useCardStyles();

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <SkeletonBox width={44} height={44} borderRadius={22} />
          <SkeletonText width={160} height={20} />
        </View>
      </View>
      <View style={styles.summaryColumn}>
        <SkeletonBox width="100%" height={52} borderRadius={14} />
        <SkeletonBox width="100%" height={52} borderRadius={14} />
      </View>
    </View>
  );
}

const useBadgeStyles = createThemedStyles((_colors) => ({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: "600",
  },
}));

const useCardStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextContainer: {
    flexShrink: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  className: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  summaryColumn: {
    marginTop: 16,
    gap: 12,
  },
  summaryItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 0,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "transparent",
  },
  summaryItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  summaryLabel: {
    fontSize: 15,
    fontWeight: "600",
    flexShrink: 1,
  },
  details: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 20,
  },
  detailSection: {
    gap: 10,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailSectionLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  detailHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  detailTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.text,
  },
  detailSubtext: {
    fontSize: 15,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 15,
    color: colors.text,
  },
  progressValue: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  missingTopics: {
    marginTop: 12,
    gap: 6,
  },
  missingLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.warning,
    marginBottom: 4,
  },
  missingItem: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  reasonsBox: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    alignItems: "flex-start",
  },
  reasonsList: {
    flex: 1,
    gap: 4,
  },
  reasonText: {
    fontSize: 15,
    fontWeight: "500",
    lineHeight: 22,
  },
}));
