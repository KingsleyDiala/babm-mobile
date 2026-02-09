/**
 * OTP Input Component
 * Animated individual digit boxes with auto-focus, haptic feedback, and spring animations.
 * Used for 6-digit TOTP / email OTP verification codes.
 */

import { useRef, useCallback } from "react";
import { View, TextInput, Animated } from "react-native";
import * as Haptics from "expo-haptics";

import { useStyles } from "@/styles";

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  hasError?: boolean;
  length?: number;
  autoFocus?: boolean;
}

export function OtpInput({
  value,
  onChange,
  hasError = false,
  length = 6,
  autoFocus = true,
}: OtpInputProps) {
  const { colors } = useStyles();
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const scaleAnims = useRef<Animated.Value[]>(
    Array.from({ length }, () => new Animated.Value(1))
  ).current;

  // Split value into array of digits
  const digits = value.split("").concat(Array(length - value.length).fill(""));

  const handleDigitChange = useCallback(
    (index: number, digit: string) => {
      // Only allow single digit
      const cleanDigit = digit.replace(/\D/g, "").slice(-1);

      // Build new value
      const newDigits = [...digits];
      newDigits[index] = cleanDigit;
      const newValue = newDigits.join("").replace(/\s/g, "");
      onChange(newValue);

      // Auto-focus next input
      if (cleanDigit && index < length - 1) {
        inputRefs.current[index + 1]?.focus();
      }

      // Haptic feedback
      if (cleanDigit) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    },
    [digits, onChange, length]
  );

  const handleKeyPress = useCallback(
    (index: number, key: string) => {
      if (key === "Backspace" && !digits[index] && index > 0) {
        // Focus previous input on backspace if current is empty
        inputRefs.current[index - 1]?.focus();
      }
    },
    [digits]
  );

  const handleFocus = useCallback(
    (index: number) => {
      const anim = scaleAnims[index];
      if (anim) {
        Animated.spring(anim, {
          toValue: 1.05,
          useNativeDriver: true,
          friction: 8,
        }).start();
      }
    },
    [scaleAnims]
  );

  const handleBlur = useCallback(
    (index: number) => {
      const anim = scaleAnims[index];
      if (anim) {
        Animated.spring(anim, {
          toValue: 1,
          useNativeDriver: true,
          friction: 8,
        }).start();
      }
    },
    [scaleAnims]
  );

  return (
    <View style={otpStyles.container}>
      {digits.map((digit, index) => {
        const scaleAnim = scaleAnims[index];
        return (
          <Animated.View
            key={index}
            style={[
              otpStyles.boxWrapper,
              scaleAnim ? { transform: [{ scale: scaleAnim }] } : undefined,
            ]}
          >
            <TextInput
              ref={(ref) => {
                inputRefs.current[index] = ref;
              }}
              style={[
                otpStyles.box,
                {
                  backgroundColor: colors.card,
                  borderColor: hasError ? colors.error : digit ? colors.primary : colors.border,
                  color: colors.text,
                },
              ]}
              value={digit}
              onChangeText={(text) => handleDigitChange(index, text)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
              onFocus={() => handleFocus(index)}
              onBlur={() => handleBlur(index)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              textAlign="center"
              autoFocus={autoFocus && index === 0}
            />
          </Animated.View>
        );
      })}
    </View>
  );
}

const otpStyles = {
  container: {
    flexDirection: "row" as const,
    justifyContent: "center" as const,
    gap: 10,
  },
  boxWrapper: {
    flex: 1,
    maxWidth: 52,
  },
  box: {
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    fontSize: 24,
    fontWeight: "700" as const,
  },
};
