import type { ApiResult } from '../../types';
import type {
  AccessibilityPreferences,
  NotificationPreferences,
  PreferenceBundle,
  RiskThresholds,
  SettingsApi,
  VersionInfo,
} from '../api/settingsApi';
import { appConfig } from '../../config/env';
import { getConnectionStatus, setConnectionStatus, simulate } from './latency';

let notifications: NotificationPreferences = {
  highRiskAlerts: true,
  assignmentUpdates: true,
  dailyDigest: false,
};

let accessibility: AccessibilityPreferences = {
  reduceMotion: false,
  highContrast: false,
  largeText: false,
};

const language = 'English (India)';

export const mockSettingsApi: SettingsApi = {
  async getPreferences(): Promise<ApiResult<PreferenceBundle>> {
    return simulate(() => ({ notifications, accessibility, language }));
  },

  async updateNotificationPreferences(prefs): Promise<ApiResult<NotificationPreferences>> {
    notifications = prefs;
    return simulate(() => notifications, { latencyMs: 250 });
  },

  async updateAccessibilityPreferences(prefs): Promise<ApiResult<AccessibilityPreferences>> {
    accessibility = prefs;
    return simulate(() => accessibility, { latencyMs: 250 });
  },

  async getVersionInfo(): Promise<ApiResult<VersionInfo>> {
    return simulate(() => ({
      appVersion: appConfig.appVersion,
      environment: appConfig.appEnvironment,
      apiBaseUrl: appConfig.useMockData ? 'Not configured — running on mock data' : appConfig.apiBaseUrl,
      usingMockData: appConfig.useMockData,
      buildLabel: 'Pramaan frontend prototype',
    }));
  },

  async getRiskThresholds(): Promise<ApiResult<RiskThresholds>> {
    return simulate(() => ({ lowMax: 34, mediumMax: 69 }));
  },

  getConnectionStatus() {
    return getConnectionStatus();
  },

  setConnectionStatus(status) {
    setConnectionStatus(status);
  },
};
