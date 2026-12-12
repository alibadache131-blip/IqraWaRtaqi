/* جهة الشيخ أو المكلّف بالمتابعة: الطلبة، الحصص، الحضور، التسميع، السجلّ */
var SH = function () { return DB.sheikh; };
var ATT = { p: 'حاضر', l: 'متأخّر', a: 'غائب', e: 'غائب بعذر' };
var GRADES = ['ممتاز', 'جيّد جدًّا', 'جيّد', 'مقبول', 'يُعاد'];
function autoGrade(err) { return err === 0 ? 0 : err <= 2 ? 1 : err <= 4 ? 2 : err <= 6 ? 3 : 4; }
function stu(id) { return SH().students.filter(function (s) { return s.id === id; })[0]; }
function sessionOf(d) { return SH().sessions.filter(function (s) { return s.d === d; })[0]; }

/* إحصاءات طالب من الحصص */
function stuStats(st) {
  var att = { p: 0, l: 0, a: 0, e: 0 }, abs = [], mem = new Uint8Array(N + 1), timeline = [], grades = [0, 0, 0, 0, 0], last = null;
  (st.prev || []).forEach(function (r) { for (var i = r[0]; i <= r[1]; i++) mem[i] = 1; });
  if (st.report) expandRanges(st.report.mem).forEach(function (r) { for (var i = r[0]; i <= r[1]; i++) mem[i] = 1; });
  var sorted = SH().sessions.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  sorted.forEach(function (ss) {
    var r = ss.rec[st.id]; if (!r) return;
    att[r.att] = (att[r.att] || 0) + 1; if (r.att === 'a' || r.att === 'e') abs.push([ss.d, r.att]);
    if (r.nf && r.nt && r.ng < 4) for (var i = r.nf; i <= r.nt; i++) mem[i] = 1;
    if (r.nf) { grades[r.ng]++; last = { d: ss.d, r: r }; }
    if (r.rf) grades[r.rg]++;
    var c = 0; for (var k = 1; k <= N; k++) c += mem[k]; timeline.push([ss.d, c]);
  });
  var tot = att.p + att.l + att.a + att.e, c2 = 0; for (var k = 1; k <= N; k++) c2 += mem[k];
  return { att: att, tot: tot, rate: tot ? Math.round((att.p + att.l) / tot * 100) : 0, abs: abs, mem: c2, memArr: mem, timeline: timeline, grades: grades, last: last };
}

/* ===== الصفحة الرئيسية للحلقة ===== */
function renderHalaqa() {
  var sh = SH(), t = today(), ss = sessionOf(t);
  setHeader('<div class="hrow"><span class="av">🕌</span><div class="who"><small>' + esc(sh.name || 'المُتابِع') + '</small><b>' + esc(sh.halaqa || 'حلقتي') + '</b></div><button class="ibtn" onclick="importCodeSheet()" title="استيراد تقرير">📥</button><button class="ibtn" onclick="openSettings()">⚙️</button></div>' +
    '<div class="hstats"><div class="hst"><b>' + ar(sh.students.length) + '</b><small>👥 طالب</small></div><div class="hst"><b>' + ar(sh.sessions.length) + '</b><small>📅 حصّة</small></div><div class="hst"><b>' + (ss ? ar(Object.keys(ss.rec).filter(function (k) { return ss.rec[k].att === 'p' || ss.rec[k].att === 'l'; }).length) : '—') + '</b><small>✅ حاضر اليوم</small></div></div>');
  var h = '';
  if (!sh.students.length) {
    h += '<div class="empty"><span class="e">👥</span>لا يوجد طلبة بعد<br><br><button class="btn" onclick="editStudent()">+ أضف أوّل طالب</button></div>';
    return setMain(h);
  }
  h += '<button class="btn gold block" style="margin-bottom:12px" onclick="openSession(today())">📋 ' + (ss ? 'متابعة حصّة اليوم' : 'بدء حصّة اليوم') + '</button>';
  h += '<div class="sec-t"><h3>الطلبة</h3><button class="btn sm light" onclick="editStudent()">+ طالب</button></div><div class="card">';
  sh.students.forEach(function (s) {
    var st = stuStats(s), r = ss && ss.rec[s.id];
    h += '<button class="stu" onclick="openStudent(\'' + s.id + '\')"><span class="av">' + esc((s.name || '?').charAt(0)) + '</span><span class="t"><b>' + esc(s.name) + '</b><small>' + ar(st.mem) + ' آية • حضور ' + ar(st.rate) + '٪' + (st.abs.length ? ' • ' + ar(st.abs.length) + ' غياب' : '') + '</small></span>' +
      (r ? '<span class="pill ' + (r.att === 'a' ? 'red' : r.att === 'l' ? 'gold' : '') + '">' + ATT[r.att] + '</span>' : '') + '</button>';
  });
  h += '</div>';
  if (sh.sessions.length) {
    h += '<div class="sec-t"><h3>آخر الحصص</h3></div><div class="card">';
    sh.sessions.slice().sort(function (a, b) { return a.d < b.d ? 1 : -1; }).slice(0, 6).forEach(function (s) {
      var ks = Object.keys(s.rec), pr = ks.filter(function (k) { return s.rec[k].att === 'p' || s.rec[k].att === 'l'; }).length;
      h += '<button class="sl" onclick="openSession(\'' + s.d + '\')"><span class="n">📅</span><span class="t"><b style="font-family:Tajawal;font-size:15px">' + fmtDate(s.d, true) + '</b><small>' + ar(pr) + ' حاضر من ' + ar(ks.length) + '</small></span></button>';
    });
    h += '</div>';
  }
  setMain(h);
}

/* ===== إضافة / تعديل طالب ===== */
function editStudent(id) {
  var s = id ? stu(id) : { id: uid(), name: '', kind: 'child', phone: '', parent: '', prev: [], note: '', tasks: [] };
  var el = sheet('<h3>' + (id ? 'تعديل الطالب' : 'طالب جديد') + '</h3>' +
    '<div class="fld"><label>الاسم</label><input id="sn" value="' + esc(s.name) + '"></div>' +
    '<div class="fld"><label>الفئة</label><div class="choice" id="sk"><button data-v="child" class="' + (s.kind === 'child' ? 'on' : '') + '"><span class="e">🧒</span>طفل</button><button data-v="adult" class="' + (s.kind === 'adult' ? 'on' : '') + '"><span class="e">🧔</span>كبير</button></div></div>' +
    '<div class="fld"><label>اسم الوليّ (اختياري)</label><input id="sp" value="' + esc(s.parent) + '"></div>' +
    '<div class="fld"><label>محفوظه السابق (اختياري)</label><select id="sv"><option value="">— لا شيء —</option><option value="30">جزء عمّ</option><option value="29">جزء عمّ وتبارك</option><option value="28">ثلاثة أجزاء (٢٨–٣٠)</option><option value="26">خمسة أجزاء (٢٦–٣٠)</option></select></div>' +
    '<div class="fld"><label>ملاحظات</label><textarea id="sx">' + esc(s.note) + '</textarea></div>' +
    '<button class="btn block" id="ok">حفظ</button>' + (id ? '<button class="btn ghost block" style="margin-top:8px;color:var(--red)" id="del">حذف الطالب</button>' : ''));
  $$('#sk button', el).forEach(function (b) { b.onclick = function () { $$('#sk button', el).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
  el.querySelector('#ok').onclick = function () {
    var n = el.querySelector('#sn').value.trim(); if (!n) return toast('اكتب اسم الطالب');
    s.name = n; s.kind = $('#sk .on', el).dataset.v; s.parent = el.querySelector('#sp').value.trim(); s.note = el.querySelector('#sx').value.trim();
    var pv = el.querySelector('#sv').value; if (pv) s.prev = [[Q.J[+pv - 1], N]];
    if (!id) SH().students.push(s); save(); closeTop(); toast('تمّ الحفظ'); go(TAB);
  };
  if (id) el.querySelector('#del').onclick = function () { if (!confirm('حذف ' + s.name + ' وكلّ سجلّه؟')) return; SH().students = SH().students.filter(function (x) { return x.id !== id; }); SH().sessions.forEach(function (ss) { delete ss.rec[id]; }); save(); closeAll(); go('halaqa'); };
}

/* ===== الحصّة ===== */
function openSession(d) {
  var sh = SH(), ss = sessionOf(d);
  if (!ss) { ss = { id: uid(), d: d, rec: {} }; sh.sessions.push(ss); sh.students.forEach(function (s) { ss.rec[s.id] = { att: 'p' }; }); save(); }
  var f = full('<div class="hdr" style="padding:12px 14px 14px"><div class="title-bar"><button class="ibtn" onclick="closeTop()">→</button><h2>حصّة ' + fmtDate(d, true) + '<div style="font-family:Tajawal;font-size:12px;opacity:.8;font-weight:400">الحضور والتسميع — يُحفظ تلقائيًا</div></h2></div></div><main id="sM" style="padding-bottom:40px"></main>', function () { go(TAB); });
  function draw() {
    var h = '<div class="hint" style="margin-bottom:10px">ح = حاضر • ت = متأخّر • غ = غائب • ع = غائب بعذر. المس اسم الطالب لتسجيل التسميع.</div><div class="card">';
    sh.students.forEach(function (s) {
      var r = ss.rec[s.id] || (ss.rec[s.id] = { att: 'p' });
      h += '<div class="stu"><span class="av">' + esc(s.name.charAt(0)) + '</span><button class="t" style="text-align:right" onclick="tasmiSheet(\'' + d + '\',\'' + s.id + '\')"><b>' + esc(s.name) + '</b><small>' + (r.nf ? '📖 ' + esc(refTxt(r.nf, r.nt)) + ' • ' + GRADES[r.ng] : '+ سجّل التسميع') + '</small></button>' +
        '<div class="att" data-s="' + s.id + '">' + [['p', 'ح'], ['l', 'ت'], ['a', 'غ'], ['e', 'ع']].map(function (a) { return '<button class="' + a[0] + (r.att === a[0] ? ' on' : '') + '" data-a="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div></div>';
    });
    h += '</div><button class="btn ghost block" style="color:var(--red)" id="dels">حذف هذه الحصّة</button>';
    $('#sM', f).innerHTML = h;
    $$('.att', f).forEach(function (g) { $$('button', g).forEach(function (b) { b.onclick = function () { ss.rec[g.dataset.s].att = b.dataset.a; save(); vib(); draw(); }; }); });
    $('#dels', f).onclick = function () { if (!confirm('حذف حصّة ' + fmtDate(d) + '؟')) return; sh.sessions = sh.sessions.filter(function (x) { return x !== ss; }); save(); closeTop(); };
  }
  f._draw = draw; draw();
}
function rangePicker(prefix, from, to) {
  var s = from ? suraOf(from) : 114, a1 = from ? ayaNo(from) : 1, a2 = to ? ayaNo(to) : sCount(s);
  var opts = ''; for (var x = 114; x >= 1; x--) opts += '<option value="' + x + '"' + (x === s ? ' selected' : '') + '>' + ar(x) + ' — ' + sName(x) + '</option>';
  return '<div class="fld"><select id="' + prefix + 's"><option value="0">— لا شيء —</option>' + opts + '</select></div><div class="row"><div class="fld"><label>من الآية</label><input type="number" min="1" id="' + prefix + 'a" value="' + a1 + '"></div><div class="fld"><label>إلى الآية</label><input type="number" min="1" id="' + prefix + 'b" value="' + a2 + '"></div></div>';
}
function readRange(el, prefix) {
  var s = +el.querySelector('#' + prefix + 's').value; if (!s) return null;
  var a = Math.max(1, Math.min(sCount(s), +el.querySelector('#' + prefix + 'a').value || 1)), b = Math.max(a, Math.min(sCount(s), +el.querySelector('#' + prefix + 'b').value || sCount(s)));
  return [aid(s, a), aid(s, b)];
}
function tasmiSheet(d, sid) {
  var ss = sessionOf(d), r = ss.rec[sid], s = stu(sid), ne = r.ne || 0, re = r.re || 0;
  var ng = r.ng != null ? r.ng : 0, rg = r.rg != null ? r.rg : 0, nf = r.nf, nt = r.nt;
  // اقتراح المقطع التالي بعد آخر تسميع
  if (!nf) { var lst = stuStats(s).last; if (lst && lst.r.nt) { var sx = suraOf(lst.r.nt); if (ayaNo(lst.r.nt) < sCount(sx)) { nf = lst.r.nt + 1; nt = Math.min(SURA_START[sx] + sCount(sx) - 1, nf + (lst.r.nt - lst.r.nf)); } } }
  var grSeg = function (id) { return '<div class="seg" id="' + id + '" style="margin-top:8px">' + GRADES.map(function (g, i) { return '<button data-g="' + i + '">' + g + '</button>'; }).join('') + '</div>'; };
  var el = sheet('<h3>تسميع ' + esc(s.name) + '</h3>' +
    '<div class="card"><b>📖 الحفظ الجديد</b>' + rangePicker('n', nf, nt) + '<div class="row"><span>عدد الأخطاء</span><div class="stepper" id="nst"><button data-d="-1">−</button><b></b><button data-d="1">+</button></div></div>' + grSeg('ng') + '</div>' +
    '<div class="card"><b>🔁 المراجعة</b>' + rangePicker('r', r.rf, r.rt) + '<div class="row"><span>عدد الأخطاء</span><div class="stepper" id="rst"><button data-d="-1">−</button><b></b><button data-d="1">+</button></div></div>' + grSeg('rg') + '</div>' +
    '<div class="fld"><label>ملاحظة الشيخ</label><textarea id="nt" placeholder="مثال: يحتاج إلى ضبط المدود">' + esc(r.note || '') + '</textarea></div><button class="btn block" id="ok">حفظ التسميع</button>');
  if (!nf) el.querySelector('select#ns').value = '0';
  if (!r.rf) el.querySelector('select#rs').value = '0';
  function paint() { $$('#ng button', el).forEach(function (b) { b.classList.toggle('on', +b.dataset.g === ng); }); $$('#rg button', el).forEach(function (b) { b.classList.toggle('on', +b.dataset.g === rg); }); $('#nst b', el).textContent = ar(ne); $('#rst b', el).textContent = ar(re); }
  $$('#nst button', el).forEach(function (b) { b.onclick = function () { ne = Math.max(0, ne + +b.dataset.d); ng = autoGrade(ne); paint(); }; });
  $$('#rst button', el).forEach(function (b) { b.onclick = function () { re = Math.max(0, re + +b.dataset.d); rg = autoGrade(re); paint(); }; });
  $$('#ng button', el).forEach(function (b) { b.onclick = function () { ng = +b.dataset.g; paint(); }; });
  $$('#rg button', el).forEach(function (b) { b.onclick = function () { rg = +b.dataset.g; paint(); }; });
  paint();
  el.querySelector('#ok').onclick = function () {
    var nr = readRange(el, 'n'), rr = readRange(el, 'r');
    r.nf = nr ? nr[0] : 0; r.nt = nr ? nr[1] : 0; r.ne = ne; r.ng = ng; r.rf = rr ? rr[0] : 0; r.rt = rr ? rr[1] : 0; r.re = re; r.rg = rg;
    r.note = el.querySelector('#nt').value.trim(); if (r.att === 'a' || r.att === 'e') r.att = 'p';
    save(); closeTop(); toast('تمّ تسجيل التسميع'); var top = STACK[STACK.length - 1]; top && top.el._draw && top.el._draw();
  };
}

/* ===== سجلّ الطالب ===== */
function openStudent(id) {
  var s = stu(id), st = stuStats(s), sh = SH();
  var f = full('<div class="hdr" style="padding:12px 14px 14px"><div class="title-bar"><button class="ibtn" onclick="closeTop()">→</button><h2>' + esc(s.name) + '<div style="font-family:Tajawal;font-size:12px;opacity:.8;font-weight:400">سجلّ المتابعة</div></h2><button class="ibtn" onclick="editStudent(\'' + id + '\')">✏️</button></div></div><main style="padding-bottom:30px" id="stM"></main>', function () { go(TAB); });
  var h = '<div class="stat3"><div><b>' + ar(st.mem) + '</b><small>آية محفوظة</small></div><div><b>' + ar(st.rate) + '٪</b><small>نسبة الحضور</small></div><div><b>' + ar(st.abs.length) + '</b><small>غياب</small></div></div>';
  // منحنى التقدّم
  var tl = st.timeline;
  if (tl.length >= 2) {
    var mx = Math.max.apply(null, tl.map(function (x) { return x[1]; }).concat([1])), mn = Math.min.apply(null, tl.map(function (x) { return x[1]; }));
    var pts = tl.map(function (x, i) { return (10 + i / (tl.length - 1) * 300).toFixed(1) + ',' + (105 - (x[1] - mn) / Math.max(1, mx - mn) * 90).toFixed(1); });
    h += '<div class="card"><h3>📈 منحنى التقدّم</h3><svg class="chart" viewBox="0 0 320 120"><polyline points="' + pts.join(' ') + ' 310,115 10,115" fill="rgba(212,167,60,.18)" stroke="none"/><polyline points="' + pts.join(' ') + '" fill="none" stroke="#1f7a5a" stroke-width="3" stroke-linejoin="round"/>' + pts.map(function (p) { var c = p.split(','); return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="3.5" fill="#d4a73c"/>'; }).join('') + '</svg><div class="row muted"><span>' + fmtDate(tl[0][0]) + '</span><span style="text-align:left">' + fmtDate(tl[tl.length - 1][0]) + '</span></div></div>';
  }
  // التقديرات
  var tg = st.grades.reduce(function (a, b) { return a + b; }, 0);
  if (tg) h += '<div class="card"><h3>🏅 التقديرات</h3>' + GRADES.map(function (g, i) { return '<div class="kv"><span>' + g + '</span><b>' + ar(st.grades[i]) + '</b></div>'; }).join('') + '</div>';
  // الحضور
  h += '<div class="card"><h3>📅 الحضور</h3><div class="kv"><span>حاضر</span><b>' + ar(st.att.p) + '</b></div><div class="kv"><span>متأخّر</span><b>' + ar(st.att.l) + '</b></div><div class="kv"><span>غائب</span><b style="color:var(--red)">' + ar(st.att.a) + '</b></div><div class="kv"><span>غائب بعذر</span><b>' + ar(st.att.e) + '</b></div>' +
    (st.abs.length ? '<p class="muted" style="margin:8px 0 0">أيام الغياب: ' + st.abs.map(function (a) { return fmtDate(a[0]) + (a[1] === 'e' ? ' (بعذر)' : ''); }).join('، ') + '</p>' : '') + '</div>';
  // تقرير الطالب من تطبيقه
  if (s.report) { var R = s.report; h += '<div class="card" style="border:1.5px solid #9fcdb8"><h3>📲 آخر تقرير من تطبيق الطالب</h3><div class="muted">' + fmtDate(R.d) + '</div><div class="kv"><span>المحفوظ</span><b>' + ar(R.c) + ' آية</b></div><div class="kv"><span>السلسلة الحالية</span><b>' + ar(R.sk) + ' يومًا</b></div><div class="kv"><span>النجوم</span><b>' + ar(R.st) + '</b></div><div class="kv"><span>الاختبارات</span><b>' + ar(R.tn) + ' (' + ar(R.tp) + '٪ صواب)</b></div><div class="kv"><span>آيات جديدة هذا الأسبوع</span><b>' + ar(R.w) + '</b></div></div>'; }
  // آخر الحصص
  var recs = sh.sessions.filter(function (x) { return x.rec[id]; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; }).slice(0, 12);
  h += '<div class="card"><h3>🗂️ سجلّ الحصص</h3>' + (recs.length ? recs.map(function (x) { var r = x.rec[id]; return '<div class="kv" style="flex-wrap:wrap"><span>' + fmtDate(x.d) + ' <span class="pill ' + (r.att === 'a' ? 'red' : r.att === 'l' ? 'gold' : '') + '">' + ATT[r.att] + '</span></span><b style="font-weight:400;font-size:13px">' + (r.nf ? esc(refTxt(r.nf, r.nt)) + ' — ' + GRADES[r.ng] : '') + '</b>' + (r.note ? '<div class="muted" style="width:100%">📝 ' + esc(r.note) + '</div>' : '') + '</div>'; }).join('') : '<p class="muted">لا توجد حصص بعد</p>') + '</div>';
  // التكليفات
  h += '<div class="row"><button class="btn" id="asg">📩 تكليف</button><button class="btn light" id="rep">📤 تقرير للوليّ</button></div>';
  $('#stM', f).innerHTML = h;
  $('#asg', f).onclick = function () { assignSheet(id); };
  $('#rep', f).onclick = function () { shareText(parentReport(s)); };
}
function parentReport(s) {
  var st = stuStats(s), m = new Date(), from = dkey(new Date(m.getFullYear(), m.getMonth(), 1)), sh = SH();
  var recs = sh.sessions.filter(function (x) { return x.rec[s.id] && x.d >= from; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  var pr = recs.filter(function (x) { var a = x.rec[s.id].att; return a === 'p' || a === 'l'; }).length;
  var t = '🌿 *اقرأ وارتقِ* — تقرير متابعة\n' + (sh.halaqa ? 'الحلقة: ' + sh.halaqa + '\n' : '') + 'الطالب: *' + s.name + '*\nشهر ' + MONTHS[m.getMonth()] + ' ' + m.getFullYear() + '\n\n';
  t += '📅 الحضور: ' + pr + ' من ' + recs.length + ' حصّة\n';
  var abs = recs.filter(function (x) { return x.rec[s.id].att === 'a'; }); if (abs.length) t += '❌ الغياب: ' + abs.map(function (x) { return fmtDate(x.d); }).join('، ') + '\n';
  t += '📖 مجموع المحفوظ: ' + st.mem + ' آية\n';
  recs.filter(function (x) { return x.rec[s.id].nf; }).slice(-5).forEach(function (x) { var r = x.rec[s.id]; t += '• ' + fmtDate(x.d) + ': ' + refTxt(r.nf, r.nt) + ' — ' + GRADES[r.ng] + '\n'; });
  var notes = recs.map(function (x) { return x.rec[s.id].note; }).filter(Boolean); if (notes.length) t += '\n📝 ملاحظة: ' + notes[notes.length - 1] + '\n';
  return t + '\n' + (sh.name ? 'الشيخ ' + sh.name : '') + '\nبارك الله فيكم وفي ابنكم.';
}
function assignSheet(id) {
  var s = stu(id);
  var el = sheet('<h3>📩 تكليف ' + esc(s.name) + '</h3><div class="fld"><label>نصّ التكليف</label><textarea id="tx" placeholder="مثال: احفظ المقطع التالي وراجع سورة النبأ"></textarea></div><div class="fld"><label>المقطع (اختياري)</label>' + rangePicker('a') + '</div><p class="hint">سيُرسل رمز عبر واتساب؛ يلصقه الطالب في تطبيقه (الإعدادات ← استيراد رمز) فيظهر له التكليف في ورده.</p><button class="btn block" id="ok">إرسال</button>');
  el.querySelector('#as').value = '0';
  el.querySelector('#ok').onclick = function () {
    var t = el.querySelector('#tx').value.trim(), rr = readRange(el, 'a'); if (!t && !rr) return toast('اكتب التكليف');
    if (!t) t = 'احفظ ' + refTxt(rr[0], rr[1]);
    s.tasks = s.tasks || []; s.tasks.push({ d: today(), t: t, f: rr ? rr[0] : 0, to: rr ? rr[1] : 0 }); save();
    var code = packCode({ t: 'a', sh: SH().name || '', to: s.name, x: t, f: rr ? rr[0] : 0, e: rr ? rr[1] : 0, d: today(), id: uid() });
    shareText('📩 تكليف من ' + (SH().name ? 'الشيخ ' + SH().name : 'شيخك') + ' إلى ' + s.name + ':\n' + t + (rr ? '\n(' + refTxt(rr[0], rr[1]) + ')' : '') + '\n\nانسخ هذه الرسالة كاملة والصقها في تطبيق «اقرأ وارتقِ» ← الإعدادات ← استيراد رمز\n' + code);
    closeTop();
  };
}

/* ===== استيراد الرموز (للطرفين) ===== */
function importCodeSheet() {
  var el = sheet('<h3>📥 استيراد رمز</h3><p class="muted">الصق هنا الرسالة التي وصلتك (تقرير طالب أو تكليف من الشيخ).</p><textarea id="cd" style="min-height:130px" placeholder="الصق الرسالة هنا"></textarea><button class="btn block" style="margin-top:10px" id="ok">استيراد</button>');
  el.querySelector('#ok').onclick = function () { var o = unpackCode(el.querySelector('#cd').value); if (!o) return toast('لم يُعثر على رمز صالح في الرسالة'); closeTop(); handleCode(o); };
}
function handleCode(o) {
  if (o.t === 'r') { // تقرير من طالب إلى الشيخ
    if (!DB.roles.sheikh) { DB.roles.sheikh = true; save(); }
    var sh = SH(), match = sh.students.filter(function (s) { return s.name.trim() === (o.n || '').trim(); })[0];
    var el = sheet('<h3>تقرير من ' + esc(o.n) + '</h3><p class="muted">' + ar(o.c) + ' آية محفوظة • ' + fmtDate(o.d) + '</p><div class="fld"><label>أرفقه بالطالب</label><select id="ws"><option value="__new">+ طالب جديد باسم «' + esc(o.n) + '»</option>' + sh.students.map(function (s) { return '<option value="' + s.id + '"' + (match && match.id === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div><button class="btn block" id="ok">حفظ</button>');
    el.querySelector('#ok').onclick = function () { var v = el.querySelector('#ws').value, s; if (v === '__new') { s = { id: uid(), name: o.n, kind: o.k || 'child', parent: '', prev: [], note: '', tasks: [] }; sh.students.push(s); } else s = stu(v); s.report = o; save(); closeTop(); toast('تمّ إرفاق التقرير بسجلّ ' + s.name); go('halaqa'); };
    return;
  }
  if (o.t === 'a') { // تكليف من الشيخ إلى الحافظ
    var p = P(); if (!p) return toast('أنشئ ملفّ الحافظ أوّلًا');
    p.assigned = p.assigned || []; if (p.assigned.some(function (a) { return a.id === o.id; })) return toast('هذا التكليف مستورد من قبل');
    p.assigned.push({ id: o.id, text: o.x, from: o.f || 0, to: o.e || 0, d: o.d }); if (o.sh) p.sheikhName = o.sh; save();
    toast('📩 وصل تكليف الشيخ — تجده في وردك'); go('home'); return;
  }
  toast('رمز غير معروف');
}
