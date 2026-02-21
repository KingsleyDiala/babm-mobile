/**
 * TapToPayButton Component
 * Animated button for initiating NFC Tap to Pay payments
 *
 * Features:
 * - Pulsing animation when ready for payment
 * - Loading state during payment processing
 * - Haptic feedback on press
 * - Visual status indicators
 */

import { useRef, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  ActivityIndicator,
  ViewStyle,
  Platform,
} from "react-native";
import { Nfc, CheckCircle, XCircle, AlertCircle } from "lucide-react-native";
import { SymbolView } from "expo-symbols";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";
import { useTranslation } from "@/i18n";
import type { PaymentCollectionStatus, TerminalConnectionStatus } from "@/hooks/useStripeTerminal";

interface TapToPayButtonProps {
  /** Current payment status */
  status: PaymentCollectionStatus;
  /** Amount to display (in EUR) */
  amount: number | null;
  /** Whether the terminal is connected */
  isConnected: boolean;
  /** Terminal connection status for configuration progress */
  connectionStatus?: TerminalConnectionStatus;
  /** Callback when button is pressed */
  onPress: () => void;
  /** Optional style override */
  style?: ViewStyle;
  /** Whether the button is disabled */
  disabled?: boolean;
}

const useTapToPayStyles = createThemedStyles((colors) => ({
  container: {
    borderRadius: borderRadius.xl,
    overflow: "hidden",
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[5],
    paddingHorizontal: spacing[6],
    borderRadius: borderRadius.xl,
    gap: spacing[3],
  },
  buttonReady: {
    backgroundColor: colors.primary,
  },
  buttonProcessing: {
    backgroundColor: colors.info,
  },
  buttonSuccess: {
    backgroundColor: colors.success,
  },
  buttonFailed: {
    backgroundColor: colors.error,
  },
  buttonDisabled: {
    backgroundColor: colors.disabled,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.8)",
  },
  amountText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFFFFF",
  },
}));

/**
 * Animated Tap to Pay button for NFC payments
 *
 * @example
 * ```tsx
 * <TapToPayButton
 *   status={paymentStatus}
 *   amount={45.00}
 *   isConnected={isConnected}
 *   onPress={handleTapToPay}
 * />
 * ```
 */
export function TapToPayButton({
  status,
  amount,
  isConnected,
  connectionStatus,
  onPress,
  style,
  disabled = false,
}: TapToPayButtonProps) {
  const styles = useTapToPayStyles();
  const { iconSizes } = useStyles();
  const { t } = useTranslation();

  // Animation values
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation for ready state
  useEffect(() => {
    if (status === "idle" && isConnected && !disabled) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.02,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
      return undefined;
    }
  }, [status, isConnected, disabled, pulseAnim]);

  const handlePressIn = () => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.pressed,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  // Determine button state
  // "completing" is a custom status for when backend completion is in progress
  const isConfiguring = connectionStatus === "connecting" || connectionStatus === "discovering";
  const isProcessing =
    isConfiguring ||
    ["creating", "collecting", "processing", "capturing", "completing"].includes(status);
  const isSuccess = status === "succeeded";
  const isFailed = status === "failed" || status === "canceled";
  const isReady = status === "idle" && isConnected && !disabled;
  // Allow pressing when not connected - the handler will initialize the terminal
  // Only disable during processing or when explicitly disabled
  const isButtonDisabled = disabled || isProcessing;

  // Get button style based on status
  const getButtonStyle = () => {
    if (disabled && !isProcessing) return styles.buttonDisabled;
    if (isSuccess) return styles.buttonSuccess;
    if (isFailed) return styles.buttonFailed;
    if (isProcessing) return styles.buttonProcessing;
    return styles.buttonReady;
  };

  // Get icon based on status
  const getIcon = () => {
    const iconColor = "#FFFFFF";
    const iconSize = iconSizes.lg;

    if (isProcessing) {
      return <ActivityIndicator size="small" color={iconColor} />;
    }
    if (isSuccess) {
      return <CheckCircle size={iconSize} color={iconColor} />;
    }
    if (isFailed) {
      return <XCircle size={iconSize} color={iconColor} />;
    }
    if (!isConnected) {
      return <AlertCircle size={iconSize} color={iconColor} />;
    }
    // Apple requires wave.3.right.circle or wave.3.right.circle.fill (SF Symbol) for TTPOi button
    if (Platform.OS === "ios") {
      return (
        <SymbolView
          name="wave.3.right.circle.fill"
          size={iconSize}
          tintColor={iconColor}
          accessibilityLabel={t("lessonDetail.payment.tapToPayButton.idle.title")}
        />
      );
    }
    return <Nfc size={iconSize} color={iconColor} />;
  };

  // Get status text - uses i18n for localization
  const getStatusText = (): { title: string; subtitle: string } => {
    const prefix = "lessonDetail.payment.tapToPayButton";

    // Show terminal configuration progress (3.9.1 compliance)
    if (isConfiguring) {
      if (connectionStatus === "connecting") {
        return {
          title: t(`${prefix}.configuring.title`),
          subtitle: t(`${prefix}.configuring.subtitle`),
        };
      }
      if (connectionStatus === "discovering") {
        return {
          title: t(`${prefix}.discovering.title`),
          subtitle: t(`${prefix}.discovering.subtitle`),
        };
      }
    }

    switch (status) {
      case "creating":
        return {
          title: t(`${prefix}.creating.title`),
          subtitle: t(`${prefix}.creating.subtitle`),
        };
      case "collecting":
        return {
          title: t(`${prefix}.collecting.title`),
          subtitle: t(`${prefix}.collecting.subtitle`),
        };
      case "processing":
        return {
          title: t(`${prefix}.processing.title`),
          subtitle: t(`${prefix}.processing.subtitle`),
        };
      case "capturing":
        return {
          title: t(`${prefix}.capturing.title`),
          subtitle: t(`${prefix}.capturing.subtitle`),
        };
      case "completing":
        return {
          title: t(`${prefix}.completing.title`),
          subtitle: t(`${prefix}.completing.subtitle`),
        };
      case "succeeded":
        return {
          title: t(`${prefix}.succeeded.title`),
          subtitle: t(`${prefix}.succeeded.subtitle`),
        };
      case "failed":
        return {
          title: t(`${prefix}.failed.title`),
          subtitle: t(`${prefix}.failed.subtitle`),
        };
      case "canceled":
        return {
          title: t(`${prefix}.canceled.title`),
          subtitle: "",
        };
      default:
        // Show different message based on connection status
        if (!isConnected) {
          return {
            title: t(`${prefix}.idle.title`),
            subtitle: t(`${prefix}.idle.subtitleNotConnected`),
          };
        }
        return {
          title: t(`${prefix}.idle.title`),
          subtitle: t(`${prefix}.idle.subtitleConnected`),
        };
    }
  };

  const { title, subtitle } = getStatusText();

  // Format amount for display
  const formattedAmount =
    amount !== null
      ? new Intl.NumberFormat("de-DE", {
          style: "currency",
          currency: "EUR",
        }).format(amount)
      : null;

  return (
    <View style={[styles.container, style]}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isButtonDisabled}
        accessibilityRole="button"
        accessibilityLabel={`${t("lessonDetail.payment.tapToPayButton.idle.title")}${formattedAmount ? ` ${formattedAmount}` : ""}`}
        accessibilityHint={t("lessonDetail.payment.tapToPayButton.accessibilityHint")}
        accessibilityState={{ disabled: isButtonDisabled }}
      >
        <Animated.View
          style={[
            styles.button,
            getButtonStyle(),
            {
              transform: [{ scale: Animated.multiply(scaleAnim, pulseAnim) }],
            },
          ]}
        >
          <View style={styles.iconContainer}>{getIcon()}</View>

          <View style={styles.textContainer}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>

          {formattedAmount && isReady && <Text style={styles.amountText}>{formattedAmount}</Text>}
        </Animated.View>
      </Pressable>
    </View>
  );
}

export default TapToPayButton;
