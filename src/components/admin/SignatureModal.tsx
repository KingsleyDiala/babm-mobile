/**
 * SignatureModal Component
 * Two-step signature capture modal for document signing
 * Step 1: Select signer from list (student or guardians) and confirm identity
 * Step 2: Signature capture canvas
 */

import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import * as Haptics from "expo-haptics";
import { Check, User, Users } from "lucide-react-native";

// Delay to wait for BottomSheet close animation before showing SignatureCapture
// This prevents two Modals from being visible simultaneously which causes freezing on iOS
const MODAL_TRANSITION_DELAY = 350;

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { BottomSheet, Button, SignatureCapture } from "@/components/ui";
import type { Guardian, RequiredSignature } from "@/types";
import { useDeviceType } from "@/utils/responsive";

interface SignatureModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (
    signature: string,
    signatureType: "STUDENT" | "GUARDIAN",
    signerName: string,
    guardianId?: string
  ) => void | Promise<void>;
  onError?: (error: Error) => void;
  isSubmitting: boolean;
  studentName: string;
  isMinor: boolean;
  guardians: Guardian[];
  requiredSignatures: RequiredSignature[];
}

interface SignerOption {
  id: string;
  name: string;
  type: "STUDENT" | "GUARDIAN";
  guardianId?: string;
  relationship?: string;
}

export function SignatureModal({
  visible,
  onClose,
  onConfirm,
  onError,
  isSubmitting,
  studentName,
  isMinor,
  guardians,
  requiredSignatures,
}: SignatureModalProps) {
  const { t } = useTranslation();
  const { isTablet } = useDeviceType();
  const { colors } = useStyles();
  const styles = useSignatureModalStyles(isTablet);

  const [selectedSignerId, setSelectedSignerId] = useState<string | null>(null);
  const [identityConfirmed, setIdentityConfirmed] = useState(false);
  const [showSignatureCapture, setShowSignatureCapture] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const transitionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup effect: clear pending timeouts when component unmounts or modal closes
  useEffect(() => {
    if (!visible) {
      // Reset state when modal is closed externally
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current);
        transitionTimeoutRef.current = null;
      }
      setSelectedSignerId(null);
      setIdentityConfirmed(false);
      setShowSignatureCapture(false);
      setIsTransitioning(false);
    }

    return () => {
      // Cleanup on unmount
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current);
        transitionTimeoutRef.current = null;
      }
    };
  }, [visible]);

  // Determine what signatures are still needed
  const studentSignatureNeeded = requiredSignatures.some(
    (sig) => sig.type === "STUDENT" && !sig.signed
  );
  const guardianSignatureNeeded = requiredSignatures.some(
    (sig) => sig.type === "GUARDIAN" && !sig.signed
  );

  // Build list of available signers
  const signerOptions = useMemo((): SignerOption[] => {
    const options: SignerOption[] = [];

    // Add student option if student signature is needed
    if (studentSignatureNeeded) {
      options.push({
        id: "student",
        name: studentName,
        type: "STUDENT",
      });
    }

    // Add guardian options if minor and guardian signature is needed
    if (isMinor && guardianSignatureNeeded && guardians.length > 0) {
      guardians.forEach((guardian) => {
        options.push({
          id: `guardian-${guardian.id}`,
          name: `${guardian.first_name} ${guardian.last_name}`,
          type: "GUARDIAN",
          guardianId: guardian.id,
          relationship: guardian.relationship,
        });
      });
    }

    return options;
  }, [studentName, studentSignatureNeeded, isMinor, guardianSignatureNeeded, guardians]);

  // Get selected signer details
  const selectedSigner = useMemo(() => {
    return signerOptions.find((s) => s.id === selectedSignerId) || null;
  }, [signerOptions, selectedSignerId]);

  const handleReset = useCallback(() => {
    // Clear any pending transition timeout
    if (transitionTimeoutRef.current) {
      clearTimeout(transitionTimeoutRef.current);
      transitionTimeoutRef.current = null;
    }
    setSelectedSignerId(null);
    setIdentityConfirmed(false);
    setShowSignatureCapture(false);
    setIsTransitioning(false);
  }, []);

  const handleClose = useCallback(() => {
    handleReset();
    onClose();
  }, [handleReset, onClose]);

  const handleSignerSelect = (signer: SignerOption) => {
    Haptics.selectionAsync();
    setSelectedSignerId(signer.id);
  };

  const handleContinueToSignature = () => {
    if (!selectedSigner || isTransitioning) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Start transition: hide BottomSheet first
    setIsTransitioning(true);

    // Wait for BottomSheet close animation to complete before showing SignatureCapture
    // This prevents two Modals from being visible simultaneously (causes freeze on iOS)
    transitionTimeoutRef.current = setTimeout(() => {
      setShowSignatureCapture(true);
      transitionTimeoutRef.current = null;
    }, MODAL_TRANSITION_DELAY);
  };

  const handleSignatureConfirm = async (signature: string) => {
    if (!selectedSigner) {
      return;
    }

    await onConfirm(signature, selectedSigner.type, selectedSigner.name, selectedSigner.guardianId);

    handleReset();
  };

  const handleSignatureCaptureClose = () => {
    // Hide SignatureCapture and show BottomSheet again after a delay
    setShowSignatureCapture(false);

    // Small delay before showing BottomSheet to prevent modal overlap
    transitionTimeoutRef.current = setTimeout(() => {
      setIsTransitioning(false);
      transitionTimeoutRef.current = null;
    }, MODAL_TRANSITION_DELAY);
  };

  const canContinue = selectedSigner !== null && identityConfirmed;

  // Calculate dynamic height based on number of options
  // Base height accounts for: header (title/subtitle), checkbox, button, padding
  // Title/subtitle are now in BottomSheet header, so base height can be smaller
  const sheetHeight = useMemo(() => {
    const baseHeight = isTablet ? 420 : 360;
    const perOptionHeight = isTablet ? 80 : 70;
    const optionCount = signerOptions.length;
    return Math.min(baseHeight + optionCount * perOptionHeight, isTablet ? 700 : 600);
  }, [isTablet, signerOptions.length]);

  return (
    <>
      {/* Identity Confirmation Sheet */}
      <BottomSheet
        visible={visible && !showSignatureCapture && !isTransitioning}
        onClose={handleClose}
        height={sheetHeight}
        title={t("admin.signing.selectSigner")}
        subtitle={t("admin.signing.selectSignerDesc", { studentName })}
        scrollEnabled={false}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.sheetContent}
        >
          {/* Signer Selection List */}
          <View style={styles.signerList}>
            {signerOptions.map((signer) => {
              const isSelected = selectedSignerId === signer.id;
              const isStudent = signer.type === "STUDENT";

              return (
                <Pressable
                  key={signer.id}
                  style={[
                    styles.signerCard,
                    isSelected && styles.signerCardSelected,
                    { borderColor: isSelected ? colors.primary : colors.border },
                  ]}
                  onPress={() => handleSignerSelect(signer)}
                >
                  <View
                    style={[
                      styles.signerIcon,
                      { backgroundColor: isStudent ? colors.primary + "15" : colors.info + "15" },
                    ]}
                  >
                    {isStudent ? (
                      <User size={isTablet ? 24 : 20} color={colors.primary} />
                    ) : (
                      <Users size={isTablet ? 24 : 20} color={colors.info} />
                    )}
                  </View>
                  <View style={styles.signerInfo}>
                    <Text style={styles.signerName}>{signer.name}</Text>
                    <Text style={styles.signerRole}>
                      {isStudent
                        ? t("admin.signing.student")
                        : `${t("admin.signing.guardian")} (${signer.relationship})`}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.radioOuter,
                      { borderColor: isSelected ? colors.primary : colors.border },
                    ]}
                  >
                    {isSelected && (
                      <View style={[styles.radioInner, { backgroundColor: colors.primary }]} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Identity Confirmation Checkbox */}
          <Pressable
            style={styles.confirmationRow}
            onPress={() => {
              Haptics.selectionAsync();
              setIdentityConfirmed(!identityConfirmed);
            }}
          >
            <View
              style={[
                styles.checkbox,
                identityConfirmed && styles.checkboxChecked,
                { borderColor: identityConfirmed ? colors.primary : colors.border },
              ]}
            >
              {identityConfirmed && (
                <Check size={isTablet ? 18 : 14} color={colors.primary} strokeWidth={3} />
              )}
            </View>
            <Text style={styles.confirmationText}>
              {t("admin.signing.identityConfirmationCheck")}
            </Text>
          </Pressable>

          {/* Continue Button */}
          <Button
            title={t("admin.signing.continueToSignature")}
            onPress={handleContinueToSignature}
            disabled={!canContinue}
            fullWidth
            style={styles.continueButton}
            size={isTablet ? "lg" : "md"}
          />
        </ScrollView>
      </BottomSheet>

      {/* Signature Capture Modal */}
      <SignatureCapture
        visible={showSignatureCapture}
        onClose={handleSignatureCaptureClose}
        onConfirm={handleSignatureConfirm}
        onError={onError}
        isSubmitting={isSubmitting}
        title={t("admin.signing.signDocument")}
        subtitle={t("admin.signing.signatureFor", { name: selectedSigner?.name || "" })}
        signHereText={t("admin.signing.signHere")}
        confirmButtonText={t("admin.signing.confirmSignature")}
      />
    </>
  );
}

const useSignatureModalStyles = (isTablet: boolean) =>
  createThemedStyles((colors) => ({
    sheetContent: {
      padding: isTablet ? 32 : 24,
      paddingBottom: isTablet ? 40 : 32,
    },
    signerList: {
      gap: isTablet ? 12 : 10,
      marginBottom: isTablet ? 28 : 20,
    },
    signerCard: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      padding: isTablet ? 16 : 14,
      borderRadius: isTablet ? 12 : 10,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    signerCardSelected: {
      backgroundColor: colors.primary + "08",
    },
    signerIcon: {
      width: isTablet ? 48 : 40,
      height: isTablet ? 48 : 40,
      borderRadius: isTablet ? 24 : 20,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      marginRight: isTablet ? 14 : 12,
    },
    signerInfo: {
      flex: 1,
    },
    signerName: {
      fontSize: isTablet ? 17 : 15,
      fontWeight: "600" as const,
      color: colors.text,
      marginBottom: 2,
    },
    signerRole: {
      fontSize: isTablet ? 14 : 12,
      color: colors.textSecondary,
    },
    radioOuter: {
      width: isTablet ? 24 : 20,
      height: isTablet ? 24 : 20,
      borderRadius: isTablet ? 12 : 10,
      borderWidth: 2,
      borderColor: colors.border,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
    radioInner: {
      width: isTablet ? 12 : 10,
      height: isTablet ? 12 : 10,
      borderRadius: isTablet ? 6 : 5,
      backgroundColor: colors.primary,
    },
    confirmationRow: {
      flexDirection: "row" as const,
      alignItems: "flex-start" as const,
      marginBottom: isTablet ? 24 : 20,
      paddingVertical: isTablet ? 8 : 4,
    },
    checkbox: {
      width: isTablet ? 24 : 20,
      height: isTablet ? 24 : 20,
      borderRadius: isTablet ? 6 : 4,
      borderWidth: 2,
      borderColor: colors.border,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      marginRight: isTablet ? 14 : 12,
      marginTop: 2,
      backgroundColor: colors.background,
    },
    checkboxChecked: {
      backgroundColor: colors.primary + "15",
    },
    confirmationText: {
      flex: 1,
      fontSize: isTablet ? 15 : 13,
      color: colors.textSecondary,
      lineHeight: isTablet ? 22 : 18,
    },
    continueButton: {
      marginTop: isTablet ? 8 : 4,
    },
  }))();
