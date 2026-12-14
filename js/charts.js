(function (global) {
  'use strict';

  var D = global.HLData;
  var uidSeq = 0;
  function nextId(prefix) {
    uidSeq += 1;
    return (prefix || 'hl_svg_') + uidSeq;
  }

  function brandMark(size, extraClass) {
    var s = size || 34;
    var gid = nextId('hl_bm_');
    return (
      '<svg width="' + s + '" height="' + s + '" viewBox="0 0 40 40" fill="none" aria-hidden="true" ' +
      'class="flex-shrink-0 ' + (extraClass || '') + '">' +
        '<defs>' +
          '<linearGradient id="' + gid + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="var(--hl-primary)"/>' +
            '<stop offset="52%" stop-color="var(--hl-accent)"/>' +
            '<stop offset="100%" stop-color="var(--hl-secondary)"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect x="2" y="2" width="36" height="36" rx="12" fill="url(#' + gid + ')"/>' +
        '<path d="M20 30.5s-9.2-5.4-9.2-12.1a5.2 5.2 0 0 1 9.2-3.3 5.2 5.2 0 0 1 9.2 3.3c0 6.7-9.2 12.1-9.2 12.1z" fill="#ffffff" fill-opacity="0.18"/>' +
        '<path d="M9 21h4.8l2.5-5.6 3.7 10.2 2.9-6.8 2 2.2H31" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="29.5" cy="11.5" r="2" fill="#ffffff" fill-opacity="0.92"/>' +
      '</svg>'
    );
  }

  function progressRing(opts) {
    opts = opts || {};
    var percent = Number(opts.percent || 0);
    var size = opts.size || 128;
    var strokeWidth = opts.strokeWidth || 10;
    var color = opts.color || 'var(--hl-accent)';
    var useGradient = opts.gradient !== false;
    var label = opts.label != null ? opts.label : Math.max(0, Math.min(100, Math.round(percent))) + '%';
    var sublabel = opts.sublabel || '';
    var labelClass = opts.labelClass || (size <= 54 ? 'fs-11' : 'fs-5');

    var gid = nextId('hl_pr_');
    var clamped = Math.max(0, Math.min(100, percent));
    var r = (size - strokeWidth) / 2;
    var circumference = 2 * Math.PI * r;
    var offset = circumference - (clamped / 100) * circumference;

    return (
      '<div class="position-relative d-inline-flex align-items-center justify-content-center flex-shrink-0" ' +
      'style="width:' + size + 'px;height:' + size + 'px;">' +
        '<svg width="' + size + '" height="' + size + '" style="transform:rotate(-90deg);">' +
          '<defs>' +
            '<linearGradient id="' + gid + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
              '<stop offset="0%" stop-color="var(--hl-primary)"/>' +
              '<stop offset="55%" stop-color="var(--hl-accent)"/>' +
              '<stop offset="100%" stop-color="var(--hl-secondary)"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" fill="none" ' +
          'stroke="var(--hl-ring-track)" stroke-width="' + strokeWidth + '"/>' +
          '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" fill="none" ' +
          'stroke="' + (useGradient ? 'url(#' + gid + ')' : color) + '" stroke-width="' + strokeWidth + '" ' +
          'stroke-dasharray="' + circumference + '" stroke-dashoffset="' + offset + '" stroke-linecap="round" ' +
          'style="transition:stroke-dashoffset 0.5s ease-out;"/>' +
        '</svg>' +
        '<div class="position-absolute top-0 start-0 end-0 bottom-0 d-flex flex-column align-items-center justify-content-center text-center px-1">' +
          '<span class="font-display fw-bold tabular-nums lh-1 ' + labelClass + '" style="' + (size <= 54 ? 'font-size:11px;' : '') + '">' +
            D.escapeHtml(label) +
          '</span>' +
          (sublabel
            ? '<span class="mt-1 fw-medium" style="font-size:11px;color:var(--hl-text-muted);">' + D.escapeHtml(sublabel) + '</span>'
            : '') +
        '</div>' +
      '</div>'
    );
  }

  function concentricRings(opts) {
    opts = opts || {};
    var waterPct = Number(opts.waterPct || 0);
    var exercisePct = Number(opts.exercisePct || 0);
    var habitsPct = Number(opts.habitsPct || 0);
    var overallPct = Number(opts.overallPct || 0);
    var size = opts.size || 148;
    var inverted = Boolean(opts.inverted);
    var isBlue = opts.theme === 'theme_a';

    var gw = nextId('hl_crw_');
    var gm = nextId('hl_crm_');
    var gh = nextId('hl_crh_');

    var rings = [
      { pct: Math.max(4, Math.min(100, waterPct)), r: size * 0.43, stroke: 10, url: 'url(#' + gw + ')' },
      { pct: Math.max(4, Math.min(100, exercisePct)), r: size * 0.33, stroke: 10, url: 'url(#' + gm + ')' },
      { pct: Math.max(4, Math.min(100, habitsPct)), r: size * 0.23, stroke: 9, url: 'url(#' + gh + ')' },
    ];

    var ringsSvg = rings.map(function (ring) {
      var circ = 2 * Math.PI * ring.r;
      var offset = circ - (ring.pct / 100) * circ;
      return (
        '<g>' +
          '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + ring.r + '" fill="none" ' +
          'stroke="' + (inverted ? 'rgba(255,255,255,0.22)' : 'var(--hl-ring-track)') + '" ' +
          'stroke-width="' + ring.stroke + '" opacity="' + (inverted ? '1' : '0.7') + '"/>' +
          '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + ring.r + '" fill="none" ' +
          'stroke="' + ring.url + '" stroke-width="' + ring.stroke + '" stroke-dasharray="' + circ + '" ' +
          'stroke-dashoffset="' + offset + '" stroke-linecap="round" style="transition:stroke-dashoffset 0.7s ease-out;"/>' +
        '</g>'
      );
    }).join('');

    return (
      '<div class="position-relative d-inline-flex align-items-center justify-content-center flex-shrink-0" ' +
      'style="width:' + size + 'px;height:' + size + 'px;">' +
        '<svg width="' + size + '" height="' + size + '" style="transform:rotate(-90deg);">' +
          '<defs>' +
            '<linearGradient id="' + gw + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
              '<stop offset="0%" stop-color="' + (inverted ? (isBlue ? '#7dd3fc' : '#fbcfe8') : 'var(--hl-accent)') + '"/>' +
              '<stop offset="100%" stop-color="' + (inverted ? (isBlue ? '#38bdf8' : '#f9a8d4') : 'var(--hl-secondary)') + '"/>' +
            '</linearGradient>' +
            '<linearGradient id="' + gm + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
              '<stop offset="0%" stop-color="' + (inverted ? '#ffffff' : 'var(--hl-primary)') + '"/>' +
              '<stop offset="100%" stop-color="' + (inverted ? (isBlue ? '#e0f2fe' : '#fce7f3') : 'var(--hl-accent)') + '"/>' +
            '</linearGradient>' +
            '<linearGradient id="' + gh + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
              '<stop offset="0%" stop-color="' + (inverted ? (isBlue ? '#5eead4' : '#86efac') : 'var(--hl-secondary)') + '"/>' +
              '<stop offset="100%" stop-color="' + (inverted ? (isBlue ? '#99f6e4' : '#fde68a') : '#10b981') + '"/>' +
            '</linearGradient>' +
          '</defs>' +
          ringsSvg +
        '</svg>' +
        '<div class="position-absolute top-0 start-0 end-0 bottom-0 d-flex flex-column align-items-center justify-content-center text-center">' +
          '<span class="font-display fw-bolder tabular-nums lh-1" style="font-size:1.125rem;' + (inverted ? 'color:#ffffff;' : '') + '">' +
            Math.round(overallPct) + '%' +
          '</span>' +
          '<span class="fw-medium mt-1" style="font-size:10px;color:' + (inverted ? 'rgba(255,255,255,0.85)' : 'var(--hl-text-muted)') + ';">Score</span>' +
        '</div>' +
      '</div>'
    );
  }

  function segmentedMacroRing(opts) {
    opts = opts || {};
    var carbsG = Number(opts.carbsG || 0);
    var proteinG = Number(opts.proteinG || 0);
    var fatG = Number(opts.fatG || 0);
    var calories = Number(opts.calories || 0);
    var size = opts.size || 128;
    var strokeWidth = opts.strokeWidth || 12;

    var r = (size - strokeWidth) / 2;
    var circumference = 2 * Math.PI * r;
    var total = carbsG + proteinG + fatG;
    var gap = total > 0 ? 4 : 0;

    var segments = total > 0
      ? [
          { value: carbsG, color: '#f59e0b' },
          { value: proteinG, color: 'var(--hl-accent)' },
          { value: fatG, color: 'var(--hl-secondary)' },
        ]
      : [];

    var cumulative = 0;
    var segSvg = segments.map(function (seg) {
      var rawLen = (seg.value / total) * circumference;
      var drawLen = Math.max(0, rawLen - gap);
      var dashArray = drawLen + ' ' + circumference;
      var dashOffset = -cumulative;
      cumulative += rawLen;
      if (seg.value <= 0) return '';
      return (
        '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" fill="none" ' +
        'stroke="' + seg.color + '" stroke-width="' + strokeWidth + '" stroke-dasharray="' + dashArray + '" ' +
        'stroke-dashoffset="' + dashOffset + '" stroke-linecap="round" style="transition:all 0.5s ease-out;"/>'
      );
    }).join('');

    return (
      '<div class="position-relative d-inline-flex align-items-center justify-content-center flex-shrink-0" ' +
      'style="width:' + size + 'px;height:' + size + 'px;">' +
        '<svg width="' + size + '" height="' + size + '" style="transform:rotate(-90deg);">' +
          '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" fill="none" ' +
          'stroke="var(--hl-ring-track)" stroke-width="' + strokeWidth + '"/>' +
          segSvg +
        '</svg>' +
        '<div class="position-absolute top-0 start-0 end-0 bottom-0 d-flex flex-column align-items-center justify-content-center text-center px-2">' +
          '<span class="font-display fw-bolder tabular-nums lh-1" style="font-size:1.25rem;">' + Math.round(calories) + '</span>' +
          '<span class="mt-1 fw-medium" style="font-size:11px;color:var(--hl-text-muted);">kcal est.</span>' +
        '</div>' +
      '</div>'
    );
  }

  function waterWaveVessel(opts) {
    opts = opts || {};
    var percent = Number(opts.percent || 0);
    var litresLabel = opts.litresLabel || '0.00 L';
    var size = opts.size || 148;

    var clipId = nextId('hl_wvc_');
    var waveA = nextId('hl_wva_');
    var waveB = nextId('hl_wvb_');
    var clamped = Math.max(4, Math.min(100, percent));
    var fillY = 128 - (clamped / 100) * 104;

    return (
      '<div class="position-relative d-inline-flex align-items-center justify-content-center flex-shrink-0" ' +
      'style="width:' + size + 'px;height:' + size + 'px;">' +
        '<svg viewBox="0 0 140 140" class="w-100 h-100">' +
          '<defs>' +
            '<clipPath id="' + clipId + '"><rect x="18" y="10" width="104" height="120" rx="28"/></clipPath>' +
            '<linearGradient id="' + waveA + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
              '<stop offset="0%" stop-color="var(--hl-accent)"/>' +
              '<stop offset="100%" stop-color="var(--hl-secondary)"/>' +
            '</linearGradient>' +
            '<linearGradient id="' + waveB + '" x1="0%" y1="0%" x2="0%" y2="100%">' +
              '<stop offset="0%" stop-color="var(--hl-primary)" stop-opacity="0.45"/>' +
              '<stop offset="100%" stop-color="var(--hl-accent)" stop-opacity="0.7"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<rect x="18" y="10" width="104" height="120" rx="28" fill="var(--hl-surface-muted)" stroke="var(--hl-border)" stroke-width="2"/>' +
          '<g clip-path="url(#' + clipId + ')">' +
            '<g class="hl-wave-anim-slow">' +
              '<path d="M 0 ' + (fillY + 3) + ' Q 35 ' + (fillY - 7) + ', 70 ' + (fillY + 3) + ' T 140 ' + (fillY + 3) + ' T 210 ' + (fillY + 3) + ' T 280 ' + (fillY + 3) + ' L 280 140 L 0 140 Z" fill="url(#' + waveB + ')"/>' +
            '</g>' +
            '<g class="hl-wave-anim">' +
              '<path d="M 0 ' + fillY + ' Q 35 ' + (fillY + 8) + ', 70 ' + fillY + ' T 140 ' + fillY + ' T 210 ' + fillY + ' T 280 ' + fillY + ' L 280 140 L 0 140 Z" fill="url(#' + waveA + ')" opacity="0.88"/>' +
            '</g>' +
            '<circle cx="44" cy="' + Math.min(116, fillY + 26) + '" r="2.5" fill="#ffffff" fill-opacity="0.45"/>' +
            '<circle cx="90" cy="' + Math.min(118, fillY + 38) + '" r="3.5" fill="#ffffff" fill-opacity="0.35"/>' +
            '<circle cx="64" cy="' + Math.min(112, fillY + 18) + '" r="1.8" fill="#ffffff" fill-opacity="0.55"/>' +
          '</g>' +
          '<path d="M32 24v46" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-opacity="0.4"/>' +
        '</svg>' +
        '<div class="position-absolute top-0 start-0 end-0 bottom-0 d-flex flex-column align-items-center justify-content-center text-center px-3" style="pointer-events:none;">' +
          '<span class="font-display fw-bolder tabular-nums lh-1" style="font-size:1.125rem;text-shadow:0 1px 2px rgba(0,0,0,0.15);">' + D.escapeHtml(litresLabel) + '</span>' +
          '<span class="mt-1 fw-bold tabular-nums px-2 py-1 rounded-2" style="font-size:11px;background-color:color-mix(in srgb, var(--hl-surface) 82%, transparent);color:var(--hl-text);">' +
            Math.round(percent) + '% goal' +
          '</span>' +
        '</div>' +
      '</div>'
    );
  }

  function sleepHorizonArc(opts) {
    opts = opts || {};
    var bedtime = opts.bedtime || '22:30';
    var wakeup = opts.wakeup || '06:30';
    var durationMin = Number(opts.durationMin || 0);
    var goalHours = Number(opts.goalHours || 8);

    var arcId = nextId('hl_sha_');
    var hrs = durationMin / 60;
    var pct = Math.max(0.08, Math.min(1, hrs / Math.max(1, goalHours)));
    var r = 74;
    var semiCircumference = Math.PI * r;
    var drawLen = pct * semiCircumference;

    return (
      '<div class="hl-muted-box p-3 position-relative overflow-hidden">' +
        '<svg viewBox="0 0 220 112" class="w-100 d-block mx-auto" style="max-width:260px;">' +
          '<defs>' +
            '<linearGradient id="' + arcId + '" x1="0%" y1="0%" x2="100%" y2="0%">' +
              '<stop offset="0%" stop-color="var(--hl-primary)"/>' +
              '<stop offset="55%" stop-color="var(--hl-accent)"/>' +
              '<stop offset="100%" stop-color="var(--hl-secondary)"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<circle cx="44" cy="26" r="1.4" fill="var(--hl-accent)" opacity="0.55"/>' +
          '<circle cx="152" cy="20" r="1.3" fill="var(--hl-secondary)" opacity="0.6"/>' +
          '<circle cx="178" cy="34" r="1.6" fill="var(--hl-accent)" opacity="0.45"/>' +
          '<path d="M107 14 a8 8 0 1 0 9 11 a6.5 6.5 0 1 1 -9 -11 z" fill="var(--hl-accent)" opacity="0.65"/>' +
          '<line x1="20" y1="92" x2="200" y2="92" stroke="var(--hl-border)" stroke-width="1.5" stroke-dasharray="4 4"/>' +
          '<path d="M 36 92 A 74 74 0 0 1 184 92" fill="none" stroke="var(--hl-ring-track)" stroke-width="10" stroke-linecap="round"/>' +
          '<path d="M 36 92 A 74 74 0 0 1 184 92" fill="none" stroke="url(#' + arcId + ')" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + drawLen + ' ' + semiCircumference + '" style="transition:all 0.5s ease-out;"/>' +
          '<circle cx="36" cy="92" r="7" fill="var(--hl-primary)" stroke="#ffffff" stroke-width="2"/>' +
          '<circle cx="184" cy="92" r="7" fill="var(--hl-secondary)" stroke="#ffffff" stroke-width="2"/>' +
        '</svg>' +
        '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 px-2 fw-semibold" style="font-size:12px;margin-top:-6px;">' +
          '<div class="tabular-nums"><span class="opacity-75 fw-normal">Bed: </span>' + D.escapeHtml(bedtime) + '</div>' +
          '<div class="font-display fw-bolder tabular-nums" style="font-size:14px;color:var(--hl-accent);">' +
            Math.floor(durationMin / 60) + 'h ' + (durationMin % 60) + 'm' +
          '</div>' +
          '<div class="tabular-nums"><span class="opacity-75 fw-normal">Wake: </span>' + D.escapeHtml(wakeup) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function weightTrendChart(chartPoints) {
    if (!chartPoints || chartPoints.length === 0) {
      return emptyState({
        icon: D.iconSvg('ruler', 24),
        title: 'No measurements recorded yet',
        description: 'Log your first measurement to visualize progress over time.',
      });
    }
    var weights = chartPoints.map(function (p) { return Number(p.weight_kg || 0); });
    var minW = Math.min.apply(null, weights) - 2;
    var maxW = Math.max.apply(null, weights) + 2;
    var areaGradId = nextId('hl_wtg_');

    var coords = chartPoints.map(function (p, idx) {
      var x = chartPoints.length === 1 ? 250 : (idx / (chartPoints.length - 1)) * 450 + 25;
      var y = 148 - ((Number(p.weight_kg) - minW) / Math.max(1, maxW - minW)) * 116;
      return { x: x, y: y, p: p };
    });

    var polyPoints = coords.map(function (c) { return c.x + ',' + c.y; }).join(' ');
    var areaPoints = coords.length > 1
      ? coords[0].x + ',156 ' + polyPoints + ' ' + coords[coords.length - 1].x + ',156'
      : '';

    var circles = coords.map(function (c) {
      return (
        '<g>' +
          '<circle cx="' + c.x + '" cy="' + c.y + '" r="8" fill="var(--hl-accent)" fill-opacity="0.18"/>' +
          '<circle cx="' + c.x + '" cy="' + c.y + '" r="4.5" fill="var(--hl-primary)" stroke="#ffffff" stroke-width="1.5"/>' +
          '<text x="' + c.x + '" y="' + (c.y - 12) + '" text-anchor="middle" font-size="11" fill="currentColor" font-weight="700">' +
            D.escapeHtml(c.p.weight_kg) + 'kg' +
          '</text>' +
          '<text x="' + c.x + '" y="174" text-anchor="middle" font-size="10" fill="var(--hl-text-muted)">' +
            D.escapeHtml(String(c.p.date || '').slice(5)) +
          '</text>' +
        '</g>'
      );
    }).join('');

    return (
      '<svg viewBox="0 0 500 184" class="w-100" style="height:180px;overflow:visible;">' +
        '<defs>' +
          '<linearGradient id="' + areaGradId + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="var(--hl-accent)" stop-opacity="0.32"/>' +
            '<stop offset="100%" stop-color="var(--hl-secondary)" stop-opacity="0.02"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<line x1="20" y1="45" x2="480" y2="45" stroke="var(--hl-border)" stroke-dasharray="4 4" stroke-width="1"/>' +
        '<line x1="20" y1="100" x2="480" y2="100" stroke="var(--hl-border)" stroke-dasharray="4 4" stroke-width="1"/>' +
        '<line x1="20" y1="156" x2="480" y2="156" stroke="var(--hl-border)" stroke-width="1"/>' +
        (coords.length > 1
          ? '<polygon points="' + areaPoints + '" fill="url(#' + areaGradId + ')"/>' +
            '<polyline fill="none" stroke="var(--hl-accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="' + polyPoints + '"/>'
          : '') +
        circles +
      '</svg>'
    );
  }

  function dateRibbon(selectedDate, tz) {
    var baseDate = new Date(selectedDate + 'T12:00:00Z');
    var todayIso = D.formatDateInTz(new Date(), tz || 'Asia/Kolkata');

    var daysHtml = '';
    for (var i = 0; i < 7; i++) {
      var d = new Date(baseDate);
      d.setUTCDate(baseDate.getUTCDate() - 3 + i);
      var iso = d.toISOString().slice(0, 10);
      var weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(d);
      var dayNum = new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: 'UTC' }).format(d);
      var active = iso === selectedDate;
      var isToday = iso === todayIso;
      daysHtml += (
        '<button type="button" data-action="select-date" data-date="' + iso + '" ' +
        'class="hl-date-day-btn ' + (active ? 'active ' : '') + (!active && isToday ? 'is-today' : '') + '">' +
          '<span style="font-size:10px;font-weight:500;line-height:1;opacity:' + (active ? '0.92' : '0.68') + ';">' + weekday + '</span>' +
          '<span class="mt-1 fw-bold tabular-nums lh-1" style="font-size:13px;">' + dayNum + '</span>' +
        '</button>'
      );
    }

    return (
      '<div class="hl-date-ribbon">' +
        '<button type="button" data-action="shift-week" data-delta="-7" aria-label="Previous week" ' +
        'class="hl-btn-outline hl-date-nav-arrow flex-shrink-0">' +
          D.iconSvg('chevronLeft', 16) +
        '</button>' +
        '<div class="hl-date-days-grid">' + daysHtml + '</div>' +
        '<button type="button" data-action="shift-week" data-delta="7" aria-label="Next week" ' +
        'class="hl-btn-outline hl-date-nav-arrow flex-shrink-0">' +
          D.iconSvg('chevronRight', 16) +
        '</button>' +
      '</div>'
    );
  }

  function pageBanner(opts) {
    opts = opts || {};
    var metricHtml = '';
    if (opts.metricValue) {
      metricHtml = (
        '<div class="hl-soft-box px-3 py-2 text-md-end">' +
          (opts.metricLabel ? '<div class="text-muted-hl fw-medium" style="font-size:11px;">' + D.escapeHtml(opts.metricLabel) + '</div>' : '') +
          '<div class="font-display fw-bolder tabular-nums" style="font-size:1.05rem;color:var(--hl-accent);">' +
            D.escapeHtml(opts.metricValue) +
          '</div>' +
        '</div>'
      );
    }

    return (
      '<div class="hl-banner-mesh rounded-4 border p-3 p-sm-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3" ' +
      'style="border-color:var(--hl-border);border-radius:1.5rem !important;">' +
        '<div class="hl-accent-topbar" aria-hidden="true"></div>' +
        '<svg aria-hidden="true" viewBox="0 0 380 140" class="position-absolute top-0 end-0 h-100" style="width:min(360px,86%);opacity:0.24;pointer-events:none;">' +
          '<circle cx="305" cy="24" r="102" fill="none" stroke="var(--hl-secondary)" stroke-width="1.5"/>' +
          '<circle cx="305" cy="24" r="72" fill="none" stroke="var(--hl-accent)" stroke-width="1.5" stroke-dasharray="6 6"/>' +
          '<circle cx="305" cy="24" r="42" fill="none" stroke="var(--hl-primary)" stroke-width="1.5"/>' +
          '<path d="M270 24 C290 6, 320 6, 336 24 C320 42, 290 42, 270 24 Z" fill="var(--hl-secondary)" fill-opacity="0.22"/>' +
          '<path d="M90 128 Q 175 72, 248 110 T 380 78" fill="none" stroke="var(--hl-secondary)" stroke-width="1.4"/>' +
        '</svg>' +
        '<div class="position-relative d-flex align-items-start align-items-sm-center gap-3 min-w-0" style="z-index:2;">' +
          '<div class="rounded-4 d-flex align-items-center justify-content-center text-white flex-shrink-0 shadow-sm" ' +
          'style="width:46px;height:46px;background:var(--hl-gradient);">' +
            (opts.icon || '') +
          '</div>' +
          '<div class="min-w-0">' +
            '<h2 class="font-display fw-bolder mb-0 text-balance" style="font-size:clamp(1.05rem,2vw,1.25rem);letter-spacing:-0.01em;">' + D.escapeHtml(opts.title) + '</h2>' +
            '<p class="mb-0 mt-1 text-muted-hl" style="font-size:0.84rem;line-height:1.4;">' + D.escapeHtml(opts.subtitle) + '</p>' +
          '</div>' +
        '</div>' +
        (opts.metricValue || opts.actionsHtml
          ? '<div class="position-relative d-flex flex-wrap align-items-center gap-3 flex-shrink-0 justify-content-between justify-content-md-end" style="z-index:2;">' +
              metricHtml +
              (opts.actionsHtml || '') +
            '</div>'
          : '') +
      '</div>'
    );
  }

  function emptyState(opts) {
    opts = opts || {};
    return (
      '<div class="hl-empty-state">' +
        '<div class="hl-soft-box d-flex align-items-center justify-content-center mb-3" style="width:48px;height:48px;color:var(--hl-accent);">' +
          (opts.icon || '') +
        '</div>' +
        '<h4 class="fw-bold mb-1" style="font-size:1rem;">' + D.escapeHtml(opts.title) + '</h4>' +
        '<p class="text-muted-hl mb-0" style="max-width:24rem;font-size:0.875rem;">' + D.escapeHtml(opts.description) + '</p>' +
        (opts.actionHtml ? '<div class="mt-4">' + opts.actionHtml + '</div>' : '') +
      '</div>'
    );
  }

  global.HLCharts = {
    brandMark: brandMark,
    progressRing: progressRing,
    concentricRings: concentricRings,
    segmentedMacroRing: segmentedMacroRing,
    waterWaveVessel: waterWaveVessel,
    sleepHorizonArc: sleepHorizonArc,
    weightTrendChart: weightTrendChart,
    dateRibbon: dateRibbon,
    pageBanner: pageBanner,
    emptyState: emptyState,
  };
})(window);
