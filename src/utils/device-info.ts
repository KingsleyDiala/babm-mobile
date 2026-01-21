/**
 * Device Info Utility
 * Collects device information for issue reports
 */

import * as Device from "expo-device";
import * as Application from "expo-application";
import { Platform } from "react-native";
import type { DeviceInfo } from "@/types/issue-report";

/**
 * Get current device information
 * @returns Device info object with model, OS, and app version
 */
export const getDeviceInfo = (): DeviceInfo => {
  return {
    model: Device.modelName || Device.deviceName || "Unknown Device",
    osName: Device.osName || Platform.OS,
    osVersion: Device.osVersion || Platform.Version.toString(),
    appVersion: Application.nativeApplicationVersion || "1.0.0",
    platform: Platform.OS === "ios" ? "ios" : "android",
  };
};

/**
 * Get device info as formatted string for display
 * @returns Human-readable device info string
 */
export const getDeviceInfoString = (): string => {
  const info = getDeviceInfo();
  return `${info.model} - ${info.osName} ${info.osVersion} (App v${info.appVersion})`;
};

/**
 * Get platform-specific info
 * @returns Object with platform details
 */
export const getPlatformDetails = () => {
  return {
    platform: Platform.OS,
    version: Platform.Version,
    isDevice: Device.isDevice,
    brand: Device.brand,
    manufacturer: Device.manufacturer,
    modelId: Device.modelId,
    designName: Device.designName,
    productName: Device.productName,
    deviceYearClass: Device.deviceYearClass,
    totalMemory: Device.totalMemory,
    supportedCpuArchitectures: Device.supportedCpuArchitectures,
  };
};

export default {
  getDeviceInfo,
  getDeviceInfoString,
  getPlatformDetails,
};
