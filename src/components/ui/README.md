# UI Components

Reusable UI components for the BABM mobile app.

## Table of Contents

- [Layout Components](#layout-components)
  - [ScreenContainer](#screencontainer)
  - [IconBackground](#iconbackground)
  - [AuthGuard](#authguard)
- [Vehicle Components](#vehicle-components)
  - [VehicleCard](#vehiclecard)
  - [VehicleCarousel](#vehiclecarousel)
- [Core Components](#core-components)
  - [Button](#button)
  - [Card](#card)
  - [Input](#input)
  - [Modal](#modal)
  - [Avatar](#avatar)
  - [Badge](#badge)
  - [Skeleton](#skeleton)

---

## Layout Components

### ScreenContainer

Wrapper component providing consistent screen layout with SafeArea, optional ScrollView, and pull-to-refresh.

```tsx
import { ScreenContainer } from "@/components/ui";

function MyScreen() {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  return (
    <ScreenContainer scrollable refreshing={refreshing} onRefresh={handleRefresh} padding="base">
      <Text>Screen content here</Text>
    </ScreenContainer>
  );
}
```

**Props:**

| Prop         | Type                       | Default   | Description                   |
| ------------ | -------------------------- | --------- | ----------------------------- |
| `children`   | `ReactNode`                | Required  | Screen content                |
| `scrollable` | `boolean`                  | `false`   | Wrap in ScrollView            |
| `refreshing` | `boolean`                  | `false`   | Pull-to-refresh loading state |
| `onRefresh`  | `() => void`               | -         | Refresh callback              |
| `padding`    | `"none" \| "base" \| "lg"` | `"none"`  | Horizontal padding            |
| `edges`      | `Edge[]`                   | `["top"]` | SafeAreaView edges            |
| `style`      | `ViewStyle`                | -         | Additional container style    |

---

### IconBackground

Circular background container for icons with customizable color and opacity.

```tsx
import { IconBackground } from "@/components/ui";
import { Calendar } from "lucide-react-native";

function MyComponent() {
  const { colors } = useStyles();

  return (
    <IconBackground size="medium" color={colors.primary} opacity={15}>
      <Calendar size={20} color={colors.primary} />
    </IconBackground>
  );
}
```

**Props:**

| Prop       | Type                             | Default    | Description                 |
| ---------- | -------------------------------- | ---------- | --------------------------- |
| `children` | `ReactNode`                      | Required   | Icon element                |
| `size`     | `"small" \| "medium" \| "large"` | `"medium"` | Container size (40/48/56px) |
| `color`    | `string`                         | Required   | Background tint color       |
| `opacity`  | `number`                         | `15`       | Background opacity (0-100)  |
| `style`    | `ViewStyle`                      | -          | Additional style            |

---

### AuthGuard

Protects routes by checking authentication state. Redirects to login if not authenticated.

```tsx
import { AuthGuard } from "@/components/ui";

function ProtectedLayout() {
  return (
    <AuthGuard>
      <Stack>
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="profile" />
      </Stack>
    </AuthGuard>
  );
}
```

**Props:**

| Prop       | Type        | Default  | Description       |
| ---------- | ----------- | -------- | ----------------- |
| `children` | `ReactNode` | Required | Protected content |

**Behavior:**

- Shows loading spinner while checking auth state
- Redirects to `/` (login) if not authenticated
- Renders children if authenticated

---

## Vehicle Components

### VehicleCard

Displays vehicle information with image, details, and status.

```tsx
import { VehicleCard } from "@/components/ui";

function VehicleSection({ vehicle }) {
  return <VehicleCard vehicle={vehicle} />;
}
```

**Props:**

| Prop      | Type        | Default  | Description                 |
| --------- | ----------- | -------- | --------------------------- |
| `vehicle` | `Vehicle`   | Required | Vehicle data object         |
| `width`   | `number`    | -        | Custom width (for carousel) |
| `style`   | `ViewStyle` | -        | Additional container style  |

**Vehicle Data:**

```typescript
interface Vehicle {
  id: string;
  name: string;
  brand?: string;
  model?: string;
  year?: number;
  color?: string;
  license_plate: string;
  fuel_type?: string;
  current_millage?: string;
  status: "ACTIVE" | "IN_MAINTENANCE" | "ARCHIVED";
}
```

**Display Features:**

- Vehicle image with status badge (Active/Maintenance/Archived)
- Brand, model, year, and color
- License plate in styled container
- Fuel type, mileage, and service status icons

---

### VehicleCarousel

Horizontal swipeable carousel for displaying multiple vehicles with animated pagination dots.

```tsx
import { VehicleCarousel } from "@/components/ui";

function InstructorVehicles({ vehicles, isLoading }) {
  return <VehicleCarousel vehicles={vehicles} isLoading={isLoading} />;
}
```

**Props:**

| Prop        | Type        | Default  | Description           |
| ----------- | ----------- | -------- | --------------------- |
| `vehicles`  | `Vehicle[]` | Required | Array of vehicles     |
| `isLoading` | `boolean`   | `false`  | Show skeleton loading |

**Behavior:**

- **0 vehicles**: Shows empty state with icon
- **1 vehicle**: Shows single VehicleCard (no carousel)
- **2+ vehicles**: Shows swipeable carousel with pagination dots

**Features:**

- Snap-to-card scrolling
- Animated pagination dots (width + opacity)
- Responsive width using `useWindowDimensions`
- Skeleton loading state

---

## Core Components

### Button

Customizable button with variants, sizes, and loading state.

```tsx
import { Button } from "@/components/ui";

<Button title="Submit" variant="primary" size="lg" loading={isSubmitting} onPress={handleSubmit} />;
```

**Props:**

| Prop       | Type                                  | Default     | Description          |
| ---------- | ------------------------------------- | ----------- | -------------------- |
| `title`    | `string`                              | Required    | Button text          |
| `variant`  | `"primary" \| "secondary" \| "ghost"` | `"primary"` | Visual style         |
| `size`     | `"sm" \| "md" \| "lg"`                | `"md"`      | Button size          |
| `loading`  | `boolean`                             | `false`     | Show loading spinner |
| `disabled` | `boolean`                             | `false`     | Disable interactions |
| `onPress`  | `() => void`                          | Required    | Press handler        |

---

### Card

Container with consistent styling, shadows, and optional press handling.

```tsx
import { Card } from "@/components/ui";

<Card padding="base" variant="elevated" onPress={handlePress}>
  <Text>Card content</Text>
</Card>;
```

**Props:**

| Prop       | Type                                 | Default     | Description         |
| ---------- | ------------------------------------ | ----------- | ------------------- |
| `children` | `ReactNode`                          | Required    | Card content        |
| `padding`  | `"none" \| "sm" \| "base" \| "lg"`   | `"base"`    | Internal padding    |
| `variant`  | `"default" \| "elevated" \| "ghost"` | `"default"` | Shadow style        |
| `onPress`  | `() => void`                         | -           | Makes card tappable |

---

### Skeleton

Loading placeholder components with shimmer animation.

```tsx
import { SkeletonBox, SkeletonText, SkeletonAvatar } from "@/components/ui";

function LoadingState() {
  return (
    <View>
      <SkeletonAvatar size={48} />
      <SkeletonText width={120} height={16} />
      <SkeletonBox width="100%" height={200} borderRadius={12} />
    </View>
  );
}
```

**Components:**

- `SkeletonBox` - Rectangular placeholder
- `SkeletonText` - Text line placeholder
- `SkeletonAvatar` - Circular avatar placeholder

---

## Usage Patterns

### Combining Components

```tsx
import { ScreenContainer, Card, IconBackground, VehicleCarousel } from "@/components/ui";

function InstructorProfile() {
  return (
    <ScreenContainer scrollable padding="base">
      <Card padding="base">
        <View style={styles.row}>
          <IconBackground size="medium" color={colors.primary}>
            <User size={20} color={colors.primary} />
          </IconBackground>
          <Text>Profile Info</Text>
        </View>
      </Card>

      <VehicleCarousel vehicles={vehicles} isLoading={isLoading} />
    </ScreenContainer>
  );
}
```

### With Presets

```tsx
import { useComponentPresets } from "@/styles";

function MyComponent() {
  const presets = useComponentPresets();

  return (
    <View style={presets.card.padded}>
      <Text style={presets.header.sectionTitle}>Section</Text>
      <Text style={presets.text.body}>Content</Text>
    </View>
  );
}
```
