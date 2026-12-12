/* النواة: الحفظ المحلّي، أدوات المصحف، المراجعة المتباعدة، الواجهة العامّة */
var KEY = 'iqra.v1';
var DB = load();

function defDB() {
  return { v: 1, roles: { hafiz: false, sheikh: false }, profiles: [], cur: null,
    set: { reciter: 'Husary_Muallim_128kbps', rep: 3, qfs: 26, surprise: true },
    sheikh: { name: '', halaqa: '', students: [], sessions: [] } };
}
function load() {
  try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v) return Object.assign(defDB(), d); } catch (e) {}
  return defDB();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { toast('تعذّر الحفظ'); } }

/* ===== أدوات عامّة ===== */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
var AR = '٠١٢٣٤٥٦٧٨٩';
function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[d]; }); }
function today() { return dkey(new Date()); }
function dkey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function addDays(k, n) { var p = k.split('-'), d = new Date(+p[0], p[1] - 1, +p[2]); d.setDate(d.getDate() + n); return dkey(d); }
function dayDiff(a, b) { var pa = a.split('-'), pb = b.split('-'); return Math.round((new Date(+pb[0], pb[1] - 1, +pb[2]) - new Date(+pa[0], pa[1] - 1, +pa[2])) / 864e5); }
var MONTHS = ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
function fmtDate(k, withDay) { var p = k.split('-'), d = new Date(+p[0], p[1] - 1, +p[2]); return (withDay ? DAYS[d.getDay()] + ' ' : '') + ar(+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + ar(p[0]); }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function vib() { try { window.Android && Android.vibrate(); } catch (e) {} }

/* ===== المصحف ===== */
var N = Q.T.length; // 6236
var SURA_START = []; (function () { var s = 1; Q.S.forEach(function (x, i) { SURA_START[i + 1] = s; s += x[1]; }); })();
var AYAH_SURA = new Uint8Array(N + 1); (function () { for (var s = 1; s <= 114; s++) for (var a = 0; a < Q.S[s - 1][1]; a++) AYAH_SURA[SURA_START[s] + a] = s; })();
function suraOf(id) { return AYAH_SURA[id]; }
function ayaNo(id) { return id - SURA_START[suraOf(id)] + 1; }
function aid(s, a) { return SURA_START[s] + a - 1; }
function sName(s) { return Q.S[s - 1][0]; }
function sCount(s) { return Q.S[s - 1][1]; }
function text(id) { return Q.T[id - 1]; }
function findIn(list, id) { var lo = 0, hi = list.length - 2; while (lo < hi) { var m = (lo + hi + 1) >> 1; if (list[m] <= id) lo = m; else hi = m - 1; } return lo + 1; }
function pageOf(id) { return findIn(Q.P, id); }
function juzOf(id) { return findIn(Q.J, id); }
function quarterOf(id) { return findIn(Q.H, id); }
function pageRange(p) { return [Q.P[p - 1], Q.P[p] - 1]; }
function juzRange(j) { return [Q.J[j - 1], Q.J[j] - 1]; }
function refTxt(a, b) {
  var s1 = suraOf(a), s2 = suraOf(b);
  if (s1 === s2) return 'سورة ' + sName(s1) + ' ' + (a === b ? 'الآية ' + ar(ayaNo(a)) : ar(ayaNo(a)) + '–' + ar(ayaNo(b)));
  return sName(s1) + ' ' + ar(ayaNo(a)) + ' ← ' + sName(s2) + ' ' + ar(ayaNo(b));
}
function words(t) { return t.split(/[\s ]+/).filter(function (w) { return /[ء-يٱ]/.test(w); }); }
/* تطبيع لمقارنة النصّ المسموع */
function norm(s) {
  return s.replace(/ٰ/g, 'ا').replace(/[ٱآأإ]/g, 'ا').replace(/[ً-ٟۖ-ۭـ]/g, '')
    .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^ء-ي\s]/g, '').replace(/\s+/g, ' ').trim();
}
function lev(a, b) { var m = a.length, n = b.length, d = []; for (var i = 0; i <= m; i++) { d[i] = [i]; } for (var j = 1; j <= n; j++) d[0][j] = j;
  for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
function simWord(a, b) { if (!a || !b) return 0; return 1 - lev(a, b) / Math.max(a.length, b.length); }

/* ===== الملف الشخصي والمحفوظ ===== */
function P() { for (var i = 0; i < DB.profiles.length; i++) if (DB.profiles[i].id === DB.cur) return DB.profiles[i]; return DB.profiles[0] || null; }
function newProfile(o) {
  return Object.assign({ id: uid(), name: '', kind: 'child', g: 'b', dir: 'back', start: 1, unit: 'a5', rev: '2',
    mem: '', created: today(), stars: 0, log: {}, pages: {}, tasks: {}, wtask: null, badges: {}, tests: { n: 0, ok: 0, perfect: 0 },
    revCount: 0, taskCount: 0, streak: 0, best: 0, lastDay: null, week: { k: '', s: 0 }, weekGoal: 70, weekGift: '', juzGift: '',
    assigned: [], sheikhName: '', certs: {}, surpriseDay: '' }, o || {});
}
/* المحفوظ: سلسلة من 6236 حرفًا (0/1) */
function memArr(p) { if (!p._m || p._ms !== p.mem) { var m = new Uint8Array(N + 1); for (var i = 0; i < p.mem.length; i++) if (p.mem.charCodeAt(i) === 49) m[i + 1] = 1; p._m = m; p._ms = p.mem; } return p._m; }
function setMem(p, ids, v) { var m = memArr(p); ids.forEach(function (id) { m[id] = v ? 1 : 0; }); var s = ''; for (var i = 1; i <= N; i++) s += m[i] ? '1' : '0'; s = s.replace(/0+$/, ''); p.mem = s; p._ms = s; }
function isMem(p, id) { return memArr(p)[id] === 1; }
function memCount(p) { var m = memArr(p), c = 0; for (var i = 1; i <= N; i++) c += m[i]; return c; }
function memInRange(p, a, b) { var m = memArr(p), c = 0; for (var i = a; i <= b; i++) c += m[i]; return c; }
function juzPct(p, j) { var r = juzRange(j); return memInRange(p, r[0], r[1]) / (r[1] - r[0] + 1); }
function fullJuz(p) { var c = 0; for (var j = 1; j <= 30; j++) if (juzPct(p, j) >= 1) c++; return c; }
function suraPct(p, s) { return memInRange(p, SURA_START[s], SURA_START[s] + sCount(s) - 1) / sCount(s); }
function titleOf(p) { var f = fullJuz(p), t = C.titles[0][1]; C.titles.forEach(function (x) { if (f >= x[0]) t = x[1]; }); return t; }
function memRanges(p) { var m = memArr(p), r = [], s = 0; for (var i = 1; i <= N + 1; i++) { if (i <= N && m[i]) { if (!s) s = i; } else if (s) { r.push([s, i - 1]); s = 0; } } return r; }

/* ترتيب خطّة الحفظ */
function planOrder(p) {
  if (p._plan && p._planKey === p.dir + p.start) return p._plan;
  var o = [];
  if (p.dir === 'back') { var s0 = suraOf(p.start); for (var s = s0; s >= 1; s--) { var a0 = s === s0 ? p.start : SURA_START[s]; for (var id = a0; id < SURA_START[s] + sCount(s); id++) o.push(id); }
    for (s = 114; s > s0; s--) for (id = SURA_START[s]; id < SURA_START[s] + sCount(s); id++) o.push(id); }
  else { for (id = p.start; id <= N; id++) o.push(id); for (id = 1; id < p.start; id++) o.push(id); }
  p._plan = o; p._planKey = p.dir + p.start; return o;
}
/* المقطع الجديد التالي */
function nextPortion(p) {
  var o = planOrder(p), m = memArr(p), i = 0;
  while (i < o.length && m[o[i]]) i++;
  if (i >= o.length) return null;
  var first = o[i], s = suraOf(first), n;
  var u = C.units.filter(function (x) { return x[0] === p.unit; })[0] || C.units[1];
  if (u[2]) n = u[2];
  else if (p.unit === 'quarter') { var q = quarterOf(first); n = Q.H[q] - first; }
  else { var pg = pageOf(first), r = pageRange(pg); n = r[1] - first + 1; if (p.unit === 'half') n = Math.min(n, Math.max(1, Math.ceil((r[1] - r[0] + 1) / 2))); }
  var ids = [];
  for (var k = i; k < o.length && ids.length < n; k++) { if (m[o[k]]) break; if (suraOf(o[k]) !== s) break; if (ids.length && o[k] !== ids[ids.length - 1] + 1) break; ids.push(o[k]); }
  // لا نترك أقلّ من آيتين في آخر السورة
  var end = SURA_START[s] + sCount(s) - 1, last = ids[ids.length - 1];
  if (end - last > 0 && end - last <= 2 && !m[last + 1]) { for (var x = last + 1; x <= end; x++) if (!m[x]) ids.push(x); }
  return ids;
}

/* ===== المراجعة المتباعدة (بالصفحات) ===== */
var GAPS = [1, 2, 4, 7, 14, 30, 60];
function touchPage(p, pg, lvl) { var r = p.pages[pg] || { l: 0, d: today(), at: today() }; r.l = lvl; r.at = today(); r.d = addDays(today(), GAPS[Math.min(lvl, GAPS.length - 1)]); p.pages[pg] = r; }
function rateReview(p, pg, q) { // q: 2 ممتاز، 1 جيد، 0 أخطأت
  var r = p.pages[pg] || { l: 0 }; var l = q === 2 ? r.l + 1 : q === 1 ? Math.max(1, r.l) : 0; touchPage(p, pg, l);
}
function memPages(p) { var m = memArr(p), out = []; for (var pg = 1; pg <= 604; pg++) { var r = pageRange(pg), c = 0; for (var i = r[0]; i <= r[1]; i++) c += m[i]; if (c) out.push(pg); } return out; }
function ensurePages(p) { memPages(p).forEach(function (pg) { if (!p.pages[pg]) p.pages[pg] = { l: 2, d: addDays(today(), 1 + Math.floor(Math.random() * 7)), at: today() }; }); }
/* مراجعة قريبة: آخر ما حُفظ في 7 أيام (غير اليوم) */
function nearItems(p) {
  var out = [], t = today();
  for (var k = 1; k <= 7; k++) { var d = addDays(t, -k), L = p.log[d]; if (L && L.newIds && L.newIds.length) out.push({ ids: L.newIds, day: d }); }
  return out.slice(0, 3);
}
function farItems(p) {
  ensurePages(p);
  var t = today(), near = {}, due = [];
  nearItems(p).forEach(function (it) { it.ids.forEach(function (id) { near[pageOf(id)] = 1; }); });
  Object.keys(p.pages).forEach(function (pg) { pg = +pg; var r = p.pages[pg]; if (!near[pg] && r.d <= t && r.at !== t) due.push([pg, r.d, r.l]); });
  due.sort(function (a, b) { return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[2] - b[2]; });
  var lim = +(p.rev || 2); return due.slice(0, lim).map(function (x) { return x[0]; });
}
function memIdsOnPage(p, pg) { var r = pageRange(pg), o = []; for (var i = r[0]; i <= r[1]; i++) if (isMem(p, i)) o.push(i); return o; }

/* ===== السجلّ اليومي والنجوم ===== */
function dayLog(p, d) { d = d || today(); if (!p.log[d]) p.log[d] = { s: 0, newIds: [], near: [], far: [], tasks: 0, tests: 0 }; return p.log[d]; }
function addStars(p, n, why) {
  p.stars += n; var L = dayLog(p); L.s += n;
  var wk = weekKey(today()); if (p.week.k !== wk) p.week = { k: wk, s: 0 }; p.week.s += n;
  save();
}
function weekKey(k) { var p = k.split('-'), d = new Date(+p[0], p[1] - 1, +p[2]); var dow = (d.getDay() + 1) % 7; d.setDate(d.getDate() - dow); return dkey(d); } // الأسبوع يبدأ السبت
function markActive(p) { // يُحسب اليوم في السلسلة عند إنجاز أيّ ورد
  var t = today(); if (p.lastDay === t) return false;
  if (p.lastDay && dayDiff(p.lastDay, t) === 1) p.streak++; else p.streak = 1;
  p.lastDay = t; if (p.streak > p.best) p.best = p.streak; save(); return true;
}
function liveStreak(p) { if (!p.lastDay) return 0; var d = dayDiff(p.lastDay, today()); return d <= 1 ? p.streak : 0; }

/* الأوسمة */
function checkBadges(p) {
  var got = [], c = memCount(p), has = function (k, cond) { if (cond && !p.badges[k]) { p.badges[k] = today(); got.push(k); } };
  has('first', c >= 1);
  var anySura = false; for (var s = 1; s <= 114 && !anySura; s++) if (suraPct(p, s) >= 1) anySura = true; has('surah', anySura);
  has('s7', p.best >= 7); has('s30', p.best >= 30); has('a100', c >= 100); has('j30', juzPct(p, 30) >= 1);
  has('juz1', fullJuz(p) >= 1); has('hizb', fullJuz(p) >= 5); has('q5', p.tests.n >= 5); has('perfect', p.tests.perfect >= 1);
  has('rev50', p.revCount >= 50); has('task30', p.taskCount >= 30);
  if (got.length) save();
  return got;
}
/* شهادات ختم الأجزاء */
function newCerts(p) { var o = []; for (var j = 1; j <= 30; j++) if (juzPct(p, j) >= 1 && !p.certs[j]) { p.certs[j] = today(); o.push(j); } if (o.length) save(); return o; }

/* ===== الواجهة العامّة ===== */
function toast(m, ms) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, ms || 2200); }
var STACK = [];
function sheet(html, onClose) {
  var o = document.createElement('div'); o.className = 'ov'; o.innerHTML = '<div class="sheet">' + html + '</div>';
  o.addEventListener('click', function (e) { if (e.target === o) closeTop(); });
  document.body.appendChild(o); STACK.push({ el: o, close: onClose }); return o.firstChild;
}
function full(html, onClose) { var o = document.createElement('div'); o.className = 'full'; o.innerHTML = html; document.body.appendChild(o); STACK.push({ el: o, close: onClose }); return o; }
function closeTop() { var t = STACK.pop(); if (!t) return false; stopAudio(); t.el.remove(); if (t.close) t.close(); return true; }
function closeAll() { while (STACK.length) closeTop(); }
window.appBack = function () {
  if (document.querySelector('.cele')) { document.querySelector('.cele').remove(); return 'ok'; }
  if (closeTop()) return 'ok';
  if (TAB !== 'home' && TAB !== homeTab()) { go(homeTab()); return 'ok'; }
  if (window._exitAsk && Date.now() - window._exitAsk < 2000) return 'exit';
  window._exitAsk = Date.now(); toast('اضغط مرّة أخرى للخروج'); return 'ok';
};
function confetti(n) { var e = ['⭐', '✨', '🌟', '💛', '🌙']; for (var i = 0; i < (n || 26); i++) { var c = document.createElement('div'); c.className = 'conf'; c.textContent = pick(e); c.style.left = Math.random() * 100 + 'vw'; c.style.animationDuration = 2 + Math.random() * 2.5 + 's'; c.style.animationDelay = Math.random() * .6 + 's'; document.body.appendChild(c); setTimeout(function (x) { x.remove(); }.bind(null, c), 5200); } }
function celebrate(icon, title, msg, plus, then) {
  var p = P(), kid = p && p.kind === 'child';
  var d = document.createElement('div'); d.className = 'cele';
  d.innerHTML = '<div class="big">' + icon + '</div><h2>' + title + '</h2><p>' + msg + '</p>' + (plus ? '<div class="plus">+' + ar(plus) + ' ⭐</div>' : '') + '<button class="btn gold">' + (kid ? 'رائع! 🎉' : 'متابعة') + '</button>';
  d.querySelector('button').onclick = function () { d.remove(); then && then(); };
  document.body.appendChild(d); vib(); if (kid || plus >= 5) confetti(kid ? 34 : 16);
}
function ring(pct, label, sub) {
  var r = 27, c = 2 * Math.PI * r, o = c * (1 - Math.min(1, pct));
  return '<svg class="ring" viewBox="0 0 64 64"><circle cx="32" cy="32" r="' + r + '" fill="none" stroke="#efe6d2" stroke-width="7"/><circle cx="32" cy="32" r="' + r + '" fill="none" stroke="url(#gg)" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + o + '" transform="rotate(-90 32 32)"/><defs><linearGradient id="gg"><stop offset="0" stop-color="#d4a73c"/><stop offset="1" stop-color="#1f7a5a"/></linearGradient></defs><text x="32" y="' + (sub ? 33 : 38) + '" text-anchor="middle" font-size="' + (sub ? 15 : 16) + '" font-weight="700" fill="#0e3b2e" font-family="Tajawal">' + label + '</text>' + (sub ? '<text x="32" y="46" text-anchor="middle" font-size="9" fill="#6b7d74" font-family="Tajawal">' + sub + '</text>' : '') + '</svg>';
}

/* ===== الصوت ===== */
var AUD = null, AUDQ = [], AUDI = 0, AUDREP = 0, AUDCB = null;
function audUrl(id) { var s = suraOf(id), a = ayaNo(id); return 'https://everyayah.com/data/' + DB.set.reciter + '/' + ('00' + s).slice(-3) + ('00' + a).slice(-3) + '.mp3'; }
function playIds(ids, rep, onAyah, onEnd) {
  stopAudio(); AUDQ = ids.slice(); AUDI = 0; AUDREP = 0; AUDCB = { a: onAyah, e: onEnd, rep: rep || 1 };
  AUD = new Audio(); AUD.onended = function () { AUDREP++; if (AUDREP < AUDCB.rep) { AUD.currentTime = 0; AUD.play(); return; } AUDREP = 0; AUDI++; nextAud(); };
  AUD.onerror = function () { toast('تعذّر تشغيل الصوت — تأكّد من الاتصال بالإنترنت'); var cb = AUDCB; stopAudio(); cb && cb.e && cb.e(); };
  nextAud();
}
function nextAud() { if (!AUD) return; if (AUDI >= AUDQ.length) { var cb = AUDCB; stopAudio(); cb && cb.e && cb.e(); return; } AUD.src = audUrl(AUDQ[AUDI]); AUD.play().catch(function () {}); AUDCB.a && AUDCB.a(AUDQ[AUDI]); }
function stopAudio() { if (AUD) { try { AUD.pause(); } catch (e) {} AUD.onended = null; AUD.onerror = null; AUD = null; } AUDCB = null; }
function audioOn() { return !!AUD; }

/* ===== التعرّف على الصوت (تسميع ذاتي) ===== */
var SPEECH_CB = null;
window.onSpeech = function (t) { var cb = SPEECH_CB; SPEECH_CB = null; cb && cb(t); };
function listen(cb) {
  if (window.Android && Android.listen) { SPEECH_CB = cb; Android.listen('ar-SA'); return; }
  var R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) { toast('التسميع الصوتي غير متاح على هذا الجهاز'); return; }
  var r = new R(); r.lang = 'ar-SA'; r.onresult = function (e) { cb(e.results[0][0].transcript); }; r.onerror = function () { cb(null); }; r.start(); toast('🎤 تكلّم الآن…');
}
/* مقارنة المسموع بالآيات: يعيد لكلّ كلمة هل نُطقت */
function matchSpoken(ids, spoken) {
  var sw = norm(spoken || '').split(' ').filter(Boolean), out = [], j = 0;
  ids.forEach(function (id) { words(text(id)).forEach(function (w) {
    var nw = norm(w), ok = false;
    for (var k = j; k < Math.min(sw.length, j + 4); k++) { if (simWord(nw, sw[k]) >= .6) { ok = true; j = k + 1; break; } }
    out.push(ok);
  }); });
  return out;
}

/* ===== مشاركة الرموز بين الحافظ والشيخ ===== */
function b64e(s) { return btoa(unescape(encodeURIComponent(s))); }
function b64d(s) { return decodeURIComponent(escape(atob(s))); }
function packCode(obj) { return '⟦IQRA:' + b64e(JSON.stringify(obj)) + '⟧'; }
function unpackCode(txt) { var m = /IQRA:([A-Za-z0-9+/=\s]+)/.exec(txt || ''); if (!m) return null; try { return JSON.parse(b64d(m[1].replace(/\s/g, ''))); } catch (e) { return null; } }
function shareText(t) { if (window.Android && Android.share) Android.share(t); else if (navigator.share) navigator.share({ text: t }).catch(function () {}); else { try { navigator.clipboard.writeText(t); toast('نُسخ النصّ'); } catch (e) { toast('انسخ النصّ يدويًا'); } } }
function compactRanges(r) { return r.map(function (x) { return x[0] === x[1] ? x[0] : x[0] + '-' + x[1]; }).join(','); }
function expandRanges(s) { var o = []; (s || '').split(',').forEach(function (t) { if (!t) return; var p = t.split('-'); o.push([+p[0], +(p[1] || p[0])]); }); return o; }
