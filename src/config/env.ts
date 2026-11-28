/**
 * Single source of truth for environment-driven configuration.
 * Never read import.meta.env directly outside this file so that pages
 * and services stay environment-agnostic.
 */

export interface AppConfig {
  apiBaseUrl: string;
  useMockData: boolean;
  appEnvironment: 'demo' | 'staging' | 'production';
  appVersion: string;
  simulatedLatencyMs: number;
}

const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
const rawEnvironment = import.meta.env.VITE_APP_ENVIRONMENT as string | undefined;
const rawLatency = import.meta.env.VITE_MOCK_LATENCY_MS as string | undefined;

export const appConfig: AppConfig = {
  apiBaseUrl: rawApiBaseUrl && rawApiBaseUrl.length > 0 ? rawApiBaseUrl : '',
  // No VITE_API_BASE_URL configured => the app has nothing real to call,
  // so it runs entirely on the typed mock service layer.
  useMockData: !rawApiBaseUrl || rawApiBaseUrl.length === 0,
  appEnvironment:
    rawEnvironment === 'staging' || rawEnvironment === 'production'
      ? rawEnvironment
      : 'demo',
  appVersion: '0.9.0-demo',
  simulatedLatencyMs: rawLatency ? Number(rawLatency) : 550,
};
