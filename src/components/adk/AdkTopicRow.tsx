/**
 * AdkTopicRow
 *
 * Displays a single ADK curriculum topic with its latest rating,
 * times practiced count, and optional instructor note.
 */

import { View, Text } from "react-native";
import { AdkStarRating } from "./AdkStarRating";
import { createThemedStyles, useComponentPresets } from "@/styles";
import type { AdkTopicProgress } from "@/api/adk.api";
import { useTranslation } from "@/i18n";

interface AdkTopicRowProps {
  topic: AdkTopicProgress;
  /** Show the instructor's latest note below the topic name. Defaults to false. */
  showNote?: boolean;
}

export function AdkTopicRow({ topic, showNote = false }: AdkTopicRowProps) {
  const styles = useAdkTopicRowStyles();
  const presets = useComponentPresets();
  const { t, locale } = useTranslation();

  const topicName = locale === "en" && topic.nameEn ? topic.nameEn : topic.nameDe;

  return (
    <View style={styles.container}>
      <View style={styles.nameColumn}>
        <Text style={presets.text.body} numberOfLines={2}>
          {topicName}
        </Text>
        {showNote && topic.latestNote ? (
          <Text style={presets.text.caption} numberOfLines={2}>
            {topic.latestNote}
          </Text>
        ) : null}
      </View>

      <View style={styles.ratingColumn}>
        <AdkStarRating rating={topic.latestRating} size={14} />
        <Text style={presets.text.caption}>
          {t("adk.progress.timesPracticed", { count: topic.timesPracticed })}
        </Text>
      </View>
    </View>
  );
}

const useAdkTopicRowStyles = createThemedStyles((colors) => ({
  container: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 0.5,
    borderColor: colors.border,
    gap: 8,
  },
  nameColumn: {
    flex: 1,
    gap: 2,
  },
  ratingColumn: {
    alignItems: "flex-end" as const,
    gap: 4,
    flexShrink: 0,
  },
}));

export default AdkTopicRow;
