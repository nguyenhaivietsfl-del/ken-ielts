/* ================== KEN DELF – BÀI TẬP GIÁO TRÌNH ================== */
var BK = (function () {
  var CATB = null, BOOKS = {}, S = null;
  var LET = 'abcdefghijkl';
  function H() { return LS.get('kdf_bk', {}); }
  function loadCat() { return CATB ? Promise.resolve(CATB) : getJSON('bk/catalog.json').then(function (c) { CATB = c; return c; }); }
  function loadBook(id) { return BOOKS[id] ? Promise.resolve(BOOKS[id]) : getJSON('bk/' + id + '.json').then(function (b) { BOOKS[id] = b; return b; }); }
  function bskill() { return VIEW.bskill || 'CO'; }

  /* ---------- danh sách ---------- */
  function list(head) {
    loadCat().then(function (cat) {
      var books = cat.filter(function (b) { return b.level === VIEW.level; }), sk = bskill(), Hh = H();
      var h = head + '<div class="chips">' + ORDER.map(function (k) { return '<button data-bsk="' + k + '" class="' + (sk === k ? 'on' : '') + '">' + SKI[k] + ' ' + k + '</button>'; }).join('') + '<span class="lab" style="margin-left:6px">' + SKN[sk] + '</span></div>';
      h += '<p class="muted small" style="margin:10px 0 0">Bài tập gõ lại từ giáo trình luyện thi DELF, chia theo kỹ năng và theo dạng bài (Partie). Làm từng activité, bấm <b>Kiểm tra</b> để xem đáp án; bài viết/bài nói gửi AI chấm.</p>';
      if (!books.length) h += '<div class="empty">Giáo trình DELF ' + VIEW.level + ' đang được cập nhật…</div>';
      books.forEach(function (b) {
        var secs = b.secs.filter(function (s) { return s.skill === sk; });
        if (!secs.length) return;
        h += '<div class="card" style="margin-top:14px"><span class="eyebrow">📚 ' + esc(b.book) + '</span>';
        secs.forEach(function (s) {
          h += '<div style="margin-top:12px"><b>Partie ' + esc(s.part) + '. ' + esc(s.title) + '</b>' + (s.pts ? ' <span class="muted small">(' + esc(s.pts) + ')</span>' : '') + '<div class="chips" style="margin-top:6px">' +
            s.acts.map(function (n) { var k = b.id + '|' + s.i + '|' + n, x = Hh[k]; return '<button data-bgo="' + k + '" class="' + (x ? 'done' : '') + '" title="' + (x ? esc(x.s) : '') + '">Act. ' + esc(n) + (x && x.s ? ' <small>' + esc(x.s) + '</small>' : x ? ' ✓' : '') + '</button>'; }).join('') + '</div></div>';
        });
        h += '</div>';
      });
      app.innerHTML = h;
      bindHead();
      $$('[data-bsk]').forEach(function (x) { x.onclick = function () { VIEW.bskill = x.dataset.bsk; drawList(); }; });
      $$('[data-bgo]').forEach(function (x) { x.onclick = function () { var p = x.dataset.bgo.split('|'); open(p[0], +p[1], p[2]); }; });
    }).catch(function (e) { app.innerHTML = head + '<div class="empty">Chưa có dữ liệu giáo trình (' + esc(e.message) + ').</div>'; bindHead(); });
  }
  function bindHead() {
    $$('[data-lv]').forEach(function (b) { b.onclick = function () { VIEW.level = b.dataset.lv; drawList(); }; });
    $$('[data-tab]').forEach(function (b) { b.onclick = function () { VIEW.tab = b.dataset.tab; drawList(); }; });
  }

  /* ---------- mở một activité ---------- */
  function open(bid, si, n) {
    stopAll(); overlay(true, 'Đang tải…');
    loadBook(bid).then(function (b) {
      overlay(false);
      var sec = b.secs[si], ai = 0;
      sec.acts.forEach(function (a, i) { if (String(a.n) === String(n)) ai = i; });
      var act = sec.acts[ai];
      S = { b: b, si: si, ai: ai, sec: sec, act: act, key: bid + '|' + si + '|' + act.n, K: act.K ? dec(act.K) : {}, ans: {}, checked: false };
      draw();
    }).catch(function (e) { overlay(false); toast(e.message); });
  }
  function img(src) { return '<img class="dimg" src="' + esc(src) + '" loading="lazy" alt="">'; }
  function draw() {
    var b = S.b, sec = S.sec, act = S.act, sk = sec.skill, rv = S.checked;
    var h = '<div class="exam-head"><div><span class="eyebrow">' + SKI[sk] + ' ' + esc(b.book) + ' · ' + sk + ' Partie ' + esc(sec.part) + '</span><h2 style="margin-top:8px">' + esc(sec.title) + ' – Activité ' + esc(act.n) + '</h2></div><div class="row"><button class="btn ghost sm" id="bkBack">← Danh sách</button></div></div>';
    if (S.ai === 0 && sec.intro) h += '<div class="instr">' + esc(sec.intro) + '</div>';
    var qn = 0;
    act.items.forEach(function (it, i) {
      var k = 'i' + i, key = S.K[i];
      switch (it.t) {
        case 'track': h += '<div class="ai" style="margin:10px 0"><b>🎧 Piste ' + esc(it.n) + '</b><audio controls preload="none" src="audio/' + b.id + '_' + ('0' + it.n).slice(-2) + '.mp3" style="width:100%;margin-top:6px"></audio></div>'; break;
        case 'inst': h += '<div class="instr"><b>' + esc(it.x) + '</b></div>'; break;
        case 'h': qn = 0; h += '<h3 style="margin:18px 0 6px;color:var(--brand2)">» ' + esc(it.x) + '</h3>'; break;
        case 'tip': h += '<div class="small" style="border-left:4px solid var(--w);background:#fff8ec;padding:6px 10px;border-radius:8px;margin:6px 0">💡 ' + esc(it.x) + '</div>'; break;
        case 'p': h += '<p style="margin:6px 0">' + esc(it.x) + '</p>'; break;
        case 'doc': h += '<div class="doc" style="background:#fff;border:1.5px solid var(--line);border-radius:12px;padding:12px 16px;margin:10px 0;font-family:\'Source Serif 4\',serif;font-size:16px;line-height:1.55">' + it.lines.map(esc).join('<br>') + '</div>'; break;
        case 'img': h += '<div style="text-align:center">' + img(it.src) + '</div>'; break;
        case 'imgs': h += '<div class="opts imgopts">' + it.srcs.map(function (s, j) { return '<div class="opt" style="cursor:default"><b>' + (j + 1) + '</b>' + img(s) + '</div>'; }).join('') + '</div>'; break;
        case 'q': qn++; h += qHtml(it, k, key, qn, rv); break;
        case 'grid': qn++; h += gridHtml(it, k, key, qn, rv); break;
        case 'match': qn++; h += matchHtml(it, k, key, qn, rv); break;
        case 'yn': qn++; h += ynHtml(it, k, key, qn, rv); break;
        case 'num': qn++; h += numHtml(it, k, key, qn, rv); break;
        case 'w': qn++; h += '<div class="q"><div class="qt">' + qn + '. ' + esc(it.q) + '</div><textarea data-w="' + k + '" rows="3">' + esc(S.ans[k] || '') + '</textarea>' + (rv && key ? '<div class="ans good">✔ Gợi ý đáp án : ' + esc(key) + '</div>' : '') + '</div>'; break;
        case 'form': h += '<div class="q"><div class="qt">✍️ ' + esc(it.q) + '</div>' + it.fields.map(function (f, j) { return '<label style="margin:6px 0">' + esc(f) + '<input data-w="' + k + '.' + j + '" value="' + esc(S.ans[k + '.' + j] || '') + '"></label>'; }).join('') + '<div class="small muted">Nom : XXXXXXXXXX (không viết tên thật – bài thi phải ẩn danh).</div></div>'; break;
        case 'pe': h += '<div class="q"><div class="qt">✍️ ' + esc(it.q) + ' <span class="muted small">(' + it.min + ' mots minimum)</span></div><textarea data-w="' + k + '" rows="9">' + esc(S.ans[k] || '') + '</textarea><div class="small muted" data-wc="' + k + '" data-min="' + it.min + '"></div></div>'; break;
        case 'po': h += '<div class="q"><div class="qt">🗣️ ' + esc(it.q) + '</div>' + (it.cards && it.cards.length ? '<div class="chips">' + it.cards.map(function (c) { return '<span class="tag" style="border:1.5px solid var(--line);border-radius:10px;padding:8px 14px;background:#fff;font-weight:600">' + esc(c) + '</span>'; }).join('') + '</div>' : '') + (it.imgs ? '<div class="opts imgopts">' + it.imgs.map(function (s) { return '<div class="opt" style="cursor:default">' + img(s) + '</div>'; }).join('') + '</div>' : '') + '<div class="row" style="margin-top:8px"><button class="btn primary sm" data-rec="' + i + '">🎙️ Ghi âm & gửi AI chấm (~' + Math.round(it.sec / 60) + ' phút)</button></div><div data-por="' + i + '"></div></div>'; break;
      }
    });
    var hasObj = act.items.some(function (it) { return /^(q|grid|match|yn|num|w)$/.test(it.t); });
    var hasW = act.items.some(function (it) { return it.t === 'pe' || it.t === 'form'; });
    h += '<div id="bkRes"></div><div class="row" style="justify-content:space-between;margin-top:16px"><button class="btn ghost" id="bkPrev"' + (S.ai === 0 ? ' disabled' : '') + '>← Activité trước</button><span class="row">' +
      (hasObj && !rv ? '<button class="btn primary" id="bkChk">✔ Kiểm tra</button>' : '') + (hasObj && rv ? '<button class="btn ghost" id="bkRedo">↻ Làm lại</button>' : '') +
      (hasW ? '<button class="btn primary" id="bkAI">🤖 Gửi AI chấm bài viết</button>' : '') + '</span><button class="btn ghost" id="bkNext"' + (S.ai >= S.sec.acts.length - 1 ? ' disabled' : '') + '>Activité tiếp →</button></div>';
    if (rv && act.script) h += '<details class="box" open><summary>📄 Transcription</summary><div class="script">' + esc(act.script) + '</div></details>';
    app.innerHTML = h; window.scrollTo(0, 0);
    if (S.res) $('#bkRes').innerHTML = S.res;
    bind();
  }
  function mark(ok, txt) { return '<div class="ans ' + (ok ? 'good' : 'wrong') + '">' + (ok ? '✓ Đúng' : '✗ ' + txt) + '</div>'; }
  function qHtml(it, k, key, qn, rv) {
    var multi = it.multi || (key && key.length > 1), imgs = it.opts.some(function (o) { return o.img; }), v = S.ans[k] || (multi ? [] : '');
    var h = '<div class="q"><div class="qt">' + qn + '. ' + esc(it.q) + '</div><div class="opts' + (imgs ? ' imgopts' : '') + '">';
    it.opts.forEach(function (o, j) { var l = LET.charAt(j), on = multi ? v.indexOf(l) >= 0 : v === l; h += '<label class="opt' + (on ? ' sel' : '') + '"><input type="' + (multi ? 'checkbox' : 'radio') + '" name="' + k + '" value="' + l + '"' + (on ? ' checked' : '') + (rv ? ' disabled' : '') + '><span><b>' + (S.b.up ? l.toUpperCase() : l) + '.</b> ' + (o.img ? img(o.img) : esc(o.x)) + '</span></label>'; });
    h += '</div>';
    if (rv && key && key.length) { var ok = multi ? v.slice().sort().join(',') === key.slice().sort().join(',') : v === key[0]; h += mark(ok, 'Đáp án: ' + key.map(function (x) { return S.b.up ? x.toUpperCase() : x; }).join(', ')); }
    return h + '</div>';
  }
  function gridHtml(it, k, key, qn, rv) {
    var h = '<div class="q"><div class="qt">' + qn + '. ' + esc(it.q) + '</div><div style="overflow-x:auto"><table class="gtab" style="border-collapse:collapse;width:100%;font-size:14.5px"><tr><th></th>' + it.cols.map(function (c) { return '<th style="padding:4px 6px;font-size:13px">' + esc(c) + '</th>'; }).join('') + '</tr>';
    it.rows.forEach(function (r, j) {
      var rk = k + '.' + j, v = S.ans[rk] || (it.multi ? [] : ''), kk = key ? key[j] || [] : [];
      h += '<tr style="border-top:1px solid var(--line)"><td style="padding:6px">' + esc(r.x) + '</td>' + it.cols.map(function (c, ci) { var val = String(ci + 1), on = it.multi ? v.indexOf(val) >= 0 : v === val, good = rv && kk.indexOf(val) >= 0; return '<td style="text-align:center;padding:4px;' + (good ? 'background:#e7f7ec' : '') + '"><input style="width:20px;height:20px;accent-color:var(--brand)" type="' + (it.multi ? 'checkbox' : 'radio') + '" name="' + rk + '" value="' + val + '"' + (on ? ' checked' : '') + (rv ? ' disabled' : '') + '></td>'; }).join('') + '</tr>';
    });
    h += '</table></div>';
    if (rv) { var ok = it.rows.every(function (r, j) { var v = S.ans[k + '.' + j] || (it.multi ? [] : ''), kk = key[j] || []; return it.multi ? v.slice().sort().join() === kk.slice().sort().join() : (kk.length ? v === kk[0] : !v); }); h += mark(ok, 'Ô tô xanh là đáp án đúng.'); }
    return h + '</div>';
  }
  function labels(it, key) { var lower = Object.keys(key || {}).some(function (x) { return x === x.toLowerCase() && x !== x.toUpperCase(); }); return it.imgs.map(function (s, j) { var L = 'ABCDEFGHIJ'.charAt(j); return lower ? L.toLowerCase() : L; }); }
  function matchHtml(it, k, key, qn, rv) {
    var L = labels(it, key), h = '<div class="q"><div class="qt">' + qn + '. ' + esc(it.q) + '</div><div class="opts imgopts">';
    it.imgs.forEach(function (s, j) {
      var lk = k + '.' + L[j], v = S.ans[lk] || '', kk = key ? key[L[j]] || '' : '';
      h += '<div class="opt" style="cursor:default"><b>' + L[j] + '</b>' + img(s) + '<select data-k="' + lk + '"' + (rv ? ' disabled' : '') + '><option value="">—</option>' + Array.apply(null, { length: it.max }).map(function (_, n) { return '<option' + (v == n + 1 ? ' selected' : '') + '>' + (n + 1) + '</option>'; }).join('') + '</select>' + (rv ? (String(v) === String(kk) ? '<span class="good small">✓</span>' : '<span class="small" style="color:var(--bad)">✗ Đáp án: ' + (kk || '—') + '</span>') : '') + '</div>';
    });
    return h + '</div></div>';
  }
  function ynHtml(it, k, key, qn, rv) {
    var h = '<div class="q"><div class="qt">' + qn + '. ' + esc(it.q) + '</div><div class="opts imgopts">';
    it.imgs.forEach(function (s, j) {
      var lk = k + '.' + j, v = S.ans[lk] || '', kk = key ? key[j] : '';
      h += '<div class="opt" style="cursor:default"><b>' + (j + 1) + '</b>' + img(s) + '<div class="row" style="gap:6px;justify-content:center">' + [['O', 'Oui'], ['N', 'Non']].map(function (o) { return '<label class="opt' + (v === o[0] ? ' sel' : '') + '" style="padding:4px 8px"><input type="radio" name="' + lk + '" value="' + o[0] + '"' + (v === o[0] ? ' checked' : '') + (rv ? ' disabled' : '') + '> ' + o[1] + '</label>'; }).join('') + '</div>' + (rv ? (v === kk ? '<span class="good small">✓</span>' : '<span class="small" style="color:var(--bad)">✗ ' + (kk === 'O' ? 'Oui' : 'Non') + '</span>') : '') + '</div>';
    });
    return h + '</div></div>';
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/[.\s]/g, ''); }
  function numHtml(it, k, key, qn, rv) {
    var h = '<div class="q"><div class="qt">' + qn + '. ' + esc(it.q) + '</div>';
    it.rows.forEach(function (r, j) { var lk = k + '.' + j, v = S.ans[lk] || '', kk = key ? key[j] : ''; h += '<div class="row" style="gap:8px;margin:5px 0;align-items:center;flex-wrap:nowrap"><input data-w="' + lk + '" value="' + esc(v) + '" style="width:64px;text-align:center"' + (rv ? ' disabled' : '') + '><span>' + esc(r.x) + '</span>' + (rv ? (norm(v) === norm(kk) ? '<span class="good small">✓</span>' : '<span class="small" style="color:var(--bad)">✗ ' + esc(kk) + '</span>') : '') + '</div>'; });
    return h + '</div>';
  }
  function bind() {
    $('#bkBack').onclick = function () { stopAll(); S = null; renderList(); };
    $('#bkPrev').onclick = function () { open(S.b.id, S.si, S.sec.acts[S.ai - 1].n); };
    $('#bkNext').onclick = function () { open(S.b.id, S.si, S.sec.acts[S.ai + 1].n); };
    $$('input[type=radio]', app).forEach(function (r) { r.onchange = function () { S.ans[r.name] = r.value; $$('input[name="' + r.name + '"]', app).forEach(function (z) { var l = z.closest('label.opt'); if (l) l.classList.toggle('sel', z.checked); }); }; });
    $$('input[type=checkbox]', app).forEach(function (r) { r.onchange = function () { S.ans[r.name] = $$('input[name="' + r.name + '"]', app).filter(function (z) { return z.checked; }).map(function (z) { return z.value; }); var l = r.closest('label.opt'); if (l) l.classList.toggle('sel', r.checked); }; });
    $$('select[data-k]', app).forEach(function (s) { s.onchange = function () { S.ans[s.dataset.k] = s.value; }; });
    $$('[data-w]', app).forEach(function (el) {
      var upd = function () { S.ans[el.dataset.w] = el.value; var c = $('[data-wc="' + el.dataset.w + '"]', app); if (c) { var n = wc(el.value), m = +c.dataset.min; c.textContent = n + ' mots (minimum ' + m + ')'; c.classList.toggle('bad', n < m); } };
      el.oninput = upd; upd();
      el.onpaste = function (e) { if (el.tagName === 'TEXTAREA' && !isPV()) { e.preventDefault(); toast('Không dán văn bản – em tự viết nhé!'); } };
    });
    if ($('#bkChk')) $('#bkChk').onclick = check;
    if ($('#bkRedo')) $('#bkRedo').onclick = function () { S.checked = false; S.ans = {}; S.res = ''; draw(); };
    if ($('#bkAI')) $('#bkAI').onclick = sendWriting;
    $$('[data-rec]', app).forEach(function (x) { x.onclick = function () { record(+x.dataset.rec, x); }; });
  }
  function check() {
    var got = 0, max = 0, wrong = [];
    S.act.items.forEach(function (it, i) {
      var k = 'i' + i, key = S.K[i];
      if (it.t === 'q' && key && key.length) { var v = S.ans[k] || (key.length > 1 ? [] : ''); max++; var ok = key.length > 1 ? v.slice().sort().join() === key.slice().sort().join() : v === key[0]; if (ok) got++; else wrong.push(it.q.slice(0, 40)); }
      if (it.t === 'grid') it.rows.forEach(function (r, j) { var kk = key[j] || [], v = S.ans[k + '.' + j] || (it.multi ? [] : ''); max++; if (it.multi ? v.slice().sort().join() === kk.slice().sort().join() : (kk.length ? v === kk[0] : !v)) got++; });
      if (it.t === 'match') labels(it, key).forEach(function (L) { if (key[L]) { max++; if (String(S.ans[k + '.' + L] || '') === String(key[L])) got++; } });
      if (it.t === 'yn') it.imgs.forEach(function (s, j) { max++; if (S.ans[k + '.' + j] === key[j]) got++; });
      if (it.t === 'num') it.rows.forEach(function (r, j) { max++; if (norm(S.ans[k + '.' + j]) === norm(key[j])) got++; });
    });
    S.checked = true;
    var s = max ? got + '/' + max : '✓';
    S.res = '<div class="sbox" style="margin-top:14px"><div class="small muted">Kết quả phần trắc nghiệm</div><div class="big">' + s + '</div></div>';
    var Hh = H(); Hh[S.key] = { t: Date.now(), s: s }; LS.set('kdf_bk', Hh);
    if (max) KT.ev('DELF ' + S.b.level + ' · ' + S.b.book + ' · ' + S.sec.skill + ' Partie ' + S.sec.part + ' Act. ' + S.act.n, Math.round(got / max * 100), s, wrong, S.b.level);
    draw(); setTimeout(function () { var r = $('#bkRes'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50);
  }
  function sendWriting() {
    var tasks = [];
    S.act.items.forEach(function (it, i) {
      var k = 'i' + i;
      if (it.t === 'form') tasks.push({ label: 'Formulaire', pts: 10, prompt: it.q + '\nFORMULAIRE : ' + it.fields.join(' | '), answer: it.fields.map(function (f, j) { return f + ' : ' + (S.ans[k + '.' + j] || ''); }).join('\n') });
      if (it.t === 'pe') tasks.push({ label: 'Message (' + it.min + ' mots minimum)', pts: 15, prompt: it.q, answer: S.ans[k] || '' });
    });
    if (!tasks.some(function (t) { return t.answer.replace(/[^:\n]+:\s*/g, '').trim(); })) return toast('Em chưa viết gì.');
    if (isPV() || !CONFIG.URL) return toast(isPV() ? 'Chế độ xem thử – không gửi AI chấm.' : 'Chưa cấu hình máy chủ chấm AI.');
    overlay(true, '🤖 AI đang chấm bài viết… (20–60 giây)');
    post({ action: 'delf_writing', student: student, level: S.b.level, testId: S.key, title: 'DELF ' + S.b.level + ' · ' + S.b.book + ' · PE Partie ' + S.sec.part + ' Act. ' + S.act.n, tasks: tasks, viol: 0 })
      .then(function (j) { overlay(false); var Hh = H(); Hh[S.key] = { t: Date.now(), s: j.ai && j.ai.score != null ? j.ai.score + '/25' : '✓' }; LS.set('kdf_bk', Hh); $('#bkRes').innerHTML = aiBox(j.ai, j.aiError); $('#bkRes').scrollIntoView({ behavior: 'smooth' }); })
      .catch(function (e) { overlay(false); toast('Không gửi được bài (' + e.message + ').', 5000); });
  }
  function record(i, btn) {
    var it = S.act.items[i], box = $('[data-por="' + i + '"]');
    if (btn.dataset.on) {
      btn.disabled = true; var dur = SP.elapsed();
      SP.stop().then(function (blob) {
        btn.disabled = false; delete btn.dataset.on; btn.textContent = '🎙️ Ghi âm lại';
        if (!blob) return;
        var url = ''; try { url = URL.createObjectURL(blob); } catch (e) {}
        box.innerHTML = '<audio controls src="' + url + '" style="width:100%;margin-top:8px"></audio>';
        if (isPV() || !CONFIG.URL) return toast(isPV() ? 'Chế độ xem thử – không gửi AI chấm.' : 'Chưa cấu hình máy chủ chấm AI.');
        overlay(true, '⏫ Đang gửi bài nói… 🤖 AI chép lời & chấm (30–90 giây)');
        var fr = new FileReader();
        fr.onload = function () {
          post({ action: 'delf_speaking', student: student, level: S.b.level, testId: S.key, title: 'DELF ' + S.b.level + ' · ' + S.b.book + ' · PO Partie ' + S.sec.part + ' Act. ' + S.act.n, audio: String(fr.result).split(',')[1], mime: blob.type || 'audio/webm', duration: dur, timeline: '[00:00] ' + S.sec.title + ' : ' + it.q + (it.cards && it.cards.length ? ' Cartes : ' + it.cards.join(', ') : ''), nEx: 1, viol: 0 })
            .then(function (j) { overlay(false); var Hh = H(); Hh[S.key] = { t: Date.now(), s: j.ai && j.ai.score != null ? j.ai.score + '/25' : '✓' }; LS.set('kdf_bk', Hh); box.innerHTML += aiBox(j.ai, j.aiError) + (j.transcript ? '<details class="box"><summary>📝 Bản chép lời</summary><div class="script">' + esc(j.transcript) + '</div></details>' : ''); })
            .catch(function (e) { overlay(false); toast('Không gửi được bài nói (' + e.message + ').', 5000); });
        };
        fr.readAsDataURL(blob);
      });
      return;
    }
    if (!navigator.mediaDevices || !window.MediaRecorder) return toast('Trình duyệt không hỗ trợ ghi âm.', 5000);
    SP.start().then(function () { btn.dataset.on = 1; btn.textContent = '⏹ Dừng & gửi'; box.innerHTML = '<div class="small"><span class="rec-dot"></span>Đang ghi âm… nói xong bấm Dừng.</div>'; }).catch(function () { toast('Không bật được micro – em kiểm tra quyền micro.', 5000); });
  }
  return { list: list, open: open, active: function () { return !!S; } };
})();
