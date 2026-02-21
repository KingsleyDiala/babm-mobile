# Student Components

Reusable UI components for the student dashboard and related screens.

## Components

### NextLessonCard

Highlighted card displaying the next scheduled driving lesson with a green indicator.

```tsx
import { NextLessonCard } from "@/components/student";

<NextLessonCard
  lesson={{
    date: "Dienstag, 24. Oktober 2023",
    isTomorrow: true,
    isToday: false,
    time: "10:00 - 11:30",
    type: "Autobahnpraxis",
    duration: "1.5 Stunden",
    location: "Hauptstraße 42, 10115 Berlin",
  }}
  onPress={() => navigateToLesson()}
/>;
```

**Props:**
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `lesson` | `NextLessonData` | Yes | Lesson data object |
| `onPress` | `() => void` | No | Press handler for navigation |
| `style` | `ViewStyle` | No | Custom container style |
| `testID` | `string` | No | Test ID for testing |

---

### InstructorCard

Displays instructor information with avatar, rating, badges, and contact buttons.

```tsx
import { InstructorCard } from "@/components/student";

<InstructorCard
  instructor={{
    name: "James Mitchell",
    image: "https://example.com/avatar.jpg",
    rating: 5.0,
    yearsExperience: 8,
    isCertified: true,
  }}
  onCall={() => initiateCall()}
  onMessage={() => openChat()}
/>;
```

**Props:**
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `instructor` | `InstructorData` | Yes | Instructor data object |
| `onCall` | `() => void` | No | Call button handler |
| `onMessage` | `() => void` | No | Message button handler |
| `style` | `ViewStyle` | No | Custom container style |
| `testID` | `string` | No | Test ID for testing |

**Features:**

- Fallback initials avatar when no image provided
- Star rating display with numeric value
- Experience and certification badges
- Call and message action buttons

---

### LessonListItem

List item for displaying upcoming lessons with status badges.

```tsx
import { LessonListItem } from "@/components/student";

<LessonListItem
  lesson={{
    id: "1",
    title: "Stadtfahrt",
    date: "Mo, 25. Dez",
    time: "10:00",
    duration: "1.5 Stunden",
    status: "planned",
  }}
  onPress={() => navigateToLesson(lesson.id)}
/>;
```

**Props:**
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `lesson` | `UpcomingLessonData` | Yes | Lesson data object |
| `onPress` | `() => void` | No | Press handler |
| `style` | `ViewStyle` | No | Custom container style |
| `testID` | `string` | No | Test ID for testing |

**Status Types:**
| Status | Badge Variant | Description |
|--------|---------------|-------------|
| `planned` | default | Scheduled lesson |
| `important` | warning | Priority lesson (e.g., special drives) |
| `confirmed` | success | Confirmed by instructor |
| `pending` | info | Awaiting confirmation |

---

## Theming

All components use the `useTheme()` hook for dynamic light/dark mode support:

```tsx
const { colors } = useTheme();

// Available color tokens:
colors.background; // Screen background
colors.card; // Card backgrounds
colors.text; // Primary text
colors.textSecondary; // Secondary text
colors.border; // Borders and dividers
colors.primary; // Primary accent
colors.success; // Green indicators
colors.warning; // Orange/yellow accents
colors.info; // Blue accents
colors.error; // Error states
```

## i18n

Components use translation keys from `student.dashboard.*`:

- `student.dashboard.nextLesson`
- `student.dashboard.pickupLocation`
- `student.dashboard.yourInstructor`
- `student.dashboard.yearsExperience`
- `student.dashboard.certified`
- `student.dashboard.call`
- `student.dashboard.message`
- `student.dashboard.planned`
- `student.dashboard.important`
