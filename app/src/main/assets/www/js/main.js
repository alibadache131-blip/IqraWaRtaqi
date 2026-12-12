/* التنقّل، الترحيب، الإعدادات، النسخ الاحتياطي */
var TAB = 'home';
function setHeader(h) { $('#hdr').innerHTML = h; }
function setMain(h) { var m = $('#main'); m.innerHTML = h; }
function homeTab() { return DB.roles.hafiz && DB.profiles.length ? 'home' : 'halaqa'; }
function tabs() {
  var t = [];
  if (DB.roles.hafiz && DB.profiles.length) t.push(['home', '🌿', 'وردي'], ['progress', '📈', 'تقدّمي'], ['tests', '🎯', 'اختبار']);
  if (DB.roles.sheikh) t.push(['halaqa', '🕌', 'الحلقة']);
  t.push(['ahl', '📜', 'أهل القرآن']);
  return t;
}
function go(t) {
  if (!DB.roles.hafiz && !DB.roles.sheikh) return welcome();
  var ok = tabs().some(function (x) { return x[0] === t; }); if (!ok) t = homeTab();
  TAB = t;
  $('#app').innerHTML = '<div class="hdr" id="hdr"></div><main id="main"></main><nav>' + tabs().map(function (x) { return '<button class="' + (x[0] === t ? 'on' : '') + '" onclick="go(\'' + x[0] + '\')"><i>' + x[1] + '</i>' + x[2] + '</button>'; }).join('') + '</nav>';
  ({ home: renderHome, progress: renderProgress, tests: renderTests, halaqa: renderHalaqa, ahl: renderAhl })[t]();
  $('#main').scrollTop = 0;
}

/* ===== الترحيب ===== */
function welcome() {
  var roles = { hafiz: true, sheikh: false };
  $('#app').innerHTML = '<main class="welcome" style="padding:20px 16px 40px"><img src="img/icon.png" style="width:96px;height:96px;border-radius:24px;display:block;margin:22px auto 0;box-shadow:0 8px 24px rgba(0,0,0,.35)"><div class="logo" style="margin-top:6px">اقرأ وارتقِ</div><div class="sub">رفيقك في حفظ كتاب الله ومراجعته<br><span style="font-family:AmiriQuran,Amiri;font-size:20px;color:#f3d98a">﴿وَلَقَدۡ يَسَّرۡنَا ٱلۡقُرۡءَانَ لِلذِّكۡرِ فَهَلۡ مِن مُّدَّكِرٖ﴾</span></div>' +
    '<div class="card"><h3>من يستعمل التطبيق؟</h3><p class="muted" style="margin-top:0">يمكنك اختيار الاثنين معًا</p><div class="choice" id="rl"><button class="on" data-r="hafiz"><span class="e">📖</span>أحفظ القرآن<br><small class="muted">لي أو لأولادي</small></button><button data-r="sheikh"><span class="e">🕌</span>شيخ أو مُحفِّظ<br><small class="muted">أتابع حلقة أو طلبة</small></button></div>' +
    '<button class="btn gold block" style="margin-top:14px" id="nx">متابعة</button></div>' +
    '<p style="text-align:center;opacity:.7;font-size:12px">مجاني • يعمل بدون إنترنت • بدون إعلانات</p></main>';
  $$('#rl button').forEach(function (b) { b.onclick = function () { roles[b.dataset.r] = !roles[b.dataset.r]; b.classList.toggle('on', roles[b.dataset.r]); }; });
  $('#nx').onclick = function () {
    if (!roles.hafiz && !roles.sheikh) return toast('اختر واحدًا على الأقلّ');
    if (roles.sheikh) sheikhSetup(function () { DB.roles.sheikh = true; save(); if (roles.hafiz) profileForm(null, function () { DB.roles.hafiz = true; save(); go('home'); }); else go('halaqa'); });
    else profileForm(null, function () { DB.roles.hafiz = true; save(); go('home'); });
  };
}
function sheikhSetup(done) {
  var sh = DB.sheikh;
  var el = sheet('<h3>🕌 معلومات الحلقة</h3><div class="fld"><label>اسمك (يظهر في التقارير والشهادات)</label><input id="a" value="' + esc(sh.name) + '" placeholder="مثال: محمد"></div><div class="fld"><label>اسم الحلقة أو المسجد</label><input id="b" value="' + esc(sh.halaqa) + '" placeholder="مثال: حلقة مسجد النور"></div><button class="btn block" id="ok">متابعة</button>');
  el.querySelector('#ok').onclick = function () { sh.name = el.querySelector('#a').value.trim(); sh.halaqa = el.querySelector('#b').value.trim(); save(); closeTop(); done && done(); };
}

/* ===== ملفّ الحافظ ===== */
function profileForm(id, done) {
  var isNew = !id, p = id ? DB.profiles.filter(function (x) { return x.id === id; })[0] : newProfile();
  var startS = suraOf(p.start), sOpts = ''; for (var x = 114; x >= 1; x--) sOpts += '<option value="' + x + '"' + (x === startS ? ' selected' : '') + '>' + ar(x) + ' — ' + sName(x) + '</option>';
  var el = sheet('<h3>' + (isNew ? 'ملفّ الحافظ' : 'تعديل الملفّ') + '</h3>' +
    '<div class="fld"><label>الاسم</label><input id="nm" value="' + esc(p.name) + '" placeholder="اسم الحافظ"></div>' +
    '<div class="fld"><label>الفئة</label><div class="choice" id="kd"><button data-v="child" class="' + (p.kind === 'child' ? 'on' : '') + '"><span class="e">🧒</span>طفل</button><button data-v="adult" class="' + (p.kind === 'adult' ? 'on' : '') + '"><span class="e">🧔</span>كبير</button></div></div>' +
    '<div class="fld"><label>الجنس</label><div class="choice" id="gd"><button data-v="b" class="' + (p.g === 'b' ? 'on' : '') + '">ذكر</button><button data-v="g" class="' + (p.g === 'g' ? 'on' : '') + '">أنثى</button></div></div>' +
    '<div class="fld"><label>اتّجاه الحفظ</label><div class="choice" id="dr"><button data-v="back" class="' + (p.dir === 'back' ? 'on' : '') + '">من الناس صعودًا<br><small class="muted">مناسب للأطفال</small></button><button data-v="fwd" class="' + (p.dir === 'fwd' ? 'on' : '') + '">من الفاتحة نزولًا<br><small class="muted">حسب ترتيب المصحف</small></button></div></div>' +
    '<div class="fld"><label>أبدأ من سورة</label><select id="ss">' + sOpts + '</select></div>' +
    '<div class="fld"><label>مقدار الحفظ اليومي</label><div class="seg" id="un">' + C.units.map(function (u) { return '<button data-v="' + u[0] + '" class="' + (p.unit === u[0] ? 'on' : '') + '">' + u[1] + '</button>'; }).join('') + '</div></div>' +
    '<div class="fld"><label>مقدار المراجعة البعيدة اليومية</label><div class="seg" id="rv">' + C.revUnits.map(function (u) { return '<button data-v="' + u[0] + '" class="' + (p.rev === u[0] ? 'on' : '') + '">' + u[1] + '</button>'; }).join('') + '</div></div>' +
    '<div class="fld"><label>هديّة الأسبوع (يكتبها الوالدان — اختياري)</label><div class="row"><input id="wg" value="' + esc(p.weekGift) + '" placeholder="مثال: نزهة يوم الجمعة"><input id="wn" type="number" style="flex:.45" value="' + (p.weekGoal || 70) + '" title="عدد النجوم"></div></div>' +
    (isNew ? '<div class="hint" style="margin-bottom:12px">تحفظ سورًا من قبل؟ ستجد بعد الإنشاء زرّ «سجّل محفوظك السابق» في صفحة «تقدّمي».</div>' : '') +
    '<button class="btn gold block" id="ok">' + (isNew ? 'ابدأ رحلة الحفظ' : 'حفظ') + '</button>' + (!isNew && DB.profiles.length > 1 ? '<button class="btn ghost block" style="margin-top:8px;color:var(--red)" id="del">حذف هذا الملفّ</button>' : ''));
  ['kd', 'gd', 'dr', 'un', 'rv'].forEach(function (g) { $$('#' + g + ' button', el).forEach(function (b) { b.onclick = function () { $$('#' + g + ' button', el).forEach(function (x) { x.classList.toggle('on', x === b); }); if (g === 'dr') el.querySelector('#ss').value = b.dataset.v === 'back' ? 114 : 1; if (g === 'kd' && isNew) { var u = b.dataset.v === 'child' ? 'a3' : 'half'; $$('#un button', el).forEach(function (x) { x.classList.toggle('on', x.dataset.v === u); }); } }; }); });
  el.querySelector('#ok').onclick = function () {
    var nm = el.querySelector('#nm').value.trim(); if (!nm) return toast('اكتب الاسم');
    var v = function (g) { return $('#' + g + ' .on', el).dataset.v; };
    p.name = nm; p.kind = v('kd'); p.g = v('gd'); p.dir = v('dr'); p.unit = v('un'); p.rev = v('rv');
    p.start = SURA_START[+el.querySelector('#ss').value]; p._plan = null;
    p.weekGift = el.querySelector('#wg').value.trim(); p.weekGoal = Math.max(10, +el.querySelector('#wn').value || 70);
    if (isNew) { DB.profiles.push(p); DB.cur = p.id; }
    save(); closeTop(); done ? done() : go(TAB);
  };
  if (!isNew && el.querySelector('#del')) el.querySelector('#del').onclick = function () { if (!confirm('حذف ملفّ ' + p.name + ' وكلّ تقدّمه؟')) return; DB.profiles = DB.profiles.filter(function (x) { return x.id !== p.id; }); DB.cur = DB.profiles[0].id; save(); closeAll(); go('home'); };
}
function profilesSheet() {
  var el = sheet('<h3>الحفّاظ في هذا الهاتف</h3>' + DB.profiles.map(function (p) { return '<button class="stu" data-id="' + p.id + '"><span class="av">' + (p.kind === 'child' ? (p.g === 'g' ? '👧' : '👦') : '📖') + '</span><span class="t"><b>' + esc(p.name) + (p.id === DB.cur ? ' ✓' : '') + '</b><small>' + ar(memCount(p)) + ' آية • ' + ar(p.stars) + ' ⭐</small></span></button>'; }).join('') +
    '<button class="btn light block" style="margin-top:10px" id="add">+ إضافة حافظ (ابن، بنت، …)</button>');
  $$('[data-id]', el).forEach(function (b) { b.onclick = function () { DB.cur = b.dataset.id; save(); closeTop(); go('home'); }; });
  el.querySelector('#add').onclick = function () { closeTop(); profileForm(null, function () { go('home'); }); };
}

/* ===== الإعدادات ===== */
function openSettings() {
  var p = P(), s = DB.set;
  var rec = C.reciters.map(function (r) { return '<option value="' + r[0] + '"' + (s.reciter === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('');
  var el = sheet('<h3>⚙️ الإعدادات</h3>' +
    (p && DB.roles.hafiz ? '<div class="card"><b>👤 ' + esc(p.name) + '</b><div class="row" style="margin-top:8px"><button class="btn sm light" id="ep">تعديل الملفّ والخطّة</button><button class="btn sm light" id="sw">تبديل / إضافة حافظ</button></div></div>' : '') +
    '<div class="card"><b>🔊 الصوت (يحتاج إنترنت)</b><div class="fld" style="margin-top:8px"><label>القارئ</label><select id="rc">' + rec + '</select></div><div class="fld"><label>تكرار كلّ آية عند الاستماع</label><div class="seg" id="rp">' + [1, 2, 3, 5, 7].map(function (n) { return '<button data-v="' + n + '" class="' + (s.rep === n ? 'on' : '') + '">' + ar(n) + '</button>'; }).join('') + '</div></div></div>' +
    '<div class="card"><b>🔤 حجم خطّ المصحف</b><div class="seg" id="fs" style="margin-top:8px">' + [22, 26, 30, 34].map(function (n, i) { return '<button data-v="' + n + '" class="' + (s.qfs === n ? 'on' : '') + '">' + ['صغير', 'متوسّط', 'كبير', 'كبير جدًّا'][i] + '</button>'; }).join('') + '</div>' +
    '<label class="row" style="margin-top:12px"><span style="flex:4">🎁 الاختبارات المفاجئة</span><input type="checkbox" id="sp" style="width:24px;height:24px;flex:none"' + (s.surprise ? ' checked' : '') + '></label></div>' +
    '<div class="card"><b>👥 المستعملون</b><label class="row" style="margin-top:8px"><span style="flex:4">📖 جهة الحافظ</span><input type="checkbox" id="rh" style="width:24px;height:24px;flex:none"' + (DB.roles.hafiz ? ' checked' : '') + '></label><label class="row" style="margin-top:8px"><span style="flex:4">🕌 جهة الشيخ (الحلقة)</span><input type="checkbox" id="rs" style="width:24px;height:24px;flex:none"' + (DB.roles.sheikh ? ' checked' : '') + '></label>' + (DB.roles.sheikh ? '<button class="btn sm light" style="margin-top:8px" id="sh">معلومات الحلقة</button>' : '') + '</div>' +
    '<div class="card"><b>🔗 التواصل مع الشيخ</b><div class="row" style="margin-top:8px">' + (p && DB.roles.hafiz ? '<button class="btn sm" id="rpt">📤 أرسل تقريري</button>' : '') + '<button class="btn sm light" id="imp">📥 استيراد رمز</button></div></div>' +
    '<div class="card"><b>💾 النسخة الاحتياطية</b><p class="muted" style="margin:4px 0 8px">احفظ كلّ البيانات في ملفّ (على الهاتف أو Google Drive) واسترجعها عند تغيير الهاتف.</p><div class="row"><button class="btn sm light" id="bk">حفظ نسخة</button><label class="btn sm ghost" style="position:relative;overflow:hidden">استرجاع<input type="file" id="rs2" accept="application/json,.json,*/*" style="position:absolute;inset:0;opacity:0"></label></div></div>' +
    '<div class="card"><b>ℹ️ عن التطبيق</b><p class="muted" style="margin:6px 0 0;line-height:1.8">اقرأ وارتقِ — الإصدار ١.٠<br>نصّ المصحف برواية حفص عن عاصم بالرسم العثماني، من موسوعة القرآن الكريم (مجمع الملك فهد لطباعة المصحف الشريف).<br>التلاوات الصوتية من موقع EveryAyah.com.<br>بياناتك محفوظة في هاتفك فقط ولا تُرسل إلى أيّ جهة.</p><button class="btn sm light" style="margin-top:8px" id="hl">❓ طريقة الاستعمال</button></div>');
  if (el.querySelector('#ep')) el.querySelector('#ep').onclick = function () { closeTop(); profileForm(p.id); };
  if (el.querySelector('#sw')) el.querySelector('#sw').onclick = function () { closeTop(); profilesSheet(); };
  el.querySelector('#rc').onchange = function () { s.reciter = this.value; save(); };
  $$('#rp button', el).forEach(function (b) { b.onclick = function () { s.rep = +b.dataset.v; $$('#rp button', el).forEach(function (x) { x.classList.toggle('on', x === b); }); save(); }; });
  $$('#fs button', el).forEach(function (b) { b.onclick = function () { s.qfs = +b.dataset.v; $$('#fs button', el).forEach(function (x) { x.classList.toggle('on', x === b); }); save(); }; });
  el.querySelector('#sp').onchange = function () { s.surprise = this.checked; save(); };
  el.querySelector('#rh').onchange = function () { if (this.checked && !DB.profiles.length) { closeTop(); profileForm(null, function () { DB.roles.hafiz = true; save(); go('home'); }); return; } DB.roles.hafiz = this.checked; if (!DB.roles.hafiz && !DB.roles.sheikh) { DB.roles.hafiz = true; this.checked = true; return toast('اترك جهة واحدة على الأقلّ'); } save(); closeTop(); go(TAB); };
  el.querySelector('#rs').onchange = function () { DB.roles.sheikh = this.checked; if (!DB.roles.hafiz && !DB.roles.sheikh) { DB.roles.sheikh = true; this.checked = true; return toast('اترك جهة واحدة على الأقلّ'); } save(); closeTop(); if (DB.roles.sheikh && !DB.sheikh.name) sheikhSetup(function () { go('halaqa'); }); else go(TAB); };
  if (el.querySelector('#sh')) el.querySelector('#sh').onclick = function () { closeTop(); sheikhSetup(function () { go(TAB); }); };
  if (el.querySelector('#rpt')) el.querySelector('#rpt').onclick = shareReport;
  el.querySelector('#imp').onclick = function () { closeTop(); importCodeSheet(); };
  el.querySelector('#bk').onclick = exportBackup;
  el.querySelector('#rs2').onchange = function () { importBackup(this.files[0]); };
  el.querySelector('#hl').onclick = function () { closeTop(); helpScreen(); };
}
function shareReport() {
  var p = P(); if (!p) return;
  var wk = 0; for (var k = 0; k < 7; k++) { var L = p.log[addDays(today(), -k)]; if (L) wk += L.newIds.length; }
  var o = { t: 'r', n: p.name, k: p.kind, c: memCount(p), mem: compactRanges(memRanges(p)), st: p.stars, sk: liveStreak(p), tn: p.tests.n, tp: p.tests.n ? Math.min(100, Math.round(p.tests.ok / (p.tests.n * 5) * 100)) : 0, w: wk, d: today() };
  shareText('📖 تقرير «اقرأ وارتقِ» — ' + p.name + '\n• المحفوظ: ' + o.c + ' آية (' + fullJuz(p) + ' جزء كامل)\n• آيات جديدة هذا الأسبوع: ' + wk + '\n• سلسلة الأيام: ' + o.sk + ' 🔥\n• الاختبارات: ' + o.tn + ' (' + o.tp + '٪ صواب)\n\nللشيخ: الصق هذه الرسالة في التطبيق ← 📥 استيراد\n' + packCode(o));
}
window.onSaved = function (ok) { toast(ok ? '✅ تمّ الحفظ' : 'لم يتمّ الحفظ'); };
function exportBackup() {
  var d = JSON.parse(JSON.stringify(DB, function (k, v) { return k.charAt(0) === '_' ? undefined : v; }));
  var name = 'اقرأ-وارتق-نسخة-' + today() + '.json', txt = JSON.stringify(d);
  if (window.Android && Android.saveFile) Android.saveFile(name, txt);
  else { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = name; a.click(); }
}
function importBackup(file) {
  if (!file) return; var r = new FileReader();
  r.onload = function () { try { var d = JSON.parse(r.result); if (!d || !d.v || !d.profiles) throw 0; if (!confirm('سيُستبدل كلّ ما في التطبيق بهذه النسخة. متابعة؟')) return; DB = Object.assign(defDB(), d); save(); closeAll(); go(homeTab()); toast('✅ تمّ الاسترجاع'); } catch (e) { toast('الملفّ غير صالح'); } };
  r.readAsText(file);
}
function helpScreen() {
  full('<div class="hdr" style="padding:12px 14px"><div class="title-bar"><button class="ibtn" onclick="closeTop()">→</button><h2>❓ طريقة الاستعمال</h2></div></div><main style="padding-bottom:30px">' +
    '<div class="card"><h3>١. ورد اليوم</h3><ul class="list-plain"><li><b>الحفظ الجديد:</b> اضغط 🔊 لتستمع، ثم كرّر واضغط الدائرة الخضراء بعد كلّ تكرار. الكلمات تختفي تدريجيًا حتى تقرأ من حفظك. عند الإتقان اضغط «حفظتُ ✓».</li><li><b>المراجعة القريبة:</b> محفوظ الأيام الأخيرة.</li><li><b>المراجعة البعيدة:</b> صفحات قديمة يختارها التطبيق تلقائيًا. سمّعها من حفظك ثم قيّم نفسك: ممتاز / جيّد / أخطأت.</li></ul></div>' +
    '<div class="card"><h3>٢. التسميع بالصوت 🎤</h3><p style="margin:0;line-height:1.8">اضغط الميكروفون واقرأ، فتظهر الكلمات التي نطقتها صحيحة ونسبة التطابق. (ميزة تجريبية تعتمد على خدمة التعرّف على الكلام في الهاتف.)</p></div>' +
    '<div class="card"><h3>٣. النجوم والتحفيز ⭐</h3><ul class="list-plain"><li>حفظ جديد: ٥ نجوم (+٢ إن أكملت التكرار).</li><li>كلّ مراجعة: ٢–٣ نجوم. كلّ مهمّة: ٢–٤ نجوم.</li><li>الاختبار: نجمة لكلّ جواب صحيح، والمفاجئ مضاعف.</li><li>أوسمة، ألقاب، سلسلة أيام 🔥، وشهادة عند ختم كلّ جزء 📜.</li><li>الوالدان يحدّدان هديّة الأسبوع من ملفّ الطفل.</li></ul></div>' +
    '<div class="card"><h3>٤. الشيخ والحلقة 🕌</h3><ul class="list-plain"><li>فعّل «جهة الشيخ» من الإعدادات، وأضف طلبتك.</li><li>كلّ حصّة: سجّل الحضور (ح/ت/غ/ع) ثم المس اسم الطالب لتسجيل التسميع والأخطاء والتقدير.</li><li>سجلّ الطالب: منحنى التقدّم، نسبة الحضور، الغيابات، التقديرات.</li><li>«تقرير للوليّ» يرسل ملخّص الشهر عبر واتساب.</li></ul></div>' +
    '<div class="card"><h3>٥. الربط بين الحافظ والشيخ 🔗</h3><ul class="list-plain"><li>الحافظ: الإعدادات ← «أرسل تقريري» إلى الشيخ عبر واتساب.</li><li>الشيخ: يلصق الرسالة في 📥 فيُرفق التقرير بسجلّ الطالب.</li><li>الشيخ: «📩 تكليف» يرسل مهمّة يلصقها الطالب في تطبيقه فتظهر في ورده.</li></ul></div>' +
    '<div class="card"><h3>٦. احفظ بياناتك 💾</h3><p style="margin:0;line-height:1.8">من الإعدادات ← «حفظ نسخة» احفظ ملفًّا في Google Drive من حين لآخر، لتسترجعه إن غيّرت هاتفك.</p></div></main>');
}

/* ===== الانطلاق ===== */
(function () {
  if (DB.profiles.length && !P()) DB.cur = DB.profiles[0].id;
  if (!DB.roles.hafiz && !DB.roles.sheikh) welcome(); else go(homeTab());
})();
