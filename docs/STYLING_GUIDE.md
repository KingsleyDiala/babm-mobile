# BABM Mobile Styling Guide

This guide documents the StyleSheet-based theming system used in the babm-mobile app after migrating from NativeWind/Tailwind CSS.

## Overview

The app uses a custom theming system built on React Native's `StyleSheet` API with:

- Theme-aware colors that automatically switch between light/dark mode
- Memoized style factories for performance
- Type-safe design tokens (spacing, colors, typography)
- Jotai for theme preference persistence

## Quick Start

```tsx
import { useStyles, createThemedStyles } from "@/styles";

function MyComponent() {
  const { colors, spacing, fontSize } = useStyles();
  const styles = useMyStyles();

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>Hello</Text>
    </View>
  );
}

const useMyStyles = createThemedStyles((colors) => ({
  container: {
    backgroundColor: colors.background,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
  },
}));
```

---

## Core Concepts

### 1. Theme Colors

Theme colors automatically adapt to light/dark mode:

```tsx
const { colors } = useStyles();

// Theme-aware colors (change with mode)
colors.background; // #F8FAFC (light) / #121212 (dark)
colors.surface; // #FFFFFF (light) / #1E1E1E (dark)
colors.text; // #333333 (light) / #FFFFFF (dark)
colors.textSecondary; // #757575 (light) / #B0B0B0 (dark)
colors.border; // #E0E0E0 (light) / #3D3D3D (dark)

// Static semantic colors (same in both modes)
colors.primary; // #00A8CC
colors.success; // #2ECC71
colors.warning; // #FF9500
colors.error; // #E74C3C
```

### 2. Design Tokens

Access design tokens through `useStyles()`:

```tsx
const { spacing, fontSize, borderRadius, shadows } = useStyles();

// Spacing scale (4px base)
spacing[1]; // 4
spacing[2]; // 8
spacing[4]; // 16
spacing[6]; // 24

// Font sizes
fontSize.xs; // 12
fontSize.sm; // 14
fontSize.base; // 16
fontSize.lg; // 18
fontSize.xl; // 20

// Border radius
borderRadius.sm; // 4
borderRadius.base; // 8
borderRadius.md; // 12
borderRadius.lg; // 16
borderRadius.full; // 9999

// Shadows (iOS + Android)
shadows.sm; // Subtle shadow
shadows.base; // Default shadow
shadows.md; // Medium shadow
shadows.lg; // Large shadow
```

### 3. Static Color Palettes

For colors that don't change with theme:

```tsx
const { palette } = useStyles();

// Brand colors
palette.primary.cyan; // #00A8CC
palette.primary.navy; // #003D82

// Semantic colors
palette.semantic.success; // #2ECC71
palette.semantic.error; // #E74C3C

// Status colors
palette.status.pending; // #FF9500
palette.status.confirmed; // #2ECC71
palette.status.cancelled; // #E74C3C

// Lesson type colors
palette.lessonTypes.normal; // #003D82
palette.lessonTypes.highway; // #16A085
palette.lessonTypes.exam; // #C0392B
```

---

## Creating Styles

### Method 1: `createThemedStyles` (Recommended)

For styles that depend on theme colors. Styles are memoized and only recreate when theme changes.

```tsx
import { createThemedStyles } from "@/styles";

const useCardStyles = createThemedStyles((colors, isDark) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "600",
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
  },
}));

function Card() {
  const styles = useCardStyles();
  // ...
}
```

### Method 2: `createStyles` (Static)

For styles that don't depend on theme:

```tsx
import { createStyles } from "@/styles";

const styles = createStyles({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
});
```

### Method 3: Inline with `useStyles`

For dynamic or one-off styles:

```tsx
function Badge({ type }: { type: "success" | "error" }) {
  const { colors, palette } = useStyles();

  const badgeColor = type === "success" ? palette.semantic.success : palette.semantic.error;

  return (
    <View
      style={{
        backgroundColor: badgeColor + "20",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
      }}
    >
      <Text style={{ color: badgeColor }}>{type}</Text>
    </View>
  );
}
```

---

## Theme Provider Setup

The theme system is initialized in `app/_layout.tsx`:

```tsx
import { ThemeProvider } from "@/styles";

export default function RootLayout() {
  return <ThemeProvider>{/* Your app */}</ThemeProvider>;
}
```

### Controlling Theme Mode

```tsx
import { useThemeMode } from "@/styles";

function ThemeToggle() {
  const { mode, setMode, toggleTheme, isDark } = useThemeMode();

  return (
    <>
      {/* Toggle light/dark */}
      <Button onPress={toggleTheme} title={isDark ? "Light" : "Dark"} />

      {/* Set specific mode */}
      <Button onPress={() => setMode("system")} title="System" />
      <Button onPress={() => setMode("light")} title="Light" />
      <Button onPress={() => setMode("dark")} title="Dark" />
    </>
  );
}
```

---

## API Reference

### `useStyles()`

Returns theme-aware colors and design tokens.

```tsx
interface StylesContext {
  colors: ThemeColors; // Theme-aware colors
  isDark: boolean; // Whether dark mode is active
  shadows: typeof shadows; // Shadow presets
  spacing: typeof spacing; // Spacing scale
  borderRadius: typeof borderRadius;
  fontSize: typeof fontSize;
  fontWeight: typeof fontWeight;
  iconSizes: typeof iconSizes;
  avatarSizes: typeof avatarSizes;
  palette: {
    primary: typeof primary;
    semantic: typeof semantic;
    status: typeof status;
    lessonTypes: typeof lessonTypes;
    common: typeof common;
  };
}
```

### `createThemedStyles(factory)`

Creates a memoized style hook that updates when theme changes.

```tsx
function createThemedStyles<T>(styleFactory: (colors: ThemeColors, isDark: boolean) => T): () => T;
```

### `useThemeMode()`

Access theme mode control.

```tsx
interface ThemeContextType {
  mode: "light" | "dark" | "system";
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}
```

### `useIsDark()`

Simple hook that returns `true` if dark mode is active.

---

## Migration from NativeWind

### Before (NativeWind)

```tsx
import { cn } from "@/utils/cn";

function Card({ active }) {
  return (
    <View
      className={cn("bg-white p-4 rounded-lg border border-gray-200", active && "border-primary")}
    >
      <Text className="text-gray-900 text-lg font-semibold">Title</Text>
    </View>
  );
}
```

### After (StyleSheet)

```tsx
import { useStyles, createThemedStyles } from "@/styles";

function Card({ active }) {
  const { colors } = useStyles();
  const styles = useCardStyles();

  return (
    <View style={[styles.card, active && { borderColor: colors.primary }]}>
      <Text style={styles.title}>Title</Text>
    </View>
  );
}

const useCardStyles = createThemedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "600",
  },
}));
```

### Migration Checklist

- [x] Remove `className` props from all components
- [x] Replace `cn()` utility with style arrays
- [x] Convert Tailwind classes to StyleSheet properties
- [x] Use `colors.xxx` for theme-aware colors
- [x] Use `spacing[n]` for consistent spacing
- [x] Remove NativeWind dependencies from `package.json`
- [x] Delete `tailwind.config.js`, `global.css`, `nativewind-env.d.ts`

---

## Best Practices

### 1. Prefer `createThemedStyles` over inline styles

```tsx
// Good - memoized, performant
const useStyles = createThemedStyles((colors) => ({
  container: { backgroundColor: colors.background },
}));

// Avoid - creates new object every render
<View style={{ backgroundColor: colors.background }} />;
```

### 2. Use design tokens for consistency

```tsx
// Good - consistent spacing
const styles = createThemedStyles((colors) => ({
  container: { padding: 16, gap: 12 },
}));

// Avoid - magic numbers
const styles = createThemedStyles((colors) => ({
  container: { padding: 17, gap: 11 },
}));
```

### 3. Compose styles with arrays

```tsx
<View style={[styles.base, isActive && styles.active, customStyle]} />
```

### 4. Keep theme-dependent styles together

```tsx
// Good - all theme colors in one factory
const useStyles = createThemedStyles((colors) => ({
  container: { backgroundColor: colors.background },
  text: { color: colors.text },
  border: { borderColor: colors.border },
}));
```

---

## Navigation Components

### ScreenHeader

A native-style header component with back button for nested screens.

```tsx
import { ScreenHeader } from "@/components/ui";

function MyScreen() {
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Settings" />
      {/* Screen content */}
    </View>
  );
}
```

**Props:**

| Prop              | Type         | Default         | Description                 |
| ----------------- | ------------ | --------------- | --------------------------- |
| `title`           | `string`     | -               | Centered screen title       |
| `showBackButton`  | `boolean`    | `true`          | Show/hide back button       |
| `onBackPress`     | `() => void` | `router.back()` | Custom back action          |
| `rightAction`     | `ReactNode`  | -               | Right side action component |
| `includeSafeArea` | `boolean`    | `true`          | Include safe area inset     |

### useNestedStackOptions

A hook that provides consistent stack navigator options for nested screens.

```tsx
import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

export default function MyLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
```

**Features:**

- Disables default header (screens use ScreenHeader)
- Enables swipe-back gesture navigation
- Applies theme-aware background color
- Slide-from-right animation

---

## File Structure

```
src/styles/
├── index.ts           # Central export
├── theme.ts           # Color palettes, spacing, typography
├── ThemeProvider.tsx  # Theme context and hooks
└── useStyles.ts       # useStyles hook and createThemedStyles
```
