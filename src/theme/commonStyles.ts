/**
 * Common Styles
 * Reusable style patterns to eliminate duplication across the app
 */

import { StyleSheet, ViewStyle, TextStyle } from "react-native";
import { spacing, screenPadding, borderRadius } from "./spacing";
import { textStyles } from "./typography";

/**
 * Container styles for screens and sections
 */
export const containerStyles = StyleSheet.create({
  /** Full-screen flex container */
  screen: {
    flex: 1,
  } as ViewStyle,

  /** Standard screen content with padding */
  screenContent: {
    flex: 1,
    padding: screenPadding.horizontal,
  } as ViewStyle,

  /** Centered content container */
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  } as ViewStyle,

  /** Scrollable content area */
  scrollContent: {
    flexGrow: 1,
    padding: screenPadding.horizontal,
  } as ViewStyle,

  /** Row with space-between alignment */
  row: {
    flexDirection: "row",
    alignItems: "center",
  } as ViewStyle,

  /** Row with space-between */
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  } as ViewStyle,

  /** Row with center alignment */
  rowCenter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  } as ViewStyle,

  /** Column layout */
  column: {
    flexDirection: "column",
  } as ViewStyle,
});

/**
 * Card and surface styles
 */
export const surfaceStyles = StyleSheet.create({
  /** Standard card surface */
  card: {
    borderRadius: borderRadius.lg,
    padding: spacing.base,
  } as ViewStyle,

  /** Elevated card with shadow placeholder */
  cardElevated: {
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  } as ViewStyle,

  /** Section container within screens */
  section: {
    marginBottom: spacing.lg,
  } as ViewStyle,

  /** List item container */
  listItem: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
  } as ViewStyle,
});

/**
 * Form and input styles
 */
export const formStyles = StyleSheet.create({
  /** Form container */
  form: {
    gap: spacing.base,
  } as ViewStyle,

  /** Input group (label + input + error) */
  inputGroup: {
    marginBottom: spacing.md,
  } as ViewStyle,

  /** Button row (e.g., Cancel / Submit) */
  buttonRow: {
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.lg,
  } as ViewStyle,

  /** Full-width button */
  buttonFull: {
    marginTop: spacing.lg,
  } as ViewStyle,
});

/**
 * Header styles for screens
 */
export const headerStyles = StyleSheet.create({
  /** Screen header container */
  header: {
    paddingHorizontal: screenPadding.horizontal,
    paddingVertical: spacing.md,
  } as ViewStyle,

  /** Header with bottom border */
  headerBordered: {
    paddingHorizontal: screenPadding.horizontal,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  } as ViewStyle,

  /** Section header */
  sectionHeader: {
    marginBottom: spacing.md,
  } as ViewStyle,
});

/**
 * Text styles extending typography
 */
export const textStylesExtended = StyleSheet.create({
  /** Page title */
  pageTitle: {
    ...textStyles.h2,
    marginBottom: spacing.md,
  } as TextStyle,

  /** Section title */
  sectionTitle: {
    ...textStyles.h4,
    marginBottom: spacing.sm,
  } as TextStyle,

  /** Description text */
  description: {
    ...textStyles.body,
    marginBottom: spacing.base,
  } as TextStyle,

  /** Helper/hint text */
  hint: {
    ...textStyles.bodySmall,
  } as TextStyle,

  /** Error message */
  error: {
    ...textStyles.bodySmall,
  } as TextStyle,

  /** Label text */
  label: {
    ...textStyles.label,
    marginBottom: spacing.xs,
  } as TextStyle,
});

/**
 * Dashboard-specific styles
 */
export const dashboardStyles = StyleSheet.create({
  /** Dashboard header section */
  header: {
    padding: screenPadding.horizontal,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  } as ViewStyle,

  /** Greeting section */
  greeting: {
    marginBottom: spacing.base,
  } as ViewStyle,

  /** Stats grid container */
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginBottom: spacing.lg,
  } as ViewStyle,

  /** Single stat card */
  statCard: {
    flex: 1,
    minWidth: 140,
    padding: spacing.base,
    borderRadius: borderRadius.lg,
  } as ViewStyle,

  /** Quick actions section */
  quickActions: {
    marginBottom: spacing.lg,
  } as ViewStyle,

  /** Action button in grid */
  actionButton: {
    alignItems: "center",
    padding: spacing.md,
    borderRadius: borderRadius.md,
    minWidth: 80,
  } as ViewStyle,
});

/**
 * List styles
 */
export const listStyles = StyleSheet.create({
  /** Empty state container */
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: spacing.xl,
  } as ViewStyle,

  /** List separator */
  separator: {
    height: 1,
    marginHorizontal: screenPadding.horizontal,
  } as ViewStyle,

  /** List footer for loading indicator */
  footer: {
    paddingVertical: spacing.lg,
    alignItems: "center",
  } as ViewStyle,
});

/**
 * Utility styles
 */
export const utilityStyles = StyleSheet.create({
  /** Hidden element */
  hidden: {
    display: "none",
  } as ViewStyle,

  /** Full width */
  fullWidth: {
    width: "100%",
  } as ViewStyle,

  /** Flex 1 */
  flex1: {
    flex: 1,
  } as ViewStyle,

  /** Absolute fill */
  absoluteFill: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  } as ViewStyle,
});

export default {
  container: containerStyles,
  surface: surfaceStyles,
  form: formStyles,
  header: headerStyles,
  text: textStylesExtended,
  dashboard: dashboardStyles,
  list: listStyles,
  utility: utilityStyles,
};
