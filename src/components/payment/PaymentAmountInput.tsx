/**
 * PaymentAmountInput Component
 * Currency input for payment amounts with Euro formatting
 *
 * Features:
 * - Euro currency formatting
 * - Numeric keyboard with decimal support
 * - Animated focus state
 * - Validation error display
 */

import { useState, useRef, useEffect, useCallback } from "react";
import { View, Text, TextInput, Pressable, Animated, ViewStyle } from "react-native";
import { Euro } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { ANIMATION_DURATION } from "@/utils/animations";

interface PaymentAmountInputProps {
  /** Current value in EUR (e.g., 45.00) */
  value: number | null;
  /** Callback when value changes */
  onChangeValue: (value: number | null) => void;
  /** Label text */
  label?: string;
  /** Error message */
  error?: string;
  /** Hint text */
  hint?: string;
  /** Placeholder text */
  placeholder?: string;
  /** Whether input is disabled */
  disabled?: boolean;
  /** Minimum amount */
  minAmount?: number;
  /** Maximum amount */
  maxAmount?: number;
  /** Container style override */
  style?: ViewStyle;
  /** Auto focus on mount */
  autoFocus?: boolean;
}

const useAmountInputStyles = createThemedStyles((colors) => ({
  container: {
    marginBottom: spacing[4],
  },
  labelRow: {
    flexDirection: "row",
    marginBottom: spacing[2],
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  labelError: {
    color: colors.error,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    paddingHorizontal: spacing[4],
    height: 64,
    borderWidth: 2,
    borderColor: "transparent",
  },
  inputWrapperFocused: {
    borderColor: colors.primary,
  },
  inputWrapperError: {
    borderColor: colors.error,
  },
  inputWrapperDisabled: {
    backgroundColor: colors.disabled,
    opacity: 0.6,
  },
  currencyIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary + "20",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing[3],
  },
  input: {
    flex: 1,
    fontSize: 28,
    fontWeight: "600",
    color: colors.text,
    height: "100%",
    padding: 0,
  },
  currencyLabel: {
    fontSize: 20,
    fontWeight: "500",
    color: colors.textSecondary,
    marginLeft: spacing[2],
  },
  errorText: {
    fontSize: 12,
    marginTop: spacing[1],
    color: colors.error,
    marginLeft: spacing[2],
  },
  hintText: {
    fontSize: 12,
    marginTop: spacing[1],
    color: colors.textSecondary,
    marginLeft: spacing[2],
  },
  quickAmountContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
    marginTop: spacing[3],
  },
  quickAmountButton: {
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickAmountButtonSelected: {
    backgroundColor: colors.primary + "15",
    borderColor: colors.primary,
  },
  quickAmountText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  quickAmountTextSelected: {
    color: colors.primary,
  },
}));

// Common quick amounts for driving lessons
const QUICK_AMOUNTS = [40, 45, 50, 60, 75, 100];

/**
 * Currency input component for payment amounts
 *
 * @example
 * ```tsx
 * const [amount, setAmount] = useState<number | null>(null);
 *
 * <PaymentAmountInput
 *   value={amount}
 *   onChangeValue={setAmount}
 *   label="Betrag"
 *   minAmount={1}
 *   maxAmount={500}
 * />
 * ```
 */
export function PaymentAmountInput({
  value,
  onChangeValue,
  label,
  error,
  hint,
  placeholder = "0,00",
  disabled = false,
  minAmount: _minAmount = 0.5,
  maxAmount = 9999.99,
  style,
  autoFocus = false,
}: PaymentAmountInputProps) {
  const styles = useAmountInputStyles();
  const { colors, iconSizes, isDark } = useStyles();
  const inputRef = useRef<TextInput>(null);

  const [isFocused, setIsFocused] = useState(false);
  const [displayValue, setDisplayValue] = useState("");
  const shadowAnim = useRef(new Animated.Value(0)).current;

  // Sync display value with prop
  useEffect(() => {
    if (value !== null && value > 0) {
      // Format for display (German locale uses comma as decimal separator)
      setDisplayValue(value.toFixed(2).replace(".", ","));
    } else if (!isFocused) {
      setDisplayValue("");
    }
  }, [value, isFocused]);

  // Animate shadow on focus
  useEffect(() => {
    Animated.timing(shadowAnim, {
      toValue: isFocused ? 1 : 0,
      duration: ANIMATION_DURATION.fast,
      useNativeDriver: false,
    }).start();
  }, [isFocused, shadowAnim]);

  const shadowOpacity = shadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.05, 0.12],
  });

  const shadowRadius = shadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 8],
  });

  // Handle text input change
  const handleTextChange = useCallback(
    (text: string) => {
      // Remove non-numeric characters except comma/period
      let cleaned = text.replace(/[^0-9,.]/g, "");

      // Replace comma with period for parsing
      cleaned = cleaned.replace(",", ".");

      // Prevent multiple decimal points
      const parts = cleaned.split(".");
      if (parts.length > 2) {
        cleaned = parts[0] + "." + parts.slice(1).join("");
      }

      // Limit decimal places to 2
      if (parts[1] && parts[1].length > 2) {
        cleaned = parts[0] + "." + parts[1].slice(0, 2);
      }

      // Update display (convert back to German format)
      setDisplayValue(cleaned.replace(".", ","));

      // Parse and validate
      const numValue = parseFloat(cleaned);
      if (isNaN(numValue) || cleaned === "") {
        onChangeValue(null);
      } else if (numValue >= 0 && numValue <= maxAmount) {
        onChangeValue(numValue);
      }
    },
    [onChangeValue, maxAmount]
  );

  // Handle quick amount selection
  const handleQuickAmount = useCallback(
    (amount: number) => {
      Haptics.selectionAsync();
      onChangeValue(amount);
      setDisplayValue(amount.toFixed(2).replace(".", ","));
    },
    [onChangeValue]
  );

  const animatedShadowStyle = !isDark
    ? {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity,
        shadowRadius,
        elevation: isFocused ? 4 : 2,
      }
    : {};

  const hasError = Boolean(error);
  const isQuickAmountSelected = (amount: number) => value === amount;

  return (
    <View style={[styles.container, style]}>
      {label && (
        <View style={styles.labelRow}>
          <Text style={[styles.label, hasError && styles.labelError]}>{label}</Text>
        </View>
      )}

      <Pressable
        onPress={() => inputRef.current?.focus()}
        disabled={disabled}
        accessibilityRole="none"
      >
        <Animated.View
          style={[
            styles.inputWrapper,
            isFocused && styles.inputWrapperFocused,
            hasError && styles.inputWrapperError,
            disabled && styles.inputWrapperDisabled,
            animatedShadowStyle,
          ]}
        >
          <View style={styles.currencyIcon}>
            <Euro size={iconSizes.base} color={colors.primary} />
          </View>

          <TextInput
            ref={inputRef}
            style={styles.input}
            value={displayValue}
            onChangeText={handleTextChange}
            placeholder={placeholder}
            placeholderTextColor={colors.placeholder}
            keyboardType="decimal-pad"
            editable={!disabled}
            autoFocus={autoFocus}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            accessibilityLabel={label || "Zahlungsbetrag"}
            accessibilityHint="Betrag in Euro eingeben"
            testID="payment-amount-input"
          />

          <Text style={styles.currencyLabel}>EUR</Text>
        </Animated.View>
      </Pressable>

      {/* Quick amount buttons */}
      <View style={styles.quickAmountContainer}>
        {QUICK_AMOUNTS.map((amount) => (
          <Pressable
            key={amount}
            style={[
              styles.quickAmountButton,
              isQuickAmountSelected(amount) && styles.quickAmountButtonSelected,
            ]}
            onPress={() => handleQuickAmount(amount)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={`${amount} Euro`}
            accessibilityState={{ selected: isQuickAmountSelected(amount) }}
          >
            <Text
              style={[
                styles.quickAmountText,
                isQuickAmountSelected(amount) && styles.quickAmountTextSelected,
              ]}
            >
              {amount} €
            </Text>
          </Pressable>
        ))}
      </View>

      {hasError && <Text style={styles.errorText}>{error}</Text>}
      {hint && !hasError && <Text style={styles.hintText}>{hint}</Text>}
    </View>
  );
}

export default PaymentAmountInput;
