/**
 * Lesson Detail Styles
 * Shared styles for lesson detail screen and its sub-components
 */

import { Dimensions, ViewStyle, TextStyle } from "react-native";
import { createThemedStyles, common } from "@/styles";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export const useScreenStyles = createThemedStyles((colors) => ({
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
    paddingHorizontal: 16,
  },
  moreButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },

  // Not Found
  notFoundContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  notFoundText: {
    fontSize: 16,
    color: colors.textSecondary,
  },

  // Student Hero Section
  studentHero: {
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 12,
  },
  avatarContainer: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  studentNameCentered: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },

  // Status Badge (Large for hero)
  statusBadgeLarge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  statusBadgePlanned: {
    backgroundColor: colors.info + "20",
  },
  statusBadgeInProgress: {
    backgroundColor: colors.primary,
  },
  statusBadgeCompleted: {
    backgroundColor: colors.success,
  },
  statusBadgeCancelled: {
    backgroundColor: colors.error,
  },
  statusBadgeNoShow: {
    backgroundColor: colors.warning,
  },
  statusBadgeTextLarge: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.info,
  },
  statusBadgeTextLight: {
    color: common.white,
  },

  // Lesson Summary Card
  lessonSummaryCard: {
    backgroundColor: colors.surface,
    marginBottom: 16,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  lessonSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  lessonTypeBadgeLarge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  lessonTypeBadgeText: {
    fontSize: 14,
    fontWeight: "600",
  },
  classBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  classBadgeText: {
    fontSize: 13,
    fontWeight: "600",
  },
  lessonSummaryDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  lessonSummaryDate: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  lessonSummaryDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textSecondary,
  },
  lessonSummaryTime: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },

  // Quick Actions Row
  quickActionsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 24,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  quickActionButton: {
    alignItems: "center",
    gap: 6,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActionLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textSecondary,
  },

  // Price Row
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  paymentBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  paymentBadgePaid: {
    backgroundColor: colors.success + "15",
  },
  paymentBadgeUnpaid: {
    backgroundColor: colors.warning + "15",
  },
  paymentBadgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  paymentStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  paymentStatusText: {
    fontSize: 13,
    fontWeight: "600",
  },
  paymentCard: {
    marginTop: 16,
  },

  // Instructor Remarks Card
  remarksCard: {
    marginTop: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  remarksHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  remarksIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  remarksContent: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 16,
  },
  remarksText: {
    fontSize: 15,
    color: colors.text,
    lineHeight: 22,
    fontStyle: "italic",
  },

  // Info Card
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 16,
  },
  infoIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primary + "12",
    alignItems: "center",
    justifyContent: "center",
  },
  infoContent: {
    flex: 1,
    marginLeft: 14,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  infoValueSecondary: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  infoValueMultiline: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },

  // Route Card
  routeCard: {
    backgroundColor: colors.surface,
    marginTop: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  mapPlaceholder: {
    height: 140,
    backgroundColor: colors.primary + "08",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.primary + "20",
    borderStyle: "dashed",
    gap: 8,
    paddingHorizontal: 16,
  },
  mapPlaceholderPressed: {
    backgroundColor: colors.primary + "15",
  },
  mapPlaceholderText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    textAlign: "center",
  },
  mapPlaceholderHint: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  viewMapButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 999,
  },
  viewMapButtonPressed: {
    opacity: 0.8,
  },
  viewMapButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: common.white,
  },

  // ADK Rating Row (existing ratings in lesson detail)
  adkRatingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  } as ViewStyle,

  // ADK Rating Button
  adkRatingButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 16,
    gap: 12,
  } as ViewStyle,
  adkRatingButtonPressed: {
    opacity: 0.7,
  } as ViewStyle,
  adkRatingIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  } as ViewStyle,
  adkRatingContent: {
    flex: 1,
  } as ViewStyle,
  adkRatingTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  } as TextStyle,
  adkRatingDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  } as TextStyle,

  // Bottom Action
  bottomAction: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  completeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 30,
  },
  completeButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: common.white,
  },
  completeButtonDisabled: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  completeButtonTextDisabled: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textSecondary,
  },

  // Action Sheet Content - Taller versions
  actionSheetContentTall: {
    alignItems: "center",
    paddingTop: 12,
    minHeight: SCREEN_HEIGHT * 0.55,
  },
  actionSheetIconLarge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.error + "15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  actionSheetTitleLarge: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
    textAlign: "center",
  },
  actionSheetDescriptionLarge: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  infoBox: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 16,
    width: "100%",
    marginBottom: 16,
  },
  infoBoxTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 12,
  },
  infoBoxItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  infoBoxDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  infoBoxText: {
    fontSize: 14,
    color: colors.textSecondary,
    flex: 1,
  },
  warningBoxLarge: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: colors.warning + "15",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 28,
    width: "100%",
  },
  warningTextLarge: {
    flex: 1,
    fontSize: 14,
    color: colors.warning,
    fontWeight: "500",
    lineHeight: 20,
  },
  currentDateBoxLarge: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 24,
    width: "100%",
  },
  currentDateContent: {
    flex: 1,
  },
  currentDateLabelLarge: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  currentDateValueLarge: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  currentTimeValue: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  selectionLabelLarge: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    alignSelf: "flex-start",
    marginBottom: 14,
  },
  dateScrollContainerLarge: {
    gap: 12,
    marginBottom: 24,
    paddingRight: 16,
  },
  dateItemLarge: {
    width: 72,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  dateItemSelectedLarge: {
    backgroundColor: colors.primary,
  },
  dateDayNameLarge: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textSecondary,
    marginBottom: 4,
  },
  dateNumberLarge: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
  },
  dateMonthLarge: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.textSecondary,
    marginTop: 2,
  },
  dateTextSelectedLarge: {
    color: common.white,
  },
  timeScrollContainerLarge: {
    gap: 10,
    marginBottom: 24,
    paddingRight: 16,
  },
  timeItemLarge: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  timeItemSelectedLarge: {
    backgroundColor: colors.primary,
  },
  timeTextLarge: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  timeTextSelectedLarge: {
    color: common.white,
  },
  newDateSummary: {
    backgroundColor: colors.success + "15",
    borderRadius: 12,
    padding: 14,
    width: "100%",
    marginBottom: 24,
  },
  newDateSummaryLabel: {
    fontSize: 12,
    color: colors.success,
    marginBottom: 4,
  },
  newDateSummaryValue: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.success,
  },

  // Swipe Action Container
  swipeActionContainer: {
    width: "100%",
    marginBottom: 12,
  },
  swipeActionContainerLarge: {
    width: "100%",
    marginBottom: 16,
  },
  secondaryButtonLarge: {
    paddingVertical: 16,
    alignItems: "center",
    width: "100%",
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textSecondary,
  },

  // Completion Modal
  completionModalContainer: {
    flex: 1,
    justifyContent: "flex-end",
  },
  completionBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#000",
  },
  completionBackdropPressable: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  completionSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    maxHeight: SCREEN_HEIGHT * 0.85,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  completionScrollContent: {
    paddingBottom: 20,
  },
  completionHandleContainer: {
    alignItems: "center",
    paddingVertical: 14,
  },
  completionHandle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  completionCloseButton: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  completionIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginTop: 8,
    marginBottom: 20,
  },
  completionTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    marginBottom: 8,
  },
  completionSubtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 28,
  },
  inputSection: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 10,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },
  inputSuffix: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  mileageHint: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 6,
  },
  mileageError: {
    fontSize: 13,
    color: colors.error,
    marginTop: 6,
  },
  textAreaWrapper: {
    alignItems: "flex-start",
    paddingVertical: 12,
  },
  textArea: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    minHeight: 100,
    width: "100%",
  },
  continueButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 999,
    marginTop: 8,
    marginBottom: 24,
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: common.white,
  },
  backToInfoButton: {
    alignSelf: "flex-start",
    paddingVertical: 8,
    marginBottom: 8,
  },
  backToInfoText: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.primary,
  },

  // Signature
  signatureContainer: {
    marginBottom: 20,
  },
  signatureCanvasWrapper: {
    position: "relative",
  },
  signatureCanvas: {
    backgroundColor: common.white,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: "dashed",
  },
  signaturePlaceholder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  signaturePlaceholderText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  signatureClearButton: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  signatureLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: 8,
  },
  summaryBox: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.text,
    flex: 1,
    textAlign: "right",
  },

  // Payment Step Styles
  paymentAmountContainer: {
    alignItems: "center",
    marginVertical: 20,
    padding: 20,
    backgroundColor: colors.background,
    borderRadius: 16,
  },
  paymentAmountLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  paymentAmountValue: {
    fontSize: 36,
    fontWeight: "700",
    color: colors.text,
  },
  paymentErrorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.error + "15",
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  paymentErrorText: {
    flex: 1,
    fontSize: 13,
    color: colors.error,
  },
  skipPaymentButton: {
    paddingVertical: 16,
    alignItems: "center",
  },
  skipPaymentText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  retryCompletionButton: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginTop: 12,
    alignItems: "center" as const,
  } as ViewStyle,
}));
