import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import * as webpushMod from 'web-push';

const webpush: typeof webpushMod = (webpushMod as any).default ?? webpushMod;
import { getUserRows, getWorksheetRows, serializeUserProfile, StoredUserRow } from './excelDb.ts';
import { formatDateInTz } from '../src/shared/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const VAPID_PATH = path.join(DATA_DIR, 'vapid.json');
const SUBS_PATH = path.join(DATA_DIR, 'push_subscriptions.json');
const REMOTE_SUBS_PATH = path.join(DATA_DIR, 'remote_push_subscriptions.json');

export interface PushSubscriptionKeys {
  p256dh: string;
  auth: string;
}

export interface StoredPushSubscription {
  id: string;
  userId: string;
  endpoint: string;
  keys: PushSubscriptionKeys;
  deviceLabel: string;
  createdAt: string;
  updatedAt: string;
}

export interface RemoteDailyState {
  date?: string;
  waterMl?: number;
  waterGoalMl?: number;
  meals?: { Breakfast?: boolean; Lunch?: boolean; Dinner?: boolean };
  sleepMin?: number;
}

export interface StoredRemotePushSubscription {
  id: string;
  endpoint: string;
  keys: PushSubscriptionKeys;
  deviceLabel: string;
  timezone: string;
  reminders: Array<Record<string, any>>;
  dailyState: RemoteDailyState;
  createdAt: string;
  updatedAt: string;
}

export interface PushMessagePayload {
  title: string;
  body: string;
  tag: string;
  url?: string;
  reminderKey?: string;
  actionType?: 'water' | 'meal' | 'sleep' | 'none';
  mealType?: string;
}

interface VapidKeys {
  publicKey: string;
  privateKey: string;
  subject: string;
}

let vapidConfig: VapidKeys | null = null;
let schedulerHandle: ReturnType<typeof setInterval> | null = null;
const firedPushSlotsByDate = new Map<string, Map<string, Set<string>>>();

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadOrCreateVapidKeys(): VapidKeys {
  if (vapidConfig) return vapidConfig;

  const envPub = String(process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = String(process.env.VAPID_PRIVATE_KEY || '').trim();
  const envSubj = String(process.env.VAPID_SUBJECT || 'mailto:support@healthylife.app').trim();

  if (envPub && envPriv) {
    vapidConfig = { publicKey: envPub, privateKey: envPriv, subject: envSubj };
    webpush.setVapidDetails(vapidConfig.subject, vapidConfig.publicKey, vapidConfig.privateKey);
    return vapidConfig;
  }

  ensureDataDir();
  if (fs.existsSync(VAPID_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(VAPID_PATH, 'utf8')) as VapidKeys;
      if (parsed.publicKey && parsed.privateKey) {
        vapidConfig = {
          publicKey: parsed.publicKey,
          privateKey: parsed.privateKey,
          subject: parsed.subject || envSubj,
        };
        webpush.setVapidDetails(vapidConfig.subject, vapidConfig.publicKey, vapidConfig.privateKey);
        return vapidConfig;
      }
    } catch {
      // Regenerate below if corrupted
    }
  }

  const generated = webpush.generateVAPIDKeys();
  vapidConfig = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    subject: envSubj,
  };
  fs.writeFileSync(VAPID_PATH, JSON.stringify(vapidConfig, null, 2));
  webpush.setVapidDetails(vapidConfig.subject, vapidConfig.publicKey, vapidConfig.privateKey);
  return vapidConfig;
}

function loadAllSubscriptions(): StoredPushSubscription[] {
  try {
    if (!fs.existsSync(SUBS_PATH)) return [];
    const raw = fs.readFileSync(SUBS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAllSubscriptions(list: StoredPushSubscription[]) {
  ensureDataDir();
  fs.writeFileSync(SUBS_PATH, JSON.stringify(list, null, 2));
}

export function initPushService() {
  loadOrCreateVapidKeys();
}

export function getPublicVapidKey(): string {
  return loadOrCreateVapidKeys().publicKey;
}

export function getUserPushSubscriptions(userId: string): StoredPushSubscription[] {
  return loadAllSubscriptions().filter((s) => s.userId === userId);
}

export function saveUserPushSubscription(
  userId: string,
  sub: { endpoint?: string; keys?: { p256dh?: string; auth?: string } },
  deviceLabel = 'Mobile / Browser Device'
): StoredPushSubscription {
  const endpoint = String(sub?.endpoint || '').trim();
  const p256dh = String(sub?.keys?.p256dh || '').trim();
  const auth = String(sub?.keys?.auth || '').trim();
  if (!endpoint || !p256dh || !auth) {
    throw new Error('Invalid push subscription payload.');
  }

  const now = new Date().toISOString();
  const all = loadAllSubscriptions();
  const existingIdx = all.findIndex((s) => s.endpoint === endpoint);

  if (existingIdx !== -1) {
    const updated: StoredPushSubscription = {
      ...all[existingIdx],
      userId,
      keys: { p256dh, auth },
      deviceLabel: String(deviceLabel || all[existingIdx].deviceLabel || 'Mobile / Browser Device').slice(0, 80),
      updatedAt: now,
    };
    all[existingIdx] = updated;
    saveAllSubscriptions(all);
    return updated;
  }

  const created: StoredPushSubscription = {
    id: `sub_${crypto.randomUUID().slice(0, 12)}`,
    userId,
    endpoint,
    keys: { p256dh, auth },
    deviceLabel: String(deviceLabel || 'Mobile / Browser Device').slice(0, 80),
    createdAt: now,
    updatedAt: now,
  };
  all.push(created);
  saveAllSubscriptions(all);
  return created;
}

export function removeUserPushSubscription(userId: string, endpoint?: string): number {
  const all = loadAllSubscriptions();
  const next = endpoint
    ? all.filter((s) => !(s.userId === userId && s.endpoint === endpoint))
    : all.filter((s) => s.userId !== userId);
  const removed = all.length - next.length;
  if (removed > 0) saveAllSubscriptions(next);
  return removed;
}

function removeEndpointGlobally(endpoint: string) {
  const all = loadAllSubscriptions();
  const next = all.filter((s) => s.endpoint !== endpoint);
  if (next.length !== all.length) saveAllSubscriptions(next);

  const remoteAll = loadAllRemoteSubscriptions();
  const remoteNext = remoteAll.filter((s) => s.endpoint !== endpoint);
  if (remoteNext.length !== remoteAll.length) saveAllRemoteSubscriptions(remoteNext);
}

function loadAllRemoteSubscriptions(): StoredRemotePushSubscription[] {
  try {
    if (!fs.existsSync(REMOTE_SUBS_PATH)) return [];
    const raw = fs.readFileSync(REMOTE_SUBS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAllRemoteSubscriptions(list: StoredRemotePushSubscription[]) {
  ensureDataDir();
  fs.writeFileSync(REMOTE_SUBS_PATH, JSON.stringify(list, null, 2));
}

export function getRemotePushSubscriptionByEndpoint(endpoint: string): StoredRemotePushSubscription | undefined {
  const ep = String(endpoint || '').trim();
  if (!ep) return undefined;
  return loadAllRemoteSubscriptions().find((s) => s.endpoint === ep);
}

export function saveRemotePushSubscription(
  sub: { endpoint?: string; keys?: { p256dh?: string; auth?: string } },
  opts?: {
    deviceLabel?: string;
    timezone?: string;
    reminders?: Array<Record<string, any>>;
    dailyState?: RemoteDailyState;
  }
): StoredRemotePushSubscription {
  const endpoint = String(sub?.endpoint || '').trim();
  const p256dh = String(sub?.keys?.p256dh || '').trim();
  const auth = String(sub?.keys?.auth || '').trim();
  if (!endpoint || !endpoint.startsWith('https://') || !p256dh || !auth) {
    throw new Error('Invalid push subscription payload.');
  }

  const now = new Date().toISOString();
  const all = loadAllRemoteSubscriptions();
  const idx = all.findIndex((s) => s.endpoint === endpoint);
  const reminders = Array.isArray(opts?.reminders) ? opts!.reminders.slice(0, 50) : [];
  const dailyState = opts?.dailyState && typeof opts.dailyState === 'object' ? opts.dailyState : {};
  const timezone = String(opts?.timezone || 'Asia/Kolkata').trim() || 'Asia/Kolkata';
  const deviceLabel = String(opts?.deviceLabel || 'Mobile / Browser Device').slice(0, 80);

  if (idx !== -1) {
    const updated: StoredRemotePushSubscription = {
      ...all[idx],
      keys: { p256dh, auth },
      deviceLabel,
      timezone,
      reminders: reminders.length > 0 ? reminders : all[idx].reminders,
      dailyState: Object.keys(dailyState).length > 0 ? dailyState : all[idx].dailyState,
      updatedAt: now,
    };
    all[idx] = updated;
    saveAllRemoteSubscriptions(all);
    return updated;
  }

  const created: StoredRemotePushSubscription = {
    id: `rsub_${crypto.randomUUID().slice(0, 12)}`,
    endpoint,
    keys: { p256dh, auth },
    deviceLabel,
    timezone,
    reminders,
    dailyState,
    createdAt: now,
    updatedAt: now,
  };
  all.push(created);
  saveAllRemoteSubscriptions(all);
  return created;
}

export function syncRemotePushSubscription(
  endpoint: string,
  opts: {
    timezone?: string;
    reminders?: Array<Record<string, any>>;
    dailyState?: RemoteDailyState;
  }
): boolean {
  const ep = String(endpoint || '').trim();
  if (!ep) return false;
  const all = loadAllRemoteSubscriptions();
  const idx = all.findIndex((s) => s.endpoint === ep);
  if (idx === -1) return false;
  all[idx] = {
    ...all[idx],
    timezone: opts.timezone ? String(opts.timezone).trim() : all[idx].timezone,
    reminders: Array.isArray(opts.reminders) ? opts.reminders.slice(0, 50) : all[idx].reminders,
    dailyState: opts.dailyState && typeof opts.dailyState === 'object' ? opts.dailyState : all[idx].dailyState,
    updatedAt: new Date().toISOString(),
  };
  saveAllRemoteSubscriptions(all);
  return true;
}

export function removeRemotePushSubscription(endpoint: string): number {
  const ep = String(endpoint || '').trim();
  if (!ep) return 0;
  const all = loadAllRemoteSubscriptions();
  const next = all.filter((s) => s.endpoint !== ep);
  const removed = all.length - next.length;
  if (removed > 0) saveAllRemoteSubscriptions(next);
  return removed;
}

export async function sendTestRemotePush(
  endpoint: string,
  delaySec = 0
): Promise<{ scheduled: boolean; delaySec: number; subscriptions: number; sent?: number }> {
  const sub = getRemotePushSubscriptionByEndpoint(endpoint);
  if (!sub) {
    return { scheduled: false, delaySec: 0, subscriptions: 0, sent: 0 };
  }
  const safeDelay = Math.max(0, Math.min(20, Math.round(Number(delaySec) || 0)));
  const payload: PushMessagePayload = {
    title: 'Healthy Life Reminder',
    body: 'Hydration & wellness check-in: Drink +200 ml water now! (Background Push Active)',
    tag: 'hl_water_test',
    url: './?page=water',
    reminderKey: 'water',
    actionType: 'water',
  };
  const fakeStored: StoredPushSubscription = {
    id: sub.id,
    userId: sub.id,
    endpoint: sub.endpoint,
    keys: sub.keys,
    deviceLabel: sub.deviceLabel,
    createdAt: sub.createdAt,
    updatedAt: sub.updatedAt,
  };
  if (safeDelay === 0) {
    const ok = await sendPushNotification(fakeStored, payload);
    return { scheduled: false, delaySec: 0, subscriptions: 1, sent: ok ? 1 : 0 };
  }
  setTimeout(() => {
    void sendPushNotification(fakeStored, payload);
  }, safeDelay * 1000);
  return { scheduled: true, delaySec: safeDelay, subscriptions: 1 };
}

export async function sendPushNotification(
  sub: StoredPushSubscription,
  payload: PushMessagePayload
): Promise<boolean> {
  loadOrCreateVapidKeys();
  try {
    await webpush.sendNotification(
      {
        endpoint: sub.endpoint,
        keys: sub.keys,
      },
      JSON.stringify(payload),
      {
        TTL: 3600,
        urgency: 'high',
      }
    );
    return true;
  } catch (err: any) {
    const statusCode = err?.statusCode;
    if (statusCode === 404 || statusCode === 410) {
      removeEndpointGlobally(sub.endpoint);
    }
    return false;
  }
}

export async function sendPushToUser(
  userId: string,
  payload: PushMessagePayload
): Promise<{ sent: number; total: number }> {
  const subs = getUserPushSubscriptions(userId);
  if (subs.length === 0) return { sent: 0, total: 0 };
  const results = await Promise.all(subs.map((s) => sendPushNotification(s, payload)));
  return {
    sent: results.filter(Boolean).length,
    total: subs.length,
  };
}

export async function sendTestPushToUser(
  userId: string,
  delaySec = 0
): Promise<{ scheduled: boolean; delaySec: number; subscriptions: number; sent?: number }> {
  const subs = getUserPushSubscriptions(userId);
  if (subs.length === 0) {
    return { scheduled: false, delaySec: 0, subscriptions: 0, sent: 0 };
  }
  const safeDelay = Math.max(0, Math.min(20, Math.round(Number(delaySec) || 0)));
  const payload: PushMessagePayload = {
    title: 'Healthy Life Reminder',
    body: 'Hydration & wellness check-in: Drink +200 ml water now! (Background Push Active)',
    tag: 'hl_water_test',
    url: './?page=water',
    reminderKey: 'water',
    actionType: 'water',
  };

  if (safeDelay === 0) {
    const res = await sendPushToUser(userId, payload);
    return { scheduled: false, delaySec: 0, subscriptions: subs.length, sent: res.sent };
  }

  setTimeout(() => {
    void sendPushToUser(userId, payload);
  }, safeDelay * 1000);

  return { scheduled: true, delaySec: safeDelay, subscriptions: subs.length };
}

function getTimePartsInTz(date: Date, timeZone: string): { hhmm: string; minutes: number; weekday: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hour12: false,
    }).formatToParts(date);
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24;
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    const wk = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
    const wkMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const hh = String(hour).padStart(2, '0');
    const mm = String(minute).padStart(2, '0');
    return {
      hhmm: `${hh}:${mm}`,
      minutes: hour * 60 + minute,
      weekday: wkMap[wk] ?? date.getDay(),
    };
  } catch {
    const h = date.getHours();
    const m = date.getMinutes();
    return {
      hhmm: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
      minutes: h * 60 + m,
      weekday: date.getDay(),
    };
  }
}

function hhmmToMin(hhmm: string): number {
  const parts = String(hhmm || '').split(':').map(Number);
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return -1;
  return parts[0] * 60 + parts[1];
}

function minToHhmm(totalMin: number): string {
  const m = Math.max(0, Math.min(23 * 60 + 59, Number(totalMin) || 0));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return `${String(h).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

interface EffectiveCfg {
  reminder_key: string;
  mode: 'every_30m' | 'window_10m' | 'hourly' | 'daily' | 'weekdays';
  startMin?: number;
  endMin?: number;
  intervalMin?: number;
  targetTime?: string;
  title: string;
  actionType: 'water' | 'meal' | 'sleep' | 'none';
  mealType?: string;
}

function getEffectiveReminderConfig(r: Record<string, any>): EffectiveCfg {
  const key = String(r.reminder_key || '');
  const freq = String(r.frequency || 'daily');
  const title = String(r.title || 'Wellness Reminder');
  const time = String(r.time || '08:00');

  if (key === 'water') {
    return {
      reminder_key: 'water',
      mode: 'every_30m',
      startMin: 6 * 60,
      endMin: 22 * 60 + 30,
      intervalMin: 30,
      title: 'Time to drink water (+200 ml hydration check-in)',
      actionType: 'water',
    };
  }
  if (key === 'breakfast') {
    return {
      reminder_key: 'breakfast',
      mode: 'window_10m',
      startMin: 8 * 60,
      endMin: 10 * 60,
      intervalMin: 10,
      mealType: 'Breakfast',
      title: "Breakfast reminder: log your healthy breakfast to complete today's goal",
      actionType: 'meal',
    };
  }
  if (key === 'lunch') {
    return {
      reminder_key: 'lunch',
      mode: 'window_10m',
      startMin: 12 * 60 + 30,
      endMin: 14 * 60,
      intervalMin: 10,
      mealType: 'Lunch',
      title: 'Lunch reminder: enjoy & log your balanced lunch to pause alerts',
      actionType: 'meal',
    };
  }
  if (key === 'dinner') {
    return {
      reminder_key: 'dinner',
      mode: 'window_10m',
      startMin: 19 * 60,
      endMin: 21 * 60,
      intervalMin: 10,
      mealType: 'Dinner',
      title: 'Dinner reminder: log your light, nutritious dinner',
      actionType: 'meal',
    };
  }
  if (key === 'bedtime') {
    const effectiveBedTime = !r.time || r.time === '22:15' ? '22:00' : String(r.time);
    return {
      reminder_key: 'bedtime',
      mode: 'daily',
      targetTime: effectiveBedTime,
      title: "It's time to sleep and keep good health!",
      actionType: 'sleep',
    };
  }
  if (freq === 'every_30m') {
    return {
      reminder_key: key,
      mode: 'every_30m',
      startMin: 6 * 60,
      endMin: 22 * 60 + 30,
      intervalMin: 30,
      title,
      actionType: 'none',
    };
  }
  if (freq === 'window_10m') {
    let st = hhmmToMin(time);
    if (st < 0) st = 8 * 60;
    return {
      reminder_key: key,
      mode: 'window_10m',
      startMin: st,
      endMin: Math.min(23 * 60 + 50, st + 120),
      intervalMin: 10,
      title,
      actionType: 'none',
    };
  }
  if (freq === 'hourly') {
    return {
      reminder_key: key,
      mode: 'hourly',
      startMin: 7 * 60,
      endMin: 22 * 60,
      intervalMin: 60,
      title,
      actionType: 'none',
    };
  }
  return {
    reminder_key: key,
    mode: freq === 'weekdays' ? 'weekdays' : 'daily',
    targetTime: time,
    title,
    actionType: 'none',
  };
}

function getFiredSet(userId: string, date: string): Set<string> {
  // Prune stale dates occasionally
  if (firedPushSlotsByDate.size > 4) {
    for (const k of firedPushSlotsByDate.keys()) {
      if (k !== date) firedPushSlotsByDate.delete(k);
    }
  }
  let dateMap = firedPushSlotsByDate.get(date);
  if (!dateMap) {
    dateMap = new Map();
    firedPushSlotsByDate.set(date, dateMap);
  }
  let userSet = dateMap.get(userId);
  if (!userSet) {
    userSet = new Set();
    dateMap.set(userId, userSet);
  }
  return userSet;
}

export async function evaluateAndDispatchDuePushes(): Promise<void> {
  const allSubs = loadAllSubscriptions();
  const remoteSubs = loadAllRemoteSubscriptions();
  if (allSubs.length === 0 && remoteSubs.length === 0) return;

  const userIdsWithSubs = new Set(allSubs.map((s) => s.userId));
  const users = getWorksheetRows('Users') as StoredUserRow[];
  const now = new Date();

  const dispatchRemindersForSchedule = async (
    scopeId: string,
    tz: string,
    reminders: Array<Record<string, any>>,
    state: {
      waterMl: number;
      waterGoalMl: number;
      meals: Record<string, boolean>;
      sleepMin: number;
    },
    sendFn: (payload: PushMessagePayload) => Promise<void>
  ) => {
    const today = formatDateInTz(now, tz);
    const { minutes: nowMin, weekday } = getTimePartsInTz(now, tz);
    const isWeekday = weekday >= 1 && weekday <= 5;
    const firedSet = getFiredSet(scopeId, today);

    for (const r of reminders) {
      const enabled = String(r.enabled) === 'true' || r.enabled === true;
      if (!enabled) continue;

      const cfg = getEffectiveReminderConfig(r);
      if (cfg.reminder_key === 'water' && state.waterMl >= state.waterGoalMl) continue;
      if (cfg.mealType && state.meals[cfg.mealType]) continue;
      if (cfg.reminder_key === 'bedtime' && state.sleepMin > 0) continue;

      let hit = false;
      let slotHhmm = '';

      if (cfg.mode === 'every_30m' || cfg.mode === 'window_10m' || cfg.mode === 'hourly') {
        const startMin = cfg.startMin ?? 0;
        const endMin = cfg.endMin ?? 0;
        const step = cfg.intervalMin || 30;
        if (nowMin >= startMin && nowMin <= endMin) {
          const offset = nowMin - startMin;
          if (offset % step === 0) {
            slotHhmm = minToHhmm(nowMin);
            hit = true;
          }
        }
      } else {
        if (cfg.mode === 'weekdays' && !isWeekday) continue;
        const targetMin = hhmmToMin(cfg.targetTime || '');
        if (targetMin >= 0 && nowMin === targetMin) {
          slotHhmm = cfg.targetTime || minToHhmm(targetMin);
          hit = true;
        }
      }

      if (!hit || !slotHhmm) continue;

      const dedupId = `${String(r.id || cfg.reminder_key || cfg.title)}@${slotHhmm}`;
      if (firedSet.has(dedupId)) continue;
      firedSet.add(dedupId);

      const url =
        cfg.actionType === 'water'
          ? './?page=water'
          : cfg.actionType === 'meal'
          ? `./?page=nutrition&meal=${encodeURIComponent(cfg.mealType || 'Breakfast')}`
          : cfg.actionType === 'sleep'
          ? './?page=sleep'
          : './?page=notifications';

      await sendFn({
        title: 'Healthy Life Reminder',
        body: cfg.title,
        tag: `hl_${cfg.reminder_key || 'reminder'}`,
        url,
        reminderKey: cfg.reminder_key,
        actionType: cfg.actionType,
        mealType: cfg.mealType,
      });
    }
  };

  for (const userRow of users) {
    const userId = String(userRow.user_id);
    if (!userIdsWithSubs.has(userId)) continue;

    const profile = serializeUserProfile(userRow);
    if (profile.privacy && profile.privacy.allowLocalReminders === false) continue;

    const tz = profile.timezone || 'Asia/Kolkata';
    const today = formatDateInTz(now, tz);
    const waterGoalMl = Math.round((profile.goals?.waterLitres || 3) * 1000);
    const waterMl = getUserRows('Water_Tracking', userId)
      .filter((r) => r.date === today)
      .reduce((s, r) => s + Number(r.amount_ml || 0), 0);
    const foodRows = getUserRows('Food_Tracking', userId).filter((r) => r.date === today);
    const meals: Record<string, boolean> = {
      Breakfast: foodRows.some((r) => r.meal_type === 'Breakfast'),
      Lunch: foodRows.some((r) => r.meal_type === 'Lunch'),
      Dinner: foodRows.some((r) => r.meal_type === 'Dinner'),
    };
    const sleepMin = getUserRows('Sleep_Tracking', userId)
      .filter((r) => r.date === today)
      .reduce((s, r) => s + Number(r.duration_min || 0), 0);
    const reminders = getUserRows('Notifications', userId);

    await dispatchRemindersForSchedule(
      userId,
      tz,
      reminders,
      { waterMl, waterGoalMl, meals, sleepMin },
      async (payload) => {
        await sendPushToUser(userId, payload);
      }
    );
  }

  for (const rsub of remoteSubs) {
    const tz = rsub.timezone || 'Asia/Kolkata';
    const today = formatDateInTz(now, tz);
    const isToday = rsub.dailyState?.date === today;
    const state = {
      waterMl: isToday ? Number(rsub.dailyState?.waterMl || 0) : 0,
      waterGoalMl: Number(rsub.dailyState?.waterGoalMl || 3000),
      meals: {
        Breakfast: Boolean(isToday && rsub.dailyState?.meals?.Breakfast),
        Lunch: Boolean(isToday && rsub.dailyState?.meals?.Lunch),
        Dinner: Boolean(isToday && rsub.dailyState?.meals?.Dinner),
      },
      sleepMin: isToday ? Number(rsub.dailyState?.sleepMin || 0) : 0,
    };
    const fakeSub: StoredPushSubscription = {
      id: rsub.id,
      userId: rsub.id,
      endpoint: rsub.endpoint,
      keys: rsub.keys,
      deviceLabel: rsub.deviceLabel,
      createdAt: rsub.createdAt,
      updatedAt: rsub.updatedAt,
    };
    await dispatchRemindersForSchedule(`remote_${rsub.id}`, tz, rsub.reminders || [], state, async (payload) => {
      await sendPushNotification(fakeSub, payload);
    });
  }
}

export function startPushScheduler() {
  initPushService();
  if (schedulerHandle) clearInterval(schedulerHandle);
  schedulerHandle = setInterval(() => {
    evaluateAndDispatchDuePushes().catch((err) => {
      console.warn('[PushScheduler] tick error:', err?.message || err);
    });
  }, 25000);
}
