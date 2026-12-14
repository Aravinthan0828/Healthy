(function (global) {
  'use strict';

  var D = global.HLData;
  var C = global.HLCharts;

  function renderPwaInstallButton(pwa, compact) {
    if (pwa && pwa.isInstalled) {
      return (
        '<div class="d-inline-flex align-items-center gap-2 rounded-3 border px-3 py-2 fw-semibold" ' +
        'style="border-color:var(--hl-soft-border);background-color:var(--hl-soft);color:var(--hl-accent);font-size:12px;">' +
          D.iconSvg('check', 14) +
          '<span>Installed</span>' +
        '</div>'
      );
    }
    if (pwa && pwa.isInstallable) {
      return (
        '<button type="button" data-action="install-pwa" ' +
        'class="' + (compact ? 'hl-btn-outline py-1 px-3' : 'hl-btn-primary') + '" ' +
        'style="' + (compact ? 'min-height:38px;font-size:12px;' : '') + '">' +
          D.iconSvg('download', 14) +
          '<span>' + (compact ? 'Install App' : 'Install Healthy Life App') + '</span>' +
        '</button>'
      );
    }
    if (compact) return '';
    return (
      '<div class="hl-muted-box p-3 d-flex align-items-start gap-2" style="font-size:12px;">' +
        '<span class="flex-shrink-0 mt-1" style="color:var(--hl-accent);">' + D.iconSvg('smartphone', 16) + '</span>' +
        '<div>' +
          '<div class="fw-bold">Install as App on Phone or Desktop</div>' +
          '<div class="text-muted-hl mt-1">' +
            (pwa && pwa.isIOS
              ? 'On iPhone/iPad: tap Safari Share icon → Add to Home Screen.'
              : 'In Chrome/Edge/Android: open the browser menu (⋮) → Install app / Add to Home screen.') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPasswordStrengthBox(pw, confirmPw, showConfirm) {
    var v = D.validatePassword(pw || '');
    var barColor = v.score <= 1 ? '#e11d48' : v.score <= 3 ? '#d97706' : v.score === 4 ? 'var(--hl-accent)' : '#059669';
    var barPct = Math.round((v.score / v.maxScore) * 100);
    var rules = [
      ['length', '8+ characters'],
      ['upper', 'Uppercase (A-Z)'],
      ['lower', 'Lowercase (a-z)'],
      ['number', 'Number (0-9)'],
      ['special', 'Special (!@#$%)'],
    ];
    var confirmMatch = Boolean(showConfirm && confirmPw && pw === confirmPw);
    var confirmMismatch = Boolean(showConfirm && confirmPw && pw !== confirmPw);

    return (
      '<div class="hl-muted-box p-2 p-sm-3 d-flex flex-column gap-2" style="font-size:11px;">' +
        '<div class="d-flex align-items-center justify-content-between gap-2">' +
          '<span class="fw-semibold text-muted-hl">Password Strength</span>' +
          '<span class="fw-bold" style="color:' + (pw ? barColor : 'var(--hl-text-muted)') + ';">' + (pw ? v.label : 'Enter password') + '</span>' +
        '</div>' +
        '<div class="hl-progress-track" style="height:6px;"><div class="hl-progress-fill" style="width:' + (pw ? barPct : 0) + '%;background:' + barColor + ';"></div></div>' +
        '<div class="row g-1">' +
          rules.map(function (r) {
            var ok = Boolean(v.checks[r[0]]);
            return (
              '<div class="col-6 col-sm-4 d-flex align-items-center gap-1" style="color:' + (ok ? '#059669' : 'var(--hl-text-muted)') + ';">' +
                D.iconSvg(ok ? 'checkCircle' : 'info', 12) +
                '<span class="text-truncate fw-medium">' + r[1] + '</span>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
        (confirmMatch
          ? '<div class="fw-semibold d-flex align-items-center gap-1" style="color:#059669;">' + D.iconSvg('checkCircle', 12) + '<span>Passwords match</span></div>'
          : confirmMismatch
          ? '<div class="fw-semibold d-flex align-items-center gap-1" style="color:#e11d48;">' + D.iconSvg('alertCircle', 12) + '<span>Passwords do not match</span></div>'
          : '') +
      '</div>'
    );
  }

  function renderAuthView(state) {
    var screen = state.authScreen || 'login';
    var theme = state.previewTheme || 'theme_b';
    var isBlue = theme === 'theme_a';
    var dark = Boolean(state.previewDark);
    var heroImg = (D.THEME_IMAGES[theme] || D.THEME_IMAGES.theme_b).hero;
    var mealPreviewImg = theme === 'theme_b' ? D.THEME_IMAGES.theme_b.breakfast : D.THEME_IMAGES.theme_a.lunch;
    var gender = state.regDraft.gender || 'female';
    var dob = state.regDraft.dob || '';
    var age = D.calculateAgeFromDob(dob);
    var avatarPreview = state.regDraft.profile_picture || D.getDefaultAvatar(gender, theme);
    var suggestedThemeName = D.THEME_META[D.getSuggestedThemeForGender(gender)].name;
    var todayIso = D.formatDateInTz(new Date(), 'Asia/Kolkata');
    var knownPasskeys = (global.HLStorage && global.HLStorage.getKnownPasskeys) ? global.HLStorage.getKnownPasskeys() : [];

    var formHtml = '';
    if (screen === 'login') {
      formHtml = (
        '<form id="hl-login-form" class="d-flex flex-column gap-4">' +
          '<div>' +
            '<h2 class="fw-bold mb-1" style="font-size:1.65rem;letter-spacing:-0.015em;">Welcome back</h2>' +
            '<p class="text-muted-hl mb-0" style="font-size:0.875rem;">' +
              'Sign in to access your daily fitness dashboard, Excel workbook, and Google Sheets sync.' +
            '</p>' +
          '</div>' +
          '<div class="d-flex flex-column gap-3">' +
            '<div>' +
              '<label class="form-label fw-semibold mb-1" style="font-size:0.84rem;">Email Address</label>' +
              '<input type="email" id="login-email" required value="' + D.escapeHtml(state.loginDraft.email) + '" ' +
              'placeholder="you@example.com" class="form-control hl-input"/>' +
            '</div>' +
            '<div>' +
              '<label class="form-label fw-semibold mb-1" style="font-size:0.84rem;">Password</label>' +
              '<div class="position-relative">' +
                '<input type="' + (state.showLoginPass ? 'text' : 'password') + '" id="login-password" required ' +
                'value="' + D.escapeHtml(state.loginDraft.password) + '" placeholder="Enter your password" ' +
                'class="form-control hl-input pe-5"/>' +
                '<button type="button" data-action="toggle-login-pass" aria-label="Toggle password visibility" ' +
                'class="btn position-absolute top-50 end-0 translate-middle-y border-0 bg-transparent opacity-75" ' +
                'style="color:var(--hl-text);min-width:40px;min-height:38px;">' +
                  D.iconSvg(state.showLoginPass ? 'eyeOff' : 'eye', 16) +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div class="d-flex align-items-center justify-content-between" style="font-size:0.85rem;">' +
              '<span class="text-muted-hl d-inline-flex align-items-center gap-1" style="font-size:12px;">' +
                D.iconSvg('shieldCheck', 14) +
                '<span>30-min active session · Biometric unlock enabled</span>' +
              '</span>' +
              '<button type="button" data-action="auth-nav" data-screen="forgot" ' +
              'class="btn btn-link p-0 fw-semibold text-decoration-none" style="color:var(--hl-accent);font-size:0.85rem;">' +
                'Forgot password?' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="d-flex flex-column gap-2 pt-1">' +
            '<button type="submit" ' + (state.busy ? 'disabled' : '') + ' class="hl-btn-gradient w-100">' +
              '<span>' + (state.busy ? 'Signing in...' : 'Sign In') + '</span>' +
              D.iconSvg('arrowRight', 16) +
            '</button>' +
            '<button type="button" data-action="biometric-login" ' + (state.busy ? 'disabled' : '') + ' class="hl-btn-outline w-100">' +
              '<span style="color:var(--hl-accent);">' + D.iconSvg('fingerprint', 16) + '</span>' +
              '<span>' + (knownPasskeys.length ? 'Sign in with Biometric Passkey (' + knownPasskeys.length + ' saved)' : 'Sign in with Biometric Passkey / PIN') + '</span>' +
            '</button>' +
          '</div>' +
          '<p class="text-center text-muted-hl mb-0" style="font-size:0.875rem;">' +
            'New to Healthy Life? ' +
            '<button type="button" data-action="auth-nav" data-screen="register" ' +
            'class="btn btn-link p-0 fw-semibold text-decoration-none align-baseline" style="color:var(--hl-accent);font-size:0.875rem;">' +
              'Create your account' +
            '</button>' +
          '</p>' +
        '</form>'
      );
    } else if (screen === 'register') {
      formHtml = (
        '<form id="hl-register-form" class="d-flex flex-column gap-3">' +
          '<div>' +
            '<h2 class="fw-bold mb-1" style="font-size:1.5rem;letter-spacing:-0.015em;">Create your Healthy Life account</h2>' +
            '<p class="text-muted-hl mb-0" style="font-size:0.875rem;">' +
              'Your theme and wellness visuals adapt automatically to your preference.' +
            '</p>' +
          '</div>' +
          '<div class="d-flex flex-wrap align-items-center gap-3">' +
            '<img src="' + D.escapeHtml(avatarPreview) + '" alt="Profile preview" referrerpolicy="no-referrer" ' +
            'class="rounded-4 object-fit-cover border flex-shrink-0" style="width:64px;height:64px;border-color:var(--hl-border);"/>' +
            '<div class="flex-grow-1" style="min-width:180px;">' +
              '<label class="hl-btn-outline py-1 px-3 d-inline-flex mb-0" style="min-height:40px;font-size:12px;cursor:pointer;">' +
                D.iconSvg('upload', 14) +
                '<span>Upload Profile Photo (Optional)</span>' +
                '<input type="file" id="reg-photo-input" accept="image/*" class="d-none"/>' +
              '</label>' +
              '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Default avatar adapts to your selected gender &amp; theme.</p>' +
            '</div>' +
          '</div>' +
          '<div class="row g-3">' +
            '<div class="col-12">' +
              '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Full Name *</label>' +
              '<input type="text" id="reg-name" required minlength="2" value="' + D.escapeHtml(state.regDraft.full_name) + '" ' +
              'placeholder="Arjun Kumar / Priya Sharma" class="form-control hl-input"/>' +
            '</div>' +
            '<div class="col-12 col-sm-6">' +
              '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Date of Birth * ' +
                '<span id="reg-age-badge" class="tabular-nums opacity-75">' + (dob ? '(' + age + ' yrs)' : '') + '</span>' +
              '</label>' +
              '<input type="date" id="reg-dob" required max="' + todayIso + '" value="' + D.escapeHtml(dob) + '" class="form-control hl-input"/>' +
            '</div>' +
            '<div class="col-12 col-sm-6">' +
              '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Mobile Number * (10+ digits)</label>' +
              '<input type="tel" id="reg-mobile" required minlength="10" value="' + D.escapeHtml(state.regDraft.mobile) + '" ' +
              'placeholder="+91 98765 43210" class="form-control hl-input"/>' +
            '</div>' +
            '<div class="col-12">' +
              '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Gender * (suggests ' + D.escapeHtml(suggestedThemeName) + ')</label>' +
              '<div class="row g-2">' +
                ['male', 'female', 'other'].map(function (g) {
                  var active = gender === g;
                  return (
                    '<div class="col-4">' +
                      '<button type="button" data-action="reg-gender" data-gender="' + g + '" ' +
                      'class="w-100 text-capitalize fw-semibold ' + (active ? 'hl-btn-gradient' : 'hl-btn-outline') + '" ' +
                      'style="min-height:44px;font-size:12px;">' + g + '</button>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="col-12">' +
              '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Email Address *</label>' +
              '<input type="email" id="reg-email" required value="' + D.escapeHtml(state.regDraft.email) + '" ' +
              'placeholder="you@example.com" class="form-control hl-input"/>' +
            '</div>' +
            '<div class="col-12 col-sm-6">' +
              '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Password * (8+ chars, strong)</label>' +
              '<div class="position-relative">' +
                '<input type="' + (state.showRegPass ? 'text' : 'password') + '" id="reg-password" required minlength="8" value="' + D.escapeHtml(state.regDraft.password) + '" ' +
                'placeholder="Min 8 strong chars" class="form-control hl-input pe-5"/>' +
                '<button type="button" data-action="toggle-reg-pass" aria-label="Toggle password visibility" ' +
                'class="btn position-absolute top-50 end-0 translate-middle-y border-0 bg-transparent opacity-75" style="color:var(--hl-text);min-width:40px;min-height:38px;">' +
                  D.iconSvg(state.showRegPass ? 'eyeOff' : 'eye', 16) +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div class="col-12 col-sm-6">' +
              '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Confirm Password *</label>' +
              '<div class="position-relative">' +
                '<input type="' + (state.showRegPass ? 'text' : 'password') + '" id="reg-confirm" required minlength="8" value="' + D.escapeHtml(state.regDraft.confirm_password) + '" ' +
                'placeholder="Re-enter password" class="form-control hl-input pe-5"/>' +
                '<button type="button" data-action="toggle-reg-pass" aria-label="Toggle confirm password visibility" ' +
                'class="btn position-absolute top-50 end-0 translate-middle-y border-0 bg-transparent opacity-75" style="color:var(--hl-text);min-width:40px;min-height:38px;">' +
                  D.iconSvg(state.showRegPass ? 'eyeOff' : 'eye', 16) +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div class="col-12" id="reg-pw-meter">' +
              renderPasswordStrengthBox(state.regDraft.password, state.regDraft.confirm_password, true) +
            '</div>' +
          '</div>' +
          '<button type="submit" ' + (state.busy ? 'disabled' : '') + ' class="hl-btn-gradient w-100 mt-1">' +
            (state.busy ? 'Creating Account...' : 'Create Healthy Life Account') +
          '</button>' +
          '<p class="text-center text-muted-hl mb-0" style="font-size:0.875rem;">' +
            'Already registered? ' +
            '<button type="button" data-action="auth-nav" data-screen="login" ' +
            'class="btn btn-link p-0 fw-semibold text-decoration-none align-baseline" style="color:var(--hl-accent);font-size:0.875rem;">' +
              'Sign in here' +
            '</button>' +
          '</p>' +
        '</form>'
      );
    } else {
      formHtml = (
        '<div class="d-flex flex-column gap-4">' +
          '<div>' +
            '<h2 class="fw-bold mb-1 d-flex align-items-center gap-2" style="font-size:1.5rem;">' +
              '<span style="color:var(--hl-accent);">' + D.iconSvg('keyRound', 20) + '</span>' +
              '<span>Reset your password</span>' +
            '</h2>' +
            '<p class="text-muted-hl mb-0" style="font-size:0.875rem;">Enter your registered email to receive a 6-digit verification code.</p>' +
          '</div>' +
          (!state.forgotCodeIssued
            ? '<form id="hl-forgot-request-form" class="d-flex flex-column gap-3">' +
                '<div>' +
                  '<label class="form-label fw-semibold mb-1" style="font-size:0.84rem;">Email Address</label>' +
                  '<input type="email" id="forgot-email" required value="' + D.escapeHtml(state.forgotDraft.email) + '" ' +
                  'placeholder="you@example.com" class="form-control hl-input"/>' +
                '</div>' +
                '<button type="submit" ' + (state.busy ? 'disabled' : '') + ' class="hl-btn-gradient w-100">' +
                  (state.busy ? 'Generating Code...' : 'Send Verification Code') +
                '</button>' +
              '</form>'
            : '<form id="hl-forgot-reset-form" class="d-flex flex-column gap-3">' +
                (state.forgotCodeIssued !== 'sent'
                  ? '<div class="hl-soft-box p-3 d-flex align-items-center gap-2" style="font-size:12px;">' +
                      '<span style="color:var(--hl-accent);">' + D.iconSvg('checkCircle', 16) + '</span>' +
                      '<span>Verification code: <strong class="font-mono fs-6">' + D.escapeHtml(state.forgotCodeIssued) + '</strong></span>' +
                    '</div>'
                  : '') +
                '<div>' +
                  '<label class="form-label fw-semibold mb-1" style="font-size:0.84rem;">6-Digit Code</label>' +
                  '<input type="text" id="reset-code" required value="' + D.escapeHtml(state.forgotDraft.code) + '" ' +
                  'placeholder="Enter 6-digit code" class="form-control hl-input font-mono"/>' +
                '</div>' +
                '<div>' +
                  '<label class="form-label fw-semibold mb-1" style="font-size:0.84rem;">New Password (8+ chars, strong)</label>' +
                  '<div class="position-relative">' +
                    '<input type="' + (state.showResetPass ? 'text' : 'password') + '" id="reset-new-pass" required minlength="8" value="' + D.escapeHtml(state.forgotDraft.newPassword) + '" ' +
                    'placeholder="Minimum 8 strong characters" class="form-control hl-input pe-5"/>' +
                    '<button type="button" data-action="toggle-reset-pass" aria-label="Toggle password visibility" ' +
                    'class="btn position-absolute top-50 end-0 translate-middle-y border-0 bg-transparent opacity-75" style="color:var(--hl-text);min-width:40px;min-height:38px;">' +
                      D.iconSvg(state.showResetPass ? 'eyeOff' : 'eye', 16) +
                    '</button>' +
                  '</div>' +
                '</div>' +
                '<div id="reset-pw-meter">' +
                  renderPasswordStrengthBox(state.forgotDraft.newPassword, '', false) +
                '</div>' +
                '<button type="submit" ' + (state.busy ? 'disabled' : '') + ' class="hl-btn-gradient w-100">' +
                  (state.busy ? 'Updating...' : 'Update Password') +
                '</button>' +
              '</form>') +
          '<div>' +
            '<button type="button" data-action="auth-nav" data-screen="login" class="btn btn-link p-0 fw-semibold text-decoration-none" style="color:var(--hl-accent);font-size:0.875rem;">' +
              'Back to Sign In' +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }

    return (
      '<div class="hl-dashboard-bg min-vh-100 d-flex flex-column">' +
        '<header class="hl-auth-header d-flex align-items-center justify-content-between gap-3 px-3 px-sm-5">' +
          '<button type="button" data-action="auth-nav" data-screen="login" ' +
          'class="btn p-0 border-0 bg-transparent d-flex align-items-center gap-2 font-display fw-bolder text-nowrap flex-shrink-0" ' +
          'style="font-size:1.15rem;color:var(--hl-text);">' +
            C.brandMark(30) +
            '<span>Healthy Life</span>' +
          '</button>' +
          '<nav class="d-none d-md-flex align-items-center gap-4">' +
            '<button type="button" data-action="auth-nav" data-screen="login" class="hl-nav-text-btn ' + (screen === 'login' ? 'active' : '') + '">Sign In</button>' +
            '<button type="button" data-action="auth-nav" data-screen="register" class="hl-nav-text-btn ' + (screen === 'register' ? 'active' : '') + '">Create Account</button>' +
            '<button type="button" data-action="auth-nav" data-screen="forgot" class="hl-nav-text-btn ' + (screen === 'forgot' ? 'active' : '') + '">Reset Password</button>' +
          '</nav>' +
          '<button type="button" data-action="auth-nav" data-screen="' + (screen === 'register' ? 'login' : 'register') + '" ' +
          'class="hl-btn-gradient py-1 px-3" style="min-height:40px;font-size:12px;">' +
            (screen === 'register' ? 'Sign In' : 'Get Started') +
          '</button>' +
        '</header>' +

        '<main class="flex-grow-1 container-xxl py-4 py-lg-5 px-3 px-sm-4">' +
          '<div class="row g-4 align-items-stretch">' +
            // Form card: order-1 on mobile, order-lg-2 on desktop
            '<section class="col-12 col-lg-6 order-1 order-lg-2 d-flex">' +
              '<div class="hl-card position-relative overflow-hidden w-100 d-flex flex-column justify-content-center p-4 p-sm-5">' +
                '<div class="hl-accent-topbar" aria-hidden="true"></div>' +
                '<div class="d-md-none row g-1 p-1 rounded-4 mb-4" style="background-color:var(--hl-surface-muted);">' +
                  '<div class="col-6">' +
                    '<button type="button" data-action="auth-nav" data-screen="login" class="w-100 ' + (screen === 'login' ? 'hl-btn-gradient' : 'hl-btn-outline border-0 bg-transparent') + '" style="min-height:42px;font-size:12px;">Sign In</button>' +
                  '</div>' +
                  '<div class="col-6">' +
                    '<button type="button" data-action="auth-nav" data-screen="register" class="w-100 ' + (screen === 'register' ? 'hl-btn-gradient' : 'hl-btn-outline border-0 bg-transparent') + '" style="min-height:42px;font-size:12px;">Create Account</button>' +
                  '</div>' +
                '</div>' +
                '<div class="hl-fade-in">' + formHtml + '</div>' +
              '</div>' +
            '</section>' +

            // Editorial showcase card: order-2 on mobile, order-lg-1 on desktop
            '<section class="col-12 col-lg-6 order-2 order-lg-1 d-flex">' +
              '<div class="hl-card p-0 overflow-hidden w-100 d-flex flex-column justify-content-between">' +
                '<div class="position-relative flex-grow-1 overflow-hidden" style="min-height:260px;">' +
                  '<img src="' + heroImg + '" alt="Healthy Life personal wellness showcase" referrerpolicy="no-referrer" class="w-100 h-100 object-fit-cover" style="min-height:260px;"/>' +
                  '<div class="position-absolute top-0 start-0 end-0 bottom-0" style="background:' + (isBlue ? 'linear-gradient(to top, rgba(8,21,44,0.88), rgba(15,41,66,0.36), rgba(0,0,0,0.08))' : 'linear-gradient(to top, rgba(46,11,29,0.88), rgba(74,21,49,0.34), rgba(0,0,0,0.08))') + ';"></div>' +
                  '<svg aria-hidden="true" viewBox="0 0 320 140" class="position-absolute top-0 end-0" style="width:220px;height:140px;opacity:0.24;pointer-events:none;">' +
                    '<circle cx="272" cy="24" r="96" fill="none" stroke="#ffffff" stroke-width="1.2"/>' +
                    '<circle cx="272" cy="24" r="64" fill="none" stroke="' + (isBlue ? '#7dd3fc' : '#fbcfe8') + '" stroke-width="1.2" stroke-dasharray="5 5"/>' +
                    '<path d="M220 22 C240 2, 272 2, 290 22 C272 42, 240 42, 220 22 Z" fill="rgba(255,255,255,0.16)"/>' +
                  '</svg>' +
                  '<div class="position-absolute bottom-0 start-0 end-0 p-3 p-sm-4 text-white">' +
                    '<p class="mb-1 fw-medium" style="font-size:12px;color:rgba(255,255,255,0.88);">Mindful Fitness · Nutrition Balance · Excel &amp; Google Sheets Sync</p>' +
                    '<h1 class="mb-0 fw-extrabold text-balance" style="font-size:clamp(1.35rem,2.4vw,1.875rem);line-height:1.2;">Your Health. Your Glow. Your Better Tomorrow.</h1>' +
                  '</div>' +
                '</div>' +

                '<div class="p-3 p-sm-4 hl-banner-mesh d-flex flex-column gap-4">' +
                  '<div class="position-relative d-flex flex-wrap align-items-center justify-content-between gap-3" style="z-index:2;">' +
                    '<div class="min-w-0">' +
                      '<h2 class="fw-bold mb-0 d-flex align-items-center gap-2" style="font-size:0.875rem;">' +
                        '<span style="color:var(--hl-accent);">' + D.iconSvg('palette', 16) + '</span>' +
                        '<span>Interactive Theme Preview</span>' +
                      '</h2>' +
                      '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Preview Blush Rose, Ocean Navy, or Dark Mode live before signing in.</p>' +
                    '</div>' +
                    '<div class="d-flex flex-wrap align-items-center gap-2">' +
                      '<button type="button" data-action="preview-theme" data-theme="theme_b" class="' + (theme === 'theme_b' ? 'hl-btn-gradient' : 'hl-btn-outline') + ' px-3 py-1" style="min-height:38px;font-size:12px;">' +
                        '<span class="rounded-circle border border-white flex-shrink-0" style="width:10px;height:10px;background:linear-gradient(135deg,#db2777,#f472b6);"></span>' +
                        '<span>Blush Pink</span>' +
                      '</button>' +
                      '<button type="button" data-action="preview-theme" data-theme="theme_a" class="' + (theme === 'theme_a' ? 'hl-btn-gradient' : 'hl-btn-outline') + ' px-3 py-1" style="min-height:38px;font-size:12px;">' +
                        '<span class="rounded-circle border border-white flex-shrink-0" style="width:10px;height:10px;background:linear-gradient(135deg,#2563eb,#0d9488);"></span>' +
                        '<span>Ocean Navy</span>' +
                      '</button>' +
                      '<button type="button" data-action="preview-dark" aria-label="Toggle Light or Dark mode" class="hl-btn-outline px-3 py-1" style="min-height:38px;font-size:12px;">' +
                        D.iconSvg(dark ? 'sun' : 'moon', 14) +
                        '<span>' + (dark ? 'Light' : 'Dark') + '</span>' +
                      '</button>' +
                    '</div>' +
                  '</div>' +

                  '<div class="position-relative row g-3 pt-3 hl-divider-top align-items-center" style="z-index:2;">' +
                    '<div class="col-12 col-sm-7 d-flex align-items-center gap-3">' +
                      C.concentricRings({ waterPct: 82, exercisePct: 90, habitsPct: 80, overallPct: 84, size: 122, theme: theme }) +
                      '<div class="d-flex flex-column gap-2" style="font-size:12px;">' +
                        '<div class="d-flex align-items-center gap-2">' +
                          '<span class="hl-soft-box d-flex align-items-center justify-content-center border-0" style="width:24px;height:24px;color:var(--hl-accent);">' + D.iconSvg('droplets', 14) + '</span>' +
                          '<span class="fw-semibold tabular-nums">Hydration · 2.5 L</span>' +
                        '</div>' +
                        '<div class="d-flex align-items-center gap-2">' +
                          '<span class="hl-soft-box d-flex align-items-center justify-content-center border-0" style="width:24px;height:24px;color:var(--hl-primary);">' + D.iconSvg('dumbbell', 14) + '</span>' +
                          '<span class="fw-semibold tabular-nums">Workout · 45 min</span>' +
                        '</div>' +
                        '<div class="d-flex align-items-center gap-2">' +
                          '<span class="hl-soft-box d-flex align-items-center justify-content-center border-0" style="width:24px;height:24px;color:var(--hl-secondary);">' + D.iconSvg('utensils', 14) + '</span>' +
                          '<span class="fw-semibold tabular-nums">Habits · 12 / 15</span>' +
                        '</div>' +
                      '</div>' +
                    '</div>' +
                    '<div class="col-12 col-sm-5">' +
                      '<div class="hl-muted-box p-2 d-flex align-items-center gap-3">' +
                        '<img src="' + mealPreviewImg + '" alt="Healthy Indian meal spotlight" referrerpolicy="no-referrer" class="rounded-3 object-fit-cover flex-shrink-0" style="width:56px;height:56px;"/>' +
                        '<div class="min-w-0">' +
                          '<div class="fw-bold text-truncate" style="font-size:12px;">Indian Nutrition</div>' +
                          '<div class="text-muted-hl" style="font-size:11px;line-height:1.3;">Veg &amp; non-veg meals, macro rings &amp; 10-sheet sync.</div>' +
                        '</div>' +
                      '</div>' +
                    '</div>' +
                  '</div>' +

                  '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 hl-divider-top text-muted-hl" style="font-size:12px;">' +
                    '<span>10 Worksheets · 15 Daily Habits · 11 Custom Reminders</span>' +
                    '<div class="d-flex align-items-center gap-2">' +
                      '<button type="button" data-action="open-android-modal" class="hl-btn-gradient py-1 px-3" style="min-height:38px;font-size:12px;">' +
                        D.iconSvg('smartphone', 14) +
                        '<span>Android APK</span>' +
                      '</button>' +
                      renderPwaInstallButton(state.pwa, true) +
                    '</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</section>' +
          '</div>' +
        '</main>' +
      '</div>'
    );
  }

  function renderNavGroups(activePage, isDrawer) {
    return ['Core', 'Trackers', 'Insights'].map(function (group) {
      var items = D.NAV_ITEMS.filter(function (i) { return i.group === group; });
      return (
        '<div class="mb-3">' +
          '<div class="px-3 mb-1 text-muted-hl fw-semibold text-uppercase" style="font-size:11px;letter-spacing:0.06em;">' + group + '</div>' +
          '<div class="d-flex flex-column gap-1">' +
            items.map(function (item) {
              var active = activePage === item.id;
              return (
                '<button type="button" data-action="nav-page" data-page="' + item.id + '" ' +
                (isDrawer ? 'data-close-drawer="1" ' : '') +
                'class="hl-sidebar-link ' + (active ? 'active' : '') + '">' +
                  D.iconSvg(item.icon, 16) +
                  '<span class="text-truncate">' + D.escapeHtml(item.label) + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderShellLayout(state, bodyHtml) {
    var user = state.user;
    var activePage = state.activePage;
    var avatar = user.profile_picture || D.getDefaultAvatar(user.gender, user.theme_preset);
    var currentItem = D.NAV_ITEMS.find(function (i) { return i.id === activePage; }) || D.NAV_ITEMS[0];
    var summary = state.summary || { completionPct: 0, streakDays: 0 };

    var mobileTabs = [
      { id: 'dashboard', label: 'Home', icon: 'layoutDashboard' },
      { id: 'water', label: 'Water', icon: 'droplets' },
      { id: 'exercise', label: 'Exercise', icon: 'dumbbell' },
      { id: 'nutrition', label: 'Meals', icon: 'utensils' },
    ];

    return (
      '<div class="hl-dashboard-bg min-vh-100 d-flex">' +
        // Fixed Desktop Sidebar
        '<aside class="hl-sidebar">' +
          '<div class="px-4 py-3 hl-divider-bottom d-flex align-items-center justify-content-between gap-2">' +
            '<button type="button" data-action="nav-page" data-page="dashboard" class="btn p-0 border-0 bg-transparent d-flex align-items-center gap-2 text-start text-nowrap" style="color:var(--hl-text);">' +
              C.brandMark(34) +
              '<span class="font-display fw-bolder" style="font-size:1.125rem;letter-spacing:-0.015em;">Healthy Life</span>' +
            '</button>' +
            '<button type="button" data-action="toggle-theme" title="Switch Theme (Blush Pink / Ocean Navy)" ' +
            'class="hl-soft-box border d-flex align-items-center justify-content-center flex-shrink-0" ' +
            'style="width:36px;height:36px;color:var(--hl-accent);cursor:pointer;">' +
              D.iconSvg('palette', 16) +
            '</button>' +
          '</div>' +

          '<nav class="flex-grow-1 overflow-y-auto px-3 py-3 hl-scroll-hide">' +
            renderNavGroups(activePage, false) +
          '</nav>' +

          '<div class="p-3 hl-divider-top d-flex flex-column gap-2">' +
            '<button type="button" data-action="nav-page" data-page="dashboard" ' +
            'class="hl-soft-box w-100 d-flex align-items-center gap-3 p-2 text-start border" ' +
            'style="cursor:pointer;color:var(--hl-text);background-image:radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--hl-accent) 16%, transparent), transparent 70%);">' +
              C.progressRing({ percent: summary.completionPct || 0, size: 44, strokeWidth: 4.5, label: (summary.completionPct || 0) + '%' }) +
              '<div class="min-w-0 flex-grow-1">' +
                '<div class="fw-bold text-truncate" style="font-size:12px;">Daily Readiness</div>' +
                '<div class="text-muted-hl tabular-nums text-truncate" style="font-size:11px;">' +
                  (summary.streakDays || 0) + '-day streak · ' + D.escapeHtml(state.selectedDate) +
                '</div>' +
              '</div>' +
            '</button>' +

            '<button type="button" data-action="nav-page" data-page="profile" ' +
            'class="hl-muted-box border-0 w-100 d-flex align-items-center gap-3 p-2 text-start" style="cursor:pointer;color:var(--hl-text);">' +
              '<img src="' + D.escapeHtml(avatar) + '" alt="' + D.escapeHtml(user.full_name) + '" referrerpolicy="no-referrer" ' +
              'class="rounded-3 object-fit-cover flex-shrink-0" style="width:40px;height:40px;"/>' +
              '<div class="min-w-0 flex-grow-1">' +
                '<div class="fw-bold text-truncate" style="font-size:0.875rem;">' + D.escapeHtml(user.full_name) + '</div>' +
                '<div class="text-muted-hl text-truncate" style="font-size:12px;">' + D.escapeHtml(user.timezone) + '</div>' +
              '</div>' +
            '</button>' +

            '<div class="row g-2">' +
              '<div class="col-6">' +
                '<button type="button" data-action="open-android-modal" class="hl-btn-gradient w-100 px-2" style="min-height:40px;font-size:12px;">' +
                  D.iconSvg('smartphone', 14) +
                  '<span>Android APK</span>' +
                '</button>' +
              '</div>' +
              '<div class="col-6">' +
                '<button type="button" data-action="logout" class="hl-btn-outline w-100 px-2 text-muted-hl" style="min-height:40px;font-size:12px;background:transparent;">' +
                  D.iconSvg('logOut', 14) +
                  '<span>Sign Out</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</aside>' +

        // Main Area
        '<div class="hl-main-wrap">' +
          '<header class="hl-topbar px-3 px-sm-4 d-flex align-items-center justify-content-between gap-3">' +
            '<div class="d-flex align-items-center gap-2 min-w-0">' +
              '<button type="button" data-action="open-drawer" aria-label="Open navigation menu" class="hl-icon-btn d-lg-none flex-shrink-0">' +
                D.iconSvg('menu', 18) +
              '</button>' +
              '<h1 class="font-display fw-bold mb-0 text-truncate" style="font-size:clamp(1rem,1.4vw,1.125rem);">' + D.escapeHtml(currentItem.label) + '</h1>' +
            '</div>' +

            '<div class="d-flex align-items-center gap-2 flex-shrink-0">' +
              '<div class="d-none d-sm-flex align-items-center gap-2 rounded-3 border px-2 py-1" style="border-color:var(--hl-border);background-color:var(--hl-canvas);">' +
                '<span class="opacity-75">' + D.iconSvg('calendar', 14) + '</span>' +
                '<input type="date" id="topbar-date-input" value="' + D.escapeHtml(state.selectedDate) + '" aria-label="Active tracking date" ' +
                'class="border-0 bg-transparent fw-semibold tabular-nums" style="font-size:12px;color:var(--hl-text);outline:none;"/>' +
              '</div>' +

              '<button type="button" data-action="export-excel" title="Download 10-Sheet Excel Workbook" ' +
              'class="hl-btn-outline d-none d-md-inline-flex py-1 px-3" style="min-height:38px;font-size:12px;background-color:var(--hl-surface);">' +
                '<span style="color:var(--hl-secondary);">' + D.iconSvg('fileSpreadsheet', 14) + '</span>' +
                '<span>Excel (.xlsx)</span>' +
              '</button>' +

              '<button type="button" data-action="open-android-modal" title="Download Android App / APK" ' +
              'class="hl-btn-gradient d-none d-sm-inline-flex py-1 px-3" style="min-height:38px;font-size:12px;">' +
                D.iconSvg('smartphone', 14) +
                '<span>Get APK</span>' +
              '</button>' +

              '<button type="button" data-action="toggle-dark" aria-label="Toggle light/dark mode" class="hl-icon-btn">' +
                D.iconSvg(user.dark_mode ? 'sun' : 'moon', 16) +
              '</button>' +

              '<div class="d-none d-sm-block">' + renderPwaInstallButton(state.pwa, true) + '</div>' +
            '</div>' +
          '</header>' +

          '<div class="d-sm-none px-3 pt-2 d-flex flex-wrap align-items-center justify-content-between gap-2">' +
            '<div class="d-flex align-items-center gap-2 text-muted-hl fw-medium" style="font-size:12px;">' +
              D.iconSvg('calendar', 14) +
              '<span>Active date:</span>' +
            '</div>' +
            '<input type="date" id="mobile-date-input" value="' + D.escapeHtml(state.selectedDate) + '" ' +
            'class="form-control hl-input hl-input-sm w-auto tabular-nums fw-semibold" style="background-color:var(--hl-surface);max-width:100%;"/>' +
          '</div>' +

          '<main class="flex-grow-1 container-xxl px-3 px-sm-4 py-3 py-sm-4 hl-main-scroll min-w-0">' +
            '<div id="hl-reminder-banner-root">' + renderReminderAlertBanner(state.activeReminderAlert) + '</div>' +
            '<div id="hl-page-content" class="hl-fade-in">' + bodyHtml + '</div>' +
            '<footer class="mt-4 pt-3 hl-divider-top d-none d-lg-flex align-items-center justify-content-between gap-3 text-muted-hl" style="font-size:12px;">' +
              '<span class="d-inline-flex align-items-center gap-2">' +
                '<span class="rounded-circle flex-shrink-0" style="width:8px;height:8px;background:var(--hl-gradient);"></span>' +
                '<span>Healthy Life · ' + D.escapeHtml((D.THEME_META[user.theme_preset] || D.THEME_META.theme_b).name) + '</span>' +
              '</span>' +
              '<div class="d-flex align-items-center gap-3">' +
                '<button type="button" data-action="nav-page" data-page="notifications" class="btn btn-link p-0 text-decoration-none fw-semibold" style="color:var(--hl-accent);font-size:12px;">Smart Alerts</button>' +
                '<button type="button" data-action="toggle-theme" class="btn btn-link p-0 text-decoration-none fw-semibold" style="color:var(--hl-accent);font-size:12px;">Switch Theme</button>' +
                '<button type="button" data-action="nav-page" data-page="reports" class="btn btn-link p-0 text-decoration-none fw-semibold" style="color:var(--hl-accent);font-size:12px;">Reports &amp; Export</button>' +
              '</div>' +
            '</footer>' +
          '</main>' +
        '</div>' +

        // Mobile Fixed Bottom Navigation
        '<nav class="hl-mobile-bottom-nav">' +
          mobileTabs.map(function (tab) {
            var active = activePage === tab.id;
            return (
              '<button type="button" data-action="nav-page" data-page="' + tab.id + '" class="hl-bottom-tab ' + (active ? 'active' : '') + '">' +
                (active ? '<span class="hl-bottom-tab-indicator"></span>' : '') +
                D.iconSvg(tab.icon, 20) +
                '<span>' + tab.label + '</span>' +
              '</button>'
            );
          }).join('') +
          '<button type="button" data-action="open-drawer" class="hl-bottom-tab">' +
            D.iconSvg('menu', 20) +
            '<span>More</span>' +
          '</button>' +
        '</nav>' +

        // Mobile Drawer
        (state.drawerOpen
          ? '<div id="hl-drawer-backdrop" class="hl-drawer-backdrop d-lg-none">' +
              '<div class="hl-drawer-panel" id="hl-drawer-panel">' +
                '<div class="d-flex align-items-center justify-content-between pb-3 hl-divider-bottom">' +
                  '<div class="d-flex align-items-center gap-2 min-w-0">' +
                    '<img src="' + D.escapeHtml(avatar) + '" alt="' + D.escapeHtml(user.full_name) + '" referrerpolicy="no-referrer" class="rounded-3 object-fit-cover flex-shrink-0" style="width:36px;height:36px;"/>' +
                    '<div class="min-w-0">' +
                      '<div class="font-display fw-bolder text-truncate" style="font-size:0.875rem;">' + D.escapeHtml(user.full_name) + '</div>' +
                      '<div class="text-muted-hl text-truncate" style="font-size:11px;">' + D.escapeHtml(user.timezone) + '</div>' +
                    '</div>' +
                  '</div>' +
                  '<button type="button" data-action="close-drawer" aria-label="Close navigation menu" class="hl-icon-btn flex-shrink-0">' + D.iconSvg('x', 16) + '</button>' +
                '</div>' +
                '<div class="flex-grow-1">' + renderNavGroups(activePage, true) + '</div>' +
                '<div class="pt-3 hl-divider-top d-flex flex-column gap-2">' +
                  '<button type="button" data-action="toggle-theme" class="hl-btn-outline w-100" style="min-height:44px;font-size:12px;">' +
                    D.iconSvg('palette', 16) +
                    '<span>Switch Theme (' + (user.theme_preset === 'theme_b' ? 'Blush Pink' : 'Ocean Navy') + ')</span>' +
                  '</button>' +
                  '<button type="button" data-action="export-excel" class="hl-btn-outline w-100" style="min-height:44px;font-size:12px;">' +
                    D.iconSvg('fileSpreadsheet', 16) +
                    '<span>Download Excel (.xlsx)</span>' +
                  '</button>' +
                  '<button type="button" data-action="open-android-modal" data-close-drawer="1" class="hl-btn-gradient w-100" style="min-height:44px;font-size:12px;">' +
                    D.iconSvg('smartphone', 16) +
                    '<span>Download Android APK / App</span>' +
                  '</button>' +
                  renderPwaInstallButton(state.pwa, false) +
                  '<button type="button" data-action="logout" class="hl-btn-danger w-100" style="min-height:44px;font-size:12px;">' +
                    D.iconSvg('logOut', 16) +
                    '<span>Sign Out</span>' +
                  '</button>' +
                '</div>' +
              '</div>' +
            '</div>'
          : '') +
      '</div>'
    );
  }

  function renderReminderAlertBanner(alertObj) {
    if (!alertObj) return '';
    var actionHtml = '';
    if (alertObj.actionType === 'water') {
      actionHtml = (
        '<button type="button" data-action="alert-quick-water" data-ml="200" class="hl-btn-gradient py-1 px-3" style="min-height:36px;font-size:12px;">' +
          D.iconSvg('droplets', 14) + '<span>+200 ml Water</span>' +
        '</button>'
      );
    } else if (alertObj.actionType === 'meal' && alertObj.mealType) {
      actionHtml = (
        '<button type="button" data-action="alert-log-meal" data-meal="' + D.escapeHtml(alertObj.mealType) + '" class="hl-btn-gradient py-1 px-3" style="min-height:36px;font-size:12px;">' +
          D.iconSvg('utensils', 14) + '<span>Log ' + D.escapeHtml(alertObj.mealType) + '</span>' +
        '</button>'
      );
    } else if (alertObj.actionType === 'sleep') {
      actionHtml = (
        '<button type="button" data-action="nav-page" data-page="sleep" data-dismiss-alert="1" class="hl-btn-gradient py-1 px-3" style="min-height:36px;font-size:12px;">' +
          D.iconSvg('bed', 14) + '<span>Log Sleep Now</span>' +
        '</button>'
      );
    }
    return (
      '<div class="hl-soft-box p-3 mb-3 d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-3 hl-fade-in" ' +
      'style="border-color:var(--hl-accent);max-width:100%;box-shadow:0 10px 24px -14px color-mix(in srgb, var(--hl-accent) 45%, transparent);">' +
        '<div class="d-flex align-items-start gap-2 min-w-0 flex-grow-1">' +
          '<span class="rounded-3 d-flex align-items-center justify-content-center text-white flex-shrink-0 mt-1" style="width:36px;height:36px;background:var(--hl-gradient);">' +
            D.iconSvg('bellRing', 18) +
          '</span>' +
          '<div class="min-w-0 flex-grow-1">' +
            '<div class="fw-bold" style="font-size:0.875rem;line-height:1.38;color:var(--hl-primary);overflow-wrap:anywhere;">' + D.escapeHtml(alertObj.title) + '</div>' +
            '<div class="text-muted-hl tabular-nums mt-1" style="font-size:12px;line-height:1.35;overflow-wrap:anywhere;">Triggered at ' + D.escapeHtml(alertObj.timeLabel || '') + ' · ' + D.escapeHtml(alertObj.scheduleLabel || '') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="d-flex flex-wrap align-items-center justify-content-end gap-2 flex-shrink-0">' +
          actionHtml +
          '<button type="button" data-action="dismiss-reminder-alert" class="hl-btn-outline py-1 px-3" style="min-height:36px;font-size:12px;background:var(--hl-surface);">Dismiss</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderBiometricModal(mode, opts) {
    opts = opts || {};
    var isSetup = mode === 'setup';
    var known = Array.isArray(opts.knownPinUsers) ? opts.knownPinUsers : [];
    return (
      '<div class="hl-backdrop-modal" id="hl-biometric-backdrop">' +
        '<div role="dialog" aria-modal="true" class="hl-modal-panel p-4 d-flex flex-column gap-3" style="max-width:27rem;">' +
          '<div class="d-flex align-items-start justify-content-between gap-2">' +
            '<div class="d-flex align-items-center gap-3">' +
              '<div class="rounded-4 d-flex align-items-center justify-content-center text-white flex-shrink-0" style="width:42px;height:42px;background:var(--hl-gradient);">' +
                D.iconSvg('fingerprint', 20) +
              '</div>' +
              '<div>' +
                '<h3 class="font-display fw-bold mb-0" style="font-size:1.05rem;">' + (isSetup ? 'Set Device Biometric PIN Passkey' : 'Biometric / Quick-Unlock Passkey') + '</h3>' +
                '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">' + (isSetup ? 'Create a 4–6 digit Device PIN passkey that works everywhere (including embedded preview).' : 'Enter your email and 4–6 digit Biometric PIN Passkey to sign in instantly.') + '</p>' +
              '</div>' +
            '</div>' +
            '<button type="button" data-action="close-biometric-modal" aria-label="Close biometric dialog" class="hl-icon-btn flex-shrink-0">' + D.iconSvg('x', 16) + '</button>' +
          '</div>' +
          (opts.note ? '<div class="hl-soft-box p-2 p-sm-3" style="font-size:12px;">' + D.escapeHtml(opts.note) + '</div>' : '') +
          '<form id="hl-biometric-pin-form" data-mode="' + (isSetup ? 'setup' : 'login') + '" class="d-flex flex-column gap-3">' +
            (!isSetup
              ? '<div>' +
                  '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Account Email *</label>' +
                  '<input type="email" id="bio-pin-email" required value="' + D.escapeHtml(opts.email || '') + '" placeholder="you@example.com" class="form-control hl-input"/>' +
                  (known.length > 0
                    ? '<div class="d-flex flex-wrap gap-1 mt-2">' +
                        known.map(function (k) {
                          return '<button type="button" data-action="pick-bio-email" data-email="' + D.escapeHtml(k.email) + '" class="hl-btn-outline py-1 px-2" style="min-height:30px;font-size:11px;">' + D.escapeHtml(k.email) + '</button>';
                        }).join('') +
                      '</div>'
                    : '') +
                '</div>'
              : '<div>' +
                  '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Passkey Label</label>' +
                  '<input type="text" id="bio-pin-label" value="' + D.escapeHtml(opts.deviceName || 'My Device Biometric PIN') + '" placeholder="My Phone / Browser" class="form-control hl-input"/>' +
                '</div>') +
            '<div>' +
              '<label class="form-label fw-semibold mb-1" style="font-size:12px;">4 to 6 Digit Passkey PIN *</label>' +
              '<input type="password" inputmode="numeric" pattern="[0-9]{4,6}" minlength="4" maxlength="6" id="bio-pin-code" required placeholder="••••••" class="form-control hl-input font-mono text-center fw-bold" style="letter-spacing:0.35em;font-size:1.1rem;"/>' +
            '</div>' +
            '<div class="d-flex justify-content-end gap-2 pt-1">' +
              '<button type="button" data-action="close-biometric-modal" class="hl-btn-outline" style="min-height:40px;font-size:12px;">Cancel</button>' +
              '<button type="submit" class="hl-btn-gradient" style="min-height:40px;font-size:12px;">' + D.iconSvg('fingerprint', 15) + '<span>' + (isSetup ? 'Save Biometric PIN' : 'Unlock & Sign In') + '</span></button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>'
    );
  }

  function renderAppLockView(state) {
    var user = state.user;
    if (!user) return '';
    var passkeys = state.passkeys || [];
    var hasPin = passkeys.some(function (p) { return p.kind === 'pin'; });
    var hasWebAuthn = passkeys.some(function (p) { return (p.kind || 'webauthn') === 'webauthn'; });
    var avatar = user.profile_picture || D.getDefaultAvatar(user.gender, user.theme_preset);
    var firstName = String(user.full_name || '').split(' ')[0] || user.full_name;
    var showPwFallback = Boolean(state.appLockPasswordMode) || (!hasPin && !hasWebAuthn);

    return (
      '<div class="hl-dashboard-bg min-vh-100 d-flex align-items-center justify-content-center p-3 p-sm-4">' +
        '<div class="hl-card p-4 p-sm-5 d-flex flex-column gap-4 w-100" style="max-width:27.5rem;">' +
          '<div class="d-flex align-items-center justify-content-between gap-2">' +
            '<div class="d-flex align-items-center gap-2 font-display fw-bolder text-nowrap" style="font-size:1.125rem;color:var(--hl-text);">' +
              C.brandMark(32) +
              '<span>Healthy Life</span>' +
            '</div>' +
            '<span class="hl-soft-box d-inline-flex align-items-center gap-1 px-2 py-1 fw-semibold" style="font-size:11px;color:var(--hl-accent);">' +
              D.iconSvg('shieldCheck', 13) +
              '<span>30m Session</span>' +
            '</span>' +
          '</div>' +

          '<div class="d-flex align-items-center gap-3 hl-soft-box p-3">' +
            '<img src="' + D.escapeHtml(avatar) + '" alt="' + D.escapeHtml(user.full_name) + '" referrerpolicy="no-referrer" ' +
            'class="rounded-4 object-fit-cover border flex-shrink-0" style="width:52px;height:52px;border-color:var(--hl-border);"/>' +
            '<div class="min-w-0">' +
              '<div class="fw-bold text-truncate" style="font-size:1rem;">Welcome back, ' + D.escapeHtml(firstName) + '</div>' +
              '<div class="text-muted-hl text-truncate" style="font-size:12px;">' + D.escapeHtml(user.email) + '</div>' +
            '</div>' +
          '</div>' +

          '<div class="d-flex flex-column gap-2">' +
            '<button type="button" data-action="app-unlock-webauthn" ' + (state.busy ? 'disabled ' : '') + 'class="hl-btn-gradient w-100">' +
              D.iconSvg('fingerprint', 18) +
              '<span>' + (state.busy ? 'Verifying...' : (hasWebAuthn ? 'Unlock with Fingerprint / Face ID' : 'Enable & Unlock with Fingerprint / Face ID')) + '</span>' +
            '</button>' +
          '</div>' +

          (hasPin && !showPwFallback
            ? '<form id="app-unlock-pin-form" class="d-flex flex-column gap-2 pt-2 hl-divider-top">' +
                '<label class="form-label fw-semibold mb-0" style="font-size:12px;">Or Unlock with 4–6 Digit Biometric PIN</label>' +
                '<div class="d-flex gap-2">' +
                  '<input type="password" inputmode="numeric" pattern="[0-9]{4,6}" minlength="4" maxlength="6" id="app-unlock-pin-input" required autofocus placeholder="••••••" ' +
                  'class="form-control hl-input font-mono text-center fw-bold" style="letter-spacing:0.35em;font-size:1.1rem;"/>' +
                  '<button type="submit" ' + (state.busy ? 'disabled ' : '') + 'class="hl-btn-outline flex-shrink-0 px-3" style="min-height:46px;font-size:12px;">Unlock</button>' +
                '</div>' +
              '</form>'
            : '') +

          (showPwFallback
            ? '<form id="app-unlock-password-form" class="d-flex flex-column gap-2 pt-2 hl-divider-top">' +
                '<label class="form-label fw-semibold mb-0" style="font-size:12px;">' +
                  (!hasPin && !hasWebAuthn
                    ? 'Verify Password to Continue (you can also set up a Biometric PIN below)'
                    : 'Unlock with Account Password') +
                '</label>' +
                '<div class="d-flex gap-2">' +
                  '<input type="password" id="app-unlock-pw-input" required placeholder="Enter your password" class="form-control hl-input"/>' +
                  '<button type="submit" ' + (state.busy ? 'disabled ' : '') + 'class="hl-btn-outline flex-shrink-0 px-3" style="min-height:46px;font-size:12px;">Unlock</button>' +
                '</div>' +
              '</form>'
            : '') +

          '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 hl-divider-top" style="font-size:12px;">' +
            (hasPin
              ? '<button type="button" data-action="toggle-applock-pw" class="btn btn-link p-0 fw-semibold text-decoration-none" style="color:var(--hl-accent);font-size:12px;">' +
                  (showPwFallback ? 'Use Biometric PIN instead' : 'Use Password instead') +
                '</button>'
              : '<button type="button" data-action="open-biometric-pin-setup" class="btn btn-link p-0 fw-semibold text-decoration-none" style="color:var(--hl-accent);font-size:12px;">' +
                  '+ Set up 4–6 digit Biometric PIN' +
                '</button>') +
            '<button type="button" data-action="logout" class="btn btn-link p-0 fw-semibold text-decoration-none" style="color:#e11d48;font-size:12px;">' +
              'Sign out' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderWelcomeModal(user) {
    if (!user) return '';
    var isBlue = user.theme_preset === 'theme_a';
    var tz = user.timezone || 'Asia/Kolkata';
    var todayStr = D.formatDateInTz(new Date(), tz);
    var dayIndex = Math.abs(todayStr.split('').reduce(function (acc, ch) { return acc + ch.charCodeAt(0); }, 0)) % D.DAILY_MOTIVATIONS.length;
    var msg = D.DAILY_MOTIVATIONS[dayIndex];
    var readableDate = new Intl.DateTimeFormat('en-IN', {
      timeZone: tz,
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date());
    var firstName = String(user.full_name || '').split(' ')[0] || user.full_name;
    var heroImg = (D.THEME_IMAGES[user.theme_preset] || D.THEME_IMAGES.theme_b).hero;

    return (
      '<div class="hl-backdrop-modal" id="hl-welcome-backdrop">' +
        '<div role="dialog" aria-modal="true" class="hl-modal-panel overflow-hidden" style="max-width:32rem;">' +
          '<div class="position-relative w-100 overflow-hidden" style="height:160px;">' +
            '<img src="' + heroImg + '" alt="Healthy Life morning wellness" referrerpolicy="no-referrer" class="w-100 h-100 object-fit-cover"/>' +
            '<div class="position-absolute top-0 start-0 end-0 bottom-0" style="background:' + (isBlue ? 'linear-gradient(to top, rgba(8,21,44,0.88), rgba(15,41,66,0.36), transparent)' : 'linear-gradient(to top, rgba(46,11,29,0.88), rgba(74,21,49,0.34), transparent)') + ';"></div>' +
            '<div class="position-absolute bottom-0 start-0 end-0 p-3 p-sm-4 text-white">' +
              '<div class="d-flex align-items-center gap-2 fw-medium" style="font-size:12px;color:rgba(255,255,255,0.88);">' +
                D.iconSvg('sun', 14) +
                '<span>' + D.escapeHtml(readableDate) + '</span>' +
              '</div>' +
              '<h2 class="fw-bold mb-0 mt-1" style="font-size:clamp(1.25rem,2.4vw,1.5rem);">Good Morning, ' + D.escapeHtml(firstName) + '!</h2>' +
            '</div>' +
          '</div>' +
          '<div class="p-3 p-sm-4 d-flex flex-column gap-3">' +
            '<p class="fw-semibold mb-0" style="color:var(--hl-accent);font-size:1rem;">Today is another opportunity to become healthier and stronger.</p>' +
            '<p class="mb-0" style="font-size:0.875rem;line-height:1.55;">' + D.escapeHtml(msg.quote) + '</p>' +
            '<p class="text-muted-hl mb-0" style="font-size:0.875rem;line-height:1.55;">' + D.escapeHtml(msg.reminder) + '</p>' +
            '<div class="hl-soft-box p-3" style="font-size:0.875rem;">' +
              '<div class="d-flex align-items-center gap-2 fw-semibold mb-1" style="color:var(--hl-primary);">' +
                D.iconSvg('heart', 16) +
                '<span>For You &amp; Your Family</span>' +
              '</div>' +
              '<p class="mb-0">' + D.escapeHtml(msg.familyNote) + '</p>' +
            '</div>' +
            '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2">' +
              '<span class="d-inline-flex align-items-center gap-1 text-muted-hl fw-medium" style="font-size:12px;">' +
                '<span style="color:var(--hl-secondary);">' + D.iconSvg('sparkles', 14) + '</span>' +
                '<span>' + D.escapeHtml(msg.goalTip) + '</span>' +
              '</span>' +
              '<button type="button" data-action="ack-welcome" class="hl-btn-gradient">' +
                D.iconSvg('check', 16) +
                '<span>Let\'s Start Today</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderAndroidModal(appUrl, pwa) {
    var cleanUrl = String(appUrl || D.SHARED_PUBLIC_URL).trim() || D.SHARED_PUBLIC_URL;
    var pwabuilderUrl = 'https://www.pwabuilder.com/reportcard?site=' + encodeURIComponent(cleanUrl);
    var bubblewrapCmd = 'npx @bubblewrap/cli init --manifest=' + cleanUrl.replace(/\/$/, '') + '/manifest.webmanifest && npx @bubblewrap/cli build';

    return (
      '<div class="hl-backdrop-modal" id="hl-android-backdrop">' +
        '<div role="dialog" aria-modal="true" aria-label="Download Healthy Life Android App and APK" class="hl-modal-panel p-4 d-flex flex-column gap-4" id="hl-android-panel">' +
          '<div class="d-flex align-items-start justify-content-between gap-3">' +
            '<div class="d-flex align-items-center gap-3">' +
              '<div class="rounded-4 d-flex align-items-center justify-content-center text-white flex-shrink-0" style="width:44px;height:44px;background:var(--hl-gradient);">' +
                D.iconSvg('smartphone', 20) +
              '</div>' +
              '<div>' +
                '<h3 class="font-display fw-bolder mb-0" style="font-size:1.125rem;">Android App &amp; APK Download</h3>' +
                '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Install Healthy Life on Android or generate an installable .apk package.</p>' +
              '</div>' +
            '</div>' +
            '<button type="button" data-action="close-android-modal" aria-label="Close Android download dialog" class="hl-icon-btn flex-shrink-0">' +
              D.iconSvg('x', 16) +
            '</button>' +
          '</div>' +

          '<div class="hl-surface-box p-3 d-flex flex-column gap-2">' +
            '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
              '<label class="fw-bold mb-0" style="font-size:12px;">App URL for APK Packaging</label>' +
              '<button type="button" data-action="use-shared-url" class="btn btn-link p-0 fw-semibold text-decoration-none" style="color:var(--hl-accent);font-size:11px;">Use Public Shared URL</button>' +
            '</div>' +
            '<input type="url" id="android-target-url" value="' + D.escapeHtml(cleanUrl) + '" class="form-control hl-input hl-input-sm font-mono" style="background-color:var(--hl-surface);font-size:12px;"/>' +
          '</div>' +

          '<div class="d-flex flex-column gap-3">' +
            '<div class="hl-soft-box p-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">' +
              '<div class="min-w-0">' +
                '<div class="fw-bold" style="font-size:0.875rem;">1. Generate Signed .APK (Cloud Packager)</div>' +
                '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Opens PWABuilder with your app URL ready to download an installable Android .apk.</p>' +
              '</div>' +
              '<a id="android-pwabuilder-link" href="' + D.escapeHtml(pwabuilderUrl) + '" target="_blank" rel="noopener noreferrer" class="hl-btn-gradient flex-shrink-0" style="min-height:42px;font-size:12px;">' +
                D.iconSvg('externalLink', 14) +
                '<span>Get .APK (PWABuilder)</span>' +
              '</a>' +
            '</div>' +

            '<div class="hl-muted-box p-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">' +
              '<div class="min-w-0">' +
                '<div class="fw-bold" style="font-size:0.875rem;">2. Download Android Studio Project (.zip)</div>' +
                '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Complete Gradle/Kotlin Android app with native AlarmManager background notifications (rings when app is closed), BootReceiver, launcher icon &amp; downloads.</p>' +
              '</div>' +
              '<button type="button" data-action="download-android-zip" class="hl-btn-outline flex-shrink-0" style="background-color:var(--hl-surface);min-height:42px;font-size:12px;">' +
                '<span style="color:var(--hl-secondary);">' + D.iconSvg('folderArchive', 16) + '</span>' +
                '<span>Download .ZIP</span>' +
              '</button>' +
            '</div>' +

            '<div class="hl-muted-box p-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">' +
              '<div class="min-w-0">' +
                '<div class="fw-bold" style="font-size:0.875rem;">3. Instant Phone Install (No APK File Needed)</div>' +
                '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">' +
                  (pwa && pwa.isInstalled
                    ? 'Healthy Life is already installed in standalone app mode.'
                    : pwa && pwa.isIOS
                    ? 'In Safari: tap Share → Add to Home Screen.'
                    : pwa && pwa.isInstallable
                    ? 'Your browser supports instant 1-tap home-screen installation.'
                    : 'Open in Android Chrome → tap ⋮ Menu → Install app / Add to Home screen.') +
                '</p>' +
              '</div>' +
              (pwa && pwa.isInstallable && !pwa.isInstalled
                ? '<button type="button" data-action="install-pwa" class="hl-btn-primary flex-shrink-0" style="min-height:42px;font-size:12px;">' +
                    D.iconSvg('download', 16) +
                    '<span>Install App Now</span>' +
                  '</button>'
                : '') +
            '</div>' +
          '</div>' +

          '<div class="hl-surface-box p-3 d-flex flex-column gap-2 min-w-0 overflow-hidden">' +
            '<div class="d-flex align-items-center justify-content-between gap-2 flex-wrap">' +
              '<span class="d-inline-flex align-items-center gap-1 fw-bold" style="font-size:12px;">' +
                '<span style="color:var(--hl-accent);">' + D.iconSvg('terminal', 14) + '</span>' +
                '<span>Bubblewrap CLI (.apk build command)</span>' +
              '</span>' +
              '<button type="button" data-action="copy-bubblewrap-cli" class="hl-btn-outline py-1 px-2" style="min-height:32px;font-size:11px;background-color:var(--hl-surface);">' +
                D.iconSvg('copy', 12) +
                '<span>Copy</span>' +
              '</button>' +
            '</div>' +
            '<pre id="android-bubblewrap-cmd" class="hl-surface-box p-2 mb-0 font-mono overflow-x-auto" style="background-color:var(--hl-surface);font-size:11px;max-width:100%;">' +
              D.escapeHtml(bubblewrapCmd) +
            '</pre>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // ── 1. DASHBOARD PAGE ──────────────────────────────────────────────────────
  function renderDashboardPage(state) {
    var user = state.user;
    var selectedDate = state.selectedDate;
    var s = state.summary || {
      date: selectedDate,
      completionPct: 0,
      waterMl: 0,
      waterGoalMl: Math.round((user.goals.waterLitres || 3) * 1000),
      exerciseMin: 0,
      exerciseGoalMin: user.goals.exerciseMinutes || 45,
      caloriesIn: 0,
      caloriesBurned: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      fibreG: 0,
      fruitServings: 0,
      vegServings: 0,
      sleepMin: 0,
      addedSugarG: 0,
      naturalSugarG: 0,
      sugarFreeDay: false,
      mealsStatus: { breakfast: false, lunch: false, dinner: false },
      habitsDone: 0,
      habitsTotal: 15,
      latestWeightKg: null,
      streakDays: 0,
      weeklyChallengeProgress: 0,
    };

    var tz = user.timezone || 'Asia/Kolkata';
    var readableDate = new Intl.DateTimeFormat('en-IN', {
      timeZone: tz,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(selectedDate + 'T12:00:00Z'));

    var hourInTz = Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(new Date()));
    var greeting = hourInTz < 12 ? 'Good morning' : hourInTz < 17 ? 'Good afternoon' : 'Good evening';
    var firstName = String(user.full_name || '').split(' ')[0] || user.full_name;
    var heroImg = (D.THEME_IMAGES[user.theme_preset] || D.THEME_IMAGES.theme_b).hero;
    var sleepHours = (s.sleepMin / 60).toFixed(1);

    var dayIndex = Math.abs(selectedDate.split('').reduce(function (acc, ch) { return acc + ch.charCodeAt(0); }, 0));
    var dailyMessage = D.DAILY_MOTIVATIONS[dayIndex % D.DAILY_MOTIVATIONS.length].quote;
    var currentMealIdea = D.HEALTHY_INDIAN_MEAL_IDEAS[state.mealIdeaIdx % D.HEALTHY_INDIAN_MEAL_IDEAS.length];
    var mealThumb = currentMealIdea.meal === 'Breakfast'
      ? (D.THEME_IMAGES[user.theme_preset] || D.THEME_IMAGES.theme_b).breakfast
      : (D.THEME_IMAGES[user.theme_preset] || D.THEME_IMAGES.theme_b).lunch;

    var macroTotal = Math.max(1, s.proteinG + s.carbsG + s.fatG);
    var proteinPct = Math.round((s.proteinG / macroTotal) * 100);
    var carbsPct = Math.round((s.carbsG / macroTotal) * 100);
    var fatPct = Math.max(0, 100 - proteinPct - carbsPct);
    var exercisePct = Math.min(100, Math.round((s.exerciseMin / Math.max(1, s.exerciseGoalMin)) * 100));
    var habitPct = s.habitsTotal > 0 ? Math.round((s.habitsDone / s.habitsTotal) * 100) : 0;
    var waterPct = Math.min(100, Math.round((s.waterMl / Math.max(1, s.waterGoalMl)) * 100));
    var trend = state.weeklyTrend && state.weeklyTrend.length ? state.weeklyTrend : [s];

    var isBlueHero = user.theme_preset === 'theme_a';
    var heroSvgAccent = isBlueHero ? '#7dd3fc' : '#fbcfe8';
    var heroLeafFill = isBlueHero ? 'rgba(125,211,252,0.22)' : 'rgba(251,207,232,0.2)';
    var cardPhotoScrim = isBlueHero
      ? 'linear-gradient(to top, rgba(8,21,44,0.88), rgba(15,41,66,0.36), rgba(0,0,0,0.08))'
      : 'linear-gradient(to top, rgba(46,11,29,0.88), rgba(74,21,49,0.34), rgba(0,0,0,0.08))';

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.dateRibbon(selectedDate, tz) +

        '<div class="row g-4 align-items-stretch">' +
          '<div class="col-12 col-lg-7 d-flex">' +
            '<div class="hl-hero-gradient w-100 rounded-4 p-3 p-sm-4 p-xl-5 d-flex flex-column justify-content-between gap-4" style="border-radius:1.5rem !important;">' +
              '<svg aria-hidden="true" viewBox="0 0 380 200" class="position-absolute top-0 end-0 h-100" style="width:min(360px,82%);opacity:0.22;pointer-events:none;">' +
                '<circle cx="315" cy="24" r="128" fill="none" stroke="#ffffff" stroke-width="1.4"/>' +
                '<circle cx="315" cy="24" r="92" fill="none" stroke="' + heroSvgAccent + '" stroke-width="1.4" stroke-dasharray="6 6"/>' +
                '<circle cx="315" cy="24" r="56" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-opacity="0.7"/>' +
                '<path d="M262 24 C290 -2, 326 -2, 346 24 C326 50, 290 50, 262 24 Z" fill="rgba(255,255,255,0.22)"/>' +
                '<path d="M284 78 C306 54, 338 54, 356 78 C338 102, 306 102, 284 78 Z" fill="' + heroLeafFill + '"/>' +
                '<path d="M0 165 Q 95 112, 190 152 T 380 116" fill="none" stroke="#ffffff" stroke-width="1.4"/>' +
              '</svg>' +
              '<div class="position-relative d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 gap-sm-4" style="z-index:2;">' +
                '<div class="min-w-0">' +
                  '<p class="mb-0 fw-medium" style="font-size:12px;color:rgba(255,255,255,0.88);">' + D.escapeHtml(readableDate) + ' · ' + D.escapeHtml(tz) + '</p>' +
                  '<h2 class="mt-2 mb-0 fw-extrabold text-white text-balance" style="font-size:clamp(1.35rem,2.4vw,1.875rem);">' + greeting + ', ' + D.escapeHtml(firstName) + '</h2>' +
                  '<p class="mt-2 mb-0" style="font-size:0.875rem;color:rgba(255,255,255,0.92);max-width:34rem;">' + D.escapeHtml(dailyMessage) + '</p>' +
                  '<div class="mt-3 d-flex flex-wrap align-items-center gap-3 fw-semibold text-white" style="font-size:12px;">' +
                    '<span class="d-inline-flex align-items-center gap-1">' +
                      '<span style="color:#fde68a;">' + D.iconSvg('flame', 14) + '</span>' +
                      '<span class="tabular-nums">' + s.streakDays + '-day streak</span>' +
                    '</span>' +
                    '<span class="tabular-nums" style="color:rgba(255,255,255,0.88);">Weekly challenge: ' + s.weeklyChallengeProgress + '%</span>' +
                  '</div>' +
                '</div>' +
                '<div class="hl-hero-rings-panel d-flex flex-wrap align-items-center justify-content-center justify-content-sm-end gap-3 flex-shrink-0 rounded-4 px-3 py-3">' +
                  C.concentricRings({ waterPct: waterPct, exercisePct: exercisePct, habitsPct: habitPct, overallPct: s.completionPct, size: 124, inverted: true, theme: user.theme_preset }) +
                  '<div class="d-flex flex-column gap-1 fw-semibold tabular-nums text-white" style="font-size:11px;">' +
                    '<div class="d-flex align-items-center gap-2"><span class="rounded-circle flex-shrink-0" style="width:8px;height:8px;background:' + heroSvgAccent + ';"></span><span>Water ' + waterPct + '%</span></div>' +
                    '<div class="d-flex align-items-center gap-2"><span class="rounded-circle flex-shrink-0 bg-white" style="width:8px;height:8px;"></span><span>Move ' + exercisePct + '%</span></div>' +
                    '<div class="d-flex align-items-center gap-2"><span class="rounded-circle flex-shrink-0" style="width:8px;height:8px;background:' + (isBlueHero ? '#5eead4' : '#86efac') + ';"></span><span>Habits ' + habitPct + '%</span></div>' +
                  '</div>' +
                '</div>' +
              '</div>' +

              '<div class="position-relative pt-3" style="border-top:1px solid rgba(255,255,255,0.22);z-index:2;">' +
                '<div class="fw-semibold mb-2" style="font-size:12px;color:rgba(255,255,255,0.88);">One-Tap Quick Actions</div>' +
                '<div class="d-flex flex-wrap gap-2">' +
                  '<button type="button" data-action="quick-water" data-ml="200" class="hl-quick-btn-light">' + D.iconSvg('plus', 14) + '<span>200 ml Water</span></button>' +
                  '<button type="button" data-action="quick-water" data-ml="250" class="hl-quick-btn-glass">' + D.iconSvg('droplets', 14) + '<span>+250 ml</span></button>' +
                  '<button type="button" data-action="quick-water" data-ml="500" class="hl-quick-btn-glass">' + D.iconSvg('droplets', 14) + '<span>+500 ml</span></button>' +
                  '<button type="button" data-action="quick-walk" class="hl-quick-btn-glass">' + D.iconSvg('footprints', 14) + '<span>+15m Walk</span></button>' +
                  '<button type="button" data-action="nav-page" data-page="nutrition" class="hl-quick-btn-glass">' + D.iconSvg('utensils', 14) + '<span>Add Meal</span></button>' +
                  '<button type="button" data-action="nav-page" data-page="habits" class="hl-quick-btn-glass">' + D.iconSvg('checkCircle', 14) + '<span>Habits (' + s.habitsDone + '/' + s.habitsTotal + ')</span></button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-5 d-flex">' +
            '<div class="hl-card p-0 overflow-hidden w-100 position-relative" style="min-height:260px;background-color:var(--hl-surface-muted);">' +
              '<img src="' + heroImg + '" alt="Personalized fitness focus" referrerpolicy="no-referrer" class="w-100 h-100 object-fit-cover position-absolute top-0 start-0"/>' +
              '<div class="position-absolute top-0 start-0 end-0 bottom-0" style="background:' + cardPhotoScrim + ';"></div>' +
              '<svg aria-hidden="true" viewBox="0 0 280 90" class="position-absolute top-0 end-0" style="width:180px;opacity:0.2;pointer-events:none;">' +
                '<circle cx="240" cy="18" r="62" fill="none" stroke="' + heroSvgAccent + '" stroke-width="1.2" stroke-dasharray="4 4"/>' +
              '</svg>' +
              '<div class="position-relative h-100 p-3 p-sm-4 d-flex flex-wrap align-items-end justify-content-between gap-3 text-white" style="z-index:2;">' +
                '<div class="min-w-0 flex-grow-1">' +
                  '<div class="fw-medium" style="font-size:12px;color:rgba(255,255,255,0.85);">Today\'s Movement Target</div>' +
                  '<div class="mt-1 hl-kpi-value">' + s.exerciseMin + ' / ' + s.exerciseGoalMin + ' min</div>' +
                  '<div class="mt-2 rounded-pill overflow-hidden" style="height:6px;max-width:200px;background:rgba(255,255,255,0.25);">' +
                    '<div class="h-100 rounded-pill bg-white" style="width:' + exercisePct + '%;transition:width 0.5s;"></div>' +
                  '</div>' +
                  '<div class="mt-2 tabular-nums" style="font-size:12px;color:rgba(255,255,255,0.88);">' + s.caloriesBurned + ' kcal est. burned · ' + exercisePct + '% of target</div>' +
                '</div>' +
                '<button type="button" data-action="nav-page" data-page="exercise" class="hl-quick-btn-light flex-shrink-0">Start Session</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // 4 KPI Cards
        '<div class="row g-3">' +
          '<div class="col-12 col-sm-6 col-xl-3">' +
            '<button type="button" data-action="nav-page" data-page="water" class="hl-card hl-card-hover w-100 text-start position-relative overflow-hidden border" style="color:var(--hl-text);">' +
              '<svg aria-hidden="true" viewBox="0 0 220 48" class="position-absolute bottom-0 start-0 w-100" style="height:48px;opacity:0.15;pointer-events:none;"><path d="M0 24 Q 55 4, 110 24 T 220 24 L 220 48 L 0 48 Z" fill="var(--hl-accent)"/><path d="M0 32 Q 65 16, 130 32 T 220 28 L 220 48 L 0 48 Z" fill="var(--hl-secondary)" opacity="0.5"/></svg>' +
              '<div class="position-relative" style="z-index:2;">' +
                '<div class="d-flex align-items-center justify-content-between gap-2">' +
                  '<span class="text-muted-hl fw-semibold text-truncate" style="font-size:12px;">Water Consumption</span>' +
                  '<span class="hl-soft-box border-0 d-flex align-items-center justify-content-center flex-shrink-0" style="width:34px;height:34px;color:var(--hl-accent);">' + D.iconSvg('droplets', 16) + '</span>' +
                '</div>' +
                '<div class="mt-2 hl-kpi-value">' + (s.waterMl / 1000).toFixed(2) + ' <span class="opacity-75 fw-medium" style="font-size:0.875rem;">/ ' + user.goals.waterLitres + ' L</span></div>' +
                '<div class="hl-progress-track mt-3"><div class="hl-progress-fill" style="width:' + waterPct + '%;background:var(--hl-gradient);"></div></div>' +
                '<div class="mt-2 d-flex align-items-center justify-content-between gap-2 text-muted-hl tabular-nums" style="font-size:12px;"><span>Remaining: ' + Math.max(0, s.waterGoalMl - s.waterMl) + ' ml</span><span class="hl-kpi-arrow">' + D.iconSvg('chevronRight', 14) + '</span></div>' +
              '</div>' +
            '</button>' +
          '</div>' +

          '<div class="col-12 col-sm-6 col-xl-3">' +
            '<button type="button" data-action="nav-page" data-page="nutrition" class="hl-card hl-card-hover w-100 text-start position-relative overflow-hidden border" style="color:var(--hl-text);">' +
              '<svg aria-hidden="true" viewBox="0 0 220 48" class="position-absolute bottom-0 start-0 w-100" style="height:48px;opacity:0.15;pointer-events:none;"><path d="M0 28 Q 60 8, 120 26 T 220 18 L 220 48 L 0 48 Z" fill="var(--hl-secondary)"/><path d="M0 36 Q 70 20, 140 34 T 220 28 L 220 48 L 0 48 Z" fill="var(--hl-accent)" opacity="0.45"/></svg>' +
              '<div class="position-relative" style="z-index:2;">' +
                '<div class="d-flex align-items-center justify-content-between gap-2">' +
                  '<span class="text-muted-hl fw-semibold text-truncate" style="font-size:12px;">Protein Intake</span>' +
                  '<span class="hl-soft-box border-0 d-flex align-items-center justify-content-center flex-shrink-0" style="width:34px;height:34px;color:var(--hl-secondary);">' + D.iconSvg('utensils', 16) + '</span>' +
                '</div>' +
                '<div class="mt-2 hl-kpi-value">' + s.proteinG + 'g <span class="opacity-75 fw-medium" style="font-size:0.875rem;">/ ' + user.goals.proteinGrams + 'g</span></div>' +
                '<div class="hl-progress-track mt-3"><div class="hl-progress-fill" style="width:' + Math.min(100, (s.proteinG / Math.max(1, user.goals.proteinGrams)) * 100) + '%;background:var(--hl-gradient);"></div></div>' +
                '<div class="mt-2 d-flex align-items-center justify-content-between gap-2 text-muted-hl tabular-nums" style="font-size:12px;"><span class="text-truncate">Est. energy: ' + s.caloriesIn + ' / ' + user.goals.caloriesTarget + ' kcal</span><span class="hl-kpi-arrow flex-shrink-0">' + D.iconSvg('chevronRight', 14) + '</span></div>' +
              '</div>' +
            '</button>' +
          '</div>' +

          '<div class="col-12 col-sm-6 col-xl-3">' +
            '<button type="button" data-action="nav-page" data-page="nutrition" class="hl-card hl-card-hover w-100 text-start position-relative overflow-hidden border" style="color:var(--hl-text);">' +
              '<svg aria-hidden="true" viewBox="0 0 220 48" class="position-absolute bottom-0 start-0 w-100" style="height:48px;opacity:0.15;pointer-events:none;"><path d="M0 20 Q 50 36, 110 18 T 220 26 L 220 48 L 0 48 Z" fill="#10b981"/><path d="M0 32 Q 70 18, 140 32 T 220 34 L 220 48 L 0 48 Z" fill="#f59e0b" opacity="0.45"/></svg>' +
              '<div class="position-relative" style="z-index:2;">' +
                '<div class="d-flex align-items-center justify-content-between gap-2">' +
                  '<span class="text-muted-hl fw-semibold text-truncate" style="font-size:12px;">Fruits &amp; Vegetables</span>' +
                  '<span class="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0" style="width:34px;height:34px;background:rgba(16,185,129,0.12);color:#059669;">' + D.iconSvg('salad', 16) + '</span>' +
                '</div>' +
                '<div class="mt-2 hl-kpi-value">' + s.fruitServings + 'F · ' + s.vegServings + 'V <span class="opacity-75 fw-medium" style="font-size:12px;">/ ' + user.goals.fruitServings + 'F · ' + user.goals.vegServings + 'V</span></div>' +
                '<div class="row g-2 mt-2">' +
                  '<div class="col-6"><div class="hl-progress-track"><div class="hl-progress-fill" style="width:' + Math.min(100, (s.fruitServings / Math.max(1, user.goals.fruitServings)) * 100) + '%;background:#f59e0b;"></div></div></div>' +
                  '<div class="col-6"><div class="hl-progress-track"><div class="hl-progress-fill" style="width:' + Math.min(100, (s.vegServings / Math.max(1, user.goals.vegServings)) * 100) + '%;background:#059669;"></div></div></div>' +
                '</div>' +
                '<div class="mt-2 d-flex align-items-center justify-content-between gap-2 text-muted-hl" style="font-size:12px;"><span class="d-inline-flex align-items-center gap-1">' + D.iconSvg('apple', 14) + '<span>Fibre: <strong class="tabular-nums">' + s.fibreG + 'g</strong></span></span><span class="hl-kpi-arrow">' + D.iconSvg('chevronRight', 14) + '</span></div>' +
              '</div>' +
            '</button>' +
          '</div>' +

          '<div class="col-12 col-sm-6 col-xl-3">' +
            '<button type="button" data-action="nav-page" data-page="sleep" class="hl-card hl-card-hover w-100 text-start position-relative overflow-hidden border" style="color:var(--hl-text);">' +
              '<svg aria-hidden="true" viewBox="0 0 220 48" class="position-absolute bottom-0 start-0 w-100" style="height:48px;opacity:0.15;pointer-events:none;"><path d="M0 24 Q 70 40, 140 16 T 220 24 L 220 48 L 0 48 Z" fill="var(--hl-primary)"/><path d="M0 32 Q 60 18, 125 34 T 220 30 L 220 48 L 0 48 Z" fill="var(--hl-secondary)" opacity="0.45"/></svg>' +
              '<div class="position-relative" style="z-index:2;">' +
                '<div class="d-flex align-items-center justify-content-between gap-2">' +
                  '<span class="text-muted-hl fw-semibold text-truncate" style="font-size:12px;">Sleep &amp; Sugar Control</span>' +
                  '<span class="hl-soft-box border-0 d-flex align-items-center justify-content-center flex-shrink-0" style="width:34px;height:34px;color:var(--hl-accent);">' + D.iconSvg('bed', 16) + '</span>' +
                '</div>' +
                '<div class="mt-2 hl-kpi-value">' + sleepHours + 'h <span class="opacity-75 fw-medium" style="font-size:0.875rem;">/ ' + user.goals.sleepHours + 'h</span></div>' +
                '<div class="hl-progress-track mt-3"><div class="hl-progress-fill" style="width:' + Math.min(100, (s.sleepMin / Math.max(1, user.goals.sleepHours * 60)) * 100) + '%;background:var(--hl-accent);"></div></div>' +
                '<div class="mt-2 d-flex flex-wrap align-items-center justify-content-between gap-2 text-muted-hl" style="font-size:12px;">' +
                  '<span class="d-inline-flex align-items-center gap-1">' + D.iconSvg('candyOff', 14) + '<span>Added sugar: <strong class="tabular-nums">' + s.addedSugarG + 'g</strong></span></span>' +
                  '<span class="fw-semibold" style="color:' + (s.addedSugarG <= user.goals.addedSugarLimitGrams ? '#16a34a' : '#d97706') + ';">' + (s.sugarFreeDay ? 'Sugar-Free' : 'Limit ' + user.goals.addedSugarLimitGrams + 'g') + '</span>' +
                '</div>' +
              '</div>' +
            '</button>' +
          '</div>' +
        '</div>' +

        // Middle 2-Column Analytical Row
        '<div class="row g-4">' +
          '<div class="col-12 col-lg-5">' +
            '<div class="hl-card h-100 d-flex flex-column justify-content-between gap-4">' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
                '<div class="min-w-0">' +
                  '<h3 class="fw-bold mb-0" style="font-size:1rem;">Nutrition &amp; Meal Status</h3>' +
                  '<p class="text-muted-hl mb-0" style="font-size:12px;">Estimated macro balance for ' + D.escapeHtml(selectedDate) + '</p>' +
                '</div>' +
                '<button type="button" data-action="nav-page" data-page="nutrition" class="btn btn-link p-0 fw-semibold text-decoration-none flex-shrink-0" style="color:var(--hl-accent);font-size:12px;">Open Nutrition</button>' +
              '</div>' +

              '<div class="d-flex flex-column flex-sm-row align-items-center gap-4">' +
                C.segmentedMacroRing({ carbsG: s.carbsG, proteinG: s.proteinG, fatG: s.fatG, calories: s.caloriesIn, size: 124, strokeWidth: 12 }) +
                '<div class="w-100 flex-grow-1 d-flex flex-column gap-3" style="font-size:12px;">' +
                  '<div><div class="d-flex justify-content-between fw-semibold mb-1"><span>Carbohydrates</span><span class="tabular-nums">' + s.carbsG + 'g (' + carbsPct + '%)</span></div><div class="hl-progress-track"><div class="hl-progress-fill" style="width:' + carbsPct + '%;background:#f59e0b;"></div></div></div>' +
                  '<div><div class="d-flex justify-content-between fw-semibold mb-1"><span>Protein</span><span class="tabular-nums">' + s.proteinG + 'g (' + proteinPct + '%)</span></div><div class="hl-progress-track"><div class="hl-progress-fill" style="width:' + proteinPct + '%;background:var(--hl-accent);"></div></div></div>' +
                  '<div><div class="d-flex justify-content-between fw-semibold mb-1"><span>Fats</span><span class="tabular-nums">' + s.fatG + 'g (' + fatPct + '%)</span></div><div class="hl-progress-track"><div class="hl-progress-fill" style="width:' + fatPct + '%;background:var(--hl-secondary);"></div></div></div>' +
                '</div>' +
              '</div>' +

              '<div class="row g-2 pt-3 hl-divider-top">' +
                [['Breakfast', s.mealsStatus.breakfast], ['Lunch', s.mealsStatus.lunch], ['Dinner', s.mealsStatus.dinner]].map(function (m) {
                  return (
                    '<div class="col-4">' +
                      '<button type="button" data-action="nav-page" data-page="nutrition" ' +
                      'class="w-100 p-2 rounded-4 border text-start hl-card-hover ' + (m[1] ? 'hl-soft-box' : 'hl-surface-box') + '" ' +
                      'style="min-height:58px;color:var(--hl-text);cursor:pointer;">' +
                        '<div class="fw-semibold text-truncate" style="font-size:12px;">' + m[0] + '</div>' +
                        '<div class="mt-1 fw-semibold" style="font-size:12px;color:' + (m[1] ? 'var(--hl-accent)' : 'var(--hl-text-muted)') + ';">' + (m[1] ? 'Logged' : 'Pending') + '</div>' +
                      '</button>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100 d-flex flex-column justify-content-between gap-4">' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
                '<div class="min-w-0">' +
                  '<h3 class="fw-bold mb-0" style="font-size:1rem;">7-Day Fitness Completion &amp; Habits</h3>' +
                  '<p class="text-muted-hl mb-0" style="font-size:12px;">Tap any day bar to inspect · Habits today: <strong class="tabular-nums">' + s.habitsDone + ' / ' + s.habitsTotal + '</strong> (' + habitPct + '%)</p>' +
                '</div>' +
                '<button type="button" data-action="nav-page" data-page="reports" class="btn btn-link p-0 fw-semibold text-decoration-none d-inline-flex align-items-center gap-1 flex-shrink-0" style="color:var(--hl-accent);font-size:12px;">' +
                  D.iconSvg('trophy', 14) +
                  '<span>Full Reports</span>' +
                '</button>' +
              '</div>' +

              '<div class="hl-7day-grid">' +
                trend.map(function (day) {
                  var dayDate = day.date || selectedDate;
                  var weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(new Date(dayDate + 'T12:00:00Z'));
                  var isSel = dayDate === selectedDate;
                  return (
                    '<button type="button" data-action="select-date" data-date="' + dayDate + '" title="' + dayDate + ': ' + day.completionPct + '% completion" ' +
                    'class="hl-7day-bar-col border-0 bg-transparent d-flex flex-column align-items-center h-100 justify-content-end gap-2 p-0">' +
                      '<span class="fw-semibold tabular-nums" style="font-size:11px;color:' + (isSel ? 'var(--hl-accent)' : 'var(--hl-text-muted)') + ';">' + day.completionPct + '%</span>' +
                      '<div class="hl-7day-bar-track w-100 flex-grow-1 rounded-3 d-flex align-items-end p-1 border" style="max-width:42px;background-color:var(--hl-surface-muted);border-color:' + (isSel ? 'var(--hl-soft-border)' : 'transparent') + ';">' +
                        '<div class="w-100 rounded-2" style="height:' + Math.max(8, day.completionPct) + '%;background:' + (isSel ? 'var(--hl-gradient)' : 'var(--hl-secondary)') + ';opacity:' + (isSel ? '1' : '0.68') + ';transition:height 0.45s;"></div>' +
                      '</div>' +
                      '<span style="font-size:12px;' + (isSel ? 'font-weight:700;text-decoration:underline;text-underline-offset:4px;' : '') + '">' + weekday + '</span>' +
                    '</button>'
                  );
                }).join('') +
              '</div>' +

              '<div>' +
                '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2" style="font-size:12px;">' +
                  '<span class="fw-semibold text-muted-hl">Daily Habit Checklist Progress</span>' +
                  '<button type="button" data-action="nav-page" data-page="habits" class="btn btn-link p-0 fw-semibold text-decoration-none" style="color:var(--hl-accent);font-size:12px;">Update Habits →</button>' +
                '</div>' +
                '<div class="hl-progress-track" style="height:10px;"><div class="hl-progress-fill" style="width:' + habitPct + '%;background:var(--hl-gradient);"></div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // Healthy Indian Meal Spotlight
        '<div class="hl-card hl-banner-mesh d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">' +
          '<div class="position-relative d-flex align-items-center gap-3 min-w-0" style="z-index:2;">' +
            '<img src="' + mealThumb + '" alt="' + D.escapeHtml(currentMealIdea.title) + '" referrerpolicy="no-referrer" class="rounded-4 object-fit-cover flex-shrink-0 border" style="width:72px;height:72px;border-color:var(--hl-border);"/>' +
            '<div class="min-w-0">' +
              '<div class="text-muted-hl fw-medium" style="font-size:12px;">Indian Meal Idea · ' + D.escapeHtml(currentMealIdea.meal) + ' · ' + D.escapeHtml(currentMealIdea.dietType) + '</div>' +
              '<h3 class="mt-1 mb-0 fw-bold text-balance" style="font-size:1rem;">' + D.escapeHtml(currentMealIdea.title) + '</h3>' +
              '<p class="mb-0 mt-1 text-muted-hl hl-line-clamp-2" style="font-size:0.84rem;">' + D.escapeHtml(currentMealIdea.description) + ' (' + D.escapeHtml(currentMealIdea.highlights) + ')</p>' +
            '</div>' +
          '</div>' +
          '<div class="position-relative d-flex flex-wrap align-items-center gap-2 flex-shrink-0 ms-md-auto" style="z-index:2;">' +
            '<button type="button" data-action="next-meal-idea" class="hl-btn-outline">' + D.iconSvg('refresh', 14) + '<span>Next Idea</span></button>' +
            '<button type="button" data-action="nav-page" data-page="nutrition" class="hl-btn-gradient">' + D.iconSvg('utensils', 14) + '<span>Log Meal</span></button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // ── 2. DAILY ACTIVITIES PAGE ───────────────────────────────────────────────
  function getFilteredActivities(state) {
    var items = state.activities || [];
    var mod = state.activitiesFilter || 'All';
    var q = String(state.activitiesQuery || '').trim().toLowerCase();
    return items.filter(function (item) {
      if (mod !== 'All' && item.module !== mod) return false;
      if (q) {
        return item.title.toLowerCase().indexOf(q) !== -1 || item.detail.toLowerCase().indexOf(q) !== -1;
      }
      return true;
    });
  }

  function renderActivitiesListHtml(state) {
    var filtered = getFilteredActivities(state);
    if (filtered.length === 0) {
      return C.emptyState({
        icon: D.iconSvg('activity', 24),
        title: 'No activities logged for this filter',
        description: 'Start logging water, workouts, nutritious Indian meals, sleep, or habits to build your daily timeline.',
        actionHtml: '<button type="button" data-action="nav-page" data-page="dashboard" class="hl-btn-gradient">Go to Dashboard</button>',
      });
    }
    var iconMap = { Water: 'droplets', Exercise: 'dumbbell', Nutrition: 'utensils', Sleep: 'bed', Habit: 'checkSquare' };
    return (
      '<div class="hl-card p-0 overflow-hidden">' +
        '<div class="hl-list-divide">' +
          filtered.map(function (item) {
            return (
              '<div class="d-flex align-items-center justify-content-between gap-3 px-3 px-sm-4 py-3">' +
                '<div class="d-flex align-items-center gap-3 min-w-0">' +
                  '<div class="hl-soft-box border-0 d-flex align-items-center justify-content-center flex-shrink-0" style="width:40px;height:40px;color:var(--hl-accent);">' +
                    D.iconSvg(iconMap[item.module] || 'checkSquare', 16) +
                  '</div>' +
                  '<div class="min-w-0">' +
                    '<div class="fw-bold text-truncate" style="font-size:0.875rem;">' + D.escapeHtml(item.title) + '</div>' +
                    '<div class="text-muted-hl text-truncate mt-1" style="font-size:12px;">' +
                      '<span class="font-mono tabular-nums">' + D.escapeHtml(item.time) + '</span> · ' + D.escapeHtml(item.module) + ' · ' + D.escapeHtml(item.detail) +
                    '</div>' +
                  '</div>' +
                '</div>' +
                '<button type="button" data-action="delete-activity" data-sheet="' + D.escapeHtml(item.sheet) + '" data-id="' + D.escapeHtml(item.id) + '" ' +
                'data-title="' + D.escapeHtml(item.title) + '" data-date="' + D.escapeHtml(item.date) + '" aria-label="Delete ' + D.escapeHtml(item.title) + '" class="hl-trash-btn flex-shrink-0">' +
                  D.iconSvg('trash', 16) +
                '</button>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  function renderDailyActivitiesPage(state) {
    var filtered = getFilteredActivities(state);
    var mod = state.activitiesFilter || 'All';
    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('activity', 24),
          title: 'Daily Activity Log · ' + state.selectedDate,
          subtitle: 'Unified chronological timeline of your hydration, workouts, meals, sleep, and completed habits.',
          metricLabel: 'Entries Shown',
          metricValue: filtered.length + ' records',
        }) +
        '<div class="hl-card">' +
          '<div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">' +
            '<div>' +
              '<h2 class="fw-bold mb-0" style="font-size:1.2rem;">Daily Activity Log · ' + D.escapeHtml(state.selectedDate) + '</h2>' +
              '<p class="text-muted-hl mb-0 mt-1" style="font-size:0.875rem;">Search, filter, and manage every record logged across all trackers.</p>' +
            '</div>' +
            '<div class="d-flex flex-wrap gap-2">' +
              ['All', 'Water', 'Exercise', 'Nutrition', 'Sleep', 'Habit'].map(function (tab) {
                return (
                  '<button type="button" data-action="filter-activities-mod" data-mod="' + tab + '" ' +
                  'class="' + (mod === tab ? 'hl-btn-gradient' : 'hl-btn-outline') + ' px-3 py-1" style="min-height:36px;font-size:12px;">' + tab + '</button>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="mt-3 position-relative">' +
            '<span class="position-absolute top-50 start-0 translate-middle-y ms-3 opacity-50">' + D.iconSvg('search', 16) + '</span>' +
            '<input type="text" id="activities-search" value="' + D.escapeHtml(state.activitiesQuery) + '" ' +
            'placeholder="Search logged water, workouts, meals, sleep, or habits..." class="form-control hl-input ps-5"/>' +
          '</div>' +
        '</div>' +
        '<div id="activities-list-container">' + renderActivitiesListHtml(state) + '</div>' +
      '</div>'
    );
  }

  // ── 3. WATER TRACKER PAGE ──────────────────────────────────────────────────
  function renderWaterTrackerPage(state) {
    var user = state.user;
    var allRecords = state.waterRecords || [];
    var records = allRecords.filter(function (r) { return r.date === state.selectedDate; });
    var totalMl = records.reduce(function (s, r) { return s + Number(r.amount_ml || 0); }, 0);
    var goalMl = Math.round((user.goals.waterLitres || 3) * 1000);
    var remainingMl = Math.max(0, goalMl - totalMl);
    var pct = Math.min(100, Math.round((totalMl / Math.max(1, goalMl)) * 100));

    var hourlyBuckets = new Array(17).fill(0);
    records.forEach(function (r) {
      var hr = Number(String(r.time || '08:00').split(':')[0]);
      if (hr >= 6 && hr <= 22) hourlyBuckets[hr - 6] += Number(r.amount_ml || 0);
    });
    var maxHourly = Math.max.apply(null, [500].concat(hourlyBuckets));

    var dailyMap = {};
    allRecords.forEach(function (r) {
      dailyMap[r.date] = (dailyMap[r.date] || 0) + Number(r.amount_ml || 0);
    });
    var recentDays = Object.keys(dailyMap).sort(function (a, b) { return b.localeCompare(a); }).slice(0, 7);

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('droplets', 24),
          title: 'Water & Hydration Tracker',
          subtitle: 'Track glasses, bottles, and hourly hydration rhythm for ' + state.selectedDate + '.',
          metricLabel: 'Today Hydration',
          metricValue: (totalMl / 1000).toFixed(2) + ' / ' + user.goals.waterLitres + ' L',
        }) +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-5">' +
            '<div class="hl-card h-100 d-flex flex-column justify-content-between gap-4">' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
                '<div class="min-w-0">' +
                  '<h2 class="fw-bold mb-0" style="font-size:1.2rem;">Hydration Progress</h2>' +
                  '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">' + D.escapeHtml(state.selectedDate) + ' · Target ' + user.goals.waterLitres + ' L</p>' +
                '</div>' +
                '<button type="button" data-action="nav-page" data-page="notifications" class="hl-btn-outline py-1 px-3 flex-shrink-0" style="min-height:36px;font-size:12px;background:transparent;">' +
                  '<span style="color:var(--hl-accent);">' + D.iconSvg('bell', 14) + '</span><span>Reminders</span>' +
                '</button>' +
              '</div>' +
              '<div class="d-flex flex-column flex-sm-row align-items-center gap-4">' +
                C.waterWaveVessel({ percent: pct, litresLabel: (totalMl / 1000).toFixed(2) + ' L', size: 148 }) +
                '<div class="w-100 flex-grow-1 row g-2">' +
                  '<div class="col-6 col-sm-12"><div class="hl-surface-box p-3"><div class="text-muted-hl" style="font-size:12px;">Total Consumed</div><div class="mt-1 fw-extrabold tabular-nums" style="font-size:1.125rem;">' + totalMl + ' ml</div></div></div>' +
                  '<div class="col-6 col-sm-12"><div class="hl-surface-box p-3"><div class="text-muted-hl" style="font-size:12px;">Remaining (' + Math.ceil(remainingMl / 200) + ' × 200ml cups)</div><div class="mt-1 fw-bold tabular-nums" style="font-size:1.125rem;color:var(--hl-secondary);">' + remainingMl + ' ml</div></div></div>' +
                '</div>' +
              '</div>' +
              '<form id="water-goal-form" class="pt-3 hl-divider-top d-flex flex-wrap align-items-end gap-2 gap-sm-3">' +
                '<div class="flex-grow-1" style="min-width:140px;">' +
                  '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Daily Water Goal (Litres)</label>' +
                  '<input type="number" id="water-goal-input" step="0.25" min="0.5" max="10" value="' + user.goals.waterLitres + '" class="form-control hl-input hl-input-sm tabular-nums"/>' +
                '</div>' +
                '<button type="submit" class="hl-btn-primary flex-shrink-0" style="min-height:40px;font-size:12px;">Update Target</button>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100 d-flex flex-column gap-4">' +
              '<div>' +
                '<h3 class="fw-bold mb-0" style="font-size:1rem;">Quick Add &amp; Custom Hydration</h3>' +
                '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Tap a preset glass size (every 30m reminder adds 200 ml in 1 tap) or record a custom amount.</p>' +
              '</div>' +
              '<div class="row g-2">' +
                [[100, 'Small sip'], [200, 'Cup (200 ml)'], [250, 'Glass'], [500, 'Bottle']].map(function (p) {
                  return (
                    '<div class="col-6 col-sm-3">' +
                      '<button type="button" data-action="add-water-preset" data-ml="' + p[0] + '" ' +
                      'class="hl-soft-box w-100 p-2 d-flex flex-column align-items-center justify-content-center gap-1 fw-bold" ' +
                      'style="min-height:58px;color:var(--hl-primary);cursor:pointer;">' +
                        '<span class="d-inline-flex align-items-center gap-1 tabular-nums" style="font-size:0.875rem;">' + D.iconSvg('plus', 14) + p[0] + ' ml</span>' +
                        '<span class="opacity-75 fw-medium" style="font-size:11px;">' + p[1] + '</span>' +
                      '</button>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
              '<form id="water-custom-form" class="row g-3">' +
                '<div class="col-12 col-sm-4">' +
                  '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Custom Amount (ml)</label>' +
                  '<input type="number" id="water-custom-ml" min="10" max="3000" value="' + D.escapeHtml(state.waterDraft.ml) + '" class="form-control hl-input tabular-nums"/>' +
                '</div>' +
                '<div class="col-12 col-sm-4">' +
                  '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Consumption Time</label>' +
                  '<input type="time" id="water-custom-time" value="' + D.escapeHtml(state.waterDraft.time || D.getCurrentHhmm(user.timezone)) + '" class="form-control hl-input tabular-nums"/>' +
                '</div>' +
                '<div class="col-12 col-sm-4">' +
                  '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Note (optional)</label>' +
                  '<input type="text" id="water-custom-notes" value="' + D.escapeHtml(state.waterDraft.notes) + '" placeholder="Morning warm water" class="form-control hl-input"/>' +
                '</div>' +
                '<div class="col-12">' +
                  '<button type="submit" id="water-custom-submit" class="hl-btn-gradient">Log Custom Water (' + D.escapeHtml(state.waterDraft.ml) + ' ml)</button>' +
                '</div>' +
              '</form>' +
              '<div class="pt-3 hl-divider-top">' +
                '<div class="fw-semibold text-muted-hl mb-2" style="font-size:12px;">Hourly Hydration Breakdown (06:00 – 22:00)</div>' +
                '<div class="hl-scroll-x-touch hl-scroll-hide pb-1">' +
                  '<div class="hl-hourly-grid">' +
                    hourlyBuckets.map(function (val, idx) {
                      var barH = val > 0 ? Math.max(14, Math.round((val / maxHourly) * 100)) : 5;
                      return (
                        '<div class="d-flex flex-column align-items-center h-100 justify-content-end gap-1">' +
                          '<div class="w-100 rounded-top-2" title="' + (idx + 6) + ':00 — ' + val + ' ml" ' +
                          'style="height:' + barH + '%;background:' + (val > 0 ? 'var(--hl-gradient)' : 'var(--hl-ring-track)') + ';transition:height 0.3s;"></div>' +
                          '<span class="tabular-nums opacity-75" style="font-size:9px;">' + (idx % 2 === 0 ? (idx + 6) : '') + '</span>' +
                        '</div>'
                      );
                    }).join('') +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100">' +
              '<h3 class="fw-bold mb-3" style="font-size:1rem;">Today\'s Water Entries</h3>' +
              (records.length === 0
                ? C.emptyState({
                    icon: D.iconSvg('droplets', 24),
                    title: 'No water logged today',
                    description: 'Tap +250 ml above to log your first glass of water for today.',
                    actionHtml: '<button type="button" data-action="add-water-preset" data-ml="250" class="hl-btn-gradient">Log 250 ml</button>',
                  })
                : '<div class="hl-list-divide">' +
                    records.map(function (r) {
                      return (
                        '<div class="py-3 d-flex align-items-center justify-content-between gap-3">' +
                          '<div class="min-w-0">' +
                            '<div class="fw-bold tabular-nums" style="font-size:0.875rem;">' + r.amount_ml + ' ml</div>' +
                            '<div class="text-muted-hl text-truncate" style="font-size:12px;"><span class="font-mono">' + D.escapeHtml(r.time) + '</span>' + (r.notes ? ' · ' + D.escapeHtml(r.notes) : '') + '</div>' +
                          '</div>' +
                          '<button type="button" data-action="delete-record" data-sheet="Water_Tracking" data-id="' + D.escapeHtml(r.id) + '" ' +
                          'data-msg="Remove ' + r.amount_ml + ' ml logged at ' + D.escapeHtml(r.time) + '?" aria-label="Delete water entry" class="hl-trash-btn flex-shrink-0">' +
                            D.iconSvg('trash', 16) +
                          '</button>' +
                        '</div>'
                      );
                    }).join('') +
                  '</div>') +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-5">' +
            '<div class="hl-card h-100">' +
              '<h3 class="fw-bold mb-3" style="font-size:1rem;">Recent Daily Totals</h3>' +
              (recentDays.length === 0
                ? '<p class="text-muted-hl mb-0" style="font-size:0.875rem;">Your multi-day hydration history will appear here once entries are recorded.</p>'
                : '<div class="d-flex flex-column gap-3">' +
                    recentDays.map(function (d) {
                      var ml = dailyMap[d];
                      return (
                        '<div class="d-flex align-items-center justify-content-between" style="font-size:0.875rem;">' +
                          '<span class="font-mono" style="font-size:12px;">' + D.escapeHtml(d) + '</span>' +
                          '<span class="fw-bold tabular-nums">' + (ml / 1000).toFixed(2) + ' L (' + ml + ' ml)</span>' +
                        '</div>'
                      );
                    }).join('') +
                  '</div>') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // ── 4. EXERCISE TRACKER PAGE ───────────────────────────────────────────────
  function renderExercisePage(state) {
    var user = state.user;
    var records = state.exerciseRecords || [];
    var tab = state.exerciseSummaryTab || 'daily';
    var draft = state.exerciseDraft;

    var autoDuration = D.computeDurationMinutes(draft.startTime, draft.endTime);
    var effectiveDuration = draft.durationOverride ? Number(draft.durationOverride) : autoDuration;
    var estCal = draft.caloriesInput ? Number(draft.caloriesInput) : D.estimateCalories(draft.category, effectiveDuration, draft.intensity);

    var anchor = new Date(state.selectedDate + 'T12:00:00Z');
    var windowDays = tab === 'daily' ? 1 : tab === 'weekly' ? 7 : 30;
    var minDate = new Date(anchor);
    minDate.setUTCDate(minDate.getUTCDate() - (windowDays - 1));
    var minIso = minDate.toISOString().slice(0, 10);

    var scopedRecords = records.filter(function (r) { return r.date >= minIso && r.date <= state.selectedDate; });
    var totalMin = scopedRecords.reduce(function (s, r) { return s + Number(r.duration_min || 0); }, 0);
    var totalCal = scopedRecords.reduce(function (s, r) { return s + Number(r.calories_est || 0); }, 0);
    var targetPct = Math.min(100, Math.round((totalMin / Math.max(1, user.goals.exerciseMinutes * windowDays)) * 100));

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('dumbbell', 24),
          title: 'Exercise & Movement Tracker',
          subtitle: 'Log workouts, yoga, walking, or strength training with estimated calorie burn for ' + state.selectedDate + '.',
          metricLabel: (tab === 'daily' ? 'Today' : tab === 'weekly' ? '7-Day' : '30-Day') + ' Total',
          metricValue: totalMin + ' min · ' + totalCal + ' kcal',
        }) +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100">' +
              '<h2 class="fw-bold mb-0" style="font-size:1.2rem;">Log Exercise &amp; Movement</h2>' +
              '<p class="text-muted-hl mb-3 mt-1" style="font-size:12px;">Choose a preset activity or log a custom workout for ' + D.escapeHtml(state.selectedDate) + '.</p>' +

              '<form id="exercise-log-form" class="d-flex flex-column gap-3">' +
                '<div class="d-flex flex-wrap gap-2">' +
                  D.EXERCISE_PRESETS.map(function (preset) {
                    var active = draft.category === preset;
                    return (
                      '<button type="button" data-action="exercise-preset" data-preset="' + D.escapeHtml(preset) + '" ' +
                      'class="' + (active ? 'hl-btn-gradient' : 'hl-btn-outline') + ' px-3 py-1" style="min-height:36px;font-size:12px;">' +
                        D.escapeHtml(preset) +
                      '</button>'
                    );
                  }).join('') +
                '</div>' +

                (draft.category === 'Custom exercise'
                  ? '<div>' +
                      '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Custom Activity Name *</label>' +
                      '<input type="text" id="exercise-custom-name" required value="' + D.escapeHtml(draft.customName) + '" ' +
                      'placeholder="Badminton / Swimming / Surya Namaskar" class="form-control hl-input"/>' +
                    '</div>'
                  : '') +

                '<div class="row g-2">' +
                  '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Start Time</label><input type="time" id="exercise-start" value="' + D.escapeHtml(draft.startTime) + '" class="form-control hl-input tabular-nums"/></div>' +
                  '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">End Time</label><input type="time" id="exercise-end" value="' + D.escapeHtml(draft.endTime) + '" class="form-control hl-input tabular-nums"/></div>' +
                  '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Duration (min)</label><input type="number" id="exercise-duration" min="1" max="600" placeholder="' + autoDuration + '" value="' + D.escapeHtml(draft.durationOverride) + '" class="form-control hl-input tabular-nums"/></div>' +
                  '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Est. Calories</label><input type="number" id="exercise-calories" min="0" max="4000" placeholder="' + estCal + '" value="' + D.escapeHtml(draft.caloriesInput) + '" class="form-control hl-input tabular-nums"/></div>' +
                '</div>' +

                '<div class="row g-3">' +
                  '<div class="col-12 col-sm-6">' +
                    '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Intensity</label>' +
                    '<div class="row g-2">' +
                      ['Low', 'Moderate', 'Vigorous'].map(function (lvl) {
                        var active = draft.intensity === lvl;
                        return (
                          '<div class="col-4"><button type="button" data-action="exercise-intensity" data-level="' + lvl + '" ' +
                          'class="w-100 ' + (active ? 'hl-btn-primary' : 'hl-btn-outline') + '" style="min-height:40px;font-size:12px;">' + lvl + '</button></div>'
                        );
                      }).join('') +
                    '</div>' +
                  '</div>' +
                  '<div class="col-12 col-sm-6">' +
                    '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Optional Notes</label>' +
                    '<input type="text" id="exercise-notes" value="' + D.escapeHtml(draft.notes) + '" placeholder="Felt energized, 4 km brisk pace" class="form-control hl-input"/>' +
                  '</div>' +
                '</div>' +

                '<div>' +
                  '<button type="submit" id="exercise-submit-btn" class="hl-btn-gradient">' +
                    D.iconSvg('plus', 16) +
                    '<span id="exercise-submit-label">Save Exercise (' + effectiveDuration + ' min · ~' + estCal + ' kcal)</span>' +
                  '</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-5">' +
            '<div class="hl-card h-100 d-flex flex-column justify-content-between gap-3">' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
                '<h3 class="fw-bold mb-0" style="font-size:1rem;">Exercise Summary</h3>' +
                '<div class="hl-muted-box p-1 d-flex align-items-center gap-1">' +
                  ['daily', 'weekly', 'monthly'].map(function (t) {
                    var active = tab === t;
                    return (
                      '<button type="button" data-action="exercise-tab" data-tab="' + t + '" ' +
                      'class="' + (active ? 'hl-btn-primary' : 'border-0 bg-transparent') + ' px-2 py-1 text-capitalize" ' +
                      'style="min-height:30px;font-size:12px;color:' + (active ? '#fff' : 'var(--hl-text)') + ';cursor:pointer;">' + t + '</button>'
                    );
                  }).join('') +
                '</div>' +
              '</div>' +
              '<div class="row g-3">' +
                '<div class="col-6"><div class="hl-soft-box p-3"><div class="text-muted-hl fw-medium" style="font-size:12px;">Total Duration</div><div class="mt-1 font-display fw-bolder tabular-nums" style="font-size:1.5rem;color:var(--hl-accent);">' + totalMin + ' min</div></div></div>' +
                '<div class="col-6"><div class="hl-surface-box p-3"><div class="text-muted-hl fw-medium" style="font-size:12px;">Est. Burned</div><div class="mt-1 font-display fw-bolder tabular-nums" style="font-size:1.5rem;color:var(--hl-secondary);">' + totalCal + ' kcal</div></div></div>' +
                '<div class="col-12"><div class="hl-surface-box p-3 d-flex flex-column gap-2">' +
                  '<div class="d-flex align-items-center justify-content-between">' +
                    '<div><div class="text-muted-hl" style="font-size:12px;">Sessions Logged</div><div class="fw-bold tabular-nums" style="font-size:1.1rem;">' + scopedRecords.length + ' workouts</div></div>' +
                    '<div class="text-end"><div class="text-muted-hl" style="font-size:12px;">Daily Target</div><div class="fw-bold tabular-nums" style="font-size:0.875rem;">' + user.goals.exerciseMinutes + ' min/day</div></div>' +
                  '</div>' +
                  '<div class="hl-progress-track"><div class="hl-progress-fill" style="width:' + targetPct + '%;background:var(--hl-gradient);"></div></div>' +
                '</div></div>' +
              '</div>' +
              '<p class="text-muted-hl mb-0" style="font-size:12px;">Calorie burn numbers are activity-based estimates for personal trend tracking.</p>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="hl-card">' +
          '<h3 class="fw-bold mb-3" style="font-size:1rem;">' + (tab === 'daily' ? 'Workouts on ' + D.escapeHtml(state.selectedDate) : tab === 'weekly' ? 'Past 7 Days Workouts' : 'Past 30 Days Workouts') + '</h3>' +
          (scopedRecords.length === 0
            ? C.emptyState({
                icon: D.iconSvg('dumbbell', 24),
                title: 'No workouts recorded in this range',
                description: 'Select an activity preset above and log your morning walk, yoga, or gym session.',
              })
            : '<div class="hl-list-divide">' +
                scopedRecords.map(function (r) {
                  return (
                    '<div class="py-3 d-flex align-items-center justify-content-between gap-3">' +
                      '<div class="min-w-0">' +
                        '<div class="fw-bold text-truncate" style="font-size:0.875rem;">' + D.escapeHtml(r.activity_name) + ' · <span class="tabular-nums">' + r.duration_min + ' min</span></div>' +
                        '<div class="text-muted-hl mt-1" style="font-size:12px;"><span class="font-mono">' + D.escapeHtml(r.date) + '</span> · ' + D.escapeHtml(r.start_time) + '–' + D.escapeHtml(r.end_time) + ' · ' + D.escapeHtml(r.intensity) + ' · ~' + r.calories_est + ' kcal' + (r.notes ? ' · ' + D.escapeHtml(r.notes) : '') + '</div>' +
                      '</div>' +
                      '<button type="button" data-action="delete-record" data-sheet="Exercise_Tracking" data-id="' + D.escapeHtml(r.id) + '" ' +
                      'data-msg="Remove ' + D.escapeHtml(r.activity_name) + ' (' + r.duration_min + ' min) on ' + D.escapeHtml(r.date) + '?" aria-label="Delete exercise" class="hl-trash-btn flex-shrink-0">' +
                        D.iconSvg('trash', 16) +
                      '</button>' +
                    '</div>'
                  );
                }).join('') +
              '</div>') +
        '</div>' +
      '</div>'
    );
  }

  // ── 5. FOOD & NUTRITION PAGE ───────────────────────────────────────────────
  function renderNutritionCatalogListHtml(state) {
    var q = String(state.nutritionSearch || '').trim().toLowerCase();
    var diet = state.nutritionDiet || 'All';
    var cat = state.nutritionCategory || 'All';
    var list = D.INDIAN_FOOD_CATALOG.filter(function (item) {
      if (diet !== 'All' && item.dietType !== diet) return false;
      if (cat !== 'All' && item.category !== cat) return false;
      if (q && item.name.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    if (list.length === 0) {
      return '<div class="py-4 text-center text-muted-hl" style="font-size:0.875rem;">No catalog foods match that filter.</div>';
    }
    return list.map(function (item) {
      return (
        '<div class="py-3 d-flex align-items-center justify-content-between gap-3">' +
          '<div class="min-w-0">' +
            '<div class="fw-bold text-truncate" style="font-size:0.875rem;">' + D.escapeHtml(item.name) + '</div>' +
            '<div class="text-muted-hl tabular-nums mt-1" style="font-size:12px;">' +
              D.escapeHtml(item.category) + ' · ' + D.escapeHtml(item.dietType) + ' · ~' + item.calories + ' kcal · ' + item.protein_g + 'g P · ' + item.fibre_g + 'g Fib' +
            '</div>' +
          '</div>' +
          '<button type="button" data-action="add-catalog-food" data-food-id="' + D.escapeHtml(item.id) + '" class="hl-btn-primary px-3 py-1 flex-shrink-0" style="min-height:36px;font-size:12px;background-color:var(--hl-accent);">+ Add</button>' +
        '</div>'
      );
    }).join('');
  }

  function renderNutritionPage(state) {
    var user = state.user;
    var records = (state.foodRecords || []).filter(function (r) { return r.date === state.selectedDate; });
    var activeMeal = state.activeMeal || 'Breakfast';
    var totals = records.reduce(function (acc, r) {
      acc.cal += Number(r.calories || 0);
      acc.pro += Number(r.protein_g || 0);
      acc.carb += Number(r.carbs_g || 0);
      acc.fat += Number(r.fat_g || 0);
      acc.fib += Number(r.fibre_g || 0);
      acc.fruit += Number(r.fruit_servings || 0);
      acc.veg += Number(r.veg_servings || 0);
      return acc;
    }, { cal: 0, pro: 0, carb: 0, fat: 0, fib: 0, fruit: 0, veg: 0 });
    var macroSum = totals.pro + totals.carb + totals.fat;
    var mealRows = records.filter(function (r) { return r.meal_type === activeMeal; });
    var cd = state.customFoodDraft;

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('utensils', 24),
          title: 'Food & Indian Nutrition',
          subtitle: 'Log balanced vegetarian & non-veg meals, macros, fruit, and vegetable servings for ' + state.selectedDate + '.',
          metricLabel: 'Estimated Today',
          metricValue: Math.round(totals.cal) + ' kcal · ' + totals.pro.toFixed(0) + 'g P',
        }) +

        '<div class="hl-card">' +
          '<div class="d-flex flex-wrap align-items-center justify-content-between gap-3">' +
            '<div>' +
              '<h2 class="fw-bold mb-0" style="font-size:1.2rem;">Food &amp; Indian Nutrition Tracker</h2>' +
              '<p class="text-muted-hl mb-0 mt-1 d-inline-flex align-items-center gap-1" style="font-size:12px;">' +
                D.iconSvg('info', 14) +
                '<span>Nutritional figures are standard dietary estimates for personal awareness, not medically verified clinical measurements.</span>' +
              '</p>' +
            '</div>' +
            '<button type="button" data-action="toggle-custom-food" class="hl-btn-gradient" style="min-height:40px;font-size:12px;">' +
              D.iconSvg('plus', 16) +
              '<span>' + (state.showCustomFoodForm ? 'Close Custom Form' : 'Add Custom Food') + '</span>' +
            '</button>' +
          '</div>' +

          '<div class="row g-2 mt-3 text-center">' +
            [
              ['Est. Calories', Math.round(totals.cal) + ' kcal', 'var(--hl-accent)'],
              ['Protein', totals.pro.toFixed(1) + ' g', 'var(--hl-accent)'],
              ['Carbs', totals.carb.toFixed(1) + ' g', '#d97706'],
              ['Fat', totals.fat.toFixed(1) + ' g', 'var(--hl-secondary)'],
              ['Fibre', totals.fib.toFixed(1) + ' g', '#10b981'],
              ['Fruit Servings', totals.fruit.toFixed(1), '#f59e0b'],
              ['Veg Servings', totals.veg.toFixed(1), '#059669'],
            ].map(function (k) {
              return (
                '<div class="col-6 col-sm-3 col-lg">' +
                  '<div class="hl-surface-box p-2">' +
                    '<div class="text-muted-hl" style="font-size:11px;">' + k[0] + '</div>' +
                    '<div class="mt-1 fw-extrabold tabular-nums" style="font-size:0.875rem;color:' + k[2] + ';">' + k[1] + '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +

          (macroSum > 0
            ? '<div class="mt-3">' +
                '<div class="d-flex justify-content-between text-muted-hl fw-semibold mb-1" style="font-size:11px;">' +
                  '<span>Macro Ratio Balance (Carbs · Protein · Fat)</span>' +
                  '<span class="tabular-nums">' + Math.round(totals.cal) + ' / ' + user.goals.caloriesTarget + ' kcal target</span>' +
                '</div>' +
                '<div class="hl-progress-track d-flex" style="height:10px;gap:2px;">' +
                  '<div style="width:' + ((totals.carb / macroSum) * 100) + '%;background:#f59e0b;height:100%;"></div>' +
                  '<div style="width:' + ((totals.pro / macroSum) * 100) + '%;background:var(--hl-accent);height:100%;"></div>' +
                  '<div style="width:' + ((totals.fat / macroSum) * 100) + '%;background:var(--hl-secondary);height:100%;"></div>' +
                '</div>' +
              '</div>'
            : '') +
        '</div>' +

        // Meal Tabs
        '<div class="d-flex flex-wrap gap-2">' +
          D.MEAL_SECTIONS.map(function (m) {
            var count = records.filter(function (r) { return r.meal_type === m; }).length;
            var active = activeMeal === m;
            return (
              '<button type="button" data-action="select-meal-tab" data-meal="' + D.escapeHtml(m) + '" ' +
              'class="' + (active ? 'hl-btn-gradient' : 'hl-btn-outline') + '" style="min-height:40px;font-size:12px;' + (!active ? 'background-color:var(--hl-surface);' : '') + '">' +
                D.escapeHtml(m) + ' (' + count + ')' +
              '</button>'
            );
          }).join('') +
        '</div>' +

        // Optional Custom Form
        (state.showCustomFoodForm
          ? '<div class="hl-card">' +
              '<h3 class="fw-bold mb-3" style="font-size:1rem;">Add Custom Food to ' + D.escapeHtml(activeMeal) + '</h3>' +
              '<form id="custom-food-form" class="row g-3">' +
                '<div class="col-12 col-sm-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Food Name *</label><input type="text" id="cf-name" required value="' + D.escapeHtml(cd.foodName) + '" placeholder="Homemade Millet Dosa / Chicken Salad" class="form-control hl-input hl-input-sm"/></div>' +
                '<div class="col-12 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Category</label><select id="cf-category" class="form-select hl-input hl-input-sm">' +
                  D.FOOD_CATEGORIES.map(function (c) { return '<option value="' + D.escapeHtml(c) + '" ' + (cd.category === c ? 'selected' : '') + '>' + D.escapeHtml(c) + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="col-12 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Diet Type</label><select id="cf-diet" class="form-select hl-input hl-input-sm">' +
                  ['Vegetarian', 'Non-Vegetarian', 'Vegan'].map(function (dt) { return '<option value="' + dt + '" ' + (cd.dietType === dt ? 'selected' : '') + '>' + dt + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="col-12 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Quantity &amp; Unit</label><div class="d-flex gap-2"><input type="number" id="cf-qty" step="0.5" min="0.1" value="' + D.escapeHtml(cd.quantity) + '" class="form-control hl-input hl-input-sm tabular-nums" style="width:80px;"/><input type="text" id="cf-unit" value="' + D.escapeHtml(cd.unit) + '" class="form-control hl-input hl-input-sm"/></div></div>' +
                '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Meal Time</label><input type="time" id="cf-time" value="' + D.escapeHtml(cd.mealTime) + '" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Calories (est.)</label><input type="number" id="cf-cal" min="0" value="' + D.escapeHtml(cd.calories) + '" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Protein (g)</label><input type="number" id="cf-pro" step="0.5" min="0" value="' + D.escapeHtml(cd.protein) + '" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Carbs (g)</label><input type="number" id="cf-carbs" step="0.5" min="0" value="' + D.escapeHtml(cd.carbs) + '" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Fat (g)</label><input type="number" id="cf-fat" step="0.5" min="0" value="' + D.escapeHtml(cd.fat) + '" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Fibre (g)</label><input type="number" id="cf-fibre" step="0.5" min="0" value="' + D.escapeHtml(cd.fibre) + '" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                '<div class="col-12 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Fruit / Veg Servings</label><div class="d-flex gap-2"><input type="number" id="cf-fruit" step="0.5" min="0" value="' + D.escapeHtml(cd.fruitServings) + '" placeholder="Fruit" class="form-control hl-input hl-input-sm tabular-nums"/><input type="number" id="cf-veg" step="0.5" min="0" value="' + D.escapeHtml(cd.vegServings) + '" placeholder="Veg" class="form-control hl-input hl-input-sm tabular-nums"/></div></div>' +
                '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Added Sugar (g)</label><input type="number" id="cf-added-sugar" step="0.5" min="0" value="' + D.escapeHtml(cd.addedSugar) + '" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Natural Sugar (g)</label><input type="number" id="cf-nat-sugar" step="0.5" min="0" value="' + D.escapeHtml(cd.naturalSugar) + '" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                '<div class="col-12 col-sm-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Sugar Source</label><select id="cf-sugar-src" class="form-select hl-input hl-input-sm">' +
                  [['none', 'None'], ['whole_fruit', 'Whole Fruit (Natural)'], ['added_sugar', 'Added Sugar'], ['sweet', 'Indian Sweet / Mithai'], ['soft_drink', 'Soft Drink / Soda']].map(function (opt) {
                    return '<option value="' + opt[0] + '" ' + (cd.sugarSource === opt[0] ? 'selected' : '') + '>' + opt[1] + '</option>';
                  }).join('') +
                '</select></div>' +
                '<div class="col-12 d-flex justify-content-end"><button type="submit" class="hl-btn-gradient">Save to ' + D.escapeHtml(activeMeal) + '</button></div>' +
              '</form>' +
            '</div>'
          : '') +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100 d-flex flex-column gap-3">' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
                '<h3 class="fw-bold mb-0" style="font-size:1rem;">Indian Vegetarian &amp; Non-Veg Catalog</h3>' +
                '<div class="d-flex flex-wrap gap-1">' +
                  ['All', 'Vegetarian', 'Non-Vegetarian', 'Vegan'].map(function (d) {
                    var active = (state.nutritionDiet || 'All') === d;
                    return (
                      '<button type="button" data-action="nutrition-diet" data-diet="' + d + '" ' +
                      'class="' + (active ? 'hl-btn-primary' : 'hl-btn-outline') + ' px-2 py-1" style="min-height:32px;font-size:11px;' + (!active ? 'background-color:var(--hl-canvas);' : '') + '">' + d + '</button>'
                    );
                  }).join('') +
                '</div>' +
              '</div>' +
              '<div class="row g-2">' +
                '<div class="col-12 col-sm-6 position-relative">' +
                  '<span class="position-absolute top-50 start-0 translate-middle-y ms-3 opacity-50">' + D.iconSvg('search', 16) + '</span>' +
                  '<input type="text" id="nutrition-search" value="' + D.escapeHtml(state.nutritionSearch) + '" placeholder="Search idli, paneer, chicken, papaya..." class="form-control hl-input hl-input-sm ps-5"/>' +
                '</div>' +
                '<div class="col-12 col-sm-6">' +
                  '<select id="nutrition-cat-select" class="form-select hl-input hl-input-sm">' +
                    '<option value="All">All 7 Food Categories</option>' +
                    D.FOOD_CATEGORIES.map(function (c) {
                      return '<option value="' + D.escapeHtml(c) + '" ' + (state.nutritionCategory === c ? 'selected' : '') + '>' + D.escapeHtml(c) + '</option>';
                    }).join('') +
                  '</select>' +
                '</div>' +
              '</div>' +
              '<div id="nutrition-catalog-list" class="hl-list-divide overflow-y-auto pe-1" style="max-height:440px;">' +
                renderNutritionCatalogListHtml(state) +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-5 d-flex flex-column gap-4">' +
            '<div class="hl-card">' +
              '<h3 class="fw-bold mb-3" style="font-size:1rem;">Logged in ' + D.escapeHtml(activeMeal) + '</h3>' +
              (mealRows.length === 0
                ? C.emptyState({
                    icon: D.iconSvg('utensils', 20),
                    title: 'No ' + activeMeal.toLowerCase() + ' logged yet',
                    description: 'Click + Add next to any Indian food item or create a custom entry.',
                  })
                : '<div class="hl-list-divide">' +
                    mealRows.map(function (r) {
                      return (
                        '<div class="py-3 d-flex align-items-center justify-content-between gap-2">' +
                          '<div class="min-w-0">' +
                            '<div class="fw-bold text-truncate" style="font-size:0.875rem;">' + D.escapeHtml(r.food_name) + '</div>' +
                            '<div class="text-muted-hl tabular-nums" style="font-size:12px;">' + D.escapeHtml(r.meal_time) + ' · ' + r.calories + ' kcal · ' + r.protein_g + 'g protein</div>' +
                          '</div>' +
                          '<button type="button" data-action="delete-record" data-sheet="Food_Tracking" data-id="' + D.escapeHtml(r.id) + '" ' +
                          'data-msg="Remove ' + D.escapeHtml(r.food_name) + ' from ' + D.escapeHtml(r.meal_type) + '?" aria-label="Delete food entry" class="hl-trash-btn">' +
                            D.iconSvg('trash', 16) +
                          '</button>' +
                        '</div>'
                      );
                    }).join('') +
                  '</div>') +
            '</div>' +

            '<div class="hl-card d-flex flex-column gap-3">' +
              '<h3 class="fw-bold mb-0" style="font-size:1rem;">Healthy Indian Meal Ideas</h3>' +
              '<div class="row g-2">' +
                '<div class="col-6"><div class="rounded-4 overflow-hidden border" style="border-color:var(--hl-border);"><img src="' + (D.THEME_IMAGES[user.theme_preset] || D.THEME_IMAGES.theme_b).breakfast + '" alt="Healthy Indian breakfast" referrerpolicy="no-referrer" class="w-100 object-fit-cover" style="height:96px;"/><div class="p-2 fw-semibold text-truncate" style="font-size:11px;">Idli, Sambar &amp; Fruit</div></div></div>' +
                '<div class="col-6"><div class="rounded-4 overflow-hidden border" style="border-color:var(--hl-border);"><img src="' + (D.THEME_IMAGES[user.theme_preset] || D.THEME_IMAGES.theme_b).lunch + '" alt="Balanced Indian thali" referrerpolicy="no-referrer" class="w-100 object-fit-cover" style="height:96px;"/><div class="p-2 fw-semibold text-truncate" style="font-size:11px;">Dal, Paneer &amp; Salad</div></div></div>' +
              '</div>' +
              '<div class="d-flex flex-column gap-2">' +
                D.HEALTHY_INDIAN_MEAL_IDEAS.slice(0, 4).map(function (idea) {
                  return (
                    '<div class="hl-surface-box p-3" style="font-size:12px;">' +
                      '<div class="fw-bold">' + D.escapeHtml(idea.meal) + ': ' + D.escapeHtml(idea.title) + '</div>' +
                      '<div class="text-muted-hl mt-1">' + D.escapeHtml(idea.description) + '</div>' +
                      '<div class="fw-semibold mt-1" style="color:var(--hl-secondary);">' + D.escapeHtml(idea.highlights) + '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // ── 6. SUGAR TRACKER PAGE ──────────────────────────────────────────────────
  function renderSugarTrackerPage(state) {
    var user = state.user;
    var foodRows = state.foodRecords || [];
    var todayRows = foodRows.filter(function (r) { return r.date === state.selectedDate; });
    var addedTotal = todayRows.reduce(function (s, r) { return s + Number(r.added_sugar_g || 0); }, 0);
    var naturalTotal = todayRows.reduce(function (s, r) { return s + Number(r.natural_sugar_g || 0); }, 0);
    var sweetsCount = todayRows.filter(function (r) { return r.sugar_source === 'sweet'; }).length;
    var sodaCount = todayRows.filter(function (r) { return r.sugar_source === 'soft_drink'; }).length;
    var limitG = user.goals.addedSugarLimitGrams || 25;
    var pctUsed = Math.min(100, Math.round((addedTotal / Math.max(1, limitG)) * 100));

    var sfRow = (state.dailyActivitiesRaw || []).find(function (r) { return r.type === 'sugar_free'; });
    var sfOn = Boolean(sfRow && (String(sfRow.completed) === 'true' || sfRow.completed === true));

    var anchor = new Date(state.selectedDate + 'T12:00:00Z');
    var weekDays = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(anchor);
      d.setUTCDate(d.getUTCDate() - i);
      var iso = d.toISOString().slice(0, 10);
      var dRows = foodRows.filter(function (r) { return r.date === iso; });
      weekDays.push({
        date: iso,
        added: dRows.reduce(function (s, r) { return s + Number(r.added_sugar_g || 0); }, 0),
      });
    }

    var sugarRows = todayRows.filter(function (r) {
      return Number(r.added_sugar_g) > 0 || Number(r.natural_sugar_g) > 0;
    });

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('candyOff', 24),
          title: 'Added Sugar & Fruit Sugar Control',
          subtitle: 'Monitor added sweets and sodas separately from whole fruit sugars for ' + state.selectedDate + '.',
          metricLabel: 'Added Sugar Today',
          metricValue: addedTotal.toFixed(1) + ' / ' + limitG + ' g',
        }) +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-5">' +
            '<div class="hl-card h-100 d-flex flex-column justify-content-between gap-4">' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
                '<div class="min-w-0">' +
                  '<h2 class="fw-bold mb-0" style="font-size:1.2rem;">Added Sugar vs Whole Fruit</h2>' +
                  '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Whole fruit sugars are tracked separately from added sugar limits.</p>' +
                '</div>' +
                '<button type="button" data-action="toggle-sugar-free" class="' + (sfOn ? 'hl-btn-primary border-0' : 'hl-btn-outline') + ' px-3 py-1 flex-shrink-0" ' +
                'style="min-height:38px;font-size:12px;' + (sfOn ? 'background:#16a34a;' : '') + '">' +
                  D.iconSvg('checkCircle', 14) +
                  '<span>' + (sfOn ? 'Sugar-Free Day ✓' : 'Mark Sugar-Free') + '</span>' +
                '</button>' +
              '</div>' +

              '<div class="d-flex flex-column flex-sm-row align-items-center gap-3 gap-sm-4">' +
                C.progressRing({
                  percent: pctUsed,
                  size: 124,
                  strokeWidth: 11,
                  gradient: false,
                  color: addedTotal <= limitG ? 'var(--hl-secondary)' : '#dc2626',
                  label: addedTotal.toFixed(1) + 'g',
                  sublabel: 'of ' + limitG + 'g limit',
                }) +
                '<div class="w-100 flex-grow-1 d-flex flex-column gap-2" style="font-size:12px;">' +
                  '<div><span class="text-muted-hl">Added Sugar Today:</span> <strong class="tabular-nums">' + addedTotal.toFixed(1) + ' g</strong></div>' +
                  '<div><span class="text-muted-hl">Natural Fruit Sugar:</span> <strong class="tabular-nums" style="color:#059669;">' + naturalTotal.toFixed(1) + ' g</strong></div>' +
                  '<div><span class="text-muted-hl">Sweets / Soft Drinks:</span> <strong class="tabular-nums">' + sweetsCount + ' sweets · ' + sodaCount + ' sodas</strong></div>' +
                '</div>' +
              '</div>' +

              '<form id="sugar-limit-form" class="pt-3 hl-divider-top d-flex flex-wrap align-items-end gap-2 gap-sm-3">' +
                '<div class="flex-grow-1" style="min-width:140px;">' +
                  '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Daily Added Sugar Limit (g)</label>' +
                  '<input type="number" id="sugar-limit-input" min="0" max="150" value="' + limitG + '" class="form-control hl-input hl-input-sm tabular-nums"/>' +
                '</div>' +
                '<button type="submit" class="hl-btn-primary flex-shrink-0" style="min-height:40px;font-size:12px;">Save Goal</button>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100 d-flex flex-column gap-4">' +
              '<h3 class="fw-bold mb-0" style="font-size:1rem;">Log Sugar, Sweet, Soft Drink, or Whole Fruit</h3>' +
              '<form id="sugar-log-form" class="row g-3">' +
                '<div class="col-12 col-sm-4">' +
                  '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Source Category</label>' +
                  '<select id="sugar-source" class="form-select hl-input">' +
                    '<option value="added_sugar">Added Sugar (Tea/Coffee)</option>' +
                    '<option value="sweet">Indian Sweet / Dessert</option>' +
                    '<option value="soft_drink">Soft Drink / Packaged Juice</option>' +
                    '<option value="whole_fruit">Whole Fruit (Natural Sugar)</option>' +
                  '</select>' +
                '</div>' +
                '<div class="col-12 col-sm-4"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Item Name</label><input type="text" id="sugar-item-name" required placeholder="Tea with 1 tsp sugar / Mango" class="form-control hl-input"/></div>' +
                '<div class="col-12 col-sm-4"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Sugar Amount (g)</label><input type="number" id="sugar-grams" step="0.5" min="0" value="5" class="form-control hl-input tabular-nums"/></div>' +
                '<div class="col-12"><button type="submit" class="hl-btn-gradient">' + D.iconSvg('plus', 16) + '<span>Log Sugar Item</span></button></div>' +
              '</form>' +

              '<div class="pt-3 hl-divider-top">' +
                '<div class="fw-semibold text-muted-hl mb-3" style="font-size:12px;">7-Day Added Sugar Progress (Target ≤ ' + limitG + 'g/day)</div>' +
                '<div class="hl-7day-grid" style="height:128px;">' +
                  weekDays.map(function (w) {
                    var barPct = Math.min(100, Math.round((w.added / Math.max(1, limitG * 1.5)) * 100));
                    var over = w.added > limitG;
                    return (
                      '<div class="d-flex flex-column align-items-center h-100 justify-content-end gap-1">' +
                        '<span class="tabular-nums" style="font-size:10px;">' + w.added + 'g</span>' +
                        '<div class="w-100 flex-grow-1 rounded-3 d-flex align-items-end p-1" style="max-width:30px;background-color:var(--hl-surface-muted);">' +
                          '<div class="w-100 rounded-2" style="height:' + Math.max(8, barPct) + '%;background-color:' + (over ? '#dc2626' : 'var(--hl-secondary)') + ';"></div>' +
                        '</div>' +
                        '<span class="font-mono" style="font-size:10px;">' + D.escapeHtml(w.date.slice(5)) + '</span>' +
                      '</div>'
                    );
                  }).join('') +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="hl-card">' +
          '<h3 class="fw-bold mb-3" style="font-size:1rem;">Daily Sugar Log · ' + D.escapeHtml(state.selectedDate) + '</h3>' +
          (sugarRows.length === 0
            ? C.emptyState({
                icon: D.iconSvg('candyOff', 24),
                title: 'Zero sugar entries recorded today',
                description: 'Great start! Log whole fruits or any added sweets/beverages to track your intake.',
              })
            : '<div class="hl-list-divide">' +
                sugarRows.map(function (r) {
                  return (
                    '<div class="py-3 d-flex align-items-center justify-content-between gap-3">' +
                      '<div class="min-w-0">' +
                        '<div class="fw-bold text-truncate" style="font-size:0.875rem;">' + D.escapeHtml(r.food_name) + '</div>' +
                        '<div class="text-muted-hl tabular-nums" style="font-size:12px;">' +
                          (r.sugar_source === 'whole_fruit'
                            ? 'Natural fruit sugar: ' + r.natural_sugar_g + 'g'
                            : 'Added sugar (' + String(r.sugar_source || '').replace('_', ' ') + '): ' + r.added_sugar_g + 'g') +
                        '</div>' +
                      '</div>' +
                      '<button type="button" data-action="delete-record" data-sheet="Food_Tracking" data-id="' + D.escapeHtml(r.id) + '" ' +
                      'data-msg="Remove ' + D.escapeHtml(r.food_name) + '?" aria-label="Delete sugar entry" class="hl-trash-btn flex-shrink-0">' + D.iconSvg('trash', 16) + '</button>' +
                    '</div>'
                  );
                }).join('') +
              '</div>') +
        '</div>' +
      '</div>'
    );
  }

  // ── 7. SLEEP TRACKER PAGE ──────────────────────────────────────────────────
  function renderSleepTrackerPage(state) {
    var user = state.user;
    var records = (state.sleepRecords || []).slice().sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
    var tab = state.sleepChartTab || 'weekly';
    var draft = state.sleepDraft;
    var autoMin = D.calculateSleepMinutes(draft.bedtime, draft.wakeup);
    var windowCount = tab === 'weekly' ? 7 : 30;
    var chartData = records.slice(0, windowCount).reverse();
    var avgMin = chartData.length > 0
      ? Math.round(chartData.reduce(function (s, r) { return s + Number(r.duration_min || 0); }, 0) / chartData.length)
      : 0;

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('bed', 24),
          title: 'Sleep & Recovery Tracker',
          subtitle: 'Track bedtime, wake-up hours, sleep quality, and recovery trends against your nightly target.',
          metricLabel: (tab === 'weekly' ? '7-Day' : '30-Day') + ' Average',
          metricValue: (avgMin / 60).toFixed(1) + ' hrs/night',
        }) +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-5">' +
            '<div class="hl-card h-100">' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">' +
                '<div class="min-w-0">' +
                  '<h2 class="fw-bold mb-0" style="font-size:1.2rem;">Log Sleep Session</h2>' +
                  '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Overnight sleep duration calculates automatically.</p>' +
                '</div>' +
                '<button type="button" data-action="nav-page" data-page="notifications" class="hl-btn-outline py-1 px-3 flex-shrink-0" style="min-height:36px;font-size:12px;background:transparent;">' +
                  '<span style="color:var(--hl-accent);">' + D.iconSvg('bell', 14) + '</span><span>Bedtime Alert</span>' +
                '</button>' +
              '</div>' +

              '<form id="sleep-log-form" class="d-flex flex-column gap-3">' +
                '<div class="row g-2">' +
                  '<div class="col-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Bedtime</label><input type="time" id="sleep-bedtime" value="' + D.escapeHtml(draft.bedtime) + '" class="form-control hl-input tabular-nums"/></div>' +
                  '<div class="col-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Wake-up Time</label><input type="time" id="sleep-wakeup" value="' + D.escapeHtml(draft.wakeup) + '" class="form-control hl-input tabular-nums"/></div>' +
                '</div>' +
                '<div id="sleep-horizon-preview">' +
                  C.sleepHorizonArc({ bedtime: draft.bedtime, wakeup: draft.wakeup, durationMin: autoMin, goalHours: user.goals.sleepHours }) +
                '</div>' +
                '<div class="row g-2">' +
                  '<div class="col-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Sleep Quality</label><select id="sleep-quality" class="form-select hl-input">' +
                    ['Poor', 'Fair', 'Good', 'Excellent'].map(function (q) {
                      return '<option value="' + q + '" ' + (draft.quality === q ? 'selected' : '') + '>' + q + '</option>';
                    }).join('') +
                  '</select></div>' +
                  '<div class="col-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Night Interruptions</label><input type="number" id="sleep-interruptions" min="0" max="20" value="' + D.escapeHtml(draft.interruptions) + '" class="form-control hl-input tabular-nums"/></div>' +
                '</div>' +
                '<div><label class="form-label fw-semibold mb-1" style="font-size:12px;">Sleep Notes</label><input type="text" id="sleep-notes" value="' + D.escapeHtml(draft.notes) + '" placeholder="No screens 30 min before bed, felt rested" class="form-control hl-input"/></div>' +
                '<button type="submit" class="hl-btn-gradient w-100">' + D.iconSvg('plus', 16) + '<span>Save Sleep Log</span></button>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100 d-flex flex-column justify-content-between gap-4">' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
                '<div class="min-w-0">' +
                  '<h3 class="fw-bold mb-0" style="font-size:1rem;">Sleep Duration Trend</h3>' +
                  '<p class="text-muted-hl mb-0" style="font-size:12px;">Average: <strong class="tabular-nums">' + (avgMin / 60).toFixed(1) + ' hrs/night</strong> · Goal ' + user.goals.sleepHours + 'h</p>' +
                '</div>' +
                '<div class="hl-muted-box p-1 d-flex align-items-center gap-1 flex-shrink-0">' +
                  ['weekly', 'monthly'].map(function (t) {
                    var active = tab === t;
                    return (
                      '<button type="button" data-action="sleep-chart-tab" data-tab="' + t + '" ' +
                      'class="' + (active ? 'hl-btn-primary' : 'border-0 bg-transparent') + ' px-3 py-1 text-capitalize" ' +
                      'style="min-height:30px;font-size:12px;color:' + (active ? '#fff' : 'var(--hl-text)') + ';cursor:pointer;">' + t + '</button>'
                    );
                  }).join('') +
                '</div>' +
              '</div>' +

              (chartData.length === 0
                ? C.emptyState({
                    icon: D.iconSvg('bed', 24),
                    title: 'No sleep records yet',
                    description: 'Log your bedtime and wake-up time to view your nightly sleep chart.',
                  })
                : '<div class="d-flex align-items-end gap-2 pt-3 hl-scroll-x-touch" style="height:192px;">' +
                    chartData.map(function (r) {
                      var hrs = Number(r.duration_min || 0) / 60;
                      var pct = Math.min(100, Math.round((hrs / 10) * 100));
                      return (
                        '<div class="flex-grow-1 d-flex flex-column align-items-center h-100 justify-content-end gap-1" style="min-width:26px;">' +
                          '<span class="fw-semibold tabular-nums" style="font-size:10px;">' + hrs.toFixed(1) + 'h</span>' +
                          '<div class="w-100 flex-grow-1 rounded-3 d-flex align-items-end p-1" style="max-width:32px;background-color:var(--hl-surface-muted);">' +
                            '<div class="w-100 rounded-2" style="height:' + Math.max(10, pct) + '%;background:' + (hrs >= user.goals.sleepHours ? 'var(--hl-gradient)' : 'var(--hl-secondary)') + ';"></div>' +
                          '</div>' +
                          '<span class="font-mono" style="font-size:10px;">' + D.escapeHtml(String(r.date).slice(5)) + '</span>' +
                        '</div>'
                      );
                    }).join('') +
                  '</div>') +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="hl-card">' +
          '<h3 class="fw-bold mb-3" style="font-size:1rem;">Sleep History</h3>' +
          (records.length === 0
            ? '<p class="text-muted-hl mb-0" style="font-size:0.875rem;">No sleep records saved yet.</p>'
            : '<div class="hl-list-divide">' +
                records.map(function (r) {
                  return (
                    '<div class="py-3 d-flex align-items-center justify-content-between gap-3">' +
                      '<div class="min-w-0">' +
                        '<div class="fw-bold tabular-nums text-truncate" style="font-size:0.875rem;">' + D.escapeHtml(r.date) + ' · ' + (Number(r.duration_min) / 60).toFixed(1) + ' hrs (' + D.escapeHtml(r.quality) + ')</div>' +
                        '<div class="text-muted-hl" style="font-size:12px;">' + D.escapeHtml(r.bedtime) + ' → ' + D.escapeHtml(r.wakeup_time) + ' · ' + r.interruptions + ' interruptions' + (r.notes ? ' · ' + D.escapeHtml(r.notes) : '') + '</div>' +
                      '</div>' +
                      '<button type="button" data-action="delete-record" data-sheet="Sleep_Tracking" data-id="' + D.escapeHtml(r.id) + '" ' +
                      'data-msg="Remove sleep record on ' + D.escapeHtml(r.date) + ' (' + D.escapeHtml(r.bedtime) + ' → ' + D.escapeHtml(r.wakeup_time) + ')?" aria-label="Delete sleep log" class="hl-trash-btn flex-shrink-0">' + D.iconSvg('trash', 16) + '</button>' +
                    '</div>'
                  );
                }).join('') +
              '</div>') +
        '</div>' +
      '</div>'
    );
  }

  // ── 8. HABIT TRACKER PAGE ──────────────────────────────────────────────────
  function renderHabitTrackerPage(state) {
    var habits = (state.habits || []).filter(function (h) { return String(h.active) !== 'false'; });
    var completions = (state.dailyActivitiesRaw || []).filter(function (a) { return a.type === 'habit'; });

    function getComp(hid) {
      return completions.find(function (c) { return String(c.ref_id) === String(hid); });
    }

    var doneCount = habits.filter(function (h) {
      var c = getComp(h.id);
      return c && (String(c.completed) === 'true' || c.completed === true);
    }).length;
    var pct = habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0;

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('checkSquare', 24),
          title: 'Daily Habit Checklist',
          subtitle: 'Build daily momentum across wellness rituals and custom habits for ' + state.selectedDate + '.',
          metricLabel: 'Completed Today',
          metricValue: doneCount + ' / ' + habits.length + ' (' + pct + '%)',
        }) +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-5">' +
            '<div class="hl-card h-100 d-flex flex-column flex-sm-row align-items-center text-center text-sm-start gap-3 gap-sm-4">' +
              C.progressRing({ percent: pct, size: 116, strokeWidth: 10, label: doneCount + '/' + habits.length, sublabel: 'Habits Done' }) +
              '<div class="min-w-0">' +
                '<h2 class="fw-bold mb-0" style="font-size:1.2rem;">Daily Habit Checklist</h2>' +
                '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">' + D.escapeHtml(state.selectedDate) + ' · Predefined daily wellness rituals plus your custom habits.</p>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100">' +
              '<h3 class="fw-bold mb-3" style="font-size:1rem;">Create Custom Habit</h3>' +
              '<form id="create-habit-form" class="row g-2">' +
                '<div class="col-12 col-sm-6"><input type="text" id="habit-new-title" required placeholder="e.g., 10,000 steps / Gratitude journal" class="form-control hl-input"/></div>' +
                '<div class="col-12 col-sm-3"><input type="text" id="habit-new-cat" value="Wellness" placeholder="Category" class="form-control hl-input"/></div>' +
                '<div class="col-12 col-sm-3 d-flex gap-2">' +
                  '<input type="time" id="habit-new-time" value="08:00" class="form-control hl-input tabular-nums"/>' +
                  '<button type="submit" class="hl-btn-gradient px-3 flex-shrink-0">' + D.iconSvg('plus', 14) + '<span>Add</span></button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="hl-card">' +
          (habits.length === 0
            ? C.emptyState({
                icon: D.iconSvg('checkSquare', 24),
                title: 'No habits configured',
                description: 'Add a habit above to start building your daily streak.',
              })
            : '<div class="hl-list-divide">' +
                habits.map(function (h) {
                  var comp = getComp(h.id);
                  var done = Boolean(comp && (String(comp.completed) === 'true' || comp.completed === true));
                  var isEditing = state.editingHabitId === h.id;
                  var noteVal = state.habitNoteDrafts[h.id] !== undefined ? state.habitNoteDrafts[h.id] : (comp && comp.notes ? comp.notes : '');

                  return (
                    '<div class="py-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">' +
                      '<div class="d-flex align-items-center gap-3 flex-grow-1 min-w-0">' +
                        '<button type="button" data-action="toggle-habit" data-habit-id="' + D.escapeHtml(h.id) + '" ' +
                        'aria-label="Toggle ' + D.escapeHtml(h.title) + '" class="rounded-3 border d-flex align-items-center justify-content-center flex-shrink-0" ' +
                        'style="width:28px;height:28px;background:' + (done ? 'var(--hl-gradient)' : 'var(--hl-canvas)') + ';border-color:' + (done ? 'transparent' : 'var(--hl-border)') + ';color:#fff;cursor:pointer;">' +
                          (done ? D.iconSvg('check', 16) : '') +
                        '</button>' +
                        '<div class="min-w-0 flex-grow-1">' +
                          (isEditing
                            ? '<div class="d-flex align-items-center gap-2">' +
                                '<input type="text" id="habit-edit-title-input" value="' + D.escapeHtml(state.editHabitTitle) + '" class="form-control hl-input hl-input-sm flex-grow-1"/>' +
                                '<button type="button" data-action="save-habit-edit" data-habit-id="' + D.escapeHtml(h.id) + '" class="hl-btn-primary py-1 px-3" style="min-height:36px;font-size:12px;">Save</button>' +
                              '</div>'
                            : '<div class="fw-bold ' + (done ? 'text-decoration-line-through opacity-50' : '') + '" style="font-size:0.875rem;">' + D.escapeHtml(h.title) + '</div>') +
                          '<div class="text-muted-hl mt-1" style="font-size:12px;">' +
                            D.escapeHtml(h.category) + ' · Target ' + D.escapeHtml(h.target_time) +
                            (done && comp && comp.time ? ' · Completed at ' + D.escapeHtml(comp.time) : '') +
                          '</div>' +
                        '</div>' +
                      '</div>' +
                      '<div class="d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-end">' +
                        '<input type="text" data-habit-note="' + D.escapeHtml(h.id) + '" value="' + D.escapeHtml(noteVal) + '" placeholder="Optional note..." class="form-control hl-input hl-input-sm hl-habit-note-input"/>' +
                        '<button type="button" data-action="edit-habit" data-habit-id="' + D.escapeHtml(h.id) + '" data-title="' + D.escapeHtml(h.title) + '" aria-label="Edit habit" class="hl-icon-btn border-0 opacity-75 flex-shrink-0">' + D.iconSvg('edit', 16) + '</button>' +
                        '<button type="button" data-action="delete-habit" data-habit-id="' + D.escapeHtml(h.id) + '" data-title="' + D.escapeHtml(h.title) + '" aria-label="Delete habit" class="hl-trash-btn flex-shrink-0">' + D.iconSvg('trash', 16) + '</button>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>') +
        '</div>' +
      '</div>'
    );
  }

  // ── 9. BODY MEASUREMENTS PAGE ──────────────────────────────────────────────
  function renderBodyPage(state) {
    var records = (state.bodyRecords || []).slice().sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
    var draft = state.bodyDraft;
    var hNum = Number(draft.heightCm) || 170;
    var wNum = Number(draft.weightKg) || 68;
    var liveBmi = Math.round((wNum / ((hNum / 100) * (hNum / 100))) * 10) / 10;
    var bmiInfo = D.evaluateBmiCategory(liveBmi);
    var waistNum = Number(draft.waistCm) || 0;
    var whtRatio = waistNum > 0 && hNum > 0 ? (waistNum / hNum).toFixed(2) : null;
    var chartPoints = records.slice().reverse().slice(-10);

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('ruler', 24),
          title: 'Body Measurements & Trends',
          subtitle: 'Track weight, height, waist, and estimated BMI check-ins for ' + state.selectedDate + '.',
          metricLabel: 'Current Check-In',
          metricValue: wNum + ' kg · BMI ' + liveBmi,
        }) +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-5">' +
            '<div class="hl-card h-100">' +
              '<h2 class="fw-bold mb-0" style="font-size:1.2rem;">Body Measurements &amp; BMI Estimate</h2>' +
              '<p class="text-muted-hl mb-3 mt-1" style="font-size:12px;">Track long-term trends neutrally alongside energy, sleep, and strength.</p>' +

              '<form id="body-log-form" class="d-flex flex-column gap-3">' +
                '<div class="row g-2">' +
                  '<div class="col-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Height (cm) *</label><input type="number" id="body-height" step="0.5" min="50" max="250" required value="' + D.escapeHtml(draft.heightCm) + '" class="form-control hl-input tabular-nums"/></div>' +
                  '<div class="col-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Weight (kg) *</label><input type="number" id="body-weight" step="0.1" min="20" max="350" required value="' + D.escapeHtml(draft.weightKg) + '" class="form-control hl-input tabular-nums"/></div>' +
                '</div>' +
                '<div class="hl-soft-box p-3 d-flex align-items-center justify-content-between gap-2">' +
                  '<div>' +
                    '<div class="fw-semibold" style="font-size:12px;">Estimated BMI: <strong id="body-bmi-cat" style="color:' + bmiInfo.tone + ';">' + D.escapeHtml(bmiInfo.label) + '</strong></div>' +
                    '<div class="text-muted-hl" style="font-size:11px;">' + (whtRatio ? 'Waist-to-Height ratio: ' + whtRatio + ' (ideal < 0.50)' : 'General wellness reference only') + '</div>' +
                  '</div>' +
                  '<div id="body-live-bmi" class="fw-extrabold tabular-nums" style="font-size:1.25rem;color:var(--hl-primary);">' + liveBmi + '</div>' +
                '</div>' +
                '<div class="row g-2">' +
                  '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:11px;">Waist (cm)</label><input type="number" id="body-waist" step="0.5" value="' + D.escapeHtml(draft.waistCm) + '" placeholder="Optional" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                  '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:11px;">Chest (cm)</label><input type="number" id="body-chest" step="0.5" value="' + D.escapeHtml(draft.chestCm) + '" placeholder="Optional" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                  '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:11px;">Hip (cm)</label><input type="number" id="body-hip" step="0.5" value="' + D.escapeHtml(draft.hipCm) + '" placeholder="Optional" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                  '<div class="col-6 col-sm-3"><label class="form-label fw-semibold mb-1" style="font-size:11px;">Arm (cm)</label><input type="number" id="body-arm" step="0.5" value="' + D.escapeHtml(draft.armCm) + '" placeholder="Optional" class="form-control hl-input hl-input-sm tabular-nums"/></div>' +
                '</div>' +
                '<div><label class="form-label fw-semibold mb-1" style="font-size:12px;">Notes</label><input type="text" id="body-notes" value="' + D.escapeHtml(draft.notes) + '" placeholder="Morning check-in" class="form-control hl-input"/></div>' +
                '<button type="submit" class="hl-btn-gradient w-100">' + D.iconSvg('plus', 16) + '<span>Save Measurement</span></button>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100 d-flex flex-column justify-content-between gap-3">' +
              '<div><h3 class="fw-bold mb-0" style="font-size:1rem;">Weight &amp; Waist Trend</h3><p class="text-muted-hl mb-0" style="font-size:12px;">Recent recorded weight checkpoints</p></div>' +
              C.weightTrendChart(chartPoints) +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="hl-card">' +
          '<h3 class="fw-bold mb-3" style="font-size:1rem;">Measurement History</h3>' +
          (records.length === 0
            ? '<p class="text-muted-hl mb-0" style="font-size:0.875rem;">No measurements recorded yet.</p>'
            : '<div class="table-responsive">' +
                '<table class="hl-table">' +
                  '<thead><tr><th>Date</th><th>Weight</th><th>Height</th><th>BMI Est.</th><th>Waist</th><th class="text-end">Action</th></tr></thead>' +
                  '<tbody>' +
                    records.map(function (r) {
                      return (
                        '<tr>' +
                          '<td class="font-mono" style="font-size:12px;">' + D.escapeHtml(r.date) + '</td>' +
                          '<td class="fw-bold tabular-nums">' + r.weight_kg + ' kg</td>' +
                          '<td class="tabular-nums">' + r.height_cm + ' cm</td>' +
                          '<td class="tabular-nums">' + r.bmi + '</td>' +
                          '<td class="tabular-nums">' + (r.waist_cm ? r.waist_cm + ' cm' : '—') + '</td>' +
                          '<td class="text-end"><button type="button" data-action="delete-record" data-sheet="Body_Tracking" data-id="' + D.escapeHtml(r.id) + '" ' +
                          'data-msg="Remove record from ' + D.escapeHtml(r.date) + ' (' + r.weight_kg + ' kg)?" aria-label="Delete measurement" class="hl-trash-btn">' + D.iconSvg('trash', 16) + '</button></td>' +
                        '</tr>'
                      );
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>') +
        '</div>' +
      '</div>'
    );
  }

  // ── 10. REPORTS & ANALYTICS PAGE ───────────────────────────────────────────
  function renderReportsPage(state) {
    var range = state.reportsRange || 'daily';
    var days = state.reportDays || [];
    var latest = days[days.length - 1];
    var avgCompletion = days.length > 0
      ? Math.round(days.reduce(function (s, d) { return s + d.completionPct; }, 0) / days.length)
      : 0;
    var score = range === 'daily' ? (latest ? latest.completionPct : 0) : avgCompletion;
    var rangeLabel = range === 'daily' ? 'Daily' : range === 'weekly' ? 'Weekly' : 'Monthly';

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('barChart', 24),
          title: 'Wellness Reports & Exports',
          subtitle: 'Review daily, weekly, and monthly summaries, export PDF or Excel, and share selected metrics.',
          metricLabel: rangeLabel + ' Score',
          metricValue: score + '%',
        }) +

        '<div class="hl-card d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">' +
          '<div>' +
            '<h2 class="fw-bold mb-0" style="font-size:1.2rem;">Reports &amp; Analytics</h2>' +
            '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Auto-calculated wellness reports synced to Daily_Reports in your Excel workbook.</p>' +
          '</div>' +
          '<div class="hl-muted-box p-1 d-flex align-items-center gap-1 align-self-start">' +
            ['daily', 'weekly', 'monthly'].map(function (r) {
              var active = range === r;
              return (
                '<button type="button" data-action="reports-range" data-range="' + r + '" ' +
                'class="' + (active ? 'hl-btn-gradient' : 'border-0 bg-transparent') + ' px-3 py-1 text-capitalize" ' +
                'style="min-height:34px;font-size:12px;color:' + (active ? '#fff' : 'var(--hl-text)') + ';cursor:pointer;">' + r + '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100 d-flex flex-column gap-4">' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-3">' +
                '<div class="min-w-0">' +
                  '<h3 class="fw-bold mb-0 text-capitalize" style="font-size:1rem;">' + range + ' Performance Summary</h3>' +
                  '<p class="text-muted-hl mb-0" style="font-size:12px;">' + (range === 'daily' ? D.escapeHtml(state.selectedDate) : D.escapeHtml((days[0] && days[0].date) || state.selectedDate) + ' → ' + D.escapeHtml((latest && latest.date) || state.selectedDate)) + '</p>' +
                '</div>' +
                C.progressRing({ percent: score, size: 96, strokeWidth: 9, sublabel: 'Avg Score' }) +
              '</div>' +

              (!latest
                ? '<div class="hl-muted-box" style="height:140px;"></div>'
                : '<div class="row g-2">' +
                    '<div class="col-6 col-sm-4"><div class="hl-surface-box p-3"><div class="text-muted-hl" style="font-size:12px;">Water Total</div><div class="mt-1 fw-extrabold tabular-nums" style="font-size:1.1rem;">' + (days.reduce(function (s, d) { return s + d.waterMl; }, 0) / 1000).toFixed(2) + ' L</div></div></div>' +
                    '<div class="col-6 col-sm-4"><div class="hl-surface-box p-3"><div class="text-muted-hl" style="font-size:12px;">Exercise Total</div><div class="mt-1 fw-extrabold tabular-nums" style="font-size:1.1rem;">' + days.reduce(function (s, d) { return s + d.exerciseMin; }, 0) + ' min</div></div></div>' +
                    '<div class="col-6 col-sm-4"><div class="hl-surface-box p-3"><div class="text-muted-hl" style="font-size:12px;">Avg Protein</div><div class="mt-1 fw-extrabold tabular-nums" style="font-size:1.1rem;">' + (days.reduce(function (s, d) { return s + d.proteinG; }, 0) / Math.max(1, days.length)).toFixed(1) + ' g</div></div></div>' +
                    '<div class="col-6 col-sm-4"><div class="hl-surface-box p-3"><div class="text-muted-hl" style="font-size:12px;">Fruits &amp; Veg</div><div class="mt-1 fw-extrabold tabular-nums" style="font-size:1.1rem;">' + days.reduce(function (s, d) { return s + d.fruitServings; }, 0).toFixed(1) + 'F · ' + days.reduce(function (s, d) { return s + d.vegServings; }, 0).toFixed(1) + 'V</div></div></div>' +
                    '<div class="col-6 col-sm-4"><div class="hl-surface-box p-3"><div class="text-muted-hl" style="font-size:12px;">Avg Sleep</div><div class="mt-1 fw-extrabold tabular-nums" style="font-size:1.1rem;">' + (days.reduce(function (s, d) { return s + d.sleepMin; }, 0) / Math.max(1, days.length) / 60).toFixed(1) + ' hrs</div></div></div>' +
                    '<div class="col-6 col-sm-4"><div class="hl-surface-box p-3"><div class="text-muted-hl" style="font-size:12px;">Habits Today</div><div class="mt-1 fw-extrabold tabular-nums" style="font-size:1.1rem;">' + latest.habitsDone + ' / ' + latest.habitsTotal + '</div></div></div>' +
                  '</div>') +

              '<div class="pt-3 hl-divider-top d-flex flex-wrap gap-2">' +
                '<button type="button" data-action="export-report-pdf" class="hl-btn-gradient">' + D.iconSvg('fileText', 16) + '<span>Export PDF</span></button>' +
                '<button type="button" data-action="export-excel" class="hl-btn-outline">' + '<span style="color:var(--hl-secondary);">' + D.iconSvg('fileSpreadsheet', 16) + '</span><span>Download Excel (.xlsx)</span></button>' +
                '<button type="button" data-action="export-report-txt" class="hl-btn-outline">' + D.iconSvg('download', 16) + '<span>Download Report (.txt)</span></button>' +
                '<button type="button" data-action="share-report-whatsapp" class="hl-btn-primary border-0" style="background:#059669;">' + D.iconSvg('share', 16) + '<span>Share on WhatsApp</span></button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-5">' +
            '<div class="hl-card h-100 d-flex flex-column gap-3">' +
              '<div class="d-flex align-items-center gap-2">' +
                '<span style="color:var(--hl-accent);">' + D.iconSvg('barChart', 16) + '</span>' +
                '<h3 class="fw-bold mb-0" style="font-size:1rem;">Customize Shared Information</h3>' +
              '</div>' +
              '<p class="text-muted-hl mb-0" style="font-size:12px;">Select which metrics to include in your PDF, downloadable file, and WhatsApp message.</p>' +
              '<div class="row g-2">' +
                D.SHARE_FIELDS.map(function (f) {
                  var checked = Boolean(state.shareFields[f.key]);
                  return (
                    '<div class="col-12 col-sm-6 col-lg-12">' +
                      '<label class="hl-surface-box px-3 py-2 d-flex align-items-center justify-content-between fw-semibold mb-0" style="font-size:12px;cursor:pointer;">' +
                        '<span>' + D.escapeHtml(f.label) + '</span>' +
                        '<input type="checkbox" data-share-field="' + f.key + '" class="form-check-input mt-0" ' + (checked ? 'checked' : '') + '/>' +
                      '</label>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // ── 11. NOTIFICATIONS PAGE ─────────────────────────────────────────────────
  function renderNotificationsPage(state) {
    var reminders = state.reminders || [];
    var activeCount = reminders.filter(function (r) { return String(r.enabled) === 'true' || r.enabled === true; }).length;
    var perm = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
    var soundOn = state.notifSound !== false;
    var push = state.pushStatus || { supported: false, subscribed: false, subscribedCount: 0, loading: false, nativeAndroid: false, nativeAlarmCount: 0 };
    var s = state.summary || { mealsStatus: {}, waterMl: 0, waterGoalMl: 3000, sleepMin: 0 };
    var meals = s.mealsStatus || {};

    var smartRoutine = [
      {
        label: 'Water Intake',
        schedule: 'Every 30 mins (06:00 – 22:30)',
        done: (s.waterMl || 0) >= (s.waterGoalMl || 3000),
        detail: Math.round(s.waterMl || 0) + ' / ' + Math.round(s.waterGoalMl || 3000) + ' ml',
      },
      {
        label: 'Breakfast',
        schedule: '08:00 – 10:00 AM (every 10m until logged)',
        done: Boolean(meals.breakfast),
        detail: meals.breakfast ? 'Logged today ✓' : 'Pending · Pings every 10m',
      },
      {
        label: 'Lunch',
        schedule: '12:30 – 02:00 PM (every 10m until logged)',
        done: Boolean(meals.lunch),
        detail: meals.lunch ? 'Logged today ✓' : 'Pending · Pings every 10m',
      },
      {
        label: 'Dinner',
        schedule: '07:00 – 09:00 PM (every 10m until logged)',
        done: Boolean(meals.dinner),
        detail: meals.dinner ? 'Logged today ✓' : 'Pending · Pings every 10m',
      },
      {
        label: 'Bedtime Sleep',
        schedule: 'Daily at 10:00 PM (22:00)',
        done: (s.sleepMin || 0) > 0,
        detail: (s.sleepMin || 0) > 0 ? 'Sleep logged ✓' : "It's time to sleep & keep good health!",
      },
    ];

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('bell', 24),
          title: 'Smart Wellness Reminders & Alerts',
          subtitle: 'Every 30m water pings, every 10m meal windows (until logged), and 10:00 PM bedtime reminders.',
          metricLabel: 'Active Reminders',
          metricValue: activeCount + ' / ' + reminders.length,
        }) +

        '<div class="hl-card d-flex flex-column gap-3">' +
          '<div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">' +
            '<div>' +
              '<h2 class="fw-bold mb-0" style="font-size:1.2rem;">Background Mobile Alerts (Even When App Closed)</h2>' +
              '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">' +
                (push.nativeAndroid
                  ? 'Native Android AlarmManager active (' + push.nativeAlarmCount + ' scheduled background alarms) · Rings even when app is closed or phone reboots.'
                  : push.subscribed
                  ? 'Background Web Push is <strong>Active</strong> (' + push.subscribedCount + ' subscribed device' + (push.subscribedCount === 1 ? '' : 's') + ') · Rings like WhatsApp even when browser/PWA is closed.'
                  : 'Browser permission: <strong class="text-capitalize">' + D.escapeHtml(perm) + '</strong> · Enable Background Push so reminders ring on your phone even when the app is completely closed.') +
              '</p>' +
            '</div>' +
            '<div class="d-flex flex-wrap gap-2">' +
              (push.nativeAndroid
                ? '<button type="button" data-action="test-native-android-alarm" class="hl-btn-gradient" style="min-height:40px;font-size:12px;">' + D.iconSvg('bellRing', 16) + '<span>Test Closed-App Alarm (5s)</span></button>'
                : !push.subscribed
                ? '<button type="button" data-action="enable-bg-push" ' + (push.loading ? 'disabled ' : '') + 'class="hl-btn-gradient" style="min-height:40px;font-size:12px;">' + D.iconSvg('bellRing', 16) + '<span>' + (push.loading ? 'Enabling...' : 'Enable Background Push') + '</span></button>'
                : '<button type="button" data-action="test-bg-push-delayed" class="hl-btn-gradient" style="min-height:40px;font-size:12px;">' + D.iconSvg('bellRing', 16) + '<span>Test Closed-App Push (5s)</span></button>' +
                  '<button type="button" data-action="disable-bg-push" ' + (push.loading ? 'disabled ' : '') + 'class="hl-btn-outline" style="min-height:40px;font-size:12px;"><span>Pause Push</span></button>') +
              '<button type="button" data-action="toggle-notif-sound" class="hl-btn-outline" style="min-height:40px;font-size:12px;">' + D.iconSvg(soundOn ? 'volume2' : 'volumeX', 16) + '<span>' + (soundOn ? 'Chime On' : 'Chime Muted') + '</span></button>' +
              '<button type="button" data-action="test-notif" class="hl-btn-outline" style="min-height:40px;font-size:12px;">' + D.iconSvg('bell', 16) + '<span>Send Test Alert</span></button>' +
            '</div>' +
          '</div>' +

          ((push.relayMode && !push.subscribed && !push.nativeAndroid && push.relayError)
            ? '<div class="hl-soft-box p-3 d-flex flex-column gap-2" style="font-size:12px;">' +
                '<div class="fw-bold d-flex align-items-center gap-2">' +
                  D.iconSvg('smartphone', 16) +
                  '<span>Connect Live Push Server or Install Android APK</span>' +
                '</div>' +
                '<p class="text-muted-hl mb-0">' + D.escapeHtml(push.relayError) +
                  (push.periodicSyncActive ? ' Chrome Periodic Background Sync is enabled as a fallback.' : '') +
                '</p>' +
                '<div class="d-flex flex-column flex-sm-row gap-2">' +
                  '<input type="url" id="push-relay-url-input" value="' + D.escapeHtml(push.relayUrl || '') + '" placeholder="https://your-live-server-url" class="form-control hl-input hl-input-sm flex-grow-1"/>' +
                  '<button type="button" data-action="save-push-relay-url" class="hl-btn-primary px-3 flex-shrink-0" style="min-height:36px;font-size:12px;">Connect &amp; Enable</button>' +
                '</div>' +
                '<div class="d-flex flex-wrap gap-2 pt-1">' +
                  (push.relayUrl
                    ? '<a href="' + D.escapeHtml(push.relayUrl) + '" class="hl-btn-outline text-decoration-none" style="min-height:36px;font-size:12px;">Open Live Server App</a>'
                    : '') +
                  '<button type="button" data-action="open-android-modal" class="hl-btn-outline" style="min-height:36px;font-size:12px;">' + D.iconSvg('smartphone', 14) + '<span>Download Android APK Project</span></button>' +
                '</div>' +
              '</div>'
            : '') +

          '<div class="row g-2 pt-2 hl-divider-top">' +
            smartRoutine.map(function (item) {
              return (
                '<div class="col-12 col-sm-6 col-xl">' +
                  '<div class="' + (item.done ? 'hl-soft-box' : 'hl-surface-box') + ' p-3 h-100" style="font-size:12px;">' +
                    '<div class="d-flex align-items-center justify-content-between gap-1">' +
                      '<span class="fw-bold">' + D.escapeHtml(item.label) + '</span>' +
                      '<span style="color:' + (item.done ? '#059669' : 'var(--hl-accent)') + ';">' + D.iconSvg(item.done ? 'checkCircle' : 'bellRing', 14) + '</span>' +
                    '</div>' +
                    '<div class="text-muted-hl mt-1" style="font-size:11px;">' + D.escapeHtml(item.schedule) + '</div>' +
                    '<div class="fw-semibold mt-2" style="color:' + (item.done ? '#059669' : 'var(--hl-primary)') + ';">' + D.escapeHtml(item.detail) + '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="hl-card">' +
          '<h3 class="fw-bold mb-3" style="font-size:1rem;">Create Custom Reminder</h3>' +
          '<form id="create-reminder-form" class="row g-2">' +
            '<div class="col-12 col-sm-5"><input type="text" id="notif-new-title" required placeholder="e.g., Evening herbal tea / Stretch break" class="form-control hl-input"/></div>' +
            '<div class="col-12 col-sm-4"><select id="notif-new-freq" class="form-select hl-input"><option value="daily">Daily</option><option value="every_30m">Every 30 mins (06:00–22:30)</option><option value="window_10m">Every 10 mins (2-hr window)</option><option value="hourly">Hourly (07:00–22:00)</option><option value="weekdays">Weekdays</option></select></div>' +
            '<div class="col-12 col-sm-3 d-flex gap-2">' +
              '<input type="time" id="notif-new-time" value="15:00" class="form-control hl-input tabular-nums"/>' +
              '<button type="submit" class="hl-btn-gradient px-3 flex-shrink-0">' + D.iconSvg('plus', 14) + '<span>Add</span></button>' +
            '</div>' +
          '</form>' +
        '</div>' +

        '<div class="hl-card">' +
          '<h3 class="fw-bold mb-3" style="font-size:1rem;">All Scheduled Reminders</h3>' +
          '<div class="hl-list-divide">' +
            reminders.map(function (r) {
              var isOn = String(r.enabled) === 'true' || r.enabled === true;
              var cfg = D.getEffectiveReminderConfig(r);
              return (
                '<div class="py-3 d-flex flex-wrap align-items-center justify-content-between gap-3">' +
                  '<div class="min-w-0">' +
                    '<div class="fw-bold" style="font-size:0.875rem;">' + D.escapeHtml(r.reminder_key === 'bedtime' ? cfg.title : r.title) + '</div>' +
                    '<div class="text-muted-hl" style="font-size:12px;">' + D.escapeHtml(cfg.scheduleLabel) + '</div>' +
                  '</div>' +
                  '<div class="d-flex flex-wrap align-items-center gap-2">' +
                    '<input type="time" data-action="update-reminder-time" data-id="' + D.escapeHtml(r.id) + '" value="' + D.escapeHtml(cfg.targetTime || r.time) + '" class="form-control hl-input hl-input-sm tabular-nums" style="width:116px;"/>' +
                    '<button type="button" data-action="toggle-reminder" data-id="' + D.escapeHtml(r.id) + '" data-enabled="' + (isOn ? '1' : '0') + '" data-title="' + D.escapeHtml(r.title) + '" ' +
                    'class="' + (isOn ? 'hl-btn-gradient' : 'hl-btn-outline') + ' px-3 py-1" style="min-height:36px;font-size:12px;">' + (isOn ? 'Enabled' : 'Paused') + '</button>' +
                    '<button type="button" data-action="delete-record" data-sheet="Notifications" data-id="' + D.escapeHtml(r.id) + '" ' +
                    'data-msg="Remove ' + D.escapeHtml(r.title) + '?" aria-label="Delete reminder" class="hl-trash-btn">' + D.iconSvg('trash', 16) + '</button>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // ── 12. PROFILE PAGE ───────────────────────────────────────────────────────
  function renderProfilePage(state) {
    var user = state.user;
    var s = state.summary || { completionPct: 0, waterMl: 0, waterGoalMl: 3000, streakDays: 0, sugarFreeDay: false };
    var p = state.profileDraft;
    var age = D.calculateAgeFromDob(p.dob);
    var avatar = p.profile_picture || D.getDefaultAvatar(p.gender, user.theme_preset);
    var passkeys = state.passkeys || [];
    var cp = state.changePassDraft || { current: '', next: '', confirm: '' };

    var badges = [
      { title: 'First Step Logged', earned: (s.completionPct || 0) > 0, desc: 'Logged activity in your Healthy Life workbook' },
      { title: 'Hydration Champion', earned: (s.waterMl || 0) >= (s.waterGoalMl || 3000), desc: 'Met 100% of daily water target' },
      { title: '3-Day Consistency', earned: (s.streakDays || 0) >= 3, desc: 'Active 3 days in a row' },
      { title: 'Sugar-Mindful Day', earned: Boolean(s.sugarFreeDay), desc: 'Zero added sugar recorded today' },
    ];

    var goalFields = [
      ['waterLitres', 'Water (L)', 0.25],
      ['exerciseMinutes', 'Exercise (min)', 5],
      ['proteinGrams', 'Protein (g)', 5],
      ['sleepHours', 'Sleep (hrs)', 0.5],
      ['fruitServings', 'Fruit Servings', 1],
      ['vegServings', 'Veg Servings', 1],
      ['addedSugarLimitGrams', 'Sugar Limit (g)', 5],
      ['caloriesTarget', 'Calories Target', 50],
    ];

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('user', 24),
          title: user.full_name,
          subtitle: 'Personal profile, password security, fitness targets, biometric passkeys, and badges · ' + user.timezone,
          metricLabel: 'Today Score',
          metricValue: (s.completionPct || 0) + '%',
        }) +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-7 d-flex flex-column gap-4">' +
            '<div class="hl-card">' +
              '<h2 class="fw-bold mb-3" style="font-size:1.2rem;">Personal Profile &amp; Fitness Targets</h2>' +
              '<form id="profile-save-form" class="d-flex flex-column gap-3">' +
                '<div class="d-flex flex-wrap align-items-center gap-3">' +
                  '<img src="' + D.escapeHtml(avatar) + '" alt="' + D.escapeHtml(p.full_name) + '" referrerpolicy="no-referrer" class="rounded-4 object-fit-cover border flex-shrink-0" style="width:64px;height:64px;border-color:var(--hl-border);"/>' +
                  '<div class="d-flex flex-wrap gap-2">' +
                    '<label class="hl-btn-outline py-1 px-3 mb-0" style="min-height:38px;font-size:12px;cursor:pointer;background:transparent;">' +
                      D.iconSvg('upload', 14) +
                      '<span>Upload Photo</span>' +
                      '<input type="file" id="profile-photo-input" accept="image/*" class="d-none"/>' +
                    '</label>' +
                    (p.profile_picture
                      ? '<button type="button" data-action="reset-profile-avatar" class="hl-btn-outline py-1 px-3" style="min-height:38px;font-size:12px;background:transparent;">Use Gender Avatar</button>'
                      : '') +
                  '</div>' +
                '</div>' +

                '<div class="row g-3">' +
                  '<div class="col-12 col-sm-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Full Name</label><input type="text" id="prof-name" required minlength="2" value="' + D.escapeHtml(p.full_name) + '" class="form-control hl-input"/></div>' +
                  '<div class="col-12 col-sm-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Email (Read-only)</label><input type="email" disabled value="' + D.escapeHtml(user.email) + '" class="form-control hl-input"/></div>' +
                  '<div class="col-12 col-sm-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Date of Birth <span id="prof-age-label" class="tabular-nums opacity-75">(' + age + ' yrs)</span></label><input type="date" id="prof-dob" required value="' + D.escapeHtml(p.dob) + '" class="form-control hl-input"/></div>' +
                  '<div class="col-12 col-sm-6"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Mobile Number</label><input type="tel" id="prof-mobile" required minlength="10" value="' + D.escapeHtml(p.mobile) + '" class="form-control hl-input"/></div>' +
                  '<div class="col-12"><label class="form-label fw-semibold mb-1" style="font-size:12px;">Gender</label><div class="row g-2">' +
                    ['male', 'female', 'other'].map(function (g) {
                      var active = p.gender === g;
                      return '<div class="col-4"><button type="button" data-action="profile-gender" data-gender="' + g + '" class="w-100 text-capitalize ' + (active ? 'hl-btn-gradient' : 'hl-btn-outline') + '" style="min-height:40px;font-size:12px;">' + g + '</button></div>';
                    }).join('') +
                  '</div></div>' +
                '</div>' +

                '<div class="pt-3 hl-divider-top">' +
                  '<h3 class="fw-bold mb-2" style="font-size:0.875rem;">Personal Daily Fitness Goals</h3>' +
                  '<div class="row g-2">' +
                    goalFields.map(function (gf) {
                      return (
                        '<div class="col-6 col-sm-3">' +
                          '<label class="form-label fw-semibold mb-1" style="font-size:12px;">' + gf[1] + '</label>' +
                          '<input type="number" data-goal-key="' + gf[0] + '" step="' + gf[2] + '" value="' + D.escapeHtml(p.goals[gf[0]]) + '" class="form-control hl-input hl-input-sm tabular-nums"/>' +
                        '</div>'
                      );
                    }).join('') +
                  '</div>' +
                '</div>' +

                '<div><button type="submit" ' + (state.busy ? 'disabled' : '') + ' class="hl-btn-gradient">' + D.iconSvg('save', 16) + '<span>' + (state.busy ? 'Saving...' : 'Save Profile & Goals') + '</span></button></div>' +
              '</form>' +
            '</div>' +

            '<div class="hl-card">' +
              '<div class="d-flex align-items-center gap-2 mb-3"><span style="color:var(--hl-accent);">' + D.iconSvg('lock', 18) + '</span><h3 class="fw-bold mb-0" style="font-size:1rem;">Change Password</h3></div>' +
              '<form id="change-password-form" class="d-flex flex-column gap-3">' +
                '<div class="row g-2">' +
                  '<div class="col-12 col-sm-4">' +
                    '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Current Password *</label>' +
                    '<input type="' + (state.showChangePass ? 'text' : 'password') + '" id="cp-current" required value="' + D.escapeHtml(cp.current) + '" placeholder="Current" class="form-control hl-input hl-input-sm"/>' +
                  '</div>' +
                  '<div class="col-12 col-sm-4">' +
                    '<label class="form-label fw-semibold mb-1" style="font-size:12px;">New Password *</label>' +
                    '<input type="' + (state.showChangePass ? 'text' : 'password') + '" id="cp-new" required minlength="8" value="' + D.escapeHtml(cp.next) + '" placeholder="Min 8 strong" class="form-control hl-input hl-input-sm"/>' +
                  '</div>' +
                  '<div class="col-12 col-sm-4">' +
                    '<label class="form-label fw-semibold mb-1" style="font-size:12px;">Confirm New *</label>' +
                    '<input type="' + (state.showChangePass ? 'text' : 'password') + '" id="cp-confirm" required minlength="8" value="' + D.escapeHtml(cp.confirm) + '" placeholder="Re-enter new" class="form-control hl-input hl-input-sm"/>' +
                  '</div>' +
                '</div>' +
                '<div id="change-pw-meter">' + renderPasswordStrengthBox(cp.next, cp.confirm, true) + '</div>' +
                '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
                  '<button type="button" data-action="toggle-change-pass" class="hl-btn-outline py-1 px-3" style="min-height:36px;font-size:12px;background:transparent;">' +
                    D.iconSvg(state.showChangePass ? 'eyeOff' : 'eye', 14) + '<span>' + (state.showChangePass ? 'Hide Passwords' : 'Show Passwords') + '</span>' +
                  '</button>' +
                  '<button type="submit" ' + (state.busy ? 'disabled' : '') + ' class="hl-btn-primary" style="min-height:38px;font-size:12px;">' +
                    D.iconSvg('keyRound', 14) + '<span>Update Password</span>' +
                  '</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-5 d-flex flex-column gap-4">' +
            '<div class="hl-card d-flex flex-column gap-3">' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
                '<div class="d-flex align-items-center gap-2 min-w-0"><span style="color:var(--hl-accent);">' + D.iconSvg('fingerprint', 20) + '</span><h3 class="fw-bold mb-0" style="font-size:1rem;">Biometric &amp; Passkey Login</h3></div>' +
              '</div>' +
              '<p class="text-muted-hl mb-0" style="font-size:12px;">Register Hardware Biometrics (Face ID / Touch ID on direct HTTPS) or a 4–6 digit Quick-Unlock PIN Passkey (works everywhere, including inside preview iframes).</p>' +
              '<div class="d-flex flex-wrap gap-2">' +
                '<button type="button" data-action="register-passkey" class="hl-btn-primary py-1 px-3 flex-grow-1" style="min-height:38px;font-size:12px;">' + D.iconSvg('fingerprint', 14) + '<span>+ Hardware Passkey</span></button>' +
                '<button type="button" data-action="open-biometric-pin-setup" class="hl-btn-gradient py-1 px-3 flex-grow-1" style="min-height:38px;font-size:12px;">' + D.iconSvg('lock', 14) + '<span>+ Quick-Unlock PIN</span></button>' +
              '</div>' +
              (passkeys.length === 0
                ? '<div class="hl-surface-box p-3 text-muted-hl" style="font-size:12px;">No passkeys registered yet. Add a Quick-Unlock PIN or Hardware Passkey above for passwordless sign-in.</div>'
                : '<div class="hl-list-divide">' +
                    passkeys.map(function (pk) {
                      var kindLabel = pk.kind === 'pin' ? 'Device PIN Passkey' : 'WebAuthn Biometric';
                      return (
                        '<div class="py-2 d-flex align-items-center justify-content-between gap-2" style="font-size:12px;">' +
                          '<div class="min-w-0">' +
                            '<div class="fw-bold text-truncate">' + D.escapeHtml(pk.deviceName) + '</div>' +
                            '<div class="text-muted-hl">' + D.escapeHtml(kindLabel) + ' · Added ' + D.escapeHtml(String(pk.createdAt).slice(0, 10)) + '</div>' +
                          '</div>' +
                          '<button type="button" data-action="delete-passkey" data-id="' + D.escapeHtml(pk.id) + '" aria-label="Remove passkey" class="hl-trash-btn flex-shrink-0">' + D.iconSvg('trash', 16) + '</button>' +
                        '</div>'
                      );
                    }).join('') +
                  '</div>') +
            '</div>' +

            '<div class="hl-card d-flex flex-column gap-3">' +
              '<div class="d-flex align-items-center gap-2"><span style="color:var(--hl-secondary);">' + D.iconSvg('award', 20) + '</span><h3 class="fw-bold mb-0" style="font-size:1rem;">Achievement Badges</h3></div>' +
              '<div class="row g-2">' +
                badges.map(function (b) {
                  return (
                    '<div class="col-12 col-sm-6">' +
                      '<div class="' + (b.earned ? 'hl-soft-box' : 'hl-surface-box') + ' p-3 h-100" style="font-size:12px;opacity:' + (b.earned ? '1' : '0.62') + ';">' +
                        '<div class="fw-bold">' + D.escapeHtml(b.title) + '</div>' +
                        '<div class="text-muted-hl mt-1">' + D.escapeHtml(b.desc) + '</div>' +
                        '<div class="fw-semibold mt-2" style="color:' + (b.earned ? 'var(--hl-accent)' : 'var(--hl-text-muted)') + ';">' + (b.earned ? 'Earned' : 'In Progress') + '</div>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  // ── 13. SETTINGS PAGE ──────────────────────────────────────────────────────
  function renderSettingsPage(state) {
    var user = state.user;
    var appOrigin = (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin.indexOf('localhost') === -1 && String(window.location.protocol).indexOf('http') === 0)
      ? window.location.origin
      : D.SHARED_PUBLIC_URL;
    var pwabuilderUrl = 'https://www.pwabuilder.com/reportcard?site=' + encodeURIComponent(appOrigin);
    var bubblewrapCmd = 'npx @bubblewrap/cli init --manifest=' + appOrigin + '/manifest.webmanifest && npx @bubblewrap/cli build';

    return (
      '<div class="d-flex flex-column gap-4">' +
        C.pageBanner({
          icon: D.iconSvg('settings', 24),
          title: 'Settings, Themes & Sync',
          subtitle: 'Switch visual presets, manage privacy, back up Excel data, sync Google Sheets, or package for Android.',
          metricLabel: 'Active Theme',
          metricValue: D.THEME_META[user.theme_preset].name,
        }) +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100 d-flex flex-column gap-4">' +
              '<div class="d-flex align-items-center gap-2"><span style="color:var(--hl-accent);">' + D.iconSvg('palette', 20) + '</span><h2 class="fw-bold mb-0" style="font-size:1.125rem;">Theme Presets &amp; Display Mode</h2></div>' +
              '<div class="row g-3">' +
                ['theme_b', 'theme_a'].map(function (preset) {
                  var meta = D.THEME_META[preset];
                  var active = user.theme_preset === preset;
                  return (
                    '<div class="col-12 col-sm-6">' +
                      '<button type="button" data-action="set-theme" data-theme="' + preset + '" class="w-100 p-3 text-start ' + (active ? 'hl-soft-box' : 'hl-surface-box') + '" ' +
                      'style="border-color:' + (active ? 'var(--hl-accent)' : 'var(--hl-border)') + ';color:var(--hl-text);cursor:pointer;">' +
                        '<div class="d-flex align-items-center justify-content-between"><span class="fw-bold" style="font-size:0.875rem;">' + D.escapeHtml(meta.name) + '</span>' + (active ? '<span style="color:var(--hl-accent);">' + D.iconSvg('check', 16) + '</span>' : '') + '</div>' +
                        '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">' + D.escapeHtml(meta.subtitle) + '</p>' +
                        '<div class="mt-3 d-flex align-items-center gap-2">' +
                          meta.palette.map(function (hex) {
                            return '<span class="rounded-circle border" style="width:20px;height:20px;background-color:' + hex + ';border-color:rgba(0,0,0,0.15) !important;"></span>';
                          }).join('') +
                        '</div>' +
                      '</button>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
              '<div class="pt-3 hl-divider-top d-flex flex-wrap align-items-center justify-content-between gap-3">' +
                '<div><div class="fw-bold" style="font-size:0.875rem;">Light / Dark Mode</div><div class="text-muted-hl" style="font-size:12px;">Optimized contrast in both daylight and night environments.</div></div>' +
                '<div class="d-flex gap-2">' +
                  '<button type="button" data-action="set-dark" data-dark="0" class="' + (!user.dark_mode ? 'hl-btn-primary' : 'hl-btn-outline') + '" style="min-height:40px;font-size:12px;">' + D.iconSvg('sun', 14) + '<span>Light</span></button>' +
                  '<button type="button" data-action="set-dark" data-dark="1" class="' + (user.dark_mode ? 'hl-btn-primary' : 'hl-btn-outline') + '" style="min-height:40px;font-size:12px;">' + D.iconSvg('moon', 14) + '<span>Dark</span></button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-5">' +
            '<div class="hl-card h-100 d-flex flex-column gap-4">' +
              '<div>' +
                '<div class="d-flex align-items-center gap-2 mb-2"><span style="color:var(--hl-accent);">' + D.iconSvg('globe', 16) + '</span><h3 class="fw-bold mb-0" style="font-size:1rem;">Timezone &amp; App Install</h3></div>' +
                '<select id="settings-timezone" class="form-select hl-input">' +
                  D.TIMEZONES.map(function (tz) {
                    return '<option value="' + tz + '" ' + (user.timezone === tz ? 'selected' : '') + '>' + tz + '</option>';
                  }).join('') +
                '</select>' +
              '</div>' +
              '<div class="pt-3 hl-divider-top d-flex flex-column gap-2">' +
                '<div class="d-flex align-items-center gap-2 fw-bold" style="font-size:0.875rem;"><span style="color:var(--hl-secondary);">' + D.iconSvg('shield', 16) + '</span><span>Privacy Controls</span></div>' +
                [
                  ['shareWeightInReports', 'Include weight in shared reports'],
                  ['shareBodyMeasurements', 'Include body measurements in backups'],
                  ['allowLocalReminders', 'Enable browser reminder notifications'],
                ].map(function (p) {
                  return (
                    '<label class="d-flex align-items-center justify-content-between py-1 mb-0" style="font-size:12px;cursor:pointer;">' +
                      '<span>' + p[1] + '</span>' +
                      '<input type="checkbox" data-privacy-key="' + p[0] + '" class="form-check-input mt-0" ' + (user.privacy[p[0]] ? 'checked' : '') + '/>' +
                    '</label>'
                  );
                }).join('') +
              '</div>' +
              '<div class="pt-3 hl-divider-top">' + renderPwaInstallButton(state.pwa, false) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="row g-4">' +
          '<div class="col-12 col-lg-5">' +
            '<div class="hl-card h-100 d-flex flex-column gap-3 min-w-0">' +
              '<div class="d-flex align-items-center gap-2"><span style="color:var(--hl-secondary);">' + D.iconSvg('fileSpreadsheet', 20) + '</span><h3 class="fw-bold mb-0" style="font-size:1rem;">Excel Workbook (.xlsx) Backup</h3></div>' +
              '<p class="text-muted-hl mb-0" style="font-size:12px;line-height:1.5;">All 10 worksheets (Users, Daily_Activities, Water_Tracking, Food_Tracking, Exercise_Tracking, Sleep_Tracking, Body_Tracking, Custom_Habits, Notifications, Daily_Reports) are stored in your local multi-sheet Excel database.</p>' +
              '<div class="d-flex flex-wrap gap-2">' +
                '<button type="button" data-action="export-excel" class="hl-btn-gradient" style="font-size:12px;">' + D.iconSvg('fileSpreadsheet', 16) + '<span>Download Excel (.xlsx)</span></button>' +
                '<label class="hl-btn-outline mb-0" style="font-size:12px;cursor:pointer;background:transparent;">' +
                  D.iconSvg('upload', 16) +
                  '<span>Restore Excel (.xlsx)</span>' +
                  '<input type="file" id="settings-excel-import" accept=".xlsx,.xls" class="d-none"/>' +
                '</label>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="col-12 col-lg-7">' +
            '<div class="hl-card h-100 d-flex flex-column gap-3 min-w-0 overflow-hidden">' +
              '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
                '<div class="min-w-0">' +
                  '<h3 class="fw-bold mb-0" style="font-size:1rem;">Google Sheets &amp; Apps Script Sync</h3>' +
                  '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Deploy the provided Code.gs in your Google Sheet as a Web App, then paste its URL below to sync all 10 worksheets.</p>' +
                '</div>' +
                '<div class="d-flex flex-wrap gap-2">' +
                  '<button type="button" data-action="copy-code-gs" class="hl-btn-outline py-1 px-3" style="min-height:36px;font-size:12px;background:transparent;">' + D.iconSvg('copy', 14) + '<span>Copy Code.gs</span></button>' +
                  '<button type="button" data-action="toggle-code-gs" class="hl-btn-outline py-1 px-3" style="min-height:36px;font-size:12px;background:transparent;">' + (state.showAppsScriptCode ? 'Hide Script' : 'View Script') + '</button>' +
                '</div>' +
              '</div>' +
              '<form id="sheets-sync-form" class="row g-2">' +
                '<div class="col-12 col-sm-8"><input type="url" id="sheets-url" required value="' + D.escapeHtml(user.apps_script_url || D.DEFAULT_APPS_SCRIPT_URL) + '" placeholder="https://script.google.com/macros/s/.../exec" class="form-control hl-input"/></div>' +
                '<div class="col-12 col-sm-4"><input type="password" id="sheets-secret" placeholder="API_SECRET (optional)" class="form-control hl-input"/></div>' +
                '<div class="col-12"><button type="submit" ' + (state.busy ? 'disabled' : '') + ' class="hl-btn-primary">' + D.iconSvg('refresh', 16) + '<span>' + (state.busy ? 'Syncing Worksheets...' : 'Sync Google Sheets') + '</span></button></div>' +
              '</form>' +
              (state.showAppsScriptCode
                ? '<pre class="hl-surface-box p-3 mb-0 font-mono overflow-auto" style="max-height:240px;max-width:100%;font-size:11px;">' + D.escapeHtml(state.appsScriptCode || D.GOOGLE_APPS_SCRIPT_CODE) + '</pre>'
                : '') +
            '</div>' +
          '</div>' +
        '</div>' +

        // Android APK section
        '<div class="hl-card d-flex flex-column gap-3 min-w-0 overflow-hidden">' +
          '<div class="d-flex flex-wrap align-items-center justify-content-between gap-3">' +
            '<div class="d-flex align-items-center gap-3 min-w-0">' +
              '<div class="rounded-3 d-flex align-items-center justify-content-center text-white flex-shrink-0" style="width:40px;height:40px;background:var(--hl-gradient);">' + D.iconSvg('smartphone', 20) + '</div>' +
              '<div class="min-w-0">' +
                '<h3 class="fw-bold mb-0" style="font-size:1rem;">Android App &amp; APK Download</h3>' +
                '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Install directly on Android Chrome or package your live app into a signed .apk via PWABuilder or Bubblewrap CLI.</p>' +
              '</div>' +
            '</div>' +
            '<div class="d-flex flex-wrap align-items-center gap-2">' +
              renderPwaInstallButton(state.pwa, false) +
              '<button type="button" data-action="download-android-zip-default" class="hl-btn-outline" style="font-size:12px;"><span style="color:var(--hl-secondary);">' + D.iconSvg('folderArchive', 14) + '</span><span>Android Project (.zip)</span></button>' +
              '<a href="' + D.escapeHtml(pwabuilderUrl) + '" target="_blank" rel="noopener noreferrer" class="hl-btn-gradient" style="font-size:12px;">' + D.iconSvg('externalLink', 14) + '<span>Generate .APK</span></a>' +
            '</div>' +
          '</div>' +
          '<div class="hl-muted-box p-3 d-flex flex-column gap-2 min-w-0 overflow-hidden">' +
            '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2">' +
              '<div class="d-flex align-items-center gap-2 fw-bold" style="font-size:12px;"><span style="color:var(--hl-accent);">' + D.iconSvg('terminal', 16) + '</span><span>Local Android Studio / Bubblewrap CLI (.apk build)</span></div>' +
              '<button type="button" data-action="copy-settings-cli" class="hl-btn-outline py-1 px-3" style="min-height:34px;font-size:12px;background-color:var(--hl-surface);">' + D.iconSvg('copy', 14) + '<span>Copy Command</span></button>' +
            '</div>' +
            '<pre id="settings-bubblewrap-cmd" class="hl-surface-box p-2 mb-0 font-mono overflow-x-auto" style="font-size:11px;max-width:100%;">' + D.escapeHtml(bubblewrapCmd) + '</pre>' +
            '<p class="text-muted-hl mb-0" style="font-size:11px;line-height:1.45;">Note: This browser workspace does not include Java JDK or the Android SDK, so signed .apk packages are generated via PWABuilder (using your public app URL) or locally with Bubblewrap CLI.</p>' +
          '</div>' +
        '</div>' +

        // Danger zone
        '<div class="hl-card" style="border-color:rgba(225,29,72,0.4);">' +
          '<div class="d-flex flex-wrap align-items-center justify-content-between gap-3">' +
            '<div>' +
              '<h3 class="fw-bold mb-0" style="font-size:1rem;color:#e11d48;">Delete Account &amp; All Health Data</h3>' +
              '<p class="text-muted-hl mb-0 mt-1" style="font-size:12px;">Permanently remove your user profile, passkeys, and all rows across every worksheet.</p>' +
            '</div>' +
            '<button type="button" data-action="delete-account" class="hl-btn-danger" style="font-size:12px;">' + D.iconSvg('trash', 16) + '<span>Delete My Data</span></button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPage(pageId, state) {
    switch (pageId) {
      case 'dashboard': return renderDashboardPage(state);
      case 'activities': return renderDailyActivitiesPage(state);
      case 'water': return renderWaterTrackerPage(state);
      case 'exercise': return renderExercisePage(state);
      case 'nutrition': return renderNutritionPage(state);
      case 'sugar': return renderSugarTrackerPage(state);
      case 'sleep': return renderSleepTrackerPage(state);
      case 'habits': return renderHabitTrackerPage(state);
      case 'body': return renderBodyPage(state);
      case 'reports': return renderReportsPage(state);
      case 'notifications': return renderNotificationsPage(state);
      case 'profile': return renderProfilePage(state);
      case 'settings': return renderSettingsPage(state);
      default: return renderDashboardPage(state);
    }
  }

  global.HLPages = {
    renderAuthView: renderAuthView,
    renderAppLockView: renderAppLockView,
    renderShellLayout: renderShellLayout,
    renderWelcomeModal: renderWelcomeModal,
    renderAndroidModal: renderAndroidModal,
    renderBiometricModal: renderBiometricModal,
    renderReminderAlertBanner: renderReminderAlertBanner,
    renderPasswordStrengthBox: renderPasswordStrengthBox,
    renderPage: renderPage,
    renderActivitiesListHtml: renderActivitiesListHtml,
    renderNutritionCatalogListHtml: renderNutritionCatalogListHtml,
  };
})(window);
