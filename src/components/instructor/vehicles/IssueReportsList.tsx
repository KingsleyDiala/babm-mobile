/**
 * IssueReportsList
 * Display-only list of vehicle issue reports with inline resolve capability
 */

import { useState } from "react";
import { View, Text, TouchableOpacity, TextInput } from "react-native";
import { CheckCircle } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { useTranslation } from "@/i18n";
import { sanitizeTextInput } from "@/utils/validation";
import { EmptyState, Button } from "@/components/ui";
import { useFeedback } from "@/hooks/useFeedback";
import { getVehicleIssueReports, resolveVehicleIssueReport } from "@/api/vehicle.api";
import type { VehicleIssueReport } from "@/api/vehicle.api";
import { createThemedStyles, useStyles, spacing, borderRadius, common } from "@/styles";

interface IssueReportsListProps {
  vehicleId: string;
}

export function IssueReportsList({ vehicleId }: IssueReportsListProps) {
  const styles = useListStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showError, FeedbackModalComponent } = useFeedback();

  const [resolvingIssueId, setResolvingIssueId] = useState<string | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState("");

  const { data: issues, isLoading } = useQuery({
    queryKey: ["vehicle-issue-reports", vehicleId],
    queryFn: () => getVehicleIssueReports(vehicleId),
    enabled: !!vehicleId,
  });

  const resolveMutation = useMutation({
    mutationFn: ({ issueId, notes }: { issueId: string; notes: string }) =>
      resolveVehicleIssueReport(vehicleId, issueId, { resolution_notes: notes }),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["vehicle-issue-reports", vehicleId] });
      setResolvingIssueId(null);
      setResolutionNotes("");
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = error?.response?.data?.message || error?.message || t("common.error");
      showError({ title: t("common.error"), message });
    },
  });

  const openIssues = issues?.filter(
    (i: VehicleIssueReport) => i.status === "open" || i.status === "in_progress"
  );

  return (
    <View>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{t("instructor.vehicles.issueReports")}</Text>
        {openIssues && openIssues.length > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{openIssues.length}</Text>
          </View>
        )}
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.emptyText}>...</Text>
        </View>
      ) : !openIssues?.length ? (
        <EmptyState
          icon={<CheckCircle size={32} color={colors.success} strokeWidth={1.5} />}
          title={t("instructor.vehicles.noIssues")}
          asCard
        />
      ) : (
        openIssues.map((issue: VehicleIssueReport) => {
          const dateStr = format(parseISO(issue.created_at), "dd.MM.yyyy", { locale: de });
          const categoryLabel =
            t(`instructor.vehicles.categories.${issue.category}`) || issue.category;
          const severityLabel =
            t(`instructor.vehicles.severities.${issue.severity}`) || issue.severity;
          const statusLabel = t(`instructor.vehicles.statuses.${issue.status}`) || issue.status;
          const isResolving = resolvingIssueId === issue.id;

          return (
            <View key={issue.id} style={styles.issueCard}>
              <View style={styles.issueHeader}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryText}>{categoryLabel}</Text>
                </View>
                <Text style={styles.statusText}>{statusLabel}</Text>
              </View>
              <Text style={styles.issueDescription}>{issue.description}</Text>
              <View style={styles.issueFooter}>
                <Text style={styles.severityText}>{severityLabel}</Text>
                <Text style={styles.dateText}>{dateStr}</Text>
              </View>

              {/* Resolve button */}
              {!isResolving && (
                <TouchableOpacity
                  style={styles.resolveButton}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setResolvingIssueId(issue.id);
                    setResolutionNotes("");
                  }}
                  activeOpacity={0.7}
                >
                  <CheckCircle size={16} color={colors.success} strokeWidth={2} />
                  <Text style={styles.resolveButtonText}>
                    {t("instructor.vehicles.resolveIssue")}
                  </Text>
                </TouchableOpacity>
              )}

              {/* Resolve form */}
              {isResolving && (
                <View style={styles.resolveForm}>
                  <Text style={styles.resolveFormLabel}>
                    {t("instructor.vehicles.resolveIssueNotes")}
                  </Text>
                  <TextInput
                    style={styles.resolveTextArea}
                    value={resolutionNotes}
                    onChangeText={(text) => setResolutionNotes(sanitizeTextInput(text))}
                    placeholder={t("instructor.vehicles.resolveIssueNotesPlaceholder")}
                    placeholderTextColor={colors.textSecondary}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                  <View style={styles.resolveActions}>
                    <TouchableOpacity
                      style={styles.resolveCancelButton}
                      onPress={() => {
                        setResolvingIssueId(null);
                        setResolutionNotes("");
                      }}
                    >
                      <Text style={styles.resolveCancelText}>{t("common.cancel")}</Text>
                    </TouchableOpacity>
                    <Button
                      title={t("instructor.vehicles.resolveIssue")}
                      onPress={() =>
                        resolveMutation.mutate({ issueId: issue.id, notes: resolutionNotes.trim() })
                      }
                      loading={resolveMutation.isPending}
                      disabled={!resolutionNotes.trim()}
                      style={{ flex: 0, minWidth: 120 }}
                    />
                  </View>
                </View>
              )}
            </View>
          );
        })
      )}

      <FeedbackModalComponent />
    </View>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const useListStyles = createThemedStyles((colors) => ({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  countBadge: {
    backgroundColor: colors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing[1],
  },
  countBadgeText: {
    color: common.white,
    fontSize: 12,
    fontWeight: "700",
  },
  loadingContainer: {
    padding: spacing[4],
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  issueCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
  },
  issueHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[2],
  },
  categoryBadge: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.warning,
  },
  issueDescription: {
    fontSize: 14,
    color: colors.text,
    marginBottom: spacing[2],
  },
  issueFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  severityText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  dateText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  resolveButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginTop: spacing[2],
    paddingTop: spacing[2],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  resolveButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.success,
  },
  resolveForm: {
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  resolveFormLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
  },
  resolveTextArea: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    fontSize: 14,
    color: colors.text,
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[3],
  },
  resolveActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: spacing[3],
  },
  resolveCancelButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  resolveCancelText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: "500",
  },
}));
