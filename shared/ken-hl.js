/* KEN – tô vàng (highlight) + ghi chú cho bài đọc / câu hỏi, giống IELTS trên máy tính.
   Dùng: KENHL.init({ zones: '.hlz' })  – vùng nào khớp selector thì được tô.
   Bôi đen chữ → thanh công cụ: 🖍 Tô vàng · 📝 Ghi chú. Bấm vào chữ đã tô → Sửa ghi chú · Bỏ tô · Xoá hết. */
(function () {
  if (window.KENHL) return;
  var CFG = { zones: '.hlz', onchange: null }, bar = null, pop = null, curMark = null, curZone = null, timer = null;
  var css = 'mark.khl{background:#ffe066;color:inherit;border-radius:2px;padding:0 1px;cursor:pointer;-webkit-touch-callout:none}' +
    'mark.khl.nt{background:#fde68a;border-bottom:2px solid #f59e0b}mark.khl.nt::after{content:"📝";font-size:.7em;vertical-align:super;margin-left:1px}' +
    '.khl-bar{position:fixed;z-index:9999;display:flex;gap:4px;background:#111827;border-radius:10px;padding:5px;box-shadow:0 6px 20px rgba(0,0,0,.3)}' +
    '.khl-bar.hid,.khl-pop.hid{display:none}.khl-bar button{border:0;border-radius:7px;padding:7px 10px;font:600 14px/1 inherit;font-family:inherit;cursor:pointer;background:#374151;color:#fff;white-space:nowrap}' +
    '.khl-bar button.y{background:#facc15;color:#111}' +
    '.khl-pop{position:fixed;z-index:10000;width:min(320px,92vw);background:#fffbeb;border:1.5px solid #f59e0b;border-radius:12px;padding:10px;box-shadow:0 8px 24px rgba(0,0,0,.25);font-size:14px}' +
    '.khl-pop b{display:block;margin-bottom:6px}.khl-pop .q{font-style:italic;color:#555;margin-bottom:6px;max-height:3.2em;overflow:hidden}' +
    '.khl-pop textarea{width:100%;box-sizing:border-box;min-height:80px;border:1px solid #d6d3d1;border-radius:8px;padding:8px;font:15px/1.4 inherit;font-family:inherit;background:#fff}' +
    '.khl-pop .r{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}.khl-pop button{border:0;border-radius:8px;padding:7px 12px;font-weight:700;cursor:pointer;font-family:inherit}' +
    '.khl-pop .sv{background:#f59e0b;color:#fff}.khl-pop .cc{background:#e5e7eb}' +
    '.khl-tip{position:fixed;z-index:9998;max-width:280px;background:#fffbeb;border:1px solid #f59e0b;border-radius:8px;padding:6px 9px;font-size:13.5px;box-shadow:0 4px 14px rgba(0,0,0,.18);pointer-events:none}';
  function addCss() { var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }
  function zoneOf(node) { var el = node && (node.nodeType === 3 ? node.parentNode : node); return el && el.closest ? el.closest(CFG.zones) : null; }
  function sel() {
    var s = window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null;
    var r = s.getRangeAt(0), z = zoneOf(r.commonAncestorContainer);
    if (!z || !String(s).trim()) return null;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return null;
    curZone = z; return r;
  }
  function wrap(r) {
    var root = r.commonAncestorContainer.nodeType === 3 ? r.commonAncestorContainer.parentNode : r.commonAncestorContainer;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, nodes = [], out = [];
    while ((n = w.nextNode())) if (r.intersectsNode(n) && n.nodeValue.trim()) nodes.push(n);
    nodes.forEach(function (node) {
      var p = node.parentNode;
      if (p.closest && (p.closest('mark.khl') || p.closest('input,button,select,textarea,option,audio'))) return;
      var s = node === r.startContainer ? r.startOffset : 0, e = node === r.endContainer ? r.endOffset : node.nodeValue.length;
      if (e <= s) return;
      var mid = node.splitText(s); mid.splitText(e - s);
      var m = document.createElement('mark'); m.className = 'khl'; p.replaceChild(m, mid); m.appendChild(mid); out.push(m);
    });
    window.getSelection().removeAllRanges();
    return out;
  }
  function fire(z) { if (CFG.onchange) try { CFG.onchange(z); } catch (e) {} }
  function unwrap(m) { var p = m.parentNode; if (!p) return; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize(); }
  function group(m) { var g = m.getAttribute('data-g'); return g ? [].slice.call(document.querySelectorAll('mark.khl[data-g="' + g + '"]')) : [m]; }
  function mkBar() {
    if (bar) return bar;
    bar = document.createElement('div'); bar.className = 'khl-bar hid';
    bar.innerHTML = '<button class="y" data-a="hl">🖍 Tô vàng</button><button data-a="note">📝 Ghi chú</button><button data-a="edit">📝 Ghi chú</button><button data-a="del">✖ Bỏ tô</button><button data-a="clr">🧹 Xoá hết</button>';
    bar.addEventListener('mousedown', function (e) { e.preventDefault(); });
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var a = b.getAttribute('data-a');
      if (a === 'hl' || a === 'note') { var r = sel(); if (!r) return hide(); var ms = wrap(r), g = 'g' + Date.now().toString(36); ms.forEach(function (m) { m.setAttribute('data-g', g); }); var z0 = curZone; hide(); fire(z0); if (a === 'note' && ms.length) openNote(ms[0]); return; }
      if (a === 'edit' && curMark) { var cm = curMark; hide(); return openNote(cm); }
      if (a === 'del' && curMark) group(curMark).forEach(unwrap);
      if (a === 'clr') [].slice.call((curZone || document).querySelectorAll('mark.khl')).forEach(unwrap);
      var z1 = curZone; hide(); fire(z1);
    });
    document.body.appendChild(bar); return bar;
  }
  function show(rect, mode) {
    var b = mkBar(); b.classList.remove('hid');
    var bt = b.querySelectorAll('button');
    bt[0].style.display = bt[1].style.display = mode === 'add' ? '' : 'none';
    bt[2].style.display = bt[3].style.display = mode === 'mark' ? '' : 'none';
    bt[2].textContent = curMark && curMark.getAttribute('data-note') ? '📝 Sửa ghi chú' : '📝 Thêm ghi chú';
    bt[4].style.display = (curZone || document).querySelector('mark.khl') ? '' : 'none';
    var touch = matchMedia('(pointer: coarse)').matches;
    var top = touch ? rect.bottom + 14 : rect.top - b.offsetHeight - 8;
    if (top < 8) top = rect.bottom + 12; if (top > innerHeight - 56) top = Math.max(8, rect.top - b.offsetHeight - 8);
    b.style.top = top + 'px'; b.style.left = Math.max(6, Math.min(innerWidth - b.offsetWidth - 6, rect.left + rect.width / 2 - b.offsetWidth / 2)) + 'px';
  }
  function hide() { if (bar) bar.classList.add('hid'); curMark = null; }
  function openNote(m) {
    var ms = group(m), txt = ms.map(function (x) { return x.textContent; }).join(' ');
    if (!pop) { pop = document.createElement('div'); pop.className = 'khl-pop hid'; document.body.appendChild(pop); }
    pop.innerHTML = '<b>📝 Ghi chú</b><div class="q">“' + txt.replace(/[<&]/g, ' ').slice(0, 120) + '”</div><textarea placeholder="Viết ghi chú của em…"></textarea><div class="r"><button class="cc">Đóng</button><button class="sv">Lưu</button></div>';
    var ta = pop.querySelector('textarea'); ta.value = m.getAttribute('data-note') || '';
    pop.classList.remove('hid');
    var rc = m.getBoundingClientRect(), t = rc.bottom + 8; if (t + 190 > innerHeight) t = Math.max(8, rc.top - 198);
    pop.style.top = t + 'px'; pop.style.left = Math.max(6, Math.min(innerWidth - pop.offsetWidth - 6, rc.left)) + 'px';
    setTimeout(function () { ta.focus(); }, 30);
    pop.querySelector('.cc').onclick = function () { pop.classList.add('hid'); };
    pop.querySelector('.sv').onclick = function () {
      var v = ta.value.trim();
      ms.forEach(function (x) { if (v) { x.setAttribute('data-note', v); x.title = v; } else { x.removeAttribute('data-note'); x.removeAttribute('title'); } x.classList.remove('nt'); });
      if (v) ms[ms.length - 1].classList.add('nt');
      pop.classList.add('hid'); fire(zoneOf(m));
    };
  }
  var tip = null;
  function showTip(m) {
    var v = m.getAttribute('data-note'); if (!v) return;
    if (!tip) { tip = document.createElement('div'); tip.className = 'khl-tip'; document.body.appendChild(tip); }
    tip.textContent = '📝 ' + v; tip.style.display = '';
    var rc = m.getBoundingClientRect(); tip.style.top = Math.max(6, rc.top - tip.offsetHeight - 6) + 'px'; tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, rc.left)) + 'px';
  }
  function hideTip() { if (tip) tip.style.display = 'none'; }
  function init(o) {
    if (o && o.zones) CFG.zones = o.zones; if (o && 'onchange' in o) CFG.onchange = o.onchange;
    if (init.done) return; init.done = 1; addCss();
    document.addEventListener('selectionchange', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { var r = sel(); if (r) { curMark = null; show(r.getBoundingClientRect(), 'add'); } else if (!curMark) hide(); }, 250);
    });
    document.addEventListener('click', function (e) {
      if (e.target.closest && (e.target.closest('.khl-bar') || e.target.closest('.khl-pop'))) return;
      var m = e.target.closest && e.target.closest('mark.khl');
      if (m && !sel()) { curZone = zoneOf(m); curMark = m; show(m.getBoundingClientRect(), 'mark'); showTip(m); return; }
      hideTip(); if (!sel()) hide();
    });
    document.addEventListener('mouseover', function (e) { var m = e.target.closest && e.target.closest('mark.khl[data-note]'); if (m) showTip(m); else hideTip(); });
    document.addEventListener('scroll', function () { hideTip(); if (!sel()) hide(); }, true);
  }
  window.KENHL = { init: init, clear: function (root) { [].slice.call((root || document).querySelectorAll('mark.khl')).forEach(unwrap); } };
})();
