# Custom Hooks Documentation

This document covers the custom React hooks available in the BA Fahrschule mobile app.

## Table of Contents

- [useAuth](#useauth)
- [useTheme](#usetheme)
- [useTranslation](#usetranslation)

---

## useAuth

Centralized hook for authentication state and actions.

**Import:**

```tsx
import { useAuth } from "@/hooks";
// or
import { useAuth } from "@/hooks/useAuth";
```

**Return Type:**

```typescript
interface UseAuthReturn {
  // State
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  userType: UserType | null;
  biometricEnabled: boolean;

  // Derived values
  fullName: string;
  initials: string;

  // Permission helpers
  can: {
    canViewStudents: () => boolean;
    canManageBookings: () => boolean;
    canApproveRequests: () => boolean;
    canCreateLessons: () => boolean;
    canViewProgress: () => boolean;
    isAdmin: () => boolean;
    isInstructor: () => boolean;
    isStudent: () => boolean;
  };

  // Actions
  setUser: (user: AuthUser | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  logout: () => Promise<void>;
}
```

**Usage Examples:**

### Basic Authentication Check

```tsx
function ProfileScreen() {
  const { user, isAuthenticated, fullName, logout } = useAuth();

  if (!isAuthenticated) {
    return <LoginPrompt />;
  }

  return (
    <View>
      <Text>Welcome, {fullName}</Text>
      <Button title="Logout" onPress={logout} />
    </View>
  );
}
```

### Permission-Based UI

```tsx
function DashboardScreen() {
  const { can } = useAuth();

  return (
    <View>
      {can.isInstructor() && (
        <Card onPress={() => router.push("/students")}>
          <Text>Manage Students</Text>
        </Card>
      )}

      {can.canApproveRequests() && (
        <Card onPress={() => router.push("/requests")}>
          <Text>Pending Requests</Text>
        </Card>
      )}

      {can.isStudent() && (
        <Card onPress={() => router.push("/booking")}>
          <Text>Book Lesson</Text>
        </Card>
      )}
    </View>
  );
}
```

### Loading States

```tsx
function App() {
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return <SplashScreen />;
  }

  return isAuthenticated ? <MainNavigator /> : <AuthNavigator />;
}
```

### Error Handling

```tsx
function LoginScreen() {
  const { error, setError, setLoading, setUser } = useAuth();

  const handleLogin = async (email: string, password: string) => {
    setError(null);
    setLoading(true);

    try {
      const response = await authApi.login({ email, password });
      setUser(response.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      {error && <Text style={styles.error}>{error}</Text>}
      {/* Login form */}
    </View>
  );
}
```

### User Initials for Avatar

```tsx
function Header() {
  const { user, initials, fullName } = useAuth();

  return (
    <View style={styles.header}>
      <Avatar
        source={user?.profileImage}
        name={fullName}
        // If no image, Avatar will display initials like "HM" for "Hans Müller"
      />
    </View>
  );
}
```

---

## useTheme

Hook for accessing theme colors and managing dark/light mode.

**Import:**

```tsx
import { useTheme } from "@/hooks";
// or
import { useTheme } from "@/hooks/useTheme";
```

**Return Type:**

```typescript
interface UseThemeReturn {
  colors: ThemedColors;
  colorScheme: ColorScheme;
  toggleTheme: () => void;
  setTheme: (scheme: ColorScheme) => void;
}

interface ThemedColors {
  // Core colors
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;

  // Semantic colors
  success: string;
  warning: string;
  error: string;
  info: string;

  // Common (same in light/dark)
  common: {
    white: string;
    black: string;
  };
}
```

**Usage Examples:**

### Applying Theme Colors

```tsx
function MyComponent() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={{ color: colors.text }}>Hello World</Text>
      <Text style={{ color: colors.textSecondary }}>Subtitle</Text>
    </View>
  );
}
```

### Theme Toggle

```tsx
function SettingsScreen() {
  const { colorScheme, toggleTheme } = useTheme();

  return (
    <View>
      <Text>Current theme: {colorScheme}</Text>
      <Button title="Toggle Theme" onPress={toggleTheme} />
    </View>
  );
}
```

### Conditional Styling

```tsx
function StatusIndicator({ isActive }: { isActive: boolean }) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.indicator,
        {
          backgroundColor: isActive ? colors.success : colors.error,
        },
      ]}
    />
  );
}
```

---

## useTranslation

Hook for internationalization (i18n) with German/English support.

**Import:**

```tsx
import { useTranslation } from "@/i18n";
```

**Return Type:**

```typescript
interface UseTranslationReturn {
  t: (key: string, params?: Record<string, string | number>) => string;
  locale: Locale; // "de" | "en"
  setLocale: (locale: Locale) => void;
  locales: Locale[];
  localeNames: Record<Locale, string>;
  localeFlags: Record<Locale, string>;
}
```

**Usage Examples:**

### Basic Translation

```tsx
function WelcomeScreen() {
  const { t } = useTranslation();

  return (
    <View>
      <Text>{t("common.welcome")}</Text>
      <Button title={t("auth.login.submit")} onPress={handleLogin} />
    </View>
  );
}
```

### Translation with Parameters

```tsx
function Greeting() {
  const { t } = useTranslation();
  const user = useAtomValue(authUserAtom);

  return <Text>{t("student.dashboard.greeting", { name: user?.firstName || "" })}</Text>;
}
```

### Language Switching

```tsx
function LanguageSettings() {
  const { locale, setLocale, localeNames, localeFlags } = useTranslation();

  return (
    <View>
      <Text>
        Current: {localeNames[locale]} {localeFlags[locale]}
      </Text>

      <Button
        title="Deutsch"
        onPress={() => setLocale("de")}
        variant={locale === "de" ? "primary" : "outline"}
      />
      <Button
        title="English"
        onPress={() => setLocale("en")}
        variant={locale === "en" ? "primary" : "outline"}
      />
    </View>
  );
}
```

### Status Translations

```tsx
function LessonStatus({ status }: { status: string }) {
  const { t } = useTranslation();

  // Uses keys like "status.confirmed", "status.pending", etc.
  return <Badge label={t(`status.${status}`)} />;
}
```

### Form Validation Messages

```tsx
function LoginForm() {
  const { t } = useTranslation();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!email) {
      newErrors.email = t("validation.required");
    } else if (!isValidEmail(email)) {
      newErrors.email = t("validation.email");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  return (
    <View>
      <Input
        label={t("auth.login.email")}
        value={email}
        onChangeText={setEmail}
        error={errors.email}
      />
    </View>
  );
}
```

---

## Best Practices

### 1. Combine Hooks Efficiently

```tsx
function StudentDashboard() {
  const { user, can, fullName } = useAuth();
  const { colors } = useTheme();
  const { t } = useTranslation();

  // All hooks at the top level
  // ...rest of component
}
```

### 2. Memoize Expensive Computations

```tsx
function LessonList({ lessons }) {
  const { t } = useTranslation();

  // Memoize filtered/sorted data
  const upcomingLessons = useMemo(() => lessons.filter((l) => isFuture(l.startTime)), [lessons]);

  return (
    <SectionHeader title={t("student.lessons.upcoming")} />
    // ...
  );
}
```

### 3. Handle Loading and Error States

```tsx
function DataScreen() {
  const { isLoading, error } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return <ErrorMessage message={error} />;
  }

  return <Content />;
}
```
