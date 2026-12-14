import React, { useEffect, useState } from 'react';
import { Heart, Sparkles, Sun, Check } from 'lucide-react';
import { DAILY_MOTIVATIONS, formatDateInTz } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { THEME_IMAGES } from '../lib/theme';

export const DailyWelcomeModal: React.FC = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const tz = user?.timezone || 'Asia/Kolkata';
  const todayStr = formatDateInTz(new Date(), tz);
  const storageKey = user ? `hl_welcome_ack_${user.user_id}_${todayStr}` : '';

  useEffect(() => {
    if (!user) {
      setOpen(false);
      return;
    }
    const alreadyAck = localStorage.getItem(storageKey);
    if (!alreadyAck) {
      setOpen(true);
    }
  }, [user, storageKey]);

  if (!user || !open) return null;

  const dayIndex =
    Math.abs(
      todayStr
        .split('')
        .reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
    ) % DAILY_MOTIVATIONS.length;
  const msg = DAILY_MOTIVATIONS[dayIndex];

  const readableDate = new Intl.DateTimeFormat('en-IN', {
    timeZone: tz,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const firstName = user.full_name.split(' ')[0] || user.full_name;
  const heroImg = THEME_IMAGES[user.theme_preset].hero;

  const acknowledge = () => {
    localStorage.setItem(storageKey, 'acknowledged');
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg overflow-hidden rounded-3xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--hl-surface)',
          borderColor: 'var(--hl-border)',
          color: 'var(--hl-text)',
        }}
      >
        <div className="relative h-40 w-full overflow-hidden">
          <img
            src={heroImg}
            alt="Healthy Life morning wellness"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
          <div className="absolute bottom-4 left-6 right-6 text-white">
            <div className="flex items-center gap-2 text-xs font-medium text-white/85">
              <Sun className="w-3.5 h-3.5" />
              <span>{readableDate}</span>
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">
              Good Morning, {firstName}!
            </h2>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-base font-semibold leading-snug" style={{ color: 'var(--hl-accent)' }}>
            Today is another opportunity to become healthier and stronger.
          </p>

          <p className="text-sm leading-relaxed" style={{ color: 'var(--hl-text)' }}>
            {msg.quote}
          </p>

          <p className="text-sm leading-relaxed" style={{ color: 'var(--hl-text-muted)' }}>
            {msg.reminder}
          </p>

          <div
            className="rounded-2xl border p-4 text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--hl-soft)',
              borderColor: 'var(--hl-soft-border)',
            }}
          >
            <div className="flex items-center gap-2 font-semibold mb-1" style={{ color: 'var(--hl-primary)' }}>
              <Heart className="w-4 h-4" />
              <span>For You & Your Family</span>
            </div>
            <p style={{ color: 'var(--hl-text)' }}>{msg.familyNote}</p>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--hl-text-muted)' }}>
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--hl-secondary)' }} />
              {msg.goalTip}
            </span>
            <button
              type="button"
              onClick={acknowledge}
              className="inline-flex items-center gap-2 min-h-[44px] rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform active:scale-[0.98]"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <Check className="w-4 h-4" />
              Let&apos;s Start Today
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
