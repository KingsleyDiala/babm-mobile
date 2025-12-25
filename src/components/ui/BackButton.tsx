/**
 * BackButton Component
 * Circular back button matching the login screen style
 * Use this for standalone back buttons (not in a header)
 */

import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";

import { createThemedStyles, useStyles, iconSizes } from "@/styles";

interface BackButtonProps {
  /** Custom back action (default: router.back()) */
  onPress?: () => void;
  /** Size variant (default: 'md') */
  size?: "sm" | "md" | "lg";
}

const SIZES = {
  sm: { button: 32, icon: iconSizes.sm },
  md: { button: 40, icon: iconSizes.md },
  lg: { button: 48, icon: iconSizes.lg },
} as const;

export function BackButton({ onPress, size = "md" }: BackButtonProps) {
  const styles = useButtonStyles();
  const { colors } = useStyles();

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      router.back();
    }
  };

  const sizeConfig = SIZES[size];

  return (
    <Pressable
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
      onPress={handlePress}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <View
        style={[
          styles.circle,
          {
            width: sizeConfig.button,
            height: sizeConfig.button,
          },
        ]}
      >
        <ChevronLeft size={sizeConfig.icon} color={colors.text} />
      </View>
    </Pressable>
  );
}

const useButtonStyles = createThemedStyles((colors) => ({
  container: {
    alignSelf: "flex-start",
  },
  circle: {
    borderRadius: 9999,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    // Subtle shadow for depth
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  pressed: {
    opacity: 0.7,
  },
}));

export default BackButton;
