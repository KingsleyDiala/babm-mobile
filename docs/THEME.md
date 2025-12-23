# Theme & Design System Documentation

This document covers the design system and theming capabilities of the BA Fahrschule mobile app.

## Table of Contents

- [Colors](#colors)
- [Typography](#typography)
- [Spacing](#spacing)
- [Shadows](#shadows)
- [Common Styles](#common-styles)

---

## Colors

The color system supports both light and dark modes with semantic color values.

**Import:**

```tsx
import { colors, getThemedColors, type ColorScheme, type ThemedColors } from "@/theme";
```

### Brand Colors

```typescript
const colors = {
  primary: {
    navy: "#003D82", // Primary navy blue
    navyLight: "#1A5599", // Lighter navy
    navyDark: "#002D61", // Darker navy
  },
  secondary: {
    cyan: "#00BCD4", // Accent cyan
    cyanLight: "#4DD0E1", // Lighter cyan
    cyanDark: "#0097A7", // Darker cyan
  },
  // ...
};
```

### Semantic Colors

```typescript
semantic: {
  success: "#2ECC71",  // Green - confirmations, success states
  warning: "#FF9500",  // Orange - warnings, pending states
  error: "#E74C3C",    // Red - errors, cancellations
  info: "#3498DB",     // Blue - informational
}
```

### Getting Theme Colors

```tsx
import { useTheme } from "@/hooks";

function MyComponent() {
  const { colors, colorScheme } = useTheme();

  return (
    <View style={{ backgroundColor: colors.background }}>
      <Text style={{ color: colors.text }}>Hello</Text>
      <Text style={{ color: colors.textSecondary }}>Subtitle</Text>
    </View>
  );
}
```

### ThemedColors Structure

```typescript
interface ThemedColors {
  // Core
  primary: string;
  secondary: string;
  background: string;
  surface: string;

  // Text
  text: string;
  textSecondary: string;
  textTertiary: string;

  // UI
  border: string;
  divider: string;

  // Semantic
  success: string;
  warning: string;
  error: string;
  info: string;

  // Fixed
  common: {
    white: string;
    black: string;
  };
}
```

---

## Typography

Consistent text styles across the app.

**Import:**

```tsx
import { fontSizes, fontWeights, lineHeights, textStyles, type TextStyleName } from "@/theme";
```

### Font Sizes

```typescript
const fontSizes = {
  "2xs": 10,
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  "2xl": 24,
  "3xl": 30,
  "4xl": 36,
};
```

### Text Styles (Pre-defined)

```typescript
const textStyles = {
  // Headings
  h1: { fontSize: 36, fontWeight: "700", lineHeight: 44 },
  h2: { fontSize: 30, fontWeight: "700", lineHeight: 38 },
  h3: { fontSize: 24, fontWeight: "600", lineHeight: 32 },
  h4: { fontSize: 20, fontWeight: "600", lineHeight: 28 },
  h5: { fontSize: 18, fontWeight: "600", lineHeight: 26 },
  h6: { fontSize: 16, fontWeight: "600", lineHeight: 24 },

  // Body text
  body: { fontSize: 16, fontWeight: "400", lineHeight: 24 },
  bodySmall: { fontSize: 14, fontWeight: "400", lineHeight: 20 },

  // Labels
  label: { fontSize: 14, fontWeight: "500", lineHeight: 20 },
  labelSmall: { fontSize: 12, fontWeight: "500", lineHeight: 16 },
  labelMedium: { fontSize: 14, fontWeight: "500", lineHeight: 20 },

  // Captions
  caption: { fontSize: 12, fontWeight: "400", lineHeight: 16 },
  captionSmall: { fontSize: 10, fontWeight: "400", lineHeight: 14 },
};
```

### Usage

```tsx
import { textStyles } from "@/theme";

const styles = StyleSheet.create({
  title: {
    ...textStyles.h3,
    marginBottom: spacing.md,
  },
  description: {
    ...textStyles.body,
  },
  hint: {
    ...textStyles.caption,
  },
});
```

---

## Spacing

4-point grid system for consistent spacing.

**Import:**

```tsx
import {
  spacing,
  borderRadius,
  iconSizes,
  avatarSizes,
  buttonHeights,
  inputHeights,
  screenPadding,
  cardPadding,
} from "@/theme";
```

### Spacing Scale

```typescript
const spacing = {
  "2xs": 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  "2xl": 32,
  "3xl": 40,
  "4xl": 48,
};
```

### Border Radius

```typescript
const borderRadius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  "2xl": 24,
  full: 9999,
};
```

### Icon Sizes

```typescript
const iconSizes = {
  xs: 12,
  sm: 16,
  md: 20,
  base: 24,
  lg: 28,
  xl: 32,
  "2xl": 40,
};
```

### Avatar Sizes

```typescript
const avatarSizes = {
  sm: 32,
  md: 40,
  lg: 48,
  xl: 64,
};
```

### Component Heights

```typescript
const buttonHeights = {
  sm: 36,
  md: 44,
  lg: 52,
};

const inputHeights = {
  sm: 40,
  md: 48,
  lg: 56,
};
```

### Screen & Card Padding

```typescript
const screenPadding = {
  horizontal: 16,
  vertical: 16,
};

const cardPadding = {
  sm: 12,
  base: 16,
  lg: 20,
};
```

### Usage

```tsx
import { spacing, borderRadius, iconSizes } from "@/theme";
import { Clock } from "lucide-react-native";

const styles = StyleSheet.create({
  container: {
    padding: spacing.base,
    marginBottom: spacing.lg,
    borderRadius: borderRadius.lg,
  },
});

// With icons
<Clock size={iconSizes.md} color={colors.primary} />;
```

---

## Shadows

Platform-aware elevation system.

**Import:**

```tsx
import { shadows, createShadow, getPlatformShadow, type ShadowLevel } from "@/theme";
```

### Shadow Levels

```typescript
type ShadowLevel = "none" | "sm" | "md" | "lg" | "xl";

const shadows = {
  none: { ... },
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  lg: {
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  xl: {
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
};
```

### Usage

```tsx
import { shadows } from "@/theme";

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    ...shadows.md,
  },
  elevatedCard: {
    ...shadows.lg,
  },
});
```

### Custom Shadows

```tsx
import { createShadow } from "@/theme";

const customShadow = createShadow({
  color: "#003D82",
  offsetY: 4,
  opacity: 0.2,
  radius: 8,
  elevation: 4,
});
```

---

## Common Styles

Pre-built style patterns to reduce boilerplate.

**Import:**

```tsx
import {
  containerStyles,
  surfaceStyles,
  formStyles,
  headerStyles,
  textStylesExtended,
  dashboardStyles,
  listStyles,
  utilityStyles,
  commonStyles, // default export with all styles
} from "@/theme";
```

### Container Styles

```typescript
containerStyles.screen; // Full-screen flex container
containerStyles.screenContent; // With padding
containerStyles.centered; // Centered content
containerStyles.scrollContent; // Scrollable
containerStyles.row; // Horizontal row
containerStyles.rowBetween; // Row with space-between
containerStyles.rowCenter; // Centered row
containerStyles.column; // Vertical column
```

**Usage:**

```tsx
<SafeAreaView style={[containerStyles.screen, { backgroundColor: colors.background }]}>
  <ScrollView contentContainerStyle={containerStyles.scrollContent}>
    <View style={containerStyles.rowBetween}>
      <Text>Left</Text>
      <Text>Right</Text>
    </View>
  </ScrollView>
</SafeAreaView>
```

### Surface Styles

```typescript
surfaceStyles.card; // Standard card
surfaceStyles.cardElevated; // With shadow
surfaceStyles.section; // Section container
surfaceStyles.listItem; // List item row
```

### Form Styles

```typescript
formStyles.form; // Form container with gap
formStyles.inputGroup; // Label + input + error
formStyles.buttonRow; // Cancel/Submit buttons
formStyles.buttonFull; // Full-width button
```

**Usage:**

```tsx
<View style={formStyles.form}>
  <View style={formStyles.inputGroup}>
    <Input label="Email" value={email} onChangeText={setEmail} />
  </View>
  <View style={formStyles.inputGroup}>
    <Input label="Password" value={password} onChangeText={setPassword} />
  </View>
  <View style={formStyles.buttonRow}>
    <Button title="Cancel" variant="ghost" onPress={handleCancel} />
    <Button title="Submit" onPress={handleSubmit} />
  </View>
</View>
```

### Header Styles

```typescript
headerStyles.header; // Screen header
headerStyles.headerBordered; // With bottom border
headerStyles.sectionHeader; // Section title
```

### Dashboard Styles

```typescript
dashboardStyles.header; // Dashboard header area
dashboardStyles.greeting; // Greeting section
dashboardStyles.statsGrid; // Stats row with wrap
dashboardStyles.statCard; // Individual stat card
dashboardStyles.quickActions; // Action buttons section
dashboardStyles.actionButton; // Single action button
```

### List Styles

```typescript
listStyles.emptyState; // Empty list message
listStyles.separator; // List divider
listStyles.footer; // Loading footer
```

### Utility Styles

```typescript
utilityStyles.hidden; // display: none
utilityStyles.fullWidth; // width: 100%
utilityStyles.flex1; // flex: 1
utilityStyles.absoluteFill; // Position absolute fill
```

---

## Complete Example

```tsx
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/hooks";
import {
  spacing,
  textStyles,
  borderRadius,
  shadows,
  containerStyles,
  dashboardStyles,
} from "@/theme";
import { Card, DashboardHeader, StatCard, SectionHeader } from "@/components/ui";

export default function DashboardScreen() {
  const { colors } = useTheme();

  return (
    <SafeAreaView
      style={[containerStyles.screen, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <DashboardHeader greeting="Guten Morgen" title="Dashboard" userName="Hans Müller" />

        <View style={dashboardStyles.statsGrid}>
          <StatCard icon={<Clock size={24} color={colors.primary} />} value={12} label="Stunden" />
          <StatCard
            icon={<Calendar size={24} color={colors.success} />}
            value={8}
            label="Fahrstunden"
          />
        </View>

        <SectionHeader title="Heute" actionText="Alle" onAction={() => {}} />

        <Card style={styles.lessonCard}>
          <Text style={[textStyles.h6, { color: colors.text }]}>10:00 - 11:30</Text>
          <Text style={[textStyles.body, { color: colors.textSecondary }]}>Normale Fahrstunde</Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.base,
    paddingBottom: spacing["3xl"],
  },
  lessonCard: {
    padding: spacing.base,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
});
```
