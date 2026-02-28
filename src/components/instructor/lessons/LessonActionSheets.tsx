/**
 * Lesson Action Sheets
 * Bottom sheets for lesson actions: More Options, Cancel, No-Show, Reschedule
 */

import { View, Text, Pressable, ScrollView } from "react-native";
import { useState, useMemo, useCallback } from "react";
import * as Haptics from "expo-haptics";
import {
  CalendarClock,
  XCircle,
  MessageCircle,
  AlertTriangle,
  ChevronRight,
  Calendar,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { BottomSheet, SwipeToAction } from "@/components/ui";
import { useStyles } from "@/styles";
import { useScreenStyles } from "./styles";
import { TIME_SLOTS } from "./constants";

// ─── More Options Sheet ────────────────────────────────────────────────────

interface MoreOptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  onReschedule: () => void;
  onCancel: () => void;
  onContact: () => void;
  onNoShow: () => void;
  lessonStatus: string;
  isFuture: boolean;
}

export function MoreOptionsSheet({
  visible,
  onClose,
  onReschedule,
  onCancel,
  onContact,
  onNoShow,
  lessonStatus,
  isFuture,
}: MoreOptionsSheetProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Build options based on lesson status
  const options = useMemo(() => {
    const result: Array<{
      icon: typeof CalendarClock;
      label: string;
      description: string;
      onPress: () => void;
      color: string;
      danger?: boolean;
    }> = [];

    // PLANNED status - future lessons can be rescheduled or cancelled
    if (lessonStatus === "PLANNED") {
      // Reschedule - only for future lessons
      if (isFuture) {
        result.push({
          icon: CalendarClock,
          label: t("lessonDetail.reschedule"),
          description: t("lessonDetail.rescheduleDescription"),
          onPress: () => {
            onClose();
            setTimeout(onReschedule, 300);
          },
          color: colors.primary,
        });
      }

      // Contact student - always available
      result.push({
        icon: MessageCircle,
        label: t("lessonDetail.contact"),
        description: t("lessonDetail.contactDescription"),
        onPress: () => {
          onClose();
          setTimeout(onContact, 300);
        },
        color: colors.info,
      });

      // Cancel - only for planned lessons
      result.push({
        icon: XCircle,
        label: t("lessonDetail.cancel"),
        description: t("lessonDetail.cancelDescription"),
        onPress: () => {
          onClose();
          setTimeout(onCancel, 300);
        },
        color: colors.error,
        danger: true,
      });
    }
    // IN_PROGRESS status - can contact or mark as no-show
    else if (lessonStatus === "IN_PROGRESS") {
      result.push({
        icon: MessageCircle,
        label: t("lessonDetail.contact"),
        description: t("lessonDetail.contactDescription"),
        onPress: () => {
          onClose();
          setTimeout(onContact, 300);
        },
        color: colors.info,
      });

      result.push({
        icon: AlertTriangle,
        label: t("lessonDetail.noShow"),
        description: t("lessonDetail.noShowDescription"),
        onPress: () => {
          onClose();
          setTimeout(onNoShow, 300);
        },
        color: colors.warning,
        danger: true,
      });
    }
    // COMPLETED, CANCELLED, NO_SHOW - only contact available
    else {
      result.push({
        icon: MessageCircle,
        label: t("lessonDetail.contact"),
        description: t("lessonDetail.contactDescription"),
        onPress: () => {
          onClose();
          setTimeout(onContact, 300);
        },
        color: colors.info,
      });
    }

    return result;
  }, [lessonStatus, isFuture, colors, t, onClose, onReschedule, onCancel, onContact, onNoShow]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t("lessonDetail.options")}
      showCloseButton={false}
      showHandle={true}
    >
      <View style={styles.optionsContainer}>
        {options.map((option, index) => (
          <Pressable
            key={index}
            style={({ pressed }) => [styles.optionItem, pressed && styles.optionItemPressed]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              option.onPress();
            }}
          >
            <View style={[styles.optionIconContainer, { backgroundColor: option.color + "15" }]}>
              <option.icon size={22} color={option.color} />
            </View>
            <View style={styles.optionContent}>
              <Text style={[styles.optionLabel, option.danger && { color: colors.error }]}>
                {option.label}
              </Text>
              <Text style={styles.optionDescription}>{option.description}</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}

// ─── Cancel Lesson Sheet ───────────────────────────────────────────────────

interface CancelLessonSheetProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  studentName: string;
}

export function CancelLessonSheet({
  visible,
  onClose,
  onConfirm,
  studentName,
}: CancelLessonSheetProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);

  const handleSwipeComplete = async () => {
    setIsLoading(true);
    onConfirm();
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} showCloseButton={false} showHandle={true}>
      <View style={styles.actionSheetContentTall}>
        {/* Warning Icon */}
        <View style={styles.actionSheetIconLarge}>
          <AlertTriangle size={44} color={colors.error} />
        </View>

        {/* Title */}
        <Text style={styles.actionSheetTitleLarge}>{t("lessonDetail.cancelSheet.title")}</Text>

        {/* Description */}
        <Text style={styles.actionSheetDescriptionLarge}>
          {t("lessonDetail.cancelSheet.confirmMessage", { name: studentName })}
        </Text>

        {/* Info Box */}
        <View style={styles.infoBox}>
          <Text style={styles.infoBoxTitle}>{t("lessonDetail.cancelSheet.whatHappensNext")}</Text>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>
              {t("lessonDetail.cancelSheet.emailNotification")}
            </Text>
          </View>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>{t("lessonDetail.cancelSheet.pushNotification")}</Text>
          </View>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>
              {t("lessonDetail.cancelSheet.removeFromCalendar")}
            </Text>
          </View>
        </View>

        {/* Warning Box */}
        <View style={styles.warningBoxLarge}>
          <AlertTriangle size={20} color={colors.warning} />
          <Text style={styles.warningTextLarge}>{t("lessonDetail.cancelSheet.warning")}</Text>
        </View>

        {/* Swipe to Cancel */}
        <View style={styles.swipeActionContainerLarge}>
          <SwipeToAction
            label={t("lessonDetail.cancelSheet.swipeToCancel")}
            onComplete={handleSwipeComplete}
            variant="danger"
            isLoading={isLoading}
          />
        </View>

        {/* Cancel Button */}
        <Pressable style={styles.secondaryButtonLarge} onPress={onClose}>
          <Text style={styles.secondaryButtonText}>{t("common.cancel")}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

// ─── No-Show Sheet ─────────────────────────────────────────────────────────

interface NoShowSheetProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  studentName: string;
}

export function NoShowSheet({ visible, onClose, onConfirm, studentName }: NoShowSheetProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);

  const handleSwipeComplete = async () => {
    setIsLoading(true);
    onConfirm();
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} showCloseButton={false} showHandle={true}>
      <View style={styles.actionSheetContentTall}>
        {/* Warning Icon */}
        <View style={styles.actionSheetIconLarge}>
          <AlertTriangle size={44} color={colors.warning} />
        </View>

        {/* Title */}
        <Text style={styles.actionSheetTitleLarge}>{t("lessonDetail.noShowSheet.title")}</Text>

        {/* Description */}
        <Text style={styles.actionSheetDescriptionLarge}>
          {t("lessonDetail.noShowSheet.confirmMessage", { name: studentName })}
        </Text>

        {/* Info Box */}
        <View style={styles.infoBox}>
          <Text style={styles.infoBoxTitle}>{t("lessonDetail.noShowSheet.whatHappensNext")}</Text>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>
              {t("lessonDetail.noShowSheet.lessonMarkedMissed")}
            </Text>
          </View>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>{t("lessonDetail.noShowSheet.studentNotified")}</Text>
          </View>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>{t("lessonDetail.noShowSheet.feeCharged")}</Text>
          </View>
        </View>

        {/* Warning Box */}
        <View style={[styles.warningBoxLarge, { backgroundColor: colors.warning + "15" }]}>
          <AlertTriangle size={20} color={colors.warning} />
          <Text style={[styles.warningTextLarge, { color: colors.warning }]}>
            {t("lessonDetail.noShowSheet.warning")}
          </Text>
        </View>

        {/* Swipe to Confirm */}
        <View style={styles.swipeActionContainerLarge}>
          <SwipeToAction
            label={t("lessonDetail.noShowSheet.swipeToConfirm")}
            onComplete={handleSwipeComplete}
            variant="danger"
            isLoading={isLoading}
          />
        </View>

        {/* Cancel Button */}
        <Pressable style={styles.secondaryButtonLarge} onPress={onClose}>
          <Text style={styles.secondaryButtonText}>{t("common.cancel")}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

// ─── Reschedule Lesson Sheet ───────────────────────────────────────────────

interface RescheduleLessonSheetProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (date: Date, time: string) => void;
  currentDate: string;
  currentTime: string;
}

export function RescheduleLessonSheet({
  visible,
  onClose,
  onConfirm,
  currentDate,
  currentTime,
}: RescheduleLessonSheetProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(TIME_SLOTS[6]);
  const [isLoading, setIsLoading] = useState(false);

  // Generate next 14 days for more options
  const dates = useMemo(() => {
    const result = [];
    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      result.push(date);
    }
    return result;
  }, []);

  const getDayName = useCallback(
    (date: Date): string => {
      const days = [
        t("lessonDetail.rescheduleSheet.days.sun"),
        t("lessonDetail.rescheduleSheet.days.mon"),
        t("lessonDetail.rescheduleSheet.days.tue"),
        t("lessonDetail.rescheduleSheet.days.wed"),
        t("lessonDetail.rescheduleSheet.days.thu"),
        t("lessonDetail.rescheduleSheet.days.fri"),
        t("lessonDetail.rescheduleSheet.days.sat"),
      ];
      return days[date.getDay()] ?? "";
    },
    [t]
  );

  const getMonthName = useCallback(
    (date: Date): string => {
      const months = [
        t("lessonDetail.rescheduleSheet.months.jan"),
        t("lessonDetail.rescheduleSheet.months.feb"),
        t("lessonDetail.rescheduleSheet.months.mar"),
        t("lessonDetail.rescheduleSheet.months.apr"),
        t("lessonDetail.rescheduleSheet.months.may"),
        t("lessonDetail.rescheduleSheet.months.jun"),
        t("lessonDetail.rescheduleSheet.months.jul"),
        t("lessonDetail.rescheduleSheet.months.aug"),
        t("lessonDetail.rescheduleSheet.months.sep"),
        t("lessonDetail.rescheduleSheet.months.oct"),
        t("lessonDetail.rescheduleSheet.months.nov"),
        t("lessonDetail.rescheduleSheet.months.dec"),
      ];
      return months[date.getMonth()] ?? "";
    },
    [t]
  );

  const handleSwipeComplete = async () => {
    setIsLoading(true);
    onConfirm(selectedDate, selectedTime ?? "14:00");
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} showCloseButton={false} showHandle={true}>
      <View style={styles.actionSheetContentTall}>
        {/* Icon */}
        <View style={[styles.actionSheetIconLarge, { backgroundColor: colors.primary + "15" }]}>
          <CalendarClock size={44} color={colors.primary} />
        </View>

        {/* Title */}
        <Text style={styles.actionSheetTitleLarge}>{t("lessonDetail.rescheduleSheet.title")}</Text>

        {/* Current Date Info */}
        <View style={styles.currentDateBoxLarge}>
          <Calendar size={18} color={colors.textSecondary} />
          <View style={styles.currentDateContent}>
            <Text style={styles.currentDateLabelLarge}>
              {t("lessonDetail.rescheduleSheet.currentAppointment")}
            </Text>
            <Text style={styles.currentDateValueLarge}>{currentDate}</Text>
            <Text style={styles.currentTimeValue}>{currentTime}</Text>
          </View>
        </View>

        {/* Date Selection */}
        <Text style={styles.selectionLabelLarge}>
          {t("lessonDetail.rescheduleSheet.selectNewDate")}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dateScrollContainerLarge}
        >
          {dates.map((date, index) => {
            const isSelected = date.toDateString() === selectedDate.toDateString();
            const isToday = date.toDateString() === new Date().toDateString();

            return (
              <Pressable
                key={index}
                style={[styles.dateItemLarge, isSelected && styles.dateItemSelectedLarge]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedDate(date);
                }}
              >
                <Text style={[styles.dateDayNameLarge, isSelected && styles.dateTextSelectedLarge]}>
                  {isToday ? t("lessonDetail.rescheduleSheet.days.today") : getDayName(date)}
                </Text>
                <Text style={[styles.dateNumberLarge, isSelected && styles.dateTextSelectedLarge]}>
                  {date.getDate()}
                </Text>
                <Text style={[styles.dateMonthLarge, isSelected && styles.dateTextSelectedLarge]}>
                  {getMonthName(date)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Time Selection */}
        <Text style={styles.selectionLabelLarge}>
          {t("lessonDetail.rescheduleSheet.selectNewTime")}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.timeScrollContainerLarge}
        >
          {TIME_SLOTS.map((time, index) => {
            const isSelected = time === selectedTime;

            return (
              <Pressable
                key={index}
                style={[styles.timeItemLarge, isSelected && styles.timeItemSelectedLarge]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedTime(time);
                }}
              >
                <Text style={[styles.timeTextLarge, isSelected && styles.timeTextSelectedLarge]}>
                  {time}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* New Date Summary */}
        <View style={styles.newDateSummary}>
          <Text style={styles.newDateSummaryLabel}>
            {t("lessonDetail.rescheduleSheet.newAppointment")}
          </Text>
          <Text style={styles.newDateSummaryValue}>
            {getDayName(selectedDate)}, {selectedDate.getDate()}. {getMonthName(selectedDate)}{" "}
            {t("lessonDetail.rescheduleSheet.at")} {selectedTime}{" "}
            {t("lessonDetail.rescheduleSheet.oclock")}
          </Text>
        </View>

        {/* Swipe to Reschedule */}
        <View style={styles.swipeActionContainerLarge}>
          <SwipeToAction
            label={t("lessonDetail.rescheduleSheet.swipeToReschedule")}
            onComplete={handleSwipeComplete}
            variant="primary"
            isLoading={isLoading}
          />
        </View>

        {/* Cancel Button */}
        <Pressable style={styles.secondaryButtonLarge} onPress={onClose}>
          <Text style={styles.secondaryButtonText}>{t("common.cancel")}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}
