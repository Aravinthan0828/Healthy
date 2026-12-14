import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DashboardSummary,
  NotificationSetting,
  ThemePreset,
  UserProfile,
  formatDateInTz,
} from '../shared/types';
import {
  apiFetch,
  base64UrlToBuffer,
  bufferToBase64Url,
  setMemoryToken,
} from '../lib/api';
import { applyThemeToDocument } from '../lib/theme';

export interface PasskeyInfo {
  id: string;
  deviceName: string;
  createdAt: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  passkeys: PasskeyInfo[];
  loading: boolean;
  selectedDate: string;
  setSelectedDate: (d: string) => void;
  summary: DashboardSummary | null;
  refreshDashboard: () => Promise<void>;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  register: (payload: Record<string, any>) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile> & Record<string, any>) => Promise<void>;
  registerPasskey: (deviceName?: string) => Promise<void>;
  loginWithPasskey: (email?: string) => Promise<void>;
  removePasskey: (id: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  previewTheme: ThemePreset;
  previewDark: boolean;
  setPreviewTheme: (t: ThemePreset) => void;
  setPreviewDark: (d: boolean) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [passkeys, setPasskeys] = useState<PasskeyInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    formatDateInTz(new Date(), 'Asia/Kolkata')
  );
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  const [previewTheme, setPreviewTheme] = useState<ThemePreset>('theme_a');
  const [previewDark, setPreviewDark] = useState<boolean>(false);

  // Sync theme variables whenever user or preview changes
  useEffect(() => {
    const activeTheme = user ? user.theme_preset : previewTheme;
    const activeDark = user ? user.dark_mode : previewDark;
    applyThemeToDocument(activeTheme, activeDark);
  }, [user, previewTheme, previewDark]);

  // Restore cookie session on startup
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await apiFetch<{ user: UserProfile; passkeys: PasskeyInfo[] }>('/api/auth/me');
        if (!mounted) return;
        setUser(res.user);
        setPasskeys(res.passkeys || []);
        setSelectedDate(formatDateInTz(new Date(), res.user.timezone || 'Asia/Kolkata'));
      } catch {
        // Not logged in yet
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const refreshDashboard = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch<{ summary: DashboardSummary }>(
        `/api/dashboard?date=${encodeURIComponent(selectedDate)}`
      );
      setSummary(res.summary);
    } catch {
      // ignore transient error
    }
  }, [user, selectedDate]);

  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard]);

  // Lightweight browser notification scheduler
  useEffect(() => {
    if (!user || !user.privacy.allowLocalReminders) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    let timer: ReturnType<typeof setInterval> | null = null;
    const firedToday = new Set<string>();

    const checkReminders = async () => {
      try {
        const res = await apiFetch<{ records: NotificationSetting[] }>(
          '/api/records/Notifications'
        );
        const now = new Date();
        const tz = user.timezone || 'Asia/Kolkata';
        const hhmm = new Intl.DateTimeFormat('en-GB', {
          timeZone: tz,
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(now);
        const today = formatDateInTz(now, tz);

        for (const r of res.records) {
          if (String(r.enabled) !== 'true') continue;
          const key = `${today}_${r.reminder_key}_${hhmm}`;
          if (firedToday.has(key)) continue;

          const shouldFireHourly =
            r.frequency === 'hourly' && hhmm.endsWith(':00') && hhmm >= '07:00' && hhmm <= '22:00';
          const shouldFireExact = r.time === hhmm;

          if (shouldFireExact || shouldFireHourly) {
            firedToday.add(key);
            new Notification(`Healthy Life — ${r.title}`, {
              body: 'Tap to log your progress in Healthy Life.',
              icon: '/pwa-192x192.png',
            });
          }
        }
      } catch {
        // silent
      }
    };

    timer = setInterval(checkReminders, 45000);
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [user]);

  const login = async (email: string, password: string, rememberMe: boolean) => {
    const res = await apiFetch<{
      token: string;
      user: UserProfile;
      passkeys: PasskeyInfo[];
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember_me: rememberMe }),
    });
    setMemoryToken(res.token);
    setUser(res.user);
    setPasskeys(res.passkeys || []);
    setSelectedDate(formatDateInTz(new Date(), res.user.timezone || 'Asia/Kolkata'));
  };

  const register = async (payload: Record<string, any>) => {
    const res = await apiFetch<{
      token: string;
      user: UserProfile;
      passkeys: PasskeyInfo[];
    }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setMemoryToken(res.token);
    setUser(res.user);
    setPasskeys(res.passkeys || []);
    setSelectedDate(formatDateInTz(new Date(), res.user.timezone || 'Asia/Kolkata'));
  };

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setMemoryToken(null);
    setUser(null);
    setPasskeys([]);
    setSummary(null);
  };

  const updateProfile = async (patch: Partial<UserProfile> & Record<string, any>) => {
    const res = await apiFetch<{ user: UserProfile }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setUser(res.user);
  };

  const registerPasskey = async (deviceName?: string) => {
    if (!window.PublicKeyCredential || !navigator.credentials) {
      throw new Error('Biometric passkeys are not supported in this browser.');
    }
    const opts = await apiFetch<any>('/api/auth/webauthn/register-options', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const publicKey: PublicKeyCredentialCreationOptions = {
      challenge: base64UrlToBuffer(opts.challenge),
      rp: opts.rp,
      user: {
        id: base64UrlToBuffer(opts.user.id),
        name: opts.user.name,
        displayName: opts.user.displayName,
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' },
        { alg: -257, type: 'public-key' },
      ],
      authenticatorSelection: {
        userVerification: 'preferred',
        residentKey: 'preferred',
      },
      timeout: 60000,
    };

    const cred = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential | null;
    if (!cred) throw new Error('Passkey creation cancelled.');
    const response = cred.response as AuthenticatorAttestationResponse;
    const verified = await apiFetch<{ ok: boolean; passkeys: PasskeyInfo[] }>(
      '/api/auth/webauthn/register-verify',
      {
        method: 'POST',
        body: JSON.stringify({
          id: cred.id,
          clientDataJSON: bufferToBase64Url(response.clientDataJSON),
          deviceName: deviceName || navigator.platform || 'Biometric Device',
        }),
      }
    );
    setPasskeys(verified.passkeys || []);
  };

  const loginWithPasskey = async (email?: string) => {
    if (!window.PublicKeyCredential || !navigator.credentials) {
      throw new Error('Biometric authentication is not supported on this device or browser.');
    }
    const opts = await apiFetch<any>('/api/auth/webauthn/login-options', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    const publicKey: PublicKeyCredentialRequestOptions = {
      challenge: base64UrlToBuffer(opts.challenge),
      rpId: opts.rpId,
      allowCredentials: (opts.allowCredentials || []).map((c: any) => ({
        id: base64UrlToBuffer(c.id),
        type: 'public-key',
      })),
      userVerification: 'preferred',
      timeout: 60000,
    };
    const assertion = (await navigator.credentials.get({ publicKey })) as PublicKeyCredential | null;
    if (!assertion) throw new Error('Biometric verification cancelled.');
    const response = assertion.response as AuthenticatorAssertionResponse;
    const res = await apiFetch<{
      token: string;
      user: UserProfile;
      passkeys: PasskeyInfo[];
    }>('/api/auth/webauthn/login-verify', {
      method: 'POST',
      body: JSON.stringify({
        id: assertion.id,
        clientDataJSON: bufferToBase64Url(response.clientDataJSON),
      }),
    });
    setMemoryToken(res.token);
    setUser(res.user);
    setPasskeys(res.passkeys || []);
    setSelectedDate(formatDateInTz(new Date(), res.user.timezone || 'Asia/Kolkata'));
  };

  const removePasskey = async (id: string) => {
    const res = await apiFetch<{ passkeys: PasskeyInfo[] }>(
      `/api/auth/webauthn/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    setPasskeys(res.passkeys || []);
  };

  const deleteAccount = async () => {
    await apiFetch('/api/auth/account', { method: 'DELETE' });
    setMemoryToken(null);
    setUser(null);
    setPasskeys([]);
    setSummary(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        passkeys,
        loading,
        selectedDate,
        setSelectedDate,
        summary,
        refreshDashboard,
        login,
        register,
        logout,
        updateProfile,
        registerPasskey,
        loginWithPasskey,
        removePasskey,
        deleteAccount,
        previewTheme,
        previewDark,
        setPreviewTheme,
        setPreviewDark,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
