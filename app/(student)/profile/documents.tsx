/**
 * Documents Screen
 * Display and manage student documents with status and actions
 */

import { View, Text, Pressable, Animated, Alert } from "react-native";
import { useRef, useEffect, useCallback, useState } from "react";
import * as Haptics from "expo-haptics";
import {
  CreditCard,
  FileText,
  Home,
  Heart,
  Plus,
  Eye,
  Upload,
  RefreshCw,
  CheckCircle,
  Clock,
  AlertCircle,
  ChevronRight,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { ScreenContainer, ScreenHeader, IconBackground, BottomSheet } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";

type DocumentStatus = "verified" | "pending" | "not_uploaded" | "rejected";

interface Document {
  id: string;
  type: string;
  title: string;
  status: DocumentStatus;
  uploadDate?: string;
  iconColor: string;
}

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

  const [isLoading, setIsLoading] = useState(true);
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);

  // Animation values for staggered entry
  const cardAnimations = useRef<Animated.Value[]>(
    Array.from({ length: 5 }, () => new Animated.Value(0))
  ).current;

  // Simulate loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  // Trigger animations when loading completes
  useEffect(() => {
    if (!isLoading) {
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
  }, [isLoading, cardAnimations]);

  // Mock data for documents
  const mockDocuments: Document[] = [
    {
      id: "1",
      type: "learnerPermit",
      title: t("student.profile.learnerPermit"),
      status: "verified",
      uploadDate: "15. Okt. 2023",
      iconColor: "#14B8A6", // Teal
    },
    {
      id: "2",
      type: "idPassport",
      title: t("student.profile.idPassport"),
      status: "pending",
      uploadDate: "3. Nov. 2023",
      iconColor: colors.warning,
    },
    {
      id: "3",
      type: "proofOfAddress",
      title: t("student.profile.proofOfAddress"),
      status: "verified",
      uploadDate: "20. Okt. 2023",
      iconColor: colors.info,
    },
    {
      id: "4",
      type: "medicalCertificate",
      title: t("student.profile.medicalCertificate"),
      status: "not_uploaded",
      uploadDate: undefined,
      iconColor: colors.error,
    },
  ];

  // Get icon for each document type
  const getDocumentIcon = (type: string, color: string) => {
    const iconSize = 22;
    switch (type) {
      case "learnerPermit":
        return <CreditCard size={iconSize} color={color} />;
      case "idPassport":
        return <FileText size={iconSize} color={color} />;
      case "proofOfAddress":
        return <Home size={iconSize} color={color} />;
      case "medicalCertificate":
        return <Heart size={iconSize} color={color} />;
      default:
        return <FileText size={iconSize} color={color} />;
    }
  };

  // Get status badge config
  const getStatusConfig = (status: DocumentStatus) => {
    switch (status) {
      case "verified":
        return {
          label: t("student.profile.verified"),
          color: colors.success,
          icon: CheckCircle,
        };
      case "pending":
        return {
          label: t("student.profile.pending"),
          color: colors.warning,
          icon: Clock,
        };
      case "not_uploaded":
        return {
          label: t("student.profile.notUploaded"),
          color: colors.error,
          icon: AlertCircle,
        };
      case "rejected":
        return {
          label: "Abgelehnt",
          color: colors.error,
          icon: AlertCircle,
        };
      default:
        return {
          label: "-",
          color: colors.textSecondary,
          icon: AlertCircle,
        };
    }
  };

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

  const handleDocumentPress = useCallback((doc: Document) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDocument(doc);
    setShowActionSheet(true);
  }, []);

  const handleView = useCallback(() => {
    if (selectedDocument) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Alert.alert(t("student.profile.view"), `Dokument: ${selectedDocument.title}`);
      setShowActionSheet(false);
    }
  }, [selectedDocument, t]);

  const handleUpload = useCallback(() => {
    if (selectedDocument) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Alert.alert(t("student.profile.upload"), "Dokument hochladen Funktion");
      setShowActionSheet(false);
    }
  }, [selectedDocument, t]);

  const handleReplace = useCallback(() => {
    if (selectedDocument) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Alert.alert(t("student.profile.replace"), "Dokument ersetzen Funktion");
      setShowActionSheet(false);
    }
  }, [selectedDocument, t]);

  const handleAddNew = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(t("student.profile.addNewDocument"), "Neues Dokument hinzufügen");
  }, [t]);

  return (
    <ScreenContainer scrollable edges={[]}>
      <ScreenHeader title={t("student.profile.documents")} />

      {/* Documents List */}
      <View style={[styles.section, styles.firstSection]}>
        <Text style={styles.sectionTitle}>Ihre Dokumente</Text>
        <Text style={styles.sectionSubtitle}>
          Laden Sie die erforderlichen Dokumente für Ihren Führerscheinantrag hoch
        </Text>

        <View style={styles.documentList}>
          {isLoading
            ? Array.from({ length: 4 }).map((_, index) => <DocumentCardSkeleton key={index} />)
            : mockDocuments.map((doc, index) => {
                const statusConfig = getStatusConfig(doc.status);
                const StatusIcon = statusConfig.icon;

                return (
                  <Animated.View key={doc.id} style={getAnimStyle(index)}>
                    <Pressable style={styles.documentCard} onPress={() => handleDocumentPress(doc)}>
                      <IconBackground size="medium" color={doc.iconColor} opacity={15}>
                        {getDocumentIcon(doc.type, doc.iconColor)}
                      </IconBackground>

                      <View style={styles.documentInfo}>
                        <Text style={styles.documentTitle}>{doc.title}</Text>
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
                          {doc.uploadDate && (
                            <Text style={styles.uploadDate}>{doc.uploadDate}</Text>
                          )}
                        </View>
                      </View>

                      <ChevronRight size={20} color={colors.textSecondary} />
                    </Pressable>
                  </Animated.View>
                );
              })}
        </View>
      </View>

      {/* Add New Document Button */}
      {!isLoading && (
        <Animated.View style={getAnimStyle(4)}>
          <Pressable style={styles.addButton} onPress={handleAddNew}>
            <IconBackground size="medium" color={colors.primary} opacity={15}>
              <Plus size={22} color={colors.primary} />
            </IconBackground>
            <View style={styles.addButtonContent}>
              <Text style={styles.addButtonTitle}>{t("student.profile.addNewDocument")}</Text>
              <Text style={styles.addButtonSubtitle}>Weiteres Dokument hochladen</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        </Animated.View>
      )}

      {/* Document Action Sheet */}
      <BottomSheet
        visible={showActionSheet}
        onClose={() => {
          setShowActionSheet(false);
          setSelectedDocument(null);
        }}
        showHandle
      >
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>{selectedDocument?.title}</Text>
          <Text style={styles.sheetSubtitle}>Aktionen für dieses Dokument</Text>

          {selectedDocument?.status !== "not_uploaded" && (
            <Pressable style={styles.sheetOption} onPress={handleView}>
              <IconBackground size="medium" color={colors.primary} opacity={15}>
                <Eye size={22} color={colors.primary} />
              </IconBackground>
              <View style={styles.sheetOptionContent}>
                <Text style={styles.sheetOptionTitle}>Anzeigen</Text>
                <Text style={styles.sheetOptionSubtitle}>Dokument in Vollansicht öffnen</Text>
              </View>
            </Pressable>
          )}

          {selectedDocument?.status === "not_uploaded" && (
            <Pressable style={styles.sheetOption} onPress={handleUpload}>
              <IconBackground size="medium" color={colors.success} opacity={15}>
                <Upload size={22} color={colors.success} />
              </IconBackground>
              <View style={styles.sheetOptionContent}>
                <Text style={styles.sheetOptionTitle}>Hochladen</Text>
                <Text style={styles.sheetOptionSubtitle}>Dokument von Ihrem Gerät hochladen</Text>
              </View>
            </Pressable>
          )}

          {selectedDocument?.status !== "not_uploaded" && (
            <Pressable style={styles.sheetOption} onPress={handleReplace}>
              <IconBackground size="medium" color={colors.warning} opacity={15}>
                <RefreshCw size={22} color={colors.warning} />
              </IconBackground>
              <View style={styles.sheetOptionContent}>
                <Text style={styles.sheetOptionTitle}>Ersetzen</Text>
                <Text style={styles.sheetOptionSubtitle}>Durch ein neues Dokument ersetzen</Text>
              </View>
            </Pressable>
          )}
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
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 20,
  },
  documentList: {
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
  skeletonStatus: {
    width: 80,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.border,
  },
}));
