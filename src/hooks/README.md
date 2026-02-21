# Custom Hooks

Reusable React hooks for the BABM mobile app.

## Table of Contents

- [useTheme](#usetheme)
- [useAuth](#useauth)
- [useCopyToClipboard](#usecopytoclipboard)
- [useNestedStackOptions](#usenestedstackoptions)
- [useStaggeredAnimation](#usestaggeredanimation)
- [useInstructorProfile](#useinstructorprofile)
- [useStudentProfile](#usestudentprofile)
- [useAvailability](#useavailability)

---

## Hooks

### useTheme

Returns theme colors and dark mode state.

```tsx
import { useTheme } from "@/hooks";

function MyComponent() {
  const { colors, isDark, toggleTheme } = useTheme();

  return (
    <View style={{ backgroundColor: colors.background }}>
      <Text style={{ color: colors.text }}>Hello</Text>
      <Switch value={isDark} onValueChange={toggleTheme} />
    </View>
  );
}
```

---

### useAuth

Authentication state and user management.

```tsx
import { useAuth } from "@/hooks";

function MyComponent() {
  const { user, isAuthenticated, setUser, setLoading } = useAuth();

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return <Dashboard user={user} />;
}
```

---

### useStaggeredAnimation

Creates staggered fade-in animations for multiple elements.

```tsx
import { useStaggeredAnimation } from "@/hooks";
import { Animated } from "react-native";

function Dashboard() {
  // Create animations for 4 sections
  const { animations, start, reset } = useStaggeredAnimation({ count: 4 });
  const [headerAnim, statsAnim, actionsAnim, contentAnim] = animations;

  return (
    <View>
      <Animated.View style={{ opacity: headerAnim }}>
        <Header />
      </Animated.View>
      <Animated.View style={{ opacity: statsAnim }}>
        <Stats />
      </Animated.View>
      <Animated.View style={{ opacity: actionsAnim }}>
        <QuickActions />
      </Animated.View>
      <Animated.View style={{ opacity: contentAnim }}>
        <Content />
      </Animated.View>
    </View>
  );
}
```

**Options:**

| Option         | Type      | Default  | Description                     |
| -------------- | --------- | -------- | ------------------------------- |
| `count`        | `number`  | Required | Number of elements to animate   |
| `staggerDelay` | `number`  | `150`    | Delay between each element (ms) |
| `duration`     | `number`  | `400`    | Animation duration (ms)         |
| `autoStart`    | `boolean` | `true`   | Start animation on mount        |

**Returns:**

| Property     | Type               | Description                  |
| ------------ | ------------------ | ---------------------------- |
| `animations` | `Animated.Value[]` | Array of animated values     |
| `start`      | `() => void`       | Manually start the animation |
| `reset`      | `() => void`       | Reset all values to 0        |

**Animation Timing:**

- Element 0: 0ms delay
- Element 1: 150ms delay
- Element 2: 300ms delay
- Element 3: 450ms delay
- ...and so on

This creates a pleasing cascade effect where each section fades in sequentially.

---

### useCopyToClipboard

Copies text to clipboard with visual animations and haptic feedback.

```tsx
import { useCopyToClipboard } from "@/hooks";
import { Animated, Pressable, Text, View } from "react-native";
import { Copy, Check } from "lucide-react-native";

function CopyButton({ textToCopy }: { textToCopy: string }) {
  const { isCopied, scaleAnim, checkAnim, copyToClipboard } = useCopyToClipboard();

  return (
    <Pressable onPress={() => copyToClipboard(textToCopy)} disabled={isCopied}>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        {isCopied ? (
          <Animated.View style={{ opacity: checkAnim }}>
            <Check size={16} color="green" />
            <Text>Copied!</Text>
          </Animated.View>
        ) : (
          <View>
            <Copy size={16} color="blue" />
            <Text>Copy</Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}
```

**Options:**

| Option          | Type      | Default | Description                             |
| --------------- | --------- | ------- | --------------------------------------- |
| `resetDelay`    | `number`  | `2000`  | Time before resetting copied state (ms) |
| `enableHaptics` | `boolean` | `true`  | Enable haptic feedback on copy          |

**Returns:**

| Property          | Type                              | Description                       |
| ----------------- | --------------------------------- | --------------------------------- |
| `isCopied`        | `boolean`                         | Whether content was just copied   |
| `scaleAnim`       | `Animated.Value`                  | Scale animation for bounce effect |
| `checkAnim`       | `Animated.Value`                  | Opacity animation for checkmark   |
| `copyToClipboard` | `(text: string) => Promise<bool>` | Copy function, returns success    |

**Features:**

- Bounce animation on the copy button
- Checkmark fade-in animation on success
- Haptic feedback (success/error)
- Auto-reset after configurable delay
- Prevents double-tap during cooldown
- Memory leak safe (cleanup on unmount)

---

### useNestedStackOptions

Provides consistent stack screen options for nested navigators with swipe-back support.

```tsx
import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

function ProfileLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
      <Stack.Screen name="edit" />
    </Stack>
  );
}
```

**Returns:**

| Property           | Value                 | Description                  |
| ------------------ | --------------------- | ---------------------------- |
| `headerShown`      | `false`               | Hides native header          |
| `contentStyle`     | `{ backgroundColor }` | Theme-aware background color |
| `animation`        | `"slide_from_right"`  | Slide animation on push      |
| `gestureEnabled`   | `true`                | Enables swipe-back gesture   |
| `gestureDirection` | `"horizontal"`        | Horizontal swipe direction   |
| `presentation`     | `"card"`              | Card-style presentation      |

**Use Cases:**

- Profile sub-screens (edit profile, change password)
- Settings sections
- Any nested stack that needs consistent navigation

---

### useInstructorProfile

Fetches and manages instructor profile data with React Query.

```tsx
import { useInstructorProfile } from "@/hooks";

function InstructorProfile() {
  const { profile, isLoading, isError, error, refetch } = useInstructorProfile();

  if (isLoading) return <Skeleton />;
  if (isError) return <ErrorState message={error.message} />;

  return (
    <View>
      <Text>
        {profile.first_name} {profile.last_name}
      </Text>
      <Text>{profile.email}</Text>
      <VehicleCarousel vehicles={profile.vehicles} />
    </View>
  );
}
```

**Returns:**

| Property           | Type                | Description                  |
| ------------------ | ------------------- | ---------------------------- |
| `profile`          | `InstructorProfile` | Full instructor profile data |
| `isLoading`        | `boolean`           | Initial loading state        |
| `isInitialLoading` | `boolean`           | True only on first fetch     |
| `isError`          | `boolean`           | Whether fetch failed         |
| `error`            | `Error \| null`     | Error object if failed       |
| `refetch`          | `() => void`        | Manually refetch data        |

**Profile Data Includes:**

- Personal info (name, email, phone, address)
- License details (number, classes, expiry)
- Assigned vehicles
- Work schedule/availability
- Statistics (lessons, students, ratings)

---

### useStudentProfile

Fetches and manages student profile data with React Query.

```tsx
import { useStudentProfile } from "@/hooks";

function StudentProfile() {
  const { profile, isLoading, refetch } = useStudentProfile();

  if (isLoading) return <Skeleton />;

  return (
    <View>
      <Text>
        {profile.first_name} {profile.last_name}
      </Text>
      <Text>Progress: {profile.progress}%</Text>
    </View>
  );
}
```

**Returns:**

| Property           | Type             | Description               |
| ------------------ | ---------------- | ------------------------- |
| `profile`          | `StudentProfile` | Full student profile data |
| `isLoading`        | `boolean`        | Initial loading state     |
| `isInitialLoading` | `boolean`        | True only on first fetch  |
| `isError`          | `boolean`        | Whether fetch failed      |
| `error`            | `Error \| null`  | Error object if failed    |
| `refetch`          | `() => void`     | Manually refetch data     |

**Profile Data Includes:**

- Personal info (name, email, phone, birthdate)
- Assigned instructor
- Lesson history and progress
- Documents status
- Emergency contact

---

### useAvailability

Manages instructor weekly availability data with update functionality.

```tsx
import { useAvailability } from "@/hooks";

function AvailabilityScreen() {
  const { availabilityByDay, isLoading, updateDayAvailability, isUpdating } = useAvailability();

  const handleUpdate = async (id: string) => {
    await updateDayAvailability(id, {
      from_time: "09:00",
      till_time: "17:00",
      is_available: true,
    });
  };

  return (
    <View>
      {availabilityByDay.map(({ day, availability }) => (
        <DayRow
          key={day}
          day={day}
          availability={availability}
          onPress={() => handleUpdate(availability?.id)}
        />
      ))}
    </View>
  );
}
```

**Returns:**

| Property                | Type                    | Description                          |
| ----------------------- | ----------------------- | ------------------------------------ |
| `availabilityByDay`     | `AvailabilityByDay[]`   | All 7 days with availability or null |
| `isLoading`             | `boolean`               | Initial loading state                |
| `isRefetching`          | `boolean`               | Background refetch state             |
| `error`                 | `string \| null`        | Error message if fetch failed        |
| `refetch`               | `() => void`            | Manually refetch data                |
| `updateDayAvailability` | `(id, data) => Promise` | Update a day's availability          |
| `isUpdating`            | `boolean`               | Whether update is in progress        |
| `updateError`           | `string \| null`        | Error message if update failed       |

**AvailabilityByDay Structure:**

```typescript
interface AvailabilityByDay {
  day: Day; // MONDAY, TUESDAY, etc.
  availability: Availability | null; // null if no slot exists
}
```

**Features:**

- Organizes availability by day (Monday to Sunday)
- Filters out soft-deleted slots
- Invalidates profile cache on successful update
- Extracts error messages for display

---

## Booking Hooks

### useBookingRequest

Manages booking request creation, listing, and cancellation.

```tsx
import { useBookingRequest } from "@/hooks";

const {
  requests, // Booking requests list
  isLoading, // List loading state
  pendingCount, // Count of pending requests
  submitBooking, // Submit current booking from wizard
  isSubmitting, // Submission in progress
  createBooking, // TanStack mutation for creating
  cancelBooking, // TanStack mutation for cancellation
} = useBookingRequest({
  studentId: "student-123",
  classId: "class-456",
  basePricePerSlot: 50,
  enableList: true,
});

// Submit booking from wizard state
await submitBooking();
```

**Options:**

| Option              | Type            | Default  | Description                        |
| ------------------- | --------------- | -------- | ---------------------------------- |
| `studentId`         | `string`        | required | Student ID                         |
| `classId?`          | `string`        | -        | Class ID (required for submission) |
| `basePricePerSlot?` | `number`        | `50`     | Price per 45-min slot in EUR       |
| `status?`           | `BookingStatus` | -        | Status filter for listing          |
| `enableList?`       | `boolean`       | `false`  | Enable list query                  |

**Price Calculation:**

- Price is calculated as: `numberOfSlots × basePricePerSlot`
- Server validates final pricing on submission

---

### useAvailableSlots

Fetches available time slots for an instructor.

```tsx
import { useAvailableSlots } from "@/hooks";

const {
  days, // Array of available days with slots
  isLoading, // Loading state
  isFetching, // Background refetch state
  settings, // Slot settings (duration, etc.)
} = useAvailableSlots({
  instructorId: "instructor-123",
  enabled: !!instructorId,
});
```

**Options:**

| Option         | Type      | Default  | Description          |
| -------------- | --------- | -------- | -------------------- |
| `instructorId` | `string`  | required | Instructor ID        |
| `enabled?`     | `boolean` | `true`   | Enable/disable query |

**Response Structure:**

```typescript
interface AvailableDay {
  date: string; // ISO date "2024-01-15"
  available_count: number; // Count of available slots
  is_blocked: boolean; // Whether day is blocked
  slots: AvailableSlot[]; // Time slots for the day
}

interface AvailableSlot {
  time: string; // "09:00"
  available: boolean; // Is slot available
  reason?: string; // "booked" | "pending_request" | null
}
```

---

### useStudentInstructors

Fetches instructors assigned to the current student.

```tsx
import { useStudentInstructors } from "@/hooks";

const {
  instructors, // Array of instructors
  isLoading, // Loading state
  refetch, // Manual refetch function
} = useStudentInstructors();
```
