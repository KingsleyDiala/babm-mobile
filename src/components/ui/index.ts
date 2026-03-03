/**
 * UI Components - Central export
 */

// Core components
export { Button } from "./Button";
export { Input } from "./Input";
export { OtpInput, type OtpInputProps } from "./OtpInput";
export { Card } from "./Card";
export { Avatar } from "./Avatar";
export { Badge, StatusBadge } from "./Badge";
export { Modal } from "./Modal";
export { ProgressBar } from "./ProgressBar";

// Language components
export { LanguageSelector, LanguageToggle, type LanguageSelectorRef } from "./LanguageSelector";

// Layout components
export { PlaceholderScreen } from "./PlaceholderScreen";
export { DashboardHeader } from "./DashboardHeader";
export { StatCard } from "./StatCard";
export { SectionHeader } from "./SectionHeader";
export { EmptyState } from "./EmptyState";
export { ScreenContainer } from "./ScreenContainer";
export { IconBackground } from "./IconBackground";

// Brand components
export { BrandLogo } from "./BrandLogo";
export { GradientBackground } from "./GradientBackground";

// Interactive components
export { QuickActionButton } from "./QuickActionButton";
export { StarRating } from "./StarRating";
export { StarRatingInput } from "./StarRatingInput";
export { ToggleSwitch } from "./ToggleSwitch";

// Profile components
export { DocumentCard } from "./DocumentCard";
export { PasswordRequirement } from "./PasswordRequirement";
export { NotificationSettingItem } from "./NotificationSettingItem";

// Loading components
export { Skeleton, SkeletonText, SkeletonAvatar, SkeletonBox, SkeletonLayouts } from "./Skeleton";
export { LoadingScreen } from "./LoadingScreen";

// Navigation components
export { ScreenHeader } from "./ScreenHeader";
export { BackButton } from "./BackButton";
export { HeaderActionButton } from "./HeaderActionButton";
export { TabBar, type TabConfig } from "./TabBar";
export { BlurTabBar } from "./BlurTabBar";
export { FloatingTabBar } from "./FloatingTabBar";
export { TabIcon } from "./TabIcon";
export { BlurHeader } from "./BlurHeader";
export { BlurredHeaderScreen } from "./BlurredHeaderScreen";
export { DashboardScreenHeader } from "./DashboardScreenHeader";

// Auth components
export { AuthGuard } from "./AuthGuard";

// Vehicle components
export { VehicleCard } from "./VehicleCard";
export { VehicleCarousel } from "./VehicleCarousel";

// Form components
export { DateTimePickerField } from "./DateTimePickerField";

// Sheet components
export { BottomSheet } from "./BottomSheet";
export { OptionsSheet, type OptionsSheetOption, type OptionsSheetProps } from "./OptionsSheet";
export { default as PDFViewer } from "./PDFViewer";
export { InvoicePDFViewer } from "./InvoicePDFViewer";
export { SignatureCapture } from "./SignatureCapture";

// Feedback components
export { SuccessScreen } from "./SuccessScreen";
export { FeedbackModal, type FeedbackModalProps, type FeedbackType } from "./FeedbackModal";
export {
  ConfirmationModal,
  type ConfirmationModalProps,
  type ConfirmationType,
} from "./ConfirmationModal";

// Action components
export { SwipeToAction } from "./SwipeToAction";

// Content components
export { HtmlContent } from "./HtmlContent";
