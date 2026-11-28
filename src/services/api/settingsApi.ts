import type { ApiResult } from '../../types';
import type { ConnectionStatus } from '../mock/latency';
import { mockSettingsApi } from '../mock/mockSettingsApi';

export interface NotificationPreferences {
  highRiskAlerts: boolean;
  assignmentUpdates: boolean;
  dailyDigest: boolean;
}

export interface AccessibilityPreferences {
  reduceMotion: boolean;
  highContrast: boolean;
  largeText: boolean;
}

export interface PreferenceBundle {
  notifications: NotificationPreferences;
  accessibility: AccessibilityPreferences;
  language: string;
}

export interface VersionInfo {
  appVersion: string;
  environment: string;
  apiBaseUrl: string;
  usingMockData: boolean;
  buildLabel: string;
}

export interface RiskThresholds {
  lowMax: number;
  mediumMax: number;
}

export interface SettingsApi {
  getPreferences(): Promise<ApiResult<PreferenceBundle>>;
  updateNotificationPreferences(prefs: NotificationPreferences): Promise<ApiResult<NotificationPreferences>>;
  updateAccessibilityPreferences(prefs: AccessibilityPreferences): Promise<ApiResult<AccessibilityPreferences>>;
  getVersionInfo(): Promise<ApiResult<VersionInfo>>;
  getRiskThresholds(): Promise<ApiResult<RiskThresholds>>;
  getConnectionStatus(): ConnectionStatus;
  setConnectionStatus(status: ConnectionStatus): void;
}

export const settingsApi: SettingsApi = mockSettingsApi;
