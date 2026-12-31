'use strict';
/* Xuất tờ giấy (HTML class "paper") ra PDF khổ A4 bằng chữ thật, không chụp ảnh: phóng to hay in ra đều nét, tìm và chép chữ được.
   Trình duyệt dàn trang, phần này đọc vị trí từng khung, đường kẻ, ảnh, từng chữ rồi ghi sang PDF bằng đúng phông Arimo (cùng cỡ chữ với Arial). */
(() => {
  const RONG = 794, K = 210 / RONG, LE = 6, CAO = (297 - 2 * LE) / K;   // px của trang web → mm trên giấy
  const PHONG = [['normal', 'arimo-400.ttf'], ['bold', 'arimo-700.ttf'], ['italic', 'arimo-400-nghieng.ttf'], ['bolditalic', 'arimo-700-nghieng.ttf']];
  const LEN = 1854 / 2048, XUONG = 434 / 2048;   // phần trên, dưới đường chân chữ của Arimo
  let thuVien = null, phong = null;
  const taiThuVien = () => window.jspdf ? Promise.resolve() : thuVien || (thuVien = new Promise((ok, loi) => { const s = document.createElement('script'); s.src = 'lib/jspdf.umd.min.js'; s.onload = ok; s.onerror = () => { thuVien = null; loi(new Error('không tải được thư viện PDF')); }; document.head.appendChild(s); }));
  const b64 = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); };
  const taiPhong = () => phong || (phong = Promise.all(PHONG.map(async ([k, f]) => { const r = await fetch('lib/font/' + f); if (!r.ok) throw new Error('không tải được phông chữ'); return [k, f, b64(await r.arrayBuffer())]; })).catch(e => { phong = null; throw e; }));
  const mau = c => { const m = String(c).match(/[\d.]+/g); return m && (m.length < 4 || +m[3] > 0) ? m.slice(0, 3).map(Number) : null; };
  const nghi = () => new Promise(r => setTimeout(r));

  // khung nào nằm vắt qua 2 trang thì đẩy cả khung xuống trang sau
  function ngatTrang(to) {
    for (const e of to.querySelectorAll('tr,.bp-luuy,.bp-tt,.bp-nho,.bp-ky,.qt-tt,.qt-ky,.qt-kq')) {
      const g = to.getBoundingClientRect().top, r = e.getBoundingClientRect(), t = r.top - g, d = r.bottom - g, tr = Math.floor(t / CAO + 1e-3);
      if (d - t >= CAO || d <= (tr + 1) * CAO + .5) continue;
      const cao = (tr + 1) * CAO - t; let x;
      if (e.tagName === 'TR') { x = document.createElement('tr'); x.innerHTML = `<td colspan="20" style="height:${cao}px;padding:0;border:0"></td>`; } else { x = document.createElement('div'); x.style.height = cao + 'px'; }
      x.dataset.dem = '1'; e.before(x);
    }
  }

  async function ve(to, prog = () => {}) {
    prog('Đang chuẩn bị…'); const [ds] = await Promise.all([taiPhong(), taiThuVien(), ...['', 'bold ', 'italic ', 'italic bold '].map(k => document.fonts.load(k + '12px Arimo', 'Ắ'))]);
    const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true });
    for (const [k, f, d] of ds) { pdf.addFileToVFS(f, d); pdf.addFont(f, 'Arimo', k); }
    const coChu = {}; for (const [k] of ds) { pdf.setFont('Arimo', k); const m = pdf.getFont().metadata; coChu[k] = c => !!m.characterToGlyph(c.codePointAt(0)); }
    const khung = document.createElement('div'); khung.style.cssText = 'position:absolute;left:0;top:0;z-index:50;background:#fff';
    const box = document.createElement('div'); box.style.cssText = `width:${RONG}px;background:#fff;font-kerning:none;font-variant-ligatures:none;text-rendering:geometricPrecision`; box.innerHTML = to.map(x => `<div>${x}</div>`).join('');
    box.querySelectorAll('.paper').forEach(p => { p.style.border = '0'; p.style.maxWidth = 'none'; p.style.padding = '18px 48px'; p.style.borderRadius = '0'; });
    khung.appendChild(box); document.body.appendChild(khung);
    const anh = {}; let soAnh = 0, dau = 1;   // dau: số trang PDF mà tờ đang vẽ bắt đầu
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
    const trang = n => { while (pdf.getNumberOfPages() < n) pdf.addPage(); pdf.setPage(n); };
    const chuNhat = (x, y, w, h, m) => { for (let t = Math.floor(y / CAO + 1e-6); w > 0 && h > 0 && t * CAO < y + h - .01; t++) { const a = Math.max(y, t * CAO), b = Math.min(y + h, (t + 1) * CAO); trang(dau + t); pdf.setFillColor(...m); pdf.rect(x * K, LE + (a - t * CAO) * K, w * K, (b - a) * K, 'F'); } };
    const datAnh = (src, ma, x, y, w, h) => { const t = Math.floor(y / CAO + 1e-3); trang(dau + t); pdf.addImage(src, 'PNG', x * K, LE + (y - t * CAO) * K, w * K, h * K, ma, 'FAST'); };

    function veTo(goc) {
      const G = goc.getBoundingClientRect(), p = goc.firstElementChild, tl = p.getBoundingClientRect().width / p.offsetWidth || 1;   // tl: tờ hơi dài được thu nhỏ cho vừa 1 trang
      const hien = [...p.querySelectorAll('*')].filter(e => !e.closest('[data-dem]') && e.getClientRects().length), CS = new Map([p, ...hien].map(e => [e, getComputedStyle(e)]));
      const o = r => [r.left - G.left, r.top - G.top, r.width, r.height];
      trang(dau);
      for (const e of hien) { const m = mau(CS.get(e).backgroundColor); if (m) chuNhat(...o(e.getBoundingClientRect()), m); }
      for (const e of hien) {
        const c = CS.get(e), gop = e.tagName === 'TD' && c.borderCollapse === 'collapse', [x, y, w, h] = o(e.getBoundingClientRect());
        for (const s of ['Top', 'Right', 'Bottom', 'Left']) {
          const d = parseFloat(c[`border${s}Width`]) * tl, m = mau(c[`border${s}Color`]); if (!d || !m || c[`border${s}Style`] === 'none') continue;
          const n = gop ? d / 2 : 0;   // bảng gộp viền: đường kẻ nằm giữa hai ô
          if (s === 'Top') chuNhat(x - n, y - n, w + 2 * n, d, m); else if (s === 'Bottom') chuNhat(x - n, y + h - d + n, w + 2 * n, d, m); else if (s === 'Left') chuNhat(x - n, y - n, d, h + 2 * n, m); else chuNhat(x + w - d + n, y - n, d, h + 2 * n, m);
        }
      }
      for (const e of hien) {
        if (e.tagName === 'IMG' && e.naturalWidth) {
          if (!anh[e.src]) { const c = canvas(e.naturalWidth, e.naturalHeight); c.getContext('2d').drawImage(e, 0, 0); anh[e.src] = [c.toDataURL('image/png'), 'a' + ++soAnh]; }
          datAnh(...anh[e.src], ...o(e.getBoundingClientRect()));
        }
        if (e.tagName === 'LI') { const c = CS.get(e), f = parseFloat(c.fontSize) * tl, [x, y] = o(e.getBoundingClientRect()), Y = y + parseFloat(c.lineHeight) * tl / 2, t = Math.floor(Y / CAO); trang(dau + t); pdf.setFillColor(...mau(c.color)); pdf.circle((x - f * .72) * K, LE + (Y - t * CAO) * K, f * .17 * K, 'F'); }
      }
      const W = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), R = document.createRange();
      for (let n; (n = W.nextNode());) {
        const c = CS.get(n.parentElement); if (!c || !n.data.trim()) continue;
        const f = parseFloat(c.fontSize) * tl, kieu = ((+c.fontWeight >= 600 ? 'bold' : '') + (c.fontStyle === 'italic' ? 'italic' : '')) || 'normal', gian = (parseFloat(c.letterSpacing) || 0) * tl, m = mau(c.color) || [0, 0, 0];
        const chu = (a, b) => {
          R.setStart(n, a); R.setEnd(n, b); const L = R.getClientRects(); if (!L.length) return;
          const kyTu = [...n.data.slice(a, b)];
          if (L.length > 1 && kyTu.length > 1) { let i = a; for (const k of kyTu) { chu(i, i + k.length); i += k.length; } return; }   // từ bị ngắt sang dòng khác
          const [x, y, w, h] = o(L[0]), s = n.data.slice(a, b).normalize('NFC'), giua = y + h / 2, t = Math.floor(giua / CAO), Y = giua + (LEN - XUONG) / 2 * f;
          if ([...s].every(coChu[kieu])) {
            trang(dau + t); pdf.setFont('Arimo', kieu); pdf.setFontSize(f * K * 72 / 25.4); pdf.setTextColor(...m);
            pdf.text(s + (n.data[b] === ' ' ? ' ' : ''), x * K, LE + (Y - t * CAO) * K, { baseline: 'alphabetic', charSpace: gian * K });
          } else {   // chữ phông không có (ô vuông, dấu tích, tên tiếng Hàn, Trung…): vẽ riêng chữ đó thật to rồi đặt vào
            const g = canvas((w + 2) * 8, f * 1.6 * 8), v = g.getContext('2d'); v.scale(8, 8); v.fillStyle = c.color; v.font = `${c.fontStyle} ${c.fontWeight} ${f}px Arimo, sans-serif`; v.fillText(s, 1, f * 1.15);
            datAnh(g.toDataURL('image/png'), 'a' + ++soAnh, x - 1, Y - f * 1.15, g.width / 8, g.height / 8);
          }
        };
        for (const k of n.data.matchAll(/[^\s\u00a0]+/g)) chu(k.index, k.index + k[0].length);
      }
      dau = pdf.getNumberOfPages() + 1;
    }
    try {
      await Promise.all([...box.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
      // tờ dài hơn 1 trang một chút thì thu nhỏ cho vừa 1 trang A4 (giãn cách co lại trước, rồi mới thu chữ)
      const MAX = 1070; [...box.children].forEach(d => { const p = d.firstElementChild; let c = p.offsetHeight; if (c > MAX) p.classList.add('gon'); c = p.offsetHeight; if (c > MAX) { let w = RONG; while (w < 1050 && p.offsetHeight * RONG / w > MAX) { w += 8; p.style.width = `${w}px`; } if (p.offsetHeight * RONG / w > MAX) { p.style.width = ''; return; } d.style.cssText = `height:${MAX}px;overflow:hidden`; p.style.transformOrigin = '0 0'; p.style.transform = `scale(${RONG / w})`; } });
      const T = [...box.children];
      for (let i = 0; i < T.length; i++) { prog(`Đang tạo PDF ${i + 1}/${T.length}…`); await nghi(); if (T[i].offsetHeight > CAO) ngatTrang(T[i]); veTo(T[i]); }
      return pdf.output('blob');
    } finally { khung.remove(); prog(''); }
  }
  window.VePdf = { ve };
})();
