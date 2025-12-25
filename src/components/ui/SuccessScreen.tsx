/**
 * SuccessScreen Component
 * Reusable success/completion screen with animated checkmark
 * Used for password reset, account creation, and other success states
 */

import { useEffect, useRef } from "react";
import { View, Text, Animated, Dimensions } from "react-native";
import { CheckCircle } from "lucide-react-native";

import { Button } from "./Button";
import { GradientBackground } from "./GradientBackground";
import { createThemedStyles, useStyles } from "@/styles";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface SuccessScreenProps {
  /** Main title text */
  title: string;
  /** Description message below title */
  message: string;
  /** Primary button text */
  buttonText: string;
  /** Primary button action */
  onButtonPress: () => void;
  /** Optional secondary button text */
  secondaryButtonText?: string;
  /** Optional secondary button action */
  onSecondaryButtonPress?: () => void;
  /** Whether primary button is loading */
  loading?: boolean;
  /** Custom icon component (defaults to CheckCircle) */
  icon?: React.ReactNode;
  /** Icon background color (defaults to success) */
  iconBackgroundColor?: string;
  /** Icon color (defaults to white) */
  iconColor?: string;
}

export function SuccessScreen({
  title,
  message,
  buttonText,
  onButtonPress,
  secondaryButtonText,
  onSecondaryButtonPress,
  loading = false,
  icon,
  iconBackgroundColor,
  iconColor,
}: SuccessScreenProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();

  // Animation values
  const iconScale = useRef(new Animated.Value(0)).current;
  const iconOpacity = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentSlide = useRef(new Animated.Value(30)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const buttonSlide = useRef(new Animated.Value(20)).current;

  // Run entrance animations
  useEffect(() => {
    // Icon animation - spring bounce
    Animated.sequence([
      Animated.parallel([
        Animated.spring(iconScale, {
          toValue: 1,
          friction: 4,
          tension: 100,
          useNativeDriver: true,
        }),
        Animated.timing(iconOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
      // Content fade in after icon
      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(contentSlide, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      // Button fade in last
      Animated.parallel([
        Animated.timing(buttonOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(buttonSlide, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [iconScale, iconOpacity, contentOpacity, contentSlide, buttonOpacity, buttonSlide]);

  const bgColor = iconBackgroundColor || colors.success;
  const icColor = iconColor || "#FFFFFF";

  return (
    <View style={styles.container}>
      <GradientBackground />

      <View style={styles.content}>
        {/* Animated Icon */}
        <Animated.View
          style={[
            styles.iconContainer,
            {
              backgroundColor: bgColor,
              opacity: iconOpacity,
              transform: [{ scale: iconScale }],
            },
          ]}
        >
          {icon || <CheckCircle size={48} color={icColor} strokeWidth={2.5} />}
        </Animated.View>

        {/* Title and Message */}
        <Animated.View
          style={[
            styles.textContainer,
            {
              opacity: contentOpacity,
              transform: [{ translateY: contentSlide }],
            },
          ]}
        >
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
        </Animated.View>

        {/* Buttons */}
        <Animated.View
          style={[
            styles.buttonContainer,
            {
              opacity: buttonOpacity,
              transform: [{ translateY: buttonSlide }],
            },
          ]}
        >
          <Button
            title={buttonText}
            onPress={onButtonPress}
            loading={loading}
            fullWidth
            style={styles.primaryButton}
          />
          {secondaryButtonText && onSecondaryButtonPress && (
            <Button
              title={secondaryButtonText}
              onPress={onSecondaryButtonPress}
              variant="ghost"
              fullWidth
              style={styles.secondaryButton}
            />
          )}
        </Animated.View>
      </View>
    </View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 32,
    // Shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  textContainer: {
    alignItems: "center",
    marginBottom: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
    textAlign: "center",
  },
  message: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 24,
    maxWidth: SCREEN_WIDTH * 0.8,
  },
  buttonContainer: {
    width: "100%",
    paddingHorizontal: 16,
  },
  primaryButton: {
    borderRadius: 9999,
  },
  secondaryButton: {
    marginTop: 12,
    borderRadius: 9999,
  },
}));

export default SuccessScreen;
