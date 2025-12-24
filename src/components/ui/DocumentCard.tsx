/**
 * DocumentCard Component
 * Card for displaying document with status and action buttons
 */

import React from "react";
import { View, Text, ViewStyle } from "react-native";
import { useTranslation } from "@/i18n";
import { createThemedStyles, spacing, borderRadius } from "@/styles";
import { Card } from "./Card";
import { Badge } from "./Badge";
import { Button } from "./Button";

type DocumentStatus = "verified" | "pending" | "not_uploaded";

interface DocumentCardProps {
  title: string;
  icon: React.ReactNode;
  iconBackgroundColor: string;
  status: DocumentStatus;
  uploadDate?: string;
  onView?: () => void;
  onReplace?: () => void;
  onUpload?: () => void;
  style?: ViewStyle;
  testID?: string;
}

const useDocumentCardStyles = createThemedStyles((colors) => ({
  container: {
    gap: spacing[3],
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  badgeContainer: {
    flexShrink: 1,
  },
  contentContainer: {
    gap: spacing[1],
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  uploadDate: {
    fontSize: 14,
    color: colors.textTertiary,
  },
  actionContainer: {
    width: "100%",
  },
  buttonRow: {
    flexDirection: "row",
    gap: spacing[2],
  },
  buttonWrapper: {
    flex: 1,
  },
}));

export function DocumentCard({
  title,
  icon,
  iconBackgroundColor,
  status,
  uploadDate,
  onView,
  onReplace,
  onUpload,
  style,
  testID,
}: DocumentCardProps) {
  const { t } = useTranslation();
  const styles = useDocumentCardStyles();

  const getStatusBadge = () => {
    switch (status) {
      case "verified":
        return <Badge label={t("student.profile.verified")} variant="success" size="sm" />;
      case "pending":
        return <Badge label={t("student.profile.pending")} variant="warning" size="sm" />;
      case "not_uploaded":
        return <Badge label={t("student.profile.notUploaded")} variant="error" size="sm" />;
    }
  };

  return (
    <Card variant="outlined" padding="base" style={style} testID={testID}>
      <View style={styles.container}>
        {/* Header with icon and status badge */}
        <View style={styles.header}>
          <View style={[styles.iconContainer, { backgroundColor: iconBackgroundColor }]}>
            {icon}
          </View>
          <View style={styles.badgeContainer}>{getStatusBadge()}</View>
        </View>

        {/* Title and upload date */}
        <View style={styles.contentContainer}>
          <Text style={styles.title}>{title}</Text>
          {uploadDate && (
            <Text style={styles.uploadDate}>
              {t("student.profile.uploadedOn", { date: uploadDate })}
            </Text>
          )}
        </View>

        {/* Action buttons */}
        <View style={styles.actionContainer}>
          {status === "verified" && onView && (
            <Button
              title={t("student.profile.view")}
              onPress={onView}
              variant="outline"
              size="sm"
              fullWidth
            />
          )}
          {status === "pending" && (
            <View style={styles.buttonRow}>
              {onView && (
                <View style={styles.buttonWrapper}>
                  <Button
                    title={t("student.profile.view")}
                    onPress={onView}
                    variant="outline"
                    size="sm"
                    fullWidth
                  />
                </View>
              )}
              {onReplace && (
                <View style={styles.buttonWrapper}>
                  <Button
                    title={t("student.profile.replace")}
                    onPress={onReplace}
                    variant="ghost"
                    size="sm"
                    fullWidth
                  />
                </View>
              )}
            </View>
          )}
          {status === "not_uploaded" && onUpload && (
            <Button
              title={t("student.profile.upload")}
              onPress={onUpload}
              variant="primary"
              size="sm"
              fullWidth
            />
          )}
        </View>
      </View>
    </Card>
  );
}
