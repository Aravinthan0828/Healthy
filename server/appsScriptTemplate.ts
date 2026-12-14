export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * ============================================================================
 * HEALTHY LIFE — GOOGLE APPS SCRIPT BACKEND (Code.gs)
 * ============================================================================
 * Setup Instructions:
 * 1. Open Google Sheets (https://sheets.new) and name it "Healthy Life Database".
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any code in Code.gs and paste this entire script.
 * 4. (Optional Security) Click Project Settings (gear icon) -> Script Properties
 *    -> Add Property: Key = API_SECRET, Value = your-secret-passphrase.
 * 5. Click Deploy -> New deployment -> Select type: "Web app":
 *      - Execute as: "Me"
 *      - Who has access: "Anyone"
 * 6. Copy the Web App URL (https://script.google.com/macros/s/.../exec)
 *    and paste it in Healthy Life -> Settings -> Google Sheets Sync.
 */

const WORKSHEETS = [
  'Users',
  'Daily_Activities',
  'Water_Tracking',
  'Food_Tracking',
  'Exercise_Tracking',
  'Sleep_Tracking',
  'Body_Tracking',
  'Custom_Habits',
  'Notifications',
  'Daily_Reports',
];

const DEFAULT_HEADERS = {
  Users: ['id', 'user_id', 'full_name', 'dob', 'age', 'mobile', 'gender', 'email', 'theme_preset', 'dark_mode', 'timezone', 'created_at', 'updated_at'],
  Daily_Activities: ['id', 'user_id', 'date', 'type', 'ref_id', 'title', 'completed', 'time', 'value', 'unit', 'notes', 'created_at', 'updated_at'],
  Water_Tracking: ['id', 'user_id', 'date', 'amount_ml', 'time', 'goal_litres', 'notes', 'created_at', 'updated_at'],
  Food_Tracking: ['id', 'user_id', 'date', 'meal_type', 'food_name', 'category', 'diet_type', 'quantity', 'unit', 'meal_time', 'calories', 'protein_g', 'carbs_g', 'fat_g', 'fibre_g', 'fruit_servings', 'veg_servings', 'added_sugar_g', 'natural_sugar_g', 'sugar_source', 'notes', 'created_at', 'updated_at'],
  Exercise_Tracking: ['id', 'user_id', 'date', 'activity_name', 'category', 'start_time', 'end_time', 'duration_min', 'intensity', 'calories_est', 'notes', 'created_at', 'updated_at'],
  Sleep_Tracking: ['id', 'user_id', 'date', 'bedtime', 'wakeup_time', 'duration_min', 'quality', 'interruptions', 'notes', 'created_at', 'updated_at'],
  Body_Tracking: ['id', 'user_id', 'date', 'height_cm', 'weight_kg', 'bmi', 'waist_cm', 'chest_cm', 'hip_cm', 'arm_cm', 'notes', 'created_at', 'updated_at'],
  Custom_Habits: ['id', 'user_id', 'date', 'title', 'category', 'target_time', 'is_predefined', 'active', 'created_at', 'updated_at'],
  Notifications: ['id', 'user_id', 'date', 'reminder_key', 'title', 'time', 'enabled', 'frequency', 'channel', 'created_at', 'updated_at'],
  Daily_Reports: ['id', 'user_id', 'date', 'completion_pct', 'water_ml', 'exercise_min', 'protein_g', 'fruit_servings', 'veg_servings', 'added_sugar_g', 'sleep_min', 'habits_done', 'habits_total', 'weight_kg', 'meals_logged', 'summary_json', 'created_at', 'updated_at'],
};

function setupAllWorksheets() {
  return getSpreadsheet();
}

function getSpreadsheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  WORKSHEETS.forEach(function (name) {
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    if (sheet.getLastRow() === 0 && DEFAULT_HEADERS[name]) {
      var headers = DEFAULT_HEADERS[name];
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  });
  return ss;
}

function authorizeRequest(body) {
  const secret = PropertiesService.getScriptProperties().getProperty('API_SECRET');
  if (secret && (!body || body.secret !== secret)) {
    throw new Error('Unauthorized: Invalid API secret');
  }
  if (!body || !body.userId) {
    throw new Error('Unauthorized: Missing userId');
  }
  return String(body.userId);
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function sanitizeRecord(record) {
  var copy = {};
  Object.keys(record || {}).forEach(function (k) {
    if (k !== 'password_hash' && k !== 'password') {
      copy[k] = record[k];
    }
  });
  return copy;
}

function doGet(e) {
  return jsonResponse({
    ok: true,
    service: 'Healthy Life Google Sheets Backend',
    worksheets: WORKSHEETS,
    timestamp: new Date().toISOString(),
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const userId = authorizeRequest(body);
    const ss = getSpreadsheet();
    const action = body.action || 'syncAll';

    // 1. Bulk Sync All 10 Worksheets (Upsert by record ID + user_id)
    if (action === 'syncAll' && body.sheets) {
      let totalSynced = 0;
      WORKSHEETS.forEach(function (sheetName) {
        const rows = body.sheets[sheetName];
        if (!Array.isArray(rows) || rows.length === 0) return;

        const sheet = ss.getSheetByName(sheetName);
        const headers = DEFAULT_HEADERS[sheetName] || Object.keys(sanitizeRecord(rows[0]));
        if (sheet.getLastRow() === 0) {
          sheet.appendRow(headers);
          sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
          sheet.setFrozenRows(1);
        }

        const existingData = sheet.getDataRange().getValues();
        const sheetHeaders = existingData[0];
        const idCol = sheetHeaders.indexOf('id');
        const userCol = sheetHeaders.indexOf('user_id');
        const rowById = {};

        for (var i = 1; i < existingData.length; i++) {
          if (String(existingData[i][userCol]) === userId) {
            rowById[String(existingData[i][idCol])] = i + 1;
          }
        }

        rows.forEach(function (rawRow) {
          if (String(rawRow.user_id) !== userId) return;
          var row = sanitizeRecord(rawRow);
          var values = sheetHeaders.map(function (h) {
            var val = row[h];
            if (val === undefined || val === null) return '';
            return typeof val === 'object' ? JSON.stringify(val) : val;
          });
          var existingRowNum = rowById[String(row.id)];
          if (existingRowNum) {
            sheet.getRange(existingRowNum, 1, 1, sheetHeaders.length).setValues([values]);
          } else {
            sheet.appendRow(values);
          }
          totalSynced++;
        });
      });

      return jsonResponse({ ok: true, syncedRows: totalSynced, timestamp: new Date().toISOString() });
    }

    // 2. Read User-Isolated Records
    if (action === 'read' && body.sheet) {
      const sheet = ss.getSheetByName(body.sheet);
      if (!sheet) throw new Error('Worksheet not found');
      const values = sheet.getDataRange().getValues();
      if (values.length < 2) return jsonResponse({ ok: true, records: [] });
      const headers = values[0];
      const userCol = headers.indexOf('user_id');
      const dateCol = headers.indexOf('date');
      const records = [];
      for (var r = 1; r < values.length; r++) {
        if (String(values[r][userCol]) !== userId) continue;
        if (body.date && dateCol >= 0 && String(values[r][dateCol]) !== String(body.date)) continue;
        var obj = {};
        headers.forEach(function (h, idx) {
          if (h !== 'password_hash') obj[h] = values[r][idx];
        });
        records.push(obj);
      }
      return jsonResponse({ ok: true, records: records });
    }

    // 3. Create Single Record
    if (action === 'create' && body.sheet && body.record) {
      const sheet = ss.getSheetByName(body.sheet);
      if (!sheet) throw new Error('Worksheet not found');
      const rec = sanitizeRecord(body.record);
      rec.user_id = userId;
      const headers = sheet.getLastRow() > 0 ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0] : (DEFAULT_HEADERS[body.sheet] || Object.keys(rec));
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(headers);
      }
      sheet.appendRow(
        headers.map(function (h) {
          var v = rec[h];
          if (v === undefined || v === null) return '';
          return typeof v === 'object' ? JSON.stringify(v) : v;
        })
      );
      return jsonResponse({ ok: true, record: rec });
    }

    // 4. Update Single Record (Enforces user_id Ownership)
    if (action === 'update' && body.sheet && body.id && body.patch) {
      const sheet = ss.getSheetByName(body.sheet);
      if (!sheet) throw new Error('Worksheet not found');
      const values = sheet.getDataRange().getValues();
      if (values.length < 2) return jsonResponse({ ok: false, error: 'Record not found' });
      const headers = values[0];
      const idCol = headers.indexOf('id');
      const userCol = headers.indexOf('user_id');
      const patch = sanitizeRecord(body.patch);
      for (var u = 1; u < values.length; u++) {
        if (String(values[u][idCol]) === String(body.id) && String(values[u][userCol]) === userId) {
          var updatedRow = headers.map(function (h, idx) {
            if (h === 'id' || h === 'user_id' || h === 'created_at') return values[u][idx];
            if (h === 'updated_at') return new Date().toISOString();
            if (patch[h] !== undefined) {
              return typeof patch[h] === 'object' ? JSON.stringify(patch[h]) : patch[h];
            }
            return values[u][idx];
          });
          sheet.getRange(u + 1, 1, 1, headers.length).setValues([updatedRow]);
          return jsonResponse({ ok: true, updated: true });
        }
      }
      return jsonResponse({ ok: false, error: 'Record not found or unauthorized' });
    }

    // 5. Delete Single Record (Enforces user_id Ownership)
    if (action === 'delete' && body.sheet && body.id) {
      const sheet = ss.getSheetByName(body.sheet);
      if (!sheet) throw new Error('Worksheet not found');
      const values = sheet.getDataRange().getValues();
      if (values.length < 2) return jsonResponse({ ok: true, deleted: false });
      const headers = values[0];
      const idCol = headers.indexOf('id');
      const userCol = headers.indexOf('user_id');
      for (var rowIdx = values.length - 1; rowIdx >= 1; rowIdx--) {
        if (
          String(values[rowIdx][idCol]) === String(body.id) &&
          String(values[rowIdx][userCol]) === userId
        ) {
          sheet.deleteRow(rowIdx + 1);
          return jsonResponse({ ok: true, deleted: true });
        }
      }
      return jsonResponse({ ok: true, deleted: false });
    }

    return jsonResponse({ ok: false, error: 'Unsupported action' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
`;
