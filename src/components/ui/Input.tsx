/**
 * Input Component
 * Text input with label, validation, and animated shadow states
 */

import React, { useState, useRef, useEffect } from "react";
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  TextInputProps,
  ViewStyle,
  Animated,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { iconSizes } from "@/theme";
import { cn } from "@/utils/cn";
import { ANIMATION_DURATION } from "@/utils/animations";

interface InputProps extends Omit<TextInputProps, "style"> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerStyle?: ViewStyle;
  inputStyle?: ViewStyle;
  disabled?: boolean;
  required?: boolean;
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  rightIcon,
  containerStyle,
  inputStyle,
  disabled = false,
  required = false,
  secureTextEntry,
  ...props
}: InputProps) {
  const { colors, isDark } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const shadowAnim = useRef(new Animated.Value(0)).current;

  const isPassword = secureTextEntry !== undefined;
  const showPassword = isPassword && isPasswordVisible;

  // Animate shadow on focus change - uses consistent app-wide timing
  useEffect(() => {
    Animated.timing(shadowAnim, {
      toValue: isFocused ? 1 : 0,
      duration: ANIMATION_DURATION.entrance,
      useNativeDriver: false,
    }).start();
  }, [isFocused, shadowAnim]);

  // Interpolate shadow values for smooth transition
  const shadowOpacity = shadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.08, 0.15],
  });

  const shadowRadius = shadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 6],
  });

  const elevation = shadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 6],
  });

  return (
    <View className="mb-4" style={containerStyle}>
      {label && (
        <View className="flex-row mb-2">
          <Text
            className="text-sm font-medium"
            style={{ color: error ? colors.error : colors.text }}
          >
            {label}
            {required && <Text style={{ color: colors.error }}> *</Text>}
          </Text>
        </View>
      )}

      <Animated.View
        className={cn("flex-row items-center h-14 rounded-3xl px-4")}
        style={[
          {
            backgroundColor: disabled ? colors.disabled : colors.surface,
            borderWidth: error ? 1 : 0,
            borderColor: error ? colors.error : "transparent",
          },
          !isDark && {
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity,
            shadowRadius,
            elevation,
          },
          inputStyle,
        ]}
      >
        {leftIcon && <View className="justify-center items-center">{leftIcon}</View>}

        <TextInput
          {...props}
          className={cn(
            "flex-1 h-full text-base",
            leftIcon && "ml-2",
            (rightIcon || isPassword) && "mr-2"
          )}
          style={{ color: colors.text }}
          placeholderTextColor={colors.placeholder}
          editable={!disabled}
          secureTextEntry={isPassword && !showPassword}
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
        />

        {isPassword && (
          <TouchableOpacity
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            className="justify-center items-center p-1"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            {showPassword ? (
              <EyeOff size={iconSizes.md} color={colors.textSecondary} />
            ) : (
              <Eye size={iconSizes.md} color={colors.textSecondary} />
            )}
          </TouchableOpacity>
        )}

        {rightIcon && !isPassword && (
          <View className="justify-center items-center p-1">{rightIcon}</View>
        )}
      </Animated.View>

      {error && (
        <Text className="text-xs mt-1" style={{ color: colors.error }}>
          {error}
        </Text>
      )}

      {hint && !error && (
        <Text className="text-xs mt-1" style={{ color: colors.textSecondary }}>
          {hint}
        </Text>
      )}
    </View>
  );
}
