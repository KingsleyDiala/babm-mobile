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
  TextStyle,
  StyleProp,
  Animated,
  Platform,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION } from "@/utils/animations";
import { useTranslation } from "@/i18n";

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
  /** Accessibility label for screen readers. Defaults to label if not provided */
  accessibilityLabel?: string;
  /** Accessibility hint describing the input field */
  accessibilityHint?: string;
}

const useInputStyles = createThemedStyles((colors) => ({
  wrapper: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  labelError: {
    color: colors.error,
  },
  required: {
    color: colors.error,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    borderRadius: 24,
    paddingHorizontal: 16,
    overflow: "hidden",
  },
  inputContainerDisabled: {
    backgroundColor: colors.disabled,
  },
  inputContainerEnabled: {
    backgroundColor: colors.surface,
  },
  inputContainerError: {
    borderWidth: 1,
    borderColor: colors.error,
  },
  inputContainerNormal: {
    borderWidth: 0,
    borderColor: "transparent",
  },
  inputLeftIcon: {
    justifyContent: "center",
    alignItems: "center",
  },
  inputWrapper: {
    flex: 1,
    height: "100%",
    overflow: "hidden",
    backgroundColor: "transparent",
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 16,
    color: colors.text,
    backgroundColor: "transparent",
  },
  inputWithLeftIcon: {
    marginLeft: 8,
  },
  inputWithRightIcon: {
    marginRight: 8,
  },
  iconButton: {
    justifyContent: "center",
    alignItems: "center",
    padding: 4,
  },
  rightIconWrapper: {
    justifyContent: "center",
    alignItems: "center",
    padding: 4,
  },
  errorText: {
    fontSize: 12,
    marginTop: 4,
    color: colors.error,
  },
  hintText: {
    fontSize: 12,
    marginTop: 4,
    color: colors.textSecondary,
  },
}));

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
  accessibilityLabel,
  accessibilityHint,
  ...props
}: InputProps) {
  const { t } = useTranslation();
  const { colors, isDark, iconSizes } = useStyles();
  const styles = useInputStyles();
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

  const animatedShadowStyle = !isDark
    ? {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity,
        shadowRadius,
        elevation,
      }
    : {};

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && (
        <View style={styles.labelRow}>
          <Text style={[styles.label, error && styles.labelError]}>
            {label}
            {required && <Text style={styles.required}> *</Text>}
          </Text>
        </View>
      )}

      <Animated.View
        style={[
          styles.inputContainer,
          disabled ? styles.inputContainerDisabled : styles.inputContainerEnabled,
          error ? styles.inputContainerError : styles.inputContainerNormal,
          animatedShadowStyle,
          inputStyle,
        ]}
      >
        {leftIcon && <View style={styles.inputLeftIcon}>{leftIcon}</View>}

        <View style={styles.inputWrapper}>
          <TextInput
            {...props}
            style={
              [
                styles.input,
                leftIcon && styles.inputWithLeftIcon,
                (rightIcon || isPassword) && styles.inputWithRightIcon,
              ].filter(Boolean) as StyleProp<TextStyle>
            }
            placeholderTextColor={colors.placeholder}
            editable={!disabled}
            secureTextEntry={isPassword && !showPassword}
            // Prevent yellow autofill background on Android
            {...(Platform.OS === "android" && { importantForAutofill: "no" })}
            onFocus={(e) => {
              setIsFocused(true);
              props.onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              props.onBlur?.(e);
            }}
            accessibilityLabel={accessibilityLabel || label}
            accessibilityHint={accessibilityHint || (error ? error : hint)}
            accessibilityState={{
              disabled: disabled,
            }}
          />
        </View>

        {isPassword && (
          <TouchableOpacity
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            style={styles.iconButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={
              showPassword
                ? t("common.accessibility.hidePassword")
                : t("common.accessibility.showPassword")
            }
            accessibilityState={{ checked: showPassword }}
          >
            {showPassword ? (
              <EyeOff size={iconSizes.md} color={colors.textSecondary} />
            ) : (
              <Eye size={iconSizes.md} color={colors.textSecondary} />
            )}
          </TouchableOpacity>
        )}

        {rightIcon && !isPassword && <View style={styles.rightIconWrapper}>{rightIcon}</View>}
      </Animated.View>

      {error && <Text style={styles.errorText}>{error}</Text>}

      {hint && !error && <Text style={styles.hintText}>{hint}</Text>}
    </View>
  );
}
