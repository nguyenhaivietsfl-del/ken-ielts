/* KEN – nút "← Bài trước / Bài tiếp →" cho chế độ GIẢNG DẠY (?day=1).
   Ghi nhớ danh sách bài mà GV vừa bấm vào; "Bài tiếp" quay về đúng danh sách đó và tự bấm bài kế.
   Hết danh sách của một dạng/Part → tự sang dạng/Part kế tiếp (nếu trang có danh sách dạng).
   Cấu hình: window.TNAV_CFG = { item, parent, inEx(), up(), upParent(), label(el) } */
(function () {
  if (!/[?&]day=1/.test(location.search)) return;
  var C = window.TNAV_CFG || {}, NAV = null, PAR = null, busy = false;
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function vis(el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }
  function keyOf(el) { var a = el.attributes, k = []; for (var i = 0; i < a.length; i++) if (/^data-|^href$/.test(a[i].name)) k.push(a[i].name + '=' + a[i].value); return k.join('&') || el.textContent.trim(); }
  function sel(k) { return k.split('&').map(function (p) { var i = p.indexOf('='); return '[' + p.slice(0, i) + '="' + p.slice(i + 1).replace(/"/g, '\\"') + '"]'; }).join(''); }
  function kindOf(el) { var a = el.attributes, n = []; for (var i = 0; i < a.length; i++) if (/^data-/.test(a[i].name)) n.push(a[i].name); var h = el.getAttribute('href'); if (h) n.push('href:' + h.replace(/[0-9]+/g, '#').replace(/^#[^-]*-/, '#')); return n.join(',') + '|' + (el.className || '').split(' ')[0]; }
  function lab(el) { return (C.label ? C.label(el) : el.textContent).replace(/\s+/g, ' ').replace(/^[🔒✅▶️🔁\s]+/, '').trim().slice(0, 60); }
  function listOf(el, s) { var k = kindOf(el); return $$(s).filter(function (x) { return vis(x) && !x.disabled && kindOf(x) === k; }); }
  document.addEventListener('click', function (e) {
    if (busy || !e.isTrusted && !e.__tnav) return;
    if (C.capture && !C.capture()) return;
    var it = C.item && e.target.closest(C.item);
    if (it && !it.closest('#tnav')) { var L = listOf(it, C.item); NAV = { keys: L.map(keyOf), labs: L.map(lab), i: L.indexOf(it), hash: location.hash }; paint(); return; }
    var pa = C.parent && e.target.closest(C.parent);
    if (pa) { var P = listOf(pa, C.parent); PAR = { keys: P.map(keyOf), i: P.indexOf(pa), hash: location.hash }; NAV = null; paint(); }
  }, true);
  function waitClick(s, cb, n) { var el = document.querySelector(s); if (el && vis(el)) { var ev = new MouseEvent('click', { bubbles: true, cancelable: true }); ev.__tnav = 1; el.dispatchEvent(ev); if (cb) cb(el); return; } if ((n || 0) > 40) { busy = false; toast('Không tìm thấy bài tiếp theo – thầy cô chọn trong danh sách nhé.'); return; } setTimeout(function () { waitClick(s, cb, (n || 0) + 1); }, 100); }
  function firstItem(cb, n) { var L = $$(C.item).filter(function (x) { return vis(x) && !x.disabled; }); if (L.length) { var ev = new MouseEvent('click', { bubbles: true, cancelable: true }); ev.__tnav = 1; L[0].dispatchEvent(ev); return cb && cb(); } if ((n || 0) > 40) { busy = false; return; } setTimeout(function () { firstItem(cb, (n || 0) + 1); }, 100); }
  function go(d) {
    if (!NAV || busy) return; var j = NAV.i + d;
    if (j >= 0 && j < NAV.keys.length) {
      busy = true; var k = NAV.keys[j];
      if (C.up) C.up(NAV.hash); else if (NAV.hash && location.hash !== NAV.hash) location.hash = NAV.hash;
      busy = false; waitClick(sel(k), function () { scrollTo(0, 0); });
      return;
    }
    if (d > 0 && PAR && PAR.i + 1 < PAR.keys.length) {
      busy = true; var pk = PAR.keys[PAR.i + 1];
      if (C.upParent) C.upParent(PAR.hash); else if (PAR.hash !== undefined && location.hash !== PAR.hash) location.hash = PAR.hash || '#';
      busy = false; waitClick(sel(pk), function () { setTimeout(function () { firstItem(function () { scrollTo(0, 0); }); }, 150); });
    }
  }
  function toast(t) { var d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;bottom:80px;transform:translateX(-50%);background:#111827;color:#fff;padding:10px 16px;border-radius:12px;z-index:99999;font:600 14px system-ui'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }
  var bar = null;
  function paint() {
    var inEx = NAV && (C.inEx ? C.inEx() : !$$(C.item).some(vis) && !(C.parent && $$(C.parent).some(vis)));
    if (!inEx) { if (bar) bar.style.display = 'none'; return; }
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'tnav';
      bar.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9999;display:flex;gap:8px;align-items:center;background:#fff;border:2px solid #c7d2fe;border-radius:999px;padding:6px 8px;box-shadow:0 6px 20px rgba(30,41,59,.18);font:600 14px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:calc(100vw - 28px)';
      document.body.appendChild(bar);
      bar.onclick = function (e) { var b = e.target.closest('button'); if (b) go(+b.dataset.d); };
    }
    var j = NAV.i, nx = NAV.labs[j + 1], hasPar = !nx && PAR && PAR.i + 1 < PAR.keys.length;
    bar.innerHTML = (j > 0 ? '<button data-d="-1" style="border:0;background:#eef2ff;color:#3730a3;border-radius:999px;padding:9px 14px;font:inherit;cursor:pointer">← Bài trước</button>' : '') +
      '<span style="color:#64748b;font-size:12px;padding:0 4px;white-space:nowrap">' + (j + 1) + '/' + NAV.keys.length + '</span>' +
      (nx ? '<button data-d="1" title="' + nx.replace(/"/g, '&quot;') + '" style="border:0;background:linear-gradient(90deg,#4f46e5,#2563eb);color:#fff;border-radius:999px;padding:9px 16px;font:inherit;cursor:pointer;max-width:56vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Bài tiếp: ' + nx.replace(/</g, '&lt;') + ' →</button>'
        : hasPar ? '<button data-d="1" style="border:0;background:linear-gradient(90deg,#059669,#0d9488);color:#fff;border-radius:999px;padding:9px 16px;font:inherit;cursor:pointer">Sang dạng tiếp theo →</button>'
          : '<span style="color:#64748b;padding:0 8px">🏁 Bài cuối</span>');
    var off = 14; if (C.avoid) { var av = document.querySelector(C.avoid); if (av && vis(av)) { var r = av.getBoundingClientRect(); if (r.top > innerHeight / 2) off = Math.max(14, innerHeight - r.top + 8); } }
    bar.style.bottom = off + 'px';
    bar.style.display = 'flex';
  }
  setInterval(paint, 400);
})();
