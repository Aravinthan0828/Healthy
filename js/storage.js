(function (global) {
  'use strict';

  var D = global.HLData;
  var DB_KEY = 'hl_static_db_v1';
  var PASSKEYS_KEY = 'hl_static_passkeys_v1';
  var KNOWN_PASSKEYS_KEY = 'hl_known_passkeys_v1';
  var RESET_KEY = 'hl_static_resets_v1';
  var SESSION_KEY = 'hl_static_session_v1';
  var PUSH_RELAY_URL_KEY = 'hl_push_server_url_v1';
  var DEFAULT_PUSH_RELAY_URL = 'https://ais-pre-v5w4fyqgmcaem7rw7gfpyi-325812571258.asia-northeast1.run.app';

  var memoryToken = null;
  var serverModePromise = null;
  var isServerAvailable = false;

  function isStaticOnlyOrigin() {
    if (typeof window === 'undefined') return true;
    if (window.location.protocol === 'file:') return true;
    return /\.github\.io$/i.test(window.location.hostname || '');
  }

  function normalizePushRelayUrl(raw) {
    var s = String(raw || '').trim().replace(/\/+$/, '');
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    return s;
  }

  function getRemotePushBaseUrl() {
    try {
      var saved = normalizePushRelayUrl(localStorage.getItem(PUSH_RELAY_URL_KEY) || '');
      if (saved) return saved;
    } catch (e) {}
    return DEFAULT_PUSH_RELAY_URL;
  }

  function setRemotePushBaseUrl(raw) {
    var clean = normalizePushRelayUrl(raw);
    try {
      if (clean) localStorage.setItem(PUSH_RELAY_URL_KEY, clean);
      else localStorage.removeItem(PUSH_RELAY_URL_KEY);
    } catch (e) {}
    return getRemotePushBaseUrl();
  }

  function remoteRelayFetch(path, options) {
    options = options || {};
    var base = getRemotePushBaseUrl();
    if (!base) {
      var noUrlErr = new Error('No live Push Server URL configured.');
      noUrlErr.code = 'PUSH_RELAY_UNAVAILABLE';
      return Promise.reject(noUrlErr);
    }
    var headers = new Headers(options.headers || {});
    if (!headers.has('Accept')) headers.set('Accept', 'application/json');
    if (!headers.has('Content-Type') && options.body) headers.set('Content-Type', 'application/json');
    return fetch(base + path, Object.assign({ cache: 'no-store', credentials: 'omit' }, options, { headers: headers }))
      .then(function (res) {
        var ct = res.headers.get('content-type') || '';
        if (ct.indexOf('application/json') !== -1) {
          return res.json().then(function (data) {
            if (!res.ok) {
              var apiErr = new Error((data && data.error) || 'Push server error (' + res.status + ').');
              if (res.status === 401 || res.status === 403 || res.status === 404) {
                apiErr.code = 'PUSH_RELAY_UNAVAILABLE';
              }
              throw apiErr;
            }
            return data;
          });
        }
        var htmlErr = new Error('The Push Server URL requires publishing/sign-in or returned HTTP ' + res.status + '.');
        htmlErr.code = 'PUSH_RELAY_UNAVAILABLE';
        throw htmlErr;
      })
      .catch(function (err) {
        if (!err || !err.code) {
          var wrapped = new Error('Cannot reach push relay at ' + base + '. Publish the live app URL or install the Android APK.');
          wrapped.code = 'PUSH_RELAY_UNAVAILABLE';
          throw wrapped;
        }
        throw err;
      });
  }

  function resolveApiUrls(relPath) {
    var clean = String(relPath || '').replace(/^\.\//, '');
    var candidates = ['./' + clean];
    if (typeof window !== 'undefined' && window.location.pathname && window.location.pathname !== '/') {
      candidates.push('/' + clean);
    }
    return candidates;
  }

  function probeServer(forceRetry) {
    if (serverModePromise && !forceRetry) return serverModePromise;
    if (isStaticOnlyOrigin()) {
      isServerAvailable = false;
      return Promise.resolve(false);
    }
    var attemptUrl = function (url, timeoutMs) {
      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs) : null;
      return fetch(url, {
        cache: 'no-store',
        credentials: 'include',
        headers: { Accept: 'application/json' },
        signal: controller ? controller.signal : undefined,
      })
        .then(function (res) {
          if (timer) clearTimeout(timer);
          var ct = res.headers.get('content-type') || '';
          if (!res.ok || ct.indexOf('application/json') === -1) return false;
          return res.json().then(function (j) { return Boolean(j && j.ok); }).catch(function () { return false; });
        })
        .catch(function () {
          if (timer) clearTimeout(timer);
          return false;
        });
    };
    var urls = resolveApiUrls('api/health');
    var attemptProbe = function (timeoutMs) {
      return attemptUrl(urls[0], timeoutMs).then(function (ok) {
        if (ok || urls.length < 2) return ok;
        return attemptUrl(urls[1], timeoutMs);
      });
    };
    serverModePromise = attemptProbe(6000)
      .then(function (ok) {
        if (ok) return true;
        return attemptProbe(6000);
      })
      .then(function (ok) {
        isServerAvailable = ok;
        if (!ok) {
          serverModePromise = null;
        }
        return ok;
      });
    return serverModePromise;
  }

  function apiFetch(url, options) {
    options = options || {};
    var headers = new Headers(options.headers || {});
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }
    if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    if (memoryToken && !headers.has('Authorization')) {
      headers.set('Authorization', 'Bearer ' + memoryToken);
    }
    return fetch(url, Object.assign({ cache: 'no-store' }, options, { headers: headers, credentials: 'include' })).then(function (res) {
      var refreshed = res.headers.get('X-Refreshed-Token');
      if (refreshed) memoryToken = refreshed;
      if (res.status === 204) {
        isServerAvailable = true;
        return undefined;
      }
      var ct = res.headers.get('content-type') || '';
      if (ct.indexOf('application/json') !== -1) {
        return res.json().then(function (data) {
          if (!res.ok) throw new Error((data && data.error) || 'Request failed (' + res.status + ')');
          isServerAvailable = true;
          serverModePromise = Promise.resolve(true);
          return data;
        });
      }
      if (!res.ok) throw new Error('Request failed (' + res.status + ')');
      return res.text();
    });
  }

  // ── LOCAL BROWSER 10-WORKSHEET ENGINE (FOR GITHUB PAGES / OFFLINE) ──────────
  function emptyDb() {
    var db = {};
    D.WORKSHEET_NAMES.forEach(function (name) { db[name] = []; });
    return db;
  }

  function loadDb() {
    try {
      var raw = localStorage.getItem(DB_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      var db = emptyDb();
      if (parsed && typeof parsed === 'object') {
        D.WORKSHEET_NAMES.forEach(function (name) {
          if (Array.isArray(parsed[name])) db[name] = parsed[name];
        });
      }
      return db;
    } catch (e) {
      return emptyDb();
    }
  }

  function saveDb(db) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }

  function loadJsonMap(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJsonMap(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  function hashPasswordLocal(password, salt) {
    var str = String(salt || '') + ':' + String(password || '');
    if (global.crypto && global.crypto.subtle && typeof TextEncoder !== 'undefined') {
      return global.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
        var bytes = new Uint8Array(buf);
        var hex = '';
        for (var i = 0; i < bytes.length; i++) {
          hex += ('0' + bytes[i].toString(16)).slice(-2);
        }
        return salt + '$' + hex;
      });
    }
    // Deterministic fallback hash if crypto.subtle unavailable
    var h = 2166136261;
    for (var j = 0; j < str.length; j++) {
      h ^= str.charCodeAt(j);
      h = Math.imul(h, 16777619);
    }
    return Promise.resolve(salt + '$' + (h >>> 0).toString(16));
  }

  function verifyPasswordLocal(password, storedHash) {
    var parts = String(storedHash || '').split('$');
    if (parts.length !== 2) return Promise.resolve(false);
    return hashPasswordLocal(password, parts[0]).then(function (computed) {
      return computed === storedHash;
    });
  }

  function parseJsonSafe(str, fallback) {
    try {
      return typeof str === 'string' ? JSON.parse(str) : (str || fallback);
    } catch (e) {
      return fallback;
    }
  }

  function serializeUser(row) {
    if (!row) return null;
    var goals = Object.assign({}, D.DEFAULT_GOALS, parseJsonSafe(row.goals_json, {}));
    var privacy = Object.assign({}, D.DEFAULT_PRIVACY, parseJsonSafe(row.privacy_json, {}));
    return {
      id: row.id,
      user_id: row.user_id,
      full_name: row.full_name,
      dob: row.dob,
      age: Number(row.age || D.calculateAgeFromDob(row.dob)),
      mobile: row.mobile,
      gender: row.gender || 'other',
      email: row.email,
      theme_preset: row.theme_preset === 'theme_a' ? 'theme_a' : 'theme_b',
      dark_mode: String(row.dark_mode) === 'true' || row.dark_mode === true,
      timezone: row.timezone || 'Asia/Kolkata',
      profile_picture: row.profile_picture || '',
      goals: goals,
      privacy: privacy,
      apps_script_url: row.apps_script_url || D.DEFAULT_APPS_SCRIPT_URL,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  function getSessionUserIdLocal() {
    var s = loadJsonMap(SESSION_KEY, null) || loadJsonMapSession(SESSION_KEY, null);
    if (!s || !s.userId) return null;
    if (s.exp && Date.now() > s.exp) {
      clearSessionLocal();
      return null;
    }
    return s.userId;
  }

  function loadJsonMapSession(key, fallback) {
    try {
      var raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  var SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes

  function saveSessionLocal(userId) {
    var payload = {
      userId: userId,
      exp: Date.now() + SESSION_TTL_MS,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    sessionStorage.removeItem(SESSION_KEY);
  }

  function touchSessionLocal() {
    var s = loadJsonMap(SESSION_KEY, null) || loadJsonMapSession(SESSION_KEY, null);
    if (!s || !s.userId) return;
    if (s.exp && Date.now() > s.exp) {
      clearSessionLocal();
      return;
    }
    saveSessionLocal(s.userId);
  }

  function clearSessionLocal() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  function getUserRowsLocal(db, sheet, userId) {
    return (db[sheet] || []).filter(function (r) {
      return String(r.user_id) === String(userId);
    });
  }

  function computeDashboardLocal(db, userId, date, userRow) {
    var profile = serializeUser(userRow);
    var goals = profile.goals;

    var waterRows = getUserRowsLocal(db, 'Water_Tracking', userId).filter(function (r) { return r.date === date; });
    var exerciseRows = getUserRowsLocal(db, 'Exercise_Tracking', userId).filter(function (r) { return r.date === date; });
    var foodRows = getUserRowsLocal(db, 'Food_Tracking', userId).filter(function (r) { return r.date === date; });
    var sleepRows = getUserRowsLocal(db, 'Sleep_Tracking', userId).filter(function (r) { return r.date === date; });
    var habitDefs = getUserRowsLocal(db, 'Custom_Habits', userId).filter(function (h) { return String(h.active) !== 'false'; });
    var activityRows = getUserRowsLocal(db, 'Daily_Activities', userId).filter(function (r) { return r.date === date && r.type === 'habit'; });
    var bodyRows = getUserRowsLocal(db, 'Body_Tracking', userId).slice().sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });

    var waterMl = waterRows.reduce(function (s, r) { return s + Number(r.amount_ml || 0); }, 0);
    var waterGoalMl = Math.round((goals.waterLitres || 3) * 1000);
    var exerciseMin = exerciseRows.reduce(function (s, r) { return s + Number(r.duration_min || 0); }, 0);
    var caloriesBurned = exerciseRows.reduce(function (s, r) { return s + Number(r.calories_est || 0); }, 0);

    var caloriesIn = foodRows.reduce(function (s, r) { return s + Number(r.calories || 0); }, 0);
    var proteinG = foodRows.reduce(function (s, r) { return s + Number(r.protein_g || 0); }, 0);
    var carbsG = foodRows.reduce(function (s, r) { return s + Number(r.carbs_g || 0); }, 0);
    var fatG = foodRows.reduce(function (s, r) { return s + Number(r.fat_g || 0); }, 0);
    var fibreG = foodRows.reduce(function (s, r) { return s + Number(r.fibre_g || 0); }, 0);
    var fruitServings = foodRows.reduce(function (s, r) { return s + Number(r.fruit_servings || 0); }, 0);
    var vegServings = foodRows.reduce(function (s, r) { return s + Number(r.veg_servings || 0); }, 0);
    var addedSugarG = foodRows.reduce(function (s, r) { return s + Number(r.added_sugar_g || 0); }, 0);
    var naturalSugarG = foodRows.reduce(function (s, r) { return s + Number(r.natural_sugar_g || 0); }, 0);
    var sleepMin = sleepRows.reduce(function (s, r) { return s + Number(r.duration_min || 0); }, 0);

    var mealsStatus = {
      breakfast: foodRows.some(function (r) { return r.meal_type === 'Breakfast'; }),
      lunch: foodRows.some(function (r) { return r.meal_type === 'Lunch'; }),
      dinner: foodRows.some(function (r) { return r.meal_type === 'Dinner'; }),
    };

    var completedSet = {};
    activityRows.forEach(function (a) {
      if (String(a.completed) === 'true' || a.completed === true) {
        completedSet[String(a.ref_id)] = true;
      }
    });
    var habitsTotal = habitDefs.length;
    var habitsDone = habitDefs.filter(function (h) { return Boolean(completedSet[String(h.id)]); }).length;

    var sugarFreeFlag = getUserRowsLocal(db, 'Daily_Activities', userId).some(function (r) {
      return r.date === date && r.type === 'sugar_free' && (String(r.completed) === 'true' || r.completed === true);
    });
    var sugarFreeDay = addedSugarG === 0 && (sugarFreeFlag || foodRows.length > 0);

    var waterScore = Math.min(1, waterMl / Math.max(1, waterGoalMl));
    var exerciseScore = Math.min(1, exerciseMin / Math.max(1, goals.exerciseMinutes));
    var proteinScore = Math.min(1, proteinG / Math.max(1, goals.proteinGrams));
    var produceScore = Math.min(1, (fruitServings + vegServings) / Math.max(1, goals.fruitServings + goals.vegServings));
    var sleepScore = Math.min(1, sleepMin / Math.max(1, goals.sleepHours * 60));
    var habitScore = habitsTotal > 0 ? habitsDone / habitsTotal : 0;
    var mealScore = ((mealsStatus.breakfast ? 1 : 0) + (mealsStatus.lunch ? 1 : 0) + (mealsStatus.dinner ? 1 : 0)) / 3;
    var sugarScore = addedSugarG <= goals.addedSugarLimitGrams
      ? 1
      : Math.max(0, 1 - (addedSugarG - goals.addedSugarLimitGrams) / 50);

    var completionPct = Math.round(
      (waterScore * 0.15 +
        exerciseScore * 0.18 +
        proteinScore * 0.12 +
        produceScore * 0.12 +
        sleepScore * 0.13 +
        habitScore * 0.15 +
        mealScore * 0.1 +
        sugarScore * 0.05) * 100
    );

    var allActiveDates = {};
    ['Water_Tracking', 'Exercise_Tracking', 'Food_Tracking', 'Sleep_Tracking', 'Daily_Activities'].forEach(function (sheet) {
      getUserRowsLocal(db, sheet, userId).forEach(function (r) {
        if (r.date) allActiveDates[String(r.date)] = true;
      });
    });

    var streakDays = 0;
    var cursor = new Date(date + 'T12:00:00Z');
    for (var i = 0; i < 60; i++) {
      var iso = cursor.toISOString().slice(0, 10);
      if (allActiveDates[iso]) {
        streakDays++;
        cursor.setUTCDate(cursor.getUTCDate() - 1);
      } else if (i === 0) {
        cursor.setUTCDate(cursor.getUTCDate() - 1);
      } else {
        break;
      }
    }

    var weeklyActive = 0;
    var wCursor = new Date(date + 'T12:00:00Z');
    for (var w = 0; w < 7; w++) {
      if (allActiveDates[wCursor.toISOString().slice(0, 10)]) weeklyActive++;
      wCursor.setUTCDate(wCursor.getUTCDate() - 1);
    }

    var latestWeightKg = bodyRows.length > 0 && Number(bodyRows[0].weight_kg) > 0
      ? Number(bodyRows[0].weight_kg)
      : null;

    return {
      date: date,
      completionPct: completionPct,
      waterMl: waterMl,
      waterGoalMl: waterGoalMl,
      exerciseMin: exerciseMin,
      exerciseGoalMin: goals.exerciseMinutes,
      caloriesIn: Math.round(caloriesIn),
      caloriesBurned: Math.round(caloriesBurned),
      proteinG: Math.round(proteinG * 10) / 10,
      carbsG: Math.round(carbsG * 10) / 10,
      fatG: Math.round(fatG * 10) / 10,
      fibreG: Math.round(fibreG * 10) / 10,
      fruitServings: Math.round(fruitServings * 10) / 10,
      vegServings: Math.round(vegServings * 10) / 10,
      sleepMin: sleepMin,
      addedSugarG: Math.round(addedSugarG * 10) / 10,
      naturalSugarG: Math.round(naturalSugarG * 10) / 10,
      sugarFreeDay: sugarFreeDay,
      mealsStatus: mealsStatus,
      habitsDone: habitsDone,
      habitsTotal: habitsTotal,
      latestWeightKg: latestWeightKg,
      streakDays: streakDays,
      weeklyChallengeProgress: Math.round((weeklyActive / 7) * 100),
    };
  }

  function getUserPasskeysLocal(userId) {
    var list = loadJsonMap(PASSKEYS_KEY, []);
    return list.filter(function (p) { return String(p.userId) === String(userId); }).map(function (p) {
      return {
        id: p.id,
        userId: p.userId,
        email: p.email,
        deviceName: p.deviceName,
        kind: p.kind || 'webauthn',
        createdAt: p.createdAt,
      };
    });
  }

  function getKnownPasskeys() {
    var list = loadJsonMap(KNOWN_PASSKEYS_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function rememberKnownPasskeys(passkeys, fallbackEmail) {
    if (!Array.isArray(passkeys)) return;
    var existing = getKnownPasskeys();
    var map = {};
    existing.forEach(function (k) { if (k && k.id) map[k.id] = k; });
    passkeys.forEach(function (p) {
      if (!p || !p.id) return;
      map[p.id] = {
        id: p.id,
        email: p.email || fallbackEmail || '',
        deviceName: p.deviceName || 'Device Passkey',
        kind: p.kind || 'webauthn',
      };
    });
    saveJsonMap(KNOWN_PASSKEYS_KEY, Object.keys(map).map(function (id) { return map[id]; }));
  }

  function forgetKnownPasskey(id) {
    var next = getKnownPasskeys().filter(function (p) { return String(p.id) !== String(id); });
    saveJsonMap(KNOWN_PASSKEYS_KEY, next);
  }

  function isWebAuthnBlockedError(err) {
    var name = String((err && err.name) || '');
    var msg = String((err && err.message) || '').toLowerCase();
    return (
      name === 'NotAllowedError' ||
      name === 'SecurityError' ||
      name === 'NotSupportedError' ||
      msg.indexOf('not supported') !== -1 ||
      msg.indexOf('publickey-credentials') !== -1 ||
      msg.indexOf('not enabled') !== -1 ||
      msg.indexOf('permissions policy') !== -1 ||
      msg.indexOf('allowed') !== -1
    );
  }

  // ── PURE JS ZIP BUILDER (FOR GITHUB PAGES CLIENT-SIDE ANDROID STUDIO .ZIP) ─
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32Bytes(u8) {
    var c = 0xffffffff;
    for (var i = 0; i < u8.length; i++) {
      c = CRC_TABLE[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function strToUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    var arr = [];
    for (var i = 0; i < str.length; i++) {
      arr.push(str.charCodeAt(i) & 0xff);
    }
    return new Uint8Array(arr);
  }

  function buildLocalZipBlob(files) {
    var localParts = [];
    var centralParts = [];
    var offset = 0;

    files.forEach(function (file) {
      var nameBytes = strToUtf8Bytes(file.name);
      var dataBytes = strToUtf8Bytes(file.content);
      var crc = crc32Bytes(dataBytes);

      var lh = new Uint8Array(30);
      var lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true); // Store
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x5421, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, dataBytes.length, true);
      lv.setUint32(22, dataBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);

      localParts.push(lh, nameBytes, dataBytes);

      var ch = new Uint8Array(46);
      var cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5421, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, dataBytes.length, true);
      cv.setUint32(24, dataBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);

      centralParts.push(ch, nameBytes);
      offset += lh.length + nameBytes.length + dataBytes.length;
    });

    var centralSize = centralParts.reduce(function (s, b) { return s + b.length; }, 0);
    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([].concat(localParts, centralParts, [eocd]), { type: 'application/zip' });
  }

  function buildAndroidFilesList(safeAppUrl) {
    var prefix = 'HealthyLife-Android/';
    return [
      {
        name: prefix + 'settings.gradle.kts',
        content: 'pluginManagement {\n    repositories {\n        google()\n        mavenCentral()\n        gradlePluginPortal()\n    }\n}\ndependencyResolutionManagement {\n    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)\n    repositories {\n        google()\n        mavenCentral()\n    }\n}\nrootProject.name = "HealthyLife"\ninclude(":app")\n',
      },
      {
        name: prefix + 'build.gradle.kts',
        content: 'plugins {\n    id("com.android.application") version "8.5.2" apply false\n    id("org.jetbrains.kotlin.android") version "1.9.24" apply false\n}\n',
      },
      {
        name: prefix + 'gradle.properties',
        content: 'org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8\nandroid.useAndroidX=true\nkotlin.code.style=official\nandroid.nonTransitiveRClass=true\n',
      },
      {
        name: prefix + 'app/build.gradle.kts',
        content: 'plugins {\n    id("com.android.application")\n    id("org.jetbrains.kotlin.android")\n}\n\nandroid {\n    namespace = "com.healthylife.app"\n    compileSdk = 34\n\n    defaultConfig {\n        applicationId = "com.healthylife.app"\n        minSdk = 24\n        targetSdk = 34\n        versionCode = 1\n        versionName = "1.0.0"\n        buildConfigField("String", "APP_URL", "\\"' + safeAppUrl + '\\"")\n    }\n\n    buildFeatures {\n        buildConfig = true\n    }\n\n    buildTypes {\n        release {\n            isMinifyEnabled = false\n            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")\n        }\n    }\n\n    compileOptions {\n        sourceCompatibility = JavaVersion.VERSION_17\n        targetCompatibility = JavaVersion.VERSION_17\n    }\n    kotlinOptions {\n        jvmTarget = "17"\n    }\n}\n\ndependencies {\n    implementation("androidx.core:core-ktx:1.13.1")\n    implementation("androidx.appcompat:appcompat:1.7.0")\n    implementation("com.google.android.material:material:1.12.0")\n}\n',
      },
      {
        name: prefix + 'app/proguard-rules.pro',
        content: '# Keep WebView JS bridges\n-keepclassmembers class * {\n    @android.webkit.JavascriptInterface <methods>;\n}\n',
      },
      {
        name: prefix + 'app/src/main/AndroidManifest.xml',
        content: '<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n    <uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />\n    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />\n    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />\n    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />\n    <uses-permission android:name="android.permission.VIBRATE" />\n    <uses-permission android:name="android.permission.WAKE_LOCK" />\n    <application\n        android:allowBackup="true"\n        android:label="@string/app_name"\n        android:supportsRtl="true"\n        android:theme="@style/Theme.HealthyLife"\n        android:usesCleartextTraffic="false">\n        <activity\n            android:name=".MainActivity"\n            android:configChanges="orientation|screenSize|keyboardHidden"\n            android:exported="true"\n            android:launchMode="singleTop">\n            <intent-filter>\n                <action android:name="android.intent.action.MAIN" />\n                <category android:name="android.intent.category.LAUNCHER" />\n            </intent-filter>\n        </activity>\n        <receiver android:name=".ReminderAlarmReceiver" android:exported="false" />\n        <receiver android:name=".BootReceiver" android:exported="true">\n            <intent-filter>\n                <action android:name="android.intent.action.BOOT_COMPLETED" />\n                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />\n            </intent-filter>\n        </receiver>\n    </application>\n</manifest>\n',
      },
      {
        name: prefix + 'app/src/main/res/values/strings.xml',
        content: '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_name">Healthy Life</string>\n</resources>\n',
      },
      {
        name: prefix + 'app/src/main/res/values/themes.xml',
        content: '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <style name="Theme.HealthyLife" parent="Theme.Material3.DayNight.NoActionBar">\n        <item name="android:statusBarColor">#0F2942</item>\n    </style>\n</resources>\n',
      },
      {
        name: prefix + 'app/src/main/java/com/healthylife/app/ReminderAlarmReceiver.kt',
        content: 'package com.healthylife.app\n\nimport android.content.BroadcastReceiver\nimport android.content.Context\nimport android.content.Intent\n\nclass ReminderAlarmReceiver : BroadcastReceiver() {\n    override fun onReceive(context: Context, intent: Intent) {\n        val key = intent.getStringExtra("reminder_key") ?: "water"\n        val message = intent.getStringExtra("message") ?: "Time for your Healthy Life check-in!"\n        val isTest = intent.getBooleanExtra("is_test", false)\n        ReminderScheduler.showNotificationNow(context, key, message)\n        if (!isTest) ReminderScheduler.rescheduleStored(context)\n    }\n}\n',
      },
      {
        name: prefix + 'app/src/main/java/com/healthylife/app/BootReceiver.kt',
        content: 'package com.healthylife.app\n\nimport android.content.BroadcastReceiver\nimport android.content.Context\nimport android.content.Intent\n\nclass BootReceiver : BroadcastReceiver() {\n    override fun onReceive(context: Context, intent: Intent) {\n        val action = intent.action ?: return\n        if (action == Intent.ACTION_BOOT_COMPLETED || action == Intent.ACTION_MY_PACKAGE_REPLACED) {\n            ReminderScheduler.rescheduleStored(context)\n        }\n    }\n}\n',
      },
      {
        name: prefix + 'app/src/main/java/com/healthylife/app/ReminderScheduler.kt',
        content: 'package com.healthylife.app\n\nimport android.app.AlarmManager\nimport android.app.NotificationChannel\nimport android.app.NotificationManager\nimport android.app.PendingIntent\nimport android.content.Context\nimport android.content.Intent\nimport android.media.AudioAttributes\nimport android.media.RingtoneManager\nimport android.os.Build\nimport androidx.core.app.NotificationCompat\nimport androidx.core.app.NotificationManagerCompat\nimport org.json.JSONArray\nimport java.util.Calendar\nimport java.util.TimeZone\nimport kotlin.math.abs\n\nobject ReminderScheduler {\n    const val CHANNEL_ID = "healthy_life_reminders_v1"\n    private const val PREFS = "hl_native_reminders"\n\n    fun ensureNotificationChannel(context: Context) {\n        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {\n            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager\n            if (nm.getNotificationChannel(CHANNEL_ID) != null) return\n            val attrs = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()\n            val channel = NotificationChannel(CHANNEL_ID, "Healthy Life Reminders", NotificationManager.IMPORTANCE_HIGH).apply {\n                description = "Background water, meal, exercise, habit, and bedtime reminders."\n                enableVibration(true)\n                vibrationPattern = longArrayOf(0, 240, 110, 240, 110, 320)\n                setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), attrs)\n                lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC\n            }\n            nm.createNotificationChannel(channel)\n        }\n    }\n\n    fun syncAndSchedule(context: Context, remindersJson: String, timezoneId: String) {\n        ensureNotificationChannel(context)\n        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()\n            .putString("reminders_json", remindersJson)\n            .putString("timezone", timezoneId.ifBlank { TimeZone.getDefault().id })\n            .apply()\n        rescheduleStored(context)\n    }\n\n    fun getScheduledAlarmCount(context: Context): Int = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt("alarm_count", 0)\n\n    fun rescheduleStored(context: Context) {\n        ensureNotificationChannel(context)\n        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)\n        val raw = prefs.getString("reminders_json", "[]") ?: "[]"\n        val tz = TimeZone.getTimeZone(prefs.getString("timezone", TimeZone.getDefault().id) ?: TimeZone.getDefault().id)\n        val arr = try { JSONArray(raw) } catch (_: Exception) { JSONArray() }\n        val nowMs = System.currentTimeMillis()\n        var count = 0\n        for (i in 0 until arr.length()) {\n            val item = arr.optJSONObject(i) ?: continue\n            val en = item.opt("enabled")?.toString() ?: "true"\n            if (en == "false" || en == "0") continue\n            val key = item.optString("reminder_key", "custom_$i")\n            val freq = item.optString("frequency", "daily")\n            val title = item.optString("title", "Healthy Life Reminder")\n            val rawTime = item.optString("time", "08:00")\n            val parts = rawTime.split(":")\n            val mins = ((parts.getOrNull(0)?.toIntOrNull() ?: 8) * 60) + (parts.getOrNull(1)?.toIntOrNull() ?: 0)\n            val cal = Calendar.getInstance(tz).apply {\n                timeInMillis = nowMs\n                set(Calendar.HOUR_OF_DAY, mins / 60)\n                set(Calendar.MINUTE, mins % 60)\n                set(Calendar.SECOND, 0)\n                if (timeInMillis <= nowMs + 2000L) add(Calendar.DAY_OF_YEAR, 1)\n            }\n            scheduleExact(context, abs((key + "_" + i).hashCode()), cal.timeInMillis, key, title)\n            count++\n        }\n        prefs.edit().putInt("alarm_count", count).apply()\n    }\n\n    fun scheduleTestAlarm(context: Context, delaySeconds: Int) {\n        ensureNotificationChannel(context)\n        scheduleExact(context, 991100, System.currentTimeMillis() + delaySeconds.coerceIn(1, 30) * 1000L, "water", "Hydration check-in: Drink +200 ml water now! (Native Background Alarm)")\n    }\n\n    fun showNotificationNow(context: Context, reminderKey: String, message: String) {\n        ensureNotificationChannel(context)\n        val openIntent = Intent(context, MainActivity::class.java).apply { flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP }\n        val pi = PendingIntent.getActivity(context, abs(reminderKey.hashCode()), openIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)\n        val notif = NotificationCompat.Builder(context, CHANNEL_ID)\n            .setSmallIcon(android.R.drawable.ic_popup_reminder)\n            .setContentTitle("Healthy Life Reminder")\n            .setContentText(message)\n            .setPriority(NotificationCompat.PRIORITY_HIGH)\n            .setDefaults(NotificationCompat.DEFAULT_ALL)\n            .setAutoCancel(true)\n            .setContentIntent(pi)\n            .build()\n        try { NotificationManagerCompat.from(context).notify(abs(reminderKey.hashCode()) + 100, notif) } catch (_: SecurityException) {}\n    }\n\n    private fun scheduleExact(context: Context, code: Int, triggerAt: Long, key: String, msg: String) {\n        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager\n        val intent = Intent(context, ReminderAlarmReceiver::class.java).apply { putExtra("reminder_key", key); putExtra("message", msg); putExtra("is_test", code == 991100) }\n        val pi = PendingIntent.getBroadcast(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)\n        try {\n            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi) else am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi)\n        } catch (_: SecurityException) {}\n    }\n}\n',
      },
      {
        name: prefix + 'app/src/main/java/com/healthylife/app/MainActivity.kt',
        content: 'package com.healthylife.app\n\nimport android.Manifest\nimport android.annotation.SuppressLint\nimport android.content.Context\nimport android.content.pm.PackageManager\nimport android.os.Build\nimport android.os.Bundle\nimport android.webkit.CookieManager\nimport android.webkit.JavascriptInterface\nimport android.webkit.WebSettings\nimport android.webkit.WebView\nimport android.webkit.WebViewClient\nimport androidx.activity.OnBackPressedCallback\nimport androidx.activity.result.contract.ActivityResultContracts\nimport androidx.appcompat.app.AppCompatActivity\nimport androidx.core.content.ContextCompat\n\nclass MainActivity : AppCompatActivity() {\n    private lateinit var webView: WebView\n    private val notifLauncher = registerForActivityResult(ActivityResultContracts.RequestPermission()) { _ -> }\n\n    inner class AndroidReminderBridge(private val ctx: Context) {\n        @JavascriptInterface fun isNativeAndroid(): Boolean = true\n        @JavascriptInterface fun syncReminders(remindersJson: String, timezoneId: String) { ReminderScheduler.syncAndSchedule(ctx, remindersJson, timezoneId) }\n        @JavascriptInterface fun testNativeAlarm(delaySeconds: Int) { ReminderScheduler.scheduleTestAlarm(ctx, delaySeconds) }\n        @JavascriptInterface fun getAlarmCount(): Int = ReminderScheduler.getScheduledAlarmCount(ctx)\n    }\n\n    @SuppressLint("SetJavaScriptEnabled")\n    override fun onCreate(savedInstanceState: Bundle?) {\n        super.onCreate(savedInstanceState)\n        ReminderScheduler.ensureNotificationChannel(this)\n        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {\n            notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)\n        }\n        webView = WebView(this)\n        setContentView(webView)\n        val cookieManager = CookieManager.getInstance()\n        cookieManager.setAcceptCookie(true)\n        cookieManager.setAcceptThirdPartyCookies(webView, true)\n        webView.settings.apply {\n            javaScriptEnabled = true\n            domStorageEnabled = true\n            databaseEnabled = true\n            cacheMode = WebSettings.LOAD_DEFAULT\n            useWideViewPort = true\n            loadWithOverviewMode = true\n        }\n        webView.addJavascriptInterface(AndroidReminderBridge(this), "HealthyLifeAndroid")\n        webView.webViewClient = WebViewClient()\n        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {\n            override fun handleOnBackPressed() {\n                if (webView.canGoBack()) webView.goBack() else finish()\n            }\n        })\n        webView.loadUrl(BuildConfig.APP_URL)\n    }\n}\n',
      },
      {
        name: prefix + 'README.md',
        content: '# Healthy Life — Android App Project (with Background Alarms)\n\nTarget App URL: ' + safeAppUrl + '\n\nIncludes native Android AlarmManager background notifications + BootReceiver. Open this folder in Android Studio and select Build -> Build Bundle(s)/APK(s) -> Build APK(s).\n',
      },
    ];
  }

  // ── PUBLIC STORAGE API (UNIFIED SERVER + STATIC LOCAL FALLBACK) ─────────────
  var HLStorage = {
    isServerMode: function () { return isServerAvailable; },

    init: function () {
      return probeServer();
    },

    me: function () {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/me').then(function (res) {
            if (res && res.passkeys) rememberKnownPasskeys(res.passkeys, res.user && res.user.email);
            return res;
          });
        }
        var userId = getSessionUserIdLocal();
        if (!userId) throw new Error('Not signed in.');
        var db = loadDb();
        var userRow = db.Users.find(function (u) { return String(u.user_id) === String(userId); });
        if (!userRow) throw new Error('User not found.');
        var pks = getUserPasskeysLocal(userId);
        rememberKnownPasskeys(pks, userRow.email);
        return {
          user: serializeUser(userRow),
          passkeys: pks,
        };
      });
    },

    login: function (email, password, rememberMe) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email: email, password: password, remember_me: Boolean(rememberMe) }),
          }).then(function (res) {
            memoryToken = res.token;
            if (res && res.passkeys) rememberKnownPasskeys(res.passkeys, res.user && res.user.email);
            return res;
          });
        }
        var norm = String(email || '').trim().toLowerCase();
        var db = loadDb();
        var userRow = db.Users.find(function (u) { return String(u.email).trim().toLowerCase() === norm; });
        if (!userRow) return Promise.reject(new Error('Invalid email or password.'));
        return verifyPasswordLocal(password, userRow.password_hash).then(function (valid) {
          if (!valid) throw new Error('Invalid email or password.');
          saveSessionLocal(userRow.user_id, Boolean(rememberMe));
          var pks = getUserPasskeysLocal(userRow.user_id);
          rememberKnownPasskeys(pks, userRow.email);
          return {
            token: 'local_' + userRow.user_id,
            user: serializeUser(userRow),
            passkeys: pks,
          };
        });
      });
    },

    register: function (payload) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/register', {
            method: 'POST',
            body: JSON.stringify(payload),
          }).then(function (res) {
            memoryToken = res.token;
            return res;
          });
        }
        var fullName = String(payload.full_name || '').trim();
        var dob = String(payload.dob || '').trim();
        var mobile = String(payload.mobile || '').trim();
        var gender = ['male', 'female', 'other'].indexOf(payload.gender) !== -1 ? payload.gender : 'other';
        var email = String(payload.email || '').trim().toLowerCase();
        var password = String(payload.password || '');
        var confirmPassword = String(payload.confirm_password || '');
        var tz = String(payload.timezone || 'Asia/Kolkata').trim() || 'Asia/Kolkata';

        if (!fullName || !dob || !mobile || !email || !password) {
          return Promise.reject(new Error('All required registration fields must be filled.'));
        }
        if (fullName.length < 2) {
          return Promise.reject(new Error('Please enter your full name (at least 2 characters).'));
        }
        var parsedDob = new Date(dob);
        if (isNaN(parsedDob.getTime()) || parsedDob.getTime() > Date.now()) {
          return Promise.reject(new Error('Please enter a valid date of birth in the past.'));
        }
        if (mobile.replace(/\D/g, '').length < 10) {
          return Promise.reject(new Error('Please enter a valid mobile number (at least 10 digits).'));
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return Promise.reject(new Error('Please enter a valid email address.'));
        }
        var pwCheck = D.validatePassword(password);
        if (!pwCheck.valid) {
          return Promise.reject(new Error(pwCheck.error));
        }
        if (confirmPassword && password !== confirmPassword) {
          return Promise.reject(new Error('Passwords do not match.'));
        }

        var db = loadDb();
        if (db.Users.some(function (u) { return String(u.email).trim().toLowerCase() === email; })) {
          return Promise.reject(new Error('An account with this email already exists.'));
        }

        var userId = D.uid('usr');
        var salt = D.uid('slt');
        return hashPasswordLocal(password, salt).then(function (hash) {
          var now = new Date().toISOString();
          var today = D.formatDateInTz(new Date(), tz);
          var suggestedTheme = gender === 'male' ? 'theme_a' : 'theme_b';
          var userRow = {
            id: userId,
            user_id: userId,
            full_name: fullName,
            dob: dob,
            age: D.calculateAgeFromDob(dob),
            mobile: mobile,
            gender: gender,
            email: email,
            password_hash: hash,
            theme_preset: suggestedTheme,
            dark_mode: 'false',
            timezone: tz,
            profile_picture: String(payload.profile_picture || D.getDefaultAvatar(gender, suggestedTheme)),
            goals_json: JSON.stringify(D.DEFAULT_GOALS),
            privacy_json: JSON.stringify(D.DEFAULT_PRIVACY),
            apps_script_url: D.DEFAULT_APPS_SCRIPT_URL,
            created_at: now,
            updated_at: now,
          };
          db.Users.push(userRow);

          D.PREDEFINED_HABITS.forEach(function (h, idx) {
            db.Custom_Habits.push({
              id: 'hab_' + userId + '_' + (idx + 1),
              user_id: userId,
              date: today,
              title: h.title,
              category: h.category,
              target_time: h.target_time,
              is_predefined: 'true',
              active: 'true',
              created_at: now,
              updated_at: now,
            });
          });

          D.PREDEFINED_REMINDERS.forEach(function (n, idx) {
            db.Notifications.push({
              id: 'not_' + userId + '_' + (idx + 1),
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
            });
          });

          saveDb(db);
          saveSessionLocal(userId, true);
          return {
            token: 'local_' + userId,
            user: serializeUser(userRow),
            passkeys: [],
          };
        });
      });
    },

    logout: function () {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/logout', { method: 'POST' }).catch(function () {});
        }
        clearSessionLocal();
        return { ok: true };
      }).then(function () {
        memoryToken = null;
      });
    },

    forgotPassword: function (email) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email: email }),
          });
        }
        var norm = String(email || '').trim().toLowerCase();
        if (!norm || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(norm)) {
          return Promise.reject(new Error('Please provide a valid email address.'));
        }
        var db = loadDb();
        var userRow = db.Users.find(function (u) { return String(u.email).trim().toLowerCase() === norm; });
        if (!userRow) {
          return {
            ok: true,
            message: 'If an account matches this email, a verification code has been generated.',
          };
        }
        var code = String(Math.floor(100000 + Math.random() * 900000));
        var resets = loadJsonMap(RESET_KEY, {});
        resets[norm] = { code: code, exp: Date.now() + 15 * 60 * 1000 };
        saveJsonMap(RESET_KEY, resets);
        return {
          ok: true,
          message: 'A 6-digit password reset code is ready.',
          verificationCode: code,
        };
      });
    },

    resetPassword: function (email, code, newPassword) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ email: email, code: code, new_password: newPassword }),
          });
        }
        var norm = String(email || '').trim().toLowerCase();
        var pwCheck = D.validatePassword(newPassword);
        if (!norm || !code) {
          return Promise.reject(new Error('Valid email and 6-digit code are required.'));
        }
        if (!pwCheck.valid) {
          return Promise.reject(new Error(pwCheck.error));
        }
        var resets = loadJsonMap(RESET_KEY, {});
        var entry = resets[norm];
        if (!entry || entry.code !== String(code).trim() || Date.now() > entry.exp) {
          return Promise.reject(new Error('Invalid or expired reset code.'));
        }
        var db = loadDb();
        var userRow = db.Users.find(function (u) { return String(u.email).trim().toLowerCase() === norm; });
        if (!userRow) return Promise.reject(new Error('Account not found.'));
        var salt = D.uid('slt');
        return hashPasswordLocal(newPassword, salt).then(function (hash) {
          userRow.password_hash = hash;
          userRow.updated_at = new Date().toISOString();
          delete resets[norm];
          saveJsonMap(RESET_KEY, resets);
          saveDb(db);
          return { ok: true, message: 'Password updated successfully.' };
        });
      });
    },

    changePassword: function (currentPassword, newPassword, confirmPassword) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/change-password', {
            method: 'POST',
            body: JSON.stringify({
              current_password: currentPassword,
              new_password: newPassword,
              confirm_password: confirmPassword,
            }),
          });
        }
        var userId = getSessionUserIdLocal();
        var db = loadDb();
        var userRow = db.Users.find(function (u) { return String(u.user_id) === String(userId); });
        if (!userRow) return Promise.reject(new Error('User not found.'));
        return verifyPasswordLocal(currentPassword, userRow.password_hash).then(function (valid) {
          if (!valid) throw new Error('Current password is incorrect.');
          var pwCheck = D.validatePassword(newPassword);
          if (!pwCheck.valid) throw new Error(pwCheck.error);
          if (confirmPassword && newPassword !== confirmPassword) {
            throw new Error('New password and confirm password do not match.');
          }
          if (currentPassword === newPassword) {
            throw new Error('New password must be different from your current password.');
          }
          var salt = D.uid('slt');
          return hashPasswordLocal(newPassword, salt).then(function (hash) {
            userRow.password_hash = hash;
            userRow.updated_at = new Date().toISOString();
            saveDb(db);
            return { ok: true, message: 'Password changed successfully.' };
          });
        });
      });
    },

    updateProfile: function (patch) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/profile', {
            method: 'PATCH',
            body: JSON.stringify(patch),
          });
        }
        var userId = getSessionUserIdLocal();
        var db = loadDb();
        var userRow = db.Users.find(function (u) { return String(u.user_id) === String(userId); });
        if (!userRow) return Promise.reject(new Error('User not found.'));

        if (patch.full_name !== undefined) userRow.full_name = String(patch.full_name).trim();
        if (patch.dob !== undefined) {
          userRow.dob = String(patch.dob).trim();
          userRow.age = D.calculateAgeFromDob(userRow.dob);
        }
        if (patch.mobile !== undefined) userRow.mobile = String(patch.mobile).trim();
        if (patch.gender !== undefined) userRow.gender = patch.gender;
        if (patch.theme_preset !== undefined) userRow.theme_preset = patch.theme_preset;
        if (patch.dark_mode !== undefined) userRow.dark_mode = patch.dark_mode ? 'true' : 'false';
        if (patch.timezone !== undefined) userRow.timezone = patch.timezone || 'Asia/Kolkata';
        if (patch.profile_picture !== undefined) userRow.profile_picture = patch.profile_picture || '';
        if (patch.goals !== undefined) userRow.goals_json = JSON.stringify(patch.goals);
        if (patch.privacy !== undefined) userRow.privacy_json = JSON.stringify(patch.privacy);
        if (patch.apps_script_url !== undefined) userRow.apps_script_url = patch.apps_script_url;
        userRow.updated_at = new Date().toISOString();
        saveDb(db);
        return { user: serializeUser(userRow) };
      });
    },

    deleteAccount: function () {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/account', { method: 'DELETE' });
        }
        var userId = getSessionUserIdLocal();
        var db = loadDb();
        D.WORKSHEET_NAMES.forEach(function (sheet) {
          db[sheet] = (db[sheet] || []).filter(function (r) {
            return String(r.user_id) !== String(userId);
          });
        });
        saveDb(db);
        var pks = loadJsonMap(PASSKEYS_KEY, []).filter(function (p) {
          return String(p.userId) !== String(userId);
        });
        saveJsonMap(PASSKEYS_KEY, pks);
        clearSessionLocal();
        return { ok: true };
      }).then(function () {
        memoryToken = null;
      });
    },

    getKnownPasskeys: function () {
      return getKnownPasskeys();
    },

    registerBiometricPin: function (user, pin, deviceName) {
      var cleanPin = String(pin || '').trim();
      if (!/^\d{4,6}$/.test(cleanPin)) {
        return Promise.reject(new Error('Biometric Quick-Unlock PIN must be 4 to 6 digits.'));
      }
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/biometric-pin/register', {
            method: 'POST',
            body: JSON.stringify({
              pin: cleanPin,
              deviceName: deviceName || 'Device Quick-Unlock PIN',
            }),
          }).then(function (res) {
            if (res && res.passkeys) rememberKnownPasskeys(res.passkeys, user && user.email);
            return res;
          });
        }
        var salt = D.uid('pins');
        return hashPasswordLocal(cleanPin, salt).then(function (pinHash) {
          var pks = loadJsonMap(PASSKEYS_KEY, []);
          pks.push({
            id: D.uid('pin'),
            userId: user.user_id,
            email: user.email,
            deviceName: deviceName || 'Device Quick-Unlock PIN',
            kind: 'pin',
            pinHash: pinHash,
            createdAt: new Date().toISOString(),
          });
          saveJsonMap(PASSKEYS_KEY, pks);
          var pub = getUserPasskeysLocal(user.user_id);
          rememberKnownPasskeys(pub, user.email);
          return { ok: true, passkeys: pub };
        });
      });
    },

    loginWithBiometricPin: function (email, pin) {
      var norm = String(email || '').trim().toLowerCase();
      var cleanPin = String(pin || '').trim();
      if (!norm || !/^\d{4,6}$/.test(cleanPin)) {
        return Promise.reject(new Error('Email and a valid 4–6 digit passkey PIN are required.'));
      }
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/biometric-pin/login', {
            method: 'POST',
            body: JSON.stringify({ email: norm, pin: cleanPin }),
          }).then(function (res) {
            memoryToken = res.token;
            if (res && res.passkeys) rememberKnownPasskeys(res.passkeys, res.user && res.user.email);
            return res;
          });
        }
        var allPks = loadJsonMap(PASSKEYS_KEY, []);
        var pinKeys = allPks.filter(function (p) {
          return String(p.email).toLowerCase() === norm && p.kind === 'pin' && p.pinHash;
        });
        if (pinKeys.length === 0) {
          return Promise.reject(new Error('No biometric PIN passkey found for this email. Sign in with password and register one in Profile.'));
        }
        return Promise.all(pinKeys.map(function (pk) {
          return verifyPasswordLocal(cleanPin, pk.pinHash).then(function (ok) { return ok ? pk : null; });
        })).then(function (matches) {
          var matched = matches.find(Boolean);
          if (!matched) throw new Error('Incorrect biometric PIN passkey.');
          var db = loadDb();
          var userRow = db.Users.find(function (u) { return String(u.user_id) === String(matched.userId); });
          if (!userRow) throw new Error('Associated account not found.');
          saveSessionLocal(userRow.user_id, true);
          var pub = getUserPasskeysLocal(userRow.user_id);
          rememberKnownPasskeys(pub, userRow.email);
          return {
            token: 'local_' + userRow.user_id,
            user: serializeUser(userRow),
            passkeys: pub,
          };
        });
      });
    },

    registerPasskey: function (user, deviceName) {
      return probeServer().then(function (srv) {
        if (!global.PublicKeyCredential || !navigator.credentials) {
          var unsupErr = new Error('Native WebAuthn biometrics unavailable here.');
          unsupErr.code = 'BIOMETRIC_PIN_FALLBACK';
          throw unsupErr;
        }
        var handleWebAuthnCatch = function (err) {
          if (isWebAuthnBlockedError(err)) {
            var fb = new Error('Browser preview blocks hardware WebAuthn here; use a Device PIN Passkey instead.');
            fb.code = 'BIOMETRIC_PIN_FALLBACK';
            throw fb;
          }
          throw err;
        };
        if (srv) {
          return apiFetch('./api/auth/webauthn/register-options', { method: 'POST', body: '{}' })
            .then(function (opts) {
              var b64uToBuf = function (s) {
                var pad = '='.repeat((4 - (s.length % 4)) % 4);
                var raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
                var bytes = new Uint8Array(raw.length);
                for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
                return bytes.buffer;
              };
              var bufToB64u = function (buf) {
                var bytes = new Uint8Array(buf);
                var str = '';
                for (var i = 0; i < bytes.byteLength; i++) str += String.fromCharCode(bytes[i]);
                return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
              };
              return navigator.credentials.create({
                publicKey: {
                  challenge: b64uToBuf(opts.challenge),
                  rp: opts.rp,
                  user: {
                    id: b64uToBuf(opts.user.id),
                    name: opts.user.name,
                    displayName: opts.user.displayName,
                  },
                  pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
                  authenticatorSelection: { userVerification: 'preferred', residentKey: 'preferred' },
                  timeout: 60000,
                },
              }).catch(handleWebAuthnCatch).then(function (cred) {
                if (!cred) throw new Error('Passkey creation cancelled.');
                return apiFetch('./api/auth/webauthn/register-verify', {
                  method: 'POST',
                  body: JSON.stringify({
                    id: cred.id,
                    clientDataJSON: bufToB64u(cred.response.clientDataJSON),
                    deviceName: deviceName || navigator.platform || 'Biometric Device',
                  }),
                }).then(function (res) {
                  if (res && res.passkeys) rememberKnownPasskeys(res.passkeys, user && user.email);
                  return res;
                });
              });
            });
        }
        // Local WebAuthn passkey on static hosting
        var challenge = new Uint8Array(32);
        global.crypto.getRandomValues(challenge);
        var uidBytes = strToUtf8Bytes(user.user_id);
        return navigator.credentials.create({
          publicKey: {
            challenge: challenge,
            rp: { name: 'Healthy Life', id: window.location.hostname || 'localhost' },
            user: { id: uidBytes, name: user.email, displayName: user.full_name },
            pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
            authenticatorSelection: { userVerification: 'preferred', residentKey: 'preferred' },
            timeout: 60000,
          },
        }).catch(handleWebAuthnCatch).then(function (cred) {
          if (!cred) throw new Error('Passkey creation cancelled.');
          var pks = loadJsonMap(PASSKEYS_KEY, []);
          pks.push({
            id: cred.id,
            userId: user.user_id,
            email: user.email,
            deviceName: deviceName || navigator.platform || 'Biometric Device',
            kind: 'webauthn',
            createdAt: new Date().toISOString(),
          });
          saveJsonMap(PASSKEYS_KEY, pks);
          var pub = getUserPasskeysLocal(user.user_id);
          rememberKnownPasskeys(pub, user.email);
          return { ok: true, passkeys: pub };
        });
      });
    },

    loginWithPasskey: function (email) {
      return probeServer().then(function (srv) {
        var known = getKnownPasskeys();
        var normEmail = String(email || '').trim().toLowerCase();
        var knownWebAuthnIds = known
          .filter(function (k) { return k.kind !== 'pin' && (!normEmail || String(k.email).toLowerCase() === normEmail); })
          .map(function (k) { return k.id; });
        var hasKnownPin = known.some(function (k) {
          return k.kind === 'pin' && (!normEmail || String(k.email).toLowerCase() === normEmail);
        });

        // If user has a PIN passkey for this email and no WebAuthn credential, go straight to PIN unlock
        if (hasKnownPin && knownWebAuthnIds.length === 0) {
          var pinErr = new Error('Enter your Device Biometric PIN Passkey to unlock.');
          pinErr.code = 'BIOMETRIC_PIN_FALLBACK';
          throw pinErr;
        }

        if (!global.PublicKeyCredential || !navigator.credentials) {
          var unsupErr = new Error('Native WebAuthn biometrics unavailable here.');
          unsupErr.code = 'BIOMETRIC_PIN_FALLBACK';
          throw unsupErr;
        }

        var handleWebAuthnCatch = function (err) {
          if (isWebAuthnBlockedError(err)) {
            var fb = new Error('Native WebAuthn is restricted inside embedded previews. Unlock with your Device PIN Passkey.');
            fb.code = 'BIOMETRIC_PIN_FALLBACK';
            throw fb;
          }
          throw err;
        };

        var b64uToBuf = function (s) {
          var pad = '='.repeat((4 - (s.length % 4)) % 4);
          var raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
          var bytes = new Uint8Array(raw.length);
          for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
          return bytes.buffer;
        };
        var bufToB64u = function (buf) {
          var bytes = new Uint8Array(buf);
          var str = '';
          for (var i = 0; i < bytes.byteLength; i++) str += String.fromCharCode(bytes[i]);
          return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        };

        if (srv) {
          return apiFetch('./api/auth/webauthn/login-options', {
            method: 'POST',
            body: JSON.stringify({ email: email, credentialIds: knownWebAuthnIds }),
          }).then(function (opts) {
            return navigator.credentials.get({
              publicKey: {
                challenge: b64uToBuf(opts.challenge),
                rpId: opts.rpId,
                allowCredentials: (opts.allowCredentials || []).map(function (c) {
                  return { id: b64uToBuf(c.id), type: 'public-key' };
                }),
                userVerification: 'preferred',
                timeout: 60000,
              },
            }).catch(handleWebAuthnCatch).then(function (assertion) {
              if (!assertion) throw new Error('Biometric verification cancelled.');
              return apiFetch('./api/auth/webauthn/login-verify', {
                method: 'POST',
                body: JSON.stringify({
                  id: assertion.id,
                  clientDataJSON: bufToB64u(assertion.response.clientDataJSON),
                }),
              }).then(function (res) {
                memoryToken = res.token;
                if (res && res.passkeys) rememberKnownPasskeys(res.passkeys, res.user && res.user.email);
                return res;
              });
            });
          });
        }

        var allPks = loadJsonMap(PASSKEYS_KEY, []).filter(function (p) { return (p.kind || 'webauthn') === 'webauthn'; });
        var filtered = normEmail
          ? allPks.filter(function (p) { return p.email.toLowerCase() === normEmail; })
          : allPks;
        if (filtered.length === 0) {
          var noCredErr = new Error('No hardware passkey found. Unlock with your Device PIN Passkey.');
          noCredErr.code = 'BIOMETRIC_PIN_FALLBACK';
          throw noCredErr;
        }
        var challenge = new Uint8Array(32);
        global.crypto.getRandomValues(challenge);
        return navigator.credentials.get({
          publicKey: {
            challenge: challenge,
            rpId: window.location.hostname || 'localhost',
            allowCredentials: filtered.map(function (p) { return { id: b64uToBuf(p.id), type: 'public-key' }; }),
            userVerification: 'preferred',
            timeout: 60000,
          },
        }).catch(handleWebAuthnCatch).then(function (assertion) {
          if (!assertion) throw new Error('Biometric verification cancelled.');
          var matched = allPks.find(function (p) { return p.id === assertion.id; });
          if (!matched) throw new Error('Passkey not recognized.');
          var db = loadDb();
          var userRow = db.Users.find(function (u) { return String(u.user_id) === String(matched.userId); });
          if (!userRow) throw new Error('Associated account not found.');
          saveSessionLocal(userRow.user_id, true);
          var pub = getUserPasskeysLocal(userRow.user_id);
          rememberKnownPasskeys(pub, userRow.email);
          return {
            token: 'local_' + userRow.user_id,
            user: serializeUser(userRow),
            passkeys: pub,
          };
        });
      });
    },

    removePasskey: function (id) {
      forgetKnownPasskey(id);
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/webauthn/' + encodeURIComponent(id), { method: 'DELETE' });
        }
        var userId = getSessionUserIdLocal();
        var next = loadJsonMap(PASSKEYS_KEY, []).filter(function (p) {
          return !(String(p.userId) === String(userId) && String(p.id) === String(id));
        });
        saveJsonMap(PASSKEYS_KEY, next);
        return { ok: true, passkeys: getUserPasskeysLocal(userId) };
      });
    },

    getRecords: function (sheet, date) {
      return probeServer().then(function (srv) {
        if (srv) {
          var qs = date ? '?date=' + encodeURIComponent(date) : '';
          return apiFetch('./api/records/' + sheet + qs);
        }
        var userId = getSessionUserIdLocal();
        var db = loadDb();
        var rows = getUserRowsLocal(db, sheet, userId);
        if (date) rows = rows.filter(function (r) { return r.date === date; });
        return { records: rows };
      });
    },

    createRecord: function (sheet, body) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/records/' + sheet, {
            method: 'POST',
            body: JSON.stringify(body),
          });
        }
        var userId = getSessionUserIdLocal();
        var db = loadDb();
        var userRow = db.Users.find(function (u) { return String(u.user_id) === String(userId); });
        var tz = (userRow && userRow.timezone) || 'Asia/Kolkata';
        var now = new Date().toISOString();
        var date = String(body.date || D.formatDateInTz(new Date(), tz));
        var rec = Object.assign({
          id: D.uid(sheet.slice(0, 3).toLowerCase()),
          user_id: userId,
          date: date,
          created_at: now,
          updated_at: now,
        }, body);

        if (sheet === 'Body_Tracking') {
          var h = Number(rec.height_cm) || 170;
          var w = Number(rec.weight_kg) || 68;
          rec.bmi = Math.round((w / ((h / 100) * (h / 100))) * 10) / 10;
        }
        if (sheet === 'Sleep_Tracking') {
          rec.duration_min = rec.duration_min != null ? Number(rec.duration_min) : D.calculateSleepMinutes(rec.bedtime, rec.wakeup_time);
        }
        if (sheet === 'Custom_Habits') {
          rec.is_predefined = 'false';
          rec.active = 'true';
        }
        if (sheet === 'Daily_Activities') {
          rec.completed = body.completed ? 'true' : 'false';
        }
        if (sheet === 'Notifications') {
          rec.reminder_key = body.reminder_key || ('custom_' + Date.now());
          rec.enabled = body.enabled === false ? 'false' : 'true';
        }

        db[sheet].push(rec);
        saveDb(db);
        return { record: rec };
      });
    },

    updateRecord: function (sheet, id, patch) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/records/' + sheet + '/' + encodeURIComponent(id), {
            method: 'PATCH',
            body: JSON.stringify(patch),
          });
        }
        var userId = getSessionUserIdLocal();
        var db = loadDb();
        var row = (db[sheet] || []).find(function (r) {
          return String(r.id) === String(id) && String(r.user_id) === String(userId);
        });
        if (!row) return Promise.reject(new Error('Record not found.'));
        Object.keys(patch || {}).forEach(function (k) {
          if (k === 'id' || k === 'user_id' || k === 'created_at') return;
          if (k === 'completed' || k === 'enabled' || k === 'active') {
            row[k] = patch[k] ? 'true' : 'false';
          } else {
            row[k] = patch[k];
          }
        });
        row.updated_at = new Date().toISOString();
        saveDb(db);
        return { record: row };
      });
    },

    deleteRecord: function (sheet, id) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/records/' + sheet + '/' + encodeURIComponent(id), { method: 'DELETE' });
        }
        var userId = getSessionUserIdLocal();
        var db = loadDb();
        db[sheet] = (db[sheet] || []).filter(function (r) {
          return !(String(r.id) === String(id) && String(r.user_id) === String(userId));
        });
        saveDb(db);
        return { ok: true };
      });
    },

    getDashboard: function (date) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/dashboard?date=' + encodeURIComponent(date));
        }
        var userId = getSessionUserIdLocal();
        var db = loadDb();
        var userRow = db.Users.find(function (u) { return String(u.user_id) === String(userId); });
        if (!userRow) return Promise.reject(new Error('User not found.'));
        return { summary: computeDashboardLocal(db, userId, date, userRow) };
      });
    },

    getReports: function (range, anchorDate) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/reports?range=' + encodeURIComponent(range) + '&date=' + encodeURIComponent(anchorDate));
        }
        var userId = getSessionUserIdLocal();
        var db = loadDb();
        var userRow = db.Users.find(function (u) { return String(u.user_id) === String(userId); });
        if (!userRow) return Promise.reject(new Error('User not found.'));
        var daysCount = range === 'monthly' ? 30 : range === 'weekly' ? 7 : 1;
        var days = [];
        var cursor = new Date(anchorDate + 'T12:00:00Z');
        for (var i = 0; i < daysCount; i++) {
          days.push(computeDashboardLocal(db, userId, cursor.toISOString().slice(0, 10), userRow));
          cursor.setUTCDate(cursor.getUTCDate() - 1);
        }
        days.reverse();

        // Persist Daily_Reports snapshot locally as well
        var snap = days[days.length - 1];
        if (snap) {
          var existing = db.Daily_Reports.find(function (r) {
            return String(r.user_id) === String(userId) && r.date === anchorDate;
          });
          var meals = [];
          if (snap.mealsStatus.breakfast) meals.push('Breakfast');
          if (snap.mealsStatus.lunch) meals.push('Lunch');
          if (snap.mealsStatus.dinner) meals.push('Dinner');
          var payload = {
            completion_pct: snap.completionPct,
            water_ml: snap.waterMl,
            exercise_min: snap.exerciseMin,
            protein_g: snap.proteinG,
            fruit_servings: snap.fruitServings,
            veg_servings: snap.vegServings,
            added_sugar_g: snap.addedSugarG,
            sleep_min: snap.sleepMin,
            habits_done: snap.habitsDone,
            habits_total: snap.habitsTotal,
            weight_kg: snap.latestWeightKg != null ? snap.latestWeightKg : '',
            meals_logged: meals.join(', '),
            summary_json: JSON.stringify(snap),
            updated_at: new Date().toISOString(),
          };
          if (existing) {
            Object.assign(existing, payload);
          } else {
            db.Daily_Reports.push(Object.assign({
              id: D.uid('rep'),
              user_id: userId,
              date: anchorDate,
              created_at: new Date().toISOString(),
            }, payload));
          }
          saveDb(db);
        }

        return { range: range, anchorDate: anchorDate, days: days };
      });
    },

    exportExcel: function (user) {
      return probeServer().then(function (srv) {
        if (srv) {
          window.location.href = './api/excel/export';
          return true;
        }
        if (!global.XLSX) {
          throw new Error('Excel library still loading. Please try again in a moment.');
        }
        var db = loadDb();
        var userId = user.user_id;
        var wb = global.XLSX.utils.book_new();
        D.WORKSHEET_NAMES.forEach(function (sheetName) {
          var rows = getUserRowsLocal(db, sheetName, userId).map(function (r) {
            if (sheetName === 'Users') {
              var copy = Object.assign({}, r);
              delete copy.password_hash;
              return copy;
            }
            return r;
          });
          var ws = rows.length
            ? global.XLSX.utils.json_to_sheet(rows)
            : global.XLSX.utils.aoa_to_sheet([['id', 'user_id', 'date']]);
          global.XLSX.utils.book_append_sheet(wb, ws, sheetName);
        });
        var safeName = String(user.full_name || 'user').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
        var today = D.formatDateInTz(new Date(), user.timezone || 'Asia/Kolkata');
        global.XLSX.writeFile(wb, 'healthy_life_' + safeName + '_' + today + '.xlsx');
        return true;
      });
    },

    importExcelFile: function (file, user) {
      return probeServer().then(function (srv) {
        return new Promise(function (resolve, reject) {
          var reader = new FileReader();
          if (srv) {
            reader.onload = function () {
              apiFetch('./api/excel/import', {
                method: 'POST',
                body: JSON.stringify({ fileBase64: reader.result }),
              }).then(resolve).catch(reject);
            };
            reader.onerror = function () { reject(new Error('Could not read Excel file.')); };
            reader.readAsDataURL(file);
            return;
          }
          reader.onload = function () {
            try {
              if (!global.XLSX) throw new Error('Excel parser unavailable.');
              var wb = global.XLSX.read(new Uint8Array(reader.result), { type: 'array' });
              var db = loadDb();
              var counts = {};
              D.WORKSHEET_NAMES.forEach(function (sheetName) {
                if (sheetName === 'Users') return;
                var ws = wb.Sheets[sheetName];
                if (!ws) return;
                var rows = global.XLSX.utils.sheet_to_json(ws, { defval: '' });
                var added = 0;
                var existingIds = {};
                db[sheetName].forEach(function (r) { existingIds[String(r.id)] = true; });
                rows.forEach(function (row) {
                  var rowId = String(row.id || D.uid(sheetName.slice(0, 3).toLowerCase()));
                  if (!existingIds[rowId]) {
                    db[sheetName].push(Object.assign({}, row, { id: rowId, user_id: user.user_id }));
                    existingIds[rowId] = true;
                    added++;
                  }
                });
                counts[sheetName] = added;
              });
              saveDb(db);
              resolve({ ok: true, importedCounts: counts });
            } catch (err) {
              reject(err);
            }
          };
          reader.onerror = function () { reject(new Error('Failed to read Excel file.')); };
          reader.readAsArrayBuffer(file);
        });
      });
    },

    getAppsScriptInfo: function () {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/sheets/apps-script').catch(function () {
            return { code: D.GOOGLE_APPS_SCRIPT_CODE, defaultUrl: D.DEFAULT_APPS_SCRIPT_URL };
          });
        }
        return { code: D.GOOGLE_APPS_SCRIPT_CODE, defaultUrl: D.DEFAULT_APPS_SCRIPT_URL };
      });
    },

    syncGoogleSheets: function (user, appsScriptUrl, secret) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/sheets/sync', {
            method: 'POST',
            body: JSON.stringify({ apps_script_url: appsScriptUrl, secret: secret }),
          });
        }
        if (!appsScriptUrl || appsScriptUrl.indexOf('https://script.google.com/') !== 0) {
          return Promise.reject(new Error('Please provide a valid deployed Google Apps Script Web App URL (https://script.google.com/...).'));
        }
        var db = loadDb();
        var sheets = {};
        D.WORKSHEET_NAMES.forEach(function (name) {
          sheets[name] = getUserRowsLocal(db, name, user.user_id).map(function (r) {
            if (name === 'Users') {
              var c = Object.assign({}, r);
              delete c.password_hash;
              if (typeof c.profile_picture === 'string' && c.profile_picture.length > 40000) {
                c.profile_picture = '[uploaded-avatar]';
              }
              return c;
            }
            return r;
          });
        });

        // text/plain avoids CORS preflight on Google Apps Script Web Apps
        return fetch(appsScriptUrl, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'syncAll',
            userId: user.user_id,
            secret: secret || '',
            sheets: sheets,
          }),
        })
          .then(function (res) { return res.text(); })
          .then(function (txt) {
            var parsed = null;
            try { parsed = JSON.parse(txt); } catch (e) { parsed = { ok: true, raw: txt }; }
            if (parsed && parsed.ok === false) throw new Error(parsed.error || 'Apps Script rejected sync.');
            return { ok: true, result: parsed };
          });
      });
    },

    pingSession: function () {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/ping', { method: 'POST', body: '{}' }).then(function (res) {
            if (res && res.token) memoryToken = res.token;
            return res;
          });
        }
        touchSessionLocal();
        return { ok: true, expiresInMs: SESSION_TTL_MS };
      });
    },

    verifyCurrentPassword: function (password) {
      return probeServer().then(function (srv) {
        if (srv) {
          return apiFetch('./api/auth/verify-password', {
            method: 'POST',
            body: JSON.stringify({ password: password }),
          }).then(function (res) {
            if (res && res.token) memoryToken = res.token;
            return res;
          });
        }
        var userId = getSessionUserIdLocal();
        var db = loadDb();
        var userRow = db.Users.find(function (u) { return String(u.user_id) === String(userId); });
        if (!userRow) return Promise.reject(new Error('Session expired. Please sign in again.'));
        return verifyPasswordLocal(password, userRow.password_hash).then(function (valid) {
          if (!valid) throw new Error('Incorrect password.');
          touchSessionLocal();
          return { ok: true };
        });
      });
    },

    isStaticHost: function () {
      return isStaticOnlyOrigin();
    },

    getDefaultPushRelayUrl: function () {
      return DEFAULT_PUSH_RELAY_URL;
    },

    getRemotePushBaseUrl: function () {
      return getRemotePushBaseUrl();
    },

    setRemotePushBaseUrl: function (url) {
      return setRemotePushBaseUrl(url);
    },

    getPushStatus: function (localEndpoint) {
      if (isStaticOnlyOrigin()) {
        if (!localEndpoint) {
          return Promise.resolve({ supported: true, relayMode: true, relayUrl: getRemotePushBaseUrl(), subscribedCount: 0, subscriptions: [] });
        }
        return remoteRelayFetch('/api/push/remote/status', {
          method: 'POST',
          body: JSON.stringify({ endpoint: localEndpoint }),
        })
          .then(function (res) {
            return Object.assign({ supported: true, relayMode: true, relayUrl: getRemotePushBaseUrl() }, res || {});
          })
          .catch(function () {
            return { supported: true, relayMode: true, relayUrl: getRemotePushBaseUrl(), subscribedCount: 0, subscriptions: [] };
          });
      }
      return apiFetch('./api/push/status')
        .then(function (res) {
          if (!res || typeof res !== 'object') {
            return { supported: false, subscribedCount: 0, subscriptions: [] };
          }
          return Object.assign({ supported: true, relayMode: false }, res);
        })
        .catch(function (err) {
          var msg = String((err && err.message) || '');
          if (msg.indexOf('401') !== -1 || msg.toLowerCase().indexOf('session') !== -1 || msg.toLowerCase().indexOf('authentication') !== -1) {
            return { supported: true, subscribedCount: 0, subscriptions: [], needsAuth: true };
          }
          return { supported: false, subscribedCount: 0, subscriptions: [] };
        });
    },

    getPushVapidKey: function () {
      if (isStaticOnlyOrigin()) {
        return remoteRelayFetch('/api/push/vapid-public-key', { method: 'GET' }).then(function (data) {
          if (!data || !data.publicKey) {
            var e = new Error('Push relay did not return a VAPID key.');
            e.code = 'PUSH_RELAY_UNAVAILABLE';
            throw e;
          }
          return { publicKey: data.publicKey };
        });
      }
      var urls = resolveApiUrls('api/push/vapid-public-key');
      var fetchKeyUrl = function (url) {
        return fetch(url, {
          cache: 'no-store',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        }).then(function (res) {
          var ct = res.headers.get('content-type') || '';
          if (ct.indexOf('application/json') !== -1) {
            return res.json().then(function (data) {
              if (!res.ok || !data || !data.publicKey) {
                throw new Error((data && data.error) || 'Push server error (' + res.status + ').');
              }
              isServerAvailable = true;
              serverModePromise = Promise.resolve(true);
              return { publicKey: data.publicKey };
            });
          }
          if (res.status === 401 || res.status === 403 || res.redirected || ct.indexOf('text/html') !== -1) {
            throw new Error('Preview authentication or session expired (HTTP ' + res.status + '). Please reload the page and sign in again.');
          }
          throw new Error('Push server returned status ' + res.status + '. Please refresh and try again.');
        });
      };
      return fetchKeyUrl(urls[0]).catch(function (err) {
        if (urls.length > 1) {
          return fetchKeyUrl(urls[1]);
        }
        return fetchKeyUrl(urls[0]).catch(function () {
          throw err;
        });
      });
    },

    subscribePush: function (subscription, deviceLabel, syncContext) {
      if (isStaticOnlyOrigin()) {
        var ctx = syncContext || {};
        return remoteRelayFetch('/api/push/remote/subscribe', {
          method: 'POST',
          body: JSON.stringify({
            subscription: subscription,
            deviceLabel: deviceLabel,
            timezone: ctx.timezone || 'Asia/Kolkata',
            reminders: ctx.reminders || [],
            dailyState: ctx.dailyState || {},
          }),
        });
      }
      return apiFetch('./api/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({ subscription: subscription, deviceLabel: deviceLabel }),
      }).then(function (res) {
        if (!res || typeof res !== 'object') {
          throw new Error('Unexpected response from push server. Please refresh the page and sign in again.');
        }
        return res;
      });
    },

    syncRemotePushState: function (endpoint, syncContext) {
      if (!isStaticOnlyOrigin() || !endpoint) return Promise.resolve({ ok: true, skipped: true });
      var ctx = syncContext || {};
      return remoteRelayFetch('/api/push/remote/sync', {
        method: 'POST',
        body: JSON.stringify({
          endpoint: endpoint,
          timezone: ctx.timezone || 'Asia/Kolkata',
          reminders: ctx.reminders || [],
          dailyState: ctx.dailyState || {},
        }),
      }).catch(function () { return { ok: false }; });
    },

    unsubscribePush: function (endpoint) {
      if (isStaticOnlyOrigin()) {
        if (!endpoint) return Promise.resolve({ ok: true, subscribedCount: 0 });
        return remoteRelayFetch('/api/push/remote/unsubscribe', {
          method: 'POST',
          body: JSON.stringify({ endpoint: endpoint }),
        }).catch(function () { return { ok: true, subscribedCount: 0 }; });
      }
      return apiFetch('./api/push/unsubscribe', {
        method: 'POST',
        body: JSON.stringify({ endpoint: endpoint }),
      });
    },

    sendTestPush: function (delaySec, endpoint) {
      if (isStaticOnlyOrigin()) {
        return remoteRelayFetch('/api/push/remote/test', {
          method: 'POST',
          body: JSON.stringify({ endpoint: endpoint || '', delaySec: delaySec || 0 }),
        });
      }
      return apiFetch('./api/push/test', {
        method: 'POST',
        body: JSON.stringify({ delaySec: delaySec || 0 }),
      });
    },

    downloadAndroidProjectZip: function (appUrl) {
      return probeServer().then(function (srv) {
        if (srv) {
          window.location.href = './api/android/project.zip?appUrl=' + encodeURIComponent(appUrl);
          return true;
        }
        var blob = buildLocalZipBlob(buildAndroidFilesList(appUrl));
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'healthy-life-android-project.zip';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        return true;
      });
    },
  };

  global.HLStorage = HLStorage;
})(window);
