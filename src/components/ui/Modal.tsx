/**
 * Modal Component
 * Reusable modal dialog with customizable content
 */

import React from "react";
import {
  Modal as RNModal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  ViewStyle,
  ScrollView,
} from "react-native";
import { X } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { spacing, borderRadius, textStyles, iconSizes, shadows } from "@/theme";

interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  showCloseButton?: boolean;
  closeOnBackdrop?: boolean;
  size?: "sm" | "md" | "lg" | "full";
  footer?: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
}

export function Modal({
  visible,
  onClose,
  title,
  children,
  showCloseButton = true,
  closeOnBackdrop = true,
  size = "md",
  footer,
  style,
  testID,
}: ModalProps) {
  const { colors } = useTheme();

  const getSizeStyle = (): ViewStyle => {
    switch (size) {
      case "sm":
        return { width: "80%", maxWidth: 320 };
      case "lg":
        return { width: "95%", maxWidth: 600 };
      case "full":
        return { width: "100%", height: "100%", borderRadius: 0 };
      case "md":
      default:
        return { width: "90%", maxWidth: 480 };
    }
  };

  const handleBackdropPress = () => {
    if (closeOnBackdrop) {
      onClose();
    }
  };

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      testID={testID}
    >
      <TouchableWithoutFeedback onPress={handleBackdropPress}>
        <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.keyboardView}
          >
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.container,
                  getSizeStyle(),
                  { backgroundColor: colors.card },
                  shadows.xl,
                  style,
                ]}
              >
                {/* Header */}
                {(title || showCloseButton) && (
                  <View style={styles.header}>
                    {title && <Text style={[styles.title, { color: colors.text }]}>{title}</Text>}
                    {showCloseButton && (
                      <TouchableOpacity
                        onPress={onClose}
                        style={styles.closeButton}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <X size={iconSizes.base} color={colors.textSecondary} />
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {/* Content */}
                <ScrollView
                  style={styles.content}
                  contentContainerStyle={styles.contentContainer}
                  showsVerticalScrollIndicator={false}
                >
                  {children}
                </ScrollView>

                {/* Footer */}
                {footer && (
                  <View style={[styles.footer, { borderTopColor: colors.border }]}>{footer}</View>
                )}
              </View>
            </TouchableWithoutFeedback>
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  keyboardView: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
  },
  container: {
    borderRadius: borderRadius.lg,
    maxHeight: "90%",
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.base,
    paddingTop: spacing.base,
    paddingBottom: spacing.md,
  },
  title: {
    ...textStyles.h4,
    flex: 1,
  },
  closeButton: {
    padding: spacing.xs,
    marginLeft: spacing.sm,
  },
  content: {
    flexGrow: 0,
  },
  contentContainer: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.base,
  },
  footer: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
});
