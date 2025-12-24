/**
 * ScreenHeader Component
 * Consistent header with native-style back button for nested screens
 */

import { View, Text, Pressable } from "react-native";
import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { createThemedStyles, useStyles } from "@/styles";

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
}

export function ScreenHeader({
  title,
  showBackButton = true,
  onBackPress,
  rightAction,
  includeSafeArea = true,
}: ScreenHeaderProps) {
  const styles = useHeaderStyles();
  const { colors } = useStyles();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else {
      router.back();
    }
  };

  return (
    <View style={[styles.container, includeSafeArea && { paddingTop: insets.top + 8 }]}>
      {/* Left: Back Button */}
      <View style={styles.leftContainer}>
        {showBackButton && (
          <Pressable
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
            onPress={handleBack}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <ChevronLeft size={28} color={colors.text} strokeWidth={2} />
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
    height: 56,
    paddingHorizontal: 4,
    backgroundColor: colors.background,
  },
  leftContainer: {
    width: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
  },
  rightContainer: {
    width: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  backButtonPressed: {
    opacity: 0.5,
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.text,
  },
}));

export default ScreenHeader;
