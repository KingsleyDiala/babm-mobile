/**
 * ScreenHeader Component
 * Consistent header with circular back button (matching login screen style)
 */

import { View, Text, Pressable } from "react-native";
import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, iconSizes } from "@/styles";

interface ScreenHeaderProps {
  /** Screen title (centered) */
  title?: string;
  /** Whether to show back button (default: true) */
  showBackButton?: boolean;
  /** Custom back action (default: router.back()) */
  onBackPress?: () => void;
  /** Right side action component */
  rightAction?: React.ReactNode;
  /** Whether to include safe area top inset (default: true) */
  includeSafeArea?: boolean;
  /** Background style: 'transparent' or 'filled' (default: 'transparent') */
  variant?: "transparent" | "filled";
  /** Align back button to screen edge without left padding (default: false) */
  backButtonEdge?: boolean;
}

export function ScreenHeader({
  title,
  showBackButton = true,
  onBackPress,
  rightAction,
  includeSafeArea = true,
  variant = "transparent",
  backButtonEdge = false,
}: ScreenHeaderProps) {
  const styles = useHeaderStyles();
  const { colors } = useStyles();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (onBackPress) {
      onBackPress();
    } else {
      router.back();
    }
  };

  const safeAreaPadding = includeSafeArea ? insets.top : 0;

  return (
    <View
      style={[
        styles.container,
        { paddingTop: safeAreaPadding, minHeight: 56 + safeAreaPadding },
        variant === "filled" && styles.filledContainer,
        backButtonEdge && styles.containerEdge,
      ]}
    >
      {/* Left: Back Button */}
      <View style={[styles.leftContainer, backButtonEdge && styles.leftContainerEdge]}>
        {showBackButton && (
          <Pressable
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
            onPress={handleBack}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <View style={styles.backButtonCircle}>
              <ChevronLeft size={iconSizes.md} color={colors.text} />
            </View>
          </Pressable>
        )}
      </View>

      {/* Center: Title */}
      <View style={styles.centerContainer}>
        {title && (
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
        )}
      </View>

      {/* Right: Action */}
      <View style={styles.rightContainer}>{rightAction}</View>
    </View>
  );
}

const useHeaderStyles = createThemedStyles((colors) => ({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: "transparent",
  },
  containerEdge: {
    paddingLeft: 0,
  },
  filledContainer: {
    backgroundColor: colors.background,
  },
  leftContainer: {
    width: 48,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  leftContainerEdge: {
    width: 40,
    marginLeft: 0,
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
  },
  rightContainer: {
    width: 48,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  backButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonCircle: {
    width: 40,
    height: 40,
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
  backButtonPressed: {
    opacity: 0.7,
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.text,
  },
}));

export default ScreenHeader;
