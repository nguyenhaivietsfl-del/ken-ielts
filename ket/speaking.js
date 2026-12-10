/* KET Speaking – ghi âm liên tục, máy đọc câu hỏi (en-GB), gửi file về máy chủ KEN (trang tính Speaking + thư mục Drive) */
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbyaElsMe3MyqNODJ9Pp_ZaP51pXaCEWRJBnVq20OBcg7lkj7j8njPXIMaCa09ixPFTb/exec';
  var SP = null, SPD = null, sp = null;
  var css = document.createElement('style');
  css.textContent = '.spk{background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin-bottom:14px}' +
    '.spk h3{margin:0 0 8px}.spk .eb{display:inline-block;background:#fbeae8;color:#a3352c;border-radius:999px;padding:2px 10px;font-weight:700;font-size:13px}' +
    '.spq{font-size:21px;font-weight:700;margin:10px 0}.spst{margin:10px 0 6px;font-weight:700}.spst.rec{color:#c23a3a}.spst.ask{color:#1f5fbf}' +
    '.abar{height:8px;background:#eef0f4;border-radius:4px;overflow:hidden}.abar i{display:block;height:100%;width:0;background:#c23a3a;transition:width .3s}' +
    '.kcard{border:2px solid #333;border-radius:10px;padding:12px 16px;background:#fffef6;max-width:460px;margin:10px auto;text-align:center;font-family:"Source Serif 4",Georgia,serif}' +
    '.kcard .ic{font-size:40px;line-height:1.1}.kcard h4{margin:4px 0 8px;font-size:22px}.kcard p{margin:3px 0;font-size:16.5px}' +
    '.kcard.q{text-align:left;font-family:inherit;background:#f6f9ff;border-color:#1f5fbf}.kcard.q h4{text-decoration:underline;text-align:center}.kcard.q li{font-size:18px;font-weight:700;margin:6px 0;padding:2px 6px;border-radius:6px}' +
    '.kcard.q li.now{background:#ffe9a8}.kcard.q li.done{color:#888}.spmodel{font-size:14px;color:#1e8e4f}' +
    '.sptl{font-size:13px;color:var(--mut);white-space:pre-wrap;max-height:180px;overflow:auto;background:#f7f8fa;border-radius:8px;padding:8px}';
  document.head.appendChild(css);

  function load() {
    if (SPD) return Promise.resolve(SPD);
    return fetch('speaking.json?v=20261210').then(function (r) { return r.json(); }).then(function (d) { SPD = d; return d; });
  }
  function say(text) {
    return new Promise(function (res) {
      var S = window.speechSynthesis; if (!S || !window.SpeechSynthesisUtterance || !text) return res();
      try {
        S.cancel();
        var u = new SpeechSynthesisUtterance(text), vs = S.getVoices();
        var v = vs.filter(function (x) { return /en-GB/i.test(x.lang); })[0] || vs.filter(function (x) { return /^en/i.test(x.lang); })[0];
        if (v) u.voice = v; u.lang = v ? v.lang : 'en-GB'; u.rate = 0.9;
        var done = false, fin = function () { if (!done) { done = true; clearTimeout(tm); res(); } };
        var tm = setTimeout(fin, 2500 + text.length * 95);
        u.onend = fin; u.onerror = fin; S.speak(u);
      } catch (e) { res(); }
    });
  }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function card(c) { return '<div class="kcard"><div class="ic">' + (c.icon || '') + '</div><h4>' + esc(c.title) + '</h4>' + c.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>'; }
  function qcard(D, cur) { return '<div class="kcard q"><h4>' + esc(D.title) + '</h4><ul style="list-style:none;padding:0;margin:0">' + D.prompts.map(function (p, i) { return '<li class="' + (i === cur ? 'now' : i < cur ? 'done' : '') + '">◆ ' + esc(p) + '</li>'; }).join('') + '</ul></div>'; }

  function steps(t) {
    var s = [], P1 = [['What’s your name?', 10], ['What’s your surname? How do you spell it?', 15], ['Where do you come from?', 12], ['Do you work or are you a student?', 12]];
    t.p1.forEach(function (q) { P1.push([q, 18]); });
    s.push({ part: 'Part 1', head: 'Part 1 – Interview (5–6 phút)', say: 'Good morning. Can I have your mark sheet, please? Thank you. Let’s begin.', rec: 0 });
    P1.forEach(function (q, i) { s.push({ part: 'Part 1', head: 'Câu ' + (i + 1) + ' / ' + (P1.length + 1), q: q[0], say: q[0], rec: q[1] }); });
    s.push({ part: 'Part 1', head: 'Câu ' + (P1.length + 1) + ' / ' + (P1.length + 1) + ' – Nói dài hơn (ít nhất 3 câu)', q: t.ext, say: t.ext, rec: 45 });
    s.push({ part: 'Part 2', head: 'Part 2 – Nhiệm vụ 1: Trả lời câu hỏi theo thẻ thông tin', cardA: true, q: 'Đọc thẻ thông tin. Máy sẽ hỏi 5 câu, bạn trả lời dựa vào thẻ.',
      say: 'Now, in Part 2, you are going to talk to me. Here is some information about ' + t.A.topic + '. I don’t know anything about it, so I am going to ask you some questions. Read the card first.', prep: 20, rec: 0 });
    t.A.qs.forEach(function (q, i) { s.push({ part: 'Part 2', head: 'Nhiệm vụ 1 – Câu ' + (i + 1) + ' / 5', cardA: true, q: q, say: q, rec: 15 }); });
    s.push({ part: 'Part 2', head: 'Part 2 – Nhiệm vụ 2: Bạn đặt câu hỏi', cardD: -1, q: 'Dùng các gợi ý trên thẻ để đặt 5 câu hỏi. Máy sẽ trả lời sau mỗi câu.',
      say: 'Now I have some information about ' + t.D.topic + '. You don’t know anything about it, so ask me some questions. Use these words to help you.', prep: 15, rec: 0 });
    t.D.prompts.forEach(function (p, i) { s.push({ part: 'Part 2', head: 'Nhiệm vụ 2 – Hỏi câu ' + (i + 1) + ' / 5', cardD: i, q: 'Hãy đặt câu hỏi với gợi ý: “' + p + '”', ask: true, rec: 12, answer: t.D.ans[i], model: t.D.model[i] }); });
    s.push({ part: 'End', head: 'Kết thúc', say: 'Thank you. That is the end of the test.', end: true });
    return s;
  }

  function stopAll() {
    if (!sp) return;
    clearInterval(sp.timer); clearInterval(sp.clock);
    try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
    sp.srOn = false; try { sp.sr && sp.sr.stop(); } catch (e) {}
    try { if (sp.rec && sp.rec.state !== 'inactive') { sp.rec.onstop = null; sp.rec.stop(); } } catch (e) {}
    if (sp.stream) sp.stream.getTracks().forEach(function (x) { x.stop(); });
    try { sp.ac && sp.ac.close(); } catch (e) {}
    sp = null;
  }
  function onVis() {
    if (!sp || !sp.started || sp.finishing) return;
    if (document.hidden) sp.hid = Date.now();
    else if (sp.hid) { var d = (Date.now() - sp.hid) / 1000; sp.hid = 0; if (d >= 1) { sp.viol.push({ t: (Date.now() - sp.recStart) / 1000, k: 'Rời trang ' + Math.round(d) + 's' }); var c = document.getElementById('spViol'); if (c) c.textContent = '⚠ Rời trang: ' + sp.viol.length; warnBox('Bạn vừa rời khỏi trang bài nói (' + Math.round(d) + ' giây). Việc này được ghi lại và báo cho giáo viên.'); } }
  }
  document.addEventListener('visibilitychange', onVis);

  function view(book, test) {
    stopAll();
    app.innerHTML = '<p>Đang tải…</p>';
    load().then(function (D) {
      var t = D[book + '-' + test], B = DATA[book];
      if (!t) { app.innerHTML = '<p>Chưa có đề nói cho bài này.</p>'; return; }
      var gi = getInfo();
      var tabs = '<a class="tab" href="#' + book + '-' + test + '-rw">Reading &amp; Writing · 70\'</a><a class="tab" href="#' + book + '-' + test + '-l">Listening · 30\'</a><a class="tab on" href="#' + book + '-' + test + '-s">🎤 Speaking</a>';
      app.innerHTML = '<div class="crumb"><a href="#home">← Danh sách đề</a> &nbsp;/&nbsp; ' + esc(B.title) + ' – Test ' + test + ' – Speaking</div><div class="tabs">' + tabs + '</div>' +
        '<div class="bar"><span class="timer" id="spClock">🎙 0:00</span><span class="grow" id="spViol" style="color:var(--bad);font-weight:700"></span></div>' +
        '<div id="spBox"><div class="spk"><h3>🎤 Speaking – thi nói KET (khoảng 10 phút, ghi âm)</h3>' +
        '<p><b>Part 1:</b> máy đọc câu hỏi về bản thân bạn, bạn trả lời (có đồng hồ đếm ngược). <b>Part 2:</b> (1) đọc thẻ thông tin và trả lời 5 câu máy hỏi; (2) dùng gợi ý trên thẻ để <b>tự đặt 5 câu hỏi</b>, máy trả lời sau mỗi câu.</p>' +
        '<p>Bài nói được <b>ghi âm liên tục</b> và tự gửi cho giáo viên khi kết thúc. Hãy ngồi nơi yên tĩnh, mở loa hoặc đeo tai nghe có micro. Không rời trang trong lúc làm.</p>' +
        '<div class="who"><label>Họ và tên SV/HS<input id="sname" value="' + esc(gi.name || '') + '"></label><label>Mã SV/HS<input id="sid" value="' + esc(gi.id || '') + '"></label>' +
        '<label>Trường<select id="ssch">' + SCHOOLS.map(function (x) { return '<option' + ((gi.schSel || '') === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label>' +
        '<label id="sothw"' + (gi.schSel === SCHOOLS[4] ? '' : ' hidden') + '>Tên trường<input id="soth" value="' + esc(gi.other || '') + '"></label>' +
        '<label>Lớp (Lớp + Khóa)<input id="scls" value="' + esc(gi.cls || '') + '"></label>' +
        '<label>STT (điểm danh)<select id="sstt"><option value="">– Chọn –</option>' + Array.from({ length: 100 }, function (_, i) { return '<option' + (+(gi.stt || 0) === i + 1 ? ' selected' : '') + '>' + (i + 1) + '</option>'; }).join('') + '</select></label></div>' +
        '<p style="margin-top:14px"><button class="btn" id="micBtn">🎙 Bật micro &amp; kiểm tra</button></p><div id="meterWrap" hidden><p>Nói thử “Hello, my name is…” – thanh đỏ phải nhảy lên:</p><div class="abar"><i id="meter"></i></div>' +
        '<p style="margin-top:12px"><button class="btn" id="spGo" style="font-size:18px">▶ Bắt đầu bài thi nói</button></p></div><div id="micMsg" style="color:var(--bad)"></div></div></div>';
      var ss = document.getElementById('ssch'); ss.onchange = function () { document.getElementById('sothw').hidden = ss.value !== SCHOOLS[4]; };
      document.getElementById('micBtn').onclick = function () {
        var v = function (id) { return (document.getElementById(id) || {}).value ? document.getElementById(id).value.trim() : ''; };
        var nm = v('sname'), sid = v('sid'), sel = v('ssch'), oth = v('soth'), cl = v('scls'), stt = v('sstt'), sch = sel === SCHOOLS[4] ? oth : sel;
        var miss = [!nm && 'Họ và tên', !sid && 'Mã SV/HS', !sch && 'Tên trường', !cl && 'Lớp', !stt && 'STT'].filter(Boolean);
        if (miss.length) { confirmBox('Hãy điền đủ: ' + miss.join(', ') + '.', function () {}); return; }
        setInfo({ name: nm, id: sid, schSel: sel, other: oth, school: sch, cls: cl, stt: +stt });
        var btn = this; btn.disabled = true;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { document.getElementById('micMsg').textContent = 'Trình duyệt này không ghi âm được. Hãy dùng Chrome (Android, máy tính) hoặc Safari mới (iPhone/iPad).'; return; }
        navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (st) {
          sp = { t: t, book: book, test: test, steps: steps(t), i: -1, chunks: [], stream: st, viol: [], tl: [], tr: [], student: { name: nm, sid: sid, school: sch, cls: cl, stt: +stt } };
          btn.hidden = true; document.getElementById('meterWrap').hidden = false;
          try {
            var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), an = ac.createAnalyser(); an.fftSize = 512;
            ac.createMediaStreamSource(st).connect(an); sp.ac = ac;
            var buf = new Uint8Array(an.fftSize), my = sp, loop = function () {
              if (sp !== my || !my.stream) return; an.getByteTimeDomainData(buf);
              var m = 0; for (var i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i] - 128));
              var el = document.getElementById('meter'); if (el) el.style.width = Math.min(100, m / 64 * 100) + '%';
              requestAnimationFrame(loop);
            }; loop();
          } catch (e) {}
          say(' ');
          document.getElementById('spGo').onclick = start;
        }).catch(function () { btn.disabled = false; document.getElementById('micMsg').innerHTML = 'Chưa dùng được micro. Bấm biểu tượng 🔒 cạnh thanh địa chỉ → cho phép <b>Micro</b>, rồi bấm lại.'; });
      };
    });
  }
  function start() {
    var types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    var mime = types.filter(function (x) { try { return MediaRecorder.isTypeSupported(x); } catch (e) { return false; } })[0] || '';
    try { sp.rec = new MediaRecorder(sp.stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined); } catch (e) { sp.rec = new MediaRecorder(sp.stream); }
    sp.mime = sp.rec.mimeType || mime || 'audio/webm';
    var my = sp; sp.rec.ondataavailable = function (e) { if (e.data && e.data.size) my.chunks.push(e.data); };
    sp.rec.start(5000);
    recog();
    sp.started = true; sp.recStart = Date.now();
    sp.clock = setInterval(function () { var c = document.getElementById('spClock'); if (c && sp) c.textContent = '🔴 ' + fmt((Date.now() - sp.recStart) / 1000); }, 1000);
    next();
  }
  function recog() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent))) return;
    try {
      var r = new SR(), my = sp; r.lang = 'en-GB'; r.continuous = true; r.interimResults = false;
      r.onresult = function (e) { for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) { var cur = my.tr[my.tr.length - 1]; if (cur) cur.a += (cur.a ? ' ' : '') + e.results[i][0].transcript.trim(); } };
      r.onend = function () { if (my.srOn) { try { r.start(); } catch (e) {} } };
      r.onerror = function (e) { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') my.srOn = false; };
      sp.sr = r; sp.srOn = true; r.start();
    } catch (e) {}
  }
  function stamp(txt) { sp.tl.push(fmt((Date.now() - sp.recStart) / 1000) + ' ' + txt); }
  function next() {
    if (!sp) return;
    clearInterval(sp.timer);
    sp.i++;
    var s = sp.steps[sp.i], my = sp; if (!s) return finish();
    var t = sp.t;
    if (s.q && !s.cardA || s.ask || (s.cardA && s.rec)) { sp.tr.push({ q: s.part + ': ' + (s.ask ? '(HS tự hỏi) ' + t.D.prompts[s.cardD] : s.q), a: '' }); }
    stamp(s.part + (s.ask ? ': HS hỏi – ' + t.D.prompts[s.cardD] : s.q ? ': ' + s.q.slice(0, 70) : ''));
    var cardHtml = s.cardA ? card(t.A) : s.cardD != null ? qcard(t.D, s.cardD) : '';
    var box = document.getElementById('spBox');
    box.innerHTML = '<div class="spk"><span class="eb">' + esc(s.part) + '</span><h3 style="margin-top:8px">' + esc(s.head) + '</h3>' + cardHtml +
      (s.q ? '<p class="spq">' + esc(s.q) + '</p>' : '') + '<div class="spst" id="spState">🔊 Đang đọc…</div><div class="abar"><i id="spBar"></i></div><div id="spAns"></div>' +
      '<p style="margin-top:12px"><button class="btn ghost" id="spReplay">🔁 Nghe lại</button> <button class="btn" id="spSkip" disabled>Tiếp →</button></p></div>';
    var rp = document.getElementById('spReplay'), sk = document.getElementById('spSkip');
    rp.onclick = function () { say(s.say || ''); };
    if (s.end || s.ask) rp.hidden = true;
    if (s.end) sk.hidden = true;
    say(s.say || '').then(function () {
      if (sp !== my || sp.steps[sp.i] !== s) return;
      if (s.end) return finish();
      var phase = s.prep ? 'prep' : 'rec', left = s.prep || s.rec, total = left, started = Date.now();
      if (!left) return next();
      var st = document.getElementById('spState'), bar = document.getElementById('spBar');
      var draw = function () {
        st.innerHTML = phase === 'prep' ? '📝 Đọc thẻ và chuẩn bị: <b>' + left + 's</b>' : s.ask ? '🗣 Bạn hỏi đi! Còn <b>' + left + 's</b>' : '🔴 Bạn trả lời đi! Còn <b>' + left + 's</b>';
        st.className = 'spst ' + (phase === 'prep' ? '' : s.ask ? 'ask' : 'rec'); bar.style.width = ((total - left) / total * 100) + '%';
        sk.textContent = phase === 'prep' ? 'Sẵn sàng →' : s.ask ? 'Tôi đã hỏi xong →' : 'Câu tiếp →';
        sk.disabled = phase !== 'prep' && Date.now() - started < 4000;
      };
      var done = function () {
        clearInterval(sp.timer);
        if (phase === 'prep' && s.rec) { phase = 'rec'; left = total = s.rec; started = Date.now(); stamp('   bắt đầu nói'); draw(); sp.timer = setInterval(tick, 1000); return; }
        if (s.ask) {
          sk.disabled = true; st.innerHTML = '🔊 Giám khảo trả lời…'; st.className = 'spst';
          document.getElementById('spAns').innerHTML = '<p class="spmodel">💡 Câu hỏi mẫu: <i>' + esc(s.model) + '</i></p><p>🧑‍🏫 <b>' + esc(s.answer) + '</b></p>';
          stamp('   GK trả lời: ' + s.answer);
          return say(s.answer).then(function () { if (sp === my) setTimeout(function () { if (sp === my && sp.steps[sp.i] === s) next(); }, 1200); });
        }
        next();
      };
      var tick = function () { left--; if (left <= 0) done(); else draw(); };
      sk.onclick = done; draw();
      sp.timer = setInterval(tick, 1000);
    });
  }
  function transcript() { return sp.tr.map(function (x) { return 'Q: ' + x.q + '\nA: ' + (x.a || '(không nhận được lời nói)'); }).join('\n'); }
  function finish() {
    if (!sp || sp.finishing) return; sp.finishing = true;
    var my = sp; clearInterval(sp.timer); clearInterval(sp.clock);
    var dur = Math.round((Date.now() - sp.recStart) / 1000);
    var after = function () {
      if (my.stream) my.stream.getTracks().forEach(function (x) { x.stop(); }); my.stream = null;
      try { my.ac && my.ac.close(); } catch (e) {}
      var blob = new Blob(my.chunks, { type: (my.mime || 'audio/webm').split(';')[0] }), url = URL.createObjectURL(blob);
      document.getElementById('spBox').innerHTML = '<div class="spk"><h3>🎉 Bạn đã hoàn thành bài nói (' + fmt(dur) + ')</h3><audio controls src="' + url + '" style="width:100%"></audio>' +
        '<div id="spUp" class="spst">📤 Đang gửi bài nói cho giáo viên (' + Math.round(blob.size / 1024) + ' KB)… Đừng tắt trang.</div>' +
        '<details style="margin-top:8px"><summary class="wc">Mốc thời gian các câu</summary><div class="sptl">' + esc(my.tl.join('\n')) + '</div></details></div>';
      upload(my, blob, dur);
    };
    my.srOn = false; try { my.sr && my.sr.stop(); } catch (e) {}
    if (my.rec && my.rec.state !== 'inactive') { my.rec.onstop = after; my.rec.stop(); } else after();
  }
  function upload(my, blob, dur) {
    var rd = new FileReader();
    rd.onload = function () {
      var b64 = String(rd.result).split(',')[1] || '';
      var body = { action: 'submit_speaking', id: 'KET-' + my.book + '-' + my.test + '-S', title: 'KET Speaking – ' + DATA[my.book].title + ' – Test ' + my.test, student: my.student, audio: b64, mime: blob.type || 'audio/webm', duration: dur, timeline: my.tl.join('\n'), transcript: transcript.call(null), viol: my.viol };
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (r) {
        if (!r.ok) throw new Error(r.error || 'Lỗi máy chủ');
        var el = document.getElementById('spUp'); if (!el) return;
        el.className = 'spst'; el.style.color = 'var(--ok)';
        el.innerHTML = '✅ Đã gửi bài nói cho giáo viên.' + (r.ai ? '<div class="must" style="color:var(--ink);font-weight:400"><b>AI chấm sơ bộ: ' + esc(r.ai.overall || '') + '</b><br>' + (r.ai.criteria || []).map(function (c) { return esc(c.name) + ': ' + esc(c.score); }).join(' · ') + (r.ai.improvements && r.ai.improvements.length ? '<br>Cần cải thiện: ' + esc(r.ai.improvements.join(' ')) : '') + '</div>' : '<br><span class="wc">Giáo viên sẽ nghe file và chấm điểm.</span>');
        try { var h = JSON.parse(localStorage.getItem('ketspk') || '{}'); h[my.book + '-' + my.test] = Date.now(); localStorage.setItem('ketspk', JSON.stringify(h)); } catch (e) {}
        if (sp === my) sp = null;
      }).catch(function (e) {
        var el = document.getElementById('spUp'); if (!el) return;
        el.innerHTML = '⚠ Chưa gửi được: ' + esc(e.message || 'lỗi mạng') + ' <button class="btn" id="spRe">Gửi lại</button>';
        document.getElementById('spRe').onclick = function () { el.innerHTML = '📤 Đang gửi lại…'; upload(my, blob, dur); };
      });
    };
    rd.readAsDataURL(blob);
    function transcript() { return my.tr.map(function (x) { return 'Q: ' + x.q + '\nA: ' + (x.a || '(không nhận được lời nói)'); }).join('\n'); }
  }
  window.SPK = { view: view, stop: function () { if (sp && sp.started && !sp.finishing) { /* bỏ dở */ } stopAll(); }, has: function (b) { return /^(v6|v7|extra)$/.test(b); }, done: function (k) { try { return !!JSON.parse(localStorage.getItem('ketspk') || '{}')[k]; } catch (e) { return false; } } };
})();
