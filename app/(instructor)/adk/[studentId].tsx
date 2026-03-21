/**
 * ADK Progress Screen (Instructor)
 *
 * Full ADK progress view for a student. Shows stages, ratings,
 * and Grundfahraufgaben checklist.
 *
 * Route: /(instructor)/adk/[studentId]?classId=X&studentName=N
 */

import { useState, useCallback } from "react";
import { View, Text, Pressable, ScrollView, ActivityIndicator, RefreshControl } from "react-native";
import { useLocalSearchParams } from "expo-router";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useTranslation } from "@/i18n";
import { useStyles, useComponentPresets, createThemedStyles } from "@/styles";
import { ScreenContainer } from "@/components/ui";
import { useAdkProgress, useGrundfahraufgaben } from "@/hooks/useAdkProgress";
import { AdkStarRating, AdkStageCard, AdkGfaChecklist } from "@/components/adk";

export default function AdkProgressScreen() {
  const { studentId, classId, studentName } = useLocalSearchParams<{
    studentId: string;
    classId: string;
    studentName: string;
  }>();
  const { t } = useTranslation();
  const { colors, spacing } = useStyles();
  const presets = useComponentPresets();
  const styles = useProgressStyles();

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
    setExpandedStages((prev) => ({ ...prev, [stage]: !prev[stage] }));
  }, []);

  if (isLoading) {
    return (
      <ScreenContainer>
        <View
          style={[presets.container.screen, { justifyContent: "center", alignItems: "center" }]}
        >
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={{ padding: spacing[4], paddingBottom: spacing[8] }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <Animated.View entering={FadeIn.duration(300)}>
          <Text style={presets.header.screenTitle}>{t("adk.title")}</Text>
          {studentName && (
            <Text style={[presets.text.caption, { marginTop: spacing[1] }]}>{studentName}</Text>
          )}
        </Animated.View>

        {/* Overall Stats */}
        {progress && (
          <Animated.View
            entering={FadeInDown.delay(100).duration(300)}
            style={[presets.card.padded, { marginTop: spacing[4], marginBottom: spacing[4] }]}
          >
            <View style={presets.container.rowBetween}>
              <View style={{ alignItems: "center", flex: 1 }}>
                <Text style={presets.stat.value}>
                  {progress.totalTopicsPracticed}/{progress.totalTopics}
                </Text>
                <Text style={presets.stat.label}>{t("adk.progress.practiced")}</Text>
              </View>
              <View style={{ alignItems: "center", flex: 1 }}>
                <AdkStarRating rating={progress.overallAverageRating} />
                <Text style={[presets.stat.label, { marginTop: 4 }]}>
                  {t("adk.progress.average")}
                </Text>
              </View>
            </View>
          </Animated.View>
        )}

        {/* Tab: Stages / GFA */}
        <View style={[styles.tabRow, { marginBottom: spacing[3] }]}>
          <Pressable
            onPress={() => setShowGfa(false)}
            style={[styles.tab, !showGfa && { backgroundColor: colors.primary }]}
          >
            <Text
              style={[
                styles.tabText,
                { color: !showGfa ? colors.textInverse : colors.textSecondary },
              ]}
            >
              {t("adk.progress.allStages")}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setShowGfa(true)}
            style={[styles.tab, showGfa && { backgroundColor: colors.primary }]}
          >
            <Text
              style={[
                styles.tabText,
                { color: showGfa ? colors.textInverse : colors.textSecondary },
              ]}
            >
              {t("adk.grundfahraufgaben.title")}
            </Text>
          </Pressable>
        </View>

        {/* Content */}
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

        {/* Empty state */}
        {!progress && !isLoading && (
          <View style={[presets.card.padded, { alignItems: "center", marginTop: spacing[4] }]}>
            <Text style={presets.text.body}>{t("adk.progress.noRatingsYet")}</Text>
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const useProgressStyles = createThemedStyles((colors) => ({
  tabRow: {
    flexDirection: "row" as const,
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center" as const,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600" as const,
  },
}));
