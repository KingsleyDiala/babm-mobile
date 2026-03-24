/**
 * ADK Progress Screen (Instructor)
 *
 * Full ADK progress view for a student. Shows stages, ratings,
 * and Grundfahraufgaben checklist with smooth animations.
 *
 * Route: /(instructor)/adk/[studentId]?classId=X&studentName=N
 */

import { useState, useCallback } from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import Reanimated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useTranslation } from "@/i18n";
import { useStyles, createThemedStyles } from "@/styles";
import { BlurredHeaderScreen } from "@/components/ui";
import { useAdkProgress, useGrundfahraufgaben } from "@/hooks/useAdkProgress";
import { AdkStarRating, AdkStageCard, AdkGfaChecklist } from "@/components/adk";

export default function AdkProgressScreen() {
  const { studentId, classId, studentName } = useLocalSearchParams<{
    studentId: string;
    classId: string;
    studentName: string;
  }>();
  const { t } = useTranslation();
  const { colors } = useStyles();
  const styles = useProgressStyles();
  const router = useRouter();

  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});
  const [showGfa, setShowGfa] = useState(false);

  const { progress, isLoading, refetch } = useAdkProgress({
    studentId: studentId || "",
    classId: classId || "",
  });

  const { checklist: gfaChecklist, isLoading: gfaLoading } = useGrundfahraufgaben({
    studentId: studentId || "",
    classId: classId || "",
    enabled: showGfa,
  });

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const toggleStage = useCallback((stage: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedStages((prev) => ({ ...prev, [stage]: !prev[stage] }));
  }, []);

  const handleTabSwitch = useCallback(
    (toGfa: boolean) => {
      if (toGfa === showGfa) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setShowGfa(toGfa);
    },
    [showGfa]
  );

  if (isLoading) {
    return (
      <BlurredHeaderScreen title={t("adk.title")} onBack={() => router.back()} scrollable={false}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </BlurredHeaderScreen>
    );
  }

  return (
    <BlurredHeaderScreen
      title={t("adk.title")}
      onBack={() => router.back()}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      {/* Student Name Subtitle */}
      {studentName && <Text style={styles.studentName}>{studentName}</Text>}

      {/* Overall Stats */}
      {progress && (
        <Reanimated.View entering={FadeInDown.delay(100).duration(300)} style={styles.statsCard}>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {progress.totalTopicsPracticed}/{progress.totalTopics}
              </Text>
              <Text style={styles.statLabel}>{t("adk.progress.practiced")}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <AdkStarRating rating={progress.overallAverageRating} />
              <Text style={[styles.statLabel, { marginTop: 4 }]}>{t("adk.progress.average")}</Text>
            </View>
          </View>
        </Reanimated.View>
      )}

      {/* Tab: Stages / GFA */}
      <View style={styles.tabRow}>
        <Pressable
          onPress={() => handleTabSwitch(false)}
          style={[styles.tab, !showGfa && styles.tabActive]}
        >
          <Text style={[styles.tabText, !showGfa && styles.tabTextActive]}>
            {t("adk.progress.allStages")}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => handleTabSwitch(true)}
          style={[styles.tab, showGfa && styles.tabActive]}
        >
          <Text style={[styles.tabText, showGfa && styles.tabTextActive]}>
            {t("adk.grundfahraufgaben.title")}
          </Text>
        </Pressable>
      </View>

      {/* Content — key forces remount on tab switch so entering animations play cleanly */}
      <Reanimated.View key={showGfa ? "gfa" : "stages"} entering={FadeIn.duration(250)}>
        {!showGfa ? (
          // Stages View
          progress?.stages.map((stage, idx) => (
            <AdkStageCard
              key={stage.stage}
              stage={stage}
              index={idx}
              expanded={expandedStages[stage.stage] ?? false}
              onToggle={() => toggleStage(stage.stage)}
              showNotes
            />
          ))
        ) : (
          // GFA View
          <AdkGfaChecklist checklist={gfaChecklist} isLoading={gfaLoading} />
        )}
      </Reanimated.View>

      {/* Empty state */}
      {!progress && !isLoading && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{t("adk.progress.noRatingsYet")}</Text>
        </View>
      )}
    </BlurredHeaderScreen>
  );
}

const useProgressStyles = createThemedStyles((colors) => ({
  loadingContainer: {
    flex: 1,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    paddingTop: 100,
  },
  studentName: {
    fontSize: 15,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  statsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  statsRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  statItem: {
    alignItems: "center" as const,
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
    marginHorizontal: 16,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: colors.text,
  },
  statLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  tabRow: {
    flexDirection: "row" as const,
    gap: 8,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center" as const,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.textInverse,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: "center" as const,
    marginTop: 16,
  },
  emptyText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
}));
