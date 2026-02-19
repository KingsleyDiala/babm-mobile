/**
 * Documents Screen
 * Display student documents in two sections:
 * 1. Contracts & Agreements - School-generated documents (sign)
 * 2. Application Documents - Compliance documents (upload)
 */

import { View, Text, Pressable, Animated } from "react-native";
import { useRef, useEffect, useCallback, useState } from "react";
import * as Haptics from "expo-haptics";
import { cacheDirectory, downloadAsync } from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { format, parseISO } from "date-fns";
import { de, enUS } from "date-fns/locale";
import {
  FileText,
  Shield,
  Scale,
  FileSignature,
  ClipboardList,
  Calendar,
  Award,
  Stethoscope,
  Receipt,
  File,
  CheckCircle,
  Clock,
  AlertCircle,
  Eye,
  FileCheck,
  Archive,
  Download,
  Share2,
  ChevronRight,
  PenLine,
} from "lucide-react-native";

import { useTranslation, getCurrentLocale } from "@/i18n";
import { router } from "expo-router";
import {
  BlurredHeaderScreen,
  IconBackground,
  BottomSheet,
  EmptyState,
  PDFViewer,
  SignatureCapture,
} from "@/components/ui";
import {
  ComplianceDocumentCard,
  ComplianceDocumentPlaceholder,
  ComplianceDocumentUploadSheet,
} from "@/components/student";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { useStudentDocuments, useSignDocument, useStudentComplianceDocuments } from "@/hooks";
import { useFeedback } from "@/hooks/useFeedback";
import type { StudentDocument, DocumentType, StudentDocumentStatus } from "@/types/document";
import { documentRequiresAction } from "@/types/document";
import type {
  ComplianceDocument,
  ComplianceDocumentType,
  CreateComplianceDocumentRequest,
} from "@/types/compliance-document";
import { COMPLIANCE_DOCUMENT_TYPES } from "@/types/compliance-document";

/**
 * Document Card Skeleton
 */
function DocumentCardSkeleton() {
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
    <Animated.View style={[styles.documentCard, { opacity: shimmerAnim }]}>
      <View style={styles.skeletonIcon} />
      <View style={styles.documentInfo}>
        <View style={styles.skeletonTitle} />
        <View style={styles.skeletonStatus} />
      </View>
    </Animated.View>
  );
}

export default function DocumentsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  // Feedback hook
  const { showError, showInfo, FeedbackModalComponent } = useFeedback();

  // Ref for showError to use in callbacks without stale closure
  const showErrorRef = useRef(showError);
  showErrorRef.current = showError;

  const [showActionSheet, setShowActionSheet] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<StudentDocument | null>(null);
  const [showPDFViewer, setShowPDFViewer] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);

  // Pending action to execute after BottomSheet Modal is fully dismissed
  const pendingActionRef = useRef<(() => void) | null>(null);

  // Compliance document upload state
  const [showUploadSheet, setShowUploadSheet] = useState(false);
  const [selectedComplianceType, setSelectedComplianceType] =
    useState<ComplianceDocumentType | null>(null);
  const [isReupload, setIsReupload] = useState(false);
  const [selectedComplianceDoc, setSelectedComplianceDoc] = useState<ComplianceDocument | null>(
    null
  );

  // Fetch real documents
  const { documents, documentsRequiringAction, isLoading, isFetching, refetch, getDocumentUrl } =
    useStudentDocuments();

  // Sign document hook
  const {
    sign: signDocumentFn,
    isSigning,
    isMinor,
  } = useSignDocument({
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowSignatureModal(false);
      setSelectedDocument(null);
      // No alert needed - haptic feedback is sufficient
    },
    onError: (error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showErrorRef.current({
        title: t("common.error"),
        message: error.message || t("documents.signingFailed"),
      });
    },
  });

  // Compliance documents hook
  const {
    documents: complianceDocuments,
    documentsByType: complianceByType,
    isLoading: isLoadingCompliance,
    isFetching: isFetchingCompliance,
    refetch: refetchCompliance,
    uploadDocument,
    reuploadDocument,
    isUploading,
  } = useStudentComplianceDocuments();

  // Animation values for staggered entry
  const cardAnimations = useRef<Animated.Value[]>([]).current;

  // Update animations array when documents change
  useEffect(() => {
    const needed = documents.length - cardAnimations.length;
    if (needed > 0) {
      for (let i = 0; i < needed; i++) {
        cardAnimations.push(new Animated.Value(0));
      }
    }
  }, [documents.length, cardAnimations]);

  // Trigger animations when loading completes
  useEffect(() => {
    if (!isLoading && documents.length > 0) {
      const animations = cardAnimations.slice(0, documents.length).map((anim, index) =>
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
  }, [isLoading, documents.length, cardAnimations]);

  // Get icon for each document type
  const getDocumentIcon = useCallback((type: DocumentType, color: string) => {
    const iconSize = 22;
    const iconMap: Record<DocumentType, React.ReactNode> = {
      DATA_PROTECTION: <Shield size={iconSize} color={color} />,
      CONSENT_FORM: <FileCheck size={iconSize} color={color} />,
      TERMS_AND_CONDITIONS: <Scale size={iconSize} color={color} />,
      TRAINING_CONTRACT: <FileSignature size={iconSize} color={color} />,
      PROGRESS_CARD: <ClipboardList size={iconSize} color={color} />,
      ATTENDANCE_RECORD: <Calendar size={iconSize} color={color} />,
      CERTIFICATE: <Award size={iconSize} color={color} />,
      EXAM_REGISTRATION: <FileText size={iconSize} color={color} />,
      MEDICAL_CERTIFICATE: <Stethoscope size={iconSize} color={color} />,
      INVOICE: <Receipt size={iconSize} color={color} />,
      OTHER: <File size={iconSize} color={color} />,
    };
    return iconMap[type] || <FileText size={iconSize} color={color} />;
  }, []);

  // Get icon color based on document type
  const getDocumentIconColor = useCallback(
    (type: DocumentType): string => {
      const colorMap: Record<DocumentType, string> = {
        DATA_PROTECTION: colors.success,
        CONSENT_FORM: colors.primary,
        TERMS_AND_CONDITIONS: colors.warning,
        TRAINING_CONTRACT: colors.info,
        PROGRESS_CARD: "#14B8A6", // teal
        ATTENDANCE_RECORD: colors.info,
        CERTIFICATE: "#F59E0B", // amber
        EXAM_REGISTRATION: colors.primary,
        MEDICAL_CERTIFICATE: colors.error,
        INVOICE: colors.textSecondary,
        OTHER: colors.textSecondary,
      };
      return colorMap[type] || colors.primary;
    },
    [colors]
  );

  // Get status badge config
  const getStatusConfig = useCallback(
    (status: StudentDocumentStatus) => {
      const statusConfigs: Record<
        StudentDocumentStatus,
        { label: string; color: string; icon: typeof CheckCircle }
      > = {
        DRAFT: {
          label: t("documents.status.draft"),
          color: colors.textSecondary,
          icon: Clock,
        },
        GENERATED: {
          label: t("documents.status.generated"),
          color: colors.info,
          icon: FileText,
        },
        SIGNED: {
          label: t("documents.status.signed"),
          color: colors.success,
          icon: CheckCircle,
        },
        COMPLETED: {
          label: t("documents.status.completed"),
          color: colors.success,
          icon: CheckCircle,
        },
        ARCHIVED: {
          label: t("documents.status.archived"),
          color: colors.textSecondary,
          icon: Archive,
        },
        EXPIRED: {
          label: t("documents.status.expired"),
          color: colors.error,
          icon: AlertCircle,
        },
      };
      return statusConfigs[status] || statusConfigs.DRAFT;
    },
    [t, colors]
  );

  // Format document date
  const formatDocumentDate = useCallback(
    (dateStr: string) => {
      try {
        return format(parseISO(dateStr), "dd. MMM yyyy", { locale: dateLocale });
      } catch {
        return "";
      }
    },
    [dateLocale]
  );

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

  // Document card press handler
  const handleDocumentPress = useCallback((doc: StudentDocument) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDocument(doc);
    setShowActionSheet(true);
  }, []);

  // Close action sheet
  const handleCloseSheet = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowActionSheet(false);
  }, []);

  // Called when BottomSheet Modal is fully dismissed (animation done + Modal unmounted)
  const handleSheetDismissed = useCallback(() => {
    // Execute any pending action (e.g., open PDF viewer or signature modal)
    if (pendingActionRef.current) {
      const action = pendingActionRef.current;
      pendingActionRef.current = null;
      action();
    } else {
      // No pending action, clear selected document
      setSelectedDocument(null);
    }
  }, []);

  // View document (opens PDF viewer)
  const handleViewDocument = useCallback(() => {
    if (!selectedDocument) {
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Store the document ID before closing the sheet (closure safety)
    const docId = selectedDocument.id;

    // Schedule PDF viewer to open AFTER BottomSheet Modal is fully dismissed
    pendingActionRef.current = async () => {
      setLoadingPdf(true);
      setPdfError(null);
      setShowPDFViewer(true);

      try {
        const url = await getDocumentUrl(docId);
        setPdfUrl(url);
      } catch (error) {
        setPdfError(error instanceof Error ? error.message : t("documents.downloadFailed"));
      } finally {
        setLoadingPdf(false);
      }
    };

    setShowActionSheet(false);
  }, [selectedDocument, getDocumentUrl, t]);

  // Download document handler - downloads and opens share sheet to save
  const handleDownloadDocument = useCallback(async () => {
    if (!selectedDocument) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsDownloading(true);

    try {
      // Get signed URL
      const url = await getDocumentUrl(selectedDocument.id);

      // Generate filename
      const docName = selectedDocument.document_type_translated || selectedDocument.document_name;
      const sanitizedName = docName.replace(/[^a-zA-Z0-9äöüÄÖÜß\s-]/g, "").replace(/\s+/g, "_");
      const filename = `${sanitizedName}.pdf`;
      const fileUri = `${cacheDirectory}${filename}`;

      // Download file
      const downloadResult = await downloadAsync(url, fileUri);

      if (downloadResult.status !== 200) {
        throw new Error(t("documents.downloadFailed"));
      }

      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        // Open share sheet so user can save to Files or share
        await Sharing.shareAsync(fileUri, {
          mimeType: "application/pdf",
          dialogTitle: locale === "de" ? "Dokument speichern" : "Save Document",
          UTI: "com.adobe.pdf",
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        showInfo({
          title: t("documents.sharingNotAvailable"),
          message: t("documents.sharingNotAvailableMessage"),
        });
      }

      setShowActionSheet(false);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("common.error"),
        message: error instanceof Error ? error.message : t("documents.downloadFailed"),
      });
    } finally {
      setIsDownloading(false);
    }
  }, [selectedDocument, getDocumentUrl, t, showInfo, showError, locale]);

  // Share document handler
  const handleShareDocument = useCallback(async () => {
    if (!selectedDocument) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsSharing(true);

    try {
      // Get signed URL
      const url = await getDocumentUrl(selectedDocument.id);

      // Generate filename
      const docName = selectedDocument.document_type_translated || selectedDocument.document_name;
      const sanitizedName = docName.replace(/[^a-zA-Z0-9äöüÄÖÜß\s-]/g, "").replace(/\s+/g, "_");
      const filename = `${sanitizedName}.pdf`;
      const fileUri = `${cacheDirectory}${filename}`;

      // Download file to temp
      const downloadResult = await downloadAsync(url, fileUri);

      if (downloadResult.status !== 200) {
        throw new Error(t("documents.downloadFailed"));
      }

      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: "application/pdf",
          dialogTitle: locale === "de" ? "Dokument teilen" : "Share Document",
          UTI: "com.adobe.pdf",
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        showInfo({
          title: t("documents.sharingNotAvailable"),
          message: t("documents.sharingNotAvailableMessage"),
        });
      }

      setShowActionSheet(false);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("common.error"),
        message: error instanceof Error ? error.message : t("documents.downloadFailed"),
      });
    } finally {
      setIsSharing(false);
    }
  }, [selectedDocument, getDocumentUrl, t, showInfo, showError, locale]);

  // Close PDF viewer
  const handleClosePDFViewer = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowPDFViewer(false);
    setPdfUrl(null);
    setPdfError(null);
  }, []);

  // Retry loading PDF
  const handleRetryPdf = useCallback(async () => {
    if (!selectedDocument) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLoadingPdf(true);
    setPdfError(null);

    try {
      const url = await getDocumentUrl(selectedDocument.id);
      setPdfUrl(url);
    } catch (error) {
      setPdfError(error instanceof Error ? error.message : t("documents.downloadFailed"));
    } finally {
      setLoadingPdf(false);
    }
  }, [selectedDocument, getDocumentUrl, t]);

  // Open signature modal
  const handleSignDocument = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Schedule signature modal to open AFTER BottomSheet Modal is fully dismissed
    pendingActionRef.current = () => {
      setShowSignatureModal(true);
    };
    setShowActionSheet(false);
  }, []);

  // Close signature modal
  const handleCloseSignature = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowSignatureModal(false);
  }, []);

  // Handle signature confirmed
  const handleSignatureConfirm = useCallback(
    async (signatureBase64: string) => {
      if (!selectedDocument) return;
      await signDocumentFn(selectedDocument.id, signatureBase64, "student");
    },
    [selectedDocument, signDocumentFn]
  );

  // Get document title for display
  const getDocumentTitle = useCallback((doc: StudentDocument | null) => {
    if (!doc) return "";
    return doc.document_type_translated || doc.document_name;
  }, []);

  // Handle opening upload sheet for new document
  const handleOpenUploadSheet = useCallback((type: ComplianceDocumentType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedComplianceType(type);
    setIsReupload(false);
    setSelectedComplianceDoc(null);
    setShowUploadSheet(true);
  }, []);

  // Handle opening upload sheet for reupload
  const handleOpenReuploadSheet = useCallback((doc: ComplianceDocument) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedComplianceType(doc.document_type);
    setIsReupload(true);
    setSelectedComplianceDoc(doc);
    setShowUploadSheet(true);
  }, []);

  // Handle closing upload sheet
  const handleCloseUploadSheet = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowUploadSheet(false);
    setTimeout(() => {
      setSelectedComplianceType(null);
      setSelectedComplianceDoc(null);
      setIsReupload(false);
    }, 300);
  }, []);

  // Handle upload submission
  const handleUploadSubmit = useCallback(
    async (
      file: { uri: string; name: string; type: string },
      data: Omit<CreateComplianceDocumentRequest, "file_id">
    ) => {
      if (isReupload && selectedComplianceDoc) {
        await reuploadDocument(selectedComplianceDoc.id, file, data);
      } else {
        await uploadDocument(file, data);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowUploadSheet(false);
      setSelectedComplianceType(null);
      setSelectedComplianceDoc(null);
      setIsReupload(false);
    },
    [isReupload, selectedComplianceDoc, uploadDocument, reuploadDocument]
  );

  // Combined refresh handler
  const handleRefresh = useCallback(() => {
    refetch();
    refetchCompliance();
  }, [refetch, refetchCompliance]);

  // Show empty state only if both document lists are empty
  const hasNoDocuments =
    !isLoading &&
    !isLoadingCompliance &&
    documents.length === 0 &&
    complianceDocuments.length === 0;

  // Combined loading/fetching state
  const isRefreshing = (isFetching && !isLoading) || (isFetchingCompliance && !isLoadingCompliance);

  return (
    <BlurredHeaderScreen
      title={t("documents.title")}
      onBack={() => router.back()}
      refreshing={isRefreshing}
      onRefresh={handleRefresh}
    >
      {/* Empty State - when both document types are empty */}
      {hasNoDocuments && (
        <View style={styles.emptyContainer}>
          <EmptyState
            icon={<FileText size={48} color={colors.textSecondary} />}
            title={t("documents.noDocuments")}
            description={t("documents.noDocumentsDescription")}
          />
        </View>
      )}

      {/* Contracts & Agreements Section */}
      {(documents.length > 0 || isLoading) && (
        <View style={[styles.section, styles.firstSection]}>
          <Text style={styles.sectionTitle}>{t("documents.sections.contracts")}</Text>
          <Text style={styles.sectionSubtitle}>{t("documents.sections.contractsDescription")}</Text>

          {/* Pending Signature Section */}
          {documentsRequiringAction.length > 0 && !isLoading && (
            <View style={styles.pendingSection}>
              <View style={styles.pendingHeader}>
                <AlertCircle size={18} color={colors.warning} />
                <Text style={styles.pendingTitle}>{t("documents.pendingSignature")}</Text>
              </View>
              <Text style={styles.pendingSubtitle}>
                {t("documents.pendingSignatureDescription")}
              </Text>
            </View>
          )}

          <View style={styles.documentList}>
            {isLoading
              ? Array.from({ length: 4 }).map((_, index) => <DocumentCardSkeleton key={index} />)
              : documents.map((doc, index) => {
                  const statusConfig = getStatusConfig(doc.status);
                  const StatusIcon = statusConfig.icon;
                  const iconColor = getDocumentIconColor(doc.document_type);
                  const needsSignature = documentRequiresAction(doc);

                  return (
                    <Animated.View key={doc.id} style={getAnimStyle(index)}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.documentCard,
                          needsSignature && styles.documentCardPending,
                          pressed && styles.documentCardPressed,
                        ]}
                        onPress={() => handleDocumentPress(doc)}
                      >
                        <IconBackground size="medium" color={iconColor} opacity={15}>
                          {getDocumentIcon(doc.document_type, iconColor)}
                        </IconBackground>

                        <View style={styles.documentInfo}>
                          <Text style={styles.documentTitle} numberOfLines={2}>
                            {doc.document_type_translated || doc.document_name}
                          </Text>
                          <View style={styles.statusRow}>
                            <View
                              style={[
                                styles.statusBadge,
                                { backgroundColor: statusConfig.color + "15" },
                              ]}
                            >
                              <StatusIcon size={12} color={statusConfig.color} />
                              <Text style={[styles.statusText, { color: statusConfig.color }]}>
                                {statusConfig.label}
                              </Text>
                            </View>
                            {doc.created_at && (
                              <Text style={styles.uploadDate}>
                                {formatDocumentDate(doc.created_at)}
                              </Text>
                            )}
                          </View>
                          {needsSignature && (
                            <View style={styles.signatureWarning}>
                              <AlertCircle size={12} color={colors.warning} />
                              <Text style={styles.signatureWarningText}>
                                {t("documents.signatureRequired")}
                              </Text>
                            </View>
                          )}
                        </View>

                        <ChevronRight size={20} color={colors.textSecondary} />
                      </Pressable>
                    </Animated.View>
                  );
                })}
          </View>
        </View>
      )}

      {/* Application Documents Section */}
      <View style={[styles.section, documents.length === 0 && !isLoading && styles.firstSection]}>
        <Text style={styles.sectionTitle}>{t("compliance.sectionTitle")}</Text>
        <Text style={styles.sectionSubtitle}>{t("compliance.sectionSubtitle")}</Text>

        <View style={styles.complianceGrid}>
          {isLoadingCompliance
            ? // Skeleton placeholders while loading
              Array.from({ length: 4 }).map((_, index) => (
                <DocumentCardSkeleton key={`skeleton-${index}`} />
              ))
            : // Render document types with uploaded docs or placeholders
              COMPLIANCE_DOCUMENT_TYPES.map((typeInfo, index) => {
                const doc = complianceByType[typeInfo.type];

                if (doc) {
                  return (
                    <ComplianceDocumentCard
                      key={typeInfo.type}
                      document={doc}
                      onUpload={() => handleOpenReuploadSheet(doc)}
                      animationDelay={index * STAGGER_DELAY}
                    />
                  );
                }

                return (
                  <ComplianceDocumentPlaceholder
                    key={typeInfo.type}
                    documentType={typeInfo.type}
                    onUpload={() => handleOpenUploadSheet(typeInfo.type)}
                    animationDelay={index * STAGGER_DELAY}
                  />
                );
              })}
        </View>
      </View>

      {/* Document Action Sheet */}
      <BottomSheet
        visible={showActionSheet}
        onClose={handleCloseSheet}
        onDismissed={handleSheetDismissed}
        title={getDocumentTitle(selectedDocument)}
        showHandle
      >
        <View style={styles.sheetContent}>
          {/* Document Info */}
          {selectedDocument?.created_at && (
            <Text style={styles.sheetSubtitle}>
              {t("documents.createdOn", {
                date: formatDocumentDate(selectedDocument.created_at),
              })}
            </Text>
          )}

          {/* View Document Option */}
          <Pressable
            style={({ pressed }) => [styles.sheetOption, pressed && styles.sheetOptionPressed]}
            onPress={handleViewDocument}
          >
            <IconBackground size="medium" color={colors.primary} opacity={15}>
              <Eye size={22} color={colors.primary} />
            </IconBackground>
            <View style={styles.sheetOptionContent}>
              <Text style={styles.sheetOptionTitle}>{t("documents.viewDocument")}</Text>
              <Text style={styles.sheetOptionSubtitle}>
                {locale === "de" ? "Dokument in der App öffnen" : "Open document in app"}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>

          {/* Download Document Option */}
          <Pressable
            style={({ pressed }) => [
              styles.sheetOption,
              (pressed || isDownloading) && styles.sheetOptionPressed,
            ]}
            onPress={handleDownloadDocument}
            disabled={isDownloading || isSharing}
          >
            <IconBackground size="medium" color={colors.success} opacity={15}>
              <Download size={22} color={colors.success} />
            </IconBackground>
            <View style={styles.sheetOptionContent}>
              <Text style={styles.sheetOptionTitle}>
                {isDownloading
                  ? locale === "de"
                    ? "Wird heruntergeladen..."
                    : "Downloading..."
                  : t("documents.downloadDocument")}
              </Text>
              <Text style={styles.sheetOptionSubtitle}>
                {locale === "de" ? "PDF in Dateien speichern" : "Save PDF to Files"}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>

          {/* Share Document Option */}
          <Pressable
            style={({ pressed }) => [
              styles.sheetOption,
              (pressed || isSharing) && styles.sheetOptionPressed,
            ]}
            onPress={handleShareDocument}
            disabled={isDownloading || isSharing}
          >
            <IconBackground size="medium" color={colors.info} opacity={15}>
              <Share2 size={22} color={colors.info} />
            </IconBackground>
            <View style={styles.sheetOptionContent}>
              <Text style={styles.sheetOptionTitle}>
                {isSharing
                  ? locale === "de"
                    ? "Wird vorbereitet..."
                    : "Preparing..."
                  : locale === "de"
                    ? "Teilen"
                    : "Share"}
              </Text>
              <Text style={styles.sheetOptionSubtitle}>
                {locale === "de" ? "Dokument mit anderen teilen" : "Share document with others"}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>

          {/* Sign Document Option - only show for unsigned documents that require signature */}
          {selectedDocument && documentRequiresAction(selectedDocument) && (
            <Pressable
              style={({ pressed }) => [
                styles.sheetOption,
                styles.signOption,
                pressed && styles.sheetOptionPressed,
              ]}
              onPress={handleSignDocument}
            >
              <IconBackground size="medium" color={colors.warning} opacity={15}>
                <PenLine size={22} color={colors.warning} />
              </IconBackground>
              <View style={styles.sheetOptionContent}>
                <Text style={styles.sheetOptionTitle}>
                  {locale === "de" ? "Dokument unterschreiben" : "Sign Document"}
                </Text>
                <Text style={styles.sheetOptionSubtitle}>
                  {locale === "de" ? "Digital unterschreiben" : "Sign digitally"}
                </Text>
              </View>
              <ChevronRight size={20} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </BottomSheet>

      {/* PDF Viewer Modal */}
      <PDFViewer
        visible={showPDFViewer}
        onClose={handleClosePDFViewer}
        title={getDocumentTitle(selectedDocument)}
        url={pdfUrl}
        isLoading={loadingPdf}
        error={pdfError}
        onRetry={handleRetryPdf}
      />

      {/* Signature Capture Modal */}
      <SignatureCapture
        visible={showSignatureModal}
        onClose={handleCloseSignature}
        onConfirm={handleSignatureConfirm}
        isSubmitting={isSigning}
        title={t("documents.signing.signatureTitle")}
        subtitle={t("documents.signing.signatureSubtitle")}
        isMinor={isMinor}
        minorMessage={t("documents.signing.minorTitle")}
        minorDescription={t("documents.signing.minorMessage")}
        understoodButtonText={t("documents.signing.understood")}
        signHereText={t("documents.signing.signHere")}
        confirmButtonText={t("documents.signing.confirmSignature")}
      />

      {/* Compliance Document Upload Sheet */}
      {selectedComplianceType && (
        <ComplianceDocumentUploadSheet
          visible={showUploadSheet}
          onClose={handleCloseUploadSheet}
          documentType={selectedComplianceType}
          isReupload={isReupload}
          onSubmit={handleUploadSubmit}
          isSubmitting={isUploading}
        />
      )}

      <FeedbackModalComponent />
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  section: {
    marginBottom: 24,
  },
  firstSection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    paddingTop: 100,
  },
  pendingSection: {
    backgroundColor: colors.warning + "10",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  pendingHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    marginBottom: 4,
  },
  pendingTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.warning,
  },
  pendingSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginLeft: 26,
  },
  documentList: {
    gap: 12,
  },
  complianceGrid: {
    gap: 12,
  },
  documentCard: {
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
  documentCardPending: {
    borderWidth: 1,
    borderColor: colors.warning + "40",
  },
  documentCardPressed: {
    opacity: 0.7,
  },
  documentInfo: {
    flex: 1,
    marginLeft: 16,
  },
  documentTitle: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 6,
  },
  statusRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },
  statusBadge: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "500" as const,
  },
  uploadDate: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  signatureWarning: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    marginTop: 6,
  },
  signatureWarningText: {
    fontSize: 12,
    color: colors.warning,
    fontWeight: "500" as const,
  },
  // Bottom Sheet Styles
  sheetContent: {
    gap: 12,
  },
  sheetSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  sheetOption: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
  },
  sheetOptionPressed: {
    opacity: 0.7,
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
  signOption: {
    borderWidth: 1,
    borderColor: colors.warning + "40",
    backgroundColor: colors.warning + "08",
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
  skeletonStatus: {
    width: 80,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.border,
  },
}));
