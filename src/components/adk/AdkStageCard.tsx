/**
 * AdkStageCard
 *
 * Collapsible card showing a single ADK training stage with its topics.
 * Displays stage name, topic completion count, average star rating, and
 * an expandable list of topics.
 */

import { View, Text, Pressable } from "react-native";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from "react-native-reanimated";
import { AdkStarRating } from "./AdkStarRating";
import { AdkTopicRow } from "./AdkTopicRow";
import { createThemedStyles, useComponentPresets, useStyles } from "@/styles";
import type { AdkStageProgress } from "@/api/adk.api";
import { useTranslation } from "@/i18n";

interface AdkStageCardProps {
  stage: AdkStageProgress;
  /** Index for stagger animation delay. */
  index?: number;
  /** Whether this stage is currently expanded. */
  expanded: boolean;
  /** Called when the header is pressed to toggle expand state. */
  onToggle: () => void;
  /** Show instructor notes on topic rows. Defaults to false. */
  showNotes?: boolean;
}

export function AdkStageCard({
  stage,
  index = 0,
  expanded,
  onToggle,
  showNotes = false,
}: AdkStageCardProps) {
  const styles = useAdkStageCardStyles();
  const presets = useComponentPresets();
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 50).duration(250)}
      layout={LinearTransition.duration(250)}
      style={[presets.card.base, styles.card, { overflow: "hidden" }]}
    >
      <Pressable onPress={onToggle} style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={presets.header.itemTitle}>{t(`adk.stages.${stage.stage}`)}</Text>
          <Text style={presets.text.caption}>
            {t("adk.progress.topicsCompleted", {
              completed: stage.completedTopics,
              total: stage.totalTopics,
            })}
          </Text>
        </View>

        <View style={styles.headerRight}>
          {stage.averageRating !== null && <AdkStarRating rating={stage.averageRating} size={12} />}
          {expanded ? (
            <ChevronUp size={18} color={colors.textSecondary} strokeWidth={1.5} />
          ) : (
            <ChevronDown size={18} color={colors.textSecondary} strokeWidth={1.5} />
          )}
        </View>
      </Pressable>

      {expanded && (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)}>
          {stage.topics.map((topic) => (
            <AdkTopicRow key={topic.id} topic={topic} showNote={showNotes} />
          ))}
        </Animated.View>
      )}
    </Animated.View>
  );
}

const useAdkStageCardStyles = createThemedStyles((_colors) => ({
  card: {
    marginBottom: 8,
  },
  header: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    padding: 16,
  },
  headerContent: {
    flex: 1,
    gap: 2,
  },
  headerRight: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    flexShrink: 0,
  },
}));

export default AdkStageCard;
