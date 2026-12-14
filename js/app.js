(function (global, $) {
  'use strict';

  var D = global.HLData;
  var S = global.HLStorage;
  var C = global.HLCharts;
  var P = global.HLPages;

  function detectStandalone() {
    try {
      return Boolean(
        (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) ||
        global.navigator.standalone === true
      );
    } catch (e) {
      return false;
    }
  }

  function detectIOS() {
    try {
      return /iPad|iPhone|iPod/.test(navigator.userAgent) && !global.MSStream;
    } catch (e) {
      return false;
    }
  }

  function defaultAppUrl() {
    if (
      typeof window !== 'undefined' &&
      window.location &&
      window.location.origin &&
      window.location.origin.indexOf('localhost') === -1 &&
      String(window.location.protocol).indexOf('http') === 0
    ) {
      return window.location.origin + String(window.location.pathname || '').replace(/index\.html$/, '').replace(/\/$/, '');
    }
    return D.SHARED_PUBLIC_URL;
  }

  var state = {
    loading: true,
    busy: false,
    user: null,
    passkeys: [],
    authScreen: 'login',
    previewTheme: 'theme_b',
    previewDark: false,
    showLoginPass: false,
    showRegPass: false,
    showResetPass: false,
    showChangePass: false,
    forgotCodeIssued: '',
    loginDraft: { email: '', password: '', remember: true },
    regDraft: {
      full_name: '',
      dob: '',
      mobile: '',
      gender: 'female',
      email: '',
      password: '',
      confirm_password: '',
      profile_picture: '',
    },
    forgotDraft: { email: '', code: '', newPassword: '' },
    changePassDraft: { current: '', next: '', confirm: '' },

    activePage: 'dashboard',
    selectedDate: D.formatDateInTz(new Date(), 'Asia/Kolkata'),
    drawerOpen: false,
    showWelcomeModal: false,
    showAndroidModal: false,
    biometricModal: null,
    activeReminderAlert: null,
    notifSound: (function () {
      try { return localStorage.getItem('hl_notif_sound') !== '0'; } catch (e) { return true; }
    })(),
    androidTargetUrl: defaultAppUrl(),

    summary: null,
    weeklyTrend: [],
    mealIdeaIdx: 0,

    activities: [],
    activitiesFilter: 'All',
    activitiesQuery: '',

    waterRecords: [],
    waterDraft: { ml: 300, time: D.getCurrentHhmm('Asia/Kolkata'), notes: '' },

    exerciseRecords: [],
    exerciseSummaryTab: 'daily',
    exerciseDraft: {
      category: 'Walking',
      customName: '',
      startTime: '06:30',
      endTime: '07:05',
      durationOverride: '',
      caloriesInput: '',
      intensity: 'Moderate',
      notes: '',
    },

    foodRecords: [],
    activeMeal: 'Breakfast',
    showCustomFoodForm: false,
    nutritionDiet: 'All',
    nutritionCategory: 'All',
    nutritionSearch: '',
    customFoodDraft: {
      foodName: '',
      category: D.FOOD_CATEGORIES[0],
      dietType: 'Vegetarian',
      quantity: '1',
      unit: 'serving',
      mealTime: '09:00',
      calories: '220',
      protein: '8',
      carbs: '30',
      fat: '6',
      fibre: '4',
      fruitServings: '0',
      vegServings: '1',
      addedSugar: '0',
      naturalSugar: '0',
      sugarSource: 'none',
    },

    dailyActivitiesRaw: [],
    sleepRecords: [],
    sleepChartTab: 'weekly',
    sleepDraft: { bedtime: '22:30', wakeup: '06:30', quality: 'Good', interruptions: '0', notes: '' },

    habits: [],
    editingHabitId: null,
    editHabitTitle: '',
    habitNoteDrafts: {},

    bodyRecords: [],
    bodyDraft: { heightCm: '170', weightKg: '68', waistCm: '', chestCm: '', hipCm: '', armCm: '', notes: '' },

    reportsRange: 'daily',
    reportDays: [],
    shareFields: D.SHARE_FIELDS.reduce(function (acc, f) {
      acc[f.key] = Boolean(f.defaultOn);
      return acc;
    }, {}),

    reminders: [],
    profileDraft: {
      full_name: '',
      dob: '',
      mobile: '',
      gender: 'female',
      profile_picture: '',
      goals: Object.assign({}, D.DEFAULT_GOALS),
    },
    showAppsScriptCode: false,
    appsScriptCode: D.GOOGLE_APPS_SCRIPT_CODE,

    deferredPrompt: null,
    pwa: {
      isInstallable: false,
      isInstalled: detectStandalone(),
      isIOS: detectIOS(),
    },
    pushStatus: {
      supported: false,
      subscribed: false,
      subscribedCount: 0,
      loading: false,
      relayMode: typeof S.isStaticHost === 'function' ? S.isStaticHost() : false,
      relayUrl: typeof S.getRemotePushBaseUrl === 'function' ? S.getRemotePushBaseUrl() : '',
      relayError: '',
      periodicSyncActive: false,
      endpoint: '',
      nativeAndroid: Boolean(global.HealthyLifeAndroid && global.HealthyLifeAndroid.isNativeAndroid && global.HealthyLifeAndroid.isNativeAndroid()),
      nativeAlarmCount: 0,
    },
    appLocked: false,
    appLockPasswordMode: false,
  };

  var toastSeq = 0;
  var reminderTimer = null;
  var LAST_ACTIVITY_KEY = 'hl_last_activity_ts';
  var SESSION_IDLE_MS = 30 * 60 * 1000;
  var lastPingSentAt = 0;

  function getLastActivityTs() {
    try {
      return Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0) || 0;
    } catch (e) {
      return 0;
    }
  }

  function clearActivityTs() {
    try { localStorage.removeItem(LAST_ACTIVITY_KEY); } catch (e) {}
  }

  function handleSessionExpired() {
    if (!state.user) return;
    var expUid = state.user.user_id;
    S.logout().catch(function () {}).finally(function () {
      if (expUid) {
        try { sessionStorage.removeItem('hl_welcome_ack_' + expUid); } catch (e) {}
      }
      clearActivityTs();
      state.user = null;
      state.appLocked = false;
      state.appLockPasswordMode = false;
      state.showWelcomeModal = false;
      state.biometricModal = null;
      state.activeReminderAlert = null;
      state.drawerOpen = false;
      state.activePage = 'dashboard';
      notify('Session expired after 30 minutes of inactivity. Please sign in again.', 'info');
      renderApp();
    });
  }

  function recordUserActivity(forcePing) {
    var now = Date.now();
    try { localStorage.setItem(LAST_ACTIVITY_KEY, String(now)); } catch (e) {}
    if (state.user && !state.appLocked && (forcePing || now - lastPingSentAt >= 45000)) {
      lastPingSentAt = now;
      if (typeof S.pingSession === 'function') {
        S.pingSession().catch(function (err) {
          var msg = String((err && err.message) || '');
          if (msg.indexOf('401') !== -1 || msg.toLowerCase().indexOf('session') !== -1 || msg.toLowerCase().indexOf('authentication') !== -1) {
            handleSessionExpired();
          }
        });
      }
    }
  }

  function urlBase64ToUint8Array(base64String) {
    var padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var rawData = atob(base64);
    var outputArray = new Uint8Array(rawData.length);
    for (var i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  function detectDeviceLabel() {
    var ua = String(navigator.userAgent || '');
    if (/Android/i.test(ua)) return 'Android Mobile';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'iPhone / iPad';
    return 'Desktop Browser';
  }

  function syncNativeAndroidReminders() {
    var bridge = global.HealthyLifeAndroid;
    if (!bridge || typeof bridge.syncReminders !== 'function' || !state.user) return;
    try {
      state.pushStatus.nativeAndroid = true;
      var tz = state.user.timezone || 'Asia/Kolkata';
      bridge.syncReminders(JSON.stringify(state.reminders || []), tz);
      if (typeof bridge.getAlarmCount === 'function') {
        state.pushStatus.nativeAlarmCount = Number(bridge.getAlarmCount() || 0);
      }
    } catch (e) {}
  }

  function ensurePushServiceWorker() {
    return navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
      if (reg && reg.update) reg.update().catch(function () {});
      if (reg && reg.active) return reg;
      return new Promise(function (resolve, reject) {
        var settled = false;
        var timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          if (reg && (reg.active || reg.waiting || reg.installing)) {
            resolve(reg);
          } else {
            reject(new Error('Service worker took too long to activate. Please reload the page and try again.'));
          }
        }, 8000);
        navigator.serviceWorker.ready
          .then(function (readyReg) {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(readyReg || reg);
          })
          .catch(function (err) {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (reg && reg.active) resolve(reg);
            else reject(err);
          });
      });
    });
  }

  function buildPushSyncContext() {
    var s = state.summary || {};
    var meals = s.mealsStatus || {};
    return {
      timezone: (state.user && state.user.timezone) || 'Asia/Kolkata',
      reminders: state.reminders || [],
      dailyState: {
        date: state.selectedDate || D.formatDateInTz(new Date(), (state.user && state.user.timezone) || 'Asia/Kolkata'),
        waterMl: Number(s.waterMl || 0),
        waterGoalMl: Number(s.waterGoalMl || 3000),
        meals: {
          Breakfast: Boolean(meals.breakfast),
          Lunch: Boolean(meals.lunch),
          Dinner: Boolean(meals.dinner),
        },
        sleepMin: Number(s.sleepMin || 0),
      },
    };
  }

  function tryRegisterPeriodicSync(reg) {
    if (!reg || !reg.periodicSync || typeof reg.periodicSync.register !== 'function') {
      return Promise.resolve(false);
    }
    return reg.periodicSync
      .register('hl-wellness-sync', { minInterval: 30 * 60 * 1000 })
      .then(function () {
        state.pushStatus.periodicSyncActive = true;
        return true;
      })
      .catch(function () { return false; });
  }

  function refreshPushStatus() {
    if (!state.user) return Promise.resolve();
    var supportsPush = Boolean('serviceWorker' in navigator && 'PushManager' in global && 'Notification' in global);
    state.pushStatus.supported = supportsPush;
    state.pushStatus.relayMode = typeof S.isStaticHost === 'function' ? S.isStaticHost() : false;
    state.pushStatus.relayUrl = typeof S.getRemotePushBaseUrl === 'function' ? S.getRemotePushBaseUrl() : '';
    if (!supportsPush) {
      return Promise.resolve();
    }
    return navigator.serviceWorker.ready
      .then(function (reg) {
        return reg.pushManager.getSubscription();
      })
      .catch(function () { return null; })
      .then(function (localSub) {
        var ep = localSub ? localSub.endpoint : '';
        state.pushStatus.endpoint = ep;
        return S.getPushStatus(ep)
          .catch(function () { return { supported: false, subscribedCount: 0 }; })
          .then(function (srvStatus) {
            srvStatus = srvStatus || {};
            state.pushStatus.supported = Boolean(srvStatus.supported !== false);
            state.pushStatus.subscribedCount = Number(srvStatus.subscribedCount || 0);
            state.pushStatus.subscribed = Boolean(localSub && (!srvStatus.relayMode || srvStatus.subscribed !== false));
            if (localSub && Notification.permission === 'granted' && !srvStatus.needsAuth) {
              return S.subscribePush(localSub.toJSON(), detectDeviceLabel(), buildPushSyncContext())
                .then(function (saved) {
                  state.pushStatus.subscribed = true;
                  state.pushStatus.relayError = '';
                  if (saved && typeof saved.subscribedCount === 'number') {
                    state.pushStatus.subscribedCount = saved.subscribedCount;
                  }
                })
                .catch(function () {});
            }
          });
      });
  }

  function enableBackgroundPush() {
    if (typeof Notification === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in global)) {
      notify('Background Web Push is not supported in this browser. Install the Android APK or open in Android Chrome.', 'info');
      return Promise.resolve();
    }
    state.pushStatus.loading = true;
    state.pushStatus.relayError = '';
    renderPageOnly();
    var swRegRef = null;
    return Notification.requestPermission()
      .then(function (perm) {
        if (perm !== 'granted') {
          throw new Error('Notification permission was ' + perm + '. Allow notifications in browser settings to receive background alerts.');
        }
        return ensurePushServiceWorker().then(function (reg) {
          swRegRef = reg;
          return S.getPushVapidKey().then(function (keyInfo) {
            return [reg, keyInfo];
          });
        });
      })
      .then(function (res) {
        var reg = res[0];
        var keyInfo = res[1] || {};
        if (!keyInfo.publicKey) {
          throw new Error('Could not connect to the push server. Please refresh the page and ensure you are online.');
        }
        return reg.pushManager.getSubscription().then(function (existing) {
          if (existing) return existing;
          return reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(keyInfo.publicKey),
          });
        });
      })
      .then(function (sub) {
        state.pushStatus.endpoint = sub ? sub.endpoint : '';
        return S.subscribePush(sub.toJSON(), detectDeviceLabel(), buildPushSyncContext());
      })
      .then(function (saved) {
        state.pushStatus.subscribed = true;
        state.pushStatus.relayError = '';
        state.pushStatus.subscribedCount = Number((saved && saved.subscribedCount) || 1);
        tryRegisterPeriodicSync(swRegRef);
        notify('Background Mobile Push enabled! Alerts will ring even when the app is closed.', 'success');
      })
      .catch(function (err) {
        var msg = (err && err.message) || 'Could not enable background push.';
        if (err && err.code === 'PUSH_RELAY_UNAVAILABLE') {
          state.pushStatus.relayError = msg;
          if (swRegRef) {
            tryRegisterPeriodicSync(swRegRef).then(function (ok) {
              if (ok) renderPageOnly();
            });
          }
          notify(msg, 'info');
          return;
        }
        if (msg.indexOf('401') !== -1 || msg.toLowerCase().indexOf('authentication') !== -1 || msg.toLowerCase().indexOf('session') !== -1) {
          msg = 'Please sign out and sign back in once to activate background push alerts on this device.';
        }
        notify(msg, 'error');
      })
      .finally(function () {
        state.pushStatus.loading = false;
        renderPageOnly();
      });
  }

  function disableBackgroundPush() {
    state.pushStatus.loading = true;
    renderPageOnly();
    return ('serviceWorker' in navigator
      ? navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); })
      : Promise.resolve(null)
    )
      .then(function (sub) {
        var endpoint = sub ? sub.endpoint : undefined;
        var unsubPromise = sub ? sub.unsubscribe().catch(function () {}) : Promise.resolve();
        return unsubPromise.then(function () {
          return S.unsubscribePush(endpoint);
        });
      })
      .then(function (res) {
        state.pushStatus.subscribed = false;
        state.pushStatus.subscribedCount = Number((res && res.subscribedCount) || 0);
        notify('Background Mobile Push paused on this device.', 'info');
      })
      .catch(function (err) {
        notify((err && err.message) || 'Could not disable background push.', 'error');
      })
      .finally(function () {
        state.pushStatus.loading = false;
        renderPageOnly();
      });
  }

  // ── TOASTS & ACCESSIBLE CONFIRMATION MODAL ─────────────────────────────────
  function notify(message, tone) {
    tone = tone || 'success';
    var $root = $('#hl-toast-root');
    if (!$root.length) return;
    var id = 'hl_toast_' + (++toastSeq);
    var iconName = tone === 'error' ? 'alertCircle' : tone === 'info' ? 'info' : 'checkCircle';
    var $el = $(
      '<div id="' + id + '" class="hl-toast hl-toast-' + tone + '">' +
        '<span class="flex-shrink-0">' + D.iconSvg(iconName, 16) + '</span>' +
        '<span class="flex-grow-1 min-w-0" style="overflow-wrap:anywhere;line-height:1.35;">' + D.escapeHtml(message) + '</span>' +
        '<button type="button" class="btn p-0 border-0 bg-transparent text-white opacity-75 flex-shrink-0" aria-label="Dismiss notification">' +
          D.iconSvg('x', 14) +
        '</button>' +
      '</div>'
    );
    $el.find('button').on('click', function () {
      $el.fadeOut(160, function () { $el.remove(); });
    });
    $root.append($el);
    setTimeout(function () {
      $el.fadeOut(200, function () { $el.remove(); });
    }, 4200);
  }

  function confirmModal(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var $modalRoot = $('#hl-modal-root');
      var prevHtml = $modalRoot.html();
      var html = (
        '<div class="hl-backdrop-modal" id="hl-confirm-backdrop">' +
          '<div role="dialog" aria-modal="true" class="hl-modal-panel p-4 d-flex flex-column gap-3" style="max-width:26rem;">' +
            '<div class="d-flex align-items-start gap-3">' +
              '<div class="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0" style="width:40px;height:40px;background:rgba(225,29,72,0.12);color:#e11d48;">' +
                D.iconSvg('alertCircle', 20) +
              '</div>' +
              '<div>' +
                '<h3 class="font-display fw-bold mb-1" style="font-size:1.05rem;">' + D.escapeHtml(opts.title || 'Confirm Action') + '</h3>' +
                '<p class="text-muted-hl mb-0" style="font-size:0.875rem;">' + D.escapeHtml(opts.message || 'Are you sure you want to proceed?') + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="d-flex justify-content-end gap-2 pt-2">' +
              '<button type="button" id="hl-confirm-cancel" class="hl-btn-outline" style="min-height:40px;font-size:13px;">' + D.escapeHtml(opts.cancelLabel || 'Cancel') + '</button>' +
              '<button type="button" id="hl-confirm-ok" class="hl-btn-danger" style="min-height:40px;font-size:13px;">' + D.escapeHtml(opts.confirmLabel || 'Confirm') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
      $modalRoot.html(html);

      function cleanup(ans) {
        $modalRoot.html(prevHtml);
        resolve(ans);
      }

      $('#hl-confirm-cancel').on('click', function () { cleanup(false); });
      $('#hl-confirm-ok').on('click', function () { cleanup(true); });
      $('#hl-confirm-backdrop').on('click', function (e) {
        if (e.target === this) cleanup(false);
      });
    });
  }

  function resizeImageToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          try {
            var size = 256;
            var canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            var ctx = canvas.getContext('2d');
            var minDim = Math.min(img.width, img.height);
            var sx = (img.width - minDim) / 2;
            var sy = (img.height - minDim) / 2;
            ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
            resolve(canvas.toDataURL('image/jpeg', 0.85));
          } catch (err) {
            resolve(reader.result);
          }
        };
        img.onerror = function () { resolve(reader.result); };
        img.src = reader.result;
      };
      reader.onerror = function () { reject(new Error('Could not read image file.')); };
      reader.readAsDataURL(file);
    });
  }

  function copyToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        notify(successMsg || 'Copied to clipboard!', 'success');
      }).catch(function () {
        fallbackCopy(text, successMsg);
      });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      notify(successMsg || 'Copied to clipboard!', 'success');
    } catch (e) {
      notify('Unable to copy automatically.', 'error');
    }
    ta.remove();
  }

  // ── THEME & RENDER PIPELINE ────────────────────────────────────────────────
  function applyActiveTheme() {
    if (state.user) {
      D.applyThemeToDocument(state.user.theme_preset, state.user.dark_mode);
    } else {
      D.applyThemeToDocument(state.previewTheme, state.previewDark);
    }
  }

  function syncProfileDraftFromUser() {
    if (!state.user) return;
    state.profileDraft = {
      full_name: state.user.full_name || '',
      dob: state.user.dob || '',
      mobile: state.user.mobile || '',
      gender: state.user.gender || 'other',
      profile_picture: state.user.profile_picture || '',
      goals: Object.assign({}, D.DEFAULT_GOALS, state.user.goals || {}),
    };
  }

  function rebuildActivitiesList() {
    var d = state.selectedDate;
    var items = [];

    (state.waterRecords || []).filter(function (r) { return r.date === d; }).forEach(function (r) {
      items.push({
        id: r.id,
        sheet: 'Water_Tracking',
        module: 'Water',
        title: 'Drank ' + r.amount_ml + ' ml water',
        detail: r.notes || 'Hydration log',
        time: r.time || '08:00',
        date: r.date,
      });
    });

    (state.exerciseRecords || []).filter(function (r) { return r.date === d; }).forEach(function (r) {
      items.push({
        id: r.id,
        sheet: 'Exercise_Tracking',
        module: 'Exercise',
        title: r.activity_name + ' (' + r.duration_min + ' min)',
        detail: (r.intensity || 'Moderate') + ' · ~' + r.calories_est + ' kcal' + (r.notes ? ' · ' + r.notes : ''),
        time: r.start_time || '07:00',
        date: r.date,
      });
    });

    (state.foodRecords || []).filter(function (r) { return r.date === d; }).forEach(function (r) {
      items.push({
        id: r.id,
        sheet: 'Food_Tracking',
        module: 'Nutrition',
        title: r.food_name + ' (' + r.meal_type + ')',
        detail: r.calories + ' kcal · ' + r.protein_g + 'g P · ' + r.fibre_g + 'g Fib',
        time: r.meal_time || '12:00',
        date: r.date,
      });
    });

    (state.sleepRecords || []).filter(function (r) { return r.date === d; }).forEach(function (r) {
      items.push({
        id: r.id,
        sheet: 'Sleep_Tracking',
        module: 'Sleep',
        title: 'Sleep · ' + (Number(r.duration_min || 0) / 60).toFixed(1) + ' hrs (' + r.quality + ')',
        detail: r.bedtime + ' → ' + r.wakeup_time + (r.notes ? ' · ' + r.notes : ''),
        time: r.wakeup_time || '06:30',
        date: r.date,
      });
    });

    var habitTitleMap = {};
    (state.habits || []).forEach(function (h) { habitTitleMap[String(h.id)] = h.title; });

    (state.dailyActivitiesRaw || []).forEach(function (r) {
      if (r.date !== d) return;
      var done = String(r.completed) === 'true' || r.completed === true;
      if (!done) return;
      if (r.type === 'habit') {
        items.push({
          id: r.id,
          sheet: 'Daily_Activities',
          module: 'Habit',
          title: habitTitleMap[String(r.ref_id)] || 'Daily Habit Completed',
          detail: r.notes || 'Habit checklist item',
          time: r.time || '09:00',
          date: r.date,
        });
      } else if (r.type === 'sugar_free') {
        items.push({
          id: r.id,
          sheet: 'Daily_Activities',
          module: 'Nutrition',
          title: 'Sugar-Free Day Milestone',
          detail: 'Marked zero added sweets / sodas',
          time: r.time || '20:00',
          date: r.date,
        });
      }
    });

    items.sort(function (a, b) { return String(b.time || '').localeCompare(String(a.time || '')); });
    state.activities = items;
  }

  function renderModals() {
    var html = '';
    if (state.biometricModal) {
      html += P.renderBiometricModal(state.biometricModal.mode, state.biometricModal);
    } else if (state.showAndroidModal) {
      html += P.renderAndroidModal(state.androidTargetUrl || defaultAppUrl(), state.pwa);
    } else if (state.showWelcomeModal && state.user) {
      html += P.renderWelcomeModal(state.user);
    }
    $('#hl-modal-root').html(html);
  }

  function renderApp() {
    global.__HL_BOOTED__ = true;
    applyActiveTheme();
    var $root = $('#hl-root');

    try {
      if (state.loading) {
        $root.html(
          '<div class="hl-dashboard-bg min-vh-100 d-flex flex-column align-items-center justify-content-center gap-3 p-4">' +
            C.brandMark(54) +
            '<div class="font-display fw-bold" style="font-size:1.15rem;">Loading Healthy Life...</div>' +
          '</div>'
        );
        renderModals();
        return;
      }

      if (!state.user) {
        $root.html(P.renderAuthView(state));
        renderModals();
        return;
      }

      if (state.appLocked) {
        $root.html(P.renderAppLockView(state));
        renderModals();
        return;
      }

      var pageHtml = P.renderPage(state.activePage, state);
      $root.html(P.renderShellLayout(state, pageHtml));
      renderModals();
    } catch (err) {
      $root.html(
        '<div class="hl-dashboard-bg min-vh-100 d-flex align-items-center justify-content-center p-4">' +
          '<div class="hl-card p-4 text-center d-flex flex-column gap-3" style="max-width:24rem;">' +
            C.brandMark(44) +
            '<h2 class="font-display fw-bold mb-0" style="font-size:1.1rem;">Unable to display screen</h2>' +
            '<p class="text-muted-hl mb-0" style="font-size:0.85rem;">' + D.escapeHtml((err && err.message) || 'Please reload or sign in again.') + '</p>' +
            '<div class="d-flex justify-content-center gap-2">' +
              '<button type="button" onclick="window.location.reload()" class="hl-btn-gradient px-3" style="min-height:40px;font-size:12px;">Reload App</button>' +
              '<button type="button" data-action="logout" class="hl-btn-outline px-3" style="min-height:40px;font-size:12px;">Sign Out</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
  }

  function renderPageOnly() {
    if (!state.user || state.appLocked) {
      renderApp();
      return;
    }
    var $content = $('#hl-page-content');
    if ($content.length) {
      $content.html(P.renderPage(state.activePage, state));
      renderModals();
    } else {
      renderApp();
    }
  }

  // ── WELCOME MODAL ONCE PER LOGIN SESSION ───────────────────────────────────
  function markWelcomePendingOnLogin(user) {
    if (!user) return;
    try { sessionStorage.removeItem('hl_welcome_ack_' + user.user_id); } catch (e) {}
    state.showWelcomeModal = true;
  }

  function syncWelcomeFromSession(user) {
    if (!user) {
      state.showWelcomeModal = false;
      return;
    }
    try {
      state.showWelcomeModal = !sessionStorage.getItem('hl_welcome_ack_' + user.user_id);
    } catch (e) {
      state.showWelcomeModal = true;
    }
  }

  function acknowledgeWelcomeModal() {
    if (state.user) {
      try { sessionStorage.setItem('hl_welcome_ack_' + state.user.user_id, '1'); } catch (e) {}
    }
    state.showWelcomeModal = false;
    renderModals();
  }

  function refreshAllData() {
    if (!state.user) return Promise.resolve();
    var d = state.selectedDate;
    return Promise.all([
      S.getDashboard(d),
      S.getReports('weekly', d),
      S.getRecords('Water_Tracking'),
      S.getRecords('Exercise_Tracking'),
      S.getRecords('Food_Tracking'),
      S.getRecords('Sleep_Tracking'),
      S.getRecords('Body_Tracking'),
      S.getRecords('Custom_Habits'),
      S.getRecords('Daily_Activities', d),
      S.getRecords('Notifications'),
      S.getReports(state.reportsRange || 'daily', d),
    ]).then(function (res) {
      state.summary = res[0] ? res[0].summary : null;
      state.weeklyTrend = res[1] && res[1].days ? res[1].days : [];
      state.waterRecords = res[2] ? res[2].records || [] : [];
      state.exerciseRecords = res[3] ? res[3].records || [] : [];
      state.foodRecords = res[4] ? res[4].records || [] : [];
      state.sleepRecords = res[5] ? res[5].records || [] : [];
      state.bodyRecords = res[6] ? res[6].records || [] : [];
      state.habits = res[7] ? res[7].records || [] : [];
      state.dailyActivitiesRaw = res[8] ? res[8].records || [] : [];
      state.reminders = res[9] ? res[9].records || [] : [];
      state.reportDays = res[10] && res[10].days ? res[10].days : [];

      if (state.bodyRecords.length > 0 && !state.bodyDraft.waistCm) {
        var latestBody = state.bodyRecords.slice().sort(function (a, b) {
          return String(b.date).localeCompare(String(a.date));
        })[0];
        if (latestBody) {
          state.bodyDraft.heightCm = String(latestBody.height_cm || state.bodyDraft.heightCm);
          state.bodyDraft.weightKg = String(latestBody.weight_kg || state.bodyDraft.weightKg);
        }
      }
      rebuildActivitiesList();
      autoClearCompletedAlert();
      syncNativeAndroidReminders();
      if (state.pushStatus.subscribed && state.pushStatus.endpoint && typeof S.syncRemotePushState === 'function') {
        S.syncRemotePushState(state.pushStatus.endpoint, buildPushSyncContext());
      }
    });
  }

  function applyQueryLaunchParams() {
    try {
      var params = new URLSearchParams(global.location.search || '');
      var targetPage = params.get('page');
      var quickWater = Number(params.get('quickWater') || 0);
      var meal = params.get('meal');
      if (targetPage) {
        state.activePage = targetPage;
      }
      if (meal) {
        state.activeMeal = meal;
      }
      if (quickWater > 0 && state.user) {
        S.createRecord('Water_Tracking', {
          date: state.selectedDate,
          time: D.getCurrentHhmm(state.user.timezone || 'Asia/Kolkata'),
          amount_ml: quickWater,
          notes: 'Logged from background notification (+' + quickWater + ' ml)',
        }).then(function () {
          notify('Logged +' + quickWater + ' ml water from notification!', 'success');
          return refreshAllData();
        }).then(renderApp).catch(function () {});
      }
      if (targetPage || quickWater || meal) {
        global.history.replaceState({}, '', global.location.pathname);
      }
    } catch (e) {}
  }

  function bootstrap() {
    var bootDone = false;
    var bootGuard = setTimeout(function () {
      if (!bootDone && state.loading) {
        state.loading = false;
        renderApp();
      }
    }, 8000);

    S.init()
      .then(function () {
        var lastAct = getLastActivityTs();
        if (lastAct > 0 && (Date.now() - lastAct > SESSION_IDLE_MS)) {
          clearActivityTs();
          return S.logout().catch(function () {}).then(function () {
            throw new Error('SESSION_IDLE_EXPIRED');
          });
        }
        return S.me();
      })
      .then(function (data) {
        state.user = data.user;
        state.passkeys = data.passkeys || [];
        state.appLocked = true;
        state.appLockPasswordMode = false;
        state.selectedDate = D.formatDateInTz(new Date(), state.user.timezone || 'Asia/Kolkata');
        state.waterDraft.time = D.getCurrentHhmm(state.user.timezone || 'Asia/Kolkata');
        syncProfileDraftFromUser();
        syncWelcomeFromSession(state.user);
        recordUserActivity(true);
        state.loading = false;
        applyQueryLaunchParams();
        renderApp();
        refreshAllData()
          .then(function () { return refreshPushStatus(); })
          .then(function () { if (!state.appLocked) renderApp(); })
          .catch(function () {});
      })
      .catch(function (err) {
        state.user = null;
        state.appLocked = false;
        if (err && err.message === 'SESSION_IDLE_EXPIRED') {
          notify('Session expired after 30 minutes of inactivity. Please sign in again.', 'info');
        } else {
          var known = (S.getKnownPasskeys ? S.getKnownPasskeys() : []) || [];
          var knownPins = known.filter(function (k) { return k.kind === 'pin'; });
          if (known.length > 0 && known[0].email) {
            state.loginDraft.email = state.loginDraft.email || known[0].email;
          }
          if (knownPins.length > 0 && !state.biometricModal) {
            state.biometricModal = {
              mode: 'login',
              email: state.loginDraft.email || knownPins[0].email || '',
              knownPinUsers: knownPins,
              note: 'Biometric unlock is requested on app open. Enter your PIN or close to sign in with password.',
            };
          }
        }
      })
      .finally(function () {
        bootDone = true;
        clearTimeout(bootGuard);
        state.loading = false;
        applyQueryLaunchParams();
        renderApp();
        startReminderLoop();
      });
  }

  // ── SMART WELLNESS REMINDER SCHEDULER ──────────────────────────────────────
  function minToHhmm(totalMin) {
    var m = Math.max(0, Math.min(23 * 60 + 59, Number(totalMin) || 0));
    var h = Math.floor(m / 60);
    var rem = m % 60;
    return (h < 10 ? '0' : '') + h + ':' + (rem < 10 ? '0' : '') + rem;
  }

  function playReminderChime() {
    if (state.notifSound === false) return;
    try {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var now = ctx.currentTime;
      [659.25, 830.61].forEach(function (freq, idx) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.3);
      });
    } catch (e) {}
  }

  function getTodayCompletionSnapshot(today) {
    var waterGoalMl = Math.round(Number((state.user && state.user.goals && state.user.goals.waterLitres) || 3) * 1000);
    if (state.summary && state.selectedDate === today) {
      var ms = state.summary.mealsStatus || {};
      return {
        waterMl: Number(state.summary.waterMl || 0),
        waterGoalMl: Number(state.summary.waterGoalMl || waterGoalMl),
        meals: {
          Breakfast: Boolean(ms.breakfast),
          Lunch: Boolean(ms.lunch),
          Dinner: Boolean(ms.dinner),
        },
        sleepMin: Number(state.summary.sleepMin || 0),
      };
    }
    var waterMl = (state.waterRecords || []).reduce(function (sum, r) {
      return r.date === today ? sum + Number(r.amount_ml || 0) : sum;
    }, 0);
    var meals = { Breakfast: false, Lunch: false, Dinner: false };
    (state.foodRecords || []).forEach(function (r) {
      if (r.date === today && meals.hasOwnProperty(r.meal_type)) {
        meals[r.meal_type] = true;
      }
    });
    var sleepMin = (state.sleepRecords || []).reduce(function (sum, r) {
      return r.date === today ? sum + Number(r.duration_min || 0) : sum;
    }, 0);
    return { waterMl: waterMl, waterGoalMl: waterGoalMl, meals: meals, sleepMin: sleepMin };
  }

  function autoClearCompletedAlert() {
    if (!state.activeReminderAlert || !state.user) return;
    var tz = state.user.timezone || 'Asia/Kolkata';
    var today = D.formatDateInTz(new Date(), tz);
    var snap = getTodayCompletionSnapshot(today);
    var a = state.activeReminderAlert;
    var done = false;
    if (a.reminderKey === 'water' && snap.waterMl >= snap.waterGoalMl) done = true;
    if (a.mealType && snap.meals[a.mealType]) done = true;
    if (a.reminderKey === 'bedtime' && snap.sleepMin > 0) done = true;
    if (done) {
      state.activeReminderAlert = null;
      $('#hl-reminder-banner-root').html('');
    }
  }

  function deliverReminder(cfg, hhmm, isPrimary) {
    if (isPrimary) {
      state.activeReminderAlert = {
        reminderKey: cfg.reminder_key,
        title: cfg.title,
        timeLabel: hhmm,
        scheduleLabel: cfg.scheduleLabel,
        actionType: cfg.actionType,
        mealType: cfg.mealType || '',
      };
      $('#hl-reminder-banner-root').html(P.renderReminderAlertBanner(state.activeReminderAlert));
      playReminderChime();
    }
    notify(cfg.title, 'info');
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      var opts = {
        body: cfg.title + ' (' + cfg.scheduleLabel + ')',
        icon: './assets/icons/pwa-192x192.png',
        tag: 'hl_' + (cfg.reminder_key || 'reminder'),
        renotify: true,
      };
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) {
          if (reg && reg.showNotification) {
            return reg.showNotification('Healthy Life Reminder', opts);
          }
          new Notification('Healthy Life Reminder', opts);
        }).catch(function () {
          try { new Notification('Healthy Life Reminder', opts); } catch (e) {}
        });
      } else {
        try { new Notification('Healthy Life Reminder', opts); } catch (e) {}
      }
    }
  }

  function checkDueReminders(allowCatchup) {
    if (!state.user) return;
    if (state.user.privacy && state.user.privacy.allowLocalReminders === false) return;
    var tz = state.user.timezone || 'Asia/Kolkata';
    var now = new Date();
    var today = D.formatDateInTz(now, tz);
    var hhmm = D.getCurrentHhmm(tz);
    var nowMin = D.hhmmToMin(hhmm);
    if (nowMin < 0) return;

    var firedKey = 'hl_notif_fired_' + state.user.user_id + '_' + today;
    var firedMap = {};
    try { firedMap = JSON.parse(localStorage.getItem(firedKey) || '{}') || {}; } catch (e) { firedMap = {}; }

    var snap = getTodayCompletionSnapshot(today);
    var dayNum = now.getDay();
    var isWeekday = dayNum >= 1 && dayNum <= 5;
    var dueList = [];

    (state.reminders || []).forEach(function (r) {
      var enabled = String(r.enabled) === 'true' || r.enabled === true;
      if (!enabled) return;
      var cfg = D.getEffectiveReminderConfig(r);

      // Completion suppression
      if (cfg.reminder_key === 'water' && snap.waterMl >= snap.waterGoalMl) return;
      if (cfg.mealType && snap.meals[cfg.mealType]) return;
      if (cfg.reminder_key === 'bedtime' && snap.sleepMin > 0) return;

      var slotHhmm = '';
      var hit = false;

      if (cfg.mode === 'every_30m' || cfg.mode === 'window_10m' || cfg.mode === 'hourly') {
        if (nowMin >= cfg.startMin && nowMin <= cfg.endMin) {
          var step = cfg.intervalMin || 30;
          var offset = nowMin - cfg.startMin;
          var slotOffset = Math.floor(offset / step) * step;
          var slotMin = cfg.startMin + slotOffset;
          slotHhmm = minToHhmm(slotMin);
          if (offset % step === 0) hit = true;
          else if (allowCatchup && (nowMin - slotMin) < step) hit = true;
        }
      } else if (cfg.mode === 'daily' || cfg.mode === 'weekdays') {
        if (cfg.mode === 'weekdays' && !isWeekday) return;
        var targetMin = D.hhmmToMin(cfg.targetTime);
        if (targetMin >= 0) {
          slotHhmm = cfg.targetTime;
          if (nowMin === targetMin) hit = true;
          else if (allowCatchup && nowMin > targetMin && (nowMin - targetMin) <= 10) hit = true;
        }
      }

      if (hit && slotHhmm) {
        var dedupId = String(r.id || cfg.reminder_key || cfg.title) + '@' + slotHhmm;
        if (!firedMap[dedupId]) {
          firedMap[dedupId] = true;
          dueList.push({ cfg: cfg, slotHhmm: slotHhmm });
        }
      }
    });

    if (dueList.length > 0) {
      try { localStorage.setItem(firedKey, JSON.stringify(firedMap)); } catch (e) {}
      dueList.forEach(function (item, idx) {
        deliverReminder(item.cfg, item.slotHhmm, idx === dueList.length - 1);
      });
    }
  }

  function startReminderLoop() {
    if (reminderTimer) clearInterval(reminderTimer);
    checkDueReminders(true);
    reminderTimer = setInterval(function () {
      if (state.user) {
        var lastAct = getLastActivityTs();
        if (lastAct > 0 && (Date.now() - lastAct > SESSION_IDLE_MS)) {
          handleSessionExpired();
          return;
        }
      }
      checkDueReminders(false);
    }, 15000);
  }

  // ── REPORTS EXPORT HELPERS ─────────────────────────────────────────────────
  function buildShareLines() {
    var user = state.user;
    var range = state.reportsRange || 'daily';
    var days = state.reportDays || [];
    var latest = days[days.length - 1];
    if (!latest) return [];
    var f = state.shareFields;
    var lines = [
      'Healthy Life — ' + range.toUpperCase() + ' Wellness Report (' + user.full_name + ')',
      'Period: ' + (range === 'daily' ? state.selectedDate : (days[0].date + ' to ' + latest.date)),
    ];
    var totalWaterL = (days.reduce(function (s, d) { return s + d.waterMl; }, 0) / 1000).toFixed(2);
    var totalExMin = days.reduce(function (s, d) { return s + d.exerciseMin; }, 0);
    var avgCal = Math.round(days.reduce(function (s, d) { return s + d.caloriesIn; }, 0) / Math.max(1, days.length));
    var avgPro = (days.reduce(function (s, d) { return s + d.proteinG; }, 0) / Math.max(1, days.length)).toFixed(1);
    var totFruit = days.reduce(function (s, d) { return s + d.fruitServings; }, 0).toFixed(1);
    var totVeg = days.reduce(function (s, d) { return s + d.vegServings; }, 0).toFixed(1);
    var avgSugar = (days.reduce(function (s, d) { return s + d.addedSugarG; }, 0) / Math.max(1, days.length)).toFixed(1);
    var avgSleep = (days.reduce(function (s, d) { return s + d.sleepMin; }, 0) / Math.max(1, days.length) / 60).toFixed(1);
    var avgScore = Math.round(days.reduce(function (s, d) { return s + d.completionPct; }, 0) / Math.max(1, days.length));
    var meals = [];
    if (latest.mealsStatus && latest.mealsStatus.breakfast) meals.push('Breakfast');
    if (latest.mealsStatus && latest.mealsStatus.lunch) meals.push('Lunch');
    if (latest.mealsStatus && latest.mealsStatus.dinner) meals.push('Dinner');

    if (f.completion !== false) lines.push('Overall Completion Score: ' + avgScore + '%');
    if (f.water) lines.push('Water Intake Total: ' + totalWaterL + ' L');
    if (f.exercise) lines.push('Exercise Total: ' + totalExMin + ' minutes');
    if (f.meals) lines.push('Meals Logged Today: ' + (meals.length ? meals.join(', ') : 'None') + ' (Est. ' + avgCal + ' kcal/day)');
    if (f.protein) lines.push('Avg Protein Intake: ' + avgPro + ' g/day');
    if (f.produce) lines.push('Fruits & Veg Servings: ' + totFruit + ' fruit, ' + totVeg + ' veg');
    if (f.sugar) lines.push('Avg Added Sugar: ' + avgSugar + ' g/day');
    if (f.sleep) lines.push('Avg Sleep Duration: ' + avgSleep + ' hrs/night');
    if (f.habits) lines.push('Habits Completed Today: ' + latest.habitsDone + ' / ' + latest.habitsTotal);
    if (f.weight && latest.latestWeightKg != null && (!user.privacy || user.privacy.shareWeightInReports !== false)) {
      lines.push('Latest Weight: ' + latest.latestWeightKg + ' kg');
    }
    return lines;
  }

  function exportReportPdf() {
    if (!global.jspdf || !global.jspdf.jsPDF) {
      notify('PDF library still loading. Please try again in a moment.', 'info');
      return;
    }
    var lines = buildShareLines();
    if (!lines.length) {
      notify('No report data loaded yet.', 'info');
      return;
    }
    var doc = new global.jspdf.jsPDF({ unit: 'pt', format: 'a4' });
    var hdrRgb = state.user && state.user.theme_preset === 'theme_a' ? [15, 41, 66] : [190, 24, 93];
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(hdrRgb[0], hdrRgb[1], hdrRgb[2]);
    doc.text('Healthy Life — Wellness Report', 48, 56);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(71, 85, 105);
    doc.text('Your Health. Your Habits. Your Better Tomorrow.', 48, 76);

    doc.setDrawColor(203, 213, 225);
    doc.line(48, 92, 548, 92);

    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    var y = 122;
    lines.slice(1).forEach(function (line) {
      doc.text('•  ' + line, 52, y);
      y += 24;
    });

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('Nutritional and calorie burn figures are personal dietary/activity estimates.', 48, 780);
    doc.save('healthy-life-' + state.reportsRange + '-' + state.selectedDate + '.pdf');
    notify('PDF report downloaded!', 'success');
  }

  function exportReportTxt() {
    var lines = buildShareLines();
    if (!lines.length) {
      notify('No report data available.', 'info');
      return;
    }
    var blob = new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'healthy-life-' + state.reportsRange + '-' + state.selectedDate + '.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    notify('Text report downloaded!', 'success');
  }

  function shareReportWhatsapp() {
    var lines = buildShareLines();
    if (!lines.length) {
      notify('No report data available.', 'info');
      return;
    }
    var a = document.createElement('a');
    a.href = 'https://wa.me/?text=' + encodeURIComponent(lines.join('\n'));
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // ── DOCUMENT-LEVEL DELEGATED JQUERY EVENT HANDLERS ──────────────────────────
  $(function () {
    // 30-min active session sliding renewal & idle timeout checks
    $(document).on('pointerdown keydown touchstart', function () {
      if (state.user && !state.appLocked) {
        recordUserActivity(false);
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && state.user) {
        var lastAct = getLastActivityTs();
        if (lastAct > 0 && (Date.now() - lastAct > SESSION_IDLE_MS)) {
          handleSessionExpired();
        } else if (!state.appLocked) {
          recordUserActivity(true);
        }
      }
    });

    // PWA installation hooks & background push message bridge
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
        if (reg && reg.update) reg.update().catch(function () {});
      }).catch(function () {});
      navigator.serviceWorker.addEventListener('message', function (event) {
        var msg = event && event.data;
        if (!msg || msg.type !== 'HL_NOTIFICATION_ACTION' || !state.user) return;
        if (msg.action === 'log_water') {
          S.createRecord('Water_Tracking', {
            date: state.selectedDate,
            time: D.getCurrentHhmm(state.user.timezone || 'Asia/Kolkata'),
            amount_ml: 200,
            notes: 'Logged from background push (+200 ml)',
          }).then(function () {
            state.activePage = 'water';
            notify('Logged +200 ml water from notification!', 'success');
            return refreshAllData();
          }).then(renderApp).catch(function () {});
        } else if (msg.action === 'open_nutrition') {
          state.activePage = 'nutrition';
          if (msg.mealType) state.activeMeal = msg.mealType;
          renderApp();
        } else if (msg.action === 'open_sleep') {
          state.activePage = 'sleep';
          renderApp();
        }
      });
    }
    global.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      state.deferredPrompt = e;
      state.pwa.isInstallable = true;
      if (!state.loading) renderApp();
    });
    global.addEventListener('appinstalled', function () {
      state.deferredPrompt = null;
      state.pwa.isInstallable = false;
      state.pwa.isInstalled = true;
      notify('Healthy Life installed as an app!', 'success');
      if (!state.loading) renderApp();
    });

    // ── AUTH LIVE DRAFTS ─────────────────────────────────────────────────────
    $(document).on('input change', '#login-email', function () { state.loginDraft.email = $(this).val(); });
    $(document).on('input change', '#login-password', function () { state.loginDraft.password = $(this).val(); });
    $(document).on('change', '#login-remember', function () { state.loginDraft.remember = $(this).is(':checked'); });

    $(document).on('input change', '#reg-name', function () { state.regDraft.full_name = $(this).val(); });
    $(document).on('input change', '#reg-dob', function () {
      state.regDraft.dob = $(this).val();
      var age = D.calculateAgeFromDob(state.regDraft.dob);
      $('#reg-age-badge').text(state.regDraft.dob ? '(' + age + ' yrs)' : '');
    });
    $(document).on('input change', '#reg-mobile', function () { state.regDraft.mobile = $(this).val(); });
    $(document).on('input change', '#reg-email', function () { state.regDraft.email = $(this).val(); });
    $(document).on('input change', '#reg-password', function () {
      state.regDraft.password = $(this).val();
      $('#reg-pw-meter').html(P.renderPasswordStrengthBox(state.regDraft.password, state.regDraft.confirm_password, true));
    });
    $(document).on('input change', '#reg-confirm', function () {
      state.regDraft.confirm_password = $(this).val();
      $('#reg-pw-meter').html(P.renderPasswordStrengthBox(state.regDraft.password, state.regDraft.confirm_password, true));
    });

    $(document).on('input change', '#forgot-email', function () { state.forgotDraft.email = $(this).val(); });
    $(document).on('input change', '#reset-code', function () { state.forgotDraft.code = $(this).val(); });
    $(document).on('input change', '#reset-new-pass', function () {
      state.forgotDraft.newPassword = $(this).val();
      $('#reset-pw-meter').html(P.renderPasswordStrengthBox(state.forgotDraft.newPassword, '', false));
    });

    $(document).on('input change', '#cp-current', function () { state.changePassDraft.current = $(this).val(); });
    $(document).on('input change', '#cp-new', function () {
      state.changePassDraft.next = $(this).val();
      $('#change-pw-meter').html(P.renderPasswordStrengthBox(state.changePassDraft.next, state.changePassDraft.confirm, true));
    });
    $(document).on('input change', '#cp-confirm', function () {
      state.changePassDraft.confirm = $(this).val();
      $('#change-pw-meter').html(P.renderPasswordStrengthBox(state.changePassDraft.next, state.changePassDraft.confirm, true));
    });

    $(document).on('change', '#reg-photo-input', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      resizeImageToDataUrl(file).then(function (dataUrl) {
        state.regDraft.profile_picture = dataUrl;
        renderApp();
      }).catch(function (err) {
        notify(err.message || 'Image upload failed.', 'error');
      });
    });

    // ── AUTH SUBMITS ─────────────────────────────────────────────────────────
    $(document).on('submit', '#hl-login-form', function (e) {
      e.preventDefault();
      state.busy = true;
      renderApp();
      S.login(state.loginDraft.email, state.loginDraft.password, state.loginDraft.remember)
        .then(function (res) {
          state.user = res.user;
          state.passkeys = res.passkeys || [];
          state.appLocked = false;
          state.appLockPasswordMode = false;
          state.selectedDate = D.formatDateInTz(new Date(), state.user.timezone || 'Asia/Kolkata');
          state.waterDraft.time = D.getCurrentHhmm(state.user.timezone || 'Asia/Kolkata');
          syncProfileDraftFromUser();
          markWelcomePendingOnLogin(state.user);
          recordUserActivity(true);
          notify('Welcome back, ' + state.user.full_name.split(' ')[0] + '!', 'success');
          return refreshAllData().then(function () { return refreshPushStatus(); }).then(function () { checkDueReminders(true); });
        })
        .catch(function (err) {
          notify(err.message || 'Sign in failed.', 'error');
        })
        .finally(function () {
          state.busy = false;
          renderApp();
        });
    });

    $(document).on('submit', '#hl-register-form', function (e) {
      e.preventDefault();
      var dobDate = new Date(state.regDraft.dob);
      if (!state.regDraft.dob || isNaN(dobDate.getTime()) || dobDate.getTime() > Date.now()) {
        notify('Please enter a valid date of birth in the past.', 'error');
        return;
      }
      if (String(state.regDraft.mobile || '').replace(/\D/g, '').length < 10) {
        notify('Please enter a valid mobile number (at least 10 digits).', 'error');
        return;
      }
      var pwCheck = D.validatePassword(state.regDraft.password);
      if (!pwCheck.valid) {
        notify(pwCheck.error, 'error');
        return;
      }
      if (state.regDraft.password !== state.regDraft.confirm_password) {
        notify('Password and Confirm Password do not match.', 'error');
        return;
      }
      state.busy = true;
      renderApp();
      var tz = 'Asia/Kolkata';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata'; } catch (e2) {}
      S.register(Object.assign({}, state.regDraft, { timezone: tz }))
        .then(function (res) {
          state.user = res.user;
          state.passkeys = res.passkeys || [];
          state.appLocked = false;
          state.appLockPasswordMode = false;
          state.selectedDate = D.formatDateInTz(new Date(), state.user.timezone || 'Asia/Kolkata');
          state.waterDraft.time = D.getCurrentHhmm(state.user.timezone || 'Asia/Kolkata');
          syncProfileDraftFromUser();
          markWelcomePendingOnLogin(state.user);
          recordUserActivity(true);
          notify('Account created! Welcome to Healthy Life.', 'success');
          return refreshAllData().then(function () { return refreshPushStatus(); }).then(function () { checkDueReminders(true); });
        })
        .catch(function (err) {
          notify(err.message || 'Could not create account.', 'error');
        })
        .finally(function () {
          state.busy = false;
          renderApp();
        });
    });

    $(document).on('submit', '#hl-forgot-request-form', function (e) {
      e.preventDefault();
      state.busy = true;
      renderApp();
      S.forgotPassword(state.forgotDraft.email)
        .then(function (res) {
          state.forgotCodeIssued = res.verificationCode || 'sent';
          notify(res.message || 'Verification code generated.', 'info');
        })
        .catch(function (err) {
          notify(err.message || 'Could not send reset code.', 'error');
        })
        .finally(function () {
          state.busy = false;
          renderApp();
        });
    });

    $(document).on('submit', '#hl-forgot-reset-form', function (e) {
      e.preventDefault();
      var pwCheck = D.validatePassword(state.forgotDraft.newPassword);
      if (!pwCheck.valid) {
        notify(pwCheck.error, 'error');
        return;
      }
      state.busy = true;
      renderApp();
      S.resetPassword(state.forgotDraft.email, state.forgotDraft.code, state.forgotDraft.newPassword)
        .then(function () {
          state.forgotCodeIssued = '';
          state.forgotDraft = { email: '', code: '', newPassword: '' };
          state.authScreen = 'login';
          notify('Password updated! Please sign in.', 'success');
        })
        .catch(function (err) {
          notify(err.message || 'Password reset failed.', 'error');
        })
        .finally(function () {
          state.busy = false;
          renderApp();
        });
    });

    $(document).on('submit', '#hl-biometric-pin-form', function (e) {
      e.preventDefault();
      var mode = $(this).attr('data-mode');
      var pin = String($('#bio-pin-code').val() || '').trim();
      if (!/^\d{4,6}$/.test(pin)) {
        notify('Please enter a valid 4 to 6 digit numeric PIN.', 'error');
        return;
      }
      if (mode === 'setup') {
        var label = String($('#bio-pin-label').val() || '').trim() || 'Device Quick-Unlock PIN';
        S.registerBiometricPin(state.user, pin, label)
          .then(function (res) {
            state.passkeys = res.passkeys || [];
            state.biometricModal = null;
            if (state.appLocked) {
              state.appLocked = false;
              state.appLockPasswordMode = false;
              recordUserActivity(true);
            }
            notify('Device Biometric PIN Passkey saved!', 'success');
            renderApp();
          })
          .catch(function (err) {
            notify(err.message || 'Could not save Biometric PIN.', 'error');
          });
      } else {
        var bioEmail = String($('#bio-pin-email').val() || '').trim();
        S.loginWithBiometricPin(bioEmail, pin)
          .then(function (res) {
            state.user = res.user;
            state.passkeys = res.passkeys || [];
            state.appLocked = false;
            state.appLockPasswordMode = false;
            state.biometricModal = null;
            state.selectedDate = D.formatDateInTz(new Date(), state.user.timezone || 'Asia/Kolkata');
            state.waterDraft.time = D.getCurrentHhmm(state.user.timezone || 'Asia/Kolkata');
            syncProfileDraftFromUser();
            markWelcomePendingOnLogin(state.user);
            recordUserActivity(true);
            notify('Signed in with Biometric PIN Passkey!', 'success');
            return refreshAllData().then(function () { return refreshPushStatus(); }).then(function () { checkDueReminders(true); });
          })
          .then(renderApp)
          .catch(function (err) {
            notify(err.message || 'Biometric PIN unlock failed.', 'error');
          });
      }
    });

    $(document).on('submit', '#app-unlock-pin-form', function (e) {
      e.preventDefault();
      if (!state.user) return;
      var pin = String($('#app-unlock-pin-input').val() || '').trim();
      if (!/^\d{4,6}$/.test(pin)) {
        notify('Enter your 4 to 6 digit Biometric PIN.', 'error');
        return;
      }
      state.busy = true;
      renderApp();
      S.loginWithBiometricPin(state.user.email, pin)
        .then(function (res) {
          state.user = res.user;
          state.passkeys = res.passkeys || [];
          state.appLocked = false;
          state.appLockPasswordMode = false;
          recordUserActivity(true);
          notify('Biometric unlock verified!', 'success');
          checkDueReminders(true);
        })
        .catch(function (err) {
          notify((err && err.message) || 'Incorrect Biometric PIN.', 'error');
        })
        .finally(function () {
          state.busy = false;
          renderApp();
        });
    });

    $(document).on('submit', '#app-unlock-password-form', function (e) {
      e.preventDefault();
      if (!state.user) return;
      var pw = String($('#app-unlock-pw-input').val() || '');
      if (!pw) {
        notify('Please enter your account password.', 'error');
        return;
      }
      state.busy = true;
      renderApp();
      S.verifyCurrentPassword(pw)
        .then(function () {
          state.appLocked = false;
          state.appLockPasswordMode = false;
          recordUserActivity(true);
          notify('Unlocked Healthy Life!', 'success');
          checkDueReminders(true);
        })
        .catch(function (err) {
          notify((err && err.message) || 'Incorrect password.', 'error');
        })
        .finally(function () {
          state.busy = false;
          renderApp();
        });
    });

    $(document).on('submit', '#change-password-form', function (e) {
      e.preventDefault();
      var cp = state.changePassDraft;
      if (!cp.current) {
        notify('Please enter your current password.', 'error');
        return;
      }
      var pwCheck = D.validatePassword(cp.next);
      if (!pwCheck.valid) {
        notify(pwCheck.error, 'error');
        return;
      }
      if (cp.next !== cp.confirm) {
        notify('New password and confirmation do not match.', 'error');
        return;
      }
      if (cp.next === cp.current) {
        notify('New password must be different from your current password.', 'error');
        return;
      }
      state.busy = true;
      renderPageOnly();
      S.changePassword(cp.current, cp.next, cp.confirm)
        .then(function () {
          state.changePassDraft = { current: '', next: '', confirm: '' };
          state.showChangePass = false;
          notify('Password changed securely!', 'success');
        })
        .catch(function (err) {
          notify(err.message || 'Password change failed.', 'error');
        })
        .finally(function () {
          state.busy = false;
          renderPageOnly();
        });
    });

    // ── GLOBAL DATE & SEARCH / FORM LIVE HANDLERS ────────────────────────────
    $(document).on('change', '#topbar-date-input, #mobile-date-input', function () {
      var val = $(this).val();
      if (!val || val === state.selectedDate) return;
      state.selectedDate = val;
      refreshAllData().then(renderApp);
    });

    $(document).on('input', '#android-target-url', function () {
      var val = String($(this).val() || '').trim();
      state.androidTargetUrl = val;
      var effective = val || D.SHARED_PUBLIC_URL;
      $('#android-pwabuilder-link').attr('href', 'https://www.pwabuilder.com/reportcard?site=' + encodeURIComponent(effective));
      $('#android-bubblewrap-cmd').text(
        'npx @bubblewrap/cli init --manifest=' + effective.replace(/\/$/, '') + '/manifest.webmanifest && npx @bubblewrap/cli build'
      );
    });

    $(document).on('click', '#hl-drawer-backdrop', function (e) {
      if (e.target === this) {
        state.drawerOpen = false;
        renderApp();
      }
    });
    $(document).on('click', '#hl-android-backdrop', function (e) {
      if (e.target === this) {
        state.showAndroidModal = false;
        renderModals();
      }
    });
    $(document).on('click', '#hl-biometric-backdrop', function (e) {
      if (e.target === this) {
        state.biometricModal = null;
        renderModals();
      }
    });
    $(document).on('click', '#hl-welcome-backdrop', function (e) {
      if (e.target === this) {
        acknowledgeWelcomeModal();
      }
    });
    $(document).on('keydown', function (e) {
      if (e.key === 'Escape') {
        if (state.biometricModal) {
          state.biometricModal = null;
          renderModals();
        } else if (state.showAndroidModal) {
          state.showAndroidModal = false;
          renderModals();
        } else if (state.showWelcomeModal) {
          acknowledgeWelcomeModal();
        }
      }
    });

    // Activities live search without replacing focused input
    $(document).on('input', '#activities-search', function () {
      state.activitiesQuery = $(this).val();
      $('#activities-list-container').html(P.renderActivitiesListHtml(state));
    });

    // Water custom live fields
    $(document).on('input change', '#water-custom-ml', function () {
      state.waterDraft.ml = Number($(this).val()) || 0;
      $('#water-custom-submit').text('Log Custom Water (' + state.waterDraft.ml + ' ml)');
    });
    $(document).on('input change', '#water-custom-time', function () { state.waterDraft.time = $(this).val(); });
    $(document).on('input change', '#water-custom-notes', function () { state.waterDraft.notes = $(this).val(); });

    $(document).on('submit', '#water-goal-form', function (e) {
      e.preventDefault();
      var goal = Number($('#water-goal-input').val());
      if (!goal || goal < 0.5) return;
      var goals = Object.assign({}, state.user.goals, { waterLitres: goal });
      S.updateProfile({ goals: goals }).then(function (res) {
        state.user = res.user;
        syncProfileDraftFromUser();
        notify('Daily water goal updated to ' + goal + ' L!', 'success');
        return refreshAllData();
      }).then(renderApp).catch(function (err) {
        notify(err.message || 'Could not update goal.', 'error');
      });
    });

    $(document).on('submit', '#water-custom-form', function (e) {
      e.preventDefault();
      var ml = Number($('#water-custom-ml').val()) || 250;
      var time = $('#water-custom-time').val() || D.getCurrentHhmm(state.user.timezone);
      var notes = String($('#water-custom-notes').val() || '').trim();
      S.createRecord('Water_Tracking', {
        date: state.selectedDate,
        time: time,
        amount_ml: ml,
        notes: notes || 'Custom hydration',
      }).then(function () {
        state.waterDraft.notes = '';
        notify('Logged ' + ml + ' ml water!', 'success');
        return refreshAllData();
      }).then(renderApp).catch(function (err) {
        notify(err.message || 'Could not log water.', 'error');
      });
    });

    // Exercise live calculation without losing focus
    function updateExerciseSubmitPreview() {
      var d = state.exerciseDraft;
      var autoDur = D.computeDurationMinutes(d.startTime, d.endTime);
      var dur = d.durationOverride ? Number(d.durationOverride) : autoDur;
      var cal = d.caloriesInput ? Number(d.caloriesInput) : D.estimateCalories(d.category, dur, d.intensity);
      $('#exercise-duration').attr('placeholder', autoDur);
      $('#exercise-calories').attr('placeholder', cal);
      $('#exercise-submit-label').text('Save Exercise (' + dur + ' min · ~' + cal + ' kcal)');
    }
    $(document).on('input change', '#exercise-custom-name', function () { state.exerciseDraft.customName = $(this).val(); });
    $(document).on('input change', '#exercise-start', function () { state.exerciseDraft.startTime = $(this).val(); updateExerciseSubmitPreview(); });
    $(document).on('input change', '#exercise-end', function () { state.exerciseDraft.endTime = $(this).val(); updateExerciseSubmitPreview(); });
    $(document).on('input change', '#exercise-duration', function () { state.exerciseDraft.durationOverride = $(this).val(); updateExerciseSubmitPreview(); });
    $(document).on('input change', '#exercise-calories', function () { state.exerciseDraft.caloriesInput = $(this).val(); updateExerciseSubmitPreview(); });
    $(document).on('input change', '#exercise-notes', function () { state.exerciseDraft.notes = $(this).val(); });

    $(document).on('submit', '#exercise-log-form', function (e) {
      e.preventDefault();
      var d = state.exerciseDraft;
      var activityName = d.category === 'Custom exercise' ? (d.customName || 'Custom workout').trim() : d.category;
      var autoDur = D.computeDurationMinutes(d.startTime, d.endTime);
      var dur = d.durationOverride ? Number(d.durationOverride) : autoDur;
      var cal = d.caloriesInput ? Number(d.caloriesInput) : D.estimateCalories(d.category, dur, d.intensity);
      S.createRecord('Exercise_Tracking', {
        date: state.selectedDate,
        category: d.category,
        activity_name: activityName,
        start_time: d.startTime,
        end_time: d.endTime,
        duration_min: dur,
        intensity: d.intensity,
        calories_est: cal,
        notes: d.notes || '',
      }).then(function () {
        state.exerciseDraft.durationOverride = '';
        state.exerciseDraft.caloriesInput = '';
        state.exerciseDraft.notes = '';
        notify('Saved ' + activityName + ' (' + dur + ' min)!', 'success');
        return refreshAllData();
      }).then(renderApp).catch(function (err) {
        notify(err.message || 'Could not save exercise.', 'error');
      });
    });

    // Nutrition live search & custom form
    $(document).on('input', '#nutrition-search', function () {
      state.nutritionSearch = $(this).val();
      $('#nutrition-catalog-list').html(P.renderNutritionCatalogListHtml(state));
    });
    $(document).on('change', '#nutrition-cat-select', function () {
      state.nutritionCategory = $(this).val();
      $('#nutrition-catalog-list').html(P.renderNutritionCatalogListHtml(state));
    });

    $(document).on('input change', '#custom-food-form input, #custom-food-form select', function () {
      var idMap = {
        'cf-name': 'foodName',
        'cf-category': 'category',
        'cf-diet': 'dietType',
        'cf-qty': 'quantity',
        'cf-unit': 'unit',
        'cf-time': 'mealTime',
        'cf-cal': 'calories',
        'cf-pro': 'protein',
        'cf-carbs': 'carbs',
        'cf-fat': 'fat',
        'cf-fibre': 'fibre',
        'cf-fruit': 'fruitServings',
        'cf-veg': 'vegServings',
        'cf-added-sugar': 'addedSugar',
        'cf-nat-sugar': 'naturalSugar',
        'cf-sugar-src': 'sugarSource',
      };
      var k = idMap[this.id];
      if (k) state.customFoodDraft[k] = $(this).val();
    });

    $(document).on('submit', '#custom-food-form', function (e) {
      e.preventDefault();
      var cd = state.customFoodDraft;
      if (!String(cd.foodName).trim()) return;
      S.createRecord('Food_Tracking', {
        date: state.selectedDate,
        meal_type: state.activeMeal,
        food_name: String(cd.foodName).trim(),
        category: cd.category,
        diet_type: cd.dietType,
        quantity: Number(cd.quantity) || 1,
        unit: cd.unit || 'serving',
        meal_time: cd.mealTime || '09:00',
        calories: Number(cd.calories) || 0,
        protein_g: Number(cd.protein) || 0,
        carbs_g: Number(cd.carbs) || 0,
        fat_g: Number(cd.fat) || 0,
        fibre_g: Number(cd.fibre) || 0,
        fruit_servings: Number(cd.fruitServings) || 0,
        veg_servings: Number(cd.vegServings) || 0,
        added_sugar_g: Number(cd.addedSugar) || 0,
        natural_sugar_g: Number(cd.naturalSugar) || 0,
        sugar_source: cd.sugarSource || 'none',
      }).then(function () {
        state.customFoodDraft.foodName = '';
        state.showCustomFoodForm = false;
        notify('Added custom food to ' + state.activeMeal + '!', 'success');
        return refreshAllData();
      }).then(renderApp).catch(function (err) {
        notify(err.message || 'Could not log food.', 'error');
      });
    });

    // Sugar limit & form
    $(document).on('submit', '#sugar-limit-form', function (e) {
      e.preventDefault();
      var limit = Number($('#sugar-limit-input').val());
      if (isNaN(limit) || limit < 0) return;
      var goals = Object.assign({}, state.user.goals, { addedSugarLimitGrams: limit });
      S.updateProfile({ goals: goals }).then(function (res) {
        state.user = res.user;
        syncProfileDraftFromUser();
        notify('Added sugar limit saved (' + limit + ' g/day)!', 'success');
        return refreshAllData();
      }).then(renderApp).catch(function (err) {
        notify(err.message || 'Update failed.', 'error');
      });
    });

    $(document).on('submit', '#sugar-log-form', function (e) {
      e.preventDefault();
      var src = $('#sugar-source').val();
      var itemName = String($('#sugar-item-name').val() || '').trim();
      var grams = Number($('#sugar-grams').val()) || 0;
      if (!itemName) return;
      var isWholeFruit = src === 'whole_fruit';
      S.createRecord('Food_Tracking', {
        date: state.selectedDate,
        meal_type: 'Snacks',
        food_name: itemName,
        category: isWholeFruit ? 'Fruits' : 'Sweets / Soft Drinks',
        diet_type: 'Vegetarian',
        quantity: 1,
        unit: 'serving',
        meal_time: D.getCurrentHhmm(state.user.timezone),
        calories: Math.round(grams * 4),
        protein_g: 0,
        carbs_g: grams,
        fat_g: 0,
        fibre_g: isWholeFruit ? 2 : 0,
        fruit_servings: isWholeFruit ? 1 : 0,
        veg_servings: 0,
        added_sugar_g: isWholeFruit ? 0 : grams,
        natural_sugar_g: isWholeFruit ? grams : 0,
        sugar_source: src,
      }).then(function () {
        notify('Logged ' + itemName + ' (' + grams + 'g)!', 'success');
        return refreshAllData();
      }).then(renderApp).catch(function (err) {
        notify(err.message || 'Could not log sugar item.', 'error');
      });
    });

    // Sleep live horizon preview
    $(document).on('input change', '#sleep-bedtime, #sleep-wakeup', function () {
      state.sleepDraft.bedtime = $('#sleep-bedtime').val();
      state.sleepDraft.wakeup = $('#sleep-wakeup').val();
      var mins = D.calculateSleepMinutes(state.sleepDraft.bedtime, state.sleepDraft.wakeup);
      $('#sleep-horizon-preview').html(C.sleepHorizonArc({
        bedtime: state.sleepDraft.bedtime,
        wakeup: state.sleepDraft.wakeup,
        durationMin: mins,
        goalHours: state.user.goals.sleepHours,
      }));
    });
    $(document).on('change', '#sleep-quality', function () { state.sleepDraft.quality = $(this).val(); });
    $(document).on('input change', '#sleep-interruptions', function () { state.sleepDraft.interruptions = $(this).val(); });
    $(document).on('input change', '#sleep-notes', function () { state.sleepDraft.notes = $(this).val(); });

    $(document).on('submit', '#sleep-log-form', function (e) {
      e.preventDefault();
      var d = state.sleepDraft;
      var dur = D.calculateSleepMinutes(d.bedtime, d.wakeup);
      S.createRecord('Sleep_Tracking', {
        date: state.selectedDate,
        bedtime: d.bedtime,
        wakeup_time: d.wakeup,
        duration_min: dur,
        quality: d.quality,
        interruptions: Number(d.interruptions) || 0,
        notes: d.notes || '',
      }).then(function () {
        state.sleepDraft.notes = '';
        notify('Saved sleep log (' + (dur / 60).toFixed(1) + ' hrs)!', 'success');
        return refreshAllData();
      }).then(renderApp).catch(function (err) {
        notify(err.message || 'Could not save sleep.', 'error');
      });
    });

    // Habits
    $(document).on('input', '[data-habit-note]', function () {
      var id = $(this).data('habit-note');
      state.habitNoteDrafts[id] = $(this).val();
    });
    $(document).on('change', '[data-habit-note]', function () {
      var id = String($(this).data('habit-note'));
      var val = $(this).val();
      var existing = (state.dailyActivitiesRaw || []).find(function (a) {
        return a.type === 'habit' && String(a.ref_id) === id;
      });
      if (existing) {
        S.updateRecord('Daily_Activities', existing.id, { notes: val }).then(function () {
          return refreshAllData();
        });
      }
    });
    $(document).on('input', '#habit-edit-title-input', function () { state.editHabitTitle = $(this).val(); });

    $(document).on('submit', '#create-habit-form', function (e) {
      e.preventDefault();
      var title = String($('#habit-new-title').val() || '').trim();
      var category = String($('#habit-new-cat').val() || 'Wellness').trim();
      var time = $('#habit-new-time').val() || '08:00';
      if (!title) return;
      S.createRecord('Custom_Habits', {
        date: state.selectedDate,
        title: title,
        category: category,
        target_time: time,
      }).then(function () {
        notify('Habit created!', 'success');
        return refreshAllData();
      }).then(renderApp).catch(function (err) {
        notify(err.message || 'Could not create habit.', 'error');
      });
    });

    // Body measurements live BMI preview
    $(document).on('input', '#body-height, #body-weight', function () {
      state.bodyDraft.heightCm = $('#body-height').val();
      state.bodyDraft.weightKg = $('#body-weight').val();
      var h = Number(state.bodyDraft.heightCm) || 170;
      var w = Number(state.bodyDraft.weightKg) || 68;
      var bmi = Math.round((w / ((h / 100) * (h / 100))) * 10) / 10;
      var cat = D.evaluateBmiCategory(bmi);
      $('#body-live-bmi').text(bmi);
      $('#body-bmi-cat').text(cat.label).css('color', cat.tone);
    });
    $(document).on('input', '#body-waist', function () { state.bodyDraft.waistCm = $(this).val(); });
    $(document).on('input', '#body-chest', function () { state.bodyDraft.chestCm = $(this).val(); });
    $(document).on('input', '#body-hip', function () { state.bodyDraft.hipCm = $(this).val(); });
    $(document).on('input', '#body-arm', function () { state.bodyDraft.armCm = $(this).val(); });
    $(document).on('input', '#body-notes', function () { state.bodyDraft.notes = $(this).val(); });

    $(document).on('submit', '#body-log-form', function (e) {
      e.preventDefault();
      var bd = state.bodyDraft;
      S.createRecord('Body_Tracking', {
        date: state.selectedDate,
        height_cm: Number(bd.heightCm) || 170,
        weight_kg: Number(bd.weightKg) || 68,
        waist_cm: bd.waistCm ? Number(bd.waistCm) : '',
        chest_cm: bd.chestCm ? Number(bd.chestCm) : '',
        hip_cm: bd.hipCm ? Number(bd.hipCm) : '',
        arm_cm: bd.armCm ? Number(bd.armCm) : '',
        notes: bd.notes || '',
      }).then(function () {
        state.bodyDraft.notes = '';
        notify('Body measurement saved!', 'success');
        return refreshAllData();
      }).then(renderApp).catch(function (err) {
        notify(err.message || 'Could not save body measurement.', 'error');
      });
    });

    // Reports share checkboxes
    $(document).on('change', '[data-share-field]', function () {
      var k = $(this).data('share-field');
      state.shareFields[k] = $(this).is(':checked');
    });

    // Notifications create & time update
    $(document).on('submit', '#create-reminder-form', function (e) {
      e.preventDefault();
      var title = String($('#notif-new-title').val() || '').trim();
      var freq = $('#notif-new-freq').val() || 'daily';
      var time = $('#notif-new-time').val() || '15:00';
      if (!title) return;
      S.createRecord('Notifications', {
        date: state.selectedDate,
        title: title,
        frequency: freq,
        time: time,
        enabled: true,
      }).then(function () {
        notify('Custom reminder added!', 'success');
        return refreshAllData();
      }).then(renderApp).catch(function (err) {
        notify(err.message || 'Could not create reminder.', 'error');
      });
    });

    $(document).on('change', '[data-action="update-reminder-time"]', function () {
      var id = $(this).data('id');
      var time = $(this).val();
      S.updateRecord('Notifications', id, { time: time }).then(function () {
        notify('Reminder time updated to ' + time, 'success');
        return refreshAllData();
      }).then(renderPageOnly);
    });

    // Profile fields & photo upload
    $(document).on('input change', '#prof-name', function () { state.profileDraft.full_name = $(this).val(); });
    $(document).on('input change', '#prof-dob', function () {
      state.profileDraft.dob = $(this).val();
      $('#prof-age-label').text('(' + D.calculateAgeFromDob(state.profileDraft.dob) + ' yrs)');
    });
    $(document).on('input change', '#prof-mobile', function () { state.profileDraft.mobile = $(this).val(); });
    $(document).on('input change', '[data-goal-key]', function () {
      var k = $(this).data('goal-key');
      state.profileDraft.goals[k] = Number($(this).val());
    });
    $(document).on('change', '#profile-photo-input', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      resizeImageToDataUrl(file).then(function (dataUrl) {
        state.profileDraft.profile_picture = dataUrl;
        return S.updateProfile({ profile_picture: dataUrl });
      }).then(function (res) {
        state.user = res.user;
        syncProfileDraftFromUser();
        notify('Profile photo updated!', 'success');
        renderApp();
      }).catch(function (err) {
        notify(err.message || 'Could not upload photo.', 'error');
      });
    });

    $(document).on('submit', '#profile-save-form', function (e) {
      e.preventDefault();
      var dobDate = new Date(state.profileDraft.dob);
      if (!state.profileDraft.dob || isNaN(dobDate.getTime()) || dobDate.getTime() > Date.now()) {
        notify('Please enter a valid date of birth in the past.', 'error');
        return;
      }
      if (String(state.profileDraft.mobile || '').replace(/\D/g, '').length < 10) {
        notify('Please enter a valid mobile number (at least 10 digits).', 'error');
        return;
      }
      state.busy = true;
      renderApp();
      S.updateProfile({
        full_name: state.profileDraft.full_name,
        dob: state.profileDraft.dob,
        mobile: state.profileDraft.mobile,
        gender: state.profileDraft.gender,
        profile_picture: state.profileDraft.profile_picture,
        goals: state.profileDraft.goals,
      }).then(function (res) {
        state.user = res.user;
        syncProfileDraftFromUser();
        notify('Profile & fitness goals saved!', 'success');
        return refreshAllData();
      }).catch(function (err) {
        notify(err.message || 'Save failed.', 'error');
      }).finally(function () {
        state.busy = false;
        renderApp();
      });
    });

    // Settings handlers
    $(document).on('change', '#settings-timezone', function () {
      var tz = $(this).val();
      S.updateProfile({ timezone: tz }).then(function (res) {
        state.user = res.user;
        syncProfileDraftFromUser();
        notify('Timezone updated to ' + tz, 'success');
        return refreshAllData();
      }).then(renderApp);
    });

    $(document).on('change', '[data-privacy-key]', function () {
      var k = $(this).data('privacy-key');
      var privacy = Object.assign({}, state.user.privacy);
      privacy[k] = $(this).is(':checked');
      S.updateProfile({ privacy: privacy }).then(function (res) {
        state.user = res.user;
        notify('Privacy preference updated.', 'success');
      });
    });

    $(document).on('change', '#settings-excel-import', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      S.importExcelFile(file, state.user).then(function () {
        notify('Excel workbook restored & merged!', 'success');
        return refreshAllData();
      }).then(renderApp).catch(function (err) {
        notify(err.message || 'Excel restore failed.', 'error');
      });
      $(this).val('');
    });

    $(document).on('submit', '#sheets-sync-form', function (e) {
      e.preventDefault();
      var url = String($('#sheets-url').val() || '').trim();
      var secret = String($('#sheets-secret').val() || '').trim();
      state.busy = true;
      renderPageOnly();
      S.updateProfile({ apps_script_url: url })
        .then(function (res) { state.user = res.user; return S.syncGoogleSheets(state.user, url, secret); })
        .then(function () {
          notify('Synced all 10 worksheets to Google Sheets!', 'success');
        })
        .catch(function (err) {
          notify(err.message || 'Google Sheets sync failed.', 'error');
        })
        .finally(function () {
          state.busy = false;
          renderPageOnly();
        });
    });

    // ── UNIFIED DATA-ACTION CLICK DISPATCHER ─────────────────────────────────
    $(document).on('click', '[data-action]', function () {
      var $btn = $(this);
      var action = $btn.attr('data-action');
      if ($btn.attr('data-close-drawer')) {
        state.drawerOpen = false;
      }

      switch (action) {
        case 'auth-nav':
          state.authScreen = $btn.attr('data-screen') || 'login';
          state.forgotCodeIssued = '';
          renderApp();
          break;

        case 'toggle-login-pass':
          state.showLoginPass = !state.showLoginPass;
          renderApp();
          break;

        case 'toggle-reg-pass':
          state.showRegPass = !state.showRegPass;
          renderApp();
          break;

        case 'toggle-reset-pass':
          state.showResetPass = !state.showResetPass;
          renderApp();
          break;

        case 'toggle-change-pass':
          state.showChangePass = !state.showChangePass;
          renderPageOnly();
          break;

        case 'reg-gender':
          state.regDraft.gender = $btn.attr('data-gender') || 'male';
          state.previewTheme = D.getSuggestedThemeForGender(state.regDraft.gender);
          renderApp();
          break;

        case 'preview-theme':
          state.previewTheme = $btn.attr('data-theme') || 'theme_a';
          renderApp();
          break;

        case 'preview-dark':
          state.previewDark = !state.previewDark;
          renderApp();
          break;

        case 'biometric-login':
          state.busy = true;
          renderApp();
          S.loginWithPasskey(state.loginDraft.email)
            .then(function (res) {
              state.user = res.user;
              state.passkeys = res.passkeys || [];
              state.appLocked = false;
              state.appLockPasswordMode = false;
              state.selectedDate = D.formatDateInTz(new Date(), state.user.timezone || 'Asia/Kolkata');
              state.waterDraft.time = D.getCurrentHhmm(state.user.timezone || 'Asia/Kolkata');
              syncProfileDraftFromUser();
              markWelcomePendingOnLogin(state.user);
              recordUserActivity(true);
              notify('Signed in with biometric passkey!', 'success');
              return refreshAllData().then(function () { return refreshPushStatus(); }).then(function () { checkDueReminders(true); });
            })
            .catch(function (err) {
              if (err && err.code === 'BIOMETRIC_PIN_FALLBACK') {
                var knownPins = S.getKnownPasskeys().filter(function (k) { return k.kind === 'pin'; });
                state.biometricModal = {
                  mode: 'login',
                  email: state.loginDraft.email || (knownPins[0] ? knownPins[0].email : ''),
                  knownPinUsers: knownPins,
                  note: err.message,
                };
                renderModals();
              } else {
                notify((err && err.message) || 'Passkey sign-in failed.', 'error');
              }
            })
            .finally(function () {
              state.busy = false;
              renderApp();
            });
          break;

        case 'app-unlock-webauthn':
          if (!state.user) break;
          var hasWebAuthnKey = (state.passkeys || []).some(function (p) { return (p.kind || 'webauthn') === 'webauthn'; });
          state.busy = true;
          renderApp();
          (hasWebAuthnKey
            ? S.loginWithPasskey(state.user.email)
            : S.registerPasskey(state.user, navigator.platform || 'This Device'))
            .then(function (res) {
              if (res && res.user) state.user = res.user;
              if (res && res.passkeys) state.passkeys = res.passkeys;
              state.appLocked = false;
              state.appLockPasswordMode = false;
              recordUserActivity(true);
              notify(hasWebAuthnKey ? 'Biometric unlock verified!' : 'Fingerprint / Face ID enabled & unlocked!', 'success');
              checkDueReminders(true);
            })
            .catch(function (err) {
              if (err && err.code === 'BIOMETRIC_PIN_FALLBACK') {
                var hasPinKey = (state.passkeys || []).some(function (p) { return p.kind === 'pin'; });
                if (hasPinKey) {
                  state.appLockPasswordMode = false;
                  notify('Enter your 4–6 digit Biometric PIN below to unlock.', 'info');
                } else {
                  state.biometricModal = {
                    mode: 'setup',
                    deviceName: navigator.platform ? (navigator.platform + ' Quick-Unlock PIN') : 'Device Quick-Unlock PIN',
                    note: err.message,
                  };
                  renderModals();
                }
              } else {
                notify((err && err.message) || 'Biometric verification failed.', 'error');
              }
            })
            .finally(function () {
              state.busy = false;
              renderApp();
            });
          break;

        case 'toggle-applock-pw':
          state.appLockPasswordMode = !state.appLockPasswordMode;
          renderApp();
          break;

        case 'pick-bio-email':
          var pickedEmail = $btn.attr('data-email') || '';
          $('#bio-pin-email').val(pickedEmail);
          $('#bio-pin-code').focus();
          break;

        case 'close-biometric-modal':
          state.biometricModal = null;
          renderModals();
          break;

        case 'nav-page':
          state.activePage = $btn.attr('data-page') || 'dashboard';
          state.drawerOpen = false;
          if ($btn.attr('data-dismiss-alert') === '1') {
            state.activeReminderAlert = null;
          }
          renderApp();
          global.scrollTo({ top: 0, behavior: 'smooth' });
          break;

        case 'open-drawer':
          state.drawerOpen = true;
          renderApp();
          break;

        case 'close-drawer':
          state.drawerOpen = false;
          renderApp();
          break;

        case 'toggle-theme':
          if (!state.user) break;
          var nextTheme = state.user.theme_preset === 'theme_a' ? 'theme_b' : 'theme_a';
          S.updateProfile({ theme_preset: nextTheme }).then(function (res) {
            state.user = res.user;
            syncProfileDraftFromUser();
            notify('Switched to ' + D.THEME_META[nextTheme].name, 'success');
            renderApp();
          });
          break;

        case 'toggle-dark':
          if (!state.user) break;
          S.updateProfile({ dark_mode: !state.user.dark_mode }).then(function (res) {
            state.user = res.user;
            renderApp();
          });
          break;

        case 'set-theme':
          S.updateProfile({ theme_preset: $btn.attr('data-theme') }).then(function (res) {
            state.user = res.user;
            syncProfileDraftFromUser();
            notify('Theme updated!', 'success');
            renderApp();
          });
          break;

        case 'set-dark':
          S.updateProfile({ dark_mode: $btn.attr('data-dark') === '1' }).then(function (res) {
            state.user = res.user;
            renderApp();
          });
          break;

        case 'export-excel':
          S.exportExcel(state.user).then(function () {
            notify('Downloading 10-sheet Excel workbook (.xlsx)!', 'success');
          }).catch(function (err) {
            notify(err.message || 'Excel export failed.', 'error');
          });
          break;

        case 'logout':
          var outUid = state.user && state.user.user_id;
          S.logout().then(function () {
            if (outUid) {
              try { sessionStorage.removeItem('hl_welcome_ack_' + outUid); } catch (e) {}
            }
            clearActivityTs();
            state.user = null;
            state.appLocked = false;
            state.appLockPasswordMode = false;
            state.showWelcomeModal = false;
            state.biometricModal = null;
            state.activeReminderAlert = null;
            state.drawerOpen = false;
            state.activePage = 'dashboard';
            notify('Signed out safely.', 'info');
            renderApp();
          });
          break;

        case 'install-pwa':
          if (state.deferredPrompt) {
            state.deferredPrompt.prompt();
            state.deferredPrompt.userChoice.then(function (choice) {
              if (choice && choice.outcome === 'accepted') {
                state.pwa.isInstalled = true;
              }
              state.deferredPrompt = null;
              state.pwa.isInstallable = false;
              renderApp();
            });
          } else {
            state.showAndroidModal = true;
            renderModals();
          }
          break;

        case 'ack-welcome':
          acknowledgeWelcomeModal();
          break;

        case 'open-android-modal':
          state.showAndroidModal = true;
          renderModals();
          break;

        case 'close-android-modal':
          state.showAndroidModal = false;
          renderModals();
          break;

        case 'use-shared-url':
          state.androidTargetUrl = D.SHARED_PUBLIC_URL;
          $('#android-target-url').val(D.SHARED_PUBLIC_URL).trigger('input');
          break;

        case 'download-android-zip':
          S.downloadAndroidProjectZip(state.androidTargetUrl || defaultAppUrl()).then(function () {
            notify('Android Studio Project (.zip) downloaded!', 'success');
          });
          break;

        case 'download-android-zip-default':
          S.downloadAndroidProjectZip(defaultAppUrl()).then(function () {
            notify('Android Studio Project (.zip) downloaded!', 'success');
          });
          break;

        case 'copy-bubblewrap-cli':
          copyToClipboard($('#android-bubblewrap-cmd').text(), 'Bubblewrap CLI command copied!');
          break;

        case 'copy-settings-cli':
          copyToClipboard($('#settings-bubblewrap-cmd').text(), 'Bubblewrap CLI command copied!');
          break;

        case 'select-date':
          var nextDate = $btn.attr('data-date');
          if (nextDate) {
            state.selectedDate = nextDate;
            refreshAllData().then(renderApp);
          }
          break;

        case 'shift-week':
          var delta = Number($btn.attr('data-delta')) || 0;
          var dt = new Date(state.selectedDate + 'T12:00:00Z');
          dt.setUTCDate(dt.getUTCDate() + delta);
          state.selectedDate = dt.toISOString().slice(0, 10);
          refreshAllData().then(renderApp);
          break;

        case 'quick-water':
        case 'add-water-preset':
          var ml = Number($btn.attr('data-ml')) || 250;
          S.createRecord('Water_Tracking', {
            date: state.selectedDate,
            time: D.getCurrentHhmm(state.user.timezone),
            amount_ml: ml,
            notes: 'Quick add (' + ml + ' ml)',
          }).then(function () {
            notify('Logged ' + ml + ' ml water!', 'success');
            return refreshAllData();
          }).then(renderApp);
          break;

        case 'quick-walk':
          var nowHhmm = D.getCurrentHhmm(state.user.timezone);
          S.createRecord('Exercise_Tracking', {
            date: state.selectedDate,
            category: 'Walking',
            activity_name: 'Brisk Walk',
            start_time: nowHhmm,
            end_time: nowHhmm,
            duration_min: 15,
            intensity: 'Moderate',
            calories_est: D.estimateCalories('Walking', 15, 'Moderate'),
            notes: 'Quick dashboard walk',
          }).then(function () {
            notify('Logged 15-min brisk walk!', 'success');
            return refreshAllData();
          }).then(renderApp);
          break;

        case 'next-meal-idea':
          state.mealIdeaIdx = (state.mealIdeaIdx + 1) % D.HEALTHY_INDIAN_MEAL_IDEAS.length;
          renderPageOnly();
          break;

        case 'filter-activities-mod':
          state.activitiesFilter = $btn.attr('data-mod') || 'All';
          renderPageOnly();
          break;

        case 'delete-activity':
          var actSheet = $btn.attr('data-sheet');
          var actId = $btn.attr('data-id');
          var actTitle = $btn.attr('data-title');
          var actDate = $btn.attr('data-date');
          confirmModal({
            title: 'Remove Activity Record?',
            message: 'Delete "' + actTitle + '" logged on ' + actDate + '?',
            confirmLabel: 'Delete',
          }).then(function (ok) {
            if (!ok) return;
            S.deleteRecord(actSheet, actId).then(function () {
              notify('Activity deleted.', 'info');
              return refreshAllData();
            }).then(renderApp);
          });
          break;

        case 'delete-record':
          var sheet = $btn.attr('data-sheet');
          var rid = $btn.attr('data-id');
          var rmsg = $btn.attr('data-msg') || 'Delete this record?';
          confirmModal({
            title: 'Delete Entry?',
            message: rmsg,
            confirmLabel: 'Delete',
          }).then(function (ok) {
            if (!ok) return;
            S.deleteRecord(sheet, rid).then(function () {
              notify('Record removed.', 'info');
              return refreshAllData();
            }).then(renderApp);
          });
          break;

        case 'exercise-preset':
          state.exerciseDraft.category = $btn.attr('data-preset') || 'Walking';
          renderPageOnly();
          break;

        case 'exercise-intensity':
          state.exerciseDraft.intensity = $btn.attr('data-level') || 'Moderate';
          renderPageOnly();
          break;

        case 'exercise-tab':
          state.exerciseSummaryTab = $btn.attr('data-tab') || 'daily';
          renderPageOnly();
          break;

        case 'toggle-custom-food':
          state.showCustomFoodForm = !state.showCustomFoodForm;
          renderPageOnly();
          break;

        case 'select-meal-tab':
          state.activeMeal = $btn.attr('data-meal') || 'Breakfast';
          renderPageOnly();
          break;

        case 'nutrition-diet':
          state.nutritionDiet = $btn.attr('data-diet') || 'All';
          renderPageOnly();
          break;

        case 'add-catalog-food':
          var foodId = $btn.attr('data-food-id');
          var food = D.INDIAN_FOOD_CATALOG.find(function (f) { return f.id === foodId; });
          if (!food) break;
          S.createRecord('Food_Tracking', {
            date: state.selectedDate,
            meal_type: state.activeMeal,
            food_name: food.name,
            category: food.category,
            diet_type: food.dietType,
            quantity: 1,
            unit: food.defaultUnit || food.servingLabel || 'serving',
            meal_time: D.getCurrentHhmm(state.user.timezone),
            calories: food.calories,
            protein_g: food.protein_g,
            carbs_g: food.carbs_g,
            fat_g: food.fat_g,
            fibre_g: food.fibre_g,
            fruit_servings: food.fruit_servings,
            veg_servings: food.veg_servings,
            added_sugar_g: food.added_sugar_g,
            natural_sugar_g: food.natural_sugar_g,
            sugar_source: food.sugar_source,
          }).then(function () {
            notify('Added ' + food.name + ' to ' + state.activeMeal + '!', 'success');
            return refreshAllData();
          }).then(renderApp);
          break;

        case 'toggle-sugar-free':
          var sfRow = (state.dailyActivitiesRaw || []).find(function (r) { return r.type === 'sugar_free'; });
          var sfOn = Boolean(sfRow && (String(sfRow.completed) === 'true' || sfRow.completed === true));
          var sfPromise = sfRow
            ? S.updateRecord('Daily_Activities', sfRow.id, { completed: !sfOn, time: D.getCurrentHhmm(state.user.timezone) })
            : S.createRecord('Daily_Activities', {
                date: state.selectedDate,
                type: 'sugar_free',
                ref_id: 'sugar_free',
                completed: true,
                time: D.getCurrentHhmm(state.user.timezone),
              });
          sfPromise.then(function () {
            notify(!sfOn ? 'Marked today as Sugar-Free!' : 'Sugar-Free mark cleared.', 'info');
            return refreshAllData();
          }).then(renderApp);
          break;

        case 'sleep-chart-tab':
          state.sleepChartTab = $btn.attr('data-tab') || 'weekly';
          renderPageOnly();
          break;

        case 'toggle-habit':
          var hid = String($btn.attr('data-habit-id'));
          var comp = (state.dailyActivitiesRaw || []).find(function (a) {
            return a.type === 'habit' && String(a.ref_id) === hid;
          });
          var wasDone = Boolean(comp && (String(comp.completed) === 'true' || comp.completed === true));
          var noteVal = state.habitNoteDrafts[hid] !== undefined ? state.habitNoteDrafts[hid] : (comp ? comp.notes || '' : '');
          var habPromise = comp
            ? S.updateRecord('Daily_Activities', comp.id, { completed: !wasDone, time: D.getCurrentHhmm(state.user.timezone), notes: noteVal })
            : S.createRecord('Daily_Activities', {
                date: state.selectedDate,
                type: 'habit',
                ref_id: hid,
                completed: true,
                time: D.getCurrentHhmm(state.user.timezone),
                notes: noteVal,
              });
          habPromise.then(function () {
            return refreshAllData();
          }).then(renderApp);
          break;

        case 'edit-habit':
          state.editingHabitId = $btn.attr('data-habit-id');
          state.editHabitTitle = $btn.attr('data-title') || '';
          renderPageOnly();
          break;

        case 'save-habit-edit':
          var editId = $btn.attr('data-habit-id');
          var nextTitle = String(state.editHabitTitle || '').trim();
          if (!nextTitle) break;
          S.updateRecord('Custom_Habits', editId, { title: nextTitle }).then(function () {
            state.editingHabitId = null;
            notify('Habit updated!', 'success');
            return refreshAllData();
          }).then(renderPageOnly);
          break;

        case 'delete-habit':
          var delHid = $btn.attr('data-habit-id');
          var delTitle = $btn.attr('data-title') || 'this habit';
          confirmModal({
            title: 'Remove Habit?',
            message: 'Remove "' + delTitle + '" from your active checklist?',
            confirmLabel: 'Remove',
          }).then(function (ok) {
            if (!ok) return;
            S.deleteRecord('Custom_Habits', delHid).then(function () {
              notify('Habit removed.', 'info');
              return refreshAllData();
            }).then(renderPageOnly);
          });
          break;

        case 'reports-range':
          state.reportsRange = $btn.attr('data-range') || 'daily';
          S.getReports(state.reportsRange, state.selectedDate).then(function (rep) {
            state.reportDays = rep.days || [];
            renderPageOnly();
          });
          break;

        case 'export-report-pdf':
          exportReportPdf();
          break;

        case 'export-report-txt':
          exportReportTxt();
          break;

        case 'share-report-whatsapp':
          shareReportWhatsapp();
          break;

        case 'req-notif-perm':
          enableBackgroundPush();
          break;

        case 'enable-bg-push':
          enableBackgroundPush();
          break;

        case 'disable-bg-push':
          disableBackgroundPush();
          break;

        case 'save-push-relay-url':
          var relayInputVal = $('#push-relay-url-input').val();
          if (typeof S.setRemotePushBaseUrl === 'function') {
            state.pushStatus.relayUrl = S.setRemotePushBaseUrl(relayInputVal);
          }
          enableBackgroundPush();
          break;

        case 'test-bg-push-delayed':
          S.sendTestPush(5, state.pushStatus.endpoint).then(function () {
            notify('Background Push scheduled in 5s! Minimize or close the app now to see it ring like WhatsApp.', 'success');
          }).catch(function (err) {
            notify((err && err.message) || 'Could not schedule background push test.', 'error');
          });
          break;

        case 'test-native-android-alarm':
          if (global.HealthyLifeAndroid && typeof global.HealthyLifeAndroid.testNativeAlarm === 'function') {
            global.HealthyLifeAndroid.testNativeAlarm(5);
            notify('Native Android background alarm set for 5s! Close the app now to test.', 'success');
          } else {
            notify('Open inside the installed Android APK to trigger native Android alarms.', 'info');
          }
          break;

        case 'toggle-notif-sound':
          state.notifSound = !(state.notifSound !== false);
          try { localStorage.setItem('hl_notif_sound', state.notifSound ? '1' : '0'); } catch (e) {}
          if (state.notifSound) playReminderChime();
          notify(state.notifSound ? 'Reminder chime turned on.' : 'Reminder chime muted.', 'info');
          renderPageOnly();
          break;

        case 'test-notif':
          deliverReminder({
            reminder_key: 'water',
            title: 'Hydration & posture check-in: Drink +200 ml water now!',
            scheduleLabel: 'Test Ping · Every 30 mins routine',
            actionType: 'water',
          }, D.getCurrentHhmm(state.user ? state.user.timezone : 'Asia/Kolkata'), true);
          break;

        case 'dismiss-reminder-alert':
          state.activeReminderAlert = null;
          $('#hl-reminder-banner-root').html('');
          break;

        case 'alert-quick-water':
          var quickMl = Number($btn.attr('data-ml')) || 200;
          S.createRecord('Water_Tracking', {
            date: state.selectedDate,
            time: D.getCurrentHhmm(state.user.timezone),
            amount_ml: quickMl,
            notes: 'Logged from reminder alert (' + quickMl + ' ml)',
          }).then(function () {
            state.activeReminderAlert = null;
            notify('Logged ' + quickMl + ' ml water!', 'success');
            return refreshAllData();
          }).then(renderApp);
          break;

        case 'alert-log-meal':
          state.activeMeal = $btn.attr('data-meal') || 'Breakfast';
          state.activePage = 'nutrition';
          state.activeReminderAlert = null;
          renderApp();
          global.scrollTo({ top: 0, behavior: 'smooth' });
          break;

        case 'toggle-reminder':
          var remId = $btn.attr('data-id');
          var wasOn = $btn.attr('data-enabled') === '1';
          var remTitle = $btn.attr('data-title') || 'Reminder';
          S.updateRecord('Notifications', remId, { enabled: !wasOn }).then(function () {
            notify(remTitle + (!wasOn ? ' enabled' : ' paused'), 'info');
            return refreshAllData();
          }).then(renderPageOnly);
          break;

        case 'profile-gender':
          state.profileDraft.gender = $btn.attr('data-gender') || 'other';
          renderPageOnly();
          break;

        case 'reset-profile-avatar':
          state.profileDraft.profile_picture = '';
          S.updateProfile({ profile_picture: '' }).then(function (res) {
            state.user = res.user;
            syncProfileDraftFromUser();
            notify('Reset to theme avatar.', 'info');
            renderApp();
          });
          break;

        case 'register-passkey':
          S.registerPasskey(state.user, navigator.platform || 'This Device').then(function (res) {
            state.passkeys = res.passkeys || [];
            notify('Biometric passkey registered!', 'success');
            renderPageOnly();
          }).catch(function (err) {
            if (err && err.code === 'BIOMETRIC_PIN_FALLBACK') {
              state.biometricModal = {
                mode: 'setup',
                deviceName: navigator.platform ? (navigator.platform + ' Quick-Unlock PIN') : 'Device Quick-Unlock PIN',
                note: err.message,
              };
              renderModals();
            } else {
              notify((err && err.message) || 'Passkey registration failed.', 'error');
            }
          });
          break;

        case 'open-biometric-pin-setup':
          state.biometricModal = {
            mode: 'setup',
            deviceName: navigator.platform ? (navigator.platform + ' Quick-Unlock PIN') : 'Device Quick-Unlock PIN',
            note: '',
          };
          renderModals();
          break;

        case 'delete-passkey':
          var pkId = $btn.attr('data-id');
          confirmModal({
            title: 'Remove Passkey?',
            message: 'Remove this registered biometric passkey from your account?',
            confirmLabel: 'Remove',
          }).then(function (ok) {
            if (!ok) return;
            S.removePasskey(pkId).then(function (res) {
              state.passkeys = res.passkeys || [];
              notify('Passkey removed.', 'info');
              renderPageOnly();
            });
          });
          break;

        case 'copy-code-gs':
          copyToClipboard(state.appsScriptCode || D.GOOGLE_APPS_SCRIPT_CODE, 'Google Apps Script (Code.gs) copied!');
          break;

        case 'toggle-code-gs':
          state.showAppsScriptCode = !state.showAppsScriptCode;
          if (state.showAppsScriptCode) {
            S.getAppsScriptInfo().then(function (info) {
              if (info && info.code) state.appsScriptCode = info.code;
              renderPageOnly();
            });
          } else {
            renderPageOnly();
          }
          break;

        case 'delete-account':
          confirmModal({
            title: 'Delete Account & All Health Data?',
            message: 'This permanently erases your profile, passkeys, and every wellness log across all 10 worksheets. This cannot be undone.',
            confirmLabel: 'Delete Everything',
          }).then(function (ok) {
            if (!ok) return;
            var delUid = state.user && state.user.user_id;
            S.deleteAccount().then(function () {
              if (delUid) {
                try { sessionStorage.removeItem('hl_welcome_ack_' + delUid); } catch (e) {}
              }
              clearActivityTs();
              state.user = null;
              state.appLocked = false;
              state.appLockPasswordMode = false;
              state.passkeys = [];
              state.showWelcomeModal = false;
              state.biometricModal = null;
              state.activeReminderAlert = null;
              state.activePage = 'dashboard';
              notify('Account and health data deleted.', 'info');
              renderApp();
            });
          });
          break;
      }
    });

    renderApp();
    bootstrap();
  });

  global.HLApp = {
    getState: function () { return state; },
    notify: notify,
    refresh: refreshAllData,
    render: renderApp,
  };
})(window, window.jQuery);
