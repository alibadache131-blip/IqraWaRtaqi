/* جهة الحافظ: الورد، الحفظ، المراجعة، الاختبارات، المهام، التقدّم */

/* ===== الصفحة الرئيسية: وردي ===== */
function hashN(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function dailyTasks(p) {
  var t = today(); if (p.tasks[t]) return p.tasks[t];
  var pool = C.tasks.map(function (x, i) { return [i, x]; }).filter(function (x) { return p.kind === 'child' ? x[1][2] : x[1][3]; });
  var h = hashN(t + p.id), chosen = [];
  while (chosen.length < 3 && pool.length) { var k = h % pool.length; chosen.push(pool[k][0]); pool.splice(k, 1); h = Math.floor(h / 7) + 13; }
  p.tasks = {}; p.tasks[t] = { ids: chosen, done: [] }; // نحتفظ بيوم واحد فقط
  var wk = weekKey(t); if (!p.wtask || p.wtask.k !== wk) p.wtask = { k: wk, i: hashN(wk + p.id) % C.weekTasks.length, done: false };
  save(); return p.tasks[t];
}
function surpriseDue(p) {
  return DB.set.surprise && memCount(p) >= 6 && p.surpriseDay !== today() && hashN(today() + p.id + 's') % 3 !== 2;
}
function wirdState(p) {
  var L = dayLog(p), port = nextPortion(p), near = nearItems(p), far = farItems(p);
  var nearLeft = near.filter(function (it) { return L.near.indexOf(it.day) < 0; });
  var items = [], done = 0, tot = 0;
  var newDone = L.newIds.length > 0;
  items.push({ k: 'new', done: newDone, ids: port, ref: newDone ? refTxt(L.newIds[0], L.newIds[L.newIds.length - 1]) : port ? refTxt(port[0], port[port.length - 1]) : 'أتممتَ الخطّة! 🎉' });
  tot++; if (newDone) done++;
  if (near.length) { tot++; if (!nearLeft.length) done++; items.push({ k: 'near', done: !nearLeft.length, list: nearLeft, n: near.length }); }
  var farDoneN = L.far.length;
  if (far.length || farDoneN) { tot++; if (!far.length) done++; items.push({ k: 'far', done: !far.length, pages: far, n: far.length + farDoneN }); }
  return { items: items, pct: tot ? done / tot : 0, done: done, tot: tot };
}

function renderHome() {
  var p = P(); if (!p) return;
  var w = wirdState(p), L = dayLog(p), dt = dailyTasks(p), kid = p.kind === 'child';
  var wk = weekKey(today()), ws = p.week.k === wk ? p.week.s : 0;
  setHeader('<div class="hrow"><button class="av" onclick="profilesSheet()">' + (kid ? (p.g === 'g' ? '👧' : '👦') : '📖') + '</button>' +
    '<div class="who"><small>' + esc(titleOf(p)) + '</small><b>' + esc(p.name) + '</b></div>' +
    '<button class="ibtn" onclick="openSettings()">⚙️</button></div>' +
    '<div class="hstats"><div class="hst"><b>' + ar(p.stars) + '</b><small>⭐ نجومي</small></div><div class="hst"><b>' + ar(liveStreak(p)) + '</b><small>🔥 يومًا متتاليًا</small></div><div class="hst"><b>' + ar(memCount(p)) + '</b><small>📖 آية محفوظة</small></div></div>');
  var h = '';
  if (surpriseDue(p)) h += '<button class="card surprise" style="width:100%;text-align:right" onclick="startTest(true)"><span style="font-size:38px">🎁</span><div style="flex:1"><b style="font-size:17px">اختبار مفاجئ!</b><div class="muted" style="color:#7d5a10">٥ أسئلة ممّا حفظت — النجوم مضاعفة اليوم</div></div><span class="btn gold sm">ابدأ</span></button>';
  // الورد
  h += '<div class="card wird"><div class="row" style="align-items:center;margin-bottom:4px"><div style="flex:1"><h3 style="margin:0">ورد اليوم</h3><div class="muted">' + fmtDate(today(), true) + '</div></div>' + ring(w.pct, ar(w.done) + '/' + ar(w.tot)) + '</div>';
  w.items.forEach(function (it) {
    if (it.k === 'new') h += '<button class="witem ' + (it.done ? 'done' : '') + '" onclick="' + (it.done ? 'openMemorize(dayLog(P()).newIds,true)' : it.ids ? 'openMemorize(nextPortion(P()))' : '') + '"><span class="ic">' + (it.done ? '✓' : '✨') + '</span><span class="tx"><b>الحفظ الجديد</b><small>' + esc(it.ref) + '</small></span><span class="st">' + (it.done ? 'تمّ' : '+٥ ⭐') + '</span></button>';
    if (it.k === 'near') h += '<button class="witem ' + (it.done ? 'done' : '') + '" onclick="' + (it.done ? 'toast(\'أحسنت، أتممت المراجعة القريبة\')' : 'openReview(\'near\')') + '"><span class="ic">' + (it.done ? '✓' : '🔁') + '</span><span class="tx"><b>المراجعة القريبة</b><small>' + (it.done ? 'تمّت مراجعة محفوظ الأيام الأخيرة' : 'محفوظ آخر ' + ar(it.list.length) + ' ' + (it.list.length > 2 ? 'أيام' : 'يوم')) + '</small></span><span class="st">' + (it.done ? 'تمّ' : '+٢ ⭐') + '</span></button>';
    if (it.k === 'far') h += '<button class="witem ' + (it.done ? 'done' : '') + '" onclick="' + (it.done ? 'toast(\'أحسنت، أتممت المراجعة البعيدة\')' : 'openReview(\'far\')') + '"><span class="ic">' + (it.done ? '✓' : '📚') + '</span><span class="tx"><b>المراجعة البعيدة</b><small>' + (it.done ? 'تمّت — محفوظك القديم في أمان' : ar(it.pages.length) + ' ' + (it.pages.length > 2 ? 'صفحات' : 'صفحة') + ' حان وقت مراجعتها') + '</small></span><span class="st">' + (it.done ? 'تمّ' : '+٢ ⭐') + '</span></button>';
  });
  h += '</div>';
  // تكليف الشيخ
  var asg = (p.assigned || []).filter(function (a) { return !a.done; });
  if (asg.length) {
    h += '<div class="card" style="border:1.5px solid #9fcdb8"><h3>📩 من ' + esc(p.sheikhName || 'الشيخ') + '</h3>';
    asg.forEach(function (a) { h += '<button class="task" onclick="doAssigned(\'' + a.id + '\')"><span class="ck"></span><span>' + esc(a.text) + (a.from ? '<br><small class="muted">' + esc(refTxt(a.from, a.to)) + '</small>' : '') + '</span><em>+٥ ⭐</em></button>'; });
    h += '</div>';
  }
  // المهام
  h += '<div class="sec-t"><h3>مهامّ اليوم</h3><span>أنجزها لتربح نجومًا</span></div><div class="card">';
  dt.ids.forEach(function (i) { var t = C.tasks[i], dn = dt.done.indexOf(i) >= 0; h += '<button class="task ' + (dn ? 'done' : '') + '" onclick="toggleTask(' + i + ')"><span class="ck">' + (dn ? '✓' : '') + '</span><span>' + t[0] + '</span><em>+' + ar(t[1]) + ' ⭐</em></button>'; });
  var wt = C.weekTasks[p.wtask.i];
  h += '<button class="task ' + (p.wtask.done ? 'done' : '') + '" onclick="toggleWeekTask()"><span class="ck">' + (p.wtask.done ? '✓' : '') + '</span><span><small class="pill gold">مهمّة الأسبوع</small><br>' + wt[0] + '</span><em>+' + ar(wt[1]) + ' ⭐</em></button></div>';
  // هدية الأسبوع
  if (kid || p.weekGift) {
    var g = p.weekGoal || 70;
    h += '<div class="card"><div class="row"><div style="flex:1"><b>🎁 ' + (p.weekGift ? esc(p.weekGift) : 'هديّة الأسبوع') + '</b><div class="muted">' + ar(Math.min(ws, g)) + ' من ' + ar(g) + ' نجمة هذا الأسبوع' + (p.weekGift ? '' : ' — يحدّدها الوالدان من الإعدادات') + '</div></div><span style="font-size:26px">' + (ws >= g ? '🏆' : '⭐') + '</span></div><div class="bar" style="margin-top:8px"><i style="width:' + Math.min(100, ws / g * 100) + '%"></i></div></div>';
  }
  // أدب اليوم + حديث
  var di = hashN(today()) ;
  h += '<div class="card adab"><small>أدبُ اليوم — من «التبيان» للإمام النووي</small><p>' + C.adabDay[di % C.adabDay.length] + '</p></div>';
  var hd = C.hadith[di % C.hadith.length];
  h += '<div class="card"><small class="pill">قال رسول الله ﷺ</small><p style="font-family:Amiri,serif;font-size:19px;line-height:1.8;margin:8px 0 2px">«' + hd[0] + '»</p><div class="muted">' + hd[1] + '</div></div>';
  setMain(h);
}

function toggleTask(i) {
  var p = P(), dt = dailyTasks(p), k = dt.done.indexOf(i);
  if (k >= 0) { dt.done.splice(k, 1); addStars(p, -C.tasks[i][1]); p.taskCount = Math.max(0, p.taskCount - 1); save(); renderHome(); return; }
  dt.done.push(i); p.taskCount++; dayLog(p).tasks++; addStars(p, C.tasks[i][1]); vib();
  var b = checkBadges(p);
  if (dt.done.length === 3) celebrate('✅', 'أنجزتَ مهامّ اليوم!', 'بارك الله فيك، الحافظ يعمل بما يحفظ.', C.tasks[i][1], function () { afterBadges(b); renderHome(); });
  else { toast('+' + ar(C.tasks[i][1]) + ' ⭐ أحسنت!'); afterBadges(b); renderHome(); }
}
function toggleWeekTask() {
  var p = P(), w = C.weekTasks[p.wtask.i];
  p.wtask.done = !p.wtask.done; addStars(p, p.wtask.done ? w[1] : -w[1]); if (p.wtask.done) { p.taskCount++; celebrate('🏆', 'مهمّة الأسبوع!', 'همّة عالية، زادك الله حرصًا.', w[1], renderHome); } else renderHome();
}
function doAssigned(id) {
  var p = P(), a = p.assigned.filter(function (x) { return x.id === id; })[0]; if (!a) return;
  var s = sheet('<h3>📩 تكليف من ' + esc(p.sheikhName || 'الشيخ') + '</h3><p style="font-size:17px;line-height:1.8">' + esc(a.text) + '</p>' + (a.from ? '<p class="muted">' + esc(refTxt(a.from, a.to)) + '</p><button class="btn light block" style="margin-bottom:8px" id="aop">📖 افتح المقطع</button>' : '') + '<button class="btn block" id="adn">✓ أنجزتُه</button>');
  if (a.from) s.querySelector('#aop').onclick = function () { closeTop(); var ids = []; for (var i = a.from; i <= a.to; i++) ids.push(i); openMemorize(ids, isMem(p, a.from)); };
  s.querySelector('#adn').onclick = function () { a.done = today(); p.taskCount++; addStars(p, 5); closeTop(); celebrate('📩', 'أنجزتَ تكليف الشيخ', 'سيفرح شيخك بهمّتك.', 5, renderHome); };
}
function afterBadges(list) {
  if (!list || !list.length) return;
  var b = C.badges.filter(function (x) { return x[0] === list[0]; })[0];
  setTimeout(function () { celebrate(b[1], 'وسام جديد!', 'حصلتَ على وسام «' + b[2] + '»', 0, function () { afterBadges(list.slice(1)); }); }, 300);
}

/* ===== شاشة المصحف (حفظ / مراجعة / قراءة) ===== */
var RD = null; // حالة القارئ
function mushafHTML(ids) {
  var h = '', lastS = 0, wi = 0;
  ids.forEach(function (id) {
    var s = suraOf(id), a = ayaNo(id);
    if (s !== lastS) { if (lastS) h += '</div>'; h += '<div class="sname">سورة ' + sName(s) + '</div>' + (a === 1 && s !== 1 && s !== 9 ? '<div class="basm">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>' : '') + '<div class="qtext">'; lastS = s; }
    h += '<span class="ay" data-id="' + id + '">';
    words(text(id)).forEach(function (w, k) { h += '<span class="w" data-i="' + (wi++) + '" data-k="' + k + '">' + w + '</span> '; });
    h += '<span class="anum">﴿' + ar(a) + '﴾</span></span> ';
  });
  return h + '</div>';
}
function applyHide(root, lvl) {
  $$('.w', root).forEach(function (w) {
    var i = +w.dataset.i, k = +w.dataset.k, hid = false;
    if (lvl === 1) hid = i % 3 === 1; else if (lvl === 2) hid = i % 3 !== 0; else if (lvl === 3) hid = k > 0;
    w.classList.toggle('hid', hid); w.classList.remove('peek');
  });
}
function readerShell(title, sub, ids, opts) {
  opts = opts || {};
  var f = full('<div class="hdr" style="padding:12px 14px 14px"><div class="title-bar"><button class="ibtn" onclick="closeTop()">→</button><h2>' + title + '<div style="font-family:Tajawal;font-size:12px;opacity:.8;font-weight:400">' + sub + '</div></h2>' +
    '<button class="ibtn" id="rdA" title="الصوت">🔊</button></div></div><main id="rdM" style="padding-bottom:20px"><div class="mushaf" style="--qfs:' + (DB.set.qfs || 26) + 'px">' + mushafHTML(ids) + '</div>' + (opts.mid || '') + '<div class="ctrls" id="rdC"></div></main>', function () { RD = null; });
  RD = { ids: ids, lvl: opts.lvl || 0, f: f };
  var m = $('.mushaf', f); applyHide(m, RD.lvl);
  m.addEventListener('click', function (e) { var w = e.target.closest('.w'); if (w && w.classList.contains('hid')) { w.classList.add('peek'); w.classList.remove('hid'); vib(); } });
  $('#rdA', f).onclick = function () {
    if (audioOn()) { stopAudio(); $('#rdA', f).textContent = '🔊'; $$('.ay', f).forEach(function (x) { x.classList.remove('cur'); }); return; }
    $('#rdA', f).textContent = '⏸';
    playIds(ids, DB.set.rep || 1, function (id) { $$('.ay', f).forEach(function (x) { x.classList.toggle('cur', +x.dataset.id === id); }); var el = $('.ay[data-id="' + id + '"]', f); el && el.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
      function () { if (RD && RD.f === f) { $('#rdA', f).textContent = '🔊'; $$('.ay', f).forEach(function (x) { x.classList.remove('cur'); }); } });
  };
  return f;
}
function hideSeg(lvl) { return '<div class="seg" id="hseg">' + ['الكلّ ظاهر', 'إخفاء ⅓', 'إخفاء ⅔', 'من حفظك'].map(function (t, i) { return '<button class="' + (i === lvl ? 'on' : '') + '" data-l="' + i + '">' + t + '</button>'; }).join('') + '</div>'; }
function bindSeg(f) { $$('#hseg button', f).forEach(function (b) { b.onclick = function () { RD.lvl = +b.dataset.l; $$('#hseg button', f).forEach(function (x) { x.classList.toggle('on', x === b); }); applyHide($('.mushaf', f), RD.lvl); }; }); }
function micTest(f, ids) {
  listen(function (t) {
    if (!t) { toast('لم يُلتقط صوت، حاول مجدّدًا'); return; }
    var r = matchSpoken(ids, t), ok = r.filter(Boolean).length, ws = $$('.w', f);
    ws.forEach(function (w, i) { if (r[i]) { w.classList.remove('hid'); w.classList.add('peek'); } });
    var pc = Math.round(ok / r.length * 100);
    toast((pc >= 85 ? '🌟 ممتاز! ' : pc >= 60 ? '👍 جيّد ' : '🔁 أعِد المحاولة ') + 'تطابق ' + ar(pc) + '٪', 3200);
  });
}

/* الحفظ الجديد */
function openMemorize(ids, already) {
  var p = P(); if (!ids || !ids.length) return toast('لا يوجد مقطع جديد');
  var target = p.kind === 'child' ? 7 : 5, cnt = 0;
  var f = readerShell(already ? 'مراجعة الحفظ الجديد' : 'الحفظ الجديد', esc(refTxt(ids[0], ids[ids.length - 1])), ids, { lvl: 0 });
  var c = $('#rdC', f);
  c.innerHTML = hideSeg(0) + '<div class="row" style="margin-top:12px;align-items:center"><button class="mic" id="mic">🎤</button>' +
    '<div class="counter" style="flex:2"><button class="big" id="cnt">' + ar(0) + '<small>من ' + ar(target) + '</small></button></div>' +
    '<button class="btn ' + (already ? 'light' : 'gold') + '" id="fin" style="flex:1.4">' + (already ? 'تمّ' : 'حفظتُ ✓') + '</button></div>' +
    '<div class="muted" style="text-align:center;margin-top:8px">استمع ثم كرّر، واضغط الدائرة بعد كلّ تكرار • المس الكلمة المخفيّة لتظهر</div>';
  bindSeg(f);
  $('#cnt', f).onclick = function () { cnt++; vib(); this.innerHTML = ar(cnt) + '<small>من ' + ar(target) + '</small>'; if (cnt === 2 && RD.lvl === 0) $$('#hseg button', f)[1].click(); if (cnt === 4 && RD.lvl === 1) $$('#hseg button', f)[2].click(); if (cnt === target) { $$('#hseg button', f)[3].click(); toast('أحسنت! الآن سمّع من حفظك 💪'); } };
  $('#mic', f).onclick = function () { micTest(f, ids); };
  $('#fin', f).onclick = function () {
    if (already) { closeTop(); return; }
    if (cnt < Math.ceil(target / 2) && !confirm('لم تكرّر المقطع كفاية بعد. هل أنت متأكّد أنّك حفظته؟')) return;
    finishNew(ids, cnt >= target);
  };
}
function finishNew(ids, bonus) {
  var p = P(), L = dayLog(p);
  setMem(p, ids, true); L.newIds = ids.slice();
  var pgs = {}; ids.forEach(function (id) { pgs[pageOf(id)] = 1; }); Object.keys(pgs).forEach(function (pg) { touchPage(p, +pg, 0); });
  var st = 5 + (bonus ? 2 : 0); addStars(p, st); markActive(p);
  var b = checkBadges(p), cs = newCerts(p);
  closeTop();
  var s = suraOf(ids[ids.length - 1]), sDone = suraPct(p, s) >= 1 && ids[ids.length - 1] === SURA_START[s] + sCount(s) - 1;
  celebrate(sDone ? '📗' : '✨', sDone ? 'ختمتَ سورة ' + sName(s) + '!' : 'بارك الله في حفظك', sDone ? 'سورة كاملة في صدرك، فتعاهدها بالمراجعة.' : '«اقرأ وارتقِ ورتّل»، منزلتك عند آخر آية تقرؤها.', st, function () {
    if (cs.length) showCert(cs[0], true); else afterBadges(b); renderHome();
  });
}

/* المراجعة */
function openReview(kind) {
  var p = P(), items = [];
  if (kind === 'near') { var L = dayLog(p); nearItems(p).filter(function (it) { return L.near.indexOf(it.day) < 0; }).forEach(function (it) { items.push({ key: it.day, ids: it.ids, t: 'محفوظ ' + fmtDate(it.day, true) }); }); }
  else farItems(p).forEach(function (pg) { items.push({ key: pg, ids: memIdsOnPage(p, pg), t: 'الصفحة ' + ar(pg) + ' — الجزء ' + ar(juzOf(Q.P[pg - 1])) }); });
  if (!items.length) return toast('لا توجد مراجعة الآن');
  reviewStep(kind, items, 0, 0);
}
function reviewStep(kind, items, i, earned) {
  var p = P();
  if (i >= items.length) { markActive(p); var b = checkBadges(p); celebrate('🔁', kind === 'near' ? 'أتممتَ المراجعة القريبة' : 'أتممتَ المراجعة البعيدة', '«تعاهدوا هذا القرآن» — محفوظك يزداد رسوخًا.', earned, function () { afterBadges(b); renderHome(); }); return; }
  var it = items[i];
  var f = readerShell(kind === 'near' ? 'المراجعة القريبة' : 'المراجعة البعيدة', ar(i + 1) + ' من ' + ar(items.length) + ' • ' + esc(it.t), it.ids, { lvl: 3 });
  $('#rdC', f).innerHTML = hideSeg(3) + '<div class="row" style="margin-top:10px"><button class="mic" id="mic">🎤</button><div class="muted" style="flex:4;text-align:center">سمّع من حفظك، والمس أيّ كلمة لتراها، ثم قيّم نفسك بصدق</div></div>' +
    '<div class="row" style="margin-top:10px"><button class="btn red sm" data-q="0">❌ أخطأت</button><button class="btn light sm" data-q="1">👍 جيّد</button><button class="btn sm" data-q="2">🌟 ممتاز</button></div>';
  bindSeg(f);
  $('#mic', f).onclick = function () { micTest(f, it.ids); };
  $$('[data-q]', f).forEach(function (b) { b.onclick = function () {
    var q = +b.dataset.q, L = dayLog(p), pgs = {};
    it.ids.forEach(function (id) { pgs[pageOf(id)] = 1; }); Object.keys(pgs).forEach(function (pg) { rateReview(p, +pg, q); });
    if (kind === 'near') L.near.push(it.key); else L.far.push(it.key);
    p.revCount++; var st = q === 2 ? 3 : 2; addStars(p, st); vib();
    if (q === 0) toast('لا بأس، ستعود إليك هذه الصفحة غدًا إن شاء الله', 2500);
    STACK.pop().el.remove(); RD = null; stopAudio();
    reviewStep(kind, items, i + 1, earned + st);
  }; });
}

/* قراءة سورة كاملة */
function readSura(s) {
  var ids = []; for (var a = 1; a <= sCount(s); a++) ids.push(aid(s, a));
  var f = readerShell('سورة ' + sName(s), ar(sCount(s)) + ' آية • ' + (Q.S[s - 1][2] ? 'مكّية' : 'مدنيّة'), ids, { lvl: 0 });
  $('#rdC', f).innerHTML = hideSeg(0) + '<div class="row" style="margin-top:10px"><button class="mic" id="mic">🎤</button><button class="btn light" id="mk">' + (suraPct(P(), s) >= 1 ? '✓ محفوظة' : 'سجّلها محفوظة') + '</button></div>';
  bindSeg(f);
  $('#mic', f).onclick = function () { micTest(f, ids); };
  $('#mk', f).onclick = function () { var p = P(); var v = suraPct(p, s) < 1; setMem(p, ids, v); if (v) ids.forEach(function (id) { touchPage(p, pageOf(id), 2); }); save(); this.textContent = v ? '✓ محفوظة' : 'سجّلها محفوظة'; var cs = v ? newCerts(p) : []; checkBadges(p); if (cs.length) showCert(cs[0], true); };
}

/* ===== الاختبارات ===== */
function clip(t, n) { var w = words(t); return w.length > n ? w.slice(0, n).join(' ') + ' …' : w.join(' '); }
function buildQuiz(p, n) {
  var m = memArr(p), pool = []; for (var i = 1; i <= N; i++) if (m[i]) pool.push(i);
  if (pool.length < 4) return null;
  var qs = [], tries = 0, memSuras = {}; pool.forEach(function (id) { memSuras[suraOf(id)] = 1; });
  var types = shuffle(['complete', 'next', 'sura', 'missing', 'order', 'complete', 'next', 'missing']);
  while (qs.length < n && tries < 80) {
    tries++; var ty = types[qs.length % types.length], id = pick(pool), s = suraOf(id), w = words(text(id)), q = null;
    var near = function () { var o = []; for (var k = SURA_START[s]; k < SURA_START[s] + sCount(s); k++) if (k !== id) o.push(k); if (o.length < 6) for (var z = 0; z < 20; z++) o.push(pick(pool)); return o.filter(function (x) { return x !== id; }); };
    if (ty === 'complete' && w.length >= 4) {
      var cut = Math.max(2, Math.floor(w.length / 2)), right = w.slice(cut).join(' ');
      var ds = shuffle(near()).map(function (x) { var ww = words(text(x)); return ww.slice(Math.max(1, Math.floor(ww.length / 2))).join(' '); }).filter(function (x) { return x && x !== right; });
      ds = ds.filter(function (x, i) { return ds.indexOf(x) === i; }).slice(0, 3);
      if (ds.length === 3) q = { ty: 'أكمل الآية', q: w.slice(0, cut).join(' ') + ' …', opts: shuffle([right].concat(ds)), a: right, id: id };
    } else if (ty === 'next' && ayaNo(id) < sCount(s)) {
      var nx = clip(text(id + 1), 9), ds2 = shuffle(near()).filter(function (x) { return x !== id + 1; }).map(function (x) { return clip(text(x), 9); }).filter(function (x) { return x !== nx; });
      ds2 = ds2.filter(function (x, i) { return ds2.indexOf(x) === i; }).slice(0, 3);
      if (ds2.length === 3) q = { ty: 'ما الآية التالية؟', q: clip(text(id), 14), opts: shuffle([nx].concat(ds2)), a: nx, id: id + 1 };
    } else if (ty === 'sura') {
      var others = shuffle(Object.keys(memSuras).map(Number).filter(function (x) { return x !== s; }));
      while (others.length < 3) { var r = 78 + Math.floor(Math.random() * 37); if (r !== s && others.indexOf(r) < 0) others.push(r); }
      q = { ty: 'من أيّ سورة هذه الآية؟', q: clip(text(id), 14), opts: shuffle([sName(s)].concat(others.slice(0, 3).map(sName))), a: sName(s), plain: 1, id: id };
    } else if (ty === 'missing' && w.length >= 3) {
      var wi = 1 + Math.floor(Math.random() * (w.length - 1)), ans = w[wi];
      var cand = []; shuffle(near()).forEach(function (x) { words(text(x)).forEach(function (y) { if (norm(y) !== norm(ans) && Math.abs(y.length - ans.length) <= 3) cand.push(y); }); });
      cand = shuffle(cand).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 3);
      if (cand.length === 3) { var ww2 = w.slice(); ww2[wi] = '<b style="color:#a87b1c">( ؟ )</b>'; if (ww2.length > 16) ww2 = ww2.slice(Math.max(0, wi - 7), wi + 8); q = { ty: 'ما الكلمة الناقصة؟', q: ww2.join(' '), opts: shuffle([ans].concat(cand)), a: ans, id: id }; }
    } else if (ty === 'order' && sCount(s) >= 3) {
      var st = Math.min(id, SURA_START[s] + sCount(s) - 3), seq = [st, st + 1, st + 2];
      if (seq.every(function (x) { return m[x]; })) q = { ty: 'رتّب الآيات كما في المصحف', order: seq, opts: shuffle(seq), id: id };
    }
    if (q && !qs.some(function (x) { return x.id === q.id && x.ty === q.ty; })) qs.push(q);
  }
  return qs.length >= Math.min(n, 3) ? qs : null;
}
function startTest(surprise) {
  var p = P(); if (!p) return;
  var qs = buildQuiz(p, 5);
  if (!qs) return toast('احفظ بضع آيات أوّلًا ليبدأ الاختبار');
  var f = full('<div class="hdr" style="padding:12px 14px 14px"><div class="title-bar"><button class="ibtn" onclick="closeTop()">✕</button><h2>' + (surprise ? '🎁 اختبار مفاجئ' : '🎯 اختبر حفظك') + '</h2></div></div><main id="qM" style="padding-bottom:30px"></main>');
  var res = [], i = 0;
  function show() {
    var q = qs[i], h = '<div class="qprog">' + qs.map(function (x, k) { return '<i class="' + (k < i ? (res[k] ? 'ok' : 'no') : k === i ? 'cur' : '') + '"></i>'; }).join('') + '</div>';
    h += '<div class="qbox"><span class="pill gold">' + q.ty + '</span>';
    if (q.order) {
      h += '<div class="muted" style="margin:10px 0">المس الآيات بالترتيب الصحيح</div><div class="ord">' + q.opts.map(function (id) { return '<button class="opt" data-id="' + id + '">' + clip(text(id), 12) + '</button>'; }).join('') + '</div></div>';
      $('#qM', f).innerHTML = h; var got = [];
      $$('.opt', f).forEach(function (b) { b.onclick = function () { if (b.classList.contains('ok') || b.classList.contains('no')) return; var id = +b.dataset.id; var good = id === q.order[got.length]; got.push(id); b.classList.add(good ? 'ok' : 'no'); b.insertAdjacentHTML('afterbegin', '<b class="pill" style="margin-left:6px">' + ar(got.length) + '</b>'); vib();
        if (!good || got.length === 3) setTimeout(function () { answer(good && got.length === 3); }, good ? 700 : 1200); }; });
      return;
    }
    h += '<div class="qq">' + q.q + '</div>' + q.opts.map(function (o, k) { return '<button class="opt ' + (q.plain ? 'plain' : '') + '" data-k="' + k + '">' + o + '</button>'; }).join('') + '</div>';
    $('#qM', f).innerHTML = h;
    $$('.opt', f).forEach(function (b) { b.onclick = function () {
      if ($('.opt.ok', f)) return; var ok = q.opts[+b.dataset.k] === q.a;
      $$('.opt', f).forEach(function (x) { if (q.opts[+x.dataset.k] === q.a) x.classList.add('ok'); }); if (!ok) b.classList.add('no'); vib();
      setTimeout(function () { answer(ok); }, ok ? 800 : 1500);
    }; });
  }
  function answer(ok) {
    res.push(ok); if (!ok) rateReview(p, pageOf(qs[i].id), 0);
    i++; if (i < qs.length) show(); else finish();
  }
  function finish() {
    var ok = res.filter(Boolean).length, all = ok === qs.length, st = (ok + (all ? 3 : 0)) * (surprise ? 2 : 1);
    p.tests.n++; p.tests.ok += ok; if (all) p.tests.perfect++; dayLog(p).tests++;
    if (surprise) p.surpriseDay = today();
    addStars(p, st); var b = checkBadges(p); closeTop();
    celebrate(all ? '🏆' : ok >= qs.length / 2 ? '👍' : '🌱', all ? 'إجابات كاملة!' : 'نتيجتك ' + ar(ok) + ' من ' + ar(qs.length),
      all ? 'حفظ متين، بارك الله فيك.' : 'المواضع التي أخطأت فيها أُضيفت إلى مراجعة الغد.', st, function () { afterBadges(b); go(TAB); });
  }
  show();
}
function renderTests() {
  var p = P(); setHeader('<div class="title-bar"><h2>🎯 الاختبارات</h2></div>');
  var c = memCount(p), rate = p.tests.n ? Math.round(p.tests.ok / (p.tests.n * 5) * 100) : 0;
  var h = '<div class="stat3"><div><b>' + ar(p.tests.n) + '</b><small>اختبار</small></div><div><b>' + ar(Math.min(100, rate)) + '٪</b><small>نسبة الصواب</small></div><div><b>' + ar(p.tests.perfect) + '</b><small>اختبار كامل</small></div></div>';
  h += '<div class="card" style="text-align:center"><div style="font-size:54px">🎯</div><h3>اختبر حفظك الآن</h3><p class="muted">٥ أسئلة متنوّعة ممّا حفظت: أكمل الآية، الآية التالية، اسم السورة، الكلمة الناقصة، ترتيب الآيات.</p>' +
    (c >= 4 ? '<button class="btn gold block" onclick="startTest(false)">ابدأ الاختبار</button>' : '<div class="hint">احفظ ٤ آيات على الأقلّ ليبدأ الاختبار</div>') + '</div>';
  h += '<div class="card"><h3>🎁 الاختبارات المفاجئة</h3><p class="muted" style="margin:0">تظهر في الصفحة الرئيسية في أيام غير متوقّعة، ونجومها مضاعفة. الأخطاء تعود إليك في المراجعة حتى يثبت الحفظ.</p></div>';
  setMain(h);
}

/* ===== التقدّم ===== */
function renderProgress() {
  var p = P(), c = memCount(p), pg = memPages(p).length, fj = fullJuz(p);
  setHeader('<div class="title-bar"><h2>📈 تقدّمي</h2><button class="ibtn" onclick="shareReport()" title="أرسل تقريرك">📤</button></div>');
  var h = '<div class="card" style="display:flex;gap:14px;align-items:center">' + ring(c / N, ar((c / N * 100).toFixed(c / N < .1 ? 1 : 0)) + '٪', 'من القرآن') +
    '<div style="flex:1"><b style="font-family:Amiri,serif;font-size:21px;color:var(--g1)">' + esc(titleOf(p)) + '</b><div class="muted">' + ar(c) + ' آية • ' + ar(pg) + ' صفحة • ' + ar(fj) + ' جزء كامل</div><div class="muted">أطول سلسلة: ' + ar(p.best) + ' يومًا</div></div></div>';
  // سلّم الارتقاء: آخر 14 يومًا
  var days = []; for (var k = 13; k >= 0; k--) { var d = addDays(today(), -k), L = p.log[d]; days.push(L ? L.newIds.length + L.near.length + L.far.length * 2 + L.tests : 0); }
  var mx = Math.max.apply(null, days.concat([1]));
  h += '<div class="card"><h3>🪜 سلّم الارتقاء</h3><div class="muted">نشاطك في آخر ١٤ يومًا — «اقرأ وارتقِ»</div><div class="ladder">' + days.map(function (v) { return '<i style="height:' + Math.max(4, v / mx * 100) + '%;opacity:' + (v ? 1 : .25) + '"></i>'; }).join('') + '</div></div>';
  // الأجزاء
  h += '<div class="sec-t"><h3>الأجزاء الثلاثون</h3><span>المس الجزء لتفاصيله</span></div><div class="card"><div class="juzgrid">';
  for (var j = 1; j <= 30; j++) { var pc = juzPct(p, j); h += '<button class="jz ' + (pc >= 1 ? 'jf' : '') + '" onclick="juzSheet(' + j + ')"><i style="height:' + pc * 100 + '%"></i><span>' + ar(j) + '</span></button>'; }
  h += '</div></div>';
  // الأوسمة
  h += '<div class="sec-t"><h3>أوسمتي</h3><span>' + ar(Object.keys(p.badges).length) + ' من ' + ar(C.badges.length) + '</span></div><div class="card"><div class="badges">' + C.badges.map(function (b) { return '<div class="bdg ' + (p.badges[b[0]] ? 'on' : '') + '"><span class="e">' + b[1] + '</span>' + b[2] + '</div>'; }).join('') + '</div></div>';
  // الشهادات
  var cj = Object.keys(p.certs);
  if (cj.length) h += '<div class="sec-t"><h3>شهاداتي</h3></div><div class="card">' + cj.map(function (j) { return '<button class="sl" onclick="showCert(' + j + ')"><span class="n">📜</span><span class="t"><b>شهادة حفظ الجزء ' + ar(j) + '</b><small>' + fmtDate(p.certs[j]) + '</small></span></button>'; }).join('') + '</div>';
  // السور
  h += '<div class="sec-t"><h3>السور</h3><button class="btn sm light" onclick="prevMemSheet()">+ سجّل محفوظك السابق</button></div><div class="card">';
  var order = []; for (var s = 114; s >= 1; s--) order.push(s); if (p.dir !== 'back') order.reverse();
  order.forEach(function (s) { var pc = suraPct(p, s); h += '<button class="sl" onclick="readSura(' + s + ')"><span class="n">' + ar(s) + '</span><span class="t"><b>' + sName(s) + '</b><small>' + ar(sCount(s)) + ' آية • الجزء ' + ar(juzOf(SURA_START[s])) + '</small></span><span class="pc">' + (pc >= 1 ? '✓ محفوظة' : pc > 0 ? ar(Math.round(pc * 100)) + '٪' : '') + '</span></button>'; });
  h += '</div>';
  setMain(h);
}
function juzSheet(j) {
  var p = P(), r = juzRange(j), ss = []; for (var s = suraOf(r[0]); s <= suraOf(r[1]); s++) ss.push(s);
  var s = sheet('<h3>الجزء ' + ar(j) + '</h3><div class="bar"><i style="width:' + juzPct(p, j) * 100 + '%"></i></div><p class="muted">' + ar(memInRange(p, r[0], r[1])) + ' من ' + ar(r[1] - r[0] + 1) + ' آية محفوظة</p>' +
    ss.map(function (x) { var a = Math.max(r[0], SURA_START[x]), b = Math.min(r[1], SURA_START[x] + sCount(x) - 1); return '<button class="sl" onclick="closeTop();readSura(' + x + ')"><span class="n">' + ar(x) + '</span><span class="t"><b>' + sName(x) + '</b><small>' + (a === SURA_START[x] && b === SURA_START[x] + sCount(x) - 1 ? 'كاملة' : 'الآيات ' + ar(ayaNo(a)) + '–' + ar(ayaNo(b))) + '</small></span><span class="pc">' + ar(Math.round(memInRange(p, a, b) / (b - a + 1) * 100)) + '٪</span></button>'; }).join('') +
    '<button class="btn block light" style="margin-top:10px" id="jm">' + (juzPct(p, j) >= 1 ? 'إلغاء تسجيل الجزء' : 'أحفظ هذا الجزء — سجّله كاملًا') + '</button>');
  s.querySelector('#jm').onclick = function () { var v = juzPct(p, j) < 1, ids = []; for (var i = r[0]; i <= r[1]; i++) ids.push(i); setMem(p, ids, v); if (v) ids.forEach(function (id) { touchPage(p, pageOf(id), 2); }); else for (var pg = pageOf(r[0]); pg <= pageOf(r[1]); pg++) if (!memIdsOnPage(p, pg).length) delete p.pages[pg]; save(); closeTop(); checkBadges(p); var cs = v ? newCerts(p) : []; if (cs.length) showCert(cs[0], true); go('progress'); };
}
function prevMemSheet() {
  var p = P();
  var s = sheet('<h3>سجّل ما تحفظه مسبقًا</h3><p class="muted">اختر السور التي تحفظها جيّدًا؛ ستدخل في المراجعة البعيدة تلقائيًا.</p><div class="row" style="margin-bottom:10px"><button class="btn sm light" id="pa">جزء عمّ كاملًا</button><button class="btn sm light" id="pb">جزء تبارك</button></div><div id="sl">' +
    (function () { var h = ''; for (var x = 114; x >= 1; x--) h += '<label class="sl"><input type="checkbox" style="width:22px;height:22px" value="' + x + '"' + (suraPct(p, x) >= 1 ? ' checked' : '') + '><span class="t"><b>' + sName(x) + '</b><small>' + ar(sCount(x)) + ' آية</small></span></label>'; return h; })() +
    '</div><button class="btn block" style="position:sticky;bottom:0;margin-top:10px" id="ok">حفظ</button>');
  var mark = function (a, b) { $$('#sl input', s).forEach(function (c) { if (+c.value >= a && +c.value <= b) c.checked = true; }); };
  s.querySelector('#pa').onclick = function () { mark(78, 114); }; s.querySelector('#pb').onclick = function () { mark(67, 77); };
  s.querySelector('#ok').onclick = function () {
    $$('#sl input', s).forEach(function (c) { var x = +c.value, ids = []; for (var a = 1; a <= sCount(x); a++) ids.push(aid(x, a)); var was = suraPct(p, x) >= 1; if (c.checked && !was) { setMem(p, ids, true); ids.forEach(function (id) { touchPage(p, pageOf(id), 2); }); } if (!c.checked && was) setMem(p, ids, false); });
    p.certs = p.certs || {}; for (var j = 1; j <= 30; j++) if (juzPct(p, j) >= 1 && !p.certs[j]) p.certs[j] = today();
    checkBadges(p); save(); closeTop(); toast('تمّ تسجيل محفوظك'); go(TAB);
  };
}

/* ===== الشهادة ===== */
function showCert(j, fresh) {
  var p = P(), d = p.certs[j] || today();
  var f = full('<div class="hdr" style="padding:12px 14px"><div class="title-bar"><button class="ibtn" onclick="closeTop()">✕</button><h2>شهادة حفظ</h2><button class="ibtn" id="sv">💾</button></div></div><main style="padding:20px 10px"><canvas id="cv" width="1080" height="1440" style="width:100%;border-radius:8px;box-shadow:var(--shadow)"></canvas><p class="muted" style="text-align:center">اضغط 💾 لحفظ الشهادة صورةً ومشاركتها</p></main>');
  var cv = $('#cv', f), x = cv.getContext('2d');
  document.fonts.ready.then(function () { drawCert(x, p, j, d); });
  $('#sv', f).onclick = function () { var data = cv.toDataURL('image/png').split(',')[1]; if (window.Android && Android.saveImage) Android.saveImage('شهادة-الجزء-' + j + '.png', data); else { var a = document.createElement('a'); a.href = 'data:image/png;base64,' + data; a.download = 'cert.png'; a.click(); } };
  if (fresh) { confetti(40); vib(); }
}
function drawCert(x, p, j, d) {
  var W = 1080, H = 1440;
  var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#f6ecd2'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#a87b1c'; x.lineWidth = 10; x.strokeRect(40, 40, W - 80, H - 80); x.lineWidth = 3; x.strokeRect(64, 64, W - 128, H - 128);
  x.fillStyle = '#0e3b2e'; x.fillRect(64, 64, W - 128, 230);
  x.textAlign = 'center'; x.direction = 'rtl';
  x.fillStyle = '#f3d98a'; x.font = '110px Ruqaa'; x.fillText('اقرأ وارتقِ', W / 2, 215);
  x.fillStyle = '#0e3b2e'; x.font = 'bold 76px Amiri'; x.fillText('شهادة حفظ', W / 2, 420);
  x.fillStyle = '#6b7d74'; x.font = '40px Tajawal'; x.fillText('يُسعدنا أن نشهد بأنّ', W / 2, 520);
  x.fillStyle = '#a87b1c'; x.font = 'bold 92px Amiri'; x.fillText(p.name, W / 2, 650);
  x.fillStyle = '#1d2b25'; x.font = '44px Tajawal'; x.fillText((p.g === 'g' ? 'قد أتمّت' : 'قد أتمّ') + ' بفضل الله حفظ', W / 2, 760);
  x.fillStyle = '#0e3b2e'; x.font = 'bold 110px Amiri'; x.fillText('الجزء ' + ar(j), W / 2, 905);
  x.fillStyle = '#1d2b25'; x.font = '40px Tajawal'; x.fillText('من القرآن الكريم', W / 2, 980);
  x.fillStyle = '#6b7d74'; x.font = '34px Tajawal'; x.fillText(fmtDate(d), W / 2, 1060);
  x.fillStyle = '#0e3b2e'; x.font = '44px AmiriQuran, Amiri'; x.fillText('﴿وَلَقَدۡ يَسَّرۡنَا ٱلۡقُرۡءَانَ لِلذِّكۡرِ فَهَلۡ مِن مُّدَّكِرٖ﴾', W / 2, 1210);
  x.fillStyle = '#a87b1c'; x.font = '30px Tajawal'; x.fillText((p.sheikhName ? 'الشيخ: ' + p.sheikhName + '   •   ' : '') + 'مجموع المحفوظ: ' + ar(memCount(p)) + ' آية', W / 2, 1320);
  for (var i = 0; i < 8; i++) { x.fillStyle = 'rgba(212,167,60,.55)'; x.font = '40px serif'; x.fillText('✦', 120 + i * 120, 1385); }
}

/* ===== أهل القرآن ===== */
var AQT = 0;
function renderAhl() {
  setHeader('<div class="title-bar"><h2>📜 أهل القرآن</h2></div><div class="muted" style="color:#d9eee4;margin-top:4px">«هم أهل الله وخاصّته»</div>');
  var h = '<div class="tabs2">' + ['آيات', 'أحاديث', 'التبيان للنووي', 'حكمة التطبيق'].map(function (t, i) { return '<button class="' + (i === AQT ? 'on' : '') + '" onclick="AQT=' + i + ';renderAhl()">' + t + '</button>'; }).join('') + '</div>';
  if (AQT === 0) C.ayat.forEach(function (a) { var t = ''; for (var k = a[1]; k <= a[2]; k++) t += text(aid(a[0], k)) + ' ﴿' + ar(k) + '﴾ '; h += '<div class="card"><small class="pill gold">' + a[3] + '</small><div class="qv" style="margin-top:8px">' + t + '</div><div class="ref">[' + sName(a[0]) + ': ' + ar(a[1]) + (a[2] > a[1] ? '–' + ar(a[2]) : '') + ']</div></div>'; });
  if (AQT === 1) C.hadith.forEach(function (d) { h += '<div class="card hd"><p>قال رسول الله ﷺ: «' + d[0] + '»</p><div class="muted">' + d[1] + '</div></div>'; });
  if (AQT === 2) {
    h += '<div class="card adab"><small>الإمام يحيى بن شرف النووي (ت ٦٧٦هـ)</small><p>«التبيان في آداب حملة القرآن» — مختصر بتصرّف لأهمّ ما فيه لكلّ حافظ ومعلّم.</p></div>';
    C.tibyan.forEach(function (c, i) { h += '<div class="chap"><button onclick="this.parentNode.classList.toggle(\'open\')"><span class="n">' + ar(i + 1) + '</span>' + c[0] + '</button><div class="body"><ul class="list-plain">' + c[1].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div></div>'; });
  }
  if (AQT === 3) h += '<div class="card"><h3>لماذا «اقرأ وارتقِ»؟</h3><p style="line-height:1.9;margin:0">اسم التطبيق من قول النبي ﷺ: «يُقال لصاحب القرآن: اقرأ وارتقِ ورتّل كما كنت ترتّل في الدنيا، فإنّ منزلتك عند آخر آية تقرؤها». فكلّ آية تحفظها وتتعاهدها خطوة في هذا السلّم.</p></div>' +
    '<div class="card"><h3>طريقة الحفظ في التطبيق</h3><ul class="list-plain"><li><b>حفظ جديد</b> كلّ يوم بمقدار تختاره.</li><li><b>مراجعة قريبة</b> لما حفظته في الأيام الأخيرة.</li><li><b>مراجعة بعيدة</b> تتوزّع على كلّ محفوظك: الصفحة القويّة تتباعد مراجعتها، والضعيفة تعود سريعًا.</li><li><b>اختبارات مفاجئة</b> تكشف المواضع الضعيفة.</li><li><b>مهامّ</b> تجعل الحفظ عملًا: صلاة، تعليم، تدبّر.</li></ul></div>' +
    '<div class="card"><h3>نصائح للحافظ</h3><ul class="list-plain"><li>احفظ من مصحف واحد لا تغيّره.</li><li>أفضل أوقات الحفظ بعد الفجر.</li><li>اقرأ المقطع صحيحًا على شيخ قبل حفظه.</li><li>لا تنتقل إلى جديد قبل إتقان القديم.</li><li>صلِّ بما تحفظ، فهو أثبت للحفظ.</li></ul></div>';
  setMain(h);
}
