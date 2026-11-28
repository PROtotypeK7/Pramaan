import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, WifiOff } from 'lucide-react';
import { Card } from '../../components/ui/primitives';
import { ErrorState, SkeletonLines } from '../../components/ui/states';
import { useAsync } from '../../hooks/useAsync';
import { settingsApi } from '../../services/api/settingsApi';
import type { AccessibilityPreferences, NotificationPreferences } from '../../services/api/settingsApi';
import { useAuth, useConnection } from '../../state/appState';
import type { ConnectionStatus } from '../../services/mock/latency';
import { cn } from '../../utils/cn';

function Toggle({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start justify-between gap-4 py-2.5">
      <span>
        <span className="block text-sm font-medium text-navy">{label}</span>
        <span className="block text-xs text-slate-500">{description}</span>
      </span>
      <span className="relative inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="h-6 w-11 rounded-full bg-slate-200 transition-colors duration-200 peer-checked:bg-action peer-focus-visible:ring-2 peer-focus-visible:ring-action peer-focus-visible:ring-offset-2"
        />
        <span
          aria-hidden="true"
          className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-5"
        />
      </span>
    </label>
  );
}

const connectionOptions: { value: ConnectionStatus; label: string; description: string }[] = [
  { value: 'online', label: 'Online', description: 'Normal operation.' },
  { value: 'degraded', label: 'Degraded', description: 'Some requests randomly fail, to preview retry behaviour.' },
  { value: 'offline', label: 'Offline', description: 'All requests fail, to preview the offline banner and states.' },
];

export function SettingsPage() {
  const { officer } = useAuth();
  const { status, setStatus } = useConnection();
  const preferences = useAsync(() => settingsApi.getPreferences(), []);
  const versionInfo = useAsync(() => settingsApi.getVersionInfo(), []);
  const riskThresholds = useAsync(() => settingsApi.getRiskThresholds(), []);

  const [notifications, setNotifications] = useState<NotificationPreferences | null>(null);
  const [accessibility, setAccessibility] = useState<AccessibilityPreferences | null>(null);

  useEffect(() => {
    if (preferences.data) {
      setNotifications(preferences.data.notifications);
      setAccessibility(preferences.data.accessibility);
    }
  }, [preferences.data]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('reduce-motion', Boolean(accessibility?.reduceMotion));
    root.classList.toggle('high-contrast', Boolean(accessibility?.highContrast));
    root.classList.toggle('large-text', Boolean(accessibility?.largeText));
  }, [accessibility]);

  async function updateNotification(patch: Partial<NotificationPreferences>) {
    if (!notifications) return;
    const next = { ...notifications, ...patch };
    setNotifications(next);
    await settingsApi.updateNotificationPreferences(next);
  }

  async function updateAccessibility(patch: Partial<AccessibilityPreferences>) {
    if (!accessibility) return;
    const next = { ...accessibility, ...patch };
    setAccessibility(next);
    await settingsApi.updateAccessibilityPreferences(next);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-navy">Settings</h1>
          <p className="mt-1 text-sm text-slate-500">Preferences, accessibility, connection status and version information.</p>
        </div>
      </div>

      <Card>
        <h2 className="mb-3 font-semibold text-navy">Profile</h2>
        {officer && (
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">Name</dt>
              <dd className="font-medium text-navy">{officer.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Badge ID</dt>
              <dd className="font-medium text-navy">{officer.badgeId}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Role</dt>
              <dd className="font-medium text-navy">{officer.role}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Checkpoint</dt>
              <dd className="font-medium text-navy">{officer.checkpoint}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-navy">{officer.email}</dd>
            </div>
          </dl>
        )}
        <p className="mt-3 text-xs text-slate-400">Profile fields are managed by your identity provider in production.</p>
      </Card>

      <Card>
        <h2 className="mb-1 font-semibold text-navy">Notification preferences</h2>
        {preferences.isLoading && <SkeletonLines count={3} />}
        {preferences.error && <ErrorState message={preferences.error.message} onRetry={preferences.reload} />}
        {notifications && (
          <div className="divide-y divide-border">
            <Toggle
              label="High-risk case alerts"
              description="Notify me when a new high-risk case enters the queue."
              checked={notifications.highRiskAlerts}
              onChange={(v) => updateNotification({ highRiskAlerts: v })}
            />
            <Toggle
              label="Assignment updates"
              description="Notify me when a case is assigned to me."
              checked={notifications.assignmentUpdates}
              onChange={(v) => updateNotification({ assignmentUpdates: v })}
            />
            <Toggle
              label="Daily digest"
              description="A daily summary of queue activity at your checkpoint."
              checked={notifications.dailyDigest}
              onChange={(v) => updateNotification({ dailyDigest: v })}
            />
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-1 font-semibold text-navy">Accessibility preferences</h2>
        <p className="mb-2 text-xs text-slate-500">These apply immediately across Pramaan.</p>
        {accessibility && (
          <div className="divide-y divide-border">
            <Toggle
              label="Reduce motion"
              description="Minimise animations and transitions."
              checked={accessibility.reduceMotion}
              onChange={(v) => updateAccessibility({ reduceMotion: v })}
            />
            <Toggle
              label="High contrast"
              description="Increase contrast for text and borders."
              checked={accessibility.highContrast}
              onChange={(v) => updateAccessibility({ highContrast: v })}
            />
            <Toggle
              label="Large text"
              description="Increase base text size across the app."
              checked={accessibility.largeText}
              onChange={(v) => updateAccessibility({ largeText: v })}
            />
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-1 font-semibold text-navy">Language</h2>
        <p className="mb-3 text-xs text-slate-500">Additional languages are planned. Content is structured to be localization-ready.</p>
        <select
          disabled
          value={preferences.data?.language ?? 'English (India)'}
          className="h-10 w-full max-w-xs rounded-md border border-border bg-slate-50 px-3 text-sm text-slate-500"
        >
          <option>{preferences.data?.language ?? 'English (India)'}</option>
        </select>
      </Card>

      <Card>
        <h2 className="mb-1 font-semibold text-navy">Risk thresholds</h2>
        <p className="mb-3 text-xs text-slate-500">Display only — thresholds are configured by policy administrators.</p>
        {riskThresholds.data && (
          <div>
            <div className="flex h-3 overflow-hidden rounded-full">
              <div className="bg-success" style={{ width: `${riskThresholds.data.lowMax}%` }} />
              <div className="bg-warning" style={{ width: `${riskThresholds.data.mediumMax - riskThresholds.data.lowMax}%` }} />
              <div className="bg-danger" style={{ width: `${100 - riskThresholds.data.mediumMax}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-slate-500">
              <span>Low: 0–{riskThresholds.data.lowMax}</span>
              <span>Medium: {riskThresholds.data.lowMax + 1}–{riskThresholds.data.mediumMax}</span>
              <span>High: {riskThresholds.data.mediumMax + 1}–100</span>
            </div>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-1 font-semibold text-navy">API connection status</h2>
        {versionInfo.isLoading && <SkeletonLines count={2} />}
        {versionInfo.data && (
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Backend</dt>
              <dd className="font-medium text-navy">{versionInfo.data.apiBaseUrl}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Data source</dt>
              <dd className="font-medium text-navy">{versionInfo.data.usingMockData ? 'Typed mock service layer' : 'Live API'}</dd>
            </div>
          </dl>
        )}
        <p className="mb-2 mt-4 text-xs font-medium uppercase tracking-normal text-slate-400">Simulate connection status (demo)</p>
        <div className="flex flex-wrap gap-2">
          {connectionOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatus(opt.value)}
              aria-pressed={status === opt.value}
              className={cn(
                'rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action',
                status === opt.value ? 'border-action bg-action-50 text-action-600' : 'border-border bg-white text-slate-600 hover:bg-navy-50',
              )}
            >
              <span className="flex items-center gap-1.5">
                {opt.value !== 'online' && <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />}
                {opt.label}
              </span>
              <span className="mt-0.5 block max-w-[14rem] font-normal text-slate-500">{opt.description}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="mb-2 font-semibold text-navy">Version information</h2>
        {versionInfo.data && (
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">App version</dt>
              <dd className="font-medium text-navy">{versionInfo.data.appVersion}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Environment</dt>
              <dd className="font-medium capitalize text-navy">{versionInfo.data.environment}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Build</dt>
              <dd className="font-medium text-navy">{versionInfo.data.buildLabel}</dd>
            </div>
          </dl>
        )}
      </Card>

      <Card>
        <h2 className="mb-1 flex items-center gap-1.5 font-semibold text-navy">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          Demo states
        </h2>
        <p className="mb-3 text-xs text-slate-500">Reachable examples of states this prototype supports.</p>
        <Link to="/cases/PRM-RESTRICTED-DEMO" className="text-sm font-medium text-action-600 hover:underline">
          View example: unauthorized case access
        </Link>
      </Card>
    </div>
  );
}
