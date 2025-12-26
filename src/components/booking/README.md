# Booking Components

UI components for the multi-step booking wizard flow.

## Components

### BookingProgress

Progress indicator showing current step in the booking flow.

```tsx
import { BookingProgress } from "@/components/booking";

<BookingProgress currentStep="datetime" />;
```

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `currentStep` | `BookingStep` | Current wizard step: `"lesson-type"` \| `"instructor"` \| `"datetime"` \| `"confirm"` \| `"success"` |

---

### LessonTypeCard

Selectable card for lesson type options.

```tsx
import { LessonTypeCard } from "@/components/booking";

<LessonTypeCard
  type="STANDARD"
  label="Standardfahrt"
  description="Reguläre Übungsfahrt"
  icon="Car"
  isSelected={lessonType === "STANDARD"}
  onSelect={() => setLessonType("STANDARD")}
/>;
```

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `type` | `LessonType` | Lesson type identifier |
| `label` | `string` | Display label |
| `description` | `string` | Short description |
| `icon` | `string` | Lucide icon name |
| `isSelected` | `boolean` | Selection state |
| `onSelect` | `() => void` | Selection handler |
| `style?` | `ViewStyle` | Optional custom styles |

---

### InstructorSelectCard

Card for selecting an instructor.

```tsx
import { InstructorSelectCard } from "@/components/booking";

<InstructorSelectCard
  instructor={{
    id: "123",
    firstName: "Max",
    lastName: "Mustermann",
    profileImage: "https://...",
  }}
  isSelected={selectedId === "123"}
  onSelect={() => selectInstructor("123")}
/>;
```

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `instructor` | `{ id, firstName, lastName, profileImage? }` | Instructor data |
| `isSelected` | `boolean` | Selection state |
| `onSelect` | `() => void` | Selection handler |
| `style?` | `ViewStyle` | Optional custom styles |

---

### CalendarStrip

Horizontal scrollable calendar for date selection.

```tsx
import { CalendarStrip } from "@/components/booking";

<CalendarStrip
  selectedDate={selectedDate}
  onSelectDate={setSelectedDate}
  getAvailableCount={(date) => getCountForDate(date)}
  isDateBlocked={(date) => isBlocked(date)}
/>;
```

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `selectedDate` | `Date \| null` | Currently selected date |
| `onSelectDate` | `(date: Date) => void` | Date selection handler |
| `getAvailableCount` | `(date: Date) => number` | Function returning available slot count |
| `isDateBlocked?` | `(date: Date) => boolean` | Function to check if date is blocked |

---

### TimeSlotGrid

Grid of selectable time slots with multi-slot selection support.

```tsx
import { TimeSlotGrid } from "@/components/booking";

<TimeSlotGrid
  slots={availableSlots}
  selectedTimes={["09:00", "09:45"]}
  onToggleTime={(time) => toggleSlot(time)}
  slotDurationMins={45}
  isLoading={isLoading}
/>;
```

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `slots` | `AvailableSlot[]` | Available slots for selected date |
| `selectedTimes` | `string[]` | Array of selected time strings (HH:mm) |
| `onToggleTime` | `(time: string) => void` | Toggle selection handler |
| `slotDurationMins?` | `number` | Slot duration in minutes (default: 45) |
| `isLoading?` | `boolean` | Loading state |
| `style?` | `ViewStyle` | Optional custom styles |

**Multi-Slot Selection:**

- Users can select multiple consecutive time slots
- Only adjacent slots can be selected (no gaps allowed)
- Deselection only allowed at edges to maintain continuity

---

### BookingConfirmation

Summary view before submitting the booking request.

```tsx
import { BookingConfirmation } from "@/components/booking";

<BookingConfirmation
  lessonType="STANDARD"
  instructor={{ id: "123", firstName: "Max", lastName: "Mustermann" }}
  date="2024-01-15"
  startTime="09:00"
  endTime="10:30"
  durationMins={90}
  pickupLocation="Musterstraße 1, 12345 Berlin"
  notes=""
  onPickupLocationChange={setPickupLocation}
  onNotesChange={setNotes}
/>;
```

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `lessonType` | `LessonType` | Selected lesson type |
| `instructor` | `object` | Selected instructor |
| `date` | `string` | ISO date string |
| `startTime` | `string` | Start time (HH:mm) |
| `endTime` | `string` | End time (HH:mm) |
| `durationMins` | `number` | Total duration |
| `pickupLocation` | `string` | Pickup address |
| `notes` | `string` | Optional notes |
| `onPickupLocationChange` | `(value: string) => void` | Pickup location handler |
| `onNotesChange` | `(value: string) => void` | Notes handler |

---

## Booking Flow

```
┌─────────────────┐
│  Lesson Type    │  Step 1: Select lesson type
└────────┬────────┘
         ▼
┌─────────────────┐
│   Instructor    │  Step 2: Select instructor
└────────┬────────┘
         ▼
┌─────────────────┐
│   Date/Time     │  Step 3: Pick date and time slots
└────────┬────────┘
         ▼
┌─────────────────┐
│    Confirm      │  Step 4: Review and submit
└────────┬────────┘
         ▼
┌─────────────────┐
│    Success      │  Step 5: Confirmation screen
└─────────────────┘
```

## State Management

Booking state is managed with Jotai atoms in `@/store/booking.atom.ts`:

```tsx
import { useAtom, useSetAtom } from "jotai";
import {
  bookingStateAtom,
  setLessonTypeAtom,
  setInstructorAtom,
  setSlotAtom,
  resetBookingAtom,
} from "@/store/booking.atom";

// Read state
const [bookingState] = useAtom(bookingStateAtom);

// Update actions
const setLessonType = useSetAtom(setLessonTypeAtom);
const resetBooking = useSetAtom(resetBookingAtom);
```

## Related Hooks

- `useBookingRequest` - Handles booking request creation and submission
- `useAvailableSlots` - Fetches available time slots for instructor
- `useStudentInstructors` - Fetches student's assigned instructors
