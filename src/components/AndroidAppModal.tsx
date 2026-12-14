import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FolderArchive,
  Smartphone,
  Terminal,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useUIFeedback } from './UI';

const SHARED_PUBLIC_URL =
  'https://ais-pre-qjvngwzvtri3f7y3qt42oi-920069367131.asia-northeast1.run.app';

export const AndroidAppModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { notify } = useUIFeedback();
  const defaultUrl =
    typeof window !== 'undefined' && !window.location.origin.includes('localhost')
      ? window.location.origin
      : SHARED_PUBLIC_URL;
  const [targetUrl, setTargetUrl] = useState(defaultUrl);
  const [copiedCli, setCopiedCli] = useState(false);

  if (!open) return null;

  const cleanUrl = targetUrl.trim() || defaultUrl;
  const pwabuilderUrl = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(cleanUrl)}`;
  const zipDownloadUrl = `/api/android/project.zip?appUrl=${encodeURIComponent(cleanUrl)}`;
  const bubblewrapCmd = `npx @bubblewrap/cli init --manifest=${cleanUrl}/manifest.webmanifest && npx @bubblewrap/cli build`;

  const handleCopyCli = async () => {
    await navigator.clipboard.writeText(bubblewrapCmd);
    setCopiedCli(true);
    notify('Bubblewrap CLI commands copied!');
    setTimeout(() => setCopiedCli(false), 2000);
  };

  const handlePwaInstall = async () => {
    const ok = await install();
    if (ok) {
      notify('Healthy Life installed on your device!');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Download Healthy Life Android App and APK"
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-5"
        style={{
          backgroundColor: 'var(--hl-surface)',
          borderColor: 'var(--hl-border)',
          color: 'var(--hl-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="h-11 w-11 rounded-2xl flex items-center justify-center text-white shrink-0"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold tracking-tight">
                Android App &amp; APK Download
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                Install Healthy Life on Android or generate an installable .apk package.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Android download dialog"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border shrink-0"
            style={{ borderColor: 'var(--hl-border)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* App URL selector */}
        <div
          className="rounded-2xl border p-3.5 space-y-2"
          style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold">App URL for APK Packaging</label>
            <button
              type="button"
              onClick={() => setTargetUrl(SHARED_PUBLIC_URL)}
              className="text-[11px] font-semibold hover:underline"
              style={{ color: 'var(--hl-accent)' }}
            >
              Use Public Shared URL
            </button>
          </div>
          <input
            type="url"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            className="w-full min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-mono"
            style={{ backgroundColor: 'var(--hl-surface)', borderColor: 'var(--hl-border)' }}
          />
        </div>

        {/* 3 Real Download & Install Actions */}
        <div className="space-y-3">
          <div
            className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--hl-soft)', borderColor: 'var(--hl-soft-border)' }}
          >
            <div className="min-w-0">
              <div className="text-sm font-bold">1. Generate Signed .APK (Cloud Packager)</div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                Opens PWABuilder with your app URL ready to download an installable Android .apk.
              </p>
            </div>
            <a
              href={pwabuilderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white shrink-0 whitespace-nowrap"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Get .APK (PWABuilder)
            </a>
          </div>

          <div
            className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--hl-surface-muted)', borderColor: 'var(--hl-border)' }}
          >
            <div className="min-w-0">
              <div className="text-sm font-bold">2. Download Android Studio Project (.zip)</div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                Complete Gradle/Kotlin Android wrapper with launcher icon, WebView &amp; file downloads.
              </p>
            </div>
            <a
              href={zipDownloadUrl}
              download="healthy-life-android-project.zip"
              onClick={() => notify('Downloading Healthy Life Android Studio project (.zip)...')}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold shrink-0 whitespace-nowrap"
              style={{ backgroundColor: 'var(--hl-surface)', borderColor: 'var(--hl-border)' }}
            >
              <FolderArchive className="w-4 h-4" style={{ color: 'var(--hl-secondary)' }} />
              Download .ZIP
            </a>
          </div>

          <div
            className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--hl-surface-muted)', borderColor: 'var(--hl-border)' }}
          >
            <div className="min-w-0">
              <div className="text-sm font-bold">3. Instant Phone Install (No APK File Needed)</div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                {isInstalled
                  ? 'Healthy Life is already installed in standalone app mode.'
                  : isIOS
                  ? 'In Safari: tap Share → Add to Home Screen.'
                  : isInstallable
                  ? 'Your browser supports instant 1-tap home-screen installation.'
                  : 'Open in Android Chrome → tap ⋮ Menu → Install app / Add to Home screen.'}
              </p>
            </div>
            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={handlePwaInstall}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white shrink-0 whitespace-nowrap"
                style={{ backgroundColor: 'var(--hl-primary)' }}
              >
                <Download className="w-4 h-4" />
                Install App Now
              </button>
            )}
          </div>
        </div>

        {/* Bubblewrap CLI */}
        <div
          className="rounded-2xl border p-3.5 space-y-2"
          style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Terminal className="w-3.5 h-3.5" style={{ color: 'var(--hl-accent)' }} />
              Bubblewrap CLI (.apk build command)
            </span>
            <button
              type="button"
              onClick={handleCopyCli}
              className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
              style={{ backgroundColor: 'var(--hl-surface)', borderColor: 'var(--hl-border)' }}
            >
              {copiedCli ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              {copiedCli ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre
            className="overflow-x-auto rounded-xl border px-3 py-2 text-[11px] font-mono"
            style={{ backgroundColor: 'var(--hl-surface)', borderColor: 'var(--hl-border)' }}
          >
            {bubblewrapCmd}
          </pre>
        </div>
      </div>
    </div>
  );
};
