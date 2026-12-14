import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FolderArchive,
  Globe,
  Moon,
  Palette,
  RefreshCw,
  Settings,
  Shield,
  Smartphone,
  Sun,
  Terminal,
  Trash2,
  Upload,
} from 'lucide-react';
import { ThemePreset } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { THEME_META } from '../lib/theme';
import { Card, PageBanner, useUIFeedback } from '../components/UI';
import { PWAInstallButton } from '../components/PWAInstallButton';

const TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
  'Australia/Sydney',
];

export const SettingsPage: React.FC = () => {
  const { user, updateProfile, deleteAccount } = useAuth();
  const { notify, confirmAction } = useUIFeedback();

  const [appsScriptCode, setAppsScriptCode] = useState('');
  const [appsScriptUrl, setAppsScriptUrl] = useState(user?.apps_script_url || '');
  const [appsScriptSecret, setAppsScriptSecret] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [showCode, setShowCode] = useState(false);

  const appOrigin =
    typeof window !== 'undefined' && !window.location.origin.includes('localhost')
      ? window.location.origin
      : 'https://ais-pre-qjvngwzvtri3f7y3qt42oi-920069367131.asia-northeast1.run.app';
  const pwabuilderUrl = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(appOrigin)}`;
  const zipDownloadUrl = `/api/android/project.zip?appUrl=${encodeURIComponent(appOrigin)}`;
  const bubblewrapCmd = `npx @bubblewrap/cli init --manifest=${appOrigin}/manifest.webmanifest && npx @bubblewrap/cli build`;

  useEffect(() => {
    apiFetch<{ code: string; defaultUrl?: string }>('/api/sheets/apps-script')
      .then((res) => {
        setAppsScriptCode(res.code);
        if (!appsScriptUrl && res.defaultUrl) {
          setAppsScriptUrl(res.defaultUrl);
        }
      })
      .catch(() => {});
  }, []);

  if (!user) return null;

  const handleThemeSwitch = async (preset: ThemePreset) => {
    await updateProfile({ theme_preset: preset });
    notify(`Applied ${THEME_META[preset].name}`);
  };

  const handleDarkSwitch = async (dark: boolean) => {
    await updateProfile({ dark_mode: dark });
  };

  const handleTimezoneChange = async (tz: string) => {
    await updateProfile({ timezone: tz });
    notify(`Timezone updated to ${tz}`);
  };

  const handlePrivacyToggle = async (key: keyof typeof user.privacy) => {
    await updateProfile({
      privacy: {
        ...user.privacy,
        [key]: !user.privacy[key],
      },
    });
    notify('Privacy preference saved.');
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(appsScriptCode);
    setCopied(true);
    notify('Google Apps Script (Code.gs) copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCli = async () => {
    await navigator.clipboard.writeText(bubblewrapCmd);
    setCopiedCli(true);
    notify('Bubblewrap APK build commands copied!');
    setTimeout(() => setCopiedCli(false), 2000);
  };

  const handleSyncSheets = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncing(true);
    try {
      await updateProfile({ apps_script_url: appsScriptUrl });
      const res = await apiFetch<{ ok: boolean; result: any }>('/api/sheets/sync', {
        method: 'POST',
        body: JSON.stringify({
          apps_script_url: appsScriptUrl,
          secret: appsScriptSecret,
        }),
      });
      notify(
        `Synced to Google Sheets! (${res.result?.syncedRows ?? 0} new rows added)`
      );
    } catch (err: any) {
      notify(err.message || 'Google Sheets sync failed.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleExcelRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result !== 'string') return;
        const res = await apiFetch<{ ok: boolean; importedCounts: Record<string, number> }>(
          '/api/excel/import',
          {
            method: 'POST',
            body: JSON.stringify({ fileBase64: reader.result }),
          }
        );
        const total = Object.values(res.importedCounts || {}).reduce((a, b) => a + b, 0);
        notify(`Excel backup restored (${total} new rows imported).`);
      } catch (err: any) {
        notify(err.message || 'Failed to import Excel file.', 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteAccount = async () => {
    const ok = await confirmAction({
      title: 'Permanently delete your account & all data?',
      message:
        'This deletes your profile, passkeys, and every row across all 10 Excel worksheets. Download an Excel backup first if you wish to keep a copy.',
      confirmLabel: 'Delete Everything',
      destructive: true,
    });
    if (!ok) return;
    await deleteAccount();
    notify('Your Healthy Life account and records have been permanently deleted.', 'info');
  };

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<Settings className="w-6 h-6" />}
        title="Settings, Themes & Sync"
        subtitle="Switch visual presets, manage privacy, back up Excel data, sync Google Sheets, or package for Android."
        metricLabel="Active Theme"
        metricValue={THEME_META[user.theme_preset].name}
      />

      {/* Appearance & Theme Presets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 space-y-5">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5" style={{ color: 'var(--hl-accent)' }} />
            <h2 className="text-lg font-bold">Theme Presets & Display Mode</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(['theme_a', 'theme_b'] as ThemePreset[]).map((preset) => {
              const meta = THEME_META[preset];
              const active = user.theme_preset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleThemeSwitch(preset)}
                  className="rounded-2xl border p-4 text-left transition-all"
                  style={{
                    borderColor: active ? 'var(--hl-accent)' : 'var(--hl-border)',
                    backgroundColor: active ? 'var(--hl-soft)' : 'var(--hl-canvas)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">{meta.name}</span>
                    {active && <Check className="w-4 h-4" style={{ color: 'var(--hl-accent)' }} />}
                  </div>
                  <p className="text-xs mt-1" style={{ color: 'var(--hl-text-muted)' }}>
                    {meta.subtitle}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    {meta.palette.map((hex) => (
                      <span
                        key={hex}
                        className="h-5 w-5 rounded-full border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t flex flex-wrap items-center justify-between gap-4" style={{ borderColor: 'var(--hl-border)' }}>
            <div>
              <div className="text-sm font-bold">Light / Dark Mode</div>
              <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>
                Optimized contrast in both daylight and night environments.
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleDarkSwitch(false)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                  !user.dark_mode ? 'text-white' : ''
                }`}
                style={{
                  background: !user.dark_mode ? 'var(--hl-primary)' : 'var(--hl-canvas)',
                  borderColor: !user.dark_mode ? 'transparent' : 'var(--hl-border)',
                }}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => handleDarkSwitch(true)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                  user.dark_mode ? 'text-white' : ''
                }`}
                style={{
                  background: user.dark_mode ? 'var(--hl-primary)' : 'var(--hl-canvas)',
                  borderColor: user.dark_mode ? 'transparent' : 'var(--hl-border)',
                }}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
            </div>
          </div>
        </Card>

        {/* Timezone, Privacy & PWA */}
        <Card className="lg:col-span-5 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Globe className="w-4 h-4" style={{ color: 'var(--hl-accent)' }} />
              <h3 className="text-base font-bold">Timezone & App Install</h3>
            </div>
            <select
              value={user.timezone}
              onChange={(e) => handleTimezoneChange(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5 pt-3 border-t" style={{ borderColor: 'var(--hl-border)' }}>
            <div className="flex items-center gap-2 text-sm font-bold">
              <Shield className="w-4 h-4" style={{ color: 'var(--hl-secondary)' }} />
              Privacy Controls
            </div>
            {(
              [
                ['shareWeightInReports', 'Include weight in shared reports'],
                ['shareBodyMeasurements', 'Include body measurements in backups'],
                ['allowLocalReminders', 'Enable browser reminder notifications'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between text-xs cursor-pointer py-1">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={user.privacy[key]}
                  onChange={() => handlePrivacyToggle(key)}
                  className="h-4 w-4 rounded"
                />
              </label>
            ))}
          </div>

          <div className="pt-3 border-t" style={{ borderColor: 'var(--hl-border)' }}>
            <PWAInstallButton />
          </div>
        </Card>
      </div>

      {/* Excel Workbook Backup & Google Sheets Apps Script Sync */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" style={{ color: 'var(--hl-secondary)' }} />
            <h3 className="text-base font-bold">Excel Workbook (.xlsx) Storage & Backup</h3>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--hl-text-muted)' }}>
            All 10 worksheets (Users, Daily_Activities, Water_Tracking, Food_Tracking, Exercise_Tracking, Sleep_Tracking, Body_Tracking, Custom_Habits, Notifications, Daily_Reports) are stored directly in a real multi-sheet Excel database on the server.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                window.location.href = '/api/excel/export';
                notify('Downloading .xlsx workbook...');
              }}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <FileSpreadsheet className="w-4 h-4" />
              Download Full Excel (.xlsx)
            </button>
            <label className="min-h-[42px] inline-flex items-center gap-2 cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold" style={{ borderColor: 'var(--hl-border)' }}>
              <Upload className="w-4 h-4" />
              Restore from Excel (.xlsx)
              <input type="file" accept=".xlsx,.xls" onChange={handleExcelRestore} className="hidden" />
            </label>
          </div>
        </Card>

        <Card className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">Google Sheets & Apps Script Backend Sync</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                Deploy the provided Code.gs in your Google Sheet as a Web App, then paste its URL below to sync all 10 worksheets.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: 'var(--hl-border)' }}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Code.gs'}
              </button>
              <button
                type="button"
                onClick={() => setShowCode(!showCode)}
                className="min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-semibold"
                style={{ borderColor: 'var(--hl-border)' }}
              >
                {showCode ? 'Hide Script' : 'View Script'}
              </button>
            </div>
          </div>

          <form onSubmit={handleSyncSheets} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="url"
              required
              value={appsScriptUrl}
              onChange={(e) => setAppsScriptUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="sm:col-span-2 min-h-[42px] rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
            />
            <input
              type="password"
              value={appsScriptSecret}
              onChange={(e) => setAppsScriptSecret(e.target.value)}
              placeholder="API_SECRET (optional)"
              className="min-h-[42px] rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
            />
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={syncing}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--hl-primary)' }}
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Syncing Worksheets...' : 'Sync All 10 Worksheets to Google Sheets'}
              </button>
            </div>
          </form>

          {showCode && (
            <pre
              className="max-h-60 overflow-auto rounded-2xl border p-4 text-[11px] font-mono"
              style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
            >
              {appsScriptCode}
            </pre>
          )}
        </Card>
      </div>

      {/* Android App & APK Export */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Android App &amp; APK Download</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                Install directly on Android Chrome or package your live app into a signed .apk via PWABuilder or Bubblewrap CLI.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton />
            <a
              href={zipDownloadUrl}
              download="healthy-life-android-project.zip"
              onClick={() => notify('Downloading Android Studio project (.zip)...')}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-surface-muted)' }}
            >
              <FolderArchive className="w-3.5 h-3.5" style={{ color: 'var(--hl-secondary)' }} />
              Android Project (.zip)
            </a>
            <a
              href={pwabuilderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Generate .APK via PWABuilder
            </a>
          </div>
        </div>

        <div
          className="rounded-2xl border p-4 space-y-2.5"
          style={{ backgroundColor: 'var(--hl-surface-muted)', borderColor: 'var(--hl-border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Terminal className="w-4 h-4" style={{ color: 'var(--hl-accent)' }} />
              <span>Local Android Studio / Bubblewrap CLI (.apk build)</span>
            </div>
            <button
              type="button"
              onClick={handleCopyCli}
              className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-semibold"
              style={{ backgroundColor: 'var(--hl-surface)', borderColor: 'var(--hl-border)' }}
            >
              {copiedCli ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCli ? 'Copied' : 'Copy Command'}
            </button>
          </div>
          <pre
            className="overflow-x-auto rounded-xl border px-3 py-2.5 text-[11px] font-mono"
            style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
          >
            {bubblewrapCmd}
          </pre>
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--hl-text-muted)' }}>
            Note: This browser workspace does not include Java JDK or the Android SDK, so signed .apk packages are generated via PWABuilder (using your public app URL) or locally with Bubblewrap CLI.
          </p>
        </div>
      </Card>

      {/* Danger Zone */}
      <Card className="border-rose-300 dark:border-rose-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-rose-600">Delete Account & All Health Data</h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
              Permanently remove your user profile, passkeys, and all rows across every worksheet.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDeleteAccount}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-rose-600 text-white px-4 py-2 text-xs font-semibold hover:bg-rose-700"
          >
            <Trash2 className="w-4 h-4" />
            Delete My Data
          </button>
        </div>
      </Card>
    </div>
  );
};
