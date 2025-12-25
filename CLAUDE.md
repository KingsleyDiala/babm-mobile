# BA Fahrschule Mobile App - Claude Instructions

## Project Overview

Expo (React Native) mobile app for German driving school - student and instructor interfaces.

**App Name:** BA Fahrschule
**Tagline:** "Verbindung zwischen Fahrlehrer und Fahrschüler"

---

## Tech Stack

- **Framework**: Expo SDK 54 + TypeScript
- **Routing**: Expo Router (file-based)
- **State**: Jotai (local) + TanStack Query (server)
- **Forms**: React Hook Form + Zod
- **Icons**: lucide-react-native
- **i18n**: i18n-js + expo-localization (German primary)

---

## Commands

```bash
pnpm start              # Start dev server
pnpm ios                # iOS simulator
pnpm android            # Android emulator
pnpm web                # Web browser
pnpm lint               # Check linting
pnpm lint:fix           # Fix linting issues
pnpm format             # Format code
pnpm typecheck          # TypeScript check
pnpm test               # Run tests
pnpm code-quality       # Format + lint + typecheck
```

---

## Architecture (Enterprise Pattern)

### Folder Structure Philosophy

- **app/** - Only routing/screens, minimal logic
- **src/api/** - API layer (axios calls only)
- **src/hooks/** - Business logic via custom hooks
- **src/store/** - Jotai atoms for local state
- **src/components/** - Reusable UI components
- **src/services/** - Non-API services (storage, push, analytics)
- **src/types/** - TypeScript interfaces/types
- **src/utils/** - Pure utility functions

### Data Flow

```
Screen → Hook → API → Backend
         ↓
       Jotai (local state)
         ↓
       TanStack Query (server state cache)
```

### Component Architecture

- **Screens**: Compose hooks + components, handle navigation
- **Components**: Pure UI, receive data via props
- **Hooks**: Encapsulate business logic, call APIs
- **API**: HTTP calls only, no business logic

---

## Conventions

### Naming

- **Files**: kebab-case (`user-profile.tsx`)
- **Components**: PascalCase (`UserProfile`)
- **Functions**: camelCase (`getUserById`)
- **Types**: PascalCase (`UserResponse`)
- **API files**: `*.api.ts` (`auth.api.ts`)
- **Hook files**: `use*.ts` (`useAuth.ts`)
- **Atom files**: `*.atom.ts` (`auth.atom.ts`)

### Language

- **German** for UI text (primary language)
- **English** for code and comments

---

## Component Pattern

```typescript
"use client"; // Not needed in RN, but convention for clarity

import { StyleSheet, View, Text } from "react-native";
import { useTranslation } from "@/i18n";
import { colors } from "@/theme";

interface Props {
  title: string;
  onPress?: () => void;
}

export function MyComponent({ title, onPress }: Props) {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t(title)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 16,
    color: colors.text,
  },
});
```

---

## API Pattern

```typescript
// src/api/auth.api.ts
import { apiClient } from "./client";
import type { LoginRequest, LoginResponse } from "@/types";

export const authApi = {
  login: (data: LoginRequest) => apiClient.post<LoginResponse>("/auth/login", data),

  logout: () => apiClient.post("/auth/logout"),
};

// In hooks - use TanStack Query
import { useMutation, useQuery } from "@tanstack/react-query";

export function useLogin() {
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      // Handle success
    },
  });
}
```

---

## Swipeable Card Actions

| Context             | Left Swipe     | Right Swipe   |
| ------------------- | -------------- | ------------- |
| Student Lessons     | Cancel Request | View Details  |
| Student Booking     | Cancel         | View Status   |
| Instructor Requests | Reject         | Approve       |
| Instructor Students | Block          | View Progress |
| Instructor Lessons  | Cancel         | Complete      |

---

## Critical Rules

1. **German is PRIMARY** - All UI text in German first
2. **Never hardcode strings** - Use i18n translation keys
3. **Support dark mode** - ALL screens must support dark mode
4. **Use Lucide icons** - Consistent icon library
5. **Follow existing patterns** - Check similar components first
6. **Custom illustrations** - Use for lesson type cards (visual appeal)
7. **Remember user type** - Skip selection screen on return
8. **"Book Again" feature** - Pre-fill wizard from past lessons
9. **Buttery smooth animations** - Always use react-native-reanimated for 60fps animations

---

## Animation Guidelines

### Core Principles

- **Always 60fps** - Use react-native-reanimated for all animations (runs on UI thread)
- **Native driver** - Never use JS-driven animations for performance-critical UI
- **Smooth transitions** - Use expo-router's native stack transitions
- **Gesture-driven** - Use react-native-gesture-handler for interactive animations

### Animation Libraries

```typescript
// PREFERRED: react-native-reanimated (UI thread, 60fps)
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  Easing,
} from "react-native-reanimated";

// For gestures
import { Gesture, GestureDetector } from "react-native-gesture-handler";
```

### Common Patterns

```typescript
// Smooth spring animation
const scale = useSharedValue(1);
const animatedStyle = useAnimatedStyle(() => ({
  transform: [{ scale: withSpring(scale.value) }],
}));

// Timing with easing
const opacity = useSharedValue(0);
const fadeIn = useAnimatedStyle(() => ({
  opacity: withTiming(opacity.value, {
    duration: 300,
    easing: Easing.bezier(0.25, 0.1, 0.25, 1),
  }),
}));

// Page transitions - use layout animations
import { FadeIn, FadeOut, SlideInRight } from "react-native-reanimated";
<Animated.View entering={FadeIn} exiting={FadeOut}>
```

### Performance Rules

1. **Use `useAnimatedStyle`** - Not inline styles for animated values
2. **Use `useSharedValue`** - Not useState for animated values
3. **Worklets** - Keep animation logic in worklets (UI thread)
4. **Avoid re-renders** - Animations should not trigger React re-renders
5. **Test on device** - Always test animations on physical devices

---

## Database Migration Rules (Backend)

### CRITICAL: Schema Changes

1. NEVER modify existing columns directly - always create migrations
2. ALWAYS use `pnpm prisma migrate dev --name <descriptive-name>`
3. Test migrations on a copy of production data before deploying
4. Keep migrations small and focused (one feature per migration)
5. NEVER use `prisma db push` in production

### Migration Naming Convention

- `add_push_tokens_table`
- `add_booking_request_status_column`
- `add_instructor_booking_settings`

---

## Before Committing

```bash
pnpm code-quality   # Runs lint:fix + format + typecheck
pnpm test           # Run tests (optional but recommended)
```

Pre-commit hook automatically runs `lint-staged` and `typecheck`.

---

## Environment Variables

Create `.env.local` (never commit this file):

```bash
EXPO_PUBLIC_API_URL=http://localhost:8000/api/v1
```

---

## Style System

### Theme-Aware Styling

Use `useStyles()` hook for theme-aware colors and utilities:

```typescript
import { useStyles, useComponentPresets } from "@/styles";

function MyComponent() {
  const { colors, isDark, spacing, borderRadius } = useStyles();
  const presets = useComponentPresets();

  return (
    <View style={presets.card.padded}>
      <Text style={presets.header.sectionTitle}>Title</Text>
    </View>
  );
}
```

### Component Presets (ALWAYS USE THESE)

Import from `@/styles` and use consistently:

```typescript
const presets = useComponentPresets();

// Cards
presets.card.base; // Standard card with border + shadow
presets.card.padded; // Card with padding included
presets.card.elevated; // Higher shadow
presets.card.flat; // No shadow

// Containers
presets.container.screen; // Full screen container
presets.container.scrollContent; // ScrollView padding
presets.container.rowBetween; // Row with space-between
presets.container.rowCenter; // Row with center alignment

// Headers/Text
presets.header.screenTitle; // Large bold title
presets.header.sectionTitle; // Section heading
presets.header.itemTitle; // Card/item title
presets.text.body; // Body text
presets.text.caption; // Small gray text
presets.text.label; // Form labels

// Sections
presets.section.base; // Standard margin bottom
presets.section.padded; // With horizontal padding

// List Items
presets.listItem.base; // Card-style list item
presets.listItem.divided; // With bottom border

// Icon Backgrounds
presets.iconBackground.small; // 40x40
presets.iconBackground.medium; // 48x48
presets.iconBackground.large; // 56x56

// Settings/Field Rows
presets.fieldRow.base; // Profile info row
presets.settingsRow.base; // Settings toggle row

// Stats
presets.stat.box; // Stat container
presets.stat.value; // Large stat number
presets.stat.label; // Stat description

// Modal
presets.modal.content; // Modal container
presets.modal.title; // Modal heading
presets.modal.actions; // Button container

// Dividers
presets.divider.horizontal; // Simple line
presets.divider.spaced; // With vertical margin
```

### Reusable Layout Components

```typescript
import { ScreenContainer, IconBackground } from "@/components/ui";

// Screen wrapper with SafeArea + ScrollView + theming
<ScreenContainer
  scrollable
  refreshing={isRefreshing}
  onRefresh={handleRefresh}
  padding="base"
>
  {/* content */}
</ScreenContainer>

// Circular icon background
<IconBackground size="medium" color={colors.primary} opacity={15}>
  <Calendar size={20} color={colors.primary} />
</IconBackground>
```

### Theme Colors

```typescript
// Primary
navy: "#003D82"; // Primary buttons, headers
cyan: "#00A8CC"; // Secondary, instructor accent

// Semantic
success: "#2ECC71"; // Completed, verified
warning: "#FF9500"; // Pending, attention
error: "#E74C3C"; // Errors, cancellation

// Neutral (Light Mode)
background: "#E8EDF2"; // Screen background
surface: "#FFFFFF"; // Input backgrounds
card: "#FFFFFF"; // Card backgrounds
text: "#333333";
textSecondary: "#757575";

// Neutral (Dark Mode)
darkBackground: "#121212";
darkSurface: "#1E1E1E";
darkCard: "#2D2D2D";
```

### CRITICAL: Style Consistency Rules

1. **NEVER hardcode card styles** - Use `presets.card.*`
2. **NEVER hardcode section margins** - Use `presets.section.*`
3. **NEVER hardcode header text styles** - Use `presets.header.*`
4. **NEVER hardcode icon backgrounds** - Use `<IconBackground>` or `presets.iconBackground.*`
5. **Use ScreenContainer** for all new screens
6. **Use spacing scale** - `spacing[4]` not `16`
7. **Use borderRadius scale** - `borderRadius.md` not `12`

---

## New Reusable Hooks

### useCopyToClipboard

Copy text with animations and haptic feedback:

```typescript
import { useCopyToClipboard } from "@/hooks";

function CopyButton({ text }: { text: string }) {
  const { isCopied, scaleAnim, copyToClipboard } = useCopyToClipboard();

  return (
    <Pressable onPress={() => copyToClipboard(text)} disabled={isCopied}>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        {isCopied ? <Check size={16} /> : <Copy size={16} />}
      </Animated.View>
    </Pressable>
  );
}
```

### useNestedStackOptions

Consistent stack navigation options for nested screens:

```typescript
import { useNestedStackOptions } from "@/hooks";

function ProfileLayout() {
  const screenOptions = useNestedStackOptions();
  return <Stack screenOptions={screenOptions}>{/* screens */}</Stack>;
}
```

### useInstructorProfile / useStudentProfile

React Query hooks for fetching profile data:

```typescript
const { profile, isLoading, refetch } = useInstructorProfile();
const { profile, isLoading, refetch } = useStudentProfile();
```

---

## Button Component

The Button component is the primary UI button used throughout the app. It supports multiple variants, colors, and sizes.

### Variants

- **solid** (default): Filled background with white text
- **outline**: Transparent with colored border and text
- **ghost**: Transparent with colored text, no border
- **soft**: Light colored background with colored text

### Colors

- **primary** (default): Navy blue
- **secondary**: Cyan
- **danger**: Red
- **success**: Green
- **warning**: Orange

### Sizes

- **sm**: Compact (padding 10/16, fontSize 14)
- **md** (default): Standard (padding 16/24, fontSize 16)
- **lg**: Large (padding 18/28, fontSize 18)

### Usage Examples

```typescript
import { Button } from "@/components/ui";

// Default solid primary button
<Button title="Submit" onPress={handleSubmit} />

// Danger button (solid red)
<Button title="Delete" color="danger" onPress={handleDelete} />

// Outline button with icon
<Button
  title="Logout"
  variant="outline"
  color="danger"
  leftIcon={<LogOut size={18} color={colors.error} />}
  onPress={handleLogout}
  fullWidth
/>

// Ghost button
<Button title="Cancel" variant="ghost" onPress={handleCancel} />

// Small button
<Button title="Upload" size="sm" onPress={handleUpload} />

// Loading state
<Button title="Saving..." loading onPress={handleSave} />
```

---

## New UI Components

### SwipeToAction

Swipeable confirmation button for important actions with haptic feedback:

```typescript
import { SwipeToAction } from "@/components/ui";

<SwipeToAction
  label={t("lessonDetail.completion.swipeToComplete")}
  successLabel={t("lessonDetail.completion.completed")}
  onComplete={handleComplete}
  variant="primary"  // or "danger"
  isLoading={isLoading}
  disabled={!isReady}
  disabledLabel={t("common.pleaseSignFirst")}
/>
```

**Features:**

- Haptic feedback on swipe
- Hint animation to indicate swipeability
- Loading state support
- Disabled state with custom label
- Race condition prevention with refs

### VehicleCarousel

Swipeable carousel for instructor vehicles:

```typescript
<VehicleCarousel vehicles={profile.vehicles} isLoading={isLoading} />
```

### AuthGuard

Protects authenticated routes:

```typescript
<AuthGuard>
  <Stack>{/* protected screens */}</Stack>
</AuthGuard>
```

### ScreenContainer

Consistent screen wrapper with SafeArea and pull-to-refresh:

```typescript
<ScreenContainer scrollable refreshing={refreshing} onRefresh={handleRefresh}>
  {/* content */}
</ScreenContainer>
```

---

## Dependency Management

### Version Policy

- **Always use stable, production-ready versions** of all dependencies
- Run `npx expo install --fix` after adding new packages to ensure Expo compatibility
- Avoid pre-release versions (alpha, beta, rc) unless specifically required

### Updating Dependencies

```bash
# Check for outdated packages
pnpm outdated

# Fix Expo SDK compatibility issues
npx expo install --fix

# Update all dependencies to latest compatible versions
pnpm update

# Verify everything still works
pnpm typecheck && pnpm lint
```

### Key Dependencies (keep up to date)

- **Expo SDK**: Latest stable (currently 54)
- **React Native**: Matched to Expo SDK
- **TypeScript**: Latest stable 5.x
- **Jotai**: Latest stable
- **TanStack Query**: Latest stable v5

---

## Input Validation & Sanitization

Always sanitize user input before processing or sending to API:

```typescript
import {
  sanitizeMileage,
  sanitizeTextInput,
  sanitizeSvgPath,
  isValidSvgPath,
  isValidMileage,
} from "@/utils/validation";

// Numeric input (mileage, etc.)
<TextInput
  value={mileage}
  onChangeText={(text) => setMileage(sanitizeMileage(text))}
  keyboardType="number-pad"
  maxLength={7}
/>

// Text input (remarks, notes)
<TextInput
  value={remarks}
  onChangeText={(text) => setRemarks(sanitizeTextInput(text))}
  maxLength={500}
/>

// SVG path validation (signatures)
const sanitizedPath = sanitizeSvgPath(signaturePath);
if (!isValidSvgPath(sanitizedPath)) {
  // Handle invalid path
}
```

**Available Validators:**

- `sanitizeMileage(input)` - Removes non-numeric characters
- `sanitizeTextInput(input)` - Removes control characters
- `sanitizeSvgPath(path)` - Removes invalid SVG path characters
- `isValidSvgPath(path)` - Validates SVG path format
- `isValidMileage(mileage)` - Checks mileage is in valid range

---

## Important Notes

1. **Primary Language**: German (de) - all user-facing text in German
2. **Backend API**: ba-server on port 8000
3. **Authentication**: JWT with httpOnly cookies + biometric
4. **Booking Flow**: Instructor creates slots → Student requests → Instructor approves
5. **Push Notifications**: expo-notifications (FCM/APNs)
6. **Offline Mode**: Online only (MVP)
7. **Use Stable Versions**: Always prefer stable, production-ready package versions
8. **Always Sanitize Input**: Use validation utilities for all user input
