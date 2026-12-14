import React, { createContext, useCallback, useContext, useId, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X, ChevronLeft, ChevronRight } from 'lucide-react';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  tone: ToastTone;
  message: string;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
}

interface UIFeedbackContextValue {
  notify: (message: string, tone?: ToastTone) => void;
  confirmAction: (opts: ConfirmOptions) => Promise<boolean>;
}

const UIFeedbackContext = createContext<UIFeedbackContextValue | null>(null);

export const UIFeedbackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    opts: ConfirmOptions;
    resolve: (v: boolean) => void;
  } | null>(null);

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const confirmAction = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ opts, resolve });
    });
  }, []);

  const handleConfirmClose = (result: boolean) => {
    if (confirmState) {
      confirmState.resolve(result);
      setConfirmState(null);
    }
  };

  return (
    <UIFeedbackContext.Provider value={{ notify, confirmAction }}>
      {children}

      {/* Toast stack */}
      <div
        aria-live="polite"
        className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg backdrop-blur-md transition-all"
            style={{
              backgroundColor: 'var(--hl-surface)',
              borderColor:
                t.tone === 'error'
                  ? '#ef4444'
                  : t.tone === 'success'
                  ? '#10b981'
                  : 'var(--hl-soft-border)',
              color: 'var(--hl-text)',
            }}
          >
            {t.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
            {t.tone === 'error' && <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />}
            {t.tone === 'info' && <Info className="w-4 h-4 shrink-0" style={{ color: 'var(--hl-accent)' }} />}
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="p-1.5 rounded-lg opacity-60 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Confirmation Modal */}
      {confirmState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-3xl border p-6 shadow-2xl"
            style={{
              backgroundColor: 'var(--hl-surface)',
              borderColor: 'var(--hl-border)',
              color: 'var(--hl-text)',
            }}
          >
            <h3 className="text-lg font-bold">{confirmState.opts.title}</h3>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--hl-text-muted)' }}>
              {confirmState.opts.message}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => handleConfirmClose(false)}
                className="min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors"
                style={{
                  borderColor: 'var(--hl-border)',
                  color: 'var(--hl-text)',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmClose(true)}
                className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: confirmState.opts.destructive
                    ? '#dc2626'
                    : 'var(--hl-primary)',
                }}
              >
                {confirmState.opts.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </UIFeedbackContext.Provider>
  );
};

export function useUIFeedback() {
  const ctx = useContext(UIFeedbackContext);
  if (!ctx) {
    throw new Error('useUIFeedback must be used inside UIFeedbackProvider');
  }
  return ctx;
}

export const ProgressRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  gradient?: boolean;
  label?: string;
  sublabel?: string;
}> = ({
  percent,
  size = 128,
  strokeWidth = 10,
  color = 'var(--hl-accent)',
  gradient = true,
  label,
  sublabel,
}) => {
  const gradId = useId();
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--hl-primary)" />
            <stop offset="55%" stopColor="var(--hl-accent)" />
            <stop offset="100%" stopColor="var(--hl-secondary)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--hl-ring-track)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={gradient ? `url(#${gradId})` : color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span className="font-display font-bold tabular-nums text-xl leading-none">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span className="mt-1 text-[11px] font-medium" style={{ color: 'var(--hl-text-muted)' }}>
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

export const ConcentricWellnessRings: React.FC<{
  waterPct: number;
  exercisePct: number;
  habitsPct: number;
  overallPct: number;
  size?: number;
  inverted?: boolean;
}> = ({ waterPct, exercisePct, habitsPct, overallPct, size = 148, inverted = false }) => {
  const gradWater = useId();
  const gradMove = useId();
  const gradHabits = useId();

  const rings = [
    {
      pct: Math.max(4, Math.min(100, waterPct)),
      r: size * 0.43,
      stroke: 10,
      url: `url(#${gradWater})`,
    },
    {
      pct: Math.max(4, Math.min(100, exercisePct)),
      r: size * 0.33,
      stroke: 10,
      url: `url(#${gradMove})`,
    },
    {
      pct: Math.max(4, Math.min(100, habitsPct)),
      r: size * 0.23,
      stroke: 9,
      url: `url(#${gradHabits})`,
    },
  ];

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradWater} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={inverted ? '#7dd3fc' : 'var(--hl-accent)'} />
            <stop offset="100%" stopColor={inverted ? '#5eead4' : 'var(--hl-secondary)'} />
          </linearGradient>
          <linearGradient id={gradMove} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={inverted ? '#ffffff' : 'var(--hl-primary)'} />
            <stop offset="100%" stopColor={inverted ? '#bae6fd' : 'var(--hl-accent)'} />
          </linearGradient>
          <linearGradient id={gradHabits} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={inverted ? '#6ee7b7' : 'var(--hl-secondary)'} />
            <stop offset="100%" stopColor={inverted ? '#fde68a' : '#10b981'} />
          </linearGradient>
        </defs>
        {rings.map((ring, i) => {
          const circ = 2 * Math.PI * ring.r;
          const offset = circ - (ring.pct / 100) * circ;
          return (
            <g key={i}>
              <circle
                cx={size / 2}
                cy={size / 2}
                r={ring.r}
                fill="none"
                stroke={inverted ? 'rgba(255, 255, 255, 0.22)' : 'var(--hl-ring-track)'}
                strokeWidth={ring.stroke}
                opacity={inverted ? 1 : 0.7}
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={ring.r}
                fill="none"
                stroke={ring.url}
                strokeWidth={ring.stroke}
                strokeDasharray={circ}
                strokeDashoffset={offset}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
              />
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className="font-display font-extrabold tabular-nums text-lg leading-none"
          style={{ color: inverted ? '#ffffff' : undefined }}
        >
          {Math.round(overallPct)}%
        </span>
        <span
          className="text-[10px] font-medium mt-0.5"
          style={{ color: inverted ? 'rgba(255, 255, 255, 0.85)' : 'var(--hl-text-muted)' }}
        >
          Score
        </span>
      </div>
    </div>
  );
};

export const SegmentedMacroRing: React.FC<{
  carbsG: number;
  proteinG: number;
  fatG: number;
  calories: number;
  size?: number;
  strokeWidth?: number;
}> = ({ carbsG, proteinG, fatG, calories, size = 128, strokeWidth = 12 }) => {
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const total = carbsG + proteinG + fatG;
  const gap = total > 0 ? 4 : 0;

  const segments =
    total > 0
      ? [
          { value: carbsG, color: '#f59e0b' },
          { value: proteinG, color: 'var(--hl-accent)' },
          { value: fatG, color: 'var(--hl-secondary)' },
        ]
      : [];

  let cumulative = 0;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--hl-ring-track)"
          strokeWidth={strokeWidth}
        />
        {segments.map((seg, idx) => {
          const rawLen = (seg.value / total) * circumference;
          const drawLen = Math.max(0, rawLen - gap);
          const dashArray = `${drawLen} ${circumference}`;
          const dashOffset = -cumulative;
          cumulative += rawLen;
          if (seg.value <= 0) return null;
          return (
            <circle
              key={idx}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={dashArray}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              className="transition-all duration-500 ease-out"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span className="font-display font-extrabold tabular-nums text-xl leading-none">
          {calories}
        </span>
        <span className="mt-1 text-[11px] font-medium" style={{ color: 'var(--hl-text-muted)' }}>
          kcal est.
        </span>
      </div>
    </div>
  );
};

export const DateRibbon: React.FC<{
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  timezone?: string;
}> = ({ selectedDate, onSelectDate, timezone = 'Asia/Kolkata' }) => {
  const baseDate = new Date(`${selectedDate}T12:00:00Z`);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(baseDate);
    d.setUTCDate(baseDate.getUTCDate() - 3 + i);
    const iso = d.toISOString().slice(0, 10);
    const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(d);
    const dayNum = new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: 'UTC' }).format(d);
    return { iso, weekday, dayNum };
  });

  const shiftWeek = (deltaDays: number) => {
    const d = new Date(baseDate);
    d.setUTCDate(d.getUTCDate() + deltaDays);
    onSelectDate(d.toISOString().slice(0, 10));
  };

  const todayIso = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  return (
    <div
      className="flex items-center gap-1.5 sm:gap-2 rounded-2xl border p-1.5 sm:p-2"
      style={{
        backgroundColor: 'var(--hl-surface)',
        borderColor: 'var(--hl-border)',
      }}
    >
      <button
        type="button"
        onClick={() => shiftWeek(-7)}
        aria-label="Previous week"
        className="min-h-[44px] min-w-[36px] sm:min-w-[40px] flex items-center justify-center rounded-xl transition-colors hover:opacity-80 shrink-0"
        style={{ backgroundColor: 'var(--hl-surface-muted)' }}
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div className="flex-1 grid grid-cols-7 gap-1 sm:gap-1.5 min-w-0">
        {days.map((d) => {
          const active = d.iso === selectedDate;
          const isToday = d.iso === todayIso;
          return (
            <button
              key={d.iso}
              type="button"
              onClick={() => onSelectDate(d.iso)}
              className={`min-h-[48px] rounded-xl px-1 py-1.5 flex flex-col items-center justify-center transition-all ${
                active ? 'text-white shadow-sm' : 'hover:opacity-85'
              }`}
              style={{
                background: active ? 'var(--hl-gradient)' : 'transparent',
                color: active ? '#ffffff' : 'var(--hl-text)',
                border: !active && isToday ? '1px solid var(--hl-soft-border)' : '1px solid transparent',
              }}
            >
              <span
                className="text-[10px] font-medium leading-none"
                style={{ opacity: active ? 0.9 : 0.65 }}
              >
                {d.weekday}
              </span>
              <span className="mt-1 text-xs sm:text-sm font-bold tabular-nums leading-none">
                {d.dayNum}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => shiftWeek(7)}
        aria-label="Next week"
        className="min-h-[44px] min-w-[36px] sm:min-w-[40px] flex items-center justify-center rounded-xl transition-colors hover:opacity-80 shrink-0"
        style={{ backgroundColor: 'var(--hl-surface-muted)' }}
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => (
  <div
    className="flex flex-col items-center justify-center rounded-3xl border border-dashed px-6 py-12 text-center"
    style={{
      borderColor: 'var(--hl-border)',
      backgroundColor: 'var(--hl-surface-muted)',
    }}
  >
    <div
      className="flex h-12 w-12 items-center justify-center rounded-2xl mb-4"
      style={{ backgroundColor: 'var(--hl-soft)', color: 'var(--hl-accent)' }}
    >
      {icon}
    </div>
    <h4 className="text-base font-bold">{title}</h4>
    <p className="mt-1.5 max-w-sm text-sm" style={{ color: 'var(--hl-text-muted)' }}>
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 min-h-[44px] rounded-xl px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        style={{ background: 'var(--hl-gradient)' }}
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const BrandMark: React.FC<{ size?: number; className?: string }> = ({
  size = 34,
  className = '',
}) => {
  const gradId = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--hl-primary)" />
          <stop offset="55%" stopColor="var(--hl-accent)" />
          <stop offset="100%" stopColor="var(--hl-secondary)" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="11" fill={`url(#${gradId})`} />
      <path
        d="M9 21.5h5.2l2.6-6.2 4 11.4 3-7.6 2 2.4H31"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="29.5" cy="12" r="2.2" fill="#ffffff" fillOpacity="0.9" />
    </svg>
  );
};

export const WaterWaveVessel: React.FC<{
  percent: number;
  litresLabel: string;
  size?: number;
}> = ({ percent, litresLabel, size = 148 }) => {
  const clipId = useId();
  const waveGradA = useId();
  const waveGradB = useId();
  const clamped = Math.max(4, Math.min(100, percent));
  const fillY = 128 - (clamped / 100) * 104;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 140 140" className="w-full h-full">
        <defs>
          <clipPath id={clipId}>
            <rect x="18" y="10" width="104" height="120" rx="28" />
          </clipPath>
          <linearGradient id={waveGradA} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--hl-accent)" />
            <stop offset="100%" stopColor="var(--hl-secondary)" />
          </linearGradient>
          <linearGradient id={waveGradB} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--hl-primary)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--hl-accent)" stopOpacity="0.7" />
          </linearGradient>
        </defs>

        <rect
          x="18"
          y="10"
          width="104"
          height="120"
          rx="28"
          fill="var(--hl-surface-muted)"
          stroke="var(--hl-border)"
          strokeWidth="2"
        />

        <g clipPath={`url(#${clipId})`}>
          <g className="hl-wave-anim-slow">
            <path
              d={`M 0 ${fillY + 3} Q 35 ${fillY - 7}, 70 ${fillY + 3} T 140 ${fillY + 3} T 210 ${fillY + 3} T 280 ${fillY + 3} L 280 140 L 0 140 Z`}
              fill={`url(#${waveGradB})`}
            />
          </g>
          <g className="hl-wave-anim">
            <path
              d={`M 0 ${fillY} Q 35 ${fillY + 8}, 70 ${fillY} T 140 ${fillY} T 210 ${fillY} T 280 ${fillY} L 280 140 L 0 140 Z`}
              fill={`url(#${waveGradA})`}
              opacity="0.88"
            />
          </g>
          <circle cx="44" cy={Math.min(116, fillY + 26)} r="2.5" fill="#ffffff" fillOpacity="0.45" />
          <circle cx="90" cy={Math.min(118, fillY + 38)} r="3.5" fill="#ffffff" fillOpacity="0.35" />
          <circle cx="64" cy={Math.min(112, fillY + 18)} r="1.8" fill="#ffffff" fillOpacity="0.55" />
        </g>

        <path
          d="M32 24v46"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeOpacity="0.4"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
        <span className="font-display font-extrabold tabular-nums text-lg leading-none drop-shadow-sm">
          {litresLabel}
        </span>
        <span
          className="mt-1 text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-lg backdrop-blur-sm"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--hl-surface) 82%, transparent)',
            color: 'var(--hl-text)',
          }}
        >
          {Math.round(percent)}% goal
        </span>
      </div>
    </div>
  );
};

export const SleepHorizonArc: React.FC<{
  bedtime: string;
  wakeup: string;
  durationMin: number;
  goalHours: number;
}> = ({ bedtime, wakeup, durationMin, goalHours }) => {
  const arcGrad = useId();
  const hrs = durationMin / 60;
  const pct = Math.max(0.08, Math.min(1, hrs / Math.max(1, goalHours)));
  const r = 74;
  const semiCircumference = Math.PI * r;
  const drawLen = pct * semiCircumference;

  return (
    <div
      className="rounded-2xl border p-4 relative overflow-hidden"
      style={{
        backgroundColor: 'var(--hl-surface-muted)',
        borderColor: 'var(--hl-border)',
      }}
    >
      <svg viewBox="0 0 220 112" className="w-full max-w-[260px] mx-auto block">
        <defs>
          <linearGradient id={arcGrad} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--hl-primary)" />
            <stop offset="55%" stopColor="var(--hl-accent)" />
            <stop offset="100%" stopColor="var(--hl-secondary)" />
          </linearGradient>
        </defs>
        <circle cx="45" cy="24" r="1.4" fill="var(--hl-accent)" opacity="0.55" />
        <circle cx="112" cy="12" r="1.8" fill="var(--hl-secondary)" opacity="0.65" />
        <circle cx="176" cy="28" r="1.4" fill="var(--hl-accent)" opacity="0.5" />

        <line x1="20" y1="92" x2="200" y2="92" stroke="var(--hl-border)" strokeWidth="1.5" strokeDasharray="4 4" />

        <path
          d="M 36 92 A 74 74 0 0 1 184 92"
          fill="none"
          stroke="var(--hl-ring-track)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 36 92 A 74 74 0 0 1 184 92"
          fill="none"
          stroke={`url(#${arcGrad})`}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${drawLen} ${semiCircumference}`}
          className="transition-all duration-500 ease-out"
        />

        <circle cx="36" cy="92" r="7" fill="var(--hl-primary)" />
        <circle cx="184" cy="92" r="7" fill="var(--hl-secondary)" />
      </svg>

      <div className="flex items-center justify-between text-xs font-semibold px-2 -mt-2">
        <div className="tabular-nums">
          <span className="opacity-65 font-normal">Bed: </span>
          {bedtime}
        </div>
        <div className="font-display font-extrabold text-sm tabular-nums" style={{ color: 'var(--hl-accent)' }}>
          {Math.floor(durationMin / 60)}h {durationMin % 60}m
        </div>
        <div className="tabular-nums">
          <span className="opacity-65 font-normal">Wake: </span>
          {wakeup}
        </div>
      </div>
    </div>
  );
};

export const PageBanner: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  metricLabel?: string;
  metricValue?: string;
  actions?: React.ReactNode;
}> = ({ icon, title, subtitle, metricLabel, metricValue, actions }) => (
  <div
    className="hl-banner-mesh rounded-3xl border p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 backdrop-blur-sm"
    style={{ borderColor: 'var(--hl-border)' }}
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
      style={{ background: 'var(--hl-gradient)' }}
    />
    <svg
      aria-hidden="true"
      viewBox="0 0 320 130"
      className="pointer-events-none absolute right-0 top-0 h-full w-80 opacity-[0.18]"
    >
      <circle cx="264" cy="22" r="96" fill="none" stroke="var(--hl-accent)" strokeWidth="1.5" />
      <circle cx="264" cy="22" r="68" fill="none" stroke="var(--hl-secondary)" strokeWidth="1.5" strokeDasharray="6 6" />
      <circle cx="264" cy="22" r="40" fill="none" stroke="var(--hl-primary)" strokeWidth="1.5" />
      <path d="M90 120 Q 150 75, 220 105 T 320 82" fill="none" stroke="var(--hl-accent)" strokeWidth="1.25" />
    </svg>

    <div className="relative z-10 flex items-start sm:items-center gap-4 min-w-0">
      <div
        className="h-12 w-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md"
        style={{ background: 'var(--hl-gradient)' }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight truncate">
          {title}
        </h2>
        <p className="mt-0.5 text-xs sm:text-sm leading-snug" style={{ color: 'var(--hl-text-muted)' }}>
          {subtitle}
        </p>
      </div>
    </div>

    {(metricValue || actions) && (
      <div className="relative z-10 flex flex-wrap items-center gap-3 sm:gap-4 shrink-0 justify-between md:justify-end">
        {metricValue && (
          <div
            className="rounded-2xl border px-4 py-2 md:text-right backdrop-blur-sm"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--hl-soft) 75%, transparent)',
              borderColor: 'var(--hl-soft-border)',
            }}
          >
            {metricLabel && (
              <div className="text-[11px] font-medium" style={{ color: 'var(--hl-text-muted)' }}>
                {metricLabel}
              </div>
            )}
            <div className="font-display text-base sm:text-lg font-extrabold tabular-nums" style={{ color: 'var(--hl-accent)' }}>
              {metricValue}
            </div>
          </div>
        )}
        {actions}
      </div>
    )}
  </div>
);

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}> = ({ children, className = '', interactive = false }) => (
  <div
    className={`hl-card-sculpt rounded-3xl border p-5 md:p-6 backdrop-blur-sm ${interactive ? 'hl-card-hover' : ''} ${className}`}
    style={{
      backgroundColor: 'color-mix(in srgb, var(--hl-surface) 93%, transparent)',
      borderColor: 'var(--hl-border)',
    }}
  >
    {children}
  </div>
);
