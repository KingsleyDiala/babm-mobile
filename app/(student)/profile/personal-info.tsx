/**
 * Personal Info Screen
 * Form for managing personal information and emergency contact
 */

import { useState, useRef, useEffect } from "react";
import { View, KeyboardAvoidingView, Platform, ScrollView, Alert, Animated } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import { Button, Input, SectionHeader } from "@/components/ui";
import { isValidGermanPhone, isValidGermanDate } from "@/utils/validation";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";

// Form data interface
interface PersonalInfoFormData {
  fullName: string;
  email: string;
  phone: string;
  birthDate: string;
  address: string;
  emergencyName: string;
  emergencyPhone: string;
  emergencyRelationship: string;
}

export default function PersonalInfoScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user, fullName } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  // Animation values for each element (11 elements total)
  // 0: Header, 1-5: Personal info fields, 6: Section header, 7-9: Emergency fields, 10: Button
  const fadeAnims = useRef<Animated.Value[]>(
    Array.from({ length: 11 }, () => new Animated.Value(0))
  ).current;
  const slideAnims = useRef<Animated.Value[]>(
    Array.from({ length: 11 }, () => new Animated.Value(20))
  ).current;

  // Create localized validation schema
  const personalInfoSchema = z.object({
    fullName: z
      .string()
      .min(2, "Name muss mindestens 2 Zeichen lang sein")
      .min(1, t("common.required")),
    email: z.string().email(t("auth.invalidEmail")).min(1, t("common.required")),
    phone: z
      .string()
      .min(1, t("common.required"))
      .refine(isValidGermanPhone, "Ungültige deutsche Telefonnummer"),
    birthDate: z
      .string()
      .min(1, t("common.required"))
      .refine(isValidGermanDate, "Ungültiges Datum (TT.MM.JJJJ)"),
    address: z.string().min(1, t("common.required")),
    emergencyName: z.string().min(1, t("common.required")),
    emergencyPhone: z
      .string()
      .min(1, t("common.required"))
      .refine(isValidGermanPhone, "Ungültige deutsche Telefonnummer"),
    emergencyRelationship: z.string().min(1, t("common.required")),
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PersonalInfoFormData>({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: {
      fullName: fullName || "",
      email: user?.email || "",
      phone: user?.phone || "",
      birthDate: "",
      address: "",
      emergencyName: "",
      emergencyPhone: "",
      emergencyRelationship: "",
    },
  });

  // Trigger staggered animations on mount
  useEffect(() => {
    const animations = fadeAnims.map((fadeAnim, index) => {
      const slideAnim = slideAnims[index];
      if (!slideAnim)
        return Animated.timing(new Animated.Value(0), {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        });

      return Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          delay: STAGGER_DELAY * index,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: ANIMATION_DURATION.entrance,
          delay: STAGGER_DELAY * index,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
      ]);
    });

    Animated.stagger(0, animations).start();
  }, [fadeAnims, slideAnims]);

  // Helper to get animation style for an element
  const getAnimStyle = (index: number) => {
    const fadeAnim = fadeAnims[index];
    const slideAnim = slideAnims[index];
    if (!fadeAnim || !slideAnim) {
      return {};
    }
    return {
      opacity: fadeAnim,
      transform: [{ translateY: slideAnim }],
    };
  };

  const onSubmit = async (_data: PersonalInfoFormData) => {
    setIsLoading(true);
    try {
      // TODO: Implement API call to update personal info
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500));

      Alert.alert(t("common.success"), "Persönliche Informationen erfolgreich aktualisiert");
    } catch (error) {
      Alert.alert(t("common.error"), "Fehler beim Speichern der Änderungen");
      console.error("Error saving personal info:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, paddingTop: 20 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Personal Information Fields */}
            <Animated.View style={getAnimStyle(1)}>
              <Controller
                control={control}
                name="fullName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label={t("student.profile.fullName")}
                    placeholder="Vollständiger Name eingeben"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.fullName?.message}
                    required
                  />
                )}
              />
            </Animated.View>

            <Animated.View style={getAnimStyle(2)}>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label={t("student.profile.emailAddress")}
                    placeholder={t("auth.emailPlaceholder")}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.email?.message}
                    required
                  />
                )}
              />
            </Animated.View>

            <Animated.View style={getAnimStyle(3)}>
              <Controller
                control={control}
                name="phone"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label={t("student.profile.phoneNumber")}
                    placeholder="+49 (123) 456-7890"
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.phone?.message}
                    required
                  />
                )}
              />
            </Animated.View>

            <Animated.View style={getAnimStyle(4)}>
              <Controller
                control={control}
                name="birthDate"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label={t("student.profile.birthDate")}
                    placeholder={t("student.profile.birthDatePlaceholder")}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.birthDate?.message}
                    required
                  />
                )}
              />
            </Animated.View>

            <Animated.View style={getAnimStyle(5)}>
              <Controller
                control={control}
                name="address"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label={t("student.profile.address")}
                    placeholder="Straße, Hausnummer, Wohnung"
                    multiline
                    numberOfLines={3}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.address?.message}
                    inputStyle={{ height: 80, paddingTop: 12 }}
                    required
                  />
                )}
              />
            </Animated.View>

            {/* Emergency Contact Section */}
            <Animated.View style={[getAnimStyle(6), { marginTop: 8 }]}>
              <SectionHeader title={t("student.profile.emergencyContact")} />
            </Animated.View>

            <Animated.View style={getAnimStyle(7)}>
              <Controller
                control={control}
                name="emergencyName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label={t("student.profile.contactName")}
                    placeholder="Vollständiger Name eingeben"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.emergencyName?.message}
                    required
                  />
                )}
              />
            </Animated.View>

            <Animated.View style={getAnimStyle(8)}>
              <Controller
                control={control}
                name="emergencyPhone"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label={t("student.profile.contactPhone")}
                    placeholder="+49 (123) 456-7890"
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.emergencyPhone?.message}
                    required
                  />
                )}
              />
            </Animated.View>

            <Animated.View style={getAnimStyle(9)}>
              <Controller
                control={control}
                name="emergencyRelationship"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label={t("student.profile.relationship")}
                    placeholder="z.B. Vater, Mutter, Geschwister"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.emergencyRelationship?.message}
                    required
                  />
                )}
              />
            </Animated.View>

            {/* Save Button */}
            <Animated.View style={[getAnimStyle(10), { marginTop: 16 }]}>
              <Button
                title={t("student.profile.saveChanges")}
                onPress={handleSubmit(onSubmit)}
                loading={isLoading}
                fullWidth
              />
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
