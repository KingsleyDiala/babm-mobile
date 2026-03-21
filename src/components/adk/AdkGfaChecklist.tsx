/**
 * AdkGfaChecklist
 *
 * Grundfahraufgaben checklist view. Shows a summary banner (all passed / not yet)
 * and a list of individual GFA topics with their pass/pending status.
 *
 * A topic is considered "passed" when its latest rating is >= 3 stars.
 */

import { View, Text, ActivityIndicator } from "react-native";
import { CheckCircle, Circle } from "lucide-react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { AdkStarRating } from "./AdkStarRating";
import { createThemedStyles, useComponentPresets, useStyles } from "@/styles";
import type { GrundfahraufgabenChecklist } from "@/api/adk.api";
import { useTranslation } from "@/i18n";

interface AdkGfaChecklistProps {
  checklist: GrundfahraufgabenChecklist | undefined;
  isLoading?: boolean;
}

export function AdkGfaChecklist({ checklist, isLoading = false }: AdkGfaChecklistProps) {
  const styles = useAdkGfaStyles();
  const presets = useComponentPresets();
  const { colors } = useStyles();
  const { t, locale } = useTranslation();

  if (isLoading) {
    return <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 24 }} />;
  }

  if (!checklist) {
    return (
      <Text style={[presets.text.body, styles.emptyText]}>{t("adk.progress.noRatingsYet")}</Text>
    );
  }

  const summaryColor = checklist.allPassed ? colors.success : colors.warning;

  return (
    <Animated.View entering={FadeIn.duration(300)}>
      {/* Summary Banner */}
      <View
        style={[
          presets.card.padded,
          styles.summaryBanner,
          { backgroundColor: summaryColor + "15" },
        ]}
      >
        <View style={styles.summaryRow}>
          {checklist.allPassed ? (
            <CheckCircle size={20} color={summaryColor} strokeWidth={1.5} />
          ) : (
            <Circle size={20} color={summaryColor} strokeWidth={1.5} />
          )}
          <Text style={[styles.summaryText, { color: summaryColor }]}>
            {checklist.allPassed
              ? t("adk.grundfahraufgaben.allPassed")
              : t("adk.grundfahraufgaben.notAllPassed")}
          </Text>
        </View>
      </View>

      {/* Topic List */}
      {checklist.topics.map((topic) => {
        const passed = topic.latestRating !== null && topic.latestRating >= 3;
        return (
          <View key={topic.id} style={[presets.card.base, styles.topicCard]}>
            <View style={styles.topicRow}>
              <View style={styles.topicIcon}>
                {passed ? (
                  <CheckCircle size={16} color={colors.success} strokeWidth={1.5} />
                ) : (
                  <Circle size={16} color={colors.border} strokeWidth={1.5} />
                )}
              </View>
              <View style={styles.topicContent}>
                <Text style={presets.text.body} numberOfLines={2}>
                  {locale === "en" && topic.nameEn ? topic.nameEn : topic.nameDe}
                </Text>
                {topic.timesPracticed > 0 && (
                  <Text style={presets.text.caption}>
                    {t("adk.progress.timesPracticed", { count: topic.timesPracticed })}
                  </Text>
                )}
              </View>
              <AdkStarRating rating={topic.latestRating} size={14} />
            </View>
          </View>
        );
      })}
    </Animated.View>
  );
}

const useAdkGfaStyles = createThemedStyles((_colors) => ({
  summaryBanner: {
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
  summaryText: {
    fontSize: 14,
    fontWeight: "600" as const,
  },
  topicCard: {
    marginBottom: 8,
  },
  topicRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: 14,
    gap: 10,
  },
  topicIcon: {
    flexShrink: 0,
  },
  topicContent: {
    flex: 1,
    gap: 2,
  },
  emptyText: {
    textAlign: "center" as const,
    marginTop: 24,
  },
}));

export default AdkGfaChecklist;
