/**
 * API Configuration
 *
 * This file is modified by scripts to switch between local and remote APIs:
 * - scripts/set-remote-api.sh → sets REMOTE Railway URL
 * - scripts/update-ip.sh → sets LOCAL IP URL
 *
 * Using a source file instead of env vars avoids Metro/Babel caching issues
 * where EXPO_PUBLIC_API_URL gets stale after switching environments.
 */

export const API_BASE_URL = "http://192.168.178.93:8000/api/v1";
