/**
 * NavStyleBottomSheet
 * Shared bottom sheet for selecting navigation bar style (classic vs floating).
 * Used in both student more screen and instructor settings.
 */

import { View, Text, Pressable, Animated } from "react-native";
import { useRef } from "react";
import { Check } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import type { TabBarStyle } from "@/store";
import { BottomSheet } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";

interface NavStyleBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  currentStyle: TabBarStyle;
  onSelect: (style: TabBarStyle) => void;
}

export function NavStyleBottomSheet({
  visible,
  onClose,
  currentStyle,
  onSelect,
}: NavStyleBottomSheetProps) {
  const styles = useNavStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const navStyles: Array<{
    style: TabBarStyle;
    icon: React.ReactNode;
    label: string;
    description: string;
  }> = [
    {
      style: "classic",
      icon: (
        <View style={[styles.iconBg, { backgroundColor: colors.primary + "20" }]}>
          <View style={styles.classicIcon}>
            <View style={[styles.classicBar, { backgroundColor: colors.primary }]} />
          </View>
        </View>
      ),
      label: t("settings.navClassic"),
      description: t("settings.navClassicDesc"),
    },
    {
      style: "floating",
      icon: (
        <View style={[styles.iconBg, { backgroundColor: colors.info + "20" }]}>
          <View style={styles.floatingIcon}>
            <View style={[styles.floatingPill, { backgroundColor: colors.info }]} />
          </View>
        </View>
      ),
      label: t("settings.navFloating"),
      description: t("settings.navFloatingDesc"),
    },
  ];

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t("settings.selectNavStyle")}>
      <View style={{ gap: 12 }}>
        {navStyles.map((ns) => (
          <RadioOption
            key={ns.style}
            label={ns.label}
            sublabel={ns.description}
            isSelected={currentStyle === ns.style}
            onSelect={() => onSelect(ns.style)}
            icon={ns.icon}
          />
        ))}
      </View>
    </BottomSheet>
  );
}

/**
 * Radio option row with press animation
 */
function RadioOption({
  label,
  sublabel,
  isSelected,
  onSelect,
  icon,
}: {
  label: string;
  sublabel?: string;
  isSelected: boolean;
  onSelect: () => void;
  icon?: React.ReactNode;
}) {
  const styles = useNavStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      friction: 8,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 6,
      tension: 150,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        style={[styles.radioOption, isSelected && styles.radioOptionSelected]}
        onPress={onSelect}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <View style={styles.radioOptionContent}>
          {icon && <View style={styles.radioOptionIcon}>{icon}</View>}
          <View style={styles.radioOptionText}>
            <Text style={[styles.radioOptionLabel, isSelected && styles.radioOptionLabelSelected]}>
              {label}
            </Text>
            {sublabel && <Text style={styles.radioOptionSublabel}>{sublabel}</Text>}
          </View>
        </View>
        <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
          {isSelected && (
            <View style={styles.radioCircleInner}>
              <Check size={12} color="#FFFFFF" strokeWidth={3} />
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const useNavStyles = createThemedStyles((colors) => ({
  iconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  classicIcon: {
    width: 28,
    height: 20,
    justifyContent: "flex-end",
  },
  classicBar: {
    height: 4,
    borderRadius: 2,
    width: "100%",
  },
  floatingIcon: {
    width: 28,
    height: 20,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  floatingPill: {
    height: 6,
    width: 20,
    borderRadius: 3,
  },
  radioOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  radioOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + "08",
  },
  radioOptionContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  radioOptionIcon: {
    marginRight: 14,
  },
  radioOptionText: {
    flex: 1,
  },
  radioOptionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  radioOptionLabelSelected: {
    color: colors.primary,
  },
  radioOptionSublabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  radioCircleSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  radioCircleInner: {
    alignItems: "center",
    justifyContent: "center",
  },
}));
