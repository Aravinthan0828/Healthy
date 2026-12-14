import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-transform active:scale-[0.98] whitespace-nowrap shrink-0"
        style={{ background: 'var(--hl-gradient)' }}
      >
        <Download className="w-4 h-4" />
        {compact ? 'Install' : 'Install Healthy Life App'}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          style={{
            borderColor: 'var(--hl-border)',
            color: 'var(--hl-text)',
            backgroundColor: 'var(--hl-surface)',
          }}
        >
          <Download className="w-4 h-4" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div
              className="w-full max-w-sm rounded-3xl border p-6 shadow-xl"
              style={{
                backgroundColor: 'var(--hl-surface)',
                borderColor: 'var(--hl-border)',
                color: 'var(--hl-text)',
              }}
            >
              <h3 className="text-lg font-bold">Install on iPhone / iPad</h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--hl-text-muted)' }}>
                1. Tap the <strong>Share</strong> button in the Safari toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-xl py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--hl-primary)' }}
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
