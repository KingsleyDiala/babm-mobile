/**
 * ADK Progress Screen (Student - Read Only)
 *
 * Students can view their ADK progress across all stages.
 * Notes are only visible if adk_student_notes_visible is enabled by admin.
 *
 * Route: /(student)/adk
 */

import { useState, useCallback, useMemo } from "react";
import { View, Text, Pressable, ScrollView, ActivityIndicator, RefreshControl } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useTranslation } from "@/i18n";
import { useStyles, useComponentPresets, createThemedStyles } from "@/styles";
import { ScreenContainer } from "@/components/ui";
import { useAdkProgress, useGrundfahraufgaben, useAdkSettings } from "@/hooks/useAdkProgress";
import { useStudentProfile } from "@/hooks";
import { AdkStarRating, AdkStageCard, AdkGfaChecklist } from "@/components/adk";
import type { Class } from "@/types/instructor";

export default function StudentAdkScreen() {
  const { t } = useTranslation();
  const { colors, spacing } = useStyles();
  const presets = useComponentPresets();
  const styles = useAdkStyles();

  const { profile } = useStudentProfile();
  const { settings: adkSettings, isLoading: adkSettingsLoading } = useAdkSettings();

  const [selectedClassIdx, setSelectedClassIdx] = useState(0);
  const classes = useMemo(
    () => profile?.classes?.filter((c: Class) => !c.deleted_at) || [],
    [profile]
  );
  const selectedClass = classes[selectedClassIdx];

  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});
  const [showGfa, setShowGfa] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const { progress, isLoading, refetch } = useAdkProgress({
    studentId: profile?.id || "",
    classId: selectedClass?.id || "",
    enabled: !!profile?.id && !!selectedClass?.id && adkSettings?.adk_enabled !== false,
  });

  const { checklist: gfaChecklist, isLoading: gfaLoading } = useGrundfahraufgaben({
    studentId: profile?.id || "",
    classId: selectedClass?.id || "",
    enabled: showGfa && !!profile?.id && !!selectedClass?.id,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const toggleStage = useCallback((stage: string) => {
    setExpandedStages((prev) => ({ ...prev, [stage]: !prev[stage] }));
  }, []);

  // Show disabled message if ADK is turned off
  if (!adkSettingsLoading && adkSettings && !adkSettings.adk_enabled) {
    return (
      <ScreenContainer>
        <View
          style={[presets.container.screen, { justifyContent: "center", alignItems: "center" }]}
        >
          <Text style={presets.text.body}>{t("adk.progress.notEnabled")}</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (!profile || classes.length === 0) {
    return (
      <ScreenContainer>
        <View
          style={[presets.container.screen, { justifyContent: "center", alignItems: "center" }]}
        >
          <Text style={presets.text.body}>{t("adk.progress.noRatingsYet")}</Text>
        </View>
      </ScreenContainer>
    );
  }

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
        </Animated.View>

        {/* Class Tabs (if multiple) */}
        {classes.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: spacing[3] }}
          >
            <View style={{ flexDirection: "row", gap: 8 }}>
              {classes.map((cls: Class, idx: number) => (
                <Pressable
                  key={cls.id}
                  onPress={() => setSelectedClassIdx(idx)}
                  style={[
                    styles.classTab,
                    {
                      backgroundColor: idx === selectedClassIdx ? colors.primary : colors.card,
                      borderColor: idx === selectedClassIdx ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: idx === selectedClassIdx ? colors.textInverse : colors.text,
                      fontWeight: "600",
                      fontSize: 14,
                    }}
                  >
                    {cls.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        )}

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

        {/* Stages View */}
        {!showGfa ? (
          progress?.stages.map((stage, idx) => (
            <AdkStageCard
              key={stage.stage}
              stage={stage}
              index={idx}
              expanded={expandedStages[stage.stage] ?? false}
              onToggle={() => toggleStage(stage.stage)}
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

const useAdkStyles = createThemedStyles((colors) => ({
  classTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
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
