/**
 * Documents Screen
 * Display and manage student documents with status and actions
 */

import { View, ScrollView, Animated, Alert } from "react-native";
import { useRef, useEffect } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { CreditCard, FileText, Home, Heart, Plus } from "lucide-react-native";

import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { DocumentCard, Button } from "@/components/ui";
import { iconSizes } from "@/theme";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";

export default function DocumentsScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Animation values for 4 document cards
  const cardAnimations = useRef(
    Array.from({ length: 4 }, () => ({
      opacity: new Animated.Value(0),
      translateY: new Animated.Value(20),
    }))
  ).current;

  // Animation values for footer button
  const footerOpacity = useRef(new Animated.Value(0)).current;
  const footerTranslateY = useRef(new Animated.Value(20)).current;

  // Trigger animations on mount
  useEffect(() => {
    // Staggered card animations
    const cardAnimationSequence = cardAnimations.map((anim, index) => {
      return Animated.parallel([
        Animated.timing(anim.opacity, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          delay: STAGGER_DELAY * index,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
        Animated.timing(anim.translateY, {
          toValue: 0,
          duration: ANIMATION_DURATION.entrance,
          delay: STAGGER_DELAY * index,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
      ]);
    });

    // Footer button animation (after all cards)
    const footerDelay = STAGGER_DELAY * cardAnimations.length;
    const footerAnimation = Animated.parallel([
      Animated.timing(footerOpacity, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        delay: footerDelay,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(footerTranslateY, {
        toValue: 0,
        duration: ANIMATION_DURATION.entrance,
        delay: footerDelay,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
    ]);

    // Start all animations
    Animated.parallel([...cardAnimationSequence, footerAnimation]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mock data for documents
  // Icon colors per mockup: teal (learnerPermit), orange (idPassport), blue (proofOfAddress), red (medicalCertificate)
  const mockDocuments = [
    {
      id: "1",
      type: "learnerPermit",
      title: t("student.profile.learnerPermit"),
      status: "verified" as const,
      uploadDate: "15. Okt. 2023",
      iconColor: "#14B8A6", // Teal
    },
    {
      id: "2",
      type: "idPassport",
      title: t("student.profile.idPassport"),
      status: "pending" as const,
      uploadDate: "3. Nov. 2023",
      iconColor: colors.warning, // Orange (FF9500)
    },
    {
      id: "3",
      type: "proofOfAddress",
      title: t("student.profile.proofOfAddress"),
      status: "verified" as const,
      uploadDate: "20. Okt. 2023",
      iconColor: colors.info, // Blue (3498DB)
    },
    {
      id: "4",
      type: "medicalCertificate",
      title: t("student.profile.medicalCertificate"),
      status: "not_uploaded" as const,
      uploadDate: undefined,
      iconColor: colors.error, // Red (E74C3C)
    },
  ];

  // Action handlers (mock for now)
  const handleView = (id: string) => {
    Alert.alert(t("student.profile.view"), `Viewing document ${id}`, [{ text: "OK" }]);
  };

  const handleReplace = (id: string) => {
    Alert.alert(t("student.profile.replace"), `Replacing document ${id}`, [{ text: "OK" }]);
  };

  const handleUpload = (id: string) => {
    Alert.alert(t("student.profile.upload"), `Uploading document ${id}`, [{ text: "OK" }]);
  };

  const handleAddNew = () => {
    Alert.alert(t("student.profile.addNewDocument"), "Add new document functionality", [
      { text: "OK" },
    ]);
  };

  // Get icon for each document type
  const getDocumentIcon = (type: string, color: string) => {
    switch (type) {
      case "learnerPermit":
        return <CreditCard size={iconSizes.lg} color={color} />;
      case "idPassport":
        return <FileText size={iconSizes.lg} color={color} />;
      case "proofOfAddress":
        return <Home size={iconSizes.lg} color={color} />;
      case "medicalCertificate":
        return <Heart size={iconSizes.lg} color={color} />;
      default:
        return <FileText size={iconSizes.lg} color={color} />;
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Document Cards */}
        <View style={{ gap: 16, marginBottom: 24 }}>
          {mockDocuments.map((doc, index) => {
            const animation = cardAnimations[index];
            if (!animation) return null;

            return (
              <Animated.View
                key={doc.id}
                style={{
                  opacity: animation.opacity,
                  transform: [{ translateY: animation.translateY }],
                }}
              >
                <DocumentCard
                  title={doc.title}
                  icon={getDocumentIcon(doc.type, doc.iconColor)}
                  iconBackgroundColor={doc.iconColor + "20"}
                  status={doc.status}
                  uploadDate={doc.uploadDate}
                  onView={() => handleView(doc.id)}
                  onReplace={() => handleReplace(doc.id)}
                  onUpload={() => handleUpload(doc.id)}
                />
              </Animated.View>
            );
          })}
        </View>

        {/* Add New Document Button */}
        <Animated.View
          style={{
            marginTop: 12,
            opacity: footerOpacity,
            transform: [{ translateY: footerTranslateY }],
          }}
        >
          <Button
            title={t("student.profile.addNewDocument")}
            onPress={handleAddNew}
            variant="outline"
            size="md"
            fullWidth
            leftIcon={<Plus size={iconSizes.md} color={colors.primary} />}
          />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
