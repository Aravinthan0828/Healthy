import fs from 'fs';
import path from 'path';
import * as XLSXMod from 'xlsx';

const XLSX: typeof XLSXMod = (XLSXMod as any).default ?? XLSXMod;
import {
  WORKSHEET_NAMES,
  WorksheetName,
  UserProfile,
  DEFAULT_GOALS,
  DEFAULT_PRIVACY,
} from '../src/shared/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const EXCEL_PATH = path.join(DATA_DIR, 'healthy_life_db.xlsx');

export interface StoredUserRow {
  id: string;
  user_id: string;
  full_name: string;
  dob: string;
  age: number;
  mobile: string;
  gender: 'male' | 'female' | 'other';
  email: string;
  password_hash: string; // scrypt salt:hash — NEVER plain text
  theme_preset: 'theme_a' | 'theme_b';
  dark_mode: string; // 'true' | 'false'
  timezone: string;
  profile_picture: string;
  goals_json: string;
  privacy_json: string;
  apps_script_url: string;
  created_at: string;
  updated_at: string;
}

export type AnySheetRow = Record<string, any>;

const SHEET_HEADERS: Record<WorksheetName, string[]> = {
  Users: [
    'id',
    'user_id',
    'full_name',
    'dob',
    'age',
    'mobile',
    'gender',
    'email',
    'password_hash',
    'theme_preset',
    'dark_mode',
    'timezone',
    'profile_picture',
    'goals_json',
    'privacy_json',
    'apps_script_url',
    'created_at',
    'updated_at',
  ],
  Daily_Activities: [
    'id',
    'user_id',
    'date',
    'type',
    'ref_id',
    'title',
    'completed',
    'time',
    'value',
    'unit',
    'notes',
    'created_at',
    'updated_at',
  ],
  Water_Tracking: [
    'id',
    'user_id',
    'date',
    'amount_ml',
    'time',
    'goal_litres',
    'notes',
    'created_at',
    'updated_at',
  ],
  Food_Tracking: [
    'id',
    'user_id',
    'date',
    'meal_type',
    'food_name',
    'category',
    'diet_type',
    'quantity',
    'unit',
    'meal_time',
    'calories',
    'protein_g',
    'carbs_g',
    'fat_g',
    'fibre_g',
    'fruit_servings',
    'veg_servings',
    'added_sugar_g',
    'natural_sugar_g',
    'sugar_source',
    'notes',
    'created_at',
    'updated_at',
  ],
  Exercise_Tracking: [
    'id',
    'user_id',
    'date',
    'activity_name',
    'category',
    'start_time',
    'end_time',
    'duration_min',
    'intensity',
    'calories_est',
    'notes',
    'created_at',
    'updated_at',
  ],
  Sleep_Tracking: [
    'id',
    'user_id',
    'date',
    'bedtime',
    'wakeup_time',
    'duration_min',
    'quality',
    'interruptions',
    'notes',
    'created_at',
    'updated_at',
  ],
  Body_Tracking: [
    'id',
    'user_id',
    'date',
    'height_cm',
    'weight_kg',
    'bmi',
    'waist_cm',
    'chest_cm',
    'hip_cm',
    'arm_cm',
    'notes',
    'created_at',
    'updated_at',
  ],
  Custom_Habits: [
    'id',
    'user_id',
    'date',
    'title',
    'category',
    'target_time',
    'is_predefined',
    'active',
    'created_at',
    'updated_at',
  ],
  Notifications: [
    'id',
    'user_id',
    'date',
    'reminder_key',
    'title',
    'time',
    'enabled',
    'frequency',
    'channel',
    'created_at',
    'updated_at',
  ],
  Daily_Reports: [
    'id',
    'user_id',
    'date',
    'completion_pct',
    'water_ml',
    'exercise_min',
    'protein_g',
    'fruit_servings',
    'veg_servings',
    'added_sugar_g',
    'sleep_min',
    'habits_done',
    'habits_total',
    'weight_kg',
    'meals_logged',
    'summary_json',
    'created_at',
    'updated_at',
  ],
};

type WorkbookCache = Record<WorksheetName, AnySheetRow[]>;

let cache: WorkbookCache | null = null;
let writeChain: Promise<void> = Promise.resolve();

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function emptyCache(): WorkbookCache {
  return {
    Users: [],
    Daily_Activities: [],
    Water_Tracking: [],
    Food_Tracking: [],
    Exercise_Tracking: [],
    Sleep_Tracking: [],
    Body_Tracking: [],
    Custom_Habits: [],
    Notifications: [],
    Daily_Reports: [],
  };
}

function loadFromDisk(): WorkbookCache {
  ensureDataDir();
  if (!fs.existsSync(EXCEL_PATH)) {
    const initial = emptyCache();
    writeWorkbookToDisk(initial);
    return initial;
  }
  const fileBuf = fs.readFileSync(EXCEL_PATH);
  const wb = XLSX.read(fileBuf, { type: 'buffer' });
  const data = emptyCache();
  for (const name of WORKSHEET_NAMES) {
    const sheet = wb.Sheets[name];
    if (sheet) {
      data[name] = XLSX.utils.sheet_to_json<AnySheetRow>(sheet, { defval: '' });
    }
  }
  return data;
}

function sanitizeExcelRow(row: AnySheetRow): AnySheetRow {
  const out: AnySheetRow = {};
  for (const [k, v] of Object.entries(row)) {
    if (typeof v === 'string' && v.length > 32767) {
      out[k] = v.slice(0, 32767);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function writeWorkbookToDisk(data: WorkbookCache) {
  ensureDataDir();
  const wb = XLSX.utils.book_new();
  for (const name of WORKSHEET_NAMES) {
    const headers = SHEET_HEADERS[name];
    const rows = (data[name] || []).map(sanitizeExcelRow);
    const sheet = XLSX.utils.json_to_sheet(rows, { header: headers });
    XLSX.utils.book_append_sheet(wb, sheet, name);
  }
  const tmpPath = `${EXCEL_PATH}.tmp`;
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  fs.writeFileSync(tmpPath, buf);
  fs.renameSync(tmpPath, EXCEL_PATH);
}

function getCache(): WorkbookCache {
  if (!cache) {
    cache = loadFromDisk();
  }
  return cache;
}

async function persist(): Promise<void> {
  const snapshot = getCache();
  const next = writeChain.catch(() => {}).then(() => {
    writeWorkbookToDisk(snapshot);
  });
  writeChain = next;
  await next;
}

export function getWorksheetRows(sheet: WorksheetName): AnySheetRow[] {
  return getCache()[sheet];
}

export function getUserRows(sheet: WorksheetName, userId: string): AnySheetRow[] {
  return getCache()[sheet].filter((r) => String(r.user_id) === String(userId));
}

export async function insertRow(sheet: WorksheetName, row: AnySheetRow): Promise<AnySheetRow> {
  const db = getCache();
  db[sheet].push(row);
  try {
    await persist();
  } catch (err) {
    db[sheet].pop();
    throw err;
  }
  return row;
}

export async function insertManyRows(sheet: WorksheetName, rows: AnySheetRow[]): Promise<void> {
  if (rows.length === 0) return;
  const db = getCache();
  const startIdx = db[sheet].length;
  db[sheet].push(...rows);
  try {
    await persist();
  } catch (err) {
    db[sheet].splice(startIdx, rows.length);
    throw err;
  }
}

export async function updateUserRow(
  sheet: WorksheetName,
  id: string,
  userId: string,
  patch: Record<string, any>
): Promise<AnySheetRow | null> {
  const db = getCache();
  const idx = db[sheet].findIndex(
    (r) => String(r.id) === String(id) && String(r.user_id) === String(userId)
  );
  if (idx === -1) return null;
  const updated = {
    ...db[sheet][idx],
    ...patch,
    id: db[sheet][idx].id,
    user_id: db[sheet][idx].user_id,
    updated_at: new Date().toISOString(),
  };
  db[sheet][idx] = updated;
  await persist();
  return updated;
}

export async function deleteUserRow(
  sheet: WorksheetName,
  id: string,
  userId: string
): Promise<boolean> {
  const db = getCache();
  const before = db[sheet].length;
  db[sheet] = db[sheet].filter(
    (r) => !(String(r.id) === String(id) && String(r.user_id) === String(userId))
  );
  if (db[sheet].length === before) return false;
  await persist();
  return true;
}

export async function deleteAllUserData(userId: string): Promise<void> {
  const db = getCache();
  for (const name of WORKSHEET_NAMES) {
    db[name] = db[name].filter((r) => String(r.user_id) !== String(userId));
  }
  await persist();
}

export function serializeUserProfile(row: StoredUserRow): UserProfile {
  let goals = DEFAULT_GOALS;
  let privacy = DEFAULT_PRIVACY;
  try {
    if (row.goals_json) goals = { ...DEFAULT_GOALS, ...JSON.parse(row.goals_json) };
  } catch {
    goals = DEFAULT_GOALS;
  }
  try {
    if (row.privacy_json) privacy = { ...DEFAULT_PRIVACY, ...JSON.parse(row.privacy_json) };
  } catch {
    privacy = DEFAULT_PRIVACY;
  }
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    full_name: String(row.full_name),
    dob: String(row.dob),
    age: Number(row.age) || 0,
    mobile: String(row.mobile),
    gender: (row.gender as UserProfile['gender']) || 'other',
    email: String(row.email),
    theme_preset: row.theme_preset === 'theme_b' ? 'theme_b' : 'theme_a',
    dark_mode: String(row.dark_mode) === 'true',
    timezone: String(row.timezone || 'Asia/Kolkata'),
    profile_picture: String(row.profile_picture || ''),
    goals,
    privacy,
    apps_script_url: String(row.apps_script_url || ''),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export function buildUserExcelBuffer(userId: string): Buffer {
  const db = getCache();
  const wb = XLSX.utils.book_new();
  for (const name of WORKSHEET_NAMES) {
    const headers = SHEET_HEADERS[name].filter((h) => h !== 'password_hash');
    const userRows = db[name]
      .filter((r) => String(r.user_id) === String(userId))
      .map((r) => {
        if (name === 'Users') {
          const { password_hash: _omit, ...safe } = r;
          return sanitizeExcelRow(safe);
        }
        return sanitizeExcelRow(r);
      });
    const sheet = XLSX.utils.json_to_sheet(userRows, { header: headers });
    XLSX.utils.book_append_sheet(wb, sheet, name);
  }
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

export async function importUserExcelBuffer(
  userId: string,
  buffer: Buffer
): Promise<Record<string, number>> {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const db = getCache();
  const counts: Record<string, number> = {};
  for (const name of WORKSHEET_NAMES) {
    if (name === 'Users') continue; // Never overwrite credentials from import
    const sheet = wb.Sheets[name];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json<AnySheetRow>(sheet, { defval: '' });
    let added = 0;
    const existingIds = new Set(
      db[name].filter((r) => String(r.user_id) === String(userId)).map((r) => String(r.id))
    );
    for (const row of rows) {
      const id = String(row.id || '').trim();
      if (!id || existingIds.has(id)) continue;
      db[name].push({
        ...row,
        user_id: userId, // Enforce ownership to authenticated user
      });
      existingIds.add(id);
      added++;
    }
    counts[name] = added;
  }
  await persist();
  return counts;
}
