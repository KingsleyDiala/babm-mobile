/**
 * ComplianceDocumentUploadSheet Component
 * Bottom sheet for uploading compliance documents with file picker and form
 */

import { useState, useCallback, useMemo } from "react";
import { View, Text, Pressable, Image, ActivityIndicator } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { format } from "date-fns";
import { de, enUS } from "date-fns/locale";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Camera, ImageIcon, FileText, Calendar, X, Check, AlertCircle } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { BottomSheet, Input } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useTranslation } from "@/i18n";
import { useFeedback } from "@/hooks/useFeedback";
import { getErrorMessage } from "@/api/client";
import { type PickedFile } from "@/api/compliance-document.api";
import {
  type ComplianceDocumentType,
  type CreateComplianceDocumentRequest,
  getComplianceDocumentTypeInfo,
  calculateExpiryDate,
} from "@/types/compliance-document";

interface ComplianceDocumentUploadSheetProps {
  /** Whether the sheet is visible */
  visible: boolean;
  /** Callback when sheet should close */
  onClose: () => void;
  /** Document type to upload */
  documentType: ComplianceDocumentType;
  /** Whether this is a re-upload (for rejected documents) */
  isReupload?: boolean;
  /** Callback when upload is submitted */
  onSubmit: (
    file: PickedFile,
    data: Omit<CreateComplianceDocumentRequest, "file_id">
  ) => Promise<void>;
  /** Whether submission is in progress */
  isSubmitting?: boolean;
}

export function ComplianceDocumentUploadSheet({
  visible,
  onClose,
  documentType,
  isReupload = false,
  onSubmit,
  isSubmitting = false,
}: ComplianceDocumentUploadSheetProps) {
  const styles = useSheetStyles();
  const { colors } = useStyles();
  const { t, locale } = useTranslation();
  const { showWarning, FeedbackModalComponent } = useFeedback();

  // Form state
  const [selectedFile, setSelectedFile] = useState<PickedFile | null>(null);
  const [issueDate, setIssueDate] = useState<Date>(new Date());
  const [issuerName, setIssuerName] = useState("");
  const [certificateNumber, setCertificateNumber] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Get document type info
  const typeInfo = useMemo(() => getComplianceDocumentTypeInfo(documentType), [documentType]);

  // Calculate expiry date based on issue date
  const expiryDate = useMemo(() => {
    return calculateExpiryDate(issueDate, documentType);
  }, [issueDate, documentType]);

  // Get translated document type label
  const getTypeLabel = (type: ComplianceDocumentType): string => {
    const labels: Record<ComplianceDocumentType, string> = {
      FIRST_AID: t("compliance.types.firstAid"),
      EYE_TEST_GROUP1: t("compliance.types.eyeTestGroup1"),
      EYE_TEST_GROUP2: t("compliance.types.eyeTestGroup2"),
      MEDICAL_EXAM: t("compliance.types.medicalExam"),
      BIOMETRIC_PHOTO: t("compliance.types.biometricPhoto"),
    };
    return labels[type] || type;
  };

  // Reset form when sheet closes
  const handleClose = useCallback(() => {
    setSelectedFile(null);
    setIssueDate(new Date());
    setIssuerName("");
    setCertificateNumber("");
    setFormError(null);
    onClose();
  }, [onClose]);

  // Pick image from camera
  const handleCameraPress = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showWarning({
        title: t("compliance.upload.permissionRequired"),
        message: t("compliance.upload.cameraPermissionMessage"),
      });
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setSelectedFile({
        uri: asset.uri,
        name: `${documentType}_${Date.now()}.jpg`,
        type: "image/jpeg",
      });
      setFormError(null);
    }
  }, [documentType, t, showWarning]);

  // Pick image from gallery
  const handleGalleryPress = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showWarning({
        title: t("compliance.upload.permissionRequired"),
        message: t("compliance.upload.galleryPermissionMessage"),
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const fileName = asset.fileName || `${documentType}_${Date.now()}.jpg`;
      setSelectedFile({
        uri: asset.uri,
        name: fileName,
        type: asset.mimeType || "image/jpeg",
      });
      setFormError(null);
    }
  }, [documentType, t, showWarning]);

  // Pick document (PDF)
  const handleDocumentPress = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/*"],
      copyToCacheDirectory: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setSelectedFile({
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType || "application/pdf",
      });
      setFormError(null);
    }
  }, []);

  // Clear selected file
  const handleClearFile = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedFile(null);
  }, []);

  // Handle date change
  const handleDateChange = useCallback((_event: unknown, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setIssueDate(selectedDate);
    }
  }, []);

  // Format date for display
  const formatDisplayDate = (date: Date): string => {
    return format(date, "dd.MM.yyyy", {
      locale: locale === "de" ? de : enUS,
    });
  };

  // Validate and submit
  const handleSubmit = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Validate
    if (!selectedFile) {
      setFormError(t("compliance.upload.errors.noFile"));
      return;
    }

    if (!issueDate) {
      setFormError(t("compliance.upload.errors.noDate"));
      return;
    }

    setFormError(null);

    try {
      const issueDateStr = issueDate.toISOString().split("T")[0] || "";
      const expiryDateStr = expiryDate ? expiryDate.toISOString().split("T")[0] || null : null;

      const data: Omit<CreateComplianceDocumentRequest, "file_id"> = {
        document_type: documentType,
        issue_date: issueDateStr,
        expiry_date: expiryDateStr,
        issuer_name: issuerName.trim() || undefined,
        certificate_number: certificateNumber.trim() || undefined,
      };

      await onSubmit(selectedFile, data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      handleClose();
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      // Extract error message from API response or use fallback
      const errorMessage = getErrorMessage(error);
      setFormError(errorMessage || t("compliance.upload.errors.uploadFailed"));
    }
  }, [
    selectedFile,
    issueDate,
    expiryDate,
    documentType,
    issuerName,
    certificateNumber,
    onSubmit,
    handleClose,
    t,
  ]);

  return (
    <>
      <BottomSheet
        visible={visible}
        onClose={handleClose}
        title={isReupload ? t("compliance.upload.reuploadTitle") : t("compliance.upload.title")}
      >
        {/* Document Type Info */}
        <View style={[styles.typeInfo, { backgroundColor: colors.background }]}>
          <Text style={[styles.typeLabel, { color: colors.text }]}>
            {getTypeLabel(documentType)}
          </Text>
          {typeInfo && (
            <Text style={[styles.validityInfo, { color: colors.textSecondary }]}>
              {typeInfo.validityYears === null
                ? t("compliance.validityLifetime")
                : t("compliance.validityYears", { years: typeInfo.validityYears })}
            </Text>
          )}
        </View>

        {/* File Selection */}
        <Text style={[styles.sectionLabel, { color: colors.text }]}>
          {t("compliance.upload.selectFile")}
        </Text>

        {!selectedFile ? (
          <View style={styles.filePickerRow}>
            <Pressable
              style={({ pressed }) => [
                styles.pickerButton,
                { backgroundColor: colors.background, borderColor: colors.border },
                pressed && styles.pickerButtonPressed,
              ]}
              onPress={handleCameraPress}
            >
              <Camera size={24} color={colors.primary} />
              <Text style={[styles.pickerLabel, { color: colors.text }]}>
                {t("compliance.upload.camera")}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.pickerButton,
                { backgroundColor: colors.background, borderColor: colors.border },
                pressed && styles.pickerButtonPressed,
              ]}
              onPress={handleGalleryPress}
            >
              <ImageIcon size={24} color={colors.primary} />
              <Text style={[styles.pickerLabel, { color: colors.text }]}>
                {t("compliance.upload.gallery")}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.pickerButton,
                { backgroundColor: colors.background, borderColor: colors.border },
                pressed && styles.pickerButtonPressed,
              ]}
              onPress={handleDocumentPress}
            >
              <FileText size={24} color={colors.primary} />
              <Text style={[styles.pickerLabel, { color: colors.text }]}>
                {t("compliance.upload.file")}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.filePreview, { backgroundColor: colors.background }]}>
            {selectedFile.type.startsWith("image/") ? (
              <Image source={{ uri: selectedFile.uri }} style={styles.previewImage} />
            ) : (
              <View style={[styles.pdfPreview, { backgroundColor: colors.primary + "20" }]}>
                <FileText size={32} color={colors.primary} />
              </View>
            )}
            <View style={styles.fileInfo}>
              <Text style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>
                {selectedFile.name}
              </Text>
              <Text style={[styles.fileType, { color: colors.textSecondary }]}>
                {selectedFile.type}
              </Text>
            </View>
            <Pressable
              style={[styles.removeButton, { backgroundColor: colors.error + "20" }]}
              onPress={handleClearFile}
            >
              <X size={18} color={colors.error} />
            </Pressable>
          </View>
        )}

        {/* Issue Date */}
        <Text style={[styles.sectionLabel, { color: colors.text, marginTop: spacing[4] }]}>
          {t("compliance.upload.issueDate")}
        </Text>
        <Pressable
          style={[styles.dateButton, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => setShowDatePicker(true)}
        >
          <Calendar size={20} color={colors.primary} />
          <Text style={[styles.dateText, { color: colors.text }]}>
            {formatDisplayDate(issueDate)}
          </Text>
        </Pressable>

        {showDatePicker && (
          <DateTimePicker
            value={issueDate}
            mode="date"
            display="default"
            onChange={handleDateChange}
            maximumDate={new Date()}
            locale={locale}
          />
        )}

        {/* Expiry Date (calculated) */}
        {expiryDate && (
          <View style={styles.expiryInfo}>
            <Text style={[styles.expiryLabel, { color: colors.textSecondary }]}>
              {t("compliance.upload.expiryDate")}:
            </Text>
            <Text style={[styles.expiryDate, { color: colors.text }]}>
              {formatDisplayDate(expiryDate)}
            </Text>
          </View>
        )}

        {/* Optional Fields */}
        <Text style={[styles.sectionLabel, { color: colors.text, marginTop: spacing[4] }]}>
          {t("compliance.upload.optionalInfo")}
        </Text>

        <Input
          label={locale === "de" ? "Aussteller" : "Issuer"}
          placeholder={t("compliance.upload.issuerPlaceholder")}
          value={issuerName}
          onChangeText={setIssuerName}
          containerStyle={styles.input}
          inputStyle={{ borderWidth: 1, borderColor: colors.border }}
        />

        <Input
          label={locale === "de" ? "Zertifikatsnummer" : "Certificate Number"}
          placeholder={t("compliance.upload.certificatePlaceholder")}
          value={certificateNumber}
          onChangeText={setCertificateNumber}
          containerStyle={styles.input}
          inputStyle={{ borderWidth: 1, borderColor: colors.border }}
        />

        {/* Error Message */}
        {formError && (
          <View style={[styles.errorContainer, { backgroundColor: colors.error + "15" }]}>
            <AlertCircle size={16} color={colors.error} />
            <Text style={[styles.errorText, { color: colors.error }]}>{formError}</Text>
          </View>
        )}

        {/* Submit Button */}
        <Pressable
          style={({ pressed }) => [
            styles.submitButton,
            { backgroundColor: colors.primary },
            (!selectedFile || isSubmitting) && styles.submitButtonDisabled,
            pressed && !isSubmitting && selectedFile && styles.submitButtonPressed,
          ]}
          onPress={handleSubmit}
          disabled={!selectedFile || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Check size={20} color="#FFFFFF" />
              <Text style={styles.submitButtonText}>
                {isReupload
                  ? t("compliance.upload.reuploadButton")
                  : t("compliance.upload.submitButton")}
              </Text>
            </>
          )}
        </Pressable>
      </BottomSheet>
      <FeedbackModalComponent />
    </>
  );
}

const useSheetStyles = createThemedStyles((_colors) => ({
  typeInfo: {
    padding: spacing[3],
    borderRadius: borderRadius.md,
    marginBottom: spacing[4],
  },
  typeLabel: {
    fontSize: 16,
    fontWeight: "600" as const,
    marginBottom: spacing[1],
  },
  validityInfo: {
    fontSize: 13,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "500" as const,
    marginBottom: spacing[2],
  },
  filePickerRow: {
    flexDirection: "row" as const,
    gap: spacing[2],
  },
  pickerButton: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    padding: spacing[4],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing[2],
  },
  pickerButtonPressed: {
    opacity: 0.8,
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: "500" as const,
  },
  filePreview: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: spacing[3],
    borderRadius: borderRadius.md,
    gap: spacing[3],
  },
  previewImage: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.sm,
  },
  pdfPreview: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.sm,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  fileInfo: {
    flex: 1,
  },
  fileName: {
    fontSize: 14,
    fontWeight: "500" as const,
    marginBottom: 2,
  },
  fileType: {
    fontSize: 12,
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  dateButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing[2],
  },
  dateText: {
    fontSize: 15,
    fontWeight: "500" as const,
  },
  expiryInfo: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    marginTop: spacing[2],
    gap: spacing[2],
  },
  expiryLabel: {
    fontSize: 13,
  },
  expiryDate: {
    fontSize: 13,
    fontWeight: "500" as const,
  },
  input: {
    marginBottom: spacing[2],
  },
  errorContainer: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: spacing[3],
    borderRadius: borderRadius.md,
    gap: spacing[2],
    marginTop: spacing[2],
  },
  errorText: {
    fontSize: 13,
    flex: 1,
  },
  submitButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    padding: spacing[4],
    borderRadius: borderRadius.md,
    marginTop: spacing[4],
    gap: spacing[2],
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonPressed: {
    opacity: 0.9,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
}));

export default ComplianceDocumentUploadSheet;
