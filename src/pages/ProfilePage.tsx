import React, { useState } from 'react';
import { Award, Fingerprint, Save, Trash2, Upload, User } from 'lucide-react';
import { Gender, calculateAgeFromDob } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { getDefaultAvatar } from '../lib/theme';
import { Card, PageBanner, useUIFeedback } from '../components/UI';

export const ProfilePage: React.FC = () => {
  const { user, summary, passkeys, updateProfile, registerPasskey, removePasskey } = useAuth();
  const { notify, confirmAction } = useUIFeedback();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [dob, setDob] = useState(user?.dob || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [gender, setGender] = useState<Gender>(user?.gender || 'male');
  const [profilePic, setProfilePic] = useState(user?.profile_picture || '');
  const [goals, setGoals] = useState(user?.goals!);
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const age = calculateAgeFromDob(dob);
  const avatar = profilePic || getDefaultAvatar(gender, user.theme_preset);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400_000) {
      notify('Please pick an image smaller than 400 KB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setProfilePic(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        full_name: fullName,
        dob,
        mobile,
        gender,
        profile_picture: profilePic,
        goals,
      });
      notify('Profile & fitness goals updated!');
    } catch (err: any) {
      notify(err.message || 'Could not save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPasskey = async () => {
    try {
      await registerPasskey();
      notify('Biometric passkey registered for this device!');
    } catch (err: any) {
      notify(err.message || 'Passkey registration unavailable on this browser.', 'error');
    }
  };

  const handleDeletePasskey = async (id: string) => {
    const ok = await confirmAction({
      title: 'Remove biometric passkey?',
      message: 'You can still sign in anytime with email and password.',
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!ok) return;
    await removePasskey(id);
    notify('Passkey removed.');
  };

  const badges = [
    {
      title: 'First Step Logged',
      earned: (summary?.completionPct || 0) > 0,
      desc: 'Logged activity in your Healthy Life workbook',
    },
    {
      title: 'Hydration Champion',
      earned: (summary?.waterMl || 0) >= (summary?.waterGoalMl || 3000),
      desc: 'Met 100% of daily water target',
    },
    {
      title: '3-Day Consistency',
      earned: (summary?.streakDays || 0) >= 3,
      desc: 'Active 3 days in a row',
    },
    {
      title: 'Sugar-Mindful Day',
      earned: Boolean(summary?.sugarFreeDay),
      desc: 'Zero added sugar recorded today',
    },
  ];

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<User className="w-6 h-6" />}
        title={user.full_name}
        subtitle={`Personal profile, daily wellness targets, biometric passkeys, and earned badges · ${user.timezone}`}
        metricLabel="Today Score"
        metricValue={`${summary?.completionPct || 0}%`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <h2 className="text-xl font-bold mb-4">Personal Profile & Fitness Targets</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={avatar}
                alt={fullName}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-2xl object-cover border"
                style={{ borderColor: 'var(--hl-border)' }}
              />
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-2 cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold" style={{ borderColor: 'var(--hl-border)' }}>
                  <Upload className="w-3.5 h-3.5" />
                  Upload Photo
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                {profilePic && (
                  <button
                    type="button"
                    onClick={() => setProfilePic('')}
                    className="rounded-xl border px-3 py-2 text-xs font-semibold"
                    style={{ borderColor: 'var(--hl-border)' }}
                  >
                    Use Gender Avatar
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Email (Read-only)</label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm opacity-65"
                  style={{ backgroundColor: 'var(--hl-surface-muted)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Date of Birth <span className="tabular-nums opacity-75">({age} yrs)</span>
                </label>
                <input
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Gender</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['male', 'female', 'other'] as Gender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`min-h-[40px] rounded-xl border text-xs font-semibold capitalize ${
                        gender === g ? 'text-white' : ''
                      }`}
                      style={{
                        background: gender === g ? 'var(--hl-gradient)' : 'var(--hl-canvas)',
                        borderColor: gender === g ? 'transparent' : 'var(--hl-border)',
                      }}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t" style={{ borderColor: 'var(--hl-border)' }}>
              <h3 className="text-sm font-bold mb-3">Personal Daily Fitness Goals</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {[
                  ['waterLitres', 'Water (L)', 0.25],
                  ['exerciseMinutes', 'Exercise (min)', 5],
                  ['proteinGrams', 'Protein (g)', 5],
                  ['sleepHours', 'Sleep (hrs)', 0.5],
                  ['fruitServings', 'Fruit Servings', 1],
                  ['vegServings', 'Veg Servings', 1],
                  ['addedSugarLimitGrams', 'Sugar Limit (g)', 5],
                  ['caloriesTarget', 'Calories Target', 50],
                ].map(([key, label, step]) => (
                  <div key={String(key)}>
                    <label className="block font-semibold mb-1">{label}</label>
                    <input
                      type="number"
                      step={String(step)}
                      value={(goals as any)[String(key)]}
                      onChange={(e) =>
                        setGoals((prev) => ({
                          ...prev,
                          [String(key)]: Number(e.target.value),
                        }))
                      }
                      className="w-full min-h-[38px] rounded-xl border px-2.5 text-sm tabular-nums"
                      style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Profile & Goals'}
            </button>
          </form>
        </Card>

        <div className="lg:col-span-5 space-y-6">
          {/* Biometric Passkey Management */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Fingerprint className="w-5 h-5" style={{ color: 'var(--hl-accent)' }} />
                <h3 className="text-base font-bold">Biometric Authentication</h3>
              </div>
              <button
                type="button"
                onClick={handleAddPasskey}
                className="min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--hl-primary)' }}
              >
                + Register Passkey
              </button>
            </div>
            <p className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>
              Use Face ID, Touch ID, or device biometrics via WebAuthn. Passkey credentials stay securely on our auth store and are never written to Excel or Google Sheets.
            </p>
            {passkeys.length === 0 ? (
              <div className="rounded-2xl border p-3 text-xs" style={{ borderColor: 'var(--hl-border)', color: 'var(--hl-text-muted)' }}>
                No passkeys registered yet. Register one above for passwordless biometric login.
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--hl-border)' }}>
                {passkeys.map((pk) => (
                  <div key={pk.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold">{pk.deviceName}</div>
                      <div style={{ color: 'var(--hl-text-muted)' }}>
                        Added {pk.createdAt.slice(0, 10)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePasskey(pk.id)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10"
                      aria-label="Remove passkey"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Achievement Badges */}
          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5" style={{ color: 'var(--hl-secondary)' }} />
              <h3 className="text-base font-bold">Achievement Badges</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {badges.map((b) => (
                <div
                  key={b.title}
                  className="rounded-2xl border p-3.5 text-xs"
                  style={{
                    borderColor: b.earned ? 'var(--hl-soft-border)' : 'var(--hl-border)',
                    backgroundColor: b.earned ? 'var(--hl-soft)' : 'var(--hl-canvas)',
                    opacity: b.earned ? 1 : 0.6,
                  }}
                >
                  <div className="font-bold">{b.title}</div>
                  <div className="mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                    {b.desc}
                  </div>
                  <div className="mt-1.5 font-semibold" style={{ color: b.earned ? 'var(--hl-accent)' : 'var(--hl-text-muted)' }}>
                    {b.earned ? 'Earned' : 'In Progress'}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
