/**
 * DataRetentionInfo Component
 * Shared informational component about data retention policies and GDPR rights
 * Used in both student and instructor security settings
 */

import { useState, useRef } from "react";
import { View, Text, Pressable, Animated } from "react-native";
import { ChevronDown, Database, Clock, Scale, FileText } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";

// =============================================================================
// Expandable Section Component
// =============================================================================

interface ExpandableSectionProps {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  defaultExpanded?: boolean;
}

function ExpandableSection({
  icon,
  title,
  children,
  defaultExpanded = false,
}: ExpandableSectionProps) {
  const styles = useSectionStyles();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const rotateAnim = useRef(new Animated.Value(defaultExpanded ? 1 : 0)).current;

  const toggleExpanded = () => {
    Haptics.selectionAsync();
    const newExpanded = !expanded;
    setExpanded(newExpanded);
    Animated.spring(rotateAnim, {
      toValue: newExpanded ? 1 : 0,
      useNativeDriver: true,
    }).start();
  };

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <View style={styles.sectionContainer}>
      <Pressable style={styles.sectionHeader} onPress={toggleExpanded}>
        <View style={styles.sectionHeaderLeft}>
          {icon}
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <Animated.View style={{ transform: [{ rotate: rotation }] }}>
          <ChevronDown size={18} color={styles.chevronColor.color} />
        </Animated.View>
      </Pressable>
      {expanded && <View style={styles.sectionContent}>{children}</View>}
    </View>
  );
}

const useSectionStyles = createThemedStyles((colors) => ({
  sectionContainer: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  sectionHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    padding: 16,
  },
  sectionHeaderLeft: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: colors.text,
    flex: 1,
  },
  chevronColor: {
    color: colors.textSecondary,
  },
  sectionContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 4,
  },
}));

// =============================================================================
// Main Component
// =============================================================================

export function DataRetentionInfo() {
  const styles = useInfoStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      {/* What We Collect */}
      <ExpandableSection
        icon={<Database size={20} color={colors.primary} />}
        title={t("security.dataRetention.whatWeCollect")}
        defaultExpanded
      >
        <Text style={styles.bodyText}>{t("security.dataRetention.whatWeCollectBody")}</Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletItem}>
            {"\u2022"} {t("security.dataRetention.personalData")}
          </Text>
          <Text style={styles.bulletItem}>
            {"\u2022"} {t("security.dataRetention.trainingData")}
          </Text>
          <Text style={styles.bulletItem}>
            {"\u2022"} {t("security.dataRetention.financialRecords")}
          </Text>
          <Text style={styles.bulletItem}>
            {"\u2022"} {t("security.dataRetention.loginActivity")}
          </Text>
        </View>
      </ExpandableSection>

      {/* How Long We Retain */}
      <ExpandableSection
        icon={<Clock size={20} color={colors.warning} />}
        title={t("security.dataRetention.howLong")}
      >
        <Text style={styles.bodyText}>{t("security.dataRetention.howLongBody")}</Text>
        <View style={styles.retentionTable}>
          <View style={styles.retentionRow}>
            <Text style={styles.retentionLabel}>
              {t("security.dataRetention.personalDataRetention")}
            </Text>
            <Text style={styles.retentionValue}>
              {t("security.dataRetention.personalDataDays")}
            </Text>
          </View>
          <View style={styles.retentionDivider} />
          <View style={styles.retentionRow}>
            <Text style={styles.retentionLabel}>
              {t("security.dataRetention.financialRetention")}
            </Text>
            <Text style={styles.retentionValue}>{t("security.dataRetention.financialDays")}</Text>
          </View>
          <View style={styles.retentionDivider} />
          <View style={styles.retentionRow}>
            <Text style={styles.retentionLabel}>
              {t("security.dataRetention.auditLogRetention")}
            </Text>
            <Text style={styles.retentionValue}>{t("security.dataRetention.auditLogDays")}</Text>
          </View>
        </View>
        <View style={styles.legalReference}>
          <Scale size={14} color={colors.textSecondary} />
          <Text style={styles.legalText}>{t("security.dataRetention.legalBasis")}</Text>
        </View>
      </ExpandableSection>

      {/* Your Rights */}
      <ExpandableSection
        icon={<FileText size={20} color={colors.success} />}
        title={t("security.dataRetention.yourRights")}
      >
        <Text style={styles.bodyText}>{t("security.dataRetention.yourRightsBody")}</Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletItem}>
            {"\u2022"} {t("security.dataRetention.rightAccess")}
          </Text>
          <Text style={styles.bulletItem}>
            {"\u2022"} {t("security.dataRetention.rightRectification")}
          </Text>
          <Text style={styles.bulletItem}>
            {"\u2022"} {t("security.dataRetention.rightErasure")}
          </Text>
          <Text style={styles.bulletItem}>
            {"\u2022"} {t("security.dataRetention.rightPortability")}
          </Text>
        </View>
        <View style={styles.legalReference}>
          <Scale size={14} color={colors.textSecondary} />
          <Text style={styles.legalText}>{t("security.dataRetention.gdprReference")}</Text>
        </View>
      </ExpandableSection>
    </View>
  );
}

const useInfoStyles = createThemedStyles((colors) => ({
  container: {
    gap: 16,
  },
  bodyText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 22,
    marginBottom: 12,
  },
  bulletList: {
    gap: 6,
  },
  bulletItem: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
    paddingLeft: 4,
  },
  retentionTable: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  retentionRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    paddingVertical: 8,
  },
  retentionLabel: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
  },
  retentionValue: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.primary,
  },
  retentionDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  legalReference: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    marginTop: 8,
  },
  legalText: {
    fontSize: 12,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
}));
