import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  WORKSHEET_NAMES,
  WorksheetName,
  DEFAULT_GOALS,
  DEFAULT_PRIVACY,
  PREDEFINED_HABITS,
  PREDEFINED_REMINDERS,
  calculateAgeFromDob,
  calculateSleepMinutes,
  formatDateInTz,
  DashboardSummary,
} from './src/shared/types.ts';
import {
  getWorksheetRows,
  getUserRows,
  insertRow,
  insertManyRows,
  updateUserRow,
  deleteUserRow,
  deleteAllUserData,
  serializeUserProfile,
  buildUserExcelBuffer,
  importUserExcelBuffer,
  StoredUserRow,
} from './server/excelDb.ts';
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
  createResetCode,
  verifyAndConsumeResetCode,
  getUserPasskeys,
  getPasskeysByEmail,
  getPasskeysByCredentialIds,
  findPasskeyById,
  verifyBiometricPinForEmail,
  saveUserPasskey,
  deleteUserPasskey,
  deleteAllPasskeysForUser,
  issueWebAuthnChallenge,
  consumeWebAuthnChallenge,
  parseCookies,
} from './server/auth.ts';
import { GOOGLE_APPS_SCRIPT_CODE } from './server/appsScriptTemplate.ts';
import { buildAndroidProjectZip } from './server/androidProjectZip.ts';
import {
  getPublicVapidKey,
  getUserPushSubscriptions,
  saveUserPushSubscription,
  removeUserPushSubscription,
  sendTestPushToUser,
  getRemotePushSubscriptionByEndpoint,
  saveRemotePushSubscription,
  syncRemotePushSubscription,
  removeRemotePushSubscription,
  sendTestRemotePush,
  startPushScheduler,
} from './server/pushService.ts';

interface AuthedRequest extends Request {
  auth?: {
    userId: string;
    email: string;
  };
}

const MUTABLE_SHEETS = new Set<WorksheetName>(
  WORKSHEET_NAMES.filter((s) => s !== 'Users')
);

function setSessionCookie(res: Response, token: string, req?: Request) {
  const maxAge = 30 * 60; // 30 minutes
  const isHttps = Boolean(
    req && (req.secure || String(req.headers['x-forwarded-proto'] || '').includes('https'))
  );
  const attrs = isHttps
    ? `Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAge}`
    : `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
  res.setHeader('Set-Cookie', `hl_session=${encodeURIComponent(token)}; ${attrs}`);
}

function clearSessionCookie(res: Response, req?: Request) {
  const isHttps = Boolean(
    req && (req.secure || String(req.headers['x-forwarded-proto'] || '').includes('https'))
  );
  const attrs = isHttps
    ? 'Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0'
    : 'Path=/; HttpOnly; SameSite=Lax; Max-Age=0';
  res.setHeader('Set-Cookie', `hl_session=; ${attrs}`);
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.hl_session) {
    return cookies.hl_session;
  }
  return null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractToken(req);
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or authentication required. Please sign in.' });
    return;
  }
  req.auth = { userId: payload.userId, email: payload.email };
  // Sliding 30-minute session renewal when less than 25 minutes remain
  if (payload.exp - Date.now() < 25 * 60 * 1000) {
    const refreshed = createSessionToken(payload.userId, payload.email, true);
    setSessionCookie(res, refreshed, req);
    res.setHeader('X-Refreshed-Token', refreshed);
  }
  next();
}

function findUserById(userId: string): StoredUserRow | undefined {
  return getWorksheetRows('Users').find(
    (u) => String(u.user_id) === String(userId)
  ) as StoredUserRow | undefined;
}

function findUserByEmail(email: string): StoredUserRow | undefined {
  const normalized = email.trim().toLowerCase();
  return getWorksheetRows('Users').find(
    (u) => String(u.email).trim().toLowerCase() === normalized
  ) as StoredUserRow | undefined;
}

function sanitizeString(val: unknown, maxLen = 500): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function sanitizeNumber(val: unknown, fallback = 0, min = 0, max = 100000): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function validatePasswordStrength(password: string): string | null {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter (A-Z).';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter (a-z).';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number (0-9).';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special character (e.g., !@#$%).';
  }
  return null;
}

function countDigits(str: string): number {
  return String(str || '').replace(/\D/g, '').length;
}

const AVATARS_DIR = path.resolve(process.cwd(), 'data', 'avatars');

function saveProfilePictureAsset(userId: string, rawPic: string): string {
  const trimmed = sanitizeString(rawPic, 600000);
  if (!trimmed) return '';
  const match = /^data:image\/(png|jpe?g|webp|gif);base64,([A-Za-z0-9+/=]+)$/i.exec(trimmed);
  if (!match) {
    // Normal path or short URL — keep if fits inside Excel cell limit
    return trimmed.slice(0, 2000);
  }
  const rawExt = match[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
  const buf = Buffer.from(match[2], 'base64');
  if (!fs.existsSync(AVATARS_DIR)) {
    fs.mkdirSync(AVATARS_DIR, { recursive: true });
  }
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  const fileName = `${safeUser}.${ext}`;
  fs.writeFileSync(path.join(AVATARS_DIR, fileName), buf);
  return `/api/avatars/${fileName}?v=${Date.now()}`;
}

function removeUserAvatarFiles(userId: string) {
  if (!fs.existsSync(AVATARS_DIR)) return;
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  for (const ext of ['png', 'jpg', 'webp', 'gif']) {
    const p = path.join(AVATARS_DIR, `${safeUser}.${ext}`);
    if (fs.existsSync(p)) {
      fs.unlinkSync(p);
    }
  }
}

const DEFAULT_APPS_SCRIPT_URL =
  process.env.GOOGLE_APPS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbzpnN_DC0qa9E-rifacBddElzR3OjAq9KLKnwzz3E1cdHyL1YdvGjmQehDGAtDMFq7V/exec';

const appsScriptSecrets = new Map<string, string>();

function isValidAppsScriptUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'script.google.com' ||
        parsed.hostname === 'script.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

function sanitizeRowForGoogleSheet(row: Record<string, any>) {
  const { password_hash: _omit, password: _omit2, ...safe } = row;
  if (typeof safe.profile_picture === 'string' && safe.profile_picture.length > 40000) {
    safe.profile_picture = '[uploaded-avatar]';
  }
  return safe;
}

function getAllUserSheetsForSync(userId: string): Record<string, any[]> {
  const sheets: Record<string, any[]> = {};
  for (const name of WORKSHEET_NAMES) {
    sheets[name] = getUserRows(name, userId).map((row) =>
      name === 'Users' ? sanitizeRowForGoogleSheet(row) : row
    );
  }
  return sheets;
}

function mirrorToAppsScript(
  userId: string,
  payload: Record<string, any>
) {
  const userRow = findUserById(userId);
  const url = userRow?.apps_script_url || DEFAULT_APPS_SCRIPT_URL;
  if (!url || !isValidAppsScriptUrl(url)) return;
  const secret = appsScriptSecrets.get(userId) || '';
  fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      userId,
      secret,
    }),
  }).catch(() => {
    // Non-blocking background mirror; local Excel workbook remains source of truth
  });
}

function computeDashboardForDate(userId: string, date: string, userRow: StoredUserRow): DashboardSummary {
  const profile = serializeUserProfile(userRow);
  const goals = profile.goals;

  const waterRows = getUserRows('Water_Tracking', userId).filter((r) => r.date === date);
  const exerciseRows = getUserRows('Exercise_Tracking', userId).filter((r) => r.date === date);
  const foodRows = getUserRows('Food_Tracking', userId).filter((r) => r.date === date);
  const sleepRows = getUserRows('Sleep_Tracking', userId).filter((r) => r.date === date);
  const habitDefs = getUserRows('Custom_Habits', userId).filter(
    (h) => String(h.active) !== 'false'
  );
  const activityRows = getUserRows('Daily_Activities', userId).filter(
    (r) => r.date === date && r.type === 'habit'
  );
  const bodyRows = getUserRows('Body_Tracking', userId).sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );

  const waterMl = waterRows.reduce((s, r) => s + Number(r.amount_ml || 0), 0);
  const waterGoalMl = Math.round((goals.waterLitres || 3) * 1000);
  const exerciseMin = exerciseRows.reduce((s, r) => s + Number(r.duration_min || 0), 0);
  const caloriesBurned = exerciseRows.reduce((s, r) => s + Number(r.calories_est || 0), 0);

  const caloriesIn = foodRows.reduce((s, r) => s + Number(r.calories || 0), 0);
  const proteinG = foodRows.reduce((s, r) => s + Number(r.protein_g || 0), 0);
  const carbsG = foodRows.reduce((s, r) => s + Number(r.carbs_g || 0), 0);
  const fatG = foodRows.reduce((s, r) => s + Number(r.fat_g || 0), 0);
  const fibreG = foodRows.reduce((s, r) => s + Number(r.fibre_g || 0), 0);
  const fruitServings = foodRows.reduce((s, r) => s + Number(r.fruit_servings || 0), 0);
  const vegServings = foodRows.reduce((s, r) => s + Number(r.veg_servings || 0), 0);
  const addedSugarG = foodRows.reduce((s, r) => s + Number(r.added_sugar_g || 0), 0);
  const naturalSugarG = foodRows.reduce((s, r) => s + Number(r.natural_sugar_g || 0), 0);

  const sleepMin = sleepRows.reduce((s, r) => s + Number(r.duration_min || 0), 0);

  const mealsStatus = {
    breakfast: foodRows.some((r) => r.meal_type === 'Breakfast'),
    lunch: foodRows.some((r) => r.meal_type === 'Lunch'),
    dinner: foodRows.some((r) => r.meal_type === 'Dinner'),
  };

  const completedHabitIds = new Set(
    activityRows
      .filter((a) => String(a.completed) === 'true' || a.completed === true)
      .map((a) => String(a.ref_id))
  );
  const habitsTotal = habitDefs.length;
  const habitsDone = habitDefs.filter((h) => completedHabitIds.has(String(h.id))).length;

  const sugarFreeFlag = getUserRows('Daily_Activities', userId).some(
    (r) =>
      r.date === date &&
      r.type === 'sugar_free' &&
      (String(r.completed) === 'true' || r.completed === true)
  );
  const sugarFreeDay = addedSugarG === 0 && (sugarFreeFlag || foodRows.length > 0);

  // Weighted daily completion percentage
  const waterScore = Math.min(1, waterMl / Math.max(1, waterGoalMl));
  const exerciseScore = Math.min(1, exerciseMin / Math.max(1, goals.exerciseMinutes));
  const proteinScore = Math.min(1, proteinG / Math.max(1, goals.proteinGrams));
  const produceScore = Math.min(
    1,
    (fruitServings + vegServings) / Math.max(1, goals.fruitServings + goals.vegServings)
  );
  const sleepScore = Math.min(1, sleepMin / Math.max(1, goals.sleepHours * 60));
  const habitScore = habitsTotal > 0 ? habitsDone / habitsTotal : 0;
  const mealScore =
    ((mealsStatus.breakfast ? 1 : 0) +
      (mealsStatus.lunch ? 1 : 0) +
      (mealsStatus.dinner ? 1 : 0)) /
    3;
  const sugarScore =
    addedSugarG <= goals.addedSugarLimitGrams
      ? 1
      : Math.max(0, 1 - (addedSugarG - goals.addedSugarLimitGrams) / 50);

  const completionPct = Math.round(
    (waterScore * 0.15 +
      exerciseScore * 0.18 +
      proteinScore * 0.12 +
      produceScore * 0.12 +
      sleepScore * 0.13 +
      habitScore * 0.15 +
      mealScore * 0.1 +
      sugarScore * 0.05) *
      100
  );

  // Compute streak days looking backwards from date
  const allActiveDates = new Set<string>();
  for (const sheet of ['Water_Tracking', 'Exercise_Tracking', 'Food_Tracking', 'Sleep_Tracking', 'Daily_Activities'] as WorksheetName[]) {
    for (const r of getUserRows(sheet, userId)) {
      if (r.date) allActiveDates.add(String(r.date));
    }
  }
  let streakDays = 0;
  const cursor = new Date(`${date}T12:00:00Z`);
  for (let i = 0; i < 60; i++) {
    const iso = cursor.toISOString().slice(0, 10);
    if (allActiveDates.has(iso)) {
      streakDays++;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else if (i === 0) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else {
      break;
    }
  }

  // Weekly challenge: days in past 7 days with any activity
  let weeklyActive = 0;
  const wCursor = new Date(`${date}T12:00:00Z`);
  for (let i = 0; i < 7; i++) {
    const iso = wCursor.toISOString().slice(0, 10);
    if (allActiveDates.has(iso)) weeklyActive++;
    wCursor.setUTCDate(wCursor.getUTCDate() - 1);
  }

  const latestWeightKg =
    bodyRows.length > 0 && Number(bodyRows[0].weight_kg) > 0
      ? Number(bodyRows[0].weight_kg)
      : null;

  return {
    date,
    completionPct,
    waterMl,
    waterGoalMl,
    exerciseMin,
    exerciseGoalMin: goals.exerciseMinutes,
    caloriesIn: Math.round(caloriesIn),
    caloriesBurned: Math.round(caloriesBurned),
    proteinG: Math.round(proteinG * 10) / 10,
    carbsG: Math.round(carbsG * 10) / 10,
    fatG: Math.round(fatG * 10) / 10,
    fibreG: Math.round(fibreG * 10) / 10,
    fruitServings: Math.round(fruitServings * 10) / 10,
    vegServings: Math.round(vegServings * 10) / 10,
    sleepMin,
    addedSugarG: Math.round(addedSugarG * 10) / 10,
    naturalSugarG: Math.round(naturalSugarG * 10) / 10,
    sugarFreeDay,
    mealsStatus,
    habitsDone,
    habitsTotal,
    latestWeightKg,
    streakDays,
    weeklyChallengeProgress: Math.round((weeklyActive / 7) * 100),
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));
  startPushScheduler();

  app.use(['/api/push', '/api/health'], (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'Healthy Life API' });
  });

  app.get('/api/avatars/:file', (req, res) => {
    const file = String(req.params.file || '');
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|webp|gif)$/.test(file)) {
      res.status(404).end();
      return;
    }
    const fullPath = path.join(AVATARS_DIR, file);
    if (!fs.existsSync(fullPath)) {
      res.status(404).end();
      return;
    }
    res.sendFile(fullPath);
  });

  // ── AUTH ROUTES ────────────────────────────────────────────────────────────
  app.post('/api/auth/register', async (req, res) => {
    try {
      const full_name = sanitizeString(req.body.full_name, 100);
      const dob = sanitizeString(req.body.dob, 20);
      const mobile = sanitizeString(req.body.mobile, 25);
      const gender = (['male', 'female', 'other'].includes(req.body.gender)
        ? req.body.gender
        : 'other') as 'male' | 'female' | 'other';
      const email = sanitizeString(req.body.email, 120).toLowerCase();
      const password = String(req.body.password || '');
      const confirmPassword = String(req.body.confirm_password || '');
      const rawProfilePic = sanitizeString(req.body.profile_picture, 600000);
      const timezone = sanitizeString(req.body.timezone || 'Asia/Kolkata', 60) || 'Asia/Kolkata';

      if (!full_name || !dob || !mobile || !email || !password) {
        res.status(400).json({ error: 'All required registration fields must be filled.' });
        return;
      }
      if (full_name.length < 2) {
        res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
        return;
      }
      const parsedDob = new Date(dob);
      if (isNaN(parsedDob.getTime()) || parsedDob.getTime() > Date.now()) {
        res.status(400).json({ error: 'Please enter a valid date of birth in the past.' });
        return;
      }
      if (countDigits(mobile) < 10) {
        res.status(400).json({ error: 'Please enter a valid mobile number (at least 10 digits).' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      const pwError = validatePasswordStrength(password);
      if (pwError) {
        res.status(400).json({ error: pwError });
        return;
      }
      if (confirmPassword && password !== confirmPassword) {
        res.status(400).json({ error: 'Passwords do not match.' });
        return;
      }
      if (findUserByEmail(email)) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const now = new Date().toISOString();
      const today = formatDateInTz(new Date(), timezone);
      const userId = `usr_${crypto.randomUUID().slice(0, 12)}`;
      const age = calculateAgeFromDob(dob);
      const suggestedTheme = gender === 'male' ? 'theme_a' : 'theme_b';
      const profile_picture = saveProfilePictureAsset(userId, rawProfilePic);

      const userRow: StoredUserRow = {
        id: userId,
        user_id: userId,
        full_name,
        dob,
        age,
        mobile,
        gender,
        email,
        password_hash: hashPassword(password),
        theme_preset: suggestedTheme,
        dark_mode: 'false',
        timezone,
        profile_picture,
        goals_json: JSON.stringify(DEFAULT_GOALS),
        privacy_json: JSON.stringify(DEFAULT_PRIVACY),
        apps_script_url: DEFAULT_APPS_SCRIPT_URL,
        created_at: now,
        updated_at: now,
      };

      await insertRow('Users', userRow);

      // Seed predefined 15 daily habits in Custom_Habits worksheet
      const habitRows = PREDEFINED_HABITS.map((h, idx) => ({
        id: `hab_${userId}_${idx + 1}`,
        user_id: userId,
        date: today,
        title: h.title,
        category: h.category,
        target_time: h.target_time,
        is_predefined: 'true',
        active: 'true',
        created_at: now,
        updated_at: now,
      }));
      await insertManyRows('Custom_Habits', habitRows);

      // Seed predefined 11 notification reminders in Notifications worksheet
      const notifRows = PREDEFINED_REMINDERS.map((n, idx) => ({
        id: `not_${userId}_${idx + 1}`,
        user_id: userId,
        date: today,
        reminder_key: n.reminder_key,
        title: n.title,
        time: n.time,
        enabled: 'true',
        frequency: n.frequency,
        channel: 'browser',
        created_at: now,
        updated_at: now,
      }));
      await insertManyRows('Notifications', notifRows);

      mirrorToAppsScript(userId, {
        action: 'syncAll',
        sheets: getAllUserSheetsForSync(userId),
      });

      const token = createSessionToken(userId, email, true);
      setSessionCookie(res, token, req);
      res.status(201).json({
        token,
        user: serializeUserProfile(userRow),
        passkeys: [],
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const email = sanitizeString(req.body.email, 120).toLowerCase();
      const password = String(req.body.password || '');

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const userRow = findUserByEmail(email);
      if (!userRow || !verifyPassword(password, userRow.password_hash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = createSessionToken(userRow.user_id, userRow.email, true);
      setSessionCookie(res, token, req);

      res.json({
        token,
        user: serializeUserProfile(userRow),
        passkeys: getUserPasskeys(userRow.user_id),
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Login failed.' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  app.post('/api/auth/ping', requireAuth, (req: AuthedRequest, res) => {
    const token = createSessionToken(req.auth!.userId, req.auth!.email, true);
    setSessionCookie(res, token, req);
    res.json({ ok: true, token, expiresInMs: 30 * 60 * 1000 });
  });

  app.post('/api/auth/verify-password', requireAuth, (req: AuthedRequest, res) => {
    const password = String(req.body.password || '');
    const userRow = findUserById(req.auth!.userId);
    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }
    const token = createSessionToken(userRow.user_id, userRow.email, true);
    setSessionCookie(res, token, req);
    res.json({ ok: true, token });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const userRow = findUserById(req.auth!.userId);
    if (!userRow) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    res.json({
      user: serializeUserProfile(userRow),
      passkeys: getUserPasskeys(userRow.user_id),
    });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const email = sanitizeString(req.body.email, 120).toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    const userRow = findUserByEmail(email);
    if (!userRow) {
      // Return generic success to prevent email enumeration
      res.json({
        ok: true,
        message: 'If an account matches this email, a verification code has been generated.',
      });
      return;
    }
    const code = createResetCode(email);
    res.json({
      ok: true,
      message: 'A 6-digit password reset code is ready.',
      // Shown inline in preview environments where no external SMTP server is attached
      verificationCode: code,
    });
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    const email = sanitizeString(req.body.email, 120).toLowerCase();
    const code = sanitizeString(req.body.code, 10);
    const newPassword = String(req.body.new_password || '');
    if (!email || !code) {
      res.status(400).json({ error: 'Valid email and 6-digit verification code are required.' });
      return;
    }
    const pwError = validatePasswordStrength(newPassword);
    if (pwError) {
      res.status(400).json({ error: pwError });
      return;
    }
    const userRow = findUserByEmail(email);
    if (!userRow || !verifyAndConsumeResetCode(email, code)) {
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }
    await updateUserRow('Users', userRow.id, userRow.user_id, {
      password_hash: hashPassword(newPassword),
    });
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  app.post('/api/auth/change-password', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.userId;
      const currentPassword = String(req.body.current_password || '');
      const newPassword = String(req.body.new_password || '');
      const confirmPassword = String(req.body.confirm_password || '');
      const userRow = findUserById(userId);
      if (!userRow) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      if (!currentPassword || !verifyPassword(currentPassword, userRow.password_hash)) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }
      const pwError = validatePasswordStrength(newPassword);
      if (pwError) {
        res.status(400).json({ error: pwError });
        return;
      }
      if (confirmPassword && newPassword !== confirmPassword) {
        res.status(400).json({ error: 'New password and confirm password do not match.' });
        return;
      }
      if (currentPassword === newPassword) {
        res.status(400).json({ error: 'New password must be different from your current password.' });
        return;
      }
      await updateUserRow('Users', userRow.id, userId, {
        password_hash: hashPassword(newPassword),
      });
      res.json({ ok: true, message: 'Password changed successfully.' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not update password.' });
    }
  });

  app.patch('/api/auth/profile', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.userId;
      const userRow = findUserById(userId);
      if (!userRow) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      const patch: Record<string, any> = {};
      if (req.body.full_name !== undefined) patch.full_name = sanitizeString(req.body.full_name, 100);
      if (req.body.dob !== undefined) {
        patch.dob = sanitizeString(req.body.dob, 20);
        patch.age = calculateAgeFromDob(patch.dob);
      }
      if (req.body.mobile !== undefined) patch.mobile = sanitizeString(req.body.mobile, 25);
      if (req.body.gender !== undefined && ['male', 'female', 'other'].includes(req.body.gender)) {
        patch.gender = req.body.gender;
      }
      if (req.body.theme_preset !== undefined && ['theme_a', 'theme_b'].includes(req.body.theme_preset)) {
        patch.theme_preset = req.body.theme_preset;
      }
      if (req.body.dark_mode !== undefined) {
        patch.dark_mode = req.body.dark_mode ? 'true' : 'false';
      }
      if (req.body.timezone !== undefined) {
        patch.timezone = sanitizeString(req.body.timezone, 60) || 'Asia/Kolkata';
      }
      if (req.body.profile_picture !== undefined) {
        patch.profile_picture = saveProfilePictureAsset(userId, String(req.body.profile_picture || ''));
      }
      if (req.body.goals !== undefined) {
        const g = req.body.goals;
        patch.goals_json = JSON.stringify({
          waterLitres: sanitizeNumber(g.waterLitres, DEFAULT_GOALS.waterLitres, 0.5, 10),
          exerciseMinutes: sanitizeNumber(g.exerciseMinutes, DEFAULT_GOALS.exerciseMinutes, 5, 360),
          proteinGrams: sanitizeNumber(g.proteinGrams, DEFAULT_GOALS.proteinGrams, 10, 400),
          fruitServings: sanitizeNumber(g.fruitServings, DEFAULT_GOALS.fruitServings, 1, 15),
          vegServings: sanitizeNumber(g.vegServings, DEFAULT_GOALS.vegServings, 1, 20),
          sleepHours: sanitizeNumber(g.sleepHours, DEFAULT_GOALS.sleepHours, 4, 14),
          addedSugarLimitGrams: sanitizeNumber(g.addedSugarLimitGrams, DEFAULT_GOALS.addedSugarLimitGrams, 0, 150),
          caloriesTarget: sanitizeNumber(g.caloriesTarget, DEFAULT_GOALS.caloriesTarget, 800, 6000),
        });
      }
      if (req.body.privacy !== undefined) {
        patch.privacy_json = JSON.stringify({
          shareWeightInReports: Boolean(req.body.privacy.shareWeightInReports),
          shareBodyMeasurements: Boolean(req.body.privacy.shareBodyMeasurements),
          allowLocalReminders: Boolean(req.body.privacy.allowLocalReminders),
        });
      }
      if (req.body.apps_script_url !== undefined) {
        const url = sanitizeString(req.body.apps_script_url, 400);
        if (url && !isValidAppsScriptUrl(url)) {
          res.status(400).json({
            error: 'Apps Script URL must start with https://script.google.com/',
          });
          return;
        }
        patch.apps_script_url = url;
      }

      const updated = (await updateUserRow('Users', userRow.id, userId, patch)) as StoredUserRow;
      res.json({ user: serializeUserProfile(updated) });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not update profile.' });
    }
  });

  app.delete('/api/auth/account', requireAuth, async (req: AuthedRequest, res) => {
    const userId = req.auth!.userId;
    await deleteAllUserData(userId);
    deleteAllPasskeysForUser(userId);
    removeUserAvatarFiles(userId);
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  // ── WEBAUTHN PASSKEY ROUTES ────────────────────────────────────────────────
  app.post('/api/auth/webauthn/register-options', requireAuth, (req: AuthedRequest, res) => {
    const userRow = findUserById(req.auth!.userId);
    if (!userRow) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const challenge = issueWebAuthnChallenge(userRow.user_id);
    const rpId = req.hostname || 'localhost';
    res.json({
      challenge,
      rp: { name: 'Healthy Life', id: rpId },
      user: {
        id: Buffer.from(userRow.user_id).toString('base64url'),
        name: userRow.email,
        displayName: userRow.full_name,
      },
      excludeCredentials: getUserPasskeys(userRow.user_id).map((p) => ({
        id: p.id,
        type: 'public-key',
      })),
    });
  });

  app.post('/api/auth/webauthn/register-verify', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.auth!.userId;
    const { id, clientDataJSON, deviceName } = req.body;
    if (!id || !clientDataJSON) {
      res.status(400).json({ error: 'Invalid passkey registration payload.' });
      return;
    }
    const check = consumeWebAuthnChallenge(String(clientDataJSON));
    if (!check.valid || check.userId !== userId) {
      res.status(400).json({ error: 'Passkey challenge verification failed.' });
      return;
    }
    saveUserPasskey({
      id: sanitizeString(id, 300),
      userId,
      email: req.auth!.email,
      deviceName: sanitizeString(deviceName || 'Device Biometric Passkey', 80),
      kind: 'webauthn',
      createdAt: new Date().toISOString(),
    });
    res.json({ ok: true, passkeys: getUserPasskeys(userId) });
  });

  app.post('/api/auth/webauthn/login-options', (req, res) => {
    const email = sanitizeString(req.body.email || '', 120).toLowerCase();
    const clientCredIds = Array.isArray(req.body.credentialIds) ? req.body.credentialIds : [];
    const challenge = issueWebAuthnChallenge();
    const matchedPasskeys = email
      ? getPasskeysByEmail(email).filter((p) => (p.kind || 'webauthn') === 'webauthn')
      : getPasskeysByCredentialIds(clientCredIds);
    const allowCredentials = matchedPasskeys.map((p) => ({ id: p.id, type: 'public-key' }));
    res.json({
      challenge,
      rpId: req.hostname || 'localhost',
      allowCredentials,
    });
  });

  app.post('/api/auth/webauthn/login-verify', (req, res) => {
    const { id, clientDataJSON } = req.body;
    if (!id || !clientDataJSON) {
      res.status(400).json({ error: 'Invalid biometric login payload.' });
      return;
    }
    const check = consumeWebAuthnChallenge(String(clientDataJSON));
    if (!check.valid) {
      res.status(401).json({ error: 'Biometric challenge expired or invalid.' });
      return;
    }
    const passkey = findPasskeyById(String(id));
    if (!passkey) {
      res.status(401).json({ error: 'No matching passkey registered on this server.' });
      return;
    }
    const userRow = findUserById(passkey.userId);
    if (!userRow) {
      res.status(404).json({ error: 'Associated user account not found.' });
      return;
    }
    const token = createSessionToken(userRow.user_id, userRow.email, true);
    setSessionCookie(res, token, req);
    res.json({
      token,
      user: serializeUserProfile(userRow),
      passkeys: getUserPasskeys(userRow.user_id),
    });
  });

  app.post('/api/auth/biometric-pin/register', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.auth!.userId;
    const pin = sanitizeString(req.body.pin, 12);
    const deviceName = sanitizeString(req.body.deviceName || 'Device Quick-Unlock PIN', 80);
    if (!/^\d{4,6}$/.test(pin)) {
      res.status(400).json({ error: 'Biometric PIN passkey must be 4 to 6 digits.' });
      return;
    }
    const id = `pin_${crypto.randomUUID().slice(0, 12)}`;
    saveUserPasskey({
      id,
      userId,
      email: req.auth!.email,
      deviceName,
      kind: 'pin',
      pinHash: hashPassword(pin),
      createdAt: new Date().toISOString(),
    });
    res.json({ ok: true, id, passkeys: getUserPasskeys(userId) });
  });

  app.post('/api/auth/biometric-pin/login', (req, res) => {
    const email = sanitizeString(req.body.email || '', 120).toLowerCase();
    const pin = sanitizeString(req.body.pin || '', 12);
    if (!email || !/^\d{4,6}$/.test(pin)) {
      res.status(400).json({ error: 'Email and a valid 4–6 digit passkey PIN are required.' });
      return;
    }
    const passkey = verifyBiometricPinForEmail(email, pin);
    if (!passkey) {
      res.status(401).json({ error: 'Invalid email or biometric PIN passkey.' });
      return;
    }
    const userRow = findUserById(passkey.userId);
    if (!userRow) {
      res.status(404).json({ error: 'Associated user account not found.' });
      return;
    }
    const token = createSessionToken(userRow.user_id, userRow.email, true);
    setSessionCookie(res, token, req);
    res.json({
      token,
      user: serializeUserProfile(userRow),
      passkeys: getUserPasskeys(userRow.user_id),
    });
  });

  app.delete('/api/auth/webauthn/:id', requireAuth, (req: AuthedRequest, res) => {
    const deleted = deleteUserPasskey(req.auth!.userId, String(req.params.id));
    if (!deleted) {
      res.status(404).json({ error: 'Passkey not found.' });
      return;
    }
    res.json({ ok: true, passkeys: getUserPasskeys(req.auth!.userId) });
  });

  // ── WORKSHEET CRUD ROUTES ──────────────────────────────────────────────────
  app.get('/api/records/:sheet', requireAuth, (req: AuthedRequest, res) => {
    const sheet = req.params.sheet as WorksheetName;
    if (!MUTABLE_SHEETS.has(sheet)) {
      res.status(400).json({ error: 'Invalid worksheet name.' });
      return;
    }
    const userId = req.auth!.userId;
    let rows = getUserRows(sheet, userId);
    const { date, from, to } = req.query;
    if (typeof date === 'string' && date) {
      rows = rows.filter((r) => String(r.date) === date);
    }
    if (typeof from === 'string' && from) {
      rows = rows.filter((r) => String(r.date) >= from);
    }
    if (typeof to === 'string' && to) {
      rows = rows.filter((r) => String(r.date) <= to);
    }
    res.json({ records: rows });
  });

  app.post('/api/records/:sheet', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const sheet = req.params.sheet as WorksheetName;
      if (!MUTABLE_SHEETS.has(sheet)) {
        res.status(400).json({ error: 'Invalid worksheet name.' });
        return;
      }
      const userId = req.auth!.userId;
      const userRow = findUserById(userId);
      const tz = userRow?.timezone || 'Asia/Kolkata';
      const now = new Date().toISOString();
      const date = sanitizeString(req.body.date || formatDateInTz(new Date(), tz), 20);
      const id = `${sheet.slice(0, 3).toLowerCase()}_${crypto.randomUUID().slice(0, 12)}`;

      let record: Record<string, any> = {
        id,
        user_id: userId,
        date,
        created_at: now,
        updated_at: now,
      };

      if (sheet === 'Water_Tracking') {
        const amount_ml = sanitizeNumber(req.body.amount_ml, 250, 1, 5000);
        record = {
          ...record,
          amount_ml,
          time: sanitizeString(req.body.time || '09:00', 10),
          goal_litres: sanitizeNumber(req.body.goal_litres, 3, 0.5, 10),
          notes: sanitizeString(req.body.notes, 300),
        };
      } else if (sheet === 'Exercise_Tracking') {
        record = {
          ...record,
          activity_name: sanitizeString(req.body.activity_name || 'Walking', 80),
          category: sanitizeString(req.body.category || 'Walking', 50),
          start_time: sanitizeString(req.body.start_time || '07:00', 10),
          end_time: sanitizeString(req.body.end_time || '07:30', 10),
          duration_min: sanitizeNumber(req.body.duration_min, 30, 1, 600),
          intensity: ['Low', 'Moderate', 'Vigorous'].includes(req.body.intensity)
            ? req.body.intensity
            : 'Moderate',
          calories_est: sanitizeNumber(req.body.calories_est, 120, 0, 4000),
          notes: sanitizeString(req.body.notes, 400),
        };
      } else if (sheet === 'Food_Tracking') {
        record = {
          ...record,
          meal_type: sanitizeString(req.body.meal_type || 'Breakfast', 40),
          food_name: sanitizeString(req.body.food_name || 'Balanced Meal', 120),
          category: sanitizeString(req.body.category || 'Other foods', 40),
          diet_type: sanitizeString(req.body.diet_type || 'Vegetarian', 30),
          quantity: sanitizeNumber(req.body.quantity, 1, 0.1, 100),
          unit: sanitizeString(req.body.unit || 'serving', 30),
          meal_time: sanitizeString(req.body.meal_time || '08:30', 10),
          calories: sanitizeNumber(req.body.calories, 0, 0, 5000),
          protein_g: sanitizeNumber(req.body.protein_g, 0, 0, 500),
          carbs_g: sanitizeNumber(req.body.carbs_g, 0, 0, 800),
          fat_g: sanitizeNumber(req.body.fat_g, 0, 0, 300),
          fibre_g: sanitizeNumber(req.body.fibre_g, 0, 0, 150),
          fruit_servings: sanitizeNumber(req.body.fruit_servings, 0, 0, 20),
          veg_servings: sanitizeNumber(req.body.veg_servings, 0, 0, 20),
          added_sugar_g: sanitizeNumber(req.body.added_sugar_g, 0, 0, 300),
          natural_sugar_g: sanitizeNumber(req.body.natural_sugar_g, 0, 0, 300),
          sugar_source: sanitizeString(req.body.sugar_source || 'none', 30),
          notes: sanitizeString(req.body.notes, 300),
        };
      } else if (sheet === 'Sleep_Tracking') {
        const bedtime = sanitizeString(req.body.bedtime || '22:30', 10);
        const wakeup_time = sanitizeString(req.body.wakeup_time || '06:30', 10);
        const computed = calculateSleepMinutes(bedtime, wakeup_time);
        record = {
          ...record,
          bedtime,
          wakeup_time,
          duration_min: sanitizeNumber(req.body.duration_min ?? computed, computed, 10, 1440),
          quality: ['Poor', 'Fair', 'Good', 'Excellent'].includes(req.body.quality)
            ? req.body.quality
            : 'Good',
          interruptions: sanitizeNumber(req.body.interruptions, 0, 0, 30),
          notes: sanitizeString(req.body.notes, 400),
        };
      } else if (sheet === 'Body_Tracking') {
        const height_cm = sanitizeNumber(req.body.height_cm, 170, 50, 260);
        const weight_kg = sanitizeNumber(req.body.weight_kg, 68, 20, 350);
        const hMeters = height_cm / 100;
        const bmi = Math.round((weight_kg / (hMeters * hMeters)) * 10) / 10;
        record = {
          ...record,
          height_cm,
          weight_kg,
          bmi,
          waist_cm: sanitizeNumber(req.body.waist_cm, 0, 0, 250),
          chest_cm: sanitizeNumber(req.body.chest_cm, 0, 0, 250),
          hip_cm: sanitizeNumber(req.body.hip_cm, 0, 0, 250),
          arm_cm: sanitizeNumber(req.body.arm_cm, 0, 0, 120),
          notes: sanitizeString(req.body.notes, 400),
        };
      } else if (sheet === 'Custom_Habits') {
        record = {
          ...record,
          title: sanitizeString(req.body.title || 'New Habit', 100),
          category: sanitizeString(req.body.category || 'Wellness', 50),
          target_time: sanitizeString(req.body.target_time || '08:00', 10),
          is_predefined: 'false',
          active: 'true',
        };
      } else if (sheet === 'Daily_Activities') {
        record = {
          ...record,
          type: sanitizeString(req.body.type || 'habit', 30),
          ref_id: sanitizeString(req.body.ref_id || '', 80),
          title: sanitizeString(req.body.title || 'Activity', 120),
          completed: req.body.completed ? 'true' : 'false',
          time: sanitizeString(req.body.time || '09:00', 10),
          value: sanitizeNumber(req.body.value, 1, 0, 10000),
          unit: sanitizeString(req.body.unit || '', 30),
          notes: sanitizeString(req.body.notes, 300),
        };
      } else if (sheet === 'Notifications') {
        record = {
          ...record,
          reminder_key: sanitizeString(req.body.reminder_key || `custom_${Date.now()}`, 60),
          title: sanitizeString(req.body.title || 'Wellness Reminder', 100),
          time: sanitizeString(req.body.time || '09:00', 10),
          enabled: req.body.enabled === false ? 'false' : 'true',
          frequency: sanitizeString(req.body.frequency || 'daily', 30),
          channel: sanitizeString(req.body.channel || 'browser', 30),
        };
      } else if (sheet === 'Daily_Reports') {
        record = {
          ...record,
          ...req.body,
          id,
          user_id: userId,
          date,
          created_at: now,
          updated_at: now,
        };
      }

      await insertRow(sheet, record);
      mirrorToAppsScript(userId, { action: 'create', sheet, record });
      res.status(201).json({ record });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Could not create record.' });
    }
  });

  app.patch('/api/records/:sheet/:id', requireAuth, async (req: AuthedRequest, res) => {
    const sheet = req.params.sheet as WorksheetName;
    if (!MUTABLE_SHEETS.has(sheet)) {
      res.status(400).json({ error: 'Invalid worksheet name.' });
      return;
    }
    const patch = { ...req.body };
    delete patch.id;
    delete patch.user_id;
    delete patch.created_at;
    if (patch.completed !== undefined) patch.completed = patch.completed ? 'true' : 'false';
    if (patch.enabled !== undefined) patch.enabled = patch.enabled ? 'true' : 'false';
    if (patch.active !== undefined) patch.active = patch.active ? 'true' : 'false';

    if (sheet === 'Sleep_Tracking' && (patch.bedtime || patch.wakeup_time)) {
      const existing = getUserRows(sheet, req.auth!.userId).find(
        (r) => String(r.id) === String(req.params.id)
      );
      if (existing) {
        const bt = patch.bedtime || existing.bedtime;
        const wt = patch.wakeup_time || existing.wakeup_time;
        patch.duration_min = calculateSleepMinutes(String(bt), String(wt));
      }
    }

    const updated = await updateUserRow(sheet, String(req.params.id), req.auth!.userId, patch);
    if (!updated) {
      res.status(404).json({ error: 'Record not found.' });
      return;
    }
    mirrorToAppsScript(req.auth!.userId, {
      action: 'update',
      sheet,
      id: String(req.params.id),
      patch,
    });
    res.json({ record: updated });
  });

  app.delete('/api/records/:sheet/:id', requireAuth, async (req: AuthedRequest, res) => {
    const sheet = req.params.sheet as WorksheetName;
    if (!MUTABLE_SHEETS.has(sheet)) {
      res.status(400).json({ error: 'Invalid worksheet name.' });
      return;
    }
    const deleted = await deleteUserRow(sheet, String(req.params.id), req.auth!.userId);
    if (!deleted) {
      res.status(404).json({ error: 'Record not found.' });
      return;
    }
    mirrorToAppsScript(req.auth!.userId, {
      action: 'delete',
      sheet,
      id: String(req.params.id),
    });
    res.json({ ok: true });
  });

  // ── DASHBOARD & REPORT ROUTES ──────────────────────────────────────────────
  app.get('/api/dashboard', requireAuth, (req: AuthedRequest, res) => {
    const userRow = findUserById(req.auth!.userId);
    if (!userRow) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const date =
      typeof req.query.date === 'string' && req.query.date
        ? req.query.date
        : formatDateInTz(new Date(), userRow.timezone || 'Asia/Kolkata');

    const summary = computeDashboardForDate(userRow.user_id, date, userRow);
    res.json({ summary });
  });

  app.get('/api/reports', requireAuth, async (req: AuthedRequest, res) => {
    const userRow = findUserById(req.auth!.userId);
    if (!userRow) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const range = req.query.range === 'monthly' ? 'monthly' : req.query.range === 'weekly' ? 'weekly' : 'daily';
    const anchorDate =
      typeof req.query.date === 'string' && req.query.date
        ? req.query.date
        : formatDateInTz(new Date(), userRow.timezone || 'Asia/Kolkata');

    const daysCount = range === 'monthly' ? 30 : range === 'weekly' ? 7 : 1;
    const days: DashboardSummary[] = [];
    const cursor = new Date(`${anchorDate}T12:00:00Z`);
    for (let i = 0; i < daysCount; i++) {
      const iso = cursor.toISOString().slice(0, 10);
      days.push(computeDashboardForDate(userRow.user_id, iso, userRow));
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    days.reverse();

    // Persist today's report snapshot in Daily_Reports worksheet
    const todaySnap = days[days.length - 1];
    const existingReport = getUserRows('Daily_Reports', userRow.user_id).find(
      (r) => r.date === anchorDate
    );
    const mealsLogged = [
      todaySnap.mealsStatus.breakfast ? 'Breakfast' : null,
      todaySnap.mealsStatus.lunch ? 'Lunch' : null,
      todaySnap.mealsStatus.dinner ? 'Dinner' : null,
    ].filter(Boolean);

    const reportPayload = {
      completion_pct: todaySnap.completionPct,
      water_ml: todaySnap.waterMl,
      exercise_min: todaySnap.exerciseMin,
      protein_g: todaySnap.proteinG,
      fruit_servings: todaySnap.fruitServings,
      veg_servings: todaySnap.vegServings,
      added_sugar_g: todaySnap.addedSugarG,
      sleep_min: todaySnap.sleepMin,
      habits_done: todaySnap.habitsDone,
      habits_total: todaySnap.habitsTotal,
      weight_kg: todaySnap.latestWeightKg ?? '',
      meals_logged: mealsLogged.join(', '),
      summary_json: JSON.stringify(todaySnap),
    };

    if (existingReport) {
      await updateUserRow('Daily_Reports', existingReport.id, userRow.user_id, reportPayload);
      mirrorToAppsScript(userRow.user_id, {
        action: 'update',
        sheet: 'Daily_Reports',
        id: existingReport.id,
        patch: reportPayload,
      });
    } else {
      const now = new Date().toISOString();
      const repRecord = {
        id: `rep_${crypto.randomUUID().slice(0, 12)}`,
        user_id: userRow.user_id,
        date: anchorDate,
        ...reportPayload,
        created_at: now,
        updated_at: now,
      };
      await insertRow('Daily_Reports', repRecord);
      mirrorToAppsScript(userRow.user_id, {
        action: 'create',
        sheet: 'Daily_Reports',
        record: repRecord,
      });
    }

    res.json({ range, anchorDate, days });
  });

  // ── EXCEL EXPORT / IMPORT & GOOGLE APPS SCRIPT SYNC ────────────────────────
  app.get('/api/excel/export', requireAuth, (req: AuthedRequest, res) => {
    const userRow = findUserById(req.auth!.userId);
    if (!userRow) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const buf = buildUserExcelBuffer(userRow.user_id);
    const safeName = userRow.full_name.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase() || 'user';
    const today = formatDateInTz(new Date(), userRow.timezone || 'Asia/Kolkata');
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="healthy_life_${safeName}_${today}.xlsx"`
    );
    res.send(buf);
  });

  app.post('/api/excel/import', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const base64 = String(req.body.fileBase64 || '');
      if (!base64) {
        res.status(400).json({ error: 'Missing Excel file data.' });
        return;
      }
      const clean = base64.includes(',') ? base64.split(',')[1] : base64;
      const buf = Buffer.from(clean, 'base64');
      const importedCounts = await importUserExcelBuffer(req.auth!.userId, buf);
      res.json({ ok: true, importedCounts });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to parse Excel workbook.' });
    }
  });

  app.get('/api/sheets/apps-script', requireAuth, (_req, res) => {
    res.json({
      code: GOOGLE_APPS_SCRIPT_CODE,
      defaultUrl: DEFAULT_APPS_SCRIPT_URL,
    });
  });

  app.post('/api/sheets/sync', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.userId;
      const userRow = findUserById(userId);
      if (!userRow) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      const targetUrl = sanitizeString(
        req.body.apps_script_url || userRow.apps_script_url || DEFAULT_APPS_SCRIPT_URL,
        400
      );
      const secret = sanitizeString(req.body.secret || '', 120);

      if (!targetUrl || !isValidAppsScriptUrl(targetUrl)) {
        res.status(400).json({
          error:
            'Please provide a valid deployed Google Apps Script Web App URL (https://script.google.com/...).',
        });
        return;
      }

      const sheets = getAllUserSheetsForSync(userId);

      if (secret) {
        appsScriptSecrets.set(userId, secret);
      }

      const response = await fetch(targetUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'syncAll',
          userId,
          secret,
          sheets,
        }),
      });

      const text = await response.text();
      let parsed: any = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { raw: text };
      }

      if (!response.ok || (parsed && parsed.ok === false)) {
        res.status(502).json({
          error: parsed?.error || `Apps Script responded with status ${response.status}`,
        });
        return;
      }

      res.json({ ok: true, result: parsed });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Google Sheets sync failed.' });
    }
  });

  // ── WEB PUSH (BACKGROUND MOBILE NOTIFICATIONS) ───────────────────────────
  app.get('/api/push/vapid-public-key', (_req, res) => {
    res.json({ publicKey: getPublicVapidKey() });
  });

  app.get('/api/push/status', requireAuth, (req: AuthedRequest, res) => {
    const subs = getUserPushSubscriptions(req.auth!.userId).map((s) => ({
      id: s.id,
      endpoint: s.endpoint,
      deviceLabel: s.deviceLabel,
      updatedAt: s.updatedAt,
    }));
    res.json({
      publicKey: getPublicVapidKey(),
      subscribedCount: subs.length,
      subscriptions: subs,
    });
  });

  app.post('/api/push/subscribe', requireAuth, (req: AuthedRequest, res) => {
    try {
      const sub = req.body?.subscription || req.body;
      const deviceLabel = sanitizeString(req.body?.deviceLabel || 'Mobile / Browser Device', 80);
      const saved = saveUserPushSubscription(req.auth!.userId, sub, deviceLabel);
      const subs = getUserPushSubscriptions(req.auth!.userId);
      res.json({
        ok: true,
        id: saved.id,
        subscribedCount: subs.length,
      });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Could not save push subscription.' });
    }
  });

  app.post('/api/push/unsubscribe', requireAuth, (req: AuthedRequest, res) => {
    const endpoint = req.body?.endpoint ? String(req.body.endpoint) : undefined;
    const removed = removeUserPushSubscription(req.auth!.userId, endpoint);
    const subs = getUserPushSubscriptions(req.auth!.userId);
    res.json({ ok: true, removed, subscribedCount: subs.length });
  });

  app.post('/api/push/test', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const delaySec = Number(req.body?.delaySec || 0);
      const result = await sendTestPushToUser(req.auth!.userId, delaySec);
      if (result.subscriptions === 0) {
        res.status(400).json({
          error: 'No device is subscribed for background push yet. Tap Enable Background Push first.',
        });
        return;
      }
      res.json({ ok: true, ...result });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to send test push notification.' });
    }
  });

  // ── CROSS-ORIGIN REMOTE PUSH RELAY (FOR GITHUB PAGES / STATIC PWAs) ────────
  app.post('/api/push/remote/status', (req, res) => {
    const endpoint = String(req.body?.endpoint || '').trim();
    const existing = endpoint ? getRemotePushSubscriptionByEndpoint(endpoint) : undefined;
    res.json({
      supported: true,
      subscribed: Boolean(existing),
      subscribedCount: existing ? 1 : 0,
    });
  });

  app.post('/api/push/remote/subscribe', (req, res) => {
    try {
      const sub = req.body?.subscription || req.body;
      const saved = saveRemotePushSubscription(sub, {
        deviceLabel: sanitizeString(req.body?.deviceLabel || 'Mobile / Browser Device', 80),
        timezone: sanitizeString(req.body?.timezone || 'Asia/Kolkata', 60) || 'Asia/Kolkata',
        reminders: Array.isArray(req.body?.reminders) ? req.body.reminders : [],
        dailyState: req.body?.dailyState && typeof req.body.dailyState === 'object' ? req.body.dailyState : {},
      });
      res.json({ ok: true, id: saved.id, subscribedCount: 1 });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Could not register remote push device.' });
    }
  });

  app.post('/api/push/remote/sync', (req, res) => {
    const endpoint = String(req.body?.endpoint || '').trim();
    const updated = syncRemotePushSubscription(endpoint, {
      timezone: req.body?.timezone ? sanitizeString(req.body.timezone, 60) : undefined,
      reminders: Array.isArray(req.body?.reminders) ? req.body.reminders : undefined,
      dailyState: req.body?.dailyState && typeof req.body.dailyState === 'object' ? req.body.dailyState : undefined,
    });
    res.json({ ok: true, synced: updated });
  });

  app.post('/api/push/remote/unsubscribe', (req, res) => {
    const endpoint = String(req.body?.endpoint || '').trim();
    const removed = removeRemotePushSubscription(endpoint);
    res.json({ ok: true, removed, subscribedCount: 0 });
  });

  app.post('/api/push/remote/test', async (req, res) => {
    try {
      const endpoint = String(req.body?.endpoint || '').trim();
      const delaySec = Number(req.body?.delaySec || 0);
      const result = await sendTestRemotePush(endpoint, delaySec);
      if (result.subscriptions === 0) {
        res.status(400).json({ error: 'This device is not subscribed yet. Tap Enable Background Push first.' });
        return;
      }
      res.json({ ok: true, ...result });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to send test push notification.' });
    }
  });

  app.get('/api/android/project.zip', (req, res) => {
    const rawUrl =
      typeof req.query.appUrl === 'string' && req.query.appUrl.trim()
        ? req.query.appUrl.trim()
        : `${req.protocol}://${req.get('host')}`;
    const zipBuf = buildAndroidProjectZip(rawUrl);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="healthy-life-android-project.zip"');
    res.send(zipBuf);
  });

  // ── VITE / STATIC FRONTEND ─────────────────────────────────────────────────
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // Vite 8 still injects /@vite/client into index.html and attempts a WebSocket
    // connection to port 24678 even when hmr/ws are false in middlewareMode.
    // Serve a clean no-WebSocket client shim so styles and modules work with zero WS errors.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
    data: {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const rootDir = process.cwd();
    const noStoreStatic = {
      setHeaders: (res: Response) => {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      },
    };
    app.use('/css', express.static(path.join(rootDir, 'css'), noStoreStatic));
    app.use('/js', express.static(path.join(rootDir, 'js'), noStoreStatic));
    app.use('/assets', express.static(path.join(rootDir, 'assets')));
    app.get('/manifest.webmanifest', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.type('application/manifest+json').sendFile(path.join(rootDir, 'manifest.webmanifest'));
    });
    app.get('/sw.js', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.type('application/javascript').sendFile(path.join(rootDir, 'sw.js'));
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (/\.(html|js|css|webmanifest)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Healthy Life server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
