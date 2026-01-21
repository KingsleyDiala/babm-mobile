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
import { View, Text, Pressable, Animated, ActivityIndicator, ViewStyle } from "react-native";
import { Nfc, CheckCircle, XCircle, AlertCircle } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { ANIMATION_DURATION, SCALE } from "@/utils/animations";
import type { PaymentCollectionStatus } from "@/hooks/useStripeTerminal";

interface TapToPayButtonProps {
  /** Current payment status */
  status: PaymentCollectionStatus;
  /** Amount to display (in EUR) */
  amount: number | null;
  /** Whether the terminal is connected */
  isConnected: boolean;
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
  onPress,
  style,
  disabled = false,
}: TapToPayButtonProps) {
  const styles = useTapToPayStyles();
  const { iconSizes } = useStyles();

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
  const isProcessing = ["creating", "collecting", "processing", "capturing"].includes(status);
  const isSuccess = status === "succeeded";
  const isFailed = status === "failed" || status === "canceled";
  const isReady = status === "idle" && isConnected && !disabled;
  const isButtonDisabled = disabled || !isConnected || isProcessing;

  // Get button style based on status
  const getButtonStyle = () => {
    if (isButtonDisabled && !isProcessing) return styles.buttonDisabled;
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
    return <Nfc size={iconSize} color={iconColor} />;
  };

  // Get status text
  const getStatusText = (): { title: string; subtitle: string } => {
    if (!isConnected) {
      return { title: "Terminal nicht verbunden", subtitle: "Verbindung erforderlich" };
    }

    switch (status) {
      case "creating":
        return { title: "Zahlung wird vorbereitet...", subtitle: "Bitte warten" };
      case "collecting":
        return { title: "Karte bereithalten", subtitle: "Bitte Karte an Gerät halten" };
      case "processing":
        return { title: "Wird verarbeitet...", subtitle: "Karte nicht entfernen" };
      case "capturing":
        return { title: "Zahlung wird abgeschlossen...", subtitle: "Bitte warten" };
      case "succeeded":
        return { title: "Zahlung erfolgreich", subtitle: "Vielen Dank!" };
      case "failed":
        return { title: "Zahlung fehlgeschlagen", subtitle: "Bitte erneut versuchen" };
      case "canceled":
        return { title: "Zahlung abgebrochen", subtitle: "" };
      default:
        return { title: "Tap to Pay", subtitle: "Karte tippen zum Bezahlen" };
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
        accessibilityLabel={`Tap to Pay${formattedAmount ? ` ${formattedAmount}` : ""}`}
        accessibilityHint="Tippen, um die NFC-Zahlung zu starten"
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
