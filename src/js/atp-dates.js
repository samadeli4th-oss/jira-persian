/*! Arass Tech Persian · Jalali dates & date picker v0.7.0 · (c) Arass Tech
 *  For Persian users: shows dates in the Jalali (Shamsi) calendar and replaces Jira's date picker
 *  with a Jalali one. Values are still written in the exact Gregorian format Jira's server expects
 *  for the Persian locale, so nothing changes in the database. */
(function (w, d) {
    'use strict';

    /* ================= Jalali <-> Gregorian (Borkowski algorithm) ================= */
    function div(a, b) { return ~~(a / b); }
    function mod(a, b) { return a - ~~(a / b) * b; }
    var BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

    function jalCal(jy) {
        var bl = BREAKS.length, gy = jy + 621, leapJ = -14, jp = BREAKS[0], jm, jump = 0, leap, leapG, march, n, i;
        for (i = 1; i < bl; i += 1) {
            jm = BREAKS[i]; jump = jm - jp;
            if (jy < jm) { break; }
            leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
            jp = jm;
        }
        n = jy - jp;
        leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
        if (mod(jump, 33) === 4 && jump - n === 4) { leapJ += 1; }
        leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
        march = 20 + leapJ - leapG;
        if (jump - n < 6) { n = n - jump + div(jump + 4, 33) * 33; }
        leap = mod(mod(n + 1, 33) - 1, 4);
        if (leap === -1) { leap = 4; }
        return { leap: leap, gy: gy, march: march };
    }
    function g2d(gy, gm, gd) {
        var x = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
        return x - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
    }
    function d2g(jdn) {
        var j = 4 * jdn + 139361631;
        j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
        var i = div(mod(j, 1461), 4) * 5 + 308;
        var gd = div(mod(i, 153), 5) + 1, gm = mod(div(i, 153), 12) + 1;
        return { gy: div(j, 1461) - 100100 + div(8 - gm, 6), gm: gm, gd: gd };
    }
    function j2d(jy, jm, jd) {
        var r = jalCal(jy);
        return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
    }
    function d2j(jdn) {
        var gy = d2g(jdn).gy, jy = gy - 621, r = jalCal(jy), k = jdn - g2d(gy, 3, r.march);
        if (k >= 0) {
            if (k <= 185) { return { jy: jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 }; }
            k -= 186;
        } else {
            jy -= 1; k += 179;
            if (r.leap === 1) { k += 1; }
        }
        return { jy: jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
    }
    function toJalali(gy, gm, gd) { return d2j(g2d(gy, gm, gd)); }
    function toGregorian(jy, jm, jd) { return d2g(j2d(jy, jm, jd)); }
    function jMonthLength(jy, jm) { return jm <= 6 ? 31 : jm <= 11 ? 30 : (jalCal(jy).leap === 0 ? 30 : 29); }

    /* ================= Persian text helpers ================= */
    var FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
    function opt(k, dflt) { var st = w.ATP && w.ATP.settings; return st && st.hasOwnProperty(k) ? st[k] : dflt; }
    function faNum(x) {
        if (opt('dateDigits', 'fa') === 'latin') { return String(x); }
        return String(x).replace(/[0-9]/g, function (c) { return FA_DIGITS.charAt(+c); });
    }
    function enNum(s) {
        return String(s).replace(/[۰-۹]/g, function (c) { return String(FA_DIGITS.indexOf(c)); })
                        .replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); });
    }
    var J_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
    var WEEK_HEAD = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];          /* Saturday first */

    /* What Java's DateFormatSymbols(fa_IR) uses — the server parses date input with exactly these. */
    var JAVA = {
        shortMonths: ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
        months: ['ژانویهٔ', 'فوریهٔ', 'مارس', 'آوریل', 'مهٔ', 'ژوئن', 'ژوئیهٔ', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
        weekdays: ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'],
        ampm: ['قبل‌ازظهر', 'بعدازظهر']
    };
    var EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var EN_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var EN_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    /* ================= strftime (Jira date picker formats) ================= */
    function strftime(fmt, dt) {
        var h = dt.getHours(), h12 = h % 12 || 12;
        return fmt.replace(/%([a-zA-Z%])/g, function (m, t) {
            switch (t) {
                case 'd': return pad(dt.getDate());
                case 'e': return String(dt.getDate());
                case 'b': case 'h': return EN_SHORT[dt.getMonth()];        /* Jira parses picker input with English month names */
                case 'B': return EN_LONG[dt.getMonth()];
                case 'm': return pad(dt.getMonth() + 1);
                case 'y': return pad(dt.getFullYear() % 100);
                case 'Y': return String(dt.getFullYear());
                case 'H': return pad(h);
                case 'k': return String(h);
                case 'I': return pad(h12);
                case 'l': return String(h12);
                case 'M': return pad(dt.getMinutes());
                case 'S': return pad(dt.getSeconds());
                case 'p': case 'P': return h < 12 ? 'AM' : 'PM';
                case 'a': case 'A': return EN_DAYS[dt.getDay()];
                case '%': return '%';
                default: return m;
            }
        });
    }

    /* Parse a value written in a picker format; accepts Persian/English digits and month names. */
    function monthIndex(s) {
        s = s.trim();
        var lists = [JAVA.shortMonths, JAVA.months, EN_SHORT, EN_LONG], i, j;
        for (i = 0; i < lists.length; i++) {
            for (j = 0; j < 12; j++) { if (lists[i][j].toLowerCase() === s.toLowerCase()) { return j; } }
        }
        return -1;
    }
    function strptime(fmt, value) {
        if (!value) { return null; }
        var v = enNum(value).trim(), keys = [], re = '';
        fmt.replace(/%([a-zA-Z%])|([^%]+)/g, function (m, t, lit) {
            if (lit) { re += lit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'); return m; }
            if (/[deHkIlMmSyY]/.test(t)) { re += '(\\d{1,4})'; keys.push(t); } else if (/[bBhaA]/.test(t)) { re += '([^\\s/\\-.,\\d]+)'; keys.push(t); } else if (/[pP]/.test(t)) { re += '(\\S+)'; keys.push(t); } else if (t === '%') { re += '%'; }
            return m;
        });
        var mm = new RegExp('^' + re + '$').exec(v);
        if (!mm) { return null; }
        var y = null, mo = null, da = null, hh = 0, mi = 0, pm = null;
        for (var i = 0; i < keys.length; i++) {
            var x = mm[i + 1];
            switch (keys[i]) {
                case 'd': case 'e': da = +x; break;
                case 'm': mo = +x - 1; break;
                case 'b': case 'h': case 'B': mo = monthIndex(x); break;
                case 'y': y = 2000 + (+x); break;
                case 'Y': y = +x; break;
                case 'H': case 'k': hh = +x; break;
                case 'I': case 'l': hh = +x; break;
                case 'M': mi = +x; break;
                case 'p': case 'P': pm = (x === JAVA.ampm[1] || /^pm$/i.test(x)); break;
            }
        }
        if (pm !== null) { hh = (hh % 12) + (pm ? 12 : 0); }
        if (y === null || mo === null || mo < 0 || da === null) { return null; }
        var dt = new Date(y, mo, da, hh, mi);
        return isNaN(dt) ? null : dt;
    }

    /* ================= keep Jira's own picker language in step with the server ================= */
    function patchCalendarLanguage() {
        var C = w.Calendar;
        if (!C || true) { return; }   /* 1.1.4: Jira's server only accepts English month names in date input — leave Jira's calendar text alone */
        C._MN = JAVA.months.slice();
        C._SMN = JAVA.shortMonths.slice();
        C._DN = [JAVA.weekdays[0], JAVA.weekdays[1], JAVA.weekdays[2], JAVA.weekdays[3], JAVA.weekdays[4], JAVA.weekdays[5], JAVA.weekdays[6], JAVA.weekdays[0]];
        C._SDN = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش', 'ی'];
        C._FD = 6;
        C._TT = C._TT || {};
        C._TT.AM = C._TT.am = JAVA.ampm[0];
        C._TT.PM = C._TT.pm = JAVA.ampm[1];
    }

    function isFa() { return d.documentElement.classList.contains('atp-fa'); }
    /* set by atp-boot.js from the settings: Persian users, or every user when "for all users" is on */
    function dateOn() { return d.documentElement.classList.contains('atp-jdate'); }
    function pickOn() { return d.documentElement.classList.contains('atp-jpick'); }
    /* On a left-to-right page (English users, or Persian users with RTL layout off) a Persian date must be isolated,
       or the browser reorders its pieces: "۲۹ آذر ۱۴۰۵" would show as "آذر ۱۴۰۵ ۲۹". RLI … PDI marks do that inside text. */
    function ltrPage() { return !d.documentElement.classList.contains('atp-rtl'); }
    function iso(t) { return ltrPage() ? '\u2067' + t + '\u2069' : t; }

    /* ================= Jalali picker ================= */
    var setups = {};          /* input id -> { ifFormat, showsTime } captured from Jira's Calendar.setup */
    var pop = null, state = null;

    function css() {
        if (d.getElementById('atp-jdp-css')) { return; }
        var s = d.createElement('style');
        s.id = 'atp-jdp-css';
        /* Jira 11's own calendar, mirrored for right-to-left. Every rule starts with "html " so it outweighs the
           RTL layer's copies of Jira's resets (e.g. "html.atp-rtl div{padding:0}"). The font is inherited, so the
           picker follows the plugin's font setting like the rest of the page. */
        var B = 'var(--ds-border,#ebecf0)';
        s.textContent =
            'html .atp-jdp{position:absolute;z-index:10000;direction:rtl;width:240px;padding:0;margin:0;box-sizing:border-box;' +
            'background:var(--ds-surface-overlay,#fff);border:.8px solid var(--ds-border,rgba(11,18,14,.14));border-radius:3px;' +
            'box-shadow:0 8px 12px rgba(30,31,33,.15),0 0 1px rgba(30,31,33,.31);font-family:inherit;font-size:12px;line-height:1.5;' +
            'color:var(--ds-text,#292a2e);user-select:none;-webkit-user-select:none;text-align:right}' +
            'html .atp-jdp button{font:inherit;color:inherit;border:0;background:transparent;cursor:pointer;margin:0;border-radius:3px;box-shadow:none}' +
            'html .atp-jdp button:hover{background:var(--ds-background-neutral-subtle-hovered,#e9eaee)}' +
            'html .atp-jdp button:focus-visible{outline:2px solid var(--ds-border-focused,#1868db);outline-offset:-2px}' +
            'html .atp-jdp .atp-jdp-title{font-size:14px;font-weight:700;color:var(--ds-text,#172b4d);text-align:center;padding:4px 0;margin:0}' +
            'html .atp-jdp .atp-jdp-navrow{display:flex;align-items:center;justify-content:space-between;background:var(--ds-surface-sunken,#f8f8f8);padding:2px 6px}' +
            'html .atp-jdp .atp-jdp-grp{display:flex;gap:2px}' +
            'html .atp-jdp .atp-jdp-navrow button{height:22px;min-width:22px;padding:0 4px;display:inline-flex;align-items:center;justify-content:center}' +
            'html .atp-jdp .atp-jdp-navrow svg{width:14px;height:14px;display:block}' +
            'html .atp-jdp .atp-jdp-navrow .atp-jdp-today{font-size:13px;padding:0 10px}' +
            'html .atp-jdp table.atp-jdp-grid{width:100%;border-collapse:collapse;border-spacing:0;table-layout:fixed;margin:0;border:0}' +
            'html .atp-jdp .atp-jdp-grid th{background:var(--ds-surface-sunken,#f8f8f8);font-weight:400;height:21px;padding:2px;text-align:center;border:0;color:inherit}' +
            'html .atp-jdp .atp-jdp-grid td{height:21px;padding:2px;text-align:center;border:0}' +
            'html .atp-jdp .atp-jdp-day{min-width:24px;height:19px;line-height:19px;padding:0 2px}' +
            'html .atp-jdp .is-fri{color:var(--ds-text-danger,#c9372c)}' +
            'html .atp-jdp .atp-jdp-day.is-today{color:var(--ds-text-danger,#c9372c);font-weight:700}' +
            'html .atp-jdp .atp-jdp-day.is-sel,html .atp-jdp .atp-jdp-day.is-sel:hover{background:var(--ds-background-selected-bold,#1868db);color:#fff;font-weight:700}' +
            'html .atp-jdp .atp-jdp-timerow{display:flex;align-items:center;gap:6px;border-top:1px solid ' + B + ';padding:4px 8px}' +
            'html .atp-jdp .atp-jdp-hm{display:inline-flex;align-items:center;gap:2px;margin:0 auto}' +
            'html .atp-jdp .atp-jdp-seg{font-weight:700;font-size:13px;padding:0 4px;min-width:24px}' +
            'html .atp-jdp .atp-jdp-guide{border-top:1px solid ' + B + ';text-align:center;padding:4px 6px}' +
            'html .atp-jdp .atp-jdp-guide .atp-latin{direction:ltr;unicode-bidi:isolate}' +
            'html .atp-jdp .atp-jdp-foot{display:flex;align-items:center;justify-content:space-between;border-top:1px solid ' + B + ';padding:2px 4px}' +
            'html .atp-jdp .atp-jdp-foot button{font-size:13px;padding:6px 12px}' +
            'html .atp-jdp .atp-jdp-foot .atp-jdp-ok{color:var(--ds-link,#1868db);font-weight:700}' +
            'html .atp-jdp .atp-jdp-foot button:disabled{opacity:.45;cursor:default;background:transparent}' +
            'html .atp-jdp-hint{display:block;margin-top:2px;font-size:12px;color:var(--ds-text-subtlest,#6b778c)}' +
            'html.atp-jdp-on div.calendar{display:none!important}' +
            'input.atp-jdp-real{position:absolute!important;opacity:0!important;pointer-events:none!important;width:1px!important;height:1px!important;min-width:0!important;padding:0!important;border:0!important;margin:0!important;overflow:hidden!important}' +
            'input.atp-jdp-disp{direction:rtl;text-align:right}';
        (d.head || d.documentElement).appendChild(s);
    }

    function fieldFormat(input) {
        var s = setups[input.id];
        if (s && s.ifFormat) { return { fmt: s.ifFormat, time: !!s.showsTime }; }
        var df = input.getAttribute('data-ifformat');                 /* customer portal: settings live on the input */
        if (df) { return { fmt: df, time: input.getAttribute('data-showstime') === 'true' }; }
        var dt = /datetime|date-time/i.test(input.className + ' ' + (input.getAttribute('data-type') || '')) || /:/.test(enNum(input.value));
        return dt ? { fmt: '%e/%b/%y %I:%M %p', time: true } : { fmt: '%e/%b/%y', time: false };
    }

    function close() {
        if (pop && pop.parentNode) { pop.parentNode.removeChild(pop); }
        pop = null; state = null;
        d.documentElement.classList.remove('atp-jdp-on');
        d.removeEventListener('mousedown', outside, true);
        d.removeEventListener('keydown', onKey, true);
    }
    function outside(e) {
        if (!pop || pop.contains(e.target)) { return; }
        if (state && (e.target === state.input || e.target === state.input.__atpDisp || (state.anchor && state.anchor.contains && state.anchor.contains(e.target)))) { return; }
        close();
    }
    function onKey(e) {
        if (e.key === 'Escape') { close(); return; }
        if (!pop || !state || !pop.contains(e.target)) { return; }
        if (e.key === 'Enter' && state.sel) { e.preventDefault(); confirmSel(); return; }
        var seg = e.target.getAttribute && e.target.getAttribute('data-t');      /* hour / minute / AM-PM buttons */
        if (seg && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); stepTime(seg, e.key === 'ArrowUp' ? 1 : -1); }
    }

    /* Navigation arrows as icons: text arrows (‹ ›) are mirrored glyphs and turn around in right-to-left text.
       Right-to-left: earlier months sit on the right and point right, later months on the left and point left. */
    var ICON = {
        prevYear: 'M3 3l5 5-5 5M8 3l5 5-5 5', prevMonth: 'M6 3l5 5-5 5',
        nextMonth: 'M10 3L5 8l5 5', nextYear: 'M13 3L8 8l5 5M8 3L3 8l5 5'
    };
    function navBtn(step, icon, label) {
        return '<button type="button" data-nav="' + step + '" aria-label="' + label + '" title="' + label + '">' +
            '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="' + ICON[icon] + '" fill="none" stroke="currentColor" ' +
            'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
    }

    /* 24-hour fields (%H / %k in Jira's format) show no AM/PM switch */
    function is24(fmt) { return /%[Hk]/.test(fmt); }

    /* The guide line: the selection as Jira stores it, in English (Gregorian), e.g. "Thu, 31 Dec 2026, 9:00 AM" */
    function guideText(s) {
        if (!s.sel) { return null; }
        var g = toGregorian(s.sel.jy, s.sel.jm, s.sel.jd), dt = new Date(g.gy, g.gm - 1, g.gd, s.hh, s.mi);
        var txt = EN_DAYS[dt.getDay()].slice(0, 3) + ', ' + dt.getDate() + ' ' + EN_SHORT[dt.getMonth()] + ' ' + dt.getFullYear();
        if (s.time) {
            txt += ', ' + (is24(s.fmt) ? pad(s.hh) + ':' + pad(s.mi) : ((s.hh % 12) || 12) + ':' + pad(s.mi) + (s.hh < 12 ? ' AM' : ' PM'));
        }
        return txt;
    }

    function render() {
        var s = state, today = new Date(), tj = toJalali(today.getFullYear(), today.getMonth() + 1, today.getDate());
        var first = toGregorian(s.jy, s.jm, 1), firstDow = new Date(first.gy, first.gm - 1, first.gd).getDay();
        var lead = (firstDow + 1) % 7, len = jMonthLength(s.jy, s.jm), html = [], i, cell;
        html.push('<div class="atp-jdp-title" aria-live="polite">' + J_MONTHS[s.jm - 1] + ' ' + faNum(s.jy) + '</div>');
        html.push('<div class="atp-jdp-navrow">' +
            '<span class="atp-jdp-grp">' + navBtn(-12, 'prevYear', 'سال قبل') + navBtn(-1, 'prevMonth', 'ماه قبل') + '</span>' +
            '<button type="button" class="atp-jdp-today" data-act="today">امروز</button>' +
            '<span class="atp-jdp-grp">' + navBtn(1, 'nextMonth', 'ماه بعد') + navBtn(12, 'nextYear', 'سال بعد') + '</span></div>');
        /* no week-number column: Saturday … Friday, Friday is the rest day */
        html.push('<table class="atp-jdp-grid" role="grid"><thead><tr>');
        for (i = 0; i < 7; i++) { html.push('<th scope="col"' + (i === 6 ? ' class="is-fri"' : '') + '>' + WEEK_HEAD[i] + '</th>'); }
        html.push('</tr></thead><tbody><tr>');
        for (cell = 0; cell < lead; cell++) { html.push('<td></td>'); }
        for (var day = 1; day <= len; day++, cell++) {
            if (cell > 0 && cell % 7 === 0) { html.push('</tr><tr>'); }
            var cls = 'atp-jdp-day';
            if (cell % 7 === 6) { cls += ' is-fri'; }
            if (s.jy === tj.jy && s.jm === tj.jm && day === tj.jd) { cls += ' is-today'; }
            var sel = s.sel && s.sel.jy === s.jy && s.sel.jm === s.jm && s.sel.jd === day;
            if (sel) { cls += ' is-sel'; }
            html.push('<td><button type="button" class="' + cls + '" data-day="' + day + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' + faNum(day) + '</button></td>');
        }
        for (; cell % 7 !== 0; cell++) { html.push('<td></td>'); }
        html.push('</tr></tbody></table>');
        if (s.time) {
            var h = is24(s.fmt) ? s.hh : ((s.hh % 12) || 12);
            html.push('<div class="atp-jdp-timerow"><span>ساعت:</span>' +
                '<span class="atp-jdp-hm" dir="ltr">' +
                '<button type="button" class="atp-jdp-seg" data-t="h" title="کلیک: یکی بیشتر · Shift+کلیک: یکی کمتر">' + faNum(pad(h)) + '</button>:' +
                '<button type="button" class="atp-jdp-seg" data-t="m" title="کلیک: ۵ دقیقه بیشتر · Shift+کلیک: ۵ دقیقه کمتر">' + faNum(pad(s.mi)) + '</button></span>' +
                (is24(s.fmt) ? '' : '<button type="button" class="atp-jdp-seg" data-t="ap" title="تغییر قبل/بعد از ظهر">' + (s.hh < 12 ? 'ق.ظ' : 'ب.ظ') + '</button>') +
                '</div>');
        }
        var g = guideText(s);
        html.push('<div class="atp-jdp-guide">' + (g ? '<span class="atp-latin" dir="ltr">' + g + '</span>'
            : (s.time ? 'یک تاریخ و ساعت انتخاب کنید' : 'یک تاریخ انتخاب کنید')) + '</div>');
        html.push('<div class="atp-jdp-foot">' +
            '<button type="button" class="atp-jdp-ok" data-act="ok"' + (s.sel ? '' : ' disabled') + '>تأیید</button>' +
            '<button type="button" data-act="clear">پاک کردن</button>' +
            '<button type="button" data-act="cancel">لغو</button></div>');
        pop.innerHTML = html.join('');
    }

    /* hour: ±1, minute: ±5 (snapped to 5), AM/PM: switch — like Jira's time row, which steps on click */
    function stepTime(seg, dir) {
        var s = state;
        if (seg === 'h') { s.hh = (s.hh + dir + 24) % 24; }
        else if (seg === 'm') { s.mi = dir > 0 ? (Math.floor(s.mi / 5) * 5 + 5) % 60 : (Math.ceil(s.mi / 5) * 5 - 5 + 60) % 60; }
        else if (seg === 'ap') { s.hh = (s.hh + 12) % 24; }
        render();
        var again = pop && pop.querySelector('[data-t="' + seg + '"]');
        if (again) { again.focus(); }
    }

    function commit(jy, jm, jd) {
        var s = state, g = toGregorian(jy, jm, jd);
        var dt = new Date(g.gy, g.gm - 1, g.gd, s.time ? s.hh : 0, s.time ? s.mi : 0);
        setValue(s.input, strftime(s.fmt, dt));
        close();
    }
    function confirmSel() { if (state && state.sel) { commit(state.sel.jy, state.sel.jm, state.sel.jd); } }

    function setValue(input, v) {
        input.value = v;
        try { input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { /* old browsers */ }
        if (w.jQuery) { try { w.jQuery(input).trigger('change'); } catch (e2) { /* ignore */ } }
        hint(input);
    }

    function open(input, anchor) {
        css(); close(); if (isFa()) { patchCalendarLanguage(); } hideJiraCalendar();
        d.documentElement.classList.add('atp-jdp-on');
        var f = fieldFormat(input), cur = strptime(f.fmt, input.value) || strptime('%e/%b/%y', input.value), base = cur || new Date();
        var bj = toJalali(base.getFullYear(), base.getMonth() + 1, base.getDate());
        state = { input: input, anchor: anchor, fmt: f.fmt, time: f.time, jy: bj.jy, jm: bj.jm, sel: cur ? bj : null,
                  hh: cur ? cur.getHours() : 9, mi: cur ? cur.getMinutes() : 0 };
        pop = d.createElement('div');
        pop.className = 'atp-jdp';
        pop.setAttribute('role', 'dialog');
        pop.setAttribute('aria-label', f.time ? 'انتخاب تاریخ و ساعت' : 'انتخاب تاریخ');
        pop.addEventListener('mousedown', function (e) { if (e.target.closest('button')) { e.preventDefault(); } });   /* keep focus, no text selection */
        pop.addEventListener('click', function (e) {
            var b = e.target.closest('button');
            if (!b || b.disabled) { return; }
            e.preventDefault();
            var act = b.getAttribute('data-act'), seg = b.getAttribute('data-t');
            if (b.hasAttribute('data-nav')) {
                var m = state.jm + (+b.getAttribute('data-nav'));
                while (m < 1) { m += 12; state.jy--; }
                while (m > 12) { m -= 12; state.jy++; }
                state.jm = m; render();
            } else if (b.hasAttribute('data-day')) {
                state.sel = { jy: state.jy, jm: state.jm, jd: +b.getAttribute('data-day') };
                render();
            } else if (seg) {
                stepTime(seg, e.shiftKey ? -1 : 1);
            } else if (act === 'today') {
                var t = new Date(), tj = toJalali(t.getFullYear(), t.getMonth() + 1, t.getDate());
                state.sel = tj; state.jy = tj.jy; state.jm = tj.jm;
                render();
            } else if (act === 'ok') {
                confirmSel();
            } else if (act === 'cancel') {
                close();
            } else if (act === 'clear') {
                setValue(state.input, ''); close();
            }
        });
        pop.addEventListener('wheel', function (e) {                     /* mouse wheel on hour / minute */
            var b = e.target.closest('[data-t]');
            if (b && b.getAttribute('data-t') !== 'ap') { e.preventDefault(); stepTime(b.getAttribute('data-t'), e.deltaY < 0 ? 1 : -1); }
        }, { passive: false });
        render();
        d.body.appendChild(pop);
        var vis = input.__atpDisp || input.__atpAnchor || input;
        var r = (anchor || vis).getBoundingClientRect(), ir = vis.getBoundingClientRect();
        var top = ir.bottom + w.pageYOffset + 4, right = Math.max(ir.right, r.right);
        var left = right + w.pageXOffset - pop.offsetWidth;
        if (left < 8) { left = 8; }
        if (ir.bottom + pop.offsetHeight + 8 > w.innerHeight && ir.top > pop.offsetHeight) { top = ir.top + w.pageYOffset - pop.offsetHeight - 4; }
        pop.style.top = top + 'px';
        pop.style.left = left + 'px';
        setTimeout(function () {
            d.addEventListener('mousedown', outside, true);
            d.addEventListener('keydown', onKey, true);
        }, 0);
    }

    /* Small Jalali hint under every date input, so the stored Gregorian text is never confusing. */
    function hint(input) {
        if (!input || !input.parentNode) { return; }
        if (input.__atpDisp) { syncDisp(input); return; }
        var h = input.parentNode.querySelector('.atp-jdp-hint[data-for="' + input.id + '"]');
        var f = fieldFormat(input), dt = strptime(f.fmt, input.value) || strptime('%e/%b/%y', input.value);
        if (!dt) { if (h) { h.textContent = ''; } return; }
        if (!h) {
            h = d.createElement('span');
            h.className = 'atp-jdp-hint';
            h.setAttribute('data-for', input.id);
            input.parentNode.appendChild(h);
        }
        var j = toJalali(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
        h.textContent = iso(faNum(j.jd) + ' ' + J_MONTHS[j.jm - 1] + ' ' + faNum(j.jy) +
            (f.time ? '، ساعت ' + faNum(pad(dt.getHours()) + ':' + pad(dt.getMinutes())) : ''));
    }

    /* ===== Jalali text inside the field: Jira keeps its Gregorian value in the (hidden) real input,
       the person sees and types the Jalali date in a twin input on top of it. ===== */
    var pairs = [];
    function dispText(input) {
        var v = input.value;
        if (!v) { return ''; }
        var f = fieldFormat(input), dt = strptime(f.fmt, v) || strptime('%e/%b/%y', v);
        if (!dt) { return v; }
        var j = toJalali(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
        return faNum(j.jd) + ' ' + J_MONTHS[j.jm - 1] + ' ' + faNum(j.jy) +
            (f.time ? '، ساعت ' + faNum(pad(dt.getHours()) + ':' + pad(dt.getMinutes())) : '');
    }
    function syncDisp(input) {
        var disp = input.__atpDisp;
        if (!disp) { return; }
        var old = input.parentNode && input.parentNode.querySelector('.atp-jdp-hint[data-for="' + input.id + '"]');
        if (old) { old.parentNode.removeChild(old); }
        if (d.activeElement === disp && disp.__dirty) { return; }       /* do not fight someone typing */
        disp.value = dispText(input);
        input.__atpLast = input.value;
    }
    var MONTHS_BY_LEN = J_MONTHS.map(function (m, i) { return { m: m, i: i + 1 }; }).sort(function (a, b) { return b.m.length - a.m.length; });
    /* "۴ مهر ۱۴۰۵", "1405/7/4", "۴/۷/۱۴۰۵", optionally with "ساعت 09:30" */
    function parseJalali(txt) {
        var t = enNum(txt).replace(/[‌‏‎]/g, ' ').trim(), hh = null, mi = null, y, m, dd, i, x;
        var tm = t.match(/(\d{1,2})\s*:\s*(\d{2})/);
        if (tm) { hh = +tm[1]; mi = +tm[2]; t = t.replace(tm[0], ' ').replace(/ساعت|،|,/g, ' '); }
        if ((x = t.match(/^\s*(\d{4})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*$/))) { y = +x[1]; m = +x[2]; dd = +x[3]; }
        else if ((x = t.match(/^\s*(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})\s*$/))) { dd = +x[1]; m = +x[2]; y = +x[3]; }
        else {
            for (i = 0; i < MONTHS_BY_LEN.length; i++) {
                if (t.indexOf(MONTHS_BY_LEN[i].m) >= 0) { m = MONTHS_BY_LEN[i].i; t = t.replace(MONTHS_BY_LEN[i].m, ' '); break; }
            }
            var nums = t.match(/\d+/g) || [];
            if (m && nums.length === 2) {
                if (nums[0].length === 4) { y = +nums[0]; dd = +nums[1]; } else { dd = +nums[0]; y = +nums[1]; }
            }
        }
        if (!y || !m || !dd) { return null; }
        if (y < 100) { y += 1400; }
        if (y < 1200 || y > 1600 || m < 1 || m > 12 || dd < 1 || dd > jMonthLength(y, m)) { return null; }
        var g = toGregorian(y, m, dd);
        return new Date(g.gy, g.gm - 1, g.gd, hh === null ? 9 : hh, mi === null ? 0 : mi);
    }
    function commitTyped(input) {
        var disp = input.__atpDisp, raw = disp.value.trim(), f = fieldFormat(input);
        disp.__dirty = false;
        if (!raw) { if (input.value) { setValue(input, ''); } else { syncDisp(input); } return; }
        if (raw === dispText(input)) { return; }
        var dt = parseJalali(raw) || strptime(f.fmt, raw) || strptime('%e/%b/%y', raw);
        if (dt) {
            if (!f.time && !/:/.test(enNum(raw))) { dt.setHours(0, 0, 0, 0); }
            setValue(input, strftime(f.fmt, dt));
        } else {
            input.value = raw;                                         /* let Jira show its own "invalid date" message */
            try { input.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { /* ignore */ }
            input.__atpLast = input.value;
        }
    }
    /* Jira 11 puts a hidden companion <input hidden id="customfield_N:offset"> (the user's time zone) next to each
       date field, inside the same .aui-field-datepicker group. It is not a date and must never get a Jalali twin. */
    function isCompanion(el) {
        return !!el && (el.type === 'hidden' || el.hidden || el.hasAttribute('hidden') || /:offset$/.test(el.id || el.name || ''));
    }

    function mirror(input) {
        if (input.__atpDisp || !input.parentNode || isCompanion(input) || !pickOn()) { return; }
        var disp = d.createElement('input');
        disp.type = 'text';
        disp.className = input.className.split(/\s+/).filter(function (c) {
            return c && ['datepicker-input', 'date-picker', 'trigger-date-picker', 'atp-jdp-real'].indexOf(c) < 0;
        }).concat('atp-jdp-disp').join(' ');
        disp.setAttribute('autocomplete', 'off');
        disp.setAttribute('dir', 'rtl');
        disp.placeholder = fieldFormat(input).time ? 'مثلاً ۴ مهر ۱۴۰۵، ساعت ۰۹:۳۰' : 'مثلاً ۴ مهر ۱۴۰۵';
        if (input.id) { disp.id = input.id + '-atp-jalali'; }
        ['aria-labelledby', 'aria-describedby', 'aria-required', 'aria-invalid', 'title', 'style'].forEach(function (a) {
            if (input.hasAttribute(a)) { disp.setAttribute(a, input.getAttribute(a)); }
        });
        if (input.disabled) { disp.disabled = true; }
        if (input.readOnly) { disp.readOnly = true; }
        input.parentNode.insertBefore(disp, input.nextSibling);
        input.classList.add('atp-jdp-real');
        input.setAttribute('tabindex', '-1');
        input.setAttribute('aria-hidden', 'true');
        /* a <label for="real"> should focus the twin */
        if (input.id) {
            var lbls = d.querySelectorAll('label[for="' + input.id + '"]');
            for (var i = 0; i < lbls.length; i++) { lbls[i].setAttribute('for', disp.id); }
        }
        input.__atpDisp = disp; disp.__atpReal = input;
        disp.addEventListener('input', function () { disp.__dirty = true; });
        disp.addEventListener('change', function () { commitTyped(input); });
        disp.addEventListener('blur', function () { if (disp.__dirty) { commitTyped(input); } });
        disp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && disp.__dirty) { commitTyped(input); } });
        input.addEventListener('change', function () { syncDisp(input); });
        pairs.push(input);
        syncDisp(input);
    }
    /* Jira sometimes fills or resets the real input from script (edit forms, "clear", server errors) */
    setInterval(function () {
        for (var i = pairs.length - 1; i >= 0; i--) {
            var r = pairs[i];
            if (!r.isConnected) { pairs.splice(i, 1); continue; }
            if (r.value !== r.__atpLast) { syncDisp(r); }
            if (r.__atpDisp && r.__atpDisp.disabled !== r.disabled) { r.__atpDisp.disabled = r.disabled; }
        }
    }, 500);

    function hideJiraCalendar() {
        try { if (w.calendar && typeof w.calendar.hide === 'function') { w.calendar.hide(); } } catch (e) { /* ignore */ }
    }

    function isPortalDateInput(el) {
        return !!(el && el.tagName === 'INPUT' && (el.classList.contains('trigger-date-picker') ||
            (el.classList.contains('date-picker') && el.hasAttribute('data-ifformat'))));
    }

    function inputForTrigger(t) {
        if (t.__atpReal) { return t.__atpReal; }
        if (t.tagName === 'INPUT') { return t; }
        var id = t.id || '';
        if (/-trigger$/.test(id)) { var el = d.getElementById(id.replace(/-trigger$/, '')); if (el) { return el; } }
        if (/^trigger-/.test(id)) { var el2 = d.getElementById(id.replace(/^trigger-/, '')); if (el2) { return el2; } }   /* customer portal */
        for (var k in setups) {
            if (setups.hasOwnProperty(k) && setups[k].button === id) { return d.getElementById(k); }
        }
        var wrap = t.closest('.field-group, .aui-field-datepicker, td, div');
        var cands = wrap ? wrap.querySelectorAll('input.datepicker-input, input.date-picker, input.text, input[type="text"]') : [];
        var found = null;
        for (var c = 0; c < cands.length; c++) { if (!isCompanion(cands[c])) { found = cands[c]; break; } }
        return found && found.__atpReal ? found.__atpReal : found;
    }

    var TRIGGER = 'a[id$="-trigger"], button[id^="trigger-"], .trigger-show-date-picker, .show-date-picker, input.trigger-date-picker, input.atp-jdp-disp, ' +
        '.aui-iconfont-calendar, .icon-date, .icon-calendar, .datepicker-trigger';
    function onTrigger(e) {
        if (onAkPointer(e)) { return; }
        var t = e.target.closest && e.target.closest(TRIGGER);
        if (!t) { return; }
        var input = inputForTrigger(t);
        if (!input || input.tagName !== 'INPUT') { return; }
        var isDate = setups[input.id] || input.classList.contains('datepicker-input') || isPortalDateInput(input) ||
            (t.matches && t.matches('.aui-iconfont-calendar, .icon-date, .icon-calendar, .datepicker-trigger')) ||
            (t.querySelector && t.querySelector('.aui-iconfont-calendar, .icon-date, .icon-calendar'));
        if (!isDate) { return; }
        if (input.__atpDisp && input.__atpDisp.disabled) { return; }
        if (t.tagName !== 'INPUT') { e.preventDefault(); }              /* typing into the field itself keeps working */
        e.stopPropagation();
        if (e.stopImmediatePropagation) { e.stopImmediatePropagation(); }
        if (pop && state && state.input === input) { return; }          /* already open for this field (focus + click) */
        open(input, t);
    }
    /* The portal opens Jira's own calendar when its date field gets focus; take that over too. */
    function onFocusIn(e) {
        var t = e.target;
        if (t && t.__atpDisp) {                                          /* script focused the hidden real field */
            e.stopPropagation(); if (e.stopImmediatePropagation) { e.stopImmediatePropagation(); }
            setTimeout(function () { t.__atpDisp.focus(); }, 0);
            return;
        }
        var real = t && t.__atpReal ? t.__atpReal : (isPortalDateInput(t) ? t : null);
        if (!real) { return; }
        e.stopPropagation();
        if (e.stopImmediatePropagation) { e.stopImmediatePropagation(); }
        if (pop && state && state.input === real) { return; }
        open(real, t);
    }

    /* ===== Atlassian's React date pickers (Assets object forms in Jira 11). They have no plain input and no
       Calendar.setup: the Jalali picker opens instead of their Gregorian calendar, works on a detached stand-in
       input, and the chosen date goes back through the picker's own onChange, the way the picker itself would. ===== */
    function fiberOf(el) {
        for (var k in el) {
            if (k.indexOf('__reactFiber$') === 0 || k.indexOf('__reactInternalInstance$') === 0) { return el[k]; }
        }
        return null;
    }
    /* the DatePicker behind a combobox input, or the DateTimePicker it belongs to: { props, time } */
    function akPicker(input) {
        var f = fiberOf(input), date = null, lv = -1, i, p;
        for (i = 0; f && i < 40; i++, f = f.return) {
            p = f.memoizedProps;
            if (!p || typeof f.type === 'string' || typeof p.onChange !== 'function') { continue; }
            if (!date) {
                if ('dateFormat' in p && !('menuIsOpen' in p) && !('timeFormat' in p)) { date = p; lv = i; }
            } else if (i - lv > 12) {
                break;
            } else if (p.datePickerProps && p.timePickerProps) {
                return { props: p, time: true };
            }
        }
        return date ? { props: date, time: false } : null;
    }
    function akFmt(pk) { return pk.time ? '%Y-%m-%d %I:%M %p' : '%Y-%m-%d'; }
    /* the picker's hidden form input (<input type="hidden" name="date-time-177">), which always holds the value */
    function akHidden(input) {
        for (var el = input.parentNode, i = 0; el && el.querySelector && i < 8; el = el.parentNode, i++) {
            var h = el.querySelector('input[type="hidden"][name]:not([name=""])');
            if (h) { return h; }
        }
        return null;
    }
    /* "2026-12-21", or an ISO date-time such as "2026-12-21T06:00:00.000Z" (Assets stores date-only values that way too) */
    function akRead(pk, input) {
        var h = akHidden(input), v = (h && h.value) || pk.props.value, m;
        if (!v || typeof v !== 'string') { return null; }
        m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
        if (m) { return new Date(+m[1], +m[2] - 1, +m[3]); }
        var dt = new Date(v);
        if (isNaN(dt)) { return null; }
        if (!pk.time) { dt.setHours(0, 0, 0, 0); }
        return dt;
    }
    function akValue(dt, time) {
        var s = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
        if (!time) { return s; }
        var off = -dt.getTimezoneOffset(), sg = off < 0 ? '-' : '+';
        off = Math.abs(off);
        return s + 'T' + pad(dt.getHours()) + ':' + pad(dt.getMinutes()) + sg + pad(Math.floor(off / 60)) + ':' + pad(off % 60);
    }
    /* the date box, with its calendar button when it has one (the button sits next to the box, not in it) */
    function akBox(input) {
        var pr = input.closest('[role="presentation"]');
        if (!pr) { return input; }
        var sib = pr.nextElementSibling;
        return sib && sib.querySelector('button[id^="open-calendar"]') ? pr.parentNode : pr;
    }
    function akProps(el, test) {
        for (var f = fiberOf(el), i = 0; f && i < 30; i++, f = f.return) {
            var p = f.memoizedProps;
            if (p && typeof f.type !== 'string' && test(p)) { return p; }
        }
        return null;
    }
    function akTimeInput(input) {
        var h = akHidden(input), list = h ? h.parentNode.querySelectorAll('input[role="combobox"]') : [];
        for (var i = 0; i < list.length; i++) { if (list[i] !== input) { return list[i]; } }
        return null;
    }
    /* Written the way a person would: the day as if picked in the picker's own calendar, then the time as if picked
       in its time list. Calling the form's onChange alone stores the value, but a date-time picker that already had
       one keeps showing the old date. */
    function akWrite(input, v) {
        var pk = akPicker(input);
        if (!pk) { return; }
        var dt = v ? strptime(akFmt(pk), v) : null, out = dt ? akValue(dt, pk.time) : '';
        if (out === (input.__atpAkLast || '')) { return; }
        input.__atpAkLast = out;
        var sel = akProps(input, function (p) { return typeof p.onCalendarSelect === 'function' && typeof p.onChange === 'function'; });
        try {
            if (!sel) { pk.props.onChange(out); return; }
            if (dt) { sel.onCalendarSelect({ iso: akValue(dt, false) }); } else { sel.onChange(null, { action: 'clear', removedValues: [] }); }
        } catch (e) { return; }                                          /* never break Jira */
        if (!pk.time) { return; }
        w.setTimeout(function () {                                       /* once React has drawn the new date */
            var t = akTimeInput(input), tp = t && akProps(t, function (p) { return 'timeFormat' in p && typeof p.onChange === 'function'; });
            try { if (tp) { tp.onChange(dt ? pad(dt.getHours()) + ':' + pad(dt.getMinutes()) : ''); } } catch (e) { /* ignore */ }
        }, 60);
    }
    function akOpen(input) {
        var pk = akPicker(input);
        if (!pk || pk.props.isDisabled || pk.props.disabled) { return false; }
        var px = input.__atpAk;
        if (!px) {
            px = d.createElement('input');
            px.type = 'text';
            px.addEventListener('change', function () { akWrite(input, px.value); });
            input.__atpAk = px;
        }
        px.__atpAnchor = akBox(input);
        var fmt = akFmt(pk), cur = akRead(pk, input);
        px.setAttribute('data-ifformat', fmt);
        px.setAttribute('data-showstime', pk.time ? 'true' : 'false');
        px.value = cur ? strftime(fmt, cur) : '';
        input.__atpAkLast = cur ? akValue(cur, pk.time) : '';
        if (!(pop && state && state.input === px)) { open(px, px.__atpAnchor); }
        return true;
    }
    function akInput(t) {
        var box = t && t.closest && t.closest('[data-atp-ak]');
        return box ? box.querySelector('input[role="combobox"]') : null;
    }
    /* a click or a press on the date part of the picker opens the Jalali picker; the time part stays Jira's */
    function onAkPointer(e) {
        var input = akInput(e.target);
        if (!input) { return false; }
        e.preventDefault();                                              /* no focus, so the Gregorian menu never opens */
        e.stopPropagation();
        if (e.stopImmediatePropagation) { e.stopImmediatePropagation(); }
        if (e.type === 'click' || e.type === 'mousedown') { akOpen(input); }
        return true;
    }
    function onAkKey(e) {
        if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== ' ') { return; }
        var input = akInput(e.target);
        if (!input || e.target !== input) { return; }
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) { e.stopImmediatePropagation(); }
        akOpen(input);
    }
    function akSweep() {
        var list = d.querySelectorAll('input[role="combobox"]');
        for (var i = 0; i < list.length; i++) {
            var el = list[i];
            if (el.__atpAkChk) { continue; }
            el.__atpAkChk = true;
            if (akPicker(el)) { akBox(el).setAttribute('data-atp-ak', '1'); }
        }
    }

    function wrapCalendarSetup() {
        var C = w.Calendar;
        if (!C || !C.setup || C.setup.__atp) { return; }
        var orig = C.setup;
        C.setup = function (params) {
            try {
                var id = params && (typeof params.inputField === 'string' ? params.inputField : params.inputField && params.inputField.id);
                if (id) {
                    setups[id] = {
                        ifFormat: params.ifFormat || params.daFormat,
                        showsTime: !!params.showsTime,
                        button: typeof params.button === 'string' ? params.button : params.button && params.button.id
                    };
                    var el = d.getElementById(id);
                    if (el && (dateOn() || pickOn())) { setTimeout(function () { hint(el); }, 0); }
                }
            } catch (e) { /* never break Jira */ }
            if (isFa()) { patchCalendarLanguage(); }        /* English users keep Jira's own picker untouched */
            return orig.apply(this, arguments);   /* keep Jira's wiring; our capture-phase click wins for Persian users */
        };
        C.setup.__atp = true;
    }

    /* ================= Jalali display of <time> elements ================= */
    var partsFmt = null;
    function jalaliText(dt, withTime) {
        if (!partsFmt) {
            try { partsFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch (e) { partsFmt = false; }
        }
        var y, m, dd, hh = dt.getHours(), mi = dt.getMinutes();
        if (partsFmt && partsFmt.formatToParts) {
            var parts = partsFmt.formatToParts(dt), o = {};
            for (var i = 0; i < parts.length; i++) { o[parts[i].type] = parts[i].value; }
            y = +enNum(o.year); m = +enNum(o.month); dd = +enNum(o.day); hh = +enNum(o.hour) % 24; mi = +enNum(o.minute);
        } else {
            var j = toJalali(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()); y = j.jy; m = j.jm; dd = j.jd;
        }
        return faNum(dd) + ' ' + J_MONTHS[m - 1] + ' ' + faNum(y) + (withTime ? '، ساعت ' + faNum(pad(hh) + ':' + pad(mi)) : '');
    }
    /* the Gregorian date the way Jira writes it in English, from the page's own pattern ("dd/MMM/yy h:mm a") */
    function javaDate(pat, dt) {
        var h = dt.getHours();
        return pat.replace(/'([^']*)'|y+|M+|d+|E+|H+|h+|m+|a/g, function (t, lit) {
            if (lit !== undefined) { return lit || "'"; }
            var n = t.length;
            switch (t.charAt(0)) {
                case 'y': return n === 2 ? pad(dt.getFullYear() % 100) : String(dt.getFullYear());
                case 'M': return n >= 4 ? EN_LONG[dt.getMonth()] : n === 3 ? EN_SHORT[dt.getMonth()] : n === 2 ? pad(dt.getMonth() + 1) : String(dt.getMonth() + 1);
                case 'd': return n === 2 ? pad(dt.getDate()) : String(dt.getDate());
                case 'E': return n >= 4 ? EN_DAYS[dt.getDay()] : EN_DAYS[dt.getDay()].slice(0, 3);
                case 'H': return n === 2 ? pad(h) : String(h);
                case 'h': return n === 2 ? pad(h % 12 || 12) : String(h % 12 || 12);
                case 'm': return pad(dt.getMinutes());
                default: return h < 12 ? 'AM' : 'PM';
            }
        });
    }
    function englishText(dt, withTime) {
        var m = d.querySelector('meta[name="ajs-date-' + (withTime ? 'complete' : 'dmy') + '"]');
        return javaDate((m && m.content) || (withTime ? 'dd/MMM/yy h:mm a' : 'dd/MMM/yy'), dt);
    }
    /* Date tooltips: the Persian date, and the English date on the next line. The left-to-right mark keeps
       the English line in order inside a right-to-left tooltip, and tells convAttrs it is already done. */
    var EN_LINE = '\n\u200E';
    function dualTitle(fa, en) { return fa + EN_LINE + en; }
    var MONTH_WORDS = new RegExp('(' + EN_SHORT.concat(EN_LONG, JAVA.shortMonths, JAVA.months).join('|') + ')', 'i');
    function isAbsolute(text) {
        var t = enNum(text);
        return MONTH_WORDS.test(t) || /\d{1,4}[\/.\-]\d{1,2}[\/.\-]\d{1,4}/.test(t);
    }
    function parseIso(v) {
        if (!v) { return null; }
        var s = v.replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) { var p = s.split('-'); return { date: new Date(+p[0], +p[1] - 1, +p[2]), dateOnly: true }; }
        var dt = new Date(s);
        return isNaN(dt) ? null : { date: dt, dateOnly: false };
    }
    function convertTimes(rootEl) {
        var list = (rootEl || d).querySelectorAll('time[datetime]');
        for (var i = 0; i < list.length; i++) {
            var el = list[i];
            if (el.hasAttribute('data-greg')) { continue; }          /* an older banner script already handles it */
            if (el.getAttribute('data-atp-j') === el.textContent) { continue; }
            var p = parseIso(el.getAttribute('datetime'));
            if (!p) { continue; }
            var txt = el.textContent.trim();
            var withTime = !p.dateOnly && /\d:\d/.test(enNum(txt));
            var jal = jalaliText(p.date, withTime);
            if (!el.hasAttribute('data-atp-greg')) { el.setAttribute('data-atp-greg', txt); }
            if (isAbsolute(txt)) {
                el.textContent = jal;
                if (ltrPage()) { el.setAttribute('dir', 'rtl'); }        /* isolated inside a left-to-right page */
            }
            var tip = dualTitle('\u200F' + jalaliText(p.date, !p.dateOnly), englishText(p.date, !p.dateOnly));
            if (el.title !== tip) { el.title = tip; }
            el.setAttribute('data-atp-j', el.textContent);
        }
    }

    /* ================= Jalali display of dates written as plain text =================
       Jira Software, reports, gadgets and the work log print Gregorian dates as text ("12/Oct/26 11:46 PM",
       "Oct 12", "14 Sep 2026") and durations as "1w 3d". Persian users get them in Jalali / Persian. */
    var EN_MON = EN_LONG.concat(EN_SHORT, ['Sept']);
    var MON_RE = '(' + EN_MON.join('|') + ')';
    var AMPM = '(?:\\s*([AaPp]\\.?[Mm]\\.?))';
    var TIME_RE = '(?:[ ,]+(\\d{1,2}):(\\d{2})' + AMPM + '?)?';
    var RX_DMY = new RegExp('\\b(\\d{1,2})[\\/\\-. ]' + MON_RE + '[\\/\\-. ,]+(\\d{4}|\\d{2})\\b' + TIME_RE, 'g');
    var RX_MDY = new RegExp('\\b' + MON_RE + '\\.? (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?\\b' + TIME_RE, 'g');
    var RX_DM = new RegExp('\\b(\\d{1,2})[\\/\\- ]' + MON_RE + '\\b', 'g');
    var RX_MY = new RegExp('\\b' + MON_RE + '[ \\/\\-](\\d{4})\\b', 'g');
    var RX_ISO = /\b(20\d{2}|19\d{2})-(\d{2})-(\d{2})\b/g;
    var RX_AMPM = new RegExp('\\b(\\d{1,2}):(\\d{2})' + AMPM + '(?![A-Za-z])', 'g');
    var RX_WDAY = new RegExp('\\b(' + EN_DAYS.join('|') + '|' + EN_DAYS.map(function (x) { return x.slice(0, 3); }).join('|') + ')\\b(?=,?\\s+\\d)', 'g');
    var RX_DUR = /^(\s*[(:\u060c]?\s*)((?:\d+(?:[.,]\d+)?\s?[wdhm]\s*)+)(\)?\s*)$/;
    var DUR_UNIT = { w: 'هفته', d: 'روز', h: 'ساعت', m: 'دقیقه' };
    var FA_WEEKDAYS = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
    var QUICK = new RegExp(MON_RE + '|\\d:\\d\\d\\s*[AaPp]|\\d\\s?[wdhm]\\b|\\b(?:19|20)\\d\\d-\\d\\d-\\d\\d\\b');

    function monNum(s) {
        var t = s.toLowerCase().slice(0, 3);
        for (var i = 0; i < 12; i++) { if (EN_SHORT[i].toLowerCase() === t) { return i + 1; } }
        return 0;
    }
    function hhmm(h, mi, ap) {
        h = +h;
        if (ap) { var pm = /^p/i.test(ap); h = (h % 12) + (pm ? 12 : 0); }
        return faNum(pad(h) + ':' + mi);
    }
    function jDate(gy, gm, gd, withYear) {
        if (!gm || gd < 1 || gd > 31) { return null; }
        var j = toJalali(gy, gm, gd);
        return faNum(j.jd) + ' ' + J_MONTHS[j.jm - 1] + (withYear ? ' ' + faNum(j.jy) : '');
    }
    function guessYear(gm, gd) {
        var now = new Date(), y = now.getFullYear(), dt = new Date(y, gm - 1, gd);
        if (dt - now > 183 * 864e5) { y--; } else if (now - dt > 183 * 864e5) { y++; }
        return y;
    }
    function monthSpan(gy, gm, sep) {
        var a = toJalali(gy, gm, 1), b = toJalali(gy, gm, new Date(gy, gm, 0).getDate());
        return a.jy === b.jy ? J_MONTHS[a.jm - 1] + sep + J_MONTHS[b.jm - 1] + ' ' + faNum(a.jy)
                             : J_MONTHS[a.jm - 1] + ' ' + faNum(a.jy) + sep + J_MONTHS[b.jm - 1] + ' ' + faNum(b.jy);
    }
    function withTime(txt, h, mi, ap) { return h ? txt + '، ' + hhmm(h, mi, ap) : txt; }
    function persianDates(s, onlyDates) {
        if (!s || !QUICK.test(s)) { return s; }
        var out = s.replace(RX_DMY, function (m, dd, mon, yy, h, mi, ap) {
            var y = yy.length === 2 ? 2000 + (+yy) : +yy, r = jDate(y, monNum(mon), +dd, true);
            return r ? iso(withTime(r, h, mi, ap)) : m;
        });
        out = out.replace(RX_MDY, function (m, mon, dd, yy, h, mi, ap) {
            var gm = monNum(mon), r = jDate(yy ? +yy : guessYear(gm, +dd), gm, +dd, !!yy);
            return r ? iso(withTime(r, h, mi, ap)) : m;
        });
        out = out.replace(RX_DM, function (m, dd, mon) {
            var gm = monNum(mon);
            var r = jDate(guessYear(gm, +dd), gm, +dd, false);
            return r ? iso(r) : m;
        });
        out = out.replace(RX_MY, function (m, mon, yy) { return iso(monthSpan(+yy, monNum(mon), '–')); });
        out = out.replace(RX_ISO, function (m, y, mo, dd) { var r = jDate(+y, +mo, +dd, true); return r ? iso(r) : m; });
        if (onlyDates) { return out; }
        out = out.replace(RX_WDAY, function (m, wd) {
            for (var i = 0; i < 7; i++) { if (EN_DAYS[i].slice(0, 3).toLowerCase() === wd.slice(0, 3).toLowerCase()) { return FA_WEEKDAYS[i]; } }
            return m;
        });
        return out.replace(RX_AMPM, function (m, h, mi, ap) { return hhmm(h, mi, ap); });
    }
    function persianDuration(s) {
        var m = RX_DUR.exec(s);
        if (!m) { return s; }
        var re = /(\d+(?:[.,]\d+)?)\s?([wdhm])/g, x, res = [];
        while ((x = re.exec(m[2]))) { res.push(faNum(x[1].replace(/[.,]/, '٫')) + ' ' + DUR_UNIT[x[2]]); }
        return res.length ? m[1] + res.join(' و ') + m[3] : s;
    }

    var TX_SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, CODE: 1, PRE: 1, NOSCRIPT: 1, KBD: 1, SAMP: 1 };
    var TX_ATTRS = ['title', 'data-tooltip', 'original-title', 'aria-label'];
    function skipEl(el) {
        for (var e = el, i = 0; e && e.nodeType === 1 && i < 12; e = e.parentNode, i++) {
            if (TX_SKIP[e.nodeName] || e.isContentEditable) { return true; }
            var c = typeof e.className === 'string' ? e.className : '';
            if (/\b(jql|CodeMirror|atp-jdp|atp-latin)/.test(c)) { return true; }      /* atp-latin: Gregorian text we show on purpose */
        }
        return false;
    }
    /* English words that sit inside Persian sentences (locked Jira Software field names, role names, product words) */
    var PHRASES = [[/Story Points|Story points|STORY POINTS/g, 'امتیاز استوری'], [/\(Administrators\)/g, '(مدیران)'],
                   [/ساده‌شده‌ی Software/g, 'ساده‌شده'], [/\(Epic Link\)/g, '(پیوند اپیک)'], [/\(Sprint\)/g, '(اسپرینت)'],
                   [/\(GMT([+\-]\d{1,2}:\d{2})\)/g, function (m, z) { return '(گرینویچ ' + faNum(z) + ')'; }],
                   [/^Scheme: /, 'طرح: '], [/URL فید/g, 'نشانی فید'], [/Field Creation/g, 'ایجاد فیلد'], [/Default Notification Scheme/g, 'طرح اعلان پیش‌فرض'], [/Default Field Configuration/g, 'پیکربندی فیلد پیش‌فرض'],
                   [/>To Do</g, '>برای انجام<'], [/>In Progress</g, '>در حال انجام<'], [/>Done</g, '>انجام‌شده<'],
                   [/This issue is being actively worked on at the moment by the assignee\./g, 'مسئول در حال حاضر روی این مسئله کار می‌کند.'],
                   [/The issue is open and ready for the assignee to start work on it\./g, 'مسئله باز است و آماده‌ی شروع کار توسط مسئول.'],
                   [/^دریافت راهنمای آنلاین درباره‌ی [\x20-\x7E]+$/, 'دریافت راهنمای آنلاین']];
    /* help icons carry the English title of the Atlassian page they open */
    function helpTitle(el, a) {
        if (!/^[\x20-\x7E]+$/.test(a) || !/[A-Za-z]{3}/.test(a)) { return a; }
        var h = el.closest ? el.closest('a') : null, href = h ? (h.getAttribute('href') || '') : '';
        if (/docs\.atlassian|confluence\.atlassian|atlassian\.com|\/help/.test(href) || /help/i.test((el.className && el.className.baseVal === undefined ? el.className : '') + ' ' + (h ? h.className : ''))) { return 'راهنمای آنلاین'; }
        return a;
    }
    function phrases(v) {
        if (!/[A-Za-z]{3}/.test(v)) { return v; }
        for (var i = 0; i < PHRASES.length; i++) { v = v.replace(PHRASES[i][0], PHRASES[i][1]); }
        return v;
    }
    var RX_COLOR = /^\s*([^\x00-\x7F][^]*?)\s+color\s*$/;
    var RX_ICON_TITLE = /^\s*(Created with Sketch\.?|icon[\w\-]*|[\w\-]+\.svg)\s*$/;
    var RX_EN_DUR = /(\d+(?:\.\d+)?)\s(week|day|hour|minute|second)s?\b(,\s?)?/gi;
    var EN_DUR_FA = { week: 'هفته', day: 'روز', hour: 'ساعت', minute: 'دقیقه', second: 'ثانیه' };
    var RX_DUR_INLINE = /\b\d+[wdhm](?:\s+\d+[wdhm])+\b/g;
    var RX_FA_DUR = /(\d+(?:[.,]\d+)?)(\s(?:هفته|روز|ساعت|دقیقه|ثانیه))(,\s?)?/g;
    var RX_NUM_ONLY = /^\s*[+\-]?\d[\d.,]*\s*%?\s*$/;
    /* read-only places (dashboard gadgets, Jira Software reports): every number is shown with Persian digits.
       Elsewhere plain numbers stay as they are, because some Jira scripts read them back from the page. */
    var RX_KEY = /\b[A-Z][A-Z0-9_]+-\d+\b|\bv?\d+\.\d+\.\d+\b/;
    var DISPLAY = '.dashboard-item-content, .gadget, .ghx-report-content, #ghx-chart-view, #ghx-chart-data, #ghx-chart-header, #ghx-chart-legend, .ghx-sprint-report, .ghx-chart-data';
    function inDisplay(p) {
        var doc = p.ownerDocument;
        if (doc && doc.__atpGadget) { return !(p.closest && p.closest('a[href*="/browse/"]') && RX_KEY.test(p.textContent)); }
        return !!(p.closest && p.closest(DISPLAY));
    }
    function inChart(p) {
        return !!(p.closest && p.closest('svg, .tickLabel, .flot-text, .flot-tick-label, .ghx-chart-axis'));
    }
    /* JQL shown as text (quick filters, filters) is code: never touch it */
    var RX_JQL = /\b(AND|OR|ORDER BY|is (?:not )?EMPTY|in \(|not in|currentUser\(\)|openSprints\(\)|now\(\))|\s(?:=|!=|~|>=|<=|<|>)\s/;
    /* the example in date hints, written the way the Jalali box shows a date (and time) */
    function hintExample(withTime) {
        return faNum(25) + ' مهر ' + faNum(1405) + (withTime ? '، ساعت ' + faNum('09:30') : '');
    }
    function convText(node) {
        var v = node.nodeValue, p = node.parentNode, cut = v ? v.indexOf(EN_LINE) : -1;
        /* a two-line date tooltip that Jira shows as page text (AUI tooltips in the issue list): the Persian line
           is already done; the English line goes on a line of its own and keeps its Latin digits */
        if (cut >= 0) {
            if (p && p.nodeType === 1 && !skipEl(p)) {
                var en = node.ownerDocument.createElement('span');
                en.className = 'atp-latin'; en.dir = 'ltr'; en.style.display = 'block';
                en.textContent = v.slice(cut + EN_LINE.length);
                node.nodeValue = v.slice(0, cut);
                p.insertBefore(en, node.nextSibling);
            }
            return;
        }
        if (!v || v.length > 400 || !/[A-Za-z0-9]/.test(v)) { return; }
        if (RX_JQL.test(v)) { return; }
        if (!p || skipEl(p)) { return; }
        if (!isFa()) {                                                   /* "Jalali dates for all users": dates only */
            var rd = persianDates(v, true);
            if (rd !== v) { node.nodeValue = rd; }
            return;
        }
        var r = persianDuration(v);
        if (r === v) { r = persianDates(v); }
        if (/[dMy]{1,4}\/[dMy]{1,4}\/[dMy]{1,4}/.test(r)) {                 /* "(d/MMM/yy)" hints beside date fields */
            /* the customer portal's hint has no Persian translation: "Enter the date (and time) in the following format: dd/MMM/yyyy h:mm a." */
            r = r.replace(/Enter the date( and time)? in the following format:\s*[^.]*\./g, function (m, t) {
                return (t ? 'تاریخ و ساعت' : 'تاریخ') + ' را به این شکل وارد کنید: ' + hintExample(!!t) + '.';
            });
            /* "(d/MMM/yy)" or a bare "d/MMM/yyyy": only spaces inside brackets are taken, so the words around keep theirs */
            r = r.replace(/\(\s*d{1,2}\/M{1,4}\/y{2,4}(\s+[hHk]{1,2}:mm(?:\s*a)?)?\s*\)|d{1,2}\/M{1,4}\/y{2,4}(\s+[hHk]{1,2}:mm(?:\s*a)?)?/g, function (m, t1, t2) {
                return '(مثلاً ' + hintExample(!!(t1 || t2)) + ')';
            });
        }
        r = r.replace(/^Explore date( and time)? formats in Jira$/, function (m, t) { return 'قالب‌های تاریخ' + (t ? ' و ساعت' : '') + ' در Jira'; });   /* the portal hint's link */
        if (RX_EN_DUR.test(r)) {                                          /* "1 day, 2 hours" */
            RX_EN_DUR.lastIndex = 0;
            r = r.replace(RX_EN_DUR, function (m, n, unit, comma) { return n + ' ' + EN_DUR_FA[unit.toLowerCase()] + (comma ? ', ' : ''); });
        }
        RX_EN_DUR.lastIndex = 0;
        if (RX_DUR_INLINE.test(r)) { RX_DUR_INLINE.lastIndex = 0; r = r.replace(RX_DUR_INLINE, function (m) { return persianDuration(m); }); }
        RX_DUR_INLINE.lastIndex = 0;
        if (/\d\s(?:هفته|روز|ساعت|دقیقه|ثانیه)/.test(r)) {             /* server's own durations: "4 روز, 1 ساعت" */
            r = r.replace(RX_FA_DUR, function (m, n, unit, comma) { return faNum(n.replace(/[.,]/, '٫')) + unit + (comma ? ' و ' : ''); });
        }
        if ((RX_NUM_ONLY.test(r) || /^\s*\d{1,2}:\d{2}\s*$/.test(r)) && inChart(p)) { r = faNum(r).replace(/(\d)\.(\d)/g, '$1٫$2'); }   /* chart axes and labels */
        else if (/\d/.test(r) && inDisplay(p) && !RX_KEY.test(r)) { r = faNum(r).replace(/([۰-۹])\.([۰-۹])/g, '$1٫$2').replace(/%/g, '٪'); }   /* gadgets and reports only show numbers */
        if (RX_COLOR.test(r)) { r = r.replace(RX_COLOR, 'رنگ $1'); }
        r = phrases(r);                                       /* gadget colour menu: "آبی color" */
        if (p.nodeName.toLowerCase() === 'title' && RX_ICON_TITLE.test(r)) { r = ''; }                   /* "Created with Sketch." tooltips */
        if (r !== v) { node.nodeValue = r; }
    }
    function convAttrs(el) {
        if (el.nodeType !== 1 || TX_SKIP[el.nodeName]) { return; }
        for (var i = 0; i < TX_ATTRS.length; i++) {
            var a = el.getAttribute(TX_ATTRS[i]);
            if (a && a.indexOf(EN_LINE) >= 0) { continue; }                 /* a two-line date tooltip, already done */
            if (a && QUICK.test(a)) {
                var r = persianDates(a, !isFa());
                if (r !== a) {                                               /* a date tooltip keeps Jira's English text below */
                    var dual = TX_ATTRS[i] === 'title' && (isFa() ? persianDates(a, true) !== a : true);
                    el.setAttribute(TX_ATTRS[i], dual ? dualTitle(r, a) : r);
                }
            } else if (a && RX_COLOR.test(a)) { el.setAttribute(TX_ATTRS[i], a.replace(RX_COLOR, 'رنگ $1')); }
            else if (a && !RX_JQL.test(a)) { var ph = phrases(a); if (TX_ATTRS[i] === 'title') { ph = helpTitle(el, ph); } if (ph !== a) { el.setAttribute(TX_ATTRS[i], ph); } }
        }
    }
    /* jQuery UI date pickers (Jira Software reports): Jalali day numbers, month titles and week days */
    var WD_FA = { su: 'ی', mo: 'د', tu: 'س', we: 'چ', th: 'پ', fr: 'ج', sa: 'ش' };
    function jqPicker(box) {
        var cells = box.querySelectorAll('td[data-month][data-year]');
        for (var i = 0; i < cells.length; i++) {
            var a = cells[i].querySelector('a, span');
            if (!a || a.getAttribute('data-atp-g')) { continue; }
            var gd = +enNum(a.textContent), gy = +cells[i].getAttribute('data-year'), gm = +cells[i].getAttribute('data-month') + 1;
            if (!gd) { continue; }
            a.setAttribute('data-atp-g', String(gd));
            a.title = jDate(gy, gm, gd, true) || '';
            a.textContent = faNum(toJalali(gy, gm, gd).jd);
        }
        var titles = box.querySelectorAll('.ui-datepicker-title');
        for (var t = 0; t < titles.length; t++) {
            var tt = titles[t];
            if (tt.getAttribute('data-atp-j') === tt.textContent) { continue; }
            var mon = tt.querySelector('.ui-datepicker-month'), yr = tt.querySelector('.ui-datepicker-year');
            var mt = mon ? (mon.tagName === 'SELECT' ? (mon.options[mon.selectedIndex] || {}).text || '' : mon.textContent) : '';
            var yt = yr ? (yr.tagName === 'SELECT' ? (yr.options[yr.selectedIndex] || {}).text || '' : yr.textContent) : '';
            var gm2 = monNum(mt || ''), gy2 = +enNum(yt || '');
            if (gm2 && gy2 && !tt.querySelector('select')) {
                tt.textContent = monthSpan(gy2, gm2, ' – ');
                tt.setAttribute('data-atp-j', tt.textContent);
            }
        }
        var heads = box.querySelectorAll('thead th');
        for (var h = 0; h < heads.length; h++) {
            var el = heads[h].querySelector('span') || heads[h];
            var k = (el.getAttribute('title') || el.textContent || '').trim().slice(0, 2).toLowerCase();
            if (WD_FA[k] && el.children.length === 0) { el.textContent = WD_FA[k]; }
        }
        var nav = box.querySelectorAll('.ui-datepicker-prev span, .ui-datepicker-next span, .ui-datepicker-prev, .ui-datepicker-next');
        for (var n = 0; n < nav.length; n++) {
            var tx = (nav[n].getAttribute('title') || '').trim();
            if (/^Prev$/i.test(tx)) { nav[n].setAttribute('title', 'قبلی'); } else if (/^Next$/i.test(tx)) { nav[n].setAttribute('title', 'بعدی'); }
            if (nav[n].children.length === 0) {
                if (/^Prev$/i.test(nav[n].textContent)) { nav[n].textContent = 'قبلی'; } else if (/^Next$/i.test(nav[n].textContent)) { nav[n].textContent = 'بعدی'; }
            }
        }
        var sels = box.querySelectorAll('select.ui-datepicker-month option');
        for (var o = 0; o < sels.length; o++) {
            var gmo = monNum(sels[o].text);
            if (gmo && !sels[o].getAttribute('data-atp-j')) {
                var oa = toJalali(2026, gmo, 1), ob = toJalali(2026, gmo, new Date(2026, gmo, 0).getDate());
                sels[o].setAttribute('data-atp-j', '1');
                sels[o].text = J_MONTHS[oa.jm - 1] + '–' + J_MONTHS[ob.jm - 1];
            }
        }
    }
    function convTree(rootNode) {
        if (!rootNode) { return; }
        if (rootNode.nodeType === 3) { convText(rootNode); return; }
        if (rootNode.nodeType !== 1 || TX_SKIP[rootNode.nodeName]) { return; }
        var doc = rootNode.ownerDocument || d;
        var own = rootNode.closest ? rootNode.closest('.ui-datepicker') : null;
        if (own) { jqPicker(own); }
        var pickers = rootNode.querySelectorAll ? rootNode.querySelectorAll('.ui-datepicker') : [];
        for (var p = 0; p < pickers.length; p++) { jqPicker(pickers[p]); }
        if (skipEl(rootNode)) { return; }
        convAttrs(rootNode);
        var tw = doc.createTreeWalker(rootNode, 5, {
            acceptNode: function (n) { return n.nodeType === 1 && (TX_SKIP[n.nodeName] || n.isContentEditable) ? 2 : 1; }
        }), n;
        while ((n = tw.nextNode())) { if (n.nodeType === 3) { convText(n); } else { convAttrs(n); } }
    }
    var txQueue = [], txQueued = false;
    function txFlush() {
        txQueued = false;
        var q = txQueue; txQueue = [];
        for (var i = 0; i < q.length; i++) { try { convTree(q[i]); } catch (e) { /* never break Jira */ } }
    }
    function txPush(n) {
        txQueue.push(n);
        if (!txQueued) { txQueued = true; w.setTimeout(txFlush, 30); }
    }
    function watchTextIn(doc) {
        if (!doc || !doc.body || doc.__atpTx) { return; }
        doc.__atpTx = true;
        try { convTree(doc.body); } catch (e) { /* never break Jira */ }
        var MO = (doc.defaultView && doc.defaultView.MutationObserver) || w.MutationObserver;
        if (!MO) { return; }
        new MO(function (muts) {
            for (var i = 0; i < muts.length; i++) {
                var m = muts[i];
                if (m.type === 'characterData' || m.type === 'attributes') { txPush(m.target); }
                else { for (var j = 0; j < m.addedNodes.length; j++) { txPush(m.addedNodes[j]); } }
            }
        }).observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: TX_ATTRS });
    }
    /* gadgets run in same-origin frames; a frame without our scripts is converted from here */
    function watchFrameTexts() {
        var frames = d.querySelectorAll('iframe');
        for (var i = 0; i < frames.length; i++) {
            var f = frames[i], doc;
            if (/tox-edit-area|_ifr$/.test((f.className || '') + ' ' + (f.id || ''))) { continue; }      /* rich-text editors */
            if (!f.__atpTxLoad) { f.__atpTxLoad = true; f.addEventListener('load', function () { w.setTimeout(watchFrameTexts, 300); }); }
            try { doc = f.contentDocument; } catch (e) { continue; }
            if (!doc || !doc.body || doc.__atpTx || (doc.documentElement && doc.documentElement.getAttribute('data-atp'))) { continue; }
            if (doc.readyState !== 'complete' && !doc.body.firstChild) { continue; }      /* about:blank before the gadget loads */
            if (/gadget/i.test((f.className || '') + ' ' + (f.id || '') + ' ' + (f.name || '')) || (f.closest && f.closest('.dashboard-item-frame, .gadget, .dashboard-item-content'))) { doc.__atpGadget = true; }
            watchTextIn(doc);
        }
    }

    /* time fields accept only "3w 4d 12h": Persian digits and unit words typed by users are written back that way */
    var RX_TIME_FIELD = /timeLogged|timetracking|Estimate|adjustmentAmount|timeSpent/i;
    var FA_UNIT = { 'هفته': 'w', 'روز': 'd', 'ساعت': 'h', 'دقیقه': 'm' };
    function normalizeDuration(v) {
        if (!v || !/[۰-۹٠-٩]|هفته|روز|ساعت|دقیقه/.test(v)) { return v; }
        return enNum(v).replace(/٫/g, '.')
            .replace(/(\d+(?:\.\d+)?)\s*(هفته|روز|ساعت|دقیقه)/g, function (m, n, u) { return n + FA_UNIT[u]; })
            .replace(/\s*(?:،|,|\bو\b|\sو\s)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    }
    function onTimeField(e) {
        var t = e.target;
        if (t && t.tagName === 'INPUT' && RX_TIME_FIELD.test((t.name || '') + ' ' + (t.id || ''))) {
            var n = normalizeDuration(t.value);
            if (n !== t.value) { t.value = n; }
        }
        if (t && t.tagName === 'FORM') {
            var list = t.querySelectorAll('input');
            for (var i = 0; i < list.length; i++) {
                if (RX_TIME_FIELD.test((list[i].name || '') + ' ' + (list[i].id || ''))) { var v = normalizeDuration(list[i].value); if (v !== list[i].value) { list[i].value = v; } }
            }
        }
    }

    /* ================= wiring ================= */
    var queued = false;
    function sweep() {
        queued = false;
        wrapCalendarSetup();
        if (dateOn()) {
            if (!d.__atpGadget) {                                       /* this page is itself a dashboard gadget */
                try { var fe = w.frameElement; if (fe && (/gadget/i.test((fe.className || '') + ' ' + (fe.id || '') + ' ' + (fe.name || '')) || (fe.closest && fe.closest('.dashboard-item-frame, .gadget, .dashboard-item-content')))) { d.__atpGadget = true; } } catch (e) { /* cross-origin parent */ }
            }
            convertTimes(); watchTextIn(d); watchFrameTexts();
        }
        if (!pickOn() && !dateOn()) { return; }
        if (pickOn()) { akSweep(); }
        var inputs = d.querySelectorAll('input.datepicker-input, input[id="duedate"], .aui-field-datepicker input, input.trigger-date-picker, input.date-picker[data-ifformat]');
        for (var i = 0; i < inputs.length; i++) {
            if (inputs[i].classList.contains('atp-jdp-disp') || isCompanion(inputs[i])) { continue; }
            if (pickOn()) { css(); mirror(inputs[i]); }
            if (!inputs[i].getAttribute('data-atp-h')) {
                inputs[i].setAttribute('data-atp-h', '1');
                inputs[i].addEventListener('change', function () { hint(this); });
                hint(inputs[i]);
            }
        }
    }
    function queue() {
        if (queued) { return; }
        queued = true;
        w.setTimeout(sweep, 30);
    }

    function start() {
        if (!dateOn() && !pickOn()) { return; }
        if (isFa()) { patchCalendarLanguage(); }     /* the server parses Persian month names for Persian users */
        if (pickOn()) {
            d.addEventListener('click', onTrigger, true);
            d.addEventListener('mousedown', onTrigger, true);            /* before the portal's own mousedown handlers */
            d.addEventListener('focusin', onFocusIn, true);
            d.addEventListener('focus', onFocusIn, true);                 /* jQuery focus handlers bound on the field itself */
            d.addEventListener('keydown', onAkKey, true);
        }
        d.addEventListener('change', onTimeField, true);
        d.addEventListener('blur', onTimeField, true);
        d.addEventListener('submit', onTimeField, true);
        sweep();
        if (w.MutationObserver && d.body) {
            new MutationObserver(function (muts) {
                for (var i = 0; i < muts.length; i++) {
                    if (muts[i].addedNodes.length || muts[i].type === 'characterData') { queue(); return; }
                }
            }).observe(d.body, { childList: true, subtree: true, characterData: true });
        }
    }

    w.ATP = w.ATP || {};
    w.ATP.dates = { start: start, toJalali: toJalali, toGregorian: toGregorian, strftime: strftime, strptime: strptime, jMonthLength: jMonthLength, text: persianDates, duration: persianDuration, normalizeDuration: normalizeDuration };

    wrapCalendarSetup();
    if (d.readyState === 'loading') { d.addEventListener('DOMContentLoaded', start); } else { start(); }
})(window, document);
