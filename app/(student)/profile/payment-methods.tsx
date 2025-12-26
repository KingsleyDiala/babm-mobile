/**
 * Payment Methods Screen
 * Manage payment methods with credit cards and bank accounts
 */

import { useState, useRef, useEffect, useCallback } from "react";
import { View, Text, Pressable, Animated, Alert } from "react-native";
import * as Haptics from "expo-haptics";
import {
  CreditCard,
  Building2,
  Plus,
  ChevronRight,
  Check,
  MoreVertical,
  Trash2,
  Pencil,
} from "lucide-react-native";

import { ScreenContainer, ScreenHeader, IconBackground, BottomSheet } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";

interface PaymentMethod {
  id: string;
  type: "card" | "bank";
  name: string;
  lastFour: string;
  isDefault: boolean;
  expiryDate?: string;
  bankName?: string;
}

/**
 * Skeleton loading state for payment method card
 */
function PaymentCardSkeleton() {
  const styles = useScreenStyles();
  const shimmerAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim]);

  return (
    <Animated.View style={[styles.paymentCard, { opacity: shimmerAnim }]}>
      <View style={styles.skeletonIcon} />
      <View style={styles.paymentInfo}>
        <View style={styles.skeletonTitle} />
        <View style={styles.skeletonSubtitle} />
      </View>
    </Animated.View>
  );
}

export default function PaymentMethodsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();

  const [isLoading, setIsLoading] = useState(true);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);

  // Animation values for staggered entry
  const cardAnimations = useRef<Animated.Value[]>([]).current;

  // Simulate loading payment methods
  useEffect(() => {
    const timer = setTimeout(() => {
      setPaymentMethods([
        {
          id: "1",
          type: "card",
          name: "Visa",
          lastFour: "4242",
          isDefault: true,
          expiryDate: "12/25",
        },
        {
          id: "2",
          type: "card",
          name: "Mastercard",
          lastFour: "8888",
          isDefault: false,
          expiryDate: "08/26",
        },
        {
          id: "3",
          type: "bank",
          name: "Sparkasse",
          lastFour: "7890",
          isDefault: false,
          bankName: "Sparkasse Berlin",
        },
      ]);
      setIsLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  // Setup animations when payment methods change
  useEffect(() => {
    if (!isLoading && paymentMethods.length > 0) {
      // Clear existing animations
      cardAnimations.length = 0;

      // Create new animation values
      paymentMethods.forEach(() => {
        cardAnimations.push(new Animated.Value(0));
      });

      // Add one more for the add button
      cardAnimations.push(new Animated.Value(0));

      // Run staggered animations
      const animations = cardAnimations.map((anim, index) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          delay: STAGGER_DELAY * index,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        })
      );

      Animated.parallel(animations).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, paymentMethods.length]);

  const handleAddPaymentMethod = useCallback((type: "card" | "bank") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowAddSheet(false);
    Alert.alert(
      type === "card" ? "Karte hinzufügen" : "Bankkonto hinzufügen",
      "Diese Funktion wird bald verfügbar sein."
    );
  }, []);

  const handleSetDefault = useCallback(() => {
    if (selectedMethod) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPaymentMethods((prev) =>
        prev.map((method) => ({
          ...method,
          isDefault: method.id === selectedMethod.id,
        }))
      );
      setShowActionSheet(false);
      setSelectedMethod(null);
    }
  }, [selectedMethod]);

  const handleDeleteMethod = useCallback(() => {
    if (selectedMethod) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert(
        "Zahlungsmethode löschen",
        `Möchten Sie ${selectedMethod.name} ****${selectedMethod.lastFour} wirklich löschen?`,
        [
          { text: "Abbrechen", style: "cancel" },
          {
            text: "Löschen",
            style: "destructive",
            onPress: () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              setPaymentMethods((prev) => prev.filter((method) => method.id !== selectedMethod.id));
              setShowActionSheet(false);
              setSelectedMethod(null);
            },
          },
        ]
      );
    }
  }, [selectedMethod]);

  const openActionSheet = useCallback((method: PaymentMethod) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMethod(method);
    setShowActionSheet(true);
  }, []);

  const getAnimStyle = (index: number) => {
    const anim = cardAnimations[index];
    if (!anim) return {};
    return {
      opacity: anim,
      transform: [
        {
          translateY: anim.interpolate({
            inputRange: [0, 1],
            outputRange: [20, 0],
          }),
        },
      ],
    };
  };

  return (
    <ScreenContainer scrollable edges={[]}>
      <ScreenHeader title="Zahlungsmethoden" />

      {/* Payment Methods List */}
      <View style={[styles.section, styles.firstSection]}>
        <Text style={styles.sectionTitle}>Ihre Zahlungsmethoden</Text>

        {isLoading ? (
          <View style={styles.cardList}>
            <PaymentCardSkeleton />
            <PaymentCardSkeleton />
          </View>
        ) : paymentMethods.length === 0 ? (
          <View style={styles.emptyState}>
            <IconBackground size="large" color={colors.textSecondary} opacity={10}>
              <CreditCard size={28} color={colors.textSecondary} />
            </IconBackground>
            <Text style={styles.emptyTitle}>Keine Zahlungsmethoden</Text>
            <Text style={styles.emptySubtitle}>
              Fügen Sie eine Karte oder ein Bankkonto hinzu, um Zahlungen zu tätigen.
            </Text>
          </View>
        ) : (
          <View style={styles.cardList}>
            {paymentMethods.map((method, index) => (
              <Animated.View key={method.id} style={getAnimStyle(index)}>
                <Pressable style={styles.paymentCard} onPress={() => openActionSheet(method)}>
                  <IconBackground
                    size="medium"
                    color={method.type === "card" ? colors.primary : colors.success}
                    opacity={15}
                  >
                    {method.type === "card" ? (
                      <CreditCard size={22} color={colors.primary} />
                    ) : (
                      <Building2 size={22} color={colors.success} />
                    )}
                  </IconBackground>

                  <View style={styles.paymentInfo}>
                    <View style={styles.paymentHeader}>
                      <Text style={styles.paymentName}>
                        {method.name} ****{method.lastFour}
                      </Text>
                      {method.isDefault && (
                        <View style={styles.defaultBadge}>
                          <Check size={12} color={colors.success} />
                          <Text style={styles.defaultText}>Standard</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.paymentSubtitle}>
                      {method.type === "card" ? `Läuft ab ${method.expiryDate}` : method.bankName}
                    </Text>
                  </View>

                  <MoreVertical size={20} color={colors.textSecondary} />
                </Pressable>
              </Animated.View>
            ))}
          </View>
        )}
      </View>

      {/* Add Payment Method Button */}
      {!isLoading && (
        <Animated.View style={getAnimStyle(paymentMethods.length)}>
          <Pressable style={styles.addButton} onPress={() => setShowAddSheet(true)}>
            <IconBackground size="medium" color={colors.primary} opacity={15}>
              <Plus size={22} color={colors.primary} />
            </IconBackground>
            <View style={styles.addButtonContent}>
              <Text style={styles.addButtonTitle}>Zahlungsmethode hinzufügen</Text>
              <Text style={styles.addButtonSubtitle}>Karte oder Bankkonto</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        </Animated.View>
      )}

      {/* Add Payment Method Bottom Sheet */}
      <BottomSheet visible={showAddSheet} onClose={() => setShowAddSheet(false)} showHandle>
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>Zahlungsmethode hinzufügen</Text>
          <Text style={styles.sheetSubtitle}>Wählen Sie die Art der Zahlungsmethode</Text>

          <Pressable style={styles.sheetOption} onPress={() => handleAddPaymentMethod("card")}>
            <IconBackground size="medium" color={colors.primary} opacity={15}>
              <CreditCard size={22} color={colors.primary} />
            </IconBackground>
            <View style={styles.sheetOptionContent}>
              <Text style={styles.sheetOptionTitle}>Kredit-/Debitkarte</Text>
              <Text style={styles.sheetOptionSubtitle}>Visa, Mastercard, American Express</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>

          <Pressable style={styles.sheetOption} onPress={() => handleAddPaymentMethod("bank")}>
            <IconBackground size="medium" color={colors.success} opacity={15}>
              <Building2 size={22} color={colors.success} />
            </IconBackground>
            <View style={styles.sheetOptionContent}>
              <Text style={styles.sheetOptionTitle}>Bankkonto (SEPA)</Text>
              <Text style={styles.sheetOptionSubtitle}>Lastschrift von Ihrem Bankkonto</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        </View>
      </BottomSheet>

      {/* Action Sheet for Selected Payment Method */}
      <BottomSheet
        visible={showActionSheet}
        onClose={() => {
          setShowActionSheet(false);
          setSelectedMethod(null);
        }}
        showHandle
      >
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>
            {selectedMethod?.name} ****{selectedMethod?.lastFour}
          </Text>
          <Text style={styles.sheetSubtitle}>Aktionen für diese Zahlungsmethode</Text>

          {!selectedMethod?.isDefault && (
            <Pressable style={styles.sheetOption} onPress={handleSetDefault}>
              <IconBackground size="medium" color={colors.success} opacity={15}>
                <Check size={22} color={colors.success} />
              </IconBackground>
              <View style={styles.sheetOptionContent}>
                <Text style={styles.sheetOptionTitle}>Als Standard festlegen</Text>
                <Text style={styles.sheetOptionSubtitle}>
                  Diese Methode für alle Zahlungen verwenden
                </Text>
              </View>
            </Pressable>
          )}

          <Pressable
            style={styles.sheetOption}
            onPress={() => {
              setShowActionSheet(false);
              Alert.alert("Bearbeiten", "Diese Funktion wird bald verfügbar sein.");
            }}
          >
            <IconBackground size="medium" color={colors.warning} opacity={15}>
              <Pencil size={22} color={colors.warning} />
            </IconBackground>
            <View style={styles.sheetOptionContent}>
              <Text style={styles.sheetOptionTitle}>Bearbeiten</Text>
              <Text style={styles.sheetOptionSubtitle}>Details dieser Zahlungsmethode ändern</Text>
            </View>
          </Pressable>

          <Pressable style={styles.sheetOption} onPress={handleDeleteMethod}>
            <IconBackground size="medium" color={colors.error} opacity={15}>
              <Trash2 size={22} color={colors.error} />
            </IconBackground>
            <View style={styles.sheetOptionContent}>
              <Text style={[styles.sheetOptionTitle, { color: colors.error }]}>Löschen</Text>
              <Text style={styles.sheetOptionSubtitle}>Diese Zahlungsmethode entfernen</Text>
            </View>
          </Pressable>
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  section: {
    marginBottom: 24,
  },
  firstSection: {
    marginTop: 38,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 16,
  },
  cardList: {
    gap: 12,
  },
  paymentCard: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  paymentInfo: {
    flex: 1,
    marginLeft: 16,
  },
  paymentHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
  },
  paymentName: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
  },
  defaultBadge: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    backgroundColor: colors.success + "15",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  defaultText: {
    fontSize: 11,
    fontWeight: "500" as const,
    color: colors.success,
  },
  paymentSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  addButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed" as const,
  },
  addButtonContent: {
    flex: 1,
    marginLeft: 16,
  },
  addButtonTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.primary,
  },
  addButtonSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  emptyState: {
    alignItems: "center" as const,
    paddingVertical: 40,
    backgroundColor: colors.card,
    borderRadius: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center" as const,
    paddingHorizontal: 32,
  },
  // Bottom Sheet Styles
  sheetContent: {
    paddingTop: 8,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: colors.text,
    textAlign: "center" as const,
    marginBottom: 8,
  },
  sheetSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center" as const,
    marginBottom: 24,
  },
  sheetOption: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  sheetOptionContent: {
    flex: 1,
    marginLeft: 16,
  },
  sheetOptionTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
  },
  sheetOptionSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // Skeleton Styles
  skeletonIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.border,
  },
  skeletonTitle: {
    width: 140,
    height: 16,
    borderRadius: 4,
    backgroundColor: colors.border,
    marginBottom: 8,
  },
  skeletonSubtitle: {
    width: 100,
    height: 13,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
}));
