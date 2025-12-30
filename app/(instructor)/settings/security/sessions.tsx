/**
 * Active Sessions Screen (Instructor)
 * View and manage active login sessions across devices
 */

import { useCallback, useRef, useEffect } from "react";
import { View, Text, ScrollView, RefreshControl, Alert, Animated } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { AlertTriangle } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { ScreenHeader } from "@/components/ui";
import { SessionCard, SessionCardSkeletonList } from "@/components/shared";
import { useActiveSessions } from "@/hooks";
import { createThemedStyles, useStyles } from "@/styles";
import { getErrorMessage } from "@/api";

export default function SessionsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const {
    currentSession,
    otherSessions,
    isLoading,
    isFetching,
    error,
    refetch,
    revoke,
    isRevoking,
    revokingSessionId,
  } = useActiveSessions();

  // Entrance animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleRefresh = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refetch();
  }, [refetch]);

  const handleRevokeSession = useCallback(
    (sessionId: string) => {
      Alert.alert(t("security.sessions.revokeTitle"), t("security.sessions.revokeMessage"), [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("security.sessions.revoke"),
          style: "destructive",
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            try {
              await revoke(sessionId);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (err) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert(
                t("common.error"),
                getErrorMessage(err) || t("security.sessions.revokeError")
              );
            }
          },
        },
      ]);
    },
    [t, revoke]
  );

  // Loading state
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScreenHeader title={t("security.sessions.title")} includeSafeArea={false} />
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("security.sessions.currentSession")}</Text>
            <SessionCardSkeletonList count={1} />
          </View>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("security.sessions.otherDevices")}</Text>
            <SessionCardSkeletonList count={2} />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Error state
  if (error) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScreenHeader title={t("security.sessions.title")} includeSafeArea={false} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{getErrorMessage(error)}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader title={t("security.sessions.title")} includeSafeArea={false} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          {/* Current Session */}
          {currentSession && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t("security.sessions.currentSession")}</Text>
              <SessionCard session={currentSession} />
            </View>
          )}

          {/* Other Devices */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {t("security.sessions.otherDevices")}
              {otherSessions.length > 0 && ` (${otherSessions.length})`}
            </Text>

            {otherSessions.length > 0 ? (
              otherSessions.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  onRevoke={() => handleRevokeSession(session.id)}
                  isRevoking={isRevoking && revokingSessionId === session.id}
                />
              ))
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>{t("security.sessions.noOtherSessions")}</Text>
                <Text style={styles.emptySubtitle}>
                  {t("security.sessions.noOtherSessionsDesc")}
                </Text>
              </View>
            )}
          </View>

          {/* Security Tip */}
          <View style={styles.tipCard}>
            <View style={styles.tipHeader}>
              <AlertTriangle size={18} color={colors.warning} />
              <Text style={styles.tipTitle}>{t("security.sessions.suspiciousTip")}</Text>
            </View>
            <Text style={styles.tipText}>{t("security.sessions.suspiciousTipDesc")}</Text>
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textSecondary,
    marginBottom: 12,
    marginLeft: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  emptyState: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  errorText: {
    fontSize: 14,
    color: colors.error,
    textAlign: "center",
  },
  tipCard: {
    backgroundColor: `${colors.warning}10`,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: `${colors.warning}30`,
  },
  tipHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.warning,
    marginLeft: 8,
  },
  tipText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
}));
