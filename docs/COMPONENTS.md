# UI Components Documentation

This document covers the reusable UI components available in the BA Fahrschule mobile app.

## Table of Contents

- [Core Components](#core-components)
  - [Button](#button)
  - [Input](#input)
  - [Card](#card)
  - [Avatar](#avatar)
  - [Badge](#badge)
  - [Modal](#modal)
  - [ProgressBar](#progressbar)
- [Layout Components](#layout-components)
  - [PlaceholderScreen](#placeholderscreen)
  - [DashboardHeader](#dashboardheader)
  - [StatCard](#statcard)
  - [SectionHeader](#sectionheader)
  - [EmptyState](#emptystate)
- [Language Components](#language-components)
  - [LanguageSelector](#languageselector)
  - [LanguageToggle](#languagetoggle)

---

## Core Components

### Button

A customizable button component with multiple variants and states.

**Import:**

```tsx
import { Button } from "@/components/ui";
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | required | Button text |
| `onPress` | `() => void` | required | Press handler |
| `variant` | `"primary" \| "secondary" \| "outline" \| "ghost" \| "danger"` | `"primary"` | Visual style |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Button size |
| `fullWidth` | `boolean` | `false` | Expand to full width |
| `loading` | `boolean` | `false` | Show loading spinner |
| `disabled` | `boolean` | `false` | Disable interactions |
| `leftIcon` | `ReactNode` | - | Icon before text |
| `rightIcon` | `ReactNode` | - | Icon after text |

**Examples:**

```tsx
// Primary button
<Button title="Submit" onPress={handleSubmit} />

// Outline button with icon
<Button
  title="Book Lesson"
  variant="outline"
  leftIcon={<Plus size={20} />}
  onPress={handleBook}
/>

// Full-width loading button
<Button
  title="Saving..."
  loading
  fullWidth
  onPress={handleSave}
/>

// Danger button
<Button
  title="Delete"
  variant="danger"
  onPress={handleDelete}
/>
```

---

### Input

Text input component with label, validation, and icons.

**Import:**

```tsx
import { Input } from "@/components/ui";
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | - | Input label |
| `placeholder` | `string` | - | Placeholder text |
| `value` | `string` | - | Input value |
| `onChangeText` | `(text: string) => void` | - | Change handler |
| `error` | `string` | - | Error message |
| `hint` | `string` | - | Helper text |
| `secureTextEntry` | `boolean` | `false` | Password input |
| `leftIcon` | `ReactNode` | - | Icon on left |
| `rightIcon` | `ReactNode` | - | Icon on right |
| `disabled` | `boolean` | `false` | Disable input |

**Examples:**

```tsx
// Basic input
<Input
  label="Email"
  placeholder="your@email.com"
  value={email}
  onChangeText={setEmail}
/>

// Password input with toggle
<Input
  label="Password"
  placeholder="Enter password"
  value={password}
  onChangeText={setPassword}
  secureTextEntry
/>

// Input with error
<Input
  label="Phone"
  value={phone}
  onChangeText={setPhone}
  error="Invalid phone number"
/>

// Input with icon
<Input
  label="Search"
  placeholder="Search students..."
  leftIcon={<Search size={20} />}
  value={query}
  onChangeText={setQuery}
/>
```

---

### Card

Container component for grouping related content.

**Import:**

```tsx
import { Card } from "@/components/ui";
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `variant` | `"default" \| "elevated" \| "outlined" \| "ghost"` | `"default"` | Card style |
| `padding` | `"none" \| "sm" \| "base" \| "lg"` | `"base"` | Internal padding |
| `onPress` | `() => void` | - | Press handler (makes card pressable) |
| `disabled` | `boolean` | `false` | Disable press |
| `style` | `ViewStyle` | - | Additional styles |

**Examples:**

```tsx
// Basic card
<Card>
  <Text>Card content</Text>
</Card>

// Elevated card
<Card variant="elevated" padding="lg">
  <Text>Important content</Text>
</Card>

// Pressable card
<Card onPress={() => router.push("/details")}>
  <Text>Click me</Text>
</Card>
```

---

### Avatar

User avatar with image or initials fallback.

**Import:**

```tsx
import { Avatar } from "@/components/ui";
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `source` | `string \| null` | - | Image URL |
| `name` | `string` | `""` | Name for initials |
| `size` | `"sm" \| "md" \| "lg" \| "xl"` | `"md"` | Avatar size |
| `style` | `ViewStyle` | - | Additional styles |

**Examples:**

```tsx
// Avatar with image
<Avatar
  source="https://example.com/photo.jpg"
  name="Hans Müller"
  size="lg"
/>

// Avatar with initials (no image)
<Avatar name="Hans Müller" size="md" />
```

---

### Badge

Status indicators and labels.

**Import:**

```tsx
import { Badge, StatusBadge } from "@/components/ui";
```

**Badge Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | required | Badge text |
| `variant` | `"default" \| "primary" \| "secondary" \| "success" \| "warning" \| "error" \| "info"` | `"default"` | Color variant |
| `size` | `"sm" \| "md"` | `"md"` | Badge size |
| `icon` | `ReactNode` | - | Icon before text |

**StatusBadge Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `status` | `"pending" \| "confirmed" \| "completed" \| "cancelled" \| "rejected" \| "available" \| "blocked" \| "expired" \| "approved"` | required | Status type |
| `size` | `"sm" \| "md"` | `"md"` | Badge size |

**Examples:**

```tsx
// Custom badge
<Badge label="New" variant="primary" />

// Status badge (auto-translated)
<StatusBadge status="confirmed" />
<StatusBadge status="pending" size="sm" />
```

---

### Modal

Modal dialog for confirmations and forms.

**Import:**

```tsx
import { Modal } from "@/components/ui";
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `visible` | `boolean` | required | Modal visibility |
| `onClose` | `() => void` | required | Close handler |
| `title` | `string` | - | Modal title |
| `children` | `ReactNode` | - | Modal content |

**Example:**

```tsx
<Modal visible={showConfirm} onClose={() => setShowConfirm(false)} title="Confirm Cancellation">
  <Text>Are you sure you want to cancel this lesson?</Text>
  <View style={styles.buttonRow}>
    <Button title="No" variant="ghost" onPress={() => setShowConfirm(false)} />
    <Button title="Yes, Cancel" variant="danger" onPress={handleCancel} />
  </View>
</Modal>
```

---

### ProgressBar

Visual progress indicator.

**Import:**

```tsx
import { ProgressBar } from "@/components/ui";
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `progress` | `number` | required | Progress value (0-100) |
| `color` | `string` | primary | Bar color |
| `backgroundColor` | `string` | - | Track color |
| `height` | `number` | `8` | Bar height |
| `showLabel` | `boolean` | `false` | Show percentage |

**Example:**

```tsx
<ProgressBar progress={35} showLabel />
```

---

## Layout Components

### PlaceholderScreen

Placeholder for screens under development.

**Import:**

```tsx
import { PlaceholderScreen } from "@/components/ui";
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | required | Screen title |
| `message` | `string` | `"Coming soon..."` | Description |
| `icon` | `ReactNode` | - | Icon to display |
| `edges` | `SafeAreaEdge[]` | `["top"]` | Safe area edges |

**Example:**

```tsx
export default function SettingsScreen() {
  const { t } = useTranslation();

  return (
    <PlaceholderScreen title={t("instructor.settings.title")} message={t("common.comingSoon")} />
  );
}
```

---

### DashboardHeader

Header component for dashboard screens with greeting and avatar.

**Import:**

```tsx
import { DashboardHeader } from "@/components/ui";
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `greeting` | `string` | required | Greeting text |
| `title` | `string` | required | Main title |
| `profileImage` | `string \| null` | - | User avatar URL |
| `userName` | `string` | - | Name for initials fallback |
| `rightContent` | `ReactNode` | - | Custom right content |

**Example:**

```tsx
<DashboardHeader
  greeting={t("student.dashboard.greeting", { name: user?.firstName })}
  title={t("student.dashboard.title")}
  profileImage={user?.profileImage}
  userName={`${user?.firstName} ${user?.lastName}`}
/>
```

---

### StatCard

Statistics display card with icon, value, and label.

**Import:**

```tsx
import { StatCard } from "@/components/ui";
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `ReactNode` | required | Icon element |
| `value` | `string \| number` | required | Stat value |
| `label` | `string` | required | Stat label |
| `iconBackgroundColor` | `string` | - | Icon bg color |
| `showIconBackground` | `boolean` | `false` | Show colored circle |
| `onPress` | `() => void` | - | Press handler |

**Example:**

```tsx
<View style={styles.statsRow}>
  <StatCard
    icon={<Clock size={24} color={colors.primary} />}
    value={12}
    label={t("student.dashboard.totalHours")}
  />
  <StatCard
    icon={<Calendar size={24} color={colors.success} />}
    value={8}
    label={t("student.dashboard.completedLessons")}
  />
</View>
```

---

### SectionHeader

Section title with optional action button.

**Import:**

```tsx
import { SectionHeader } from "@/components/ui";
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | required | Section title |
| `actionText` | `string` | - | Action button text |
| `onAction` | `() => void` | - | Action handler |
| `showChevron` | `boolean` | `true` | Show chevron icon |

**Example:**

```tsx
<SectionHeader
  title={t("instructor.dashboard.todaySchedule")}
  actionText={t("common.all")}
  onAction={() => router.push("/(instructor)/schedule")}
/>
```

---

### EmptyState

Display when content is empty.

**Import:**

```tsx
import { EmptyState } from "@/components/ui";
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `ReactNode` | - | Icon to display |
| `title` | `string` | - | Title text |
| `description` | `string` | - | Description text |
| `action` | `ReactNode` | - | Action button |
| `asCard` | `boolean` | `true` | Wrap in card |

**Example:**

```tsx
<EmptyState
  icon={<Calendar size={48} color={colors.textSecondary} />}
  title={t("student.lessons.empty")}
  description={t("student.lessons.emptyDescription")}
  action={<Button title={t("student.dashboard.bookNow")} onPress={() => router.push("/booking")} />}
/>
```

---

## Language Components

### LanguageSelector

Full language selection dropdown.

**Import:**

```tsx
import { LanguageSelector } from "@/components/ui";
```

**Example:**

```tsx
<LanguageSelector />
```

---

### LanguageToggle

Compact language toggle button.

**Import:**

```tsx
import { LanguageToggle } from "@/components/ui";
```

**Example:**

```tsx
<LanguageToggle />
```
