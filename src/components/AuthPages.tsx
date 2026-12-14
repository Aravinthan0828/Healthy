import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Eye,
  EyeOff,
  Fingerprint,
  Moon,
  Palette,
  Sun,
  Upload,
  ArrowRight,
  KeyRound,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Smartphone,
  Utensils,
} from 'lucide-react';
import { Gender, ThemePreset, calculateAgeFromDob } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import {
  THEME_IMAGES,
  THEME_META,
  getDefaultAvatar,
  getSuggestedThemeForGender,
} from '../lib/theme';
import { AndroidAppModal } from './AndroidAppModal';
import { BrandMark, ConcentricWellnessRings, useUIFeedback } from './UI';
import { PWAInstallButton } from './PWAInstallButton';

export type AuthScreen = 'login' | 'register' | 'forgot';

export const AuthPages: React.FC<{
  screen: AuthScreen;
  onNavigate: (s: AuthScreen) => void;
}> = ({ screen, onNavigate }) => {
  const {
    login,
    register,
    loginWithPasskey,
    previewTheme,
    previewDark,
    setPreviewTheme,
    setPreviewDark,
  } = useAuth();
  const { notify } = useUIFeedback();

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);

  // Register state
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [mobile, setMobile] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profilePic, setProfilePic] = useState('');

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [codeIssued, setCodeIssued] = useState<string | null>(null);
  const [androidModalOpen, setAndroidModalOpen] = useState(false);

  const computedAge = calculateAgeFromDob(dob);
  const heroImage = THEME_IMAGES[previewTheme].hero;
  const mealPreviewImage =
    previewTheme === 'theme_a'
      ? THEME_IMAGES[previewTheme].lunch
      : THEME_IMAGES[previewTheme].breakfast;

  const handleGenderChange = (g: Gender) => {
    setGender(g);
    setPreviewTheme(getSuggestedThemeForGender(g));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400_000) {
      notify('Please pick an image smaller than 400 KB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfilePic(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(loginEmail, loginPassword, rememberMe);
      notify('Welcome back to Healthy Life!');
    } catch (err: any) {
      notify(err.message || 'Sign in failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleBiometricLogin = async () => {
    setBusy(true);
    try {
      await loginWithPasskey(loginEmail || undefined);
      notify('Signed in with device biometrics!');
    } catch (err: any) {
      notify(
        err.message || 'Biometric sign-in unavailable. Use email and password.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regPassword !== confirmPassword) {
      notify('Passwords do not match.', 'error');
      return;
    }
    if (regPassword.length < 6) {
      notify('Password must be at least 6 characters.', 'error');
      return;
    }
    setBusy(true);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
      await register({
        full_name: fullName,
        dob,
        mobile,
        gender,
        email: regEmail,
        password: regPassword,
        confirm_password: confirmPassword,
        profile_picture: profilePic || getDefaultAvatar(gender, previewTheme),
        timezone: tz || 'Asia/Kolkata',
      });
      notify('Account created and saved to your Healthy Life workbook!');
    } catch (err: any) {
      notify(err.message || 'Registration failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch<{ ok: boolean; verificationCode?: string; message: string }>(
        '/api/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email: forgotEmail }),
        }
      );
      setCodeIssued(res.verificationCode || 'sent');
      notify(res.message, 'info');
    } catch (err: any) {
      notify(err.message || 'Could not request reset code.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: forgotEmail,
          code: resetCode,
          new_password: newPassword,
        }),
      });
      notify('Password updated! You can now sign in.');
      setCodeIssued(null);
      onNavigate('login');
    } catch (err: any) {
      notify(err.message || 'Reset failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="hl-dashboard-bg min-h-screen flex flex-col"
      style={{
        color: 'var(--hl-text)',
      }}
    >
      {/* Clean 3-Zone Top Bar */}
      <header
        className="sticky top-0 z-20 flex items-center justify-between gap-4 sm:gap-8 px-4 sm:px-8 h-14 sm:h-16 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--hl-surface) 90%, transparent)',
          borderColor: 'var(--hl-border)',
        }}
      >
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="flex items-center gap-2.5 font-display text-lg sm:text-xl font-extrabold tracking-tight whitespace-nowrap shrink-0"
        >
          <BrandMark size={30} />
          <span>Healthy Life</span>
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium" style={{ color: 'var(--hl-text-muted)' }}>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:opacity-100 ${
              screen === 'login' ? 'font-semibold underline underline-offset-4' : 'opacity-80'
            }`}
            style={{ color: screen === 'login' ? 'var(--hl-accent)' : undefined }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:opacity-100 ${
              screen === 'register' ? 'font-semibold underline underline-offset-4' : 'opacity-80'
            }`}
            style={{ color: screen === 'register' ? 'var(--hl-accent)' : undefined }}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => onNavigate('forgot')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:opacity-100 ${
              screen === 'forgot' ? 'font-semibold underline underline-offset-4' : 'opacity-80'
            }`}
            style={{ color: screen === 'forgot' ? 'var(--hl-accent)' : undefined }}
          >
            Reset Password
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(screen === 'register' ? 'login' : 'register')}
            className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-opacity hover:opacity-95"
            style={{ background: 'var(--hl-gradient)' }}
          >
            {screen === 'register' ? 'Sign In' : 'Get Started'}
          </button>
        </div>
      </header>

      {/* Main Split Showcase */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Form Card First on Mobile for Instant Action, Right on Desktop */}
        <section
          className="order-1 lg:order-2 lg:col-span-6 relative overflow-hidden rounded-3xl border p-5 sm:p-8 flex flex-col justify-center backdrop-blur-sm hl-card-sculpt"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--hl-surface) 93%, transparent)',
            borderColor: 'var(--hl-border)',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
            style={{ background: 'var(--hl-gradient)' }}
          />
          {/* Mobile quick segmented switch */}
          <div
            className="md:hidden grid grid-cols-2 gap-1.5 p-1 rounded-2xl mb-5"
            style={{ backgroundColor: 'var(--hl-surface-muted)' }}
          >
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className={`min-h-[42px] rounded-xl text-xs font-semibold transition-all ${
                screen === 'login' ? 'text-white shadow-sm' : ''
              }`}
              style={{
                background: screen === 'login' ? 'var(--hl-gradient)' : 'transparent',
                color: screen === 'login' ? '#ffffff' : 'var(--hl-text-muted)',
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className={`min-h-[42px] rounded-xl text-xs font-semibold transition-all ${
                screen === 'register' ? 'text-white shadow-sm' : ''
              }`}
              style={{
                background: screen === 'register' ? 'var(--hl-gradient)' : 'transparent',
                color: screen === 'register' ? '#ffffff' : 'var(--hl-text-muted)',
              }}
            >
              Create Account
            </button>
          </div>

          <motion.div
            key={screen}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {screen === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-5">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Welcome back</h2>
                  <p className="mt-1.5 text-sm" style={{ color: 'var(--hl-text-muted)' }}>
                    Sign in to access your daily fitness dashboard, Excel workbook, and Google Sheets sync.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Email Address</label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--hl-canvas)',
                        borderColor: 'var(--hl-border)',
                        color: 'var(--hl-text)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-1.5">Password</label>
                    <div className="relative">
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 pr-12 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--hl-canvas)',
                          borderColor: 'var(--hl-border)',
                          color: 'var(--hl-text)',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg opacity-70 hover:opacity-100"
                        aria-label="Toggle password visibility"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <label className="inline-flex items-center gap-2 cursor-pointer min-h-[40px]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded"
                      />
                      <span>Remember me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => onNavigate('forgot')}
                      className="font-semibold hover:underline min-h-[40px] px-1"
                      style={{ color: 'var(--hl-accent)' }}
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
                    style={{ background: 'var(--hl-gradient)' }}
                  >
                    <span>{busy ? 'Signing in...' : 'Sign In'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleBiometricLogin}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold transition-colors hover:opacity-90"
                    style={{
                      borderColor: 'var(--hl-border)',
                      backgroundColor: 'var(--hl-surface-muted)',
                    }}
                  >
                    <Fingerprint className="w-4 h-4" style={{ color: 'var(--hl-accent)' }} />
                    <span>Sign in with Biometric Passkey</span>
                  </button>
                </div>

                <p className="text-center text-sm" style={{ color: 'var(--hl-text-muted)' }}>
                  New to Healthy Life?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="font-semibold hover:underline"
                    style={{ color: 'var(--hl-accent)' }}
                  >
                    Create your account
                  </button>
                </p>
              </form>
            )}

            {screen === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">Create your Healthy Life account</h2>
                  <p className="mt-1 text-sm" style={{ color: 'var(--hl-text-muted)' }}>
                    Your theme and wellness visuals adapt automatically to your preference.
                  </p>
                </div>

                {/* Optional Profile Picture */}
                <div className="flex flex-wrap items-center gap-4">
                  <img
                    src={profilePic || getDefaultAvatar(gender, previewTheme)}
                    alt="Profile preview"
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 rounded-2xl object-cover border shrink-0"
                    style={{ borderColor: 'var(--hl-border)' }}
                  />
                  <div className="flex-1 min-w-[180px]">
                    <label
                      className="inline-flex items-center gap-2 cursor-pointer min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold hover:opacity-90"
                      style={{ borderColor: 'var(--hl-border)' }}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Profile Photo (Optional)</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    <p className="mt-1 text-xs" style={{ color: 'var(--hl-text-muted)' }}>
                      Default avatar adapts to your selected gender & theme.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Arjun Kumar / Priya Sharma"
                      className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm"
                      style={{
                        backgroundColor: 'var(--hl-canvas)',
                        borderColor: 'var(--hl-border)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Date of Birth * {dob && <span className="tabular-nums opacity-75">({computedAge} yrs)</span>}
                    </label>
                    <input
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm"
                      style={{
                        backgroundColor: 'var(--hl-canvas)',
                        borderColor: 'var(--hl-border)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm"
                      style={{
                        backgroundColor: 'var(--hl-canvas)',
                        borderColor: 'var(--hl-border)',
                      }}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">
                      Gender * (suggests {THEME_META[getSuggestedThemeForGender(gender)].name})
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['male', 'female', 'other'] as Gender[]).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => handleGenderChange(g)}
                          className={`min-h-[44px] rounded-xl border text-xs font-semibold capitalize transition-all ${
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

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm"
                      style={{
                        backgroundColor: 'var(--hl-canvas)',
                        borderColor: 'var(--hl-border)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Password *</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm"
                      style={{
                        backgroundColor: 'var(--hl-canvas)',
                        borderColor: 'var(--hl-border)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Confirm Password *</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full min-h-[44px] rounded-xl border px-3 py-2 text-sm"
                      style={{
                        backgroundColor: 'var(--hl-canvas)',
                        borderColor: 'var(--hl-border)',
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[46px] rounded-xl px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
                  style={{ background: 'var(--hl-gradient)' }}
                >
                  {busy ? 'Creating Account...' : 'Create Healthy Life Account'}
                </button>

                <p className="text-center text-sm" style={{ color: 'var(--hl-text-muted)' }}>
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="font-semibold hover:underline"
                    style={{ color: 'var(--hl-accent)' }}
                  >
                    Sign in here
                  </button>
                </p>
              </form>
            )}

            {screen === 'forgot' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                    <KeyRound className="w-5 h-5" style={{ color: 'var(--hl-accent)' }} />
                    Reset your password
                  </h2>
                  <p className="mt-1 text-sm" style={{ color: 'var(--hl-text-muted)' }}>
                    Enter your registered email to receive a 6-digit verification code.
                  </p>
                </div>

                {!codeIssued ? (
                  <form onSubmit={handleRequestReset} className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold mb-1.5">Email Address</label>
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-sm"
                        style={{
                          backgroundColor: 'var(--hl-canvas)',
                          borderColor: 'var(--hl-border)',
                        }}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full min-h-[46px] rounded-xl px-5 py-3 text-sm font-semibold text-white"
                      style={{ background: 'var(--hl-gradient)' }}
                    >
                      {busy ? 'Generating Code...' : 'Send Verification Code'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword} className="space-y-4">
                    {codeIssued !== 'sent' && (
                      <div
                        className="rounded-2xl border p-3.5 text-xs flex items-center gap-2"
                        style={{
                          backgroundColor: 'var(--hl-soft)',
                          borderColor: 'var(--hl-soft-border)',
                        }}
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--hl-accent)' }} />
                        <span>
                          Verification code: <strong className="font-mono text-sm">{codeIssued}</strong>
                        </span>
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-semibold mb-1">6-Digit Code</label>
                      <input
                        type="text"
                        required
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                        placeholder="Enter 6-digit code"
                        className="w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-sm font-mono"
                        style={{
                          backgroundColor: 'var(--hl-canvas)',
                          borderColor: 'var(--hl-border)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold mb-1">New Password</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-sm"
                        style={{
                          backgroundColor: 'var(--hl-canvas)',
                          borderColor: 'var(--hl-border)',
                        }}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full min-h-[46px] rounded-xl px-5 py-3 text-sm font-semibold text-white"
                      style={{ background: 'var(--hl-gradient)' }}
                    >
                      {busy ? 'Updating...' : 'Update Password'}
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCodeIssued(null);
                    onNavigate('login');
                  }}
                  className="text-sm font-semibold hover:underline min-h-[40px]"
                  style={{ color: 'var(--hl-accent)' }}
                >
                  Back to Sign In
                </button>
              </div>
            )}
          </motion.div>
        </section>

        {/* Left Editorial Hero & Interactive Wellness Showcase */}
        <section
          className="order-2 lg:order-1 lg:col-span-6 flex flex-col justify-between rounded-3xl border overflow-hidden backdrop-blur-sm hl-card-sculpt"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--hl-surface) 93%, transparent)',
            borderColor: 'var(--hl-border)',
          }}
        >
          <div className="relative h-64 sm:h-80 lg:min-h-[340px] lg:flex-1 overflow-hidden">
            <img
              src={heroImage}
              alt="Healthy Life personal wellness showcase"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center transition-all duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
            <div className="absolute bottom-5 left-5 right-5 sm:bottom-6 sm:left-6 sm:right-6 text-white">
              <p className="text-xs font-medium text-white/85">
                Personal Fitness · Indian Nutrition · Excel &amp; Google Sheets Sync
              </p>
              <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold leading-tight text-balance">
                Your Health. Your Habits. Your Better Tomorrow.
              </h1>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5 hl-banner-mesh">
            {/* Theme & Mode Live Preview Controls (placed in workspace, not header) */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  <Palette className="w-4 h-4" style={{ color: 'var(--hl-accent)' }} />
                  Interactive Theme Preview
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                  Try Theme A, Theme B, or Dark Mode live before signing in.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['theme_a', 'theme_b'] as ThemePreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPreviewTheme(preset)}
                    className={`min-h-[38px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 ${
                      previewTheme === preset ? 'text-white shadow-sm' : ''
                    }`}
                    style={{
                      background:
                        previewTheme === preset ? 'var(--hl-gradient)' : 'var(--hl-surface-muted)',
                      borderColor:
                        previewTheme === preset ? 'transparent' : 'var(--hl-border)',
                    }}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/50"
                      style={{
                        background:
                          preset === 'theme_a'
                            ? 'linear-gradient(135deg, #2563eb, #0d9488)'
                            : 'linear-gradient(135deg, #7c3aed, #db2777)',
                      }}
                    />
                    {preset === 'theme_a' ? 'Navy / Teal' : 'Pink / Purple'}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPreviewDark(!previewDark)}
                  aria-label="Toggle Light or Dark mode"
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  style={{
                    borderColor: 'var(--hl-border)',
                    backgroundColor: 'var(--hl-surface-muted)',
                  }}
                >
                  {previewDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  {previewDark ? 'Light' : 'Dark'}
                </button>
              </div>
            </div>

            {/* Expressive Wellness Snapshot Row */}
            <div
              className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-4 pt-4 border-t items-center"
              style={{ borderColor: 'var(--hl-border)' }}
            >
              <div className="sm:col-span-7 flex items-center gap-4">
                <ConcentricWellnessRings
                  waterPct={82}
                  exercisePct={90}
                  habitsPct={80}
                  overallPct={84}
                  size={122}
                />
                <div className="space-y-2 text-xs min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--hl-soft)' }}>
                      <Droplets className="w-3.5 h-3.5" style={{ color: 'var(--hl-accent)' }} />
                    </span>
                    <span className="font-semibold tabular-nums">Hydration · 2.5 L</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--hl-soft)' }}>
                      <Dumbbell className="w-3.5 h-3.5" style={{ color: 'var(--hl-primary)' }} />
                    </span>
                    <span className="font-semibold tabular-nums">Workout · 45 min</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--hl-soft)' }}>
                      <Utensils className="w-3.5 h-3.5" style={{ color: 'var(--hl-secondary)' }} />
                    </span>
                    <span className="font-semibold tabular-nums">Habits · 12 / 15</span>
                  </div>
                </div>
              </div>

              <div
                className="sm:col-span-5 flex items-center gap-3 rounded-2xl border p-2.5"
                style={{
                  backgroundColor: 'var(--hl-surface-muted)',
                  borderColor: 'var(--hl-border)',
                }}
              >
                <img
                  src={mealPreviewImage}
                  alt="Healthy Indian meal spotlight"
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">Indian Nutrition</div>
                  <div className="text-[11px] leading-snug mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                    Veg &amp; non-veg meals, macro rings &amp; 10-sheet sync.
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t text-xs" style={{ borderColor: 'var(--hl-border)', color: 'var(--hl-text-muted)' }}>
              <span>10 Worksheets · 15 Daily Habits · 11 Custom Reminders</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAndroidModalOpen(true)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
                  style={{ background: 'var(--hl-gradient)' }}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Android APK
                </button>
                <PWAInstallButton compact />
              </div>
            </div>
          </div>
        </section>
      </main>

      <AndroidAppModal open={androidModalOpen} onClose={() => setAndroidModalOpen(false)} />
    </div>
  );
};
