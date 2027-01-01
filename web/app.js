{
/* ============================================================ tiện ích */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Đọc số kiểu Việt lẫn kiểu Anh: 25.000.000 | 25,000,000 | 25.000.000,00 | 25,000,000.00 | 4,5 | 4.5
// docSo: có chữ mà không ra số (85k, 2 lần) thì trả NaN; num: như vậy thì coi là 0
const docSo = v => {
  if (v === '' || v == null) return 0; if (typeof v === 'number') return v;
  let s = String(v).replace(/\s/g, '').replace(/(đ|vnd|vnđ|%)$/i, '').replace(/^\+/, '').replace(/^\u2212/, '-');
  const cuoi = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  if (cuoi >= 0) {
    const dau = s[cuoi], khac = dau === '.' ? ',' : '.', le = s.slice(cuoi + 1);
    // dấu cuối là dấu thập phân khi: có cả 2 loại dấu, hoặc chỉ 1 dấu mà sau nó không đúng 3 chữ số (hay phần nguyên là 0)
    const thapPhan = s.includes(khac) ? s.split(dau).length === 2 : s.split(dau).length === 2 && (le.length !== 3 || /^-?0?$/.test(s.slice(0, cuoi)));
    s = thapPhan ? s.slice(0, cuoi).replace(/[.,]/g, '') + '.' + le : s.replace(/[.,]/g, '');
  }
  return s === '' && String(v).trim() ? NaN : +s;
};
const num = v => docSo(v) || 0;
const money = v => Math.round(+v || 0).toLocaleString('vi-VN');
const pct = v => (Math.round((+v || 0) * 1000) / 10).toLocaleString('vi-VN') + '%';
const fd = s => s ? HP.fmtD(typeof s === 'number' ? s : HP.toN(s)) : '';
const fm = s => fd(s).slice(3);
const clone = o => JSON.parse(JSON.stringify(o ?? null));
const safe = s => String(s).replace(/[^A-Za-z0-9_\-.~:@+]/g, '_').replace(/^\.+$/, '_');
const todayS = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const boDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9 .\-]/g, ' ').replace(/ +/g, ' ').trim();   // chữ dùng cho tên file
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const KY = [1, 3, 6, 12];
const toast = (t, ms = 2800) => { const e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', ms); };
// kiem(body) trả về câu báo lỗi thì hộp thoại không đóng (chặn lưu khi thiếu thông tin)
const ask = (title, bodyHTML, ok = 'Đồng ý', read, kiem) => new Promise(res => {
  const d = $('#dlg'); $('#dlgT').textContent = title; $('#dlgB').innerHTML = bodyHTML; $('#dlgOk').textContent = ok; $('#dlgOk').hidden = !ok; $('#dlgNo').textContent = ok ? 'Hủy' : 'Đóng';
  d.onclose = () => { const yes = d.returnValue === 'yes'; res(yes ? (read ? read($('#dlgB')) : true) : false); }; d.returnValue = ''; $('#dlgNo').onclick = () => d.close('no');
  $('#dlgOk').onclick = !kiem ? null : e => { const loi = kiem($('#dlgB')); if (!loi) return; e.preventDefault(); let m = $('#dlgLoi'); if (!m) { m = document.createElement('p'); m.id = 'dlgLoi'; m.className = 'warn'; m.setAttribute('role', 'alert'); $('#dlgB').append(m); } m.textContent = loi; m.scrollIntoView({ block: 'nearest' }); };
  d.showModal();
  if (ask.after) { ask.after($('#dlgB')); ask.after = null; }
});
/* Ô số gõ sai (85k, 600 nghìn) hoặc số âm ở ô chỉ nhận số dương: báo ngay, trả ô về giá trị cũ, chặn luôn cú bấm nút gây ra lần lưu đó */
const KHONG_AM = '[data-ta],[data-ps]:not([data-f=adjCP]):not([data-f=ptt]):not([data-f=hl]),[data-t=money],[data-t=pct],[data-nh],[data-hf=tienCoc],#cTien,#tvB,#dS,#dG';
const soCu = new WeakMap(); let chanBam = 0;
addEventListener('focusin', e => { if (e.target.matches && e.target.matches('input.n')) soCu.set(e.target, e.target.value); }, true);
addEventListener('change', e => {
  const o = e.target; if (!o.matches || !o.matches('input.n')) return;
  const n = docSo(o.value), loi = isNaN(n) ? `"${o.value.trim()}" không phải số. Chỉ gõ số, VD 85.000` : n < 0 && o.matches(KHONG_AM) ? 'Ô này không nhận số âm' : '';
  if (!loi) { soCu.set(o, o.value); return; }
  e.stopImmediatePropagation(); o.value = soCu.has(o) ? soCu.get(o) : o.defaultValue; toast(`${loi}. Đã trả về giá trị cũ, chưa lưu gì`, 6000);
  clearTimeout(chanBam); chanBam = setTimeout(() => { chanBam = 0; }, 800);
}, true);
addEventListener('click', e => { if (!chanBam || !e.target.closest || !e.target.closest('button')) return; clearTimeout(chanBam); chanBam = 0; if (e.target.closest('#dlgNo')) return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
/* Sửa chồng nhau: bản nháp giữ bản gốc lúc mở. Khi lưu chỉ ghi các ô mình đã đổi lên bản mới nhất, không kéo các ô khác về số cũ */
const phang = v => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) ? '' : JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().filter(y => x[y] !== undefined).map(y => [y, x[y]])) : x);
const oDoi = (goc, moi) => [...new Set([...Object.keys(goc || {}), ...Object.keys(moi || {})])].filter(k => k[0] !== '_' && phang((goc || {})[k]) !== phang((moi || {})[k]));
function ghepSua(goc, moi, nay) {   // dung: ô cả hai bên cùng đổi, khác nhau
  const doi = oDoi(goc, moi), d = clone(nay), dung = doi.filter(k => phang(nay[k]) !== phang(goc[k]) && phang(nay[k]) !== phang(moi[k]));
  doi.forEach(k => { if (moi[k] === undefined) delete d[k]; else d[k] = clone(moi[k]); }); delete d._id; return { d, doi, dung };
}
const hoiDe = (ten, L) => ask('Người khác vừa sửa cùng chỗ', `<p>Trong lúc bạn đang sửa <b>${esc(ten)}</b>, người khác đã lưu số khác ở: <b>${esc(L.join(', '))}</b>.</p><p>Lưu tiếp thì lấy theo bản của bạn. Bấm Hủy để xem lại.</p>`, 'Lưu theo bản của tôi');
// nháp chưa lưu: hỏi trước khi rời. Trả về 'luu', 'bo' hoặc '' (ở lại)
async function hoiNhap(chu) { ask.after = () => { $('#dlgNo').textContent = 'Bỏ thay đổi'; }; const ok = await ask('Chưa lưu thay đổi', `<p>${chu} có thay đổi chưa lưu.</p>`, 'Lưu'); return ok ? 'luu' : $('#dlg').returnValue === 'no' ? 'bo' : ''; }
// nút đang được nhấn: gõ xong 1 ô rồi bấm nút ngay thì trang vẽ lại giữa chừng, phải bấm hộ vào nút mới
let nutNhan = null;
addEventListener('pointerdown', e => { nutNhan = e.target.closest && e.target.closest('button'); }, true); addEventListener('pointerup', () => { nutNhan = null; }, true);
const bamHo = () => { const n = nutNhan && nutNhan.id; nutNhan = null; if (n) addEventListener('pointerup', e => { const m = e.target.closest('button'); if (m && m.id === n) m.click(); }, { once: true }); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const optList = (arr, val, blank = true) => (blank ? '<option value=""></option>' : '') + arr.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(t)}</option>`; }).join('');
const empty = (t, sub = '') => `<div class="card" style="text-align:center;padding:36px 18px"><b>${t}</b>${sub ? `<p class="muted" style="margin:6px 0 0">${sub}</p>` : ''}</div>`;
const ph = (title, sub, actions = '') => `<div class="ph"><div class="t"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${actions ? `<div class="bar">${actions}</div>` : ''}</div>`;

/* ============================================================ trạng thái & dữ liệu */
const COLS = ['hs', 'lichsu', 'kythu', 'kyhs', 'sothu', 'tienan', 'phatsinh', 'dongphuc', 'khoaso', 'tuvan', 'quyettoan'];
// SALE: chỉ có trang Biểu phí nhập học (trang sale.html, hoặc tài khoản vai trò Tuyển sinh trên máy chủ)
const SALE = !!window.BAN_SALE || (window.PHIEN || {}).vaiTro === 'tuyen_sinh', KHOA_CS = window.BAN_SALE ? 'hp_coso_sale' : 'hp_coso';
const S = { coSo: 'FLC', cfg: undefined, loaded: {}, q: '', f: {}, ky: null, sel: null, tab: {}, imp: null, tv: {}, cfgDraft: null, busy: false };
COLS.forEach(c => S[c] = {});
let db = null, dl = null, unsubs = [], ver = 0, cache = {}, dirty = false;
try { const c = localStorage.getItem(KHOA_CS); if (c) S.coSo = c; } catch (e) {}

/* Ô cài đặt thêm từ 24/12/2026: cơ sở đã có cài đặt cũ thì điền sẵn theo quy tắc mục 2.1, trường sửa lại trong Cài đặt */
// tên ưu đãi nói rõ là miễn / tặng / giảm 1 khoản nhập học thì trừ vào khoản đó, không trừ vào học phí
function doanKhoan(ten) { const t = norm(ten); if (!/^(mien|tang|giam|uu dai|free)\b/.test(t) || /hoc phi/.test(t)) return ''; return /ghi danh|dang ky/.test(t) ? 'phiGhiDanh' : /\bcoc\b/.test(t) ? 'phiCoc' : /dong phuc/.test(t) ? 'phiDongPhuc' : /hoc thu|trai nghiem/.test(t) ? 'phiHocThu' : ''; }
/* 21 khoản thu xuất MISA, thứ tự cố định: [tên, ĐVT, TK Có, có thuế GTGT]. TK theo yêu cầu của nhà trường 25/12/2026; trống = nhà trường chưa cho số */
const DV_MISA = [['HP theo ngày', 'Ngày', '33871'], ['HP tháng', 'Tháng', '33871'], ['HP tháng (giai đoạn 2)', 'Tháng', '33871'], ['Bán trú', 'Ngày', '33872', 'co'], ['Xe buýt', 'Tháng', ''], ['PTT năm', 'Năm', '51131'], ['Học liệu năm', 'Năm', '51131'], ['Trông muộn 17h30–17h59', 'Lần', '51133', 'co'], ['Trông muộn 18h00–18h14', 'Lần', '51133', 'co'], ['Trông muộn 18h15–18h29', 'Lần', '51133', 'co'], ['Trông muộn 18h30–19h29', 'Lần', '51133', 'co'], ['Nộp muộn', 'Ngày', '711'], ['Phí khác', '', ''], ['PTT theo tháng', 'Tháng', '51131'], ['Học liệu theo tháng', 'Tháng', '51131'], ['Trông muộn 19h30–20h29', 'Lần', '51133', 'co'], ['Phí đăng ký (ghi danh)', 'Lần', ''], ['Học trải nghiệm', 'Tuần', ''], ['Set đồng phục nhập học', 'Set', '51134', 'co'], ['CLB thứ 7', 'Kỳ', '51135'], ['Phí đặt cọc (bé mất cọc)', 'Lần', '51131']];
function boSungCfg(c) {
  const km = S.coSo === 'KM', cs = (c.coSo = c.coSo || {})[S.coSo] = (c.coSo || {})[S.coSo] || {};
  const dien = (o, d) => { for (const k in d) if (o[k] === undefined) o[k] = d[k]; };
  dien(cs, { hpMoi: km ? 5500000 : 10500000, hpMoi5: km ? 0 : 12000000, dgNgay5: km ? 0 : 550000, phiGhiDanh: km ? 3000000 : 5000000, phiCoc: km ? 3000000 : 5000000, phiDongPhuc: km ? 1200000 : 2800000, phiHocThu: km ? 2100000 : 3500000 });
  dien(c, { PhiThe: 'Thẻ Visa, Master, JCB, UPI phát hành tại Việt Nam: 1,4%\nThẻ ngân hàng có vốn nước ngoài tại Việt Nam: 2,8%\nThẻ ATM: 0,6%' });
  dien(c, { phiPS: [] }); dien(c, HP.HOAN_HP_CFG); if (!c.M_TKNo) c.M_TKNo = '131';
  dien(c, { M_TKHH: '51134', M_VAT: 10, M_ThueKhong: 'KCT', M_TKThue: '33311' }); if (!c.M_TKHH) c.M_TKHH = '51134';
  const dv = c.misaDV = c.misaDV || [];
  DV_MISA.forEach(([ten, dvt, tk, thue], i) => { if (!dv[i]) dv[i] = { stt: i + 1, ten, ma: '', hd: ten.replace(/ \(bé mất cọc\)$/, ''), dvt }; dien(dv[i], { tk, thue: thue || '' }); });
  if (dv[20].tk === '') dv[20].tk = '51131';   // trường chốt 28/12/2026, cài đặt lưu trước đó còn để trống
  (c.dmUuDai || []).forEach(u => dien(u, { khoan: doanKhoan(u.ten) }));
  (c.chinhSach || []).forEach(r => dien(r, { pv: r.ma === 'HIENHANH' ? '' : 'chon' }));
  return c;
}
const base = () => `cs/${S.coSo}`;
function subscribe() {
  unsubs.forEach(u => u()); unsubs = []; S.loaded = {}; S.cfg = undefined; COLS.forEach(c => S[c] = {}); S.ky = null; inval(); render();
  if (!db) return;
  const timer = setTimeout(() => { if (S.cfg === undefined) { S.netSlow = true; render(); } }, 10000);
  unsubs.push(db.doc(`cfg/${S.coSo}`).onSnapshot(s => {
    if (!s.metadata.fromCache || s.exists) { clearTimeout(timer); S.netSlow = false; }
    S.cfg = s.exists ? boSungCfg(clone(s.data())) : (s.metadata.fromCache ? undefined : null);
    inval(); render();
  }, e => { clearTimeout(timer); S.err = e.message; render(); }));
  for (const n of COLS) {
    unsubs.push(db.collection(`${base()}/${n}`).onSnapshot(s => {
      const o = {}; s.docs.forEach(d => { o[d.id] = Object.assign({ _id: d.id }, d.data()); }); S[n] = o;
      if (!s.metadata.fromCache) S.loaded[n] = true;
      inval(); soon();
    }, e => { S.err = e.message; render(); }));
  }
}
function inval() { ver++; }
let soonT = 0;
function soon() { clearTimeout(soonT); soonT = setTimeout(() => render(), 120); }
async function put(path, data) {
  try { await db.doc(path).set(data); return true; }
  catch (e) { toast(e.code === 'quota_exceeded' ? 'Dữ liệu đã đầy, không lưu được' : 'Không lưu được: ' + (e.message || e.code), 5000); return false; }
}
async function del(path) { try { await db.doc(path).delete(); return true; } catch (e) { toast('Không xóa được: ' + (e.message || e.code)); return false; } }

/* ---------- kỳ thu ---------- */
const kyList = () => Object.values(S.kythu).sort((a, b) => String(a.dau).localeCompare(String(b.dau)));
const kyById = id => S.kythu[id];
function curKy() {
  const L = kyList(); if (!L.length) return null;
  if (S.ky && S.kythu[S.ky]) return S.kythu[S.ky];
  const d = L.filter(k => k.trangThai !== 'chot'); return d[0] || L[L.length - 1];
}
const kyOpts = (val, extra = []) => optList([...extra, ...kyList().slice().reverse().map(k => [k._id, `${k.ten}${k.trangThai === 'chot' ? ' (đã chốt)' : ''}`])], val, false);
// hồ sơ anh/chị/em đi kèm ưu đãi: bé chuyển sang cơ sở khác vẫn học trong trường nên tính ngày ra trường như cũ
const traBe = ma => { const a = hsByMa(ma), q = a && qtChot(a.ma); return q && q.loai === 'chuyen' ? { ...a, raTruong: (q.truoc || {}).raTruong || '', nghiDuKien: '' } : a; };
const ctxBe = ky => HP.ctx(S.cfg, S.coSo, ky, traBe);
function kyCtx(K) { return ctxBe({ ten: K.ten, dau: K.dau, cuoi: K.cuoi, id: K._id, truocTu: K.truocTu, truocDen: K.truocDen, loai: K.loai }); }
const kyQuy = () => kyList().filter(k => k.loai !== 'thang');
/* Gói đóng của bé trong 1 kỳ: K.chonKy[mã] do kế toán chọn khi phụ huynh trả lời ('PA' = gửi cả 3 phương án), không có thì theo gói đăng ký h.ky.
   Chưa đăng ký, chưa chọn: biểu phí hiện 3 phương án 3/6/12 tháng, công nợ tạm tính theo 3 tháng. */
const chonCua = (K, h) => (K.chonKy || {})[h.ma] || (num(h.ky) ? '' : HP.ngayNghi(h) && HP.toS(HP.ngayNghi(h)) <= K.cuoi ? 3 : 'PA');   // bé sắp nghỉ thì không gửi 3 phương án
const boKyRieng = h => ({ dongTu: '', dongDen: '', dongGoi: '', ...(h.nghiDuKien && h.nghiDuKien === h.dongDen ? { nghiDuKien: '' } : {}) });
const goiCua = (K, h) => { const c = chonCua(K, h); return c === 'PA' ? 3 : num(c) || num(h.ky); };
/* Kỳ đóng khác 1/3/6/12 tháng: phụ huynh đóng 1 lần đến hết 1 tháng tự chọn (VD đến 31/07/2027 = 4 tháng). Ghi vào hồ sơ: dongTu, dongDen, dongGoi. */
const coKyRieng = h => !!h.dongDen && h.dongDen >= todayS();   // còn hiệu lực hoặc sắp tới
const soRieng = h => HP.monthsBetween(HP.toN(h.dongTu), HP.toN(h.dongDen)) + 1;
const coGoi = h => num(h.ky) || coKyRieng(h);
const tenGoi = (h, chua = 'chưa đăng ký gói') => coKyRieng(h) ? `${soRieng(h)} tháng (${fd(h.dongTu)} – ${fd(h.dongDen)})` : num(h.ky) ? num(h.ky) + ' tháng' : chua;
async function hoiKyRieng(h, tu) {   // tu = ngày bắt đầu đóng (số ngày). Trả về {dongTu, dongDen, dongGoi} hoặc false
  const g = h.raTruong ? HP.toN(h.raTruong) : HP.raMacDinh(h), max = Array.from({ length: 24 }, (_, i) => HP.eom(tu, i)), co = max.map(HP.toS), chon = co.includes(h.dongDen) ? h.dongDen : g && co.includes(HP.toS(HP.eom(g))) ? HP.toS(HP.eom(g)) : co[3];
  return ask('Kỳ đóng khác', `<p><b>${esc(h.ten || "Bé")}</b> đóng học phí 1 lần từ <b>${fd(tu)}</b> đến hết tháng phụ huynh chọn.</p>
    <label class="f"><span>Đóng đến hết ngày</span><select id="krDen">${optList(co.map((d, i) => [d, `${fd(d)} – ${i + 1} tháng${g && HP.toN(d) === HP.eom(g) ? ' (tháng ra trường)' : ''}`]), chon, false)}</select></label>
    <label class="f" style="margin-top:10px"><span>Ưu đãi tính như gói</span><select id="krGoi">${optList([['', 'Tự xếp theo số tháng'], ['3', 'Gói 3 tháng'], ['6', 'Gói 6 tháng'], ['12', 'Gói 12 tháng']], h.dongGoi || '', false)}</select></label>
    ${h.ma ? `<label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="krNghi" style="width:auto" ${h.nghiDuKien && h.nghiDuKien === h.dongDen ? 'checked' : ''}> <b>Bé nghỉ học hẳn sau ngày này</b> (bán trú, xe buýt cũng chỉ thu đến ngày này)</label>` : ''}
    <p class="note" id="krNote"></p>`, 'Chọn kỳ này', b => { const den = b.querySelector('#krDen').value, n = b.querySelector('#krNghi'); return { dongTu: HP.toS(tu), dongDen: den, dongGoi: b.querySelector('#krGoi').value, ...(n ? { nghiDuKien: n.checked ? den : h.nghiDuKien === h.dongDen ? '' : h.nghiDuKien || '' } : {}) }; });
}
// ask() dựng hộp xong mới gắn được ghi chú tự đổi theo lựa chọn
function ghiChuKyRieng(h, tu) { ask.after = b => { const o = k => b.querySelector(k), g = h.raTruong ? HP.toN(h.raTruong) : HP.raMacDinh(h), ve = () => { const den = HP.toN(o('#krDen').value), n = HP.monthsBetween(tu, den) + 1, k = o('#krGoi').value || HP.goiTheoThang(n);
  o('#krNote').textContent = `${n} tháng, xét ưu đãi như gói ${k} tháng.${g && den > g ? h.raTruong ? ` Hồ sơ ghi ngày ra trường ${fd(g)} nên chỉ thu đến ngày đó; sửa ngày ra trường trước nếu bé học tiếp.` : ` Bé học thêm sau ${fd(g)}: ngày ra trường tự dời đến ${fd(den)}, phát triển trường và học liệu các tháng học thêm thu theo tháng.` : ''} ${(o('#krNghi') || {}).checked ? `Học phí, bán trú, xe buýt chỉ thu đến ${fd(den)}, khi bé nghỉ thì làm quyết toán.` : 'Bán trú, xe buýt vẫn thu theo quý.'}`; }; o('#krDen').onchange = o('#krGoi').onchange = ve; if (o('#krNghi')) o('#krNghi').onchange = ve; ve(); }; }
const chonKyRieng = (h, tu) => { ghiChuKyRieng(h, tu); return hoiKyRieng(h, tu); };
async function datKyRieng(K, h, v) {   // từ trang Biểu phí: áp dụng ngay cho kỳ đang mở
  const r = await chonKyRieng(h, HP.toN(v.hpTu)); if (!r) return;
  const d = clone(K); delete d._id; if (d.chonKy && d.chonKy[h.ma] !== undefined) { delete d.chonKy[h.ma]; if (!(await put(`${base()}/kythu/${K._id}`, d))) return; }
  if (await patchHS(h.ma, r)) { S.draft = null; toast(`${h.ten} đóng đến ${fd(r.dongDen)}`); render(true); }
}
async function datGoi(K, ma, v) {
  const d = clone(K); delete d._id; d.chonKy = d.chonKy || {}; const h = hsByMa(ma) || {}, cu = (calc().per[K._id] || {})[ma] || {};
  if ((cu.hetGoi || []).includes(v)) return toast(`Bé tốt nghiệp ${fd(cu.totNghiep)}, không thu đủ gói ${v} tháng`, 6000);
  if (cu.kyRieng) { if (!(await patchHS(ma, boKyRieng(h)))) return; S.draft = null; }   // đổi sang gói thường thì bỏ kỳ đóng khác
  if (v === '' || String(v) === String(num(h.ky) || 'PA')) delete d.chonKy[ma]; else d.chonKy[ma] = v;
  if (await put(`${base()}/kythu/${K._id}`, d)) toast(v === 'PA' ? 'Biểu phí của bé hiện 3 phương án' : `Kỳ này ${h.ten || ma} đóng ${v || h.ky} tháng`);
}

/* ---------- học sinh ---------- */
const allHS = () => Object.values(S.hs).sort((a, b) => String(a.ma).localeCompare(String(b.ma)));
const hsByMa = ma => S.hs[safe(ma)] || Object.values(S.hs).find(h => h.ma === ma);
const studentName = ma => (hsByMa(ma) || {}).ten || '';
const lopList = () => [...new Set(allHS().map(h => h.lop).filter(Boolean))].sort();
const tenChon = h => `${h.ma} – ${h.ten}${h.lop ? ' (' + h.lop + ')' : ''}`;
const hsOptions = (val, L = allHS()) => optList(L.map(h => [h.ma, tenChon(h)]), val);
/* Ô chọn học sinh (select có data-hs): gõ tên không cần dấu, mã hoặc lớp rồi chọn trong gợi ý. Danh sách thật vẫn là select, chỉ được ẩn đi. */
function timHS(sel) {
  sel.dataset.hs = 'ok'; sel.classList.add('hs-an'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
  const w = document.createElement('span'), o = document.createElement('input'), G = document.createElement('span'); w.className = 'tim-hs'; G.className = 'goi-y'; G.hidden = true; G.setAttribute('role', 'listbox');
  Object.assign(o, { type: 'text', autocomplete: 'off', placeholder: 'Gõ tên bé, mã hoặc lớp', disabled: sel.disabled }); o.setAttribute('role', 'combobox'); o.setAttribute('aria-expanded', 'false'); o.setAttribute('aria-label', sel.getAttribute('aria-label') || 'Học sinh');
  w.append(o, G); sel.before(w);
  const DS = [...sel.options].filter(x => x.value).map(x => ({ v: x.value, t: x.text, n: ' ' + norm(x.text) })), chu = () => (sel.selectedOptions[0] || {}).text || '';
  let L = [], i = 0, go = false;
  const dong = () => { G.hidden = true; o.setAttribute('aria-expanded', 'false'); removeEventListener('scroll', cuon, true); }, cuon = e => { if (e.target !== G) dong(); };
  const khop = () => { const T = go ? norm(o.value).split(' ').filter(Boolean) : []; const K = DS.filter(x => T.every(t => x.n.includes(t))), dau = x => T.every(t => x.n.includes(' ' + t)); return K.filter(dau).concat(K.filter(x => !dau(x))); };
  const to = () => { [...G.children].forEach((e, j) => e.classList.toggle('on', j === i)); const e = G.children[i]; if (e) e.scrollIntoView({ block: 'nearest' }); };
  const mo = () => {
    L = khop(); i = 0; const q = o.getBoundingClientRect(), duoi = innerHeight - q.bottom;
    G.innerHTML = L.slice(0, 40).map((x, j) => `<span role="option" data-j="${j}">${esc(x.t)}</span>`).join('') + (L.length > 40 ? `<i>còn ${L.length - 40} bé, gõ thêm để lọc</i>` : L.length ? '' : '<i>Không có bé nào khớp</i>');
    G.style.cssText = `left:${q.left}px;width:${Math.max(q.width, 260)}px;${duoi < 240 && q.top > duoi ? `bottom:${innerHeight - q.top + 2}px;max-height:${Math.min(320, q.top - 8)}px` : `top:${q.bottom + 2}px;max-height:${Math.min(320, duoi - 8)}px`}`;
    G.hidden = false; o.setAttribute('aria-expanded', 'true'); addEventListener('scroll', cuon, true); to();
  };
  const chon = v => { go = false; dong(); if (sel.value !== v) { sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); } o.value = chu(); };
  sel.addEventListener('change', () => { o.value = chu(); }); o.value = chu();
  o.onfocus = () => o.select(); o.onclick = () => { if (G.hidden) mo(); }; o.oninput = () => { go = true; mo(); };
  o.onkeydown = e => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (G.hidden) return mo(); i = Math.max(0, Math.min(Math.min(L.length, 40) - 1, i + (e.key === 'ArrowDown' ? 1 : -1))); to(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (!G.hidden && L[i]) chon(L[i].v); }
    else if (e.key === 'Escape' && !G.hidden) { e.preventDefault(); e.stopPropagation(); go = false; o.value = chu(); dong(); }
  };
  G.onmousedown = e => { e.preventDefault(); const x = e.target.closest('[data-j]'); if (x) chon(L[+x.dataset.j].v); }; G.onclick = e => e.preventDefault();
  // rời ô khi chưa chọn: xóa trắng thì bỏ chọn, chỉ còn đúng 1 bé khớp thì lấy bé đó, còn lại trả về bé đang chọn
  o.onblur = () => { if (go) { const K = o.value.trim() ? khop() : []; if (!o.value.trim()) return chon(''); if (K.length === 1) return chon(K[0].v); go = false; } o.value = chu(); dong(); };
}
new MutationObserver(() => document.querySelectorAll('select[data-hs=""]').forEach(timHS)).observe(document.body, { childList: true, subtree: true });
// ô "Tìm bé…" của các trang: lọc ngay khi gõ, không phải bấm Enter
function timNgay(id) {
  const o = $(id); let t; if (!o) return;
  const loc = () => { if (!o.isConnected) return; const p = o.selectionStart, y = scrollY; o.onchange = null; render(true); const n = $(id); if (n) { n.focus({ preventScroll: true }); n.setSelectionRange(p, p); } scrollTo(0, y); };
  const hen = () => { clearTimeout(t); t = setTimeout(loc, 250); };
  o.oninput = e => { S.q = o.value; clearTimeout(t); if (!e.isComposing) hen(); }; o.addEventListener('compositionend', () => { S.q = o.value; hen(); });
  o.onchange = () => { clearTimeout(t); S.q = o.value; render(true); };
}
function filterHS(list, q, f = {}) {
  const nq = norm(q);
  return list.filter(h => {
    if (nq && !norm(`${h.ma} ${h.ten} ${h.lop} ${h.tenKH} ${h.sdt}`).includes(nq)) return false;
    if (f.lop && h.lop !== f.lop) return false;
    if (f.tt && (h.trangThai || '') !== f.tt) return false;
    return true;
  });
}
// ngày đã đóng HP đến khi bắt đầu dùng phần mềm
const legacyDen = ma => Math.max(0, ...Object.values(S.lichsu).filter(x => x.ma === ma).map(x => HP.toN(x.den)));
const hpDenDau = h => h.hpDenDau ? HP.toN(h.hpDenDau) : legacyDen(h.ma);
// ngày ngay trước kỳ thu đầu tiên trên phần mềm (mốc của số dư ban đầu); chưa có kỳ nào thì là trước quý sắp thu
const soDuNgay = () => { const Q = kyQuy()[0]; if (Q) return HP.toS(HP.toN(Q.dau) - 1); const [y, m] = HP.ymd(HP.toN(todayS()) + 31); return HP.toS(HP.mk(y, m - (m - 1) % 3, 1) - 1); };
/* Số dư ban đầu âm có 2 loại: học phí đóng trước (KHÔNG trừ vào tiền ăn, đồng phục, trông muộn…) và tiền nộp thừa (trừ vào kỳ tới).
   Kế toán chưa chọn thì tự nhận: từ khoảng 1 tháng học phí trở lên là học phí đóng trước. */
const laHPTruoc = h => num(h.soDuDau) < 0 && (h.soDuLa ? h.soDuLa === 'hp' : -num(h.soDuDau) >= 0.7 * (num(h.hpCoDinh) || num(h.hpGoc) || 5000000));
const soDuMo = h => laHPTruoc(h) ? 0 : num(h.soDuDau);
// số tiền học phí đóng trước tương đương đóng đủ đến ngày nào (gợi ý, kế toán xác nhận)
function uocHPDen(h) {
  let con = -num(h.soDuDau), den = 0; if (!(num(h.hpGoc) || num(h.hpCoDinh))) return 0;
  for (const m of HP.roadmap(ctxBe(), h, HP.toN(soDuNgay()) + 1, 24, num(h.ky) || 3)) { if (con < m.fee * 0.95) break; con -= m.fee; den = HP.eom(m.E); }
  return den;
}

/* ---------- tính toán ---------- */
function normSothu() {
  const byTen = {}; kyList().forEach(k => byTen[k.ten] = k._id);
  return Object.values(S.sothu).map(x => x.kyId ? x : Object.assign({}, x, { kyId: byTen[x.kyTen] || 'DAU' }));
}
function frozen(K, ma) { return S.kyhs[`${K._id}__${safe(ma)}`]; }
const TRU_COC = 'Trừ vào đặt cọc';
const qtCua = ma => S.quyettoan[safe(ma)], qtChot = ma => { const p = qtCua(ma); return p && p.trangThai === 'chot' && p.kq ? p : null; };
function calc() {
  if (cache.v === ver) return cache;
  const cfg = S.cfg; if (!cfg) return {};
  const tienan = {}; Object.values(S.tienan).forEach(t => tienan[t.ma] = t.months || {});
  const sothu = normSothu();
  const hs = allHS();
  const kys = kyList();
  const per = {};   // per[kyId][ma] = bill view
  const paid = {};  // paidTo đang chạy
  hs.forEach(h => paid[h.ma] = hpDenDau(h));
  const nhXong = {};  // bé đã được tính các khoản nộp 1 lần khi nhập học ở kỳ trước
  const cpDa = {};  // cpDa[ma] = {tháng: số ngày nghỉ có phép đã hoàn}: ngày nhập muộn được hoàn bù đúng 1 lần
  const ghiCp = (ma, v) => { const o = cpDa[ma] = cpDa[ma] || {}; for (const k in v.cpThang || {}) o[k] = num(o[k]) + num(v.cpThang[k]); };
  const bt = {};    // bt[ma] = lần thu bán trú gần nhất {tu, den, btDays}: kỳ sau hoàn đúng các tháng đó
  const ghiBt = (K, ma, v) => { if (v.btKyTu) bt[ma] = { tu: v.btKyTu, den: v.btKyDen, btDays: num(v.btDays) }; else if (K.loai !== 'thang') bt[ma] = { tu: K.dau, den: K.cuoi, btDays: num(v.btDays) }; };
  const giaBT = {};   // giaBT[ma] = {tháng: đơn giá bán trú trên biểu phí đã thu tháng đó}: hoàn ngày nghỉ theo giá này
  const ghiGia = (K, ma, v) => { if (!num(v.btDays)) return; const o = giaBT[ma] = giaBT[ma] || {}; for (let t = HP.som(HP.toN(v.btKyTu || K.dau)); t <= HP.toN(v.btKyDen || K.cuoi); t = HP.som(t, 1)) o[HP.toS(t).slice(0, 7)] = num(v.banTru) / num(v.btDays); };
  for (const K of kys) {
    const C = kyCtx(K); const isChot = K.trangThai === 'chot';
    const data = { sothu, tienan, phatsinh: Object.values(S.phatsinh), dongphuc: Object.values(S.dongphuc) };
    const m = per[K._id] = {};
    const kt = K.loai === 'thang' ? null : kys.find(k => k.loai !== 'thang' && k.dau === K.truocTu && k.cuoi === K.truocDen);
    for (const h of hs) {
      const qt = qtChot(h.ma), fz = isChot || qt ? frozen(K, h.ma) : null;
      if (qt && !fz) continue;   // đã quyết toán: không vào kỳ nào nữa
      // bé nhập học trong kỳ nhưng sau khi kỳ đã chốt: vẫn tính, chờ "Chốt bổ sung" (nếu không sẽ sót tiền)
      const boSung = isChot && !fz && h.trangThai === 'Đang học' && ((h.nhapHoc >= K.dau && h.nhapHoc <= K.cuoi) || (h.chuyenDen >= K.dau && h.chuyenDen <= K.cuoi));
      if (fz || (isChot && !boSung)) {
        if (fz) { ghiBt(K, h.ma, fz); ghiGia(K, h.ma, fz); ghiCp(h.ma, fz); if ((fz.nh || []).length) nhXong[h.ma] = true; m[h.ma] = Object.assign({ frozen: true }, fz); if (fz.hpDen) paid[h.ma] = Math.max(paid[h.ma], HP.toN(fz.hpDen)); }
        else if (K.loai !== 'thang') { if (h.blTu || h.busTu) ghiBt(K, h.ma, {}); else delete bt[h.ma]; }
        continue;
      }
      try {
        let truoc = null;
        if (kt) {
          const t = per[kt._id][h.ma];
          if (t) truoc = { btDays: num(t.btDays), bus: num(t.bus), busThang: t.busThang ?? (num(t.bus) ? HP.monthsBetween(HP.toN(kt.dau), HP.toN(kt.cuoi)) + 1 : 0) };
          else if (h.blTu || h.busTu) truoc = { btDays: 0, bus: 0, busThang: 0 };   // kỳ trước không thu bé này đồng nào
        }
        const p = bt[h.ma];
        if (p && (C.thang || p.den >= (K.truocTu || ''))) truoc = Object.assign(truoc || {}, p);
        const rieng = !(K.chonKy || {})[h.ma] && HP.kyRieng(C, h, Math.max(C.dau, paid[h.ma] + 1, HP.batDauHP(h)));   // kỳ đóng khác đang có hiệu lực
        const chon = rieng ? '' : chonCua(K, h), hk = Object.assign({}, h, rieng ? { ky: num(h.ky) } : { ky: goiCua(K, h) }, (K.chonKy || {})[h.ma] ? { dongTu: h.dongDen ? '9999-12-31' : '' } : {}), act = h.trangThai === 'Đang học';
        if (C.thang && p && p.den >= K.cuoi) hk.ky = 0;   // quý này bé đã chọn gói 3/6/12: kỳ tháng chỉ còn phát sinh
        const d1 = Object.assign({ lichsu: [{ ma: h.ma, den: HP.toS(paid[h.ma]) }], truoc, btDaThu: p ? p.den : '', phiNHXong: nhXong[h.ma], cpDaHoan: { ...cpDa[h.ma] }, giaBT: { ...giaBT[h.ma] } }, data);
        const b = HP.billing(C, hk, d1);
        if (C.thang && !num(b.phaiNop) && (isChot || !act || hk.ky !== 1)) continue;
        if (boSung && hk.ky === 1 && !num(b.phaiNop)) continue;   // bé đóng tháng nhập học từ tháng 2, 3 của quý: thu ở kỳ tháng
        const v = m[h.ma] = liveView(C, K, hk, b); if (C.thang && !hk.ky) v.ky = num(h.ky);
        if (!C.thang && act && chon === 'PA' && b.O) { v.chuaChon = true; v.pa = [3, 6, 12].map(k => { const hh = Object.assign({}, h, { ky: k }), x = HP.billing(C, hh, d1); return paView(C, K, hh, x); }).filter(x => !x.thieuGoi); }
        // bé tốt nghiệp trong vòng 1 năm: gói 6, 12 tháng nào không thu đủ thì không cho chọn
        if (!C.thang && act && b.O && b.G && b.G < HP.som(b.J, 12)) { const L = [6, 12].filter(k => HP.billing(C, Object.assign({}, h, { ky: k, dongTu: '9999-12-31' }), d1).thieuGoi); if (L.length) Object.assign(v, { hetGoi: L, totNghiep: HP.toS(b.G) }); }
        if (act && truoc && truoc.busThang && !num(h.xeBus)) v.warn.push('Kỳ trước có thu xe buýt, nay mức xe = 0: phần mềm không hoàn. Nếu trường duyệt hoàn, nhập lại mức xe, ngày ngừng đi và chọn "Trường duyệt hoàn"');
        if (v.nh.length) nhXong[h.ma] = true;
        ghiCp(h.ma, v);
        if (v.chuaChon) v.warn.push(CHUA_CHON);
        if (boSung) v.boSung = true;
        ghiGia(K, h.ma, v); if (!C.thang || hk.ky === 1) ghiBt(K, h.ma, v);
        if (b.O) paid[h.ma] = Math.max(paid[h.ma], b.N);
      } catch (e) { m[h.ma] = { ma: h.ma, warn: ['Lỗi tính: ' + e.message], phaiNop: 0, lines: { I: [], II: [], B: [] }, misa: [] }; }
    }
  }
  // sổ cái công nợ
  const ledger = {};
  for (const h of hs) {
    const st = sothu.filter(x => x.ma === h.ma);
    const payK = id => st.filter(x => x.kyId === id).reduce((s, x) => s + num(x.tien), 0);
    let bal = soDuMo(h) - payK('DAU');
    const rows = [], qt = qtChot(h.ma), cuoiQT = qt ? kys.reduce((a, K, i) => per[K._id][h.ma] ? i : a, -1) : -2;
    if (qt && cuoiQT < 0) bal += num(qt.kq.butToan) - payK('QT');
    for (const [i, K] of kys.entries()) {
      const v = per[K._id][h.ma]; const pn = v ? num(v.phaiNop) : 0; const pd = payK(K._id);
      rows.push({ K, noTruoc: bal, phaiNop: pn, tong: bal + pn, daNop: pd, conLai: bal + pn - pd });
      bal = bal + pn - pd; if (i === cuoiQT) bal += num(qt.kq.butToan) - payK('QT');   // bút toán quyết toán và tiền chi trả
    }
    const known = new Set(['DAU', ...(qt ? ['QT'] : []), ...kys.map(k => k._id)]);
    const other = st.filter(x => !known.has(x.kyId)).reduce((s, x) => s + num(x.tien), 0);
    ledger[h.ma] = { qt: qt ? num(qt.kq.butToan) : 0, soDu: soDuMo(h), traDau: payK('DAU'), rows, bal: bal - other, byKy: Object.fromEntries(rows.map(r => [r.K._id, r])), payments: st };
  }
  cache = { v: ver, giaBT, hs, kys, per, ledger, sothu, tienan, paidNow: paid };
  return cache;
}
const soT = n => String(n).replace('.', ',');
const CHUA_CHON = 'Phụ huynh chưa chọn gói: biểu phí hiện 3 phương án, số liệu tạm tính theo 3 tháng';
const THEO_THANG = 'Đóng theo tháng: các tháng sau thu ở kỳ tháng';
const laUDAnhEm = u => !!u && (/^ACE/i.test(u.ma || '') || /\banh (chi )?em\b/.test(norm(u.ten)));
const udCua = ma => (S.cfg.dmUuDai || []).find(x => x.ma === ma);
const conHoc = x => ['Đang học', 'Bảo lưu'].includes(x.trangThai);
// các bé khác cùng mã khách hàng hoặc cùng số điện thoại phụ huynh
function anhChiEmCua(h) { const so = x => String(x || '').replace(/\D/g, ''); return allHS().filter(x => x.ma !== h.ma && ((h.maKH && x.maKH === h.maKH) || (so(h.sdt).length > 7 && so(x.sdt) === so(h.sdt)))); }
const oAnhEm = (h, val, attrs) => { const L = anhChiEmCua(h); return `<select data-hs ${attrs}>${hsOptions(val, [...L, ...allHS().filter(x => x.ma !== h.ma && !L.includes(x))])}</select>`; };
// Anh chị em (cùng mã KH hoặc cùng SĐT phụ huynh) đã nghỉ hết mà bé còn ưu đãi anh chị em: từ kỳ sau phải bỏ, chỉ nhắc chứ không tự bỏ
function anhChiEmNghi(C, h) {
  const R = HP.udRows(C, h).concat(HP.ctRows(C, h)).filter(r => laUDAnhEm(r) && r.den >= C.dau); if (!R.length) return '';
  const thieu = R.map(r => r.ace && traBe(r.ace)).find(a => a && a.trangThai === 'Nghỉ học' && !a.raTruong); if (thieu) return `${thieu.ten} (anh chị em đi kèm ưu đãi) đã nghỉ nhưng chưa có ngày nghỉ: nhập ngày để ưu đãi tự dừng`;
  const u = R.find(r => !r.ace); if (!u) return '';   // đã chọn anh/chị/em thì ưu đãi tự hết hạn
  const L = anhChiEmCua(h), con = x => conHoc(x) && !(HP.raTruong(x) && HP.raTruong(x) < C.dau);
  return L.length && !L.some(con) ? `Anh chị em của bé đã nghỉ (${L.map(x => x.ten).join(', ')}): từ kỳ này bỏ ưu đãi "${u.ten}" ở trang ưu đãi của bé` : '';
}
// Các tình huống engine không tự tính được: chỉ nhắc kế toán, không đổi số tiền
function canhBaoSot(C, h, b) {
  const w = [], nh = HP.toN(h.nhapHoc), G = HP.raTruong(h) || HP.FAR, act = h.trangThai === 'Đang học';
  if (act && (num(h.ky) || b.kyRieng)) {
    const tu = Math.max(b.paidTo ? b.paidTo + 1 : 0, nh);   // ngày đầu tiên chưa đóng HP
    if (laHPTruoc(h) && !b.paidTo) { const g = uocHPDen(h); w.push(`Phụ huynh đã đóng trước ${money(-num(h.soDuDau))}đ học phí nhưng chưa nhập "Đã đóng HP đến" ở Hồ sơ học sinh, nên kỳ này đang thu lại học phí.${g ? ` Số tiền này tương đương đóng đến khoảng ${fd(g)}` : ''}`); }
    else if (tu && tu < C.dau) w.push(b.paidTo ? `Sót HP: mới đóng đến ${fd(b.paidTo)} nhưng kỳ này chỉ thu từ ${fd(C.dau)}` : `Chưa ghi "đã đóng HP đến": kỳ này chỉ thu từ ${fd(C.dau)}, bé nhập học ${fd(nh)}`);
    if (num(h.ky) === 1 && !C.thang && !b.kyRieng) { if (b.O) w.push(THEO_THANG); }
    else if (b.O && b.N < Math.min(C.cuoi, G)) w.push(`Sót HP: kỳ này chỉ thu HP đến ${fd(b.N)}, các tháng còn lại của kỳ chưa thu`);
  }
  const ace = act ? anhChiEmNghi(C, h) : ''; if (ace) w.push(ace);
  if (b.lechAn.length) w.push(`Sổ tiền ăn tháng ${b.lechAn.map(m => fm(m + '-01')).join(', ')} không khớp số ngày học: kiểm tra lại`);
  if (C.thang) return w;
  if (num(h.xeBus) && b.busDC) w.push(`Xe buýt kỳ trước: ${b.busDC < 0 ? 'hoàn' : 'thu thêm'} ${soT(Math.abs(b.busDCThang))} tháng${b.busDC < 0 ? ' (trường đã duyệt)' : ' đăng ký thêm'}`);
  if (b.busKhongHoan) w.push(`Xe buýt: đã thu ${soT(b.busKhongHoan)} tháng bé không đi, KHÔNG hoàn theo quy tắc. Trường quyết định khác (giữ tuyến / đóng tuyến) thì chọn "Trường duyệt hoàn" ở trang ưu đãi của bé`);
  if (b.thieuAn.length) w.push(`Nhập số ngày ăn thực tế tháng ${b.thieuAn.map(m => fm(m + '-01')).join(', ')} ở Sổ tiền ăn (đang tạm tính theo ngày bảo lưu/nghỉ học)`);
  if (h.blTu) {
    const t = HP.toN(h.blTu), d = h.blDen ? HP.toN(h.blDen) : HP.FAR;
    if (t <= b.kt2 && d >= b.kt1) w.push('Bảo lưu trong kỳ trước: bán trú đã tự hoàn; cần tự dời ngày đã đóng HP và tính phí bảo lưu');
    if (act && t <= C.cuoi && d >= C.dau) w.push('Có bảo lưu trong kỳ này: học phí chưa tự trừ các tháng bảo lưu');
  }
  if (h.trangThai === 'Nghỉ học' && h.raTruong) {
    const g = HP.toN(h.raTruong);
    if (g >= b.kt1 && g < b.kt2) w.push(`Nghỉ học ${fd(g)}: chưa có phiếu quyết toán. Làm ở trang "Nghỉ học & đặt cọc"`);
    else if (g >= C.dau && g <= C.cuoi) w.push(`Nghỉ học ${fd(g)} trong kỳ này: để "Đang học" kèm Ngày nghỉ dự kiến rồi làm phiếu quyết toán, nếu không kỳ này không thu các ngày bé còn học`);
  }
  return w;
}
const udView = b => b.udDoan.map(d => ({ tu: HP.toS(d.tu), den: HP.toS(d.den), muc: d.muc, chan: d.chan }));
// 1 phương án đóng (3/6/12 tháng) cho bé chưa chọn gói
const paView = (C, K, h, b) => ({ k: num(h.ky), soThang: b.O, hpTu: HP.toS(b.J), hpDen: HP.toS(b.N), hp: b.hp, phaiNop: b.phaiNop, udDoan: udView(b), dong: b.hpLines.map(l => ({ tu: HP.toS(l.tu), den: HP.toS(l.den), day: l.day, sl: l.qty, gia: l.price, tien: l.amount })), tb: b.O ? HP.roadmap(C, h, b.J, 1, num(h.ky))[0].fee : 0, ...(b.thieuGoi ? { thieuGoi: true } : {}) });
// khung biểu phí / MISA từ kết quả engine
function liveView(C, K, h, b) {
  return {
    ma: h.ma, ten: h.ten, lop: h.lop, ky: b.O && b.kyRieng ? b.O : num(h.ky), ...(b.O && b.kyRieng ? { kyRieng: true } : {}), hpGoc: num(h.hpCoDinh) || num(h.hpGoc), paidTo: b.paidTo ? HP.toS(b.paidTo) : '',
    hpTu: b.O ? HP.toS(b.J) : '', hpDen: b.O ? HP.toS(b.N) : '', soThang: b.O,
    hp: b.hp, banTru: b.banTru, btDays: b.btDays, ptt: b.ptt, hl: b.hl, bus: b.bus, busThang: b.busThang, busDC: b.busDC, dcDays: b.dcDays, dongPhuc: b.dongPhuc, trongMuon: b.trongMuon, nopMuon: b.nopMuon, khac: b.khac, ...(b.phiThem.length ? { phiThem: b.phiThem } : {}), clb: b.clb, phiNH: b.phiNH, nh: b.nhLines,
    tongThu: b.tongThu, tongHoan: b.tongHoan, cpDays: b.cpDays, hoanBT: b.hoanBT, hoanKhac: b.hoanKhac, phaiNop: b.phaiNop, ud: b.ud, udDoan: udView(b), hpThang: b.months.map(x => [HP.toS(x.E).slice(0, 7), x.amount]),
    goi: b.k, nam: b.namRows.map(x => ({ k: x.k, tu: HP.toS(x.tu), den: HP.toS(x.den), tien: x.tien })), cpThang: b.cpThang, cpMuon: b.cpMuon, ktDen: HP.toS(b.kt2), btTu: HP.toS(b.btTu), btDen: HP.toS(b.btDen), ...(b.catNghi ? { catNghi: true } : {}), ...(b.thieuGoi ? { thieuGoi: true } : {}),
    ...(!C.thang || num(h.ky) === 1 ? { btKyTu: K.dau, btKyDen: HP.toS(b.cuoi) } : {}), warn: b.warn.concat(canhBaoSot(C, h, b)),
    lines: noticeLines(C, K, h, b), misa: misaLines(C, K, h, b), dp: b.dpList.map(x => ({ hh: x.hh, ten: x.ten, dvt: x.dvt, sl: num(x.sl), gia: num(x.gia) })),
  };
}

/* ============================================================ khung & điều hướng */
const NAV = SALE ? [['TUYỂN SINH', [['tu-van', 'Biểu phí nhập học', '₫']]]] : [
  ['', [['tong-quan', 'Tổng quan', '⌂']]],
  ['THIẾT LẬP (làm 1 lần)', [['cai-dat', 'Cài đặt phí & ưu đãi', 1], ['hoc-sinh', 'Hồ sơ học sinh', 2], ['uu-dai', 'Học phí & ưu đãi từng bé', 3]]],
  ['HẰNG THÁNG', [['tien-an', 'Sổ tiền ăn', 4], ['phat-sinh', 'Phát sinh & đồng phục', 5]]],
  ['KỲ THU', [['ky-thu', 'Tạo & chốt kỳ thu', 6], ['bieu-phi', 'Biểu phí gửi PH', 7], ['misa', 'Xuất MISA', 8]]],
  ['THEO DÕI', [['thu-tien', 'Thu tiền', 9], ['theo-doi', 'Theo dõi học phí', 10], ['cong-no', 'Công nợ', 11], ['quyet-toan', 'Nghỉ học & đặt cọc', '⇥'], ['so-qd', 'Sổ quyết định riêng', '§'], ['du-toan', 'Dự toán', 12]]],
  ['TUYỂN SINH', [['tu-van', 'Biểu phí nhập học', '?']]],
];
const VIEWS = {};
const LA_CHU = !!window.GOI_TAI_KHOAN && (window.PHIEN || {}).vaiTro === 'chu_truong';
if (LA_CHU) NAV.push(['QUẢN TRỊ', [['tai-khoan', 'Tài khoản', '☺']]]);
const route = () => { if (SALE) return 'tu-van'; const h = location.hash.slice(1).split('/')[0]; return VIEWS[h] ? h : 'tong-quan'; };
function drawNav() {
  const r = route();
  $('#nav').innerHTML = NAV.map(([g, items]) => (g ? `<div class="grp">${g}</div>` : '') + items.map(([id, t, n]) => `<a href="#${id}" class="${id === r ? 'on' : ''}"><span class="n">${n}</span>${t}</a>`).join('')).join('');
  const TB = SALE ? [['tu-van', 'Biểu phí nhập học', '₫']] : [['tong-quan', 'Tổng quan', '⌂'], ['ky-thu', 'Kỳ thu', 6], ['bieu-phi', 'Biểu phí', 7], ['thu-tien', 'Thu tiền', 9]];
  $('#tabbar').innerHTML = TB.map(([id, t, n]) => `<a href="#${id}" class="${id === r ? 'on' : ''}"><span class="n">${n}</span>${t}</a>`).join('') + `<button id="tbMore" class="${TB.some(x => x[0] === r) ? '' : 'on'}"><span class="n">☰</span>Thêm</button>`;
  $('#shNav').innerHTML = $('#nav').innerHTML;
  $('#tbMore').onclick = () => { $('#sheet').hidden = false; };
  $('#navM').innerHTML = NAV.map(([g, items]) => `<optgroup label="${esc(g || 'Chung')}">${items.map(([id, t]) => `<option value="${id}" ${id === r ? 'selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>`).join('');
}
function render(force) {
  const a = document.activeElement;
  if (!force && a && a.closest && a.closest('#app') && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && a.type !== 'file' && a.type !== 'checkbox') { dirty = true; return; }
  if (!force && $('#dlg').open) { dirty = true; return; }
  dirty = false;
  drawNav();
  const r = route(); const app = $('#app');
  if (!db) { app.innerHTML = `<p class="loading">${S.noDb ? 'Không kết nối được kho dữ liệu. Hãy tải lại trang hoặc đăng nhập lại.' : 'Đang kết nối kho dữ liệu…'}</p>`; return; }
  if (S.cfg === undefined) { app.innerHTML = `<p class="loading">${S.netSlow ? 'Chưa tải được dữ liệu, mạng có thể đang chậm…' : 'Đang tải dữ liệu…'}</p>`; return; }
  if (S.cfg === null) { app.innerHTML = noCfg(); bindNoCfg(); return; }
  const sy = window.scrollY;
  try { VIEWS[r](app); } catch (e) { console.error(e); app.innerHTML = `<div class="card"><b>Có lỗi khi hiển thị trang này.</b><p class="muted">${esc(e.message)}</p></div>`; }
  if (!force) window.scrollTo(0, sy);
}
document.addEventListener('focusout', () => setTimeout(() => { if (dirty && !(document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) render(); }, 60));
addEventListener('hashchange', () => { S.imp = null; render(true); window.scrollTo(0, 0); });
const setCoSo = v => { const o = document.activeElement; if (o && o.closest('#app')) o.blur(); S.coSo = v; try { localStorage.setItem(KHOA_CS, v); } catch (x) {} S.sel = null; S.cfgDraft = null; S.draft = null; S.imp = null; S.bpSel = null; S.tv = {}; S.f = {}; S.q = ''; $('#coso').value = v; $('#cosoM').value = v; subscribe(); };
$('#cosoM').innerHTML = $('#coso').innerHTML; $('#coso').value = S.coSo; $('#cosoM').value = S.coSo;
// đổi cơ sở khi còn nháp chưa lưu ở trang ưu đãi hoặc Cài đặt thì hỏi trước
async function doiCoSo(v) { const o = document.activeElement; if (o && o.closest('#app')) o.blur(); if (await xongNhapUD() && await xongNhapCfg()) setCoSo(v); else { $('#coso').value = S.coSo; $('#cosoM').value = S.coSo; } }
$('#coso').onchange = e => doiCoSo(e.target.value); $('#cosoM').onchange = e => doiCoSo(e.target.value);
$('#navM').onchange = e => { location.hash = e.target.value; };
$('#shX').onclick = () => { $('#sheet').hidden = true; };
$('#sheet').onclick = e => { if (e.target.id === 'sheet' || e.target.closest('a')) $('#sheet').hidden = true; };
$('#dlg').addEventListener('close', () => setTimeout(() => { if (dirty) render(); }, 30));

function noCfg() {
  if (SALE) return `${ph('Biểu phí nhập học', '')}${empty(`Chưa có cài đặt phí của cơ sở ${esc(S.coSo)}`, 'Bấm "Nạp file cài đặt" ở thanh màu vàng phía trên và chọn file kế toán đã gửi. Chỉ làm 1 lần, khi trường đổi phí hoặc ưu đãi thì nạp file mới.')}`;
  return `${ph(`Cơ sở ${esc(S.coSo)} chưa có dữ liệu`, 'Bắt đầu bằng việc tạo phần cài đặt cho cơ sở này.')}
  <div id="seedBox"></div>
  <div class="card"><h2>Sao chép cài đặt từ cơ sở khác</h2><p class="muted">Chép chính sách, danh mục ưu đãi, đơn giá và mã MISA, sau đó sửa lại ở mục Cài đặt.</p>
  <div class="bar"><select id="ncFrom" style="width:auto">${['FLC', 'HK', 'KM'].filter(x => x !== S.coSo).map(x => `<option>${x}</option>`).join('')}</select><button class="pri" id="ncCopy">Sao chép cài đặt</button></div></div>`;
}
async function seedOffer() {
  if (!$('#seedBox')) return;
  seedOffer.c = seedOffer.c || {};
  if (!(S.coSo in seedOffer.c)) { seedOffer.c[S.coSo] = null; try { const r = await fetch(`seed-${S.coSo}.json`); if (r.ok) seedOffer.c[S.coSo] = await r.json(); } catch (e) {} }
  const docs = seedOffer.c[S.coSo]; const box = $('#seedBox');
  if (!docs || !box || box.innerHTML) return;
  const n = Object.keys(docs).filter(k => k.includes('/hs/')).length;
  box.innerHTML = `<div class="card"><h2>Có sẵn dữ liệu chuyển từ file Excel</h2><p>${n} học sinh, ưu đãi, ngày đã đóng học phí, tiền ăn và cài đặt của cơ sở ${esc(S.coSo)}.</p><div class="bar"><button class="pri" id="seedGo">Nạp dữ liệu ban đầu</button><span id="seedProg" class="muted"></span></div></div>`;
  $('#seedGo').onclick = async () => {
    $('#seedGo').disabled = true; S.busy = true;
    const keys = Object.keys(docs).filter(k => !k.startsWith('cfg/')).concat(Object.keys(docs).filter(k => k.startsWith('cfg/')));
    let i = 0, bad = 0;
    for (const k of keys) { if (!(await put(k, docs[k]))) bad++; i++; const pr = $('#seedProg'); if (pr) pr.textContent = `Đã nạp ${i}/${keys.length}… đừng đóng trang`; await sleep(20); }
    S.busy = false; toast(bad ? `Xong, ${bad} mục lỗi` : 'Đã nạp xong dữ liệu', 5000);
  };
}
function bindNoCfg() {
  if (SALE) return;
  seedOffer();
  $('#ncCopy').onclick = async () => {
    const src = await db.doc(`cfg/${$('#ncFrom').value}`).get();
    if (!src.exists) return toast('Cơ sở nguồn cũng chưa có cài đặt');
    const c = clone(src.data()); c.chuongTrinh = []; await put(`cfg/${S.coSo}`, c); toast('Đã tạo cài đặt');
  };
}

/* ============================================================ TỔNG QUAN */
VIEWS['tong-quan'] = app => {
  const { hs, per, ledger } = calc(); const cf = S.cfg; const cs = (cf.coSo || {})[S.coSo] || {};
  const act = hs.filter(h => h.trangThai === 'Đang học');
  const K = curKy();
  const missHP = act.filter(h => !num(h.hpGoc) && !num(h.hpCoDinh)).length, chuaDK = act.filter(h => !coGoi(h)).length;
  const missDen = act.filter(h => !hpDenDau(h) && h.nhapHoc <= soDuNgay()).length;
  const lastMonth = K ? HP.toS(HP.som(HP.toN(K.dau), -1)).slice(0, 7) : '';
  const taDone = Object.values(S.tienan).some(t => (t.months || {})[lastMonth]);
  const v = K ? per[K._id] || {} : {};
  const tot = k => Object.values(v).reduce((s, x) => s + num(x[k]), 0);
  const L = K ? act.map(h => (ledger[h.ma] || {}).byKy?.[K._id]).filter(Boolean) : [];
  const sum = k => L.reduce((s, r) => s + r[k], 0);
  const step = (ok, n, t, sub, href, todo) => `<a class="step ${ok ? 'done' : todo ? 'todo' : ''}" href="#${href}"><b><span class="d">${ok ? '✓' : n}</span>${t}</b><small>${sub}</small></a>`;
  app.innerHTML = `${ph(`Cơ sở ${esc(cs.ten || S.coSo)}`, `${act.length} bé đang học · năm học ${esc(cf.NamHoc || '')}`)}${nhacThang()}${nhacNghi()}${nhacXe()}
  <div class="card"><h2>Quy trình mỗi kỳ thu</h2><p class="muted" style="margin-top:-4px">Làm lần lượt từ trái sang phải. Ô màu cam là việc nên làm tiếp.</p>
  <div class="steps">
    ${step((cf.chinhSach || []).length && cs.tienAn, 1, 'Cài đặt', 'Phí, chính sách, ưu đãi, MISA', 'cai-dat')}
    ${step(act.length && !missDen, 2, 'Hồ sơ học sinh', missDen ? `${missDen}/${act.length} bé chưa có ngày "Đã đóng HP đến" (nhập 1 lần khi bắt đầu dùng)` : `${act.length} bé`, 'hoc-sinh', missDen)}
    ${step(act.length && !missHP, 3, 'Học phí & ưu đãi', `${missHP ? missHP + ' bé thiếu HP gốc' : 'Đủ học phí gốc'}${chuaDK ? ` · ${chuaDK} bé chưa đăng ký gói (gửi 3 phương án)` : ''}`, 'uu-dai', missHP)}
    ${step(K && taDone, 4, 'Tiền ăn & phát sinh', K ? (taDone ? `Đã có số nghỉ tháng ${fm(lastMonth + '-01')}` : `Chưa nhập nghỉ phép tháng ${fm(lastMonth + '-01')}`) : 'Nhập số ngày nghỉ, trông muộn, đồng phục', 'tien-an', K && !taDone)}
    ${step(K && K.trangThai === 'chot', 5, 'Kỳ thu', K ? `${esc(K.ten)}: ${K.trangThai === 'chot' ? 'đã chốt' : 'đang nháp'}` : 'Chưa tạo kỳ thu nào', 'ky-thu', !K || K.trangThai !== 'chot')}
    ${step(false, 6, 'Biểu phí & MISA', 'In PDF gửi phụ huynh, xuất file hóa đơn', 'bieu-phi')}
    ${step(false, 7, 'Thu tiền & công nợ', 'Nhập sao kê, theo dõi còn nợ', 'thu-tien')}
  </div></div>
  ${K ? `<h2>${esc(K.ten)} <span class="badge ${K.trangThai === 'chot' ? 'g' : 'y'}">${K.trangThai === 'chot' ? 'Đã chốt' : 'Nháp'}</span></h2>
  <div class="kpis">
    <div class="kpi blue"><b>${money(tot('phaiNop'))}</b><span>Phải thu kỳ này</span></div>
    <div class="kpi"><b>${money(sum('noTruoc'))}</b><span>Nợ (+) / thừa (−) chuyển sang</span></div>
    <div class="kpi green"><b>${money(sum('daNop'))}</b><span>Đã thu</span></div>
    <div class="kpi red"><b>${money(sum('conLai'))}</b><span>Còn phải thu</span></div>
  </div>
  <div class="kpis">
    <div class="kpi"><b>${money(tot('hp'))}</b><span>Học phí</span></div>
    <div class="kpi"><b>${money(tot('banTru'))}</b><span>Bán trú</span></div>
    <div class="kpi"><b>${money(tot('ptt') + tot('hl'))}</b><span>Phát triển trường + học liệu</span></div>
    <div class="kpi"><b>${money(tot('tongHoan'))}</b><span>Hoàn kỳ trước</span></div>
  </div>` : empty('Chưa có kỳ thu', 'Sau khi cài đặt và nhập hồ sơ học sinh, vào "Tạo & chốt kỳ thu" để tạo kỳ đầu tiên.')}`; bindNhacThang();
};

/* ============================================================ CÀI ĐẶT */
const getP = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
const setP = (o, p, v) => { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach(k => a = a[k] = a[k] || {}); a[ks[ks.length - 1]] = v; };
// 3 cách ghi mức của 1 ưu đãi
const KIEU_MUC = [['pct', '% giảm'], ['giam', 'Giảm số tiền'], ['con', 'Học phí còn']];
const laTien = kt => kt === 'giam' || kt === 'con';
// ô không dùng theo cách tính đang chọn thì khóa lại
const khoaMuc = (kt, oPct, oTien) => { if (oPct) oPct.disabled = laTien(kt); if (oTien) oTien.disabled = !laTien(kt); };
// lỗi trong danh mục ưu đãi: trùng mã thì app không biết lấy dòng nào
function loiDanhMuc(L = []) {
  const dem = {}, out = []; L.forEach(u => { const m = String(u.ma || '').trim(); if (m) dem[m] = (dem[m] || 0) + 1; });
  const trung = Object.keys(dem).filter(m => dem[m] > 1); if (trung.length) out.push(`Mã bị trùng: ${trung.join(', ')}. Mỗi dòng phải có mã riêng, hãy đổi mã 1 dòng (VD ${trung[0]}B) hoặc xóa bớt.`);
  const thieu = L.filter(u => laTien(u.kt) && !num(u.tien)).map(u => u.ten || u.ma || 'dòng chưa có tên'); if (thieu.length) out.push(`Chưa nhập số tiền: ${thieu.join(', ')}.`);
  return out;
}
let soPhi = 0; const maPhi = () => 'P' + Date.now().toString(36) + (soPhi++).toString(36);
function loiPhi(c) {   // bỏ các dòng trống, báo dòng thiếu hoặc trùng tên
  if (c.tuDien) c.tuDien = c.tuDien.filter(x => String(x.vi || '').trim() && String(x.en || '').trim());
  c.phiPS = (c.phiPS || []).filter(p => String(p.ten || '').trim() || num(p.gia) || p.misa); let T = c.phiPS.map(p => norm(p.ten));
  return T.some(t => !t) ? 'Có khoản phí phát sinh chưa nhập tên' : (T = T.find((t, i) => T.indexOf(t) !== i)) ? `Khoản phí phát sinh bị trùng tên: ${c.phiPS.find(p => norm(p.ten) === T).ten}` : '';
}
function inputFor(t, v, attrs) {
  if (t === 'ngung') return `<select ${attrs} style="min-width:120px">${optList([['', 'Đang dùng'], ['1', 'Ngừng dùng']], v || '', false)}</select>`;
  if (t === 'date') return `<input type="date" ${attrs} value="${esc(v || '')}">`;
  if (t === 'money') return `<input class="n" inputmode="numeric" ${attrs} value="${v ? money(v) : ''}">`;
  if (t === 'pct') return `<input class="n" ${attrs} value="${v !== '' && v != null ? Math.round(v * 1000) / 10 : ''}" style="min-width:70px">`;
  if (t === 'kt') return `<select ${attrs} style="min-width:140px">${optList(KIEU_MUC, v || 'pct', false)}</select>`;
  if (t === 'num') return `<input class="n" ${attrs} value="${esc(v ?? '')}" style="min-width:60px">`;
  if (t === 'gd') return `<select ${attrs} style="min-width:105px">${optList(['Đặc biệt', 'Riêng'], v)}</select>`;
  if (t === 'kyd') return `<select ${attrs} style="min-width:105px">${optList([['0', 'Mọi kỳ'], ['1', '1 tháng'], ['3', '3 tháng'], ['6', '6 tháng'], ['9', '9 tháng'], ['12', '12 tháng']], v === '' || v == null ? '0' : v, false)}</select>`;
  if (t === 'pv') return `<select ${attrs}>${optList([['', 'Mọi bé'], ['chon', 'Chỉ bé được chọn mã này']], v || '', false)}</select>`;
  if (t === 'nhom') return `<input ${attrs} list="dlNhom" value="${esc(v ?? '')}" placeholder="Tất cả" style="min-width:130px">`;
  if (t === 'khoan') return `<select ${attrs}>${optList(KHOAN_QUA, v)}</select>`;
  if (t === 'khoanUD') return `<select ${attrs} style="min-width:150px">${optList(KHOAN_UD, v || '', false)}</select>`;
  if (t === 'thue') return `<select ${attrs} style="min-width:130px">${optList(KIEU_THUE, v || '', false)}</select>`;
  if (t === 'kytu') return `<select ${attrs}>${optList([['0', 'Mọi gói'], ['6', 'Gói 6 hoặc 12 tháng'], ['12', 'Chỉ gói 12 tháng']], v || '0', false)}</select>`;
  if (t === 'dai') return `<textarea ${attrs} rows="4">${esc(v ?? '')}</textarea>`;
  if (t === 'anh') return `<span class="bar" style="margin:0">${v ? `<img src="${esc(v)}" alt="" style="max-height:64px;max-width:160px;background:#fff;border:1px solid var(--line);border-radius:6px">` : '<span class="muted">chưa có</span>'}<input type="file" accept="image/*" data-anh ${attrs} style="width:auto;max-width:220px">${v ? `<button type="button" class="link" data-xoaanh ${attrs.replace('data-p=', 'data-px=')}>Bỏ ảnh</button>` : ''}</span>`;
  return `<input ${attrs} value="${esc(v ?? '')}" ${t === 'w' ? 'style="min-width:270px"' : t === 'ma' ? 'style="min-width:170px"' : t === 'mang' ? 'style="min-width:105px"' : t === 'tk' ? 'style="min-width:84px"' : ''}>`;
}
// ưu đãi không phải % học phí: miễn hoặc tặng 1 khoản khi nhập học
const KHOAN_QUA = [['phiGhiDanh', 'Phí đăng ký (ghi danh)'], ['phiCoc', 'Phí đặt cọc'], ['phiDongPhuc', 'Set đồng phục, đồ dùng cá nhân'], ['phiHocThu', '1 tuần học trải nghiệm'], ['khac', 'Quà tặng khác (chỉ ghi chữ)']];
// 1 ưu đãi trong danh mục trừ vào khoản nào
const KHOAN_UD = [['', 'Học phí'], ['phiGhiDanh', 'Phí ghi danh'], ['phiCoc', 'Đặt cọc'], ['phiDongPhuc', 'Đồng phục'], ['phiHocThu', 'Học trải nghiệm']];
const tenKhoan = k => (KHOAN_UD.find(x => x[0] === (k || '')) || ['', k])[1];
const KIEU_THUE = [['', 'Không thuế'], ['co', 'Có thuế GTGT']];
const NHOM_CT = ['Cá nhân', 'Gom nhóm', 'Giới thiệu phụ huynh khác'];
// thu nhỏ ảnh trước khi lưu, giữ nền trong suốt
const docAnh = (file, max = 600) => new Promise((ok, loi) => { const i = new Image(), u = URL.createObjectURL(file);
  i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/png')); };
  i.onerror = () => { URL.revokeObjectURL(u); loi(new Error('file này không phải ảnh')); }; i.src = u; });
const readVal = (t, v) => t === 'money' ? num(v) : t === 'pct' ? (v === '' ? '' : num(v) / 100) : (t === 'num' || t === 'kyd') ? (v === '' ? '' : num(v)) : v;
const CS = p => `coSo.${S.coSo}.${p}`;
const CFG_TABS = [
  ['coso', 'Cơ sở & in ấn', () => [['Thông tin in trên biểu phí', [[CS('ten'), 'Tên cơ sở'], [CS('he'), 'Hệ (quốc tế / song ngữ)'], [CS('td1'), 'Dòng tiêu đề 1 (tên công ty)', 'w'], [CS('td2'), 'Dòng 2 (địa chỉ)', 'w'], [CS('td3'), 'Số điện thoại'], [CS('td4'), 'Website'], [CS('td5'), 'Email'], ['NguoiLap', 'Người lập biểu'], ['Logo', 'Logo', 'anh'], ['ChuKy', 'Ảnh chữ ký người lập biểu (nền trắng hoặc trong suốt)', 'anh']]], ['Tài khoản nhận tiền (in trên biểu phí)', [[CS('tkTen'), 'Tên tài khoản', 'w'], [CS('tkSo'), 'Số tài khoản'], [CS('tkNH'), 'Ngân hàng'], [CS('anhQR'), 'Ảnh QR riêng (để trống: phần mềm tự tạo mã VietQR có sẵn số tiền và nội dung)', 'anh'], ['PhiThe', 'Phí quẹt thẻ (mỗi dòng 1 loại)', 'dai']]]], 'tuDien'],
  ['phi', 'Loại phí & đơn giá', () => [['Học phí', [[CS('hpMoi'), 'Học phí cơ bản hiện hành cho HS mới (đ/tháng)', 'money'], [CS('hpMoi5'), 'HP cơ bản cho bé nhập học lúc 5–6 tuổi (trống = như trên)', 'money'], [CS('dgNgay'), 'HP theo ngày khi nhập học giữa tháng (đ/ngày)', 'money'], [CS('dgNgay5'), 'HP theo ngày, bé nhập học lúc 5–6 tuổi', 'money'], ['LamTron', 'Làm tròn HP sau giảm (-3 = nghìn đồng)', 'num']]], ['Bán trú', [[CS('tienAn'), 'Phí bán trú (đ/ngày)', 'money']]], ['Hoàn học phí khi nghỉ học giữa chừng (báo trước 30 ngày, còn trên 1 tháng)', [['HoanHP3', 'Đóng 3 tháng: hoàn (đóng theo tháng luôn hoàn 100%)', 'pct'], ['HoanHP6', 'Đóng 6 tháng: hoàn', 'pct'], ['HoanHP12', 'Đóng 12 tháng: hoàn', 'pct']]], ['Các khoản khi nhập học (in trên Biểu phí nhập học)', [[CS('phiGhiDanh'), 'Phí đăng ký (nộp 1 lần)', 'money'], [CS('phiCoc'), 'Phí đặt cọc', 'money'], [CS('phiDongPhuc'), 'Set đồng phục, đồ dùng cá nhân', 'money'], [CS('phiHocThu'), '1 tuần học trải nghiệm', 'money']]], ['Phí phát triển trường & học liệu (thu tháng 7)', [['MocHSCu', 'Nhập học trước ngày này tính là HS cũ', 'date'], ['PTT_Cu', 'PTT/năm – HS cũ', 'money'], ['HL_Cu', 'Học liệu/năm – HS cũ', 'money'], [CS('pttMoi'), 'PTT/năm – HS mới', 'money'], [CS('hlMoi'), 'Học liệu/năm – HS mới', 'money'], ['PTT_Thang', 'Nhập học từ tháng 8, hoặc HS mới đóng theo tháng: PTT (đ/tháng)', 'money'], ['HL_Thang', 'Nhập học từ tháng 8: học liệu (đ/tháng, để trống = bằng PTT)', 'money'], ['PTT_ThangCu', 'Bé đóng theo tháng, HS cũ: PTT (đ/tháng, trống = phí năm / 12)', 'money'], ['HL_ThangCu', 'Bé đóng theo tháng, HS cũ: học liệu (đ/tháng, trống = phí năm / 12)', 'money']]], ['Phí phát sinh', [['TM1', 'Trông muộn 17h30–17h59 (đ/lần)', 'money'], ['TM2', 'Trông muộn 18h00–18h14', 'money'], ['TM3', 'Trông muộn 18h15–18h29', 'money'], ['TM4', 'Trông muộn 18h30–19h29 (đ/lần, VD 200.000)', 'money'], ['TM5', 'Trông muộn 19h30–20h29 (đ/lần, VD 300.000)', 'money'], ['PhiNopMuon', 'Phí nộp học phí muộn (đ/ngày)', 'money']]]], ['phiPS', 'hangHoa']],
  ['chinhsach', 'Chính sách ưu đãi chung', () => [], 'chinhSach'],
  ['danhmuc', 'Danh mục ưu đãi', () => [], 'dmUuDai'],
  ['chuongtrinh', 'Chương trình ưu đãi', () => []],
  ['namhoc', 'Năm học', () => [['Năm học', [['NamHoc', 'Năm học (in trên phí PTT/HL)'], ['ThangTA', 'Tháng đầu năm học (sổ tiền ăn)', 'date']]]]],
  ['misa', 'MISA', () => [['Thông tin chứng từ bán hàng', [['M_PTTT', 'Phương thức thanh toán'], ['M_LapHD', 'Lập kèm hóa đơn'], ['M_DaLap', 'Đã lập hóa đơn'], ['M_MauSo', 'Mẫu số HĐ'], ['M_KyHieu', 'Ký hiệu HĐ'], ['M_TienTo', 'Tiền tố số CT dịch vụ'], ['M_TienToBH', 'Tiền tố số CT đồng phục'], ['M_SoBD', 'Số chứng từ bắt đầu', 'num']]], ['Tài khoản và thuế', [['M_TKNo', 'TK Nợ'], ['M_VAT', 'Thuế suất GTGT (%), đổi 8 hoặc 10', 'num'], ['M_TKThue', 'TK thuế GTGT'], ['M_ThueKhong', 'Khoản không thuế ghi là'], ['M_TKDV', 'TK Có cho khoản để trống'], ['M_TKHH', 'TK Có khi bán đồng phục'], ['M_Kho', 'Mã kho'], ['M_TKGV', 'TK giá vốn'], ['M_TKKho', 'TK kho']]]], 'misaDV'],
];
const TABLES = {
  tuDien: ['Tên tiếng Anh trên biểu phí', [['vi', 'Tiếng Việt (giống hệt chữ trong phần mềm)', 'w'], ['en', 'Tiếng Anh', 'w']], 'Dùng cho biểu phí tiếng Anh. Câu chữ cố định đã dịch sẵn, ở đây chỉ cần các tên trường tự đặt: ưu đãi, chương trình, khoản phí, đồng phục. Muốn in cả tên trường, địa chỉ, tên lớp bằng tiếng Anh thì thêm vào đây.'],
  chinhSach: ['Chính sách chung theo năm học / khóa', [['ma', 'Mã', 'ma'], ['ten', 'Diễn giải', 'w'], ['tu', 'Áp dụng từ', 'date'], ['den', 'Đến ngày', 'date'], ['pv', 'Áp dụng cho', 'pv'], ['ky', 'Kỳ đóng', 'num'], ['nam', 'Từ năm học thứ', 'num'], ['pct', '% giảm', 'pct'], ['tran', 'Trần tổng giảm %', 'pct'], ['soUD', 'Số UĐ tối đa', 'num'], ['note', 'Số QĐ / ghi chú', 'w']], 'Mỗi dòng 1 mức giảm theo kỳ đóng. Năm học mới: điền "Đến ngày" cho dòng cũ, bấm "Chép sang năm học mới" rồi sửa tên mã, ngày và mức giảm. Dòng cũ vẫn giữ để xem lại, các bé tự chuyển sang chính sách mới từ ngày áp dụng. Bé nào cần trần riêng (VD 20%) thì đặt ở trang "Học phí & ưu đãi từng bé", không sửa ở đây.'],
  dmUuDai: ['Danh mục loại ưu đãi', [['ma', 'Mã', 'mang'], ['ten', 'Tên (in lên biểu phí)', 'w'], ['khoan', 'Trừ vào khoản', 'khoanUD'], ['kt', 'Tính theo', 'kt'], ['pct', '% giảm', 'pct'], ['tien', 'Số tiền (đ)', 'money'], ['gd', 'Loại', 'gd'], ['ky', 'Áp dụng khi đóng', 'kyd'], ['qd', 'Số QĐ', 'ma'], ['note', 'Ghi chú', 'w']], '<b>Trừ vào khoản</b>: "Học phí" là giảm học phí mỗi tháng; chọn Phí ghi danh, Đặt cọc, Đồng phục hoặc Học trải nghiệm thì trừ 1 lần vào đúng khoản đó khi nhập học (miễn hẳn thì ghi 100%). <b>Giảm số tiền</b>: trừ thẳng số tiền đó, vẫn tính chung với các ưu đãi khác và trần giảm. <b>Học phí còn</b>: mỗi tháng thu đúng số tiền đó, không cộng ưu đãi khác, không chặn trần. "Đặc biệt" = ưu đãi giai đoạn đầu có hạn, khi còn hạn và đúng gói đang đóng thì chưa áp chính sách chung. "Riêng" = cộng thêm cùng chính sách chung.'],
  phiPS: ['Phí phát sinh khác (tự thêm)', [['ten', 'Tên khoản phí (in trên biểu phí)', 'w'], ['dvt', 'Đơn vị tính', 'tk'], ['gia', 'Đơn giá (*)', 'money'], ['misa', 'Mã dịch vụ MISA', 'ma'], ['tk', 'TK Có', 'tk'], ['thue', 'Thuế GTGT', 'thue'], ['ngung', 'Tình trạng', 'ngung']], 'Các khoản thu ngoài danh mục trên, VD dã ngoại, chụp ảnh, sự kiện. Bấm <b>+ Thêm khoản phí</b> rồi Lưu: khoản đó thành 1 cột ở trang Phát sinh để nhập số lượng từng bé, và thành 1 dòng riêng trên biểu phí. (*) Đơn giá để trống thì ở trang Phát sinh nhập thẳng số tiền từng bé. Mã MISA, TK Có để trống thì lấy theo dòng 13 "phí khác".'],
  misaDV: ['Mã dịch vụ MISA cho từng khoản thu', [['stt', 'STT', 'num'], ['ten', 'Khoản thu', 'w'], ['ma', 'Mã dịch vụ MISA', 'ma'], ['tk', 'TK Có', 'tk'], ['thue', 'Thuế GTGT', 'thue'], ['hd', 'Tên in trên hóa đơn', 'w'], ['dvt', 'ĐVT', 'tk']], 'Các mức phí trong Cài đặt đều <b>đã gồm thuế</b>: khoản "Có thuế GTGT" thì file MISA tự tách tiền trước thuế và tiền thuế, tổng không đổi. Đặt cọc là tiền giữ hộ nên không có trong file, chỉ xuất hóa đơn khi bé mất cọc. Thứ tự dòng cố định: 1 HP theo ngày, 2–3 HP tháng, 4 bán trú, 5 xe bus, 6 PTT năm, 7 HL năm, 8–11 trông muộn (11 = 18h30–19h29), 12 nộp muộn, 13 phí khác, 14–15 PTT/HL theo tháng, 16 trông muộn 19h30–20h29 (trống thì dùng mã dòng 11), 17–19 các khoản nhập học, 20 CLB thứ 7, 21 phí đặt cọc khi bé mất cọc.'],
  hangHoa: ['Danh mục đồng phục (mã hàng MISA)', [['ma', 'Mã hàng', 'ma'], ['ten', 'Tên hàng', 'w'], ['dvt', 'ĐVT'], ['gia', 'Đơn giá', 'money']], 'Mã phải trùng mã trên MISA để đẩy hóa đơn. Nạp nhanh: xuất danh mục hàng hóa từ MISA ra Excel rồi bấm "Nạp từ Excel" (cần cột Mã và Tên, có thêm Đơn vị tính, Đơn giá càng tốt).'],
};
const cfgDaDoi = () => !!S.cfgDraft && oDoi(S.cfgGoc, S.cfgDraft).length > 0;
const TEN_CFG = k => (TABLES[k] || [])[0] || ({ coSo: 'Thông tin và đơn giá của cơ sở', chuongTrinh: 'Chương trình ưu đãi', ngayLe: 'Ngày nghỉ' })[k] || (CFG_TABS.flatMap(t => t[2]().flatMap(x => x[1])).find(x => x[0] === k) || [])[1] || k;
async function luuCfg() {
  const c = S.cfgDraft, loiO = (tab, t) => { S.tab.cfg = tab; render(true); toast('Chưa lưu. ' + t, 8000); return false; }, lp = loiPhi(c); if (lp) return loiO('phi', lp);
  const loi = loiDanhMuc(c.dmUuDai); if (loi.length) return loiO('danhmuc', loi[0]);
  // dòng ưu đãi, tên tiếng Anh người khác vừa thêm thì giữ lại
  for (const [k, ma] of [['dmUuDai', 'ma'], ['tuDien', 'vi']]) { const co = L => new Set((L || []).map(x => x[ma])), a = co(S.cfgGoc[k]), b = co(c[k]), L = (S.cfg[k] || []).filter(x => !a.has(x[ma]) && !b.has(x[ma])); if (L.length) { c[k] = [...(c[k] || []), ...clone(L)]; S.cfgGoc[k] = [...(S.cfgGoc[k] || []), ...clone(L)]; } }
  const { d, dung } = ghepSua(S.cfgGoc, c, S.cfg); if (dung.length && !(await hoiDe('Cài đặt', dung.map(TEN_CFG)))) return false;
  if (!(await put(`cfg/${S.coSo}`, d))) return false;
  toast('Đã lưu cài đặt'); S.cfgDraft = null; return true;
}
async function xongNhapCfg() { if (!S.cfgDraft || !cfgDaDoi()) return true; const x = await hoiNhap('Trang Cài đặt'); if (x === 'bo') { S.cfgDraft = null; return true; } return x === 'luu' ? luuCfg() : false; }
// bé và chương trình đang dùng 1 mã ưu đãi: xóa hoặc đổi mã là học phí các bé đó tăng ngay
function dangDungUD(c, ma) { if (!ma) return ''; const H = allHS().filter(h => (h.uuDai || []).some(u => u.ma === ma)), P = (c.chuongTrinh || []).filter(p => (p.items || []).some(i => i.ud === ma)); return [H.length ? `${H.length} bé (${H.slice(0, 5).map(h => h.ten).join(', ')}${H.length > 5 ? '…' : ''})` : '', P.length ? `chương trình ${P.map(p => p.ten || p.ma).join(', ')}` : ''].filter(Boolean).join(' và '); }
VIEWS['cai-dat'] = app => {
  if (!S.cfgDraft || (S.cfgNay !== S.cfg && !cfgDaDoi())) { S.cfgDraft = clone(S.cfg); S.cfgGoc = clone(S.cfg); S.cfgNay = S.cfg; }   // nháp chưa sửa gì thì luôn theo bản mới nhất
  const c = S.cfgDraft; const tab = S.tab.cfg || 'coso';
  const T = CFG_TABS.find(t => t[0] === tab) || CFG_TABS[0];
  const changed = cfgDaDoi();
  const fields = T[2]().map(([t, fs]) => `<div class="card"><h2>${t}</h2><div class="grid">${fs.map(([p, l, ty]) => `<label class="f"><span>${l}</span>${inputFor(ty, getP(c, p), `data-p="${p}" data-t="${ty || ''}"`)}</label>`).join('')}</div></div>`).join('');
  const table = key => { const [title, fs, note] = TABLES[key]; return `<div class="card"><h2>${title}</h2>${note ? `<p class="note">${note}</p>` : ''}${key === 'dmUuDai' ? loiDanhMuc(c[key]).map(x => `<p class="warn">${esc(x)}</p>`).join('') : ''}
    <div class="tbl"><table><thead><tr>${fs.map(f => `<th>${f[1]}</th>`).join('')}<th></th></tr></thead><tbody>
    ${(c[key] || []).map((r, i) => `<tr>${fs.map(([k, , ty]) => `<td>${inputFor(ty, r[k], `data-tb="${key}" data-i="${i}" data-k="${k}" data-t="${ty || ''}"`)}</td>`).join('')}<td>${key === 'misaDV' && i < 21 ? '' : `<button class="link" data-tdel="${key}" data-i="${i}" aria-label="Xóa dòng">✕</button>`}</td></tr>`).join('')}
    </tbody></table></div><div class="bar"><button data-tadd="${key}">+ ${key === 'phiPS' ? 'Thêm khoản phí' : 'Thêm dòng'}</button>${key === 'chinhSach' ? '<button id="csChep">Chép sang năm học mới</button>' : ''}<span class="sp"></span>${key === 'tuDien' ? '' : nutBang(key)}</div></div>`; };
  let body = fields + [].concat(T[3] || []).map(table).join('');
  if (tab === 'namhoc') body += `<details class="card"><summary style="cursor:pointer"><b>Ngày nghỉ khi tính hạn nộp của bé đóng theo tháng</b> <span class="muted">(không bắt buộc)</span></summary><p class="note">Chỉ dùng để đếm 5 ngày làm việc và xác định ngày học đầu tiên của tháng. <b>Không liên quan tiền ăn</b>: ngày lễ được văn phòng cộng vào ô "Nghỉ có phép" ở Sổ tiền ăn. Mỗi dòng 1 ngày dd/mm/yyyy.</p><textarea id="cfgLe" rows="8" style="max-width:320px">${esc((c.ngayLe || []).map(fd).join('\n'))}</textarea></details>`;
  if (tab === 'chuongtrinh') body += ctEditor(c);
  app.innerHTML = `${ph('Cài đặt phí & ưu đãi', `Cơ sở ${esc(S.coSo)}. Thay đổi chỉ áp dụng cho các kỳ thu chưa chốt.`, `<button class="pri" id="cfgSave" ${changed ? '' : 'disabled'}>Lưu cài đặt</button><button id="cfgUndo" ${changed ? '' : 'disabled'}>Bỏ thay đổi</button>`)}
  <div class="tabs">${CFG_TABS.map(t => `<button data-tab="${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]}</button>`).join('')}</div>${body}`;
  const re = () => render(true);
  const mark = () => { $('#cfgSave').disabled = false; $('#cfgUndo').disabled = false; };
  $$('[data-tab]').forEach(b => b.onclick = () => { S.tab.cfg = b.dataset.tab; re(); });
  $$('[data-anh]').forEach(e => e.onchange = async () => { try { if (e.files[0]) { setP(c, e.dataset.p, await docAnh(e.files[0], e.dataset.p.endsWith('anhQR') ? 700 : 500)); re(); } } catch (x) { toast('Không dùng được: ' + x.message, 5000); } });
  $$('[data-xoaanh]').forEach(b => b.onclick = () => { setP(c, b.dataset.px, ''); re(); });
  if ($('#csChep')) $('#csChep').onclick = () => { const L = c.chinhSach || [], moi = L.filter(x => x.pv !== 'chon').map(x => x.tu).sort().pop(); if (!moi) return toast('Chưa có dòng nào để chép');
    const [y, m, d] = moi.split('-'), tu = `${+y + 1}-${m}-${d}`, truoc = HP.toS(HP.toN(tu) - 1), cu = L.filter(x => x.pv !== 'chon' && x.tu === moi);
    cu.forEach(x => { if (!x.den) x.den = truoc; }); c.chinhSach = L.concat(cu.map(x => Object.assign(clone(x), { ma: `CS${+y + 1}-${+y + 2}`, ten: `Chính sách ${+y + 1}-${+y + 2}`, tu, den: '', note: '' }))); re(); toast(`Đã chép ${cu.length} dòng, áp dụng từ ${fd(tu)}. Sửa mức giảm nếu cần rồi bấm Lưu`, 6000); };
  bindBang(c, re);
  $$('[data-p]:not([data-anh])').forEach(e => e.onchange = () => { setP(c, e.dataset.p, readVal(e.dataset.t, e.value)); mark(); });
  const oUD = (i, k) => $(`[data-tb=dmUuDai][data-i="${i}"][data-k=${k}]`), khoaDong = i => khoaMuc((c.dmUuDai[i] || {}).kt, oUD(i, 'pct'), oUD(i, 'tien'));
  if (T[3] === 'dmUuDai') (c.dmUuDai || []).forEach((_, i) => khoaDong(i));
  $$('[data-tb]').forEach(e => e.onchange = () => {
    const { tb, k, t } = e.dataset, i = +e.dataset.i, v = readVal(t, e.value);
    if (tb === 'dmUuDai' && k === 'ma' && v !== c[tb][i].ma) { const ai = dangDungUD(c, c[tb][i].ma); if (ai) { e.value = c[tb][i].ma; return toast(`Mã ${c[tb][i].ma} đang dùng cho ${ai} nên không đổi được. Thêm dòng mới nếu cần mã khác`, 8000); } }
    c[tb][i][k] = v; if (t === 'money') e.value = v ? money(v) : '';
    if (tb === 'dmUuDai' && k === 'kt') { c[tb][i][laTien(v) ? 'pct' : 'tien'] = ''; oUD(i, laTien(v) ? 'pct' : 'tien').value = ''; khoaDong(i); oUD(i, laTien(v) ? 'tien' : 'pct').focus(); }
    mark();
  });
  $$('[data-tdel]').forEach(b => b.onclick = () => { if (b.dataset.tdel === 'dmUuDai') { const x = c.dmUuDai[+b.dataset.i], ai = dangDungUD(c, x.ma); if (ai) return toast(`"${x.ten || x.ma}" đang dùng cho ${ai} nên không xóa được. Bỏ ưu đãi này ở các chỗ đó trước`, 8000); } if (b.dataset.tdel === 'phiPS') { const x = c.phiPS[+b.dataset.i], n = Object.values(S.phatsinh).filter(y => num(y['x_' + x.ma])).length; if (n) return toast(`"${x.ten}" đã ghi phát sinh cho ${n} lượt bé nên không xóa được. Chọn "Ngừng dùng" để ẩn khỏi các kỳ sau`, 7000); } c[b.dataset.tdel].splice(+b.dataset.i, 1); re(); });
  $$('[data-tadd]').forEach(b => b.onclick = () => { (c[b.dataset.tadd] = c[b.dataset.tadd] || []).push(b.dataset.tadd === 'chinhSach' ? { pv: '' } : b.dataset.tadd === 'phiPS' ? { ma: maPhi(), dvt: 'Lần' } : {}); re(); });
  if ($('#cfgLe')) $('#cfgLe').onchange = e => { c.ngayLe = e.target.value.split(/\n+/).map(parseDate).filter(Boolean).sort(); mark(); };
  bindCt(c, re, mark);
  $('#cfgSave').onclick = async () => { $$('#app input,#app select,#app textarea').forEach(e => e.blur()); await sleep(40); if (await luuCfg()) re(); };
  $('#cfgUndo').onclick = () => { S.cfgDraft = null; re(); };
};
/* Nạp / xuất Excel cho các bảng trong Cài đặt: nạp vào bản nháp, người dùng xem rồi bấm Lưu */
const KHOA_BANG = { chinhSach: ['ma', 'tu', 'ky', 'nam'], dmUuDai: ['ma'], hangHoa: ['ma'], misaDV: ['stt'], phiPS: ['ten'] };
const COT_BANG = { ma: /^ma\b|^sku/, ten: /^ten\b|dien giai|khoan thu/, dvt: /^dvt|don vi tinh/, gia: /^don gia|gia ban|^gia\b/, tu: /ap dung tu|^tu ngay/, den: /den ngay/, kt: /^tinh theo/, tien: /^so tien/, pct: /giam|mac dinh/, ky: /ky dong|khi dong/, nam: /nam hoc thu/, tran: /^tran/, soUD: /so ud/, gd: /^loai/, qd: /^so qd/, note: /ghi chu/, stt: /^stt/, hd: /tren hoa don/, tk: /^tk co/, thue: /^thue/, khoan: /^tru vao/, pv: /ap dung cho/, misa: /^ma dich vu/, ngung: /^tinh trang/ };
const nutBang = key => `<button data-xb="${key}">Tải danh mục (Excel)</button><label class="pri nut">Nạp từ Excel<input type="file" data-nb="${key}" accept=".xlsx,.xls,.csv" hidden></label>`;
const oBang = (ty, v) => ty === 'date' ? fd(v) : ty === 'pct' ? (v === '' || v == null ? '' : Math.round(v * 1000) / 10) : ty === 'pv' ? (v === 'chon' ? 'Bé được chọn' : 'Mọi bé') : ty === 'kt' ? KIEU_MUC.find(x => x[0] === (v || 'pct'))[1] : ty === 'khoanUD' ? tenKhoan(v) : ty === 'thue' ? KIEU_THUE.find(x => x[0] === (v || ''))[1] : ty === 'ngung' ? (v ? 'Ngừng dùng' : 'Đang dùng') : v ?? '';
function bindBang(c, re) {
  $$('[data-xb]').forEach(b => b.onclick = () => { const k = b.dataset.xb, [t, fs] = TABLES[k]; saveFile(`Danh_muc_${k}_${S.coSo}.xlsx`, xlsxBlob([[k, [fs.map(f => f[1]), ...(c[k] || []).map(x => fs.map(([f, , ty]) => oBang(ty, x[f])))]]])); });
  $$('[data-nb]').forEach(i => i.onchange = async () => {
    const key = i.dataset.nb, fs = TABLES[key][1], khoa = KHOA_BANG[key]; if (!i.files[0]) return;
    try {
      const { head, rows } = await docExcel(i.files[0], h => fs.filter(([k, l]) => h.some(x => norm(x) === norm(l) || COT_BANG[k].test(norm(x)))).length);
      const H = head.map(norm), cot = {}; const da = new Set();
      for (const [k, l] of fs) { let j = H.findIndex((x, n) => !da.has(n) && x === norm(l)); if (j < 0) j = H.findIndex((x, n) => !da.has(n) && COT_BANG[k].test(x)); if (j >= 0) { cot[k] = j; da.add(j); } }
      if (cot[khoa[0]] === undefined || (cot.ten === undefined && key !== 'chinhSach')) throw new Error(`không thấy cột "${fs.find(f => f[0] === khoa[0])[1]}" và cột tên. Bấm "Tải danh mục" để lấy mẫu`);
      const L = c[key] = c[key] || []; let sua = 0, them = 0, bo = 0;
      for (const x of rows) {
        const o = {};
        for (const [k, , ty] of fs) { if (cot[k] === undefined) continue; const raw = x[cot[k]]; if (raw === '' || raw == null) continue;
          o[k] = ty === 'date' ? parseDate(raw) : ty === 'money' ? num(raw) : ty === 'pct' ? (/%/.test(raw) || num(raw) > 1 ? num(String(raw).replace('%', '')) / 100 : num(raw)) : ty === 'num' ? num(raw)
            : ty === 'khoanUD' ? (KHOAN_UD.find(x => norm(x[1]) === norm(raw)) || [doanKhoan('mien ' + raw)])[0] : ty === 'thue' ? (/khong/.test(norm(raw)) ? '' : 'co') : ty === 'ngung' ? (/ngung/.test(norm(raw)) ? '1' : '')
            : ty === 'kyd' ? num(String(raw).replace(/\D/g, '')) : ty === 'kt' ? (/con/.test(norm(raw)) ? 'con' : /tien/.test(norm(raw)) ? 'giam' : 'pct') : ty === 'gd' ? (/dac biet/.test(norm(raw)) ? 'Đặc biệt' : 'Riêng') : ty === 'pv' ? (/chon/.test(norm(raw)) ? 'chon' : '') : String(raw).trim(); }
        if (!o[khoa[0]] || (key !== 'misaDV' && key !== 'chinhSach' && !o.ten && !L.some(y => y.ma === o.ma))) { bo++; continue; }
        if (key === 'dmUuDai') { if (!o.kt) { if (num(o.tien)) o.kt = 'giam'; else if (o.pct !== undefined) o.kt = 'pct'; } if (o.kt) o[laTien(o.kt) ? 'pct' : 'tien'] = ''; }
        const cu = L.find(y => khoa.every(k => norm(y[k]) === norm(o[k])));
        if (cu) { Object.assign(cu, o); sua++; } else if (key === 'misaDV') bo++; else { L.push(key === 'chinhSach' ? Object.assign({ pv: '' }, o) : key === 'phiPS' ? { ma: maPhi(), ...o } : o); them++; }
      }
      re(); toast(`Đã đọc file: thêm ${them}, cập nhật ${sua}${bo ? `, bỏ qua ${bo} dòng thiếu thông tin` : ''}. Xem lại rồi bấm "Lưu cài đặt"`, 7000);
    } catch (e) { toast('Không nạp được: ' + e.message, 7000); }
  });
}
function ctEditor(c) {
  const hetHan = p => p.den && p.den < todayS(); const an = !S.f.ctHet; const nHet = (c.chuongTrinh || []).filter(hetHan).length;
  return `<datalist id="dlNhom">${NHOM_CT.map(x => `<option value="${x}">`).join('')}</datalist>
  <p class="note">Mỗi chương trình theo 1 quyết định (VD "Chào hè 2027"), dành cho HS mới, xét theo <b>ngày đặt cọc</b>. Bé nhập học trước ngày 10 thì tháng nhập học tính là tháng đầu tiên của ưu đãi, từ ngày 10 trở đi thì tính thêm từ tháng sau. Biểu phí nhập học tự lấy chương trình đang chạy.</p>
  <div class="bar"><button class="pri" id="ctAdd">+ Thêm chương trình</button>${nHet ? `<label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="ctHet" ${an ? '' : 'checked'}> Hiện cả ${nHet} chương trình đã hết hạn</label>` : ''}<span class="sp"></span><button id="ctX">Xuất danh sách ưu đãi (Excel)</button></div>
  ${(c.chuongTrinh || []).map((p, i) => an && hetHan(p) ? '' : `<div class="card"><h2>${esc(p.ten || 'Chương trình mới')} ${hetHan(p) ? '<span class="badge">đã hết hạn</span>' : p.tu && p.tu > todayS() ? '<span class="badge y">sắp chạy</span>' : '<span class="badge g">đang chạy</span>'}</h2><div class="grid">
    ${[['ma', 'Mã'], ['ten', 'Tên chương trình'], ['qd', 'Số quyết định'], ['ngayQD', 'Ngày QĐ', 'date'], ['tu', 'Áp dụng HS đặt cọc từ ngày', 'date'], ['den', 'Đến ngày', 'date'], ['tran', 'Trần khi còn UĐ đặc biệt, năm thứ 1 (%)', 'pct'], ['tran2', 'Trần năm thứ 2 (%), trống = như năm 1', 'pct'], ['tran3', 'Trần từ năm thứ 3 (%), trống = như năm 2', 'pct'], ['soUD', 'Số UĐ tối đa', 'num'], ['note', 'Ghi chú']].map(([k, l, ty]) => `<label class="f"><span>${l}</span>${inputFor(ty, p[k], `data-ct="${i}" data-k="${k}" data-t="${ty || ''}"`)}</label>`).join('')}</div>
    <p class="note">${Object.values(S.hs).filter(h => h.ctMa === p.ma).length} bé đang áp dụng</p>
    <h3>Giảm học phí</h3>
    <div class="tbl"><table><thead><tr><th>Ưu đãi</th><th>Dành cho</th><th>Loại</th><th>Áp dụng khi đóng</th><th>% giảm riêng (trống = theo danh mục)</th><th>Hiệu lực (số tháng)</th><th>Hoặc đến ngày</th><th></th></tr></thead><tbody>
    ${(p.items || []).map((it, j) => { const a = (k, t) => `data-cti="${i}" data-j="${j}" data-k="${k}" data-t="${t}"`; return `<tr><td><select ${a('ud', '')} style="width:auto">${optList((c.dmUuDai || []).map(u => [u.ma, `${u.ma} – ${u.ten} (${HP.chuMuc(HP.mucUD(u))})`]), it.ud)}</select></td><td>${inputFor('nhom', it.nhom, a('nhom', ''))}</td><td>${inputFor('gd', it.gd, a('gd', 'gd'))}</td><td>${inputFor('kyd', it.ky, a('ky', 'kyd'))}</td><td>${inputFor('pct', it.pct, a('pct', 'pct'))}</td><td>${inputFor('num', it.thang, a('thang', 'num'))}</td><td>${inputFor('date', it.den, a('den', 'date'))}</td><td><button class="link" data-ctidel="${i}" data-j="${j}" aria-label="Xóa">✕</button></td></tr>`; }).join('') || '<tr><td colspan="8" class="muted">Chưa có</td></tr>'}
    </tbody></table></div><div class="bar"><button data-ctiadd="${i}">+ Thêm ưu đãi</button></div>
    <h3>Miễn phí / tặng kèm khi nhập học</h3>
    <div class="tbl"><table><thead><tr><th>Khoản được miễn hoặc tặng</th><th>Dành cho</th><th>Khi đóng học phí</th><th>Chữ in trên biểu phí</th><th></th></tr></thead><tbody>
    ${(p.qua || []).map((q, j) => { const a = k => `data-ctq="${i}" data-j="${j}" data-k="${k}"`; return `<tr><td>${inputFor('khoan', q.khoan, a('khoan'))}</td><td>${inputFor('nhom', q.nhom, a('nhom'))}</td><td>${inputFor('kytu', q.kyTu, a('kyTu'))}</td><td>${inputFor('w', q.chu, a('chu'))}</td><td><button class="link" data-ctqdel="${i}" data-j="${j}" aria-label="Xóa">✕</button></td></tr>`; }).join('') || '<tr><td colspan="5" class="muted">Chưa có. VD: tặng full set đồng phục khi đóng gói 6 hoặc 12 tháng</td></tr>'}
    </tbody></table></div><div class="bar"><button data-ctqadd="${i}">+ Thêm khoản miễn / tặng</button><span class="sp"></span><button class="danger" data-ctdel="${i}">Xóa chương trình</button></div></div>`).join('') || empty('Chưa có chương trình ưu đãi nào')}`;
}
function bindCt(c, re, mark) {
  const L = () => c.chuongTrinh;
  $$('[data-ct]').forEach(e => e.onchange = () => { L()[+e.dataset.ct][e.dataset.k] = readVal(e.dataset.t, e.value); mark(); });
  $$('[data-cti]').forEach(e => e.onchange = () => { L()[+e.dataset.cti].items[+e.dataset.j][e.dataset.k] = readVal(e.dataset.t, e.value); mark(); });
  $$('[data-ctidel]').forEach(b => b.onclick = () => { L()[+b.dataset.ctidel].items.splice(+b.dataset.j, 1); re(); });
  $$('[data-ctiadd]').forEach(b => b.onclick = () => { const p = L()[+b.dataset.ctiadd]; (p.items = p.items || []).push({ ud: '', nhom: '', gd: 'Đặc biệt', ky: '', pct: '', thang: 12, den: '' }); re(); });
  $$('[data-ctq]').forEach(e => e.onchange = () => { const q = L()[+e.dataset.ctq].qua[+e.dataset.j], ten = k => k === 'phiGhiDanh' ? 'Miễn phí ghi danh' : k === 'phiCoc' ? 'Miễn phí đặt cọc' : k === 'phiHocThu' ? 'Miễn phí 1 tuần học thử' : k === 'phiDongPhuc' ? 'Tặng full set đồng phục' : ''; if (e.dataset.k === 'khoan' && (!q.chu || q.chu === ten(q.khoan))) { q.khoan = e.value; q.chu = ten(e.value); return re(); } q[e.dataset.k] = e.value; mark(); });
  $$('[data-ctqdel]').forEach(b => b.onclick = () => { L()[+b.dataset.ctqdel].qua.splice(+b.dataset.j, 1); re(); });
  $$('[data-ctqadd]').forEach(b => b.onclick = () => { const p = L()[+b.dataset.ctqadd]; (p.qua = p.qua || []).push({ khoan: '', nhom: '', kyTu: '0', chu: '' }); re(); });
  $$('[data-ctdel]').forEach(b => b.onclick = () => { L().splice(+b.dataset.ctdel, 1); re(); });
  if ($('#ctHet')) $('#ctHet').onchange = e => { S.f.ctHet = e.target.checked; re(); };
  if ($('#ctX')) $('#ctX').onclick = () => { const ten = m => ((c.dmUuDai || []).find(u => u.ma === m) || {}).ten || m, H = ['Mã CT', 'Chương trình', 'Số QĐ', 'Đặt cọc từ', 'Đến ngày', 'Ưu đãi / khoản tặng', 'Dành cho', 'Loại', 'Khi đóng', 'Mức', 'Số tháng', 'Hoặc đến ngày'];
    saveFile(`Uu_dai_chuong_trinh_${S.coSo}.xlsx`, xlsxBlob([['Chuong trinh', [H, ...(L() || []).flatMap(p => [...(p.items || []).map(i => [p.ma, p.ten, p.qd, fd(p.tu), fd(p.den), ten(i.ud), i.nhom || 'Tất cả', i.gd, num(i.ky) ? i.ky + ' tháng' : 'Mọi kỳ', HP.chuMuc(HP.mucUD(i, (c.dmUuDai || []).find(u => u.ma === i.ud) || {})), i.thang, fd(i.den)]), ...(p.qua || []).map(q => [p.ma, p.ten, p.qd, fd(p.tu), fd(p.den), q.chu, q.nhom || 'Tất cả', 'Miễn / tặng', num(q.kyTu) ? 'Từ gói ' + q.kyTu + ' tháng' : 'Mọi gói', '', '', ''])])]],
      ['Danh muc uu dai', [TABLES.dmUuDai[1].map(f => f[1]), ...(c.dmUuDai || []).map(x => TABLES.dmUuDai[1].map(([f, , ty]) => oBang(ty, x[f])))]]])); };
  if ($('#ctAdd')) $('#ctAdd').onclick = () => { let n = 1; while ((L() || []).some(x => x.ma === 'CT' + n)) n++; (c.chuongTrinh = c.chuongTrinh || []).unshift({ ma: 'CT' + n, ten: '', tu: todayS(), items: [], qua: [] }); re(); };
}

/* ============================================================ NHẬP EXCEL DÙNG CHUNG */
const ngayThat = (y, m, d) => { const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return HP.toS(HP.toN(s)) === s ? s : ''; };   // 30/02 → không nhận
function parseDate(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) { const d = new Date(v.getTime() + 60e3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  if (typeof v === 'number' && v > 20000 && v < 80000) { const d = XLSX.SSF.parse_date_code(v); return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`; }
  // năm đứng trước (2027-01-05) phải xét trước, không thì bị đọc thành 27/01/2005
  const m2 = String(v).match(/(?<!\d)(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})(?!\d)/); if (m2) return ngayThat(+m2[1], +m2[2], +m2[3]);
  const m = String(v).match(/(?<!\d)(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4}|\d{2})(?!\d)/); return m ? ngayThat(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]) : '';
}
function parseMonth(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date || typeof v === 'number') return parseDate(v).slice(0, 7);
  const t = (y, m) => +m >= 1 && +m <= 12 ? `${y}-${m.padStart(2, '0')}` : '', n = String(v).match(/^\s*(\d{4})[\/\-.](\d{1,2})\s*$/), m = String(v).match(/(?<!\d)(\d{1,2})[\/\-.](\d{4})(?!\d)/); if (n) return t(n[1], n[2]); if (m) return t(m[2], m[1]);
  const d = parseDate(v); return d ? d.slice(0, 7) : '';
}
function matchStudent(text) {
  const hs = allHS(); const t = norm(text);
  // mã phải đứng riêng: "FLC.1" không được khớp vào "FLC.10"
  const byMa = hs.filter(h => { const code = norm(h.ma).replace(/\s/g, ''); return code && new RegExp('(?<![a-z0-9])' + code.split('').join(' ?') + '(?![0-9])').test(t); });
  if (byMa.length === 1) return [byMa[0].ma, 'mã HS'];
  if (byMa.length > 1) return ['', 'nội dung có ' + byMa.length + ' mã HS'];
  const coTen = hs.filter(h => h.ten && (' ' + t + ' ').includes(' ' + norm(h.ten) + ' '));
  const byName = coTen.filter(h => !coTen.some(x => norm(x.ten) !== norm(h.ten) && norm(x.ten).includes(norm(h.ten))));   // có bé "An" và bé "An Nhiên": lấy tên dài
  if (byName.length === 1) return [byName[0].ma, 'tên bé'];
  if (byName.length > 1) { const lop = byName.filter(h => h.lop && t.includes(norm(h.lop))); if (lop.length === 1) return [lop[0].ma, 'tên bé + lớp']; return ['', 'trùng tên ' + byName.length + ' bé']; }
  const byPH = hs.filter(h => h.tenKH && norm(String(h.tenKH).replace(/^.*?-\s*/, '')).length > 5 && t.includes(norm(String(h.tenKH).replace(/^.*?-\s*/, ''))));
  if (byPH.length === 1) return [byPH[0].ma, 'tên PH'];
  return ['', ''];
}
function resolveStudent(ma, ten, nd) {
  if (ma) { const h = hsByMa(String(ma).trim()) || allHS().find(x => norm(x.ma) === norm(ma)); if (h) return [h.ma, 'mã HS']; }
  if (ten) { const L = allHS().filter(h => norm(h.ten) === norm(ten)); if (L.length === 1) return [L[0].ma, 'họ tên']; if (L.length > 1) return ['', `trùng tên ${L.length} bé`]; }
  if (nd) return matchStudent(nd);
  return ['', ma || ten ? 'không tìm thấy' : ''];
}
const F = (k, l, re, type = 'text', ex) => ({ k, l, re, type, ex });
const fMa = F('ma', 'Mã HS', [/^ma hs$|ma hoc sinh|^ma$/]), fTen = F('ten', 'Họ tên bé', [/ho ten|ten be|ten hoc sinh|^ten$|^ho va ten/]);
const PSF0 = [['tm1', 'Trông muộn 17h30-17h59 (lần)'], ['tm2', 'Trông muộn 18h-18h14 (lần)'], ['tm3', 'Trông muộn 18h15-18h29 (lần)'], ['tm4', 'Trông muộn 18h30-19h29 (lần)'], ['tm5', 'Trông muộn 19h30-20h29 (lần)'], ['nm', 'Nộp muộn (ngày)'], ['clb', 'CLB thứ 7 (đ)'], ['adjCP', 'Điều chỉnh ngày hoàn bán trú (+/-)'], ['ptt', 'Điều chỉnh PTT (+/- đ)'], ['hl', 'Điều chỉnh học liệu (+/- đ)'], ['khac', 'Phí khác (đ)'], ['khacND', 'Nội dung phí khác'], ['hoan', 'Hoàn khác / voucher (đ)'], ['hoanND', 'Nội dung hoàn']];
// phí phát sinh nhà trường tự thêm trong Cài đặt; khoản "Ngừng dùng" chỉ còn hiện ở kỳ đã có số liệu
const phiThemPS = kyId => (S.cfg.phiPS || []).filter(p => p.ma && p.ten && (!p.ngung || Object.values(S.phatsinh).some(x => x.kyId === kyId && num(x['x_' + p.ma]))));
const PSF = (kyId = (curKy() || {})._id) => { const i = PSF0.findIndex(x => x[0] === 'clb') + 1; return [...PSF0.slice(0, i), ...phiThemPS(kyId).map(p => ['x_' + p.ma, `${p.ten} (${num(p.gia) ? String(p.dvt || 'lần').toLowerCase() : 'đ'})`, p]), ...PSF0.slice(i)]; };
const isMoneyPS = k => ['ptt', 'hl', 'khac', 'hoan', 'clb'].includes(k) || (k.startsWith('x_') && !num(((S.cfg.phiPS || []).find(p => 'x_' + p.ma === k) || {}).gia));
// trông muộn có 5 khung giờ gần giống nhau: so cả khung giờ, hoặc đúng trọn giờ bắt đầu
const mauTM = l => { const t = norm(l).replace(/ lan$/, ''), gio = x => x.replace(/\b(\d\d)h(?=\s|$)/g, '$1h(?:00)?'); return [new RegExp('^' + gio(t) + '( |$)'), new RegExp('^' + gio(t.split(' ').slice(0, 3).join(' ')) + '( lan)?$')]; };
const IMP = {
  hs: { title: 'học sinh', student: false, fields: [fMa, fTen, F('lop', 'Lớp', [/^lop/]), F('ngaySinh', 'Ngày sinh', [/ngay sinh|sinh nhat/], 'date'), F('nhapHoc', 'Ngày nhập học', [/nhap hoc|ngay vao/], 'date'), F('ngayCoc', 'Ngày đặt cọc', [/ngay.*coc/], 'date'), F('tienCoc', 'Tiền đặt cọc đã thu (0 = miễn cọc)', [/tien.*coc|coc da thu|^(dat )?coc$/], 'money'), F('trangThai', 'Trạng thái', [/trang thai/]), F('maKH', 'Mã KH MISA', [/ma kh|ma khach/]), F('tenKH', 'Tên phụ huynh', [/^(?!ngay).*(phu huynh|khach hang|ten ph|bo me)/]), F('sdt', 'SĐT', [/sdt|dien thoai|phone/]), F('email', 'Email', [/email|mail/]), F('cccd', 'MST/CCCD', [/cccd|mst|ma so thue|cmnd/]), F('diaChi', 'Địa chỉ', [/dia chi/]), F('hpGoc', 'HP gốc/tháng', [/hp goc|hoc phi goc|muc hoc phi/], 'money'), F('ky', 'Kỳ đóng (tháng, trống = chưa đăng ký)', [/ky dong|ky dang ky|goi dong/], 'num'), F('hpDenDau', 'Đã đóng HP đến ngày', [/dong hp den|da dong|hp den/], 'date'), F('soDuDau', 'Số dư (+ còn nợ, − đã đóng trước / nộp thừa)', [/so du|cong no|con no/], 'money')],
    sua: r => { if (r._has.trangThai) { const t = TT.find(x => norm(x) === norm(r.trangThai)); if (t) r.trangThai = t; else return `Trạng thái "${r.trangThai}" chưa đúng, chỉ nhận: ${TT.join(', ')}`; } return ''; },
    check: r => num(r.tienCoc) < 0 ? 'Tiền đặt cọc không được âm' : r.ky && ![1, 3, 6, 12].includes(num(r.ky)) ? 'Kỳ đóng chỉ nhận 1, 3, 6, 12. Đóng số tháng khác thì chọn "Kỳ khác" ở trang Học phí & ưu đãi từng bé' : !r.ma ? 'Thiếu mã HS' : (!r.ten && !hsByMa(r.ma)) ? 'Thiếu họ tên' : thieuNgay(Object.assign({}, hsByMa(r.ma), r.ngaySinh ? { ngaySinh: r.ngaySinh } : {}, r.nhapHoc ? { nhapHoc: r.nhapHoc } : {})),
    note: r => hsByMa(r.ma) ? 'Cập nhật' : 'Thêm mới',
    apply: async r => { const h = hsByMa(r.ma); const d = h ? clone(h) : { ma: r.ma, trangThai: 'Đang học', uuDai: [], csMa: 'HIENHANH', ky: '' }; delete d._id;
      for (const f of IMP.hs.fields) if (r[f.k] !== '' && r[f.k] != null && !(f.type === 'money' && !r[f.k])) d[f.k] = r[f.k];
      if (r._has.tienCoc && !qtChot(r.ma)) Object.assign(d, suaCoc(d, r.tienCoc)); else if (h) d.tienCoc = h.tienCoc;
      return put(`${base()}/hs/${safe(d.ma)}`, d); } },
  sodu: { title: 'học phí đã đóng và số dư lần đầu', student: true, fields: [fMa, fTen, F('den', 'Đã đóng HP đến ngày', [/dong hp den|da dong|hp den|den ngay/], 'date'), F('soDu', 'Số dư (+ còn nợ, − đã đóng trước / nộp thừa)', [/so du|cong no|con no|con lai/], 'money'), F('note', 'Ghi chú', [/ghi chu|note/])],
    apply: async r => patchHS(r.ma, Object.assign(r.den ? { hpDenDau: r.den } : {}, r._has.soDu ? { soDuDau: r.soDu } : {}, r.note ? { soDuNote: r.note } : {})) },
  coc: { title: 'tiền đặt cọc', student: true, fields: [fMa, fTen, F('ngayCoc', 'Ngày nộp cọc', [/^ngay/], 'date'), F('tienCoc', 'Số tiền cọc đã thu', [/tien coc|so tien|dat coc|^coc/], 'money'), F('note', 'Ghi chú', [/ghi chu/])],
    check: r => !r._has.tienCoc ? 'Thiếu số tiền cọc (miễn cọc thì ghi 0)' : num(r.tienCoc) < 0 ? 'Số tiền cọc không được âm' : qtChot(r.ma) ? 'Bé đã chốt quyết toán' : '',
    apply: r => { const h = hsByMa(r.ma) || {}; return patchHS(r.ma, { ...suaCoc(h, r.tienCoc), ...(r.ngayCoc ? { ngayCoc: r.ngayCoc } : {}), ...(r.note ? { cocGhiChu: r.note } : {}) }); } },
  tienan: { title: 'tiền ăn', student: true, extra: 'thang', fields: [fMa, fTen, F('thang', 'Tháng (mm/yyyy, trống = tháng đang chọn)', [/^thang( |$)/], 'month'), F('cp', 'Nghỉ có phép (ngày)', [/co phep|nghi cp|^cp$/], 'num'), F('kp', 'Nghỉ không phép (ngày)', [/khong phep|nghi kp|^kp$/], 'num'), F('an', 'Ngày ăn thực tế', [/an thuc te|so ngay an|ngay di hoc/], 'num'), F('note', 'Ghi chú', [/ghi chu/])],
    // ô trống trong file = giữ số đang có; dòng trống hết thì bỏ qua
    gop: (r, key) => { const cu = (taCua(r.ma).months || {})[key] || {}, x = { cp: r._has.cp ? num(r.cp) : num(cu.cp), kp: r._has.kp ? num(r.kp) : num(cu.kp), note: r._has.note ? r.note : cu.note || '' }, an = r._has.an ? num(r.an) : cu.an; return an === undefined ? x : { ...x, an }; },
    boQua: r => ['cp', 'kp', 'an', 'note'].some(k => r._has[k]) ? '' : 'Dòng trống, giữ nguyên số đang có',
    check: (r, I) => { const key = r.thang || (I || {}).thang, h = hsByMa(r.ma); if (!key || !h) return ''; if (daKhoa('ta_' + key)) return `Sổ tháng ${fm(key + '-01')} đã khóa`;
      const hoc = HP.schoolDays(ctxBe(), h, HP.toN(key + '-01')), l = HP.soNgayLech(hoc, IMP.tienan.gop(r, key)); return l ? chuLech(l, hoc) : ''; },
    apply: async (r, I) => { const key = r.thang || I.thang; const t = clone(Object.values(S.tienan).find(x => x.ma === r.ma) || { ma: r.ma, months: {} }); delete t._id; t.months = t.months || {};
      t.months[key] = IMP.tienan.gop(r, key); return put(`${base()}/tienan/${safe(r.ma)}`, t); } },
  phatsinh: { title: 'phát sinh', student: true, extra: 'ky', check: (r, I) => I && daKhoa('ps_' + I.ky) ? 'Sổ phát sinh của kỳ này đã khóa' : '', get fields() { return [fMa, fTen, ...PSF((S.imp || {}).ky || undefined).map(([k, l, p]) => F(k, l, p ? [new RegExp('^' + norm(l) + '$'), new RegExp('^' + norm(p.ten) + '$')] : /^tm\d$/.test(k) ? mauTM(l) : [new RegExp('^' + norm(l).split(' ').slice(0, 3).join(' '))], /ND$/.test(k) && !p ? 'text' : isMoneyPS(k) ? 'money' : 'num'))]; },
    apply: async (r, I) => { const id = `${I.ky}__${safe(r.ma)}`; const p = Object.assign({ ma: r.ma, kyId: I.ky }, clone(S.phatsinh[id] || {})); delete p._id;
      PSF(I.ky).forEach(([k]) => { if (r._has[k]) p[k] = r[k]; }); return put(`${base()}/phatsinh/${id}`, p); } },
  dongphuc: { title: 'đồng phục', student: true, extra: 'ky', fields: [fMa, fTen, F('hh', 'Mã hàng hoặc tên hàng', [/ma hang|mat hang|ten hang|hang hoa/]), F('sl', 'Số lượng', [/so luong|^sl$/], 'num'), F('gia', 'Đơn giá (trống = theo danh mục)', [/don gia|gia/], 'money')],
    check: (r, I) => { const it = findHH(r.hh); return I && daKhoa('dp_' + I.ky) ? 'Sổ đồng phục của kỳ này đã khóa' : !it ? 'Không có mặt hàng này trong danh mục' : !(num(r.gia) || num(it.gia)) ? 'Chưa có đơn giá' : ''; },
    apply: async (r, I, i) => { const it = findHH(r.hh); return put(`${base()}/dongphuc/D${Date.now()}_${i}`, { ngay: todayS(), ma: r.ma, hh: it.ma, ten: it.ten, dvt: it.dvt, sl: num(r.sl) || 1, gia: num(r.gia) || num(it.gia), kyId: I.ky }); } },
  sothu: { title: 'khoản thu (sao kê ngân hàng hoặc bảng thu)', student: true, extra: 'kythu', fields: [F('ngay', 'Ngày', [/ngay giao dich/, /ngay|date/], 'date'), F('tien', 'Số tiền', [/ghi co|credit|tien vao/, /so tien|thanh tien|amount/, /tien/], 'money'), F('nd', 'Nội dung', [/noi dung|dien giai|mo ta|description|chi tiet|ghi chu/]), fMa, fTen, F('hinhThuc', 'Hình thức', [/hinh thuc/])],
    keep: r => num(r.tien) > 0,
    dup: r => Object.values(S.sothu).some(x => x.ngay === r.ngay && num(x.tien) === num(r.tien) && x.ma === r.ma),
    apply: async (r, I, i) => put(`${base()}/sothu/I${Date.now()}_${i}`, { ngay: r.ngay, ma: r.ma, tien: num(r.tien), hinhThuc: r.hinhThuc || 'Chuyển khoản', kyId: kyChoBe(I.ky, r.ma), note: String(r.nd || '').slice(0, 200), tao: todayS(), nguon: I.name }) },
};
const thieuNgay = h => !h.ngaySinh ? 'Thiếu ngày sinh' : !h.nhapHoc ? 'Thiếu ngày nhập học' : h.nhapHoc <= h.ngaySinh ? 'Ngày nhập học phải sau ngày sinh' : '';
const findHH = v => { const L = S.cfg.hangHoa || []; return L.find(x => norm(x.ma) === norm(v)) || L.find(x => norm(x.ten) === norm(v)); };
async function patchHS(ma, patch) { const h = hsByMa(ma); if (!h) return false; const d = Object.assign(clone(h), patch); delete d._id; return put(`${base()}/hs/${safe(ma)}`, d); }
function impBox(key, help = '') {
  return `<div class="drop" id="ib-${key}"><div class="bar" style="margin:0"><b>Nạp ${IMP[key].title} từ Excel</b><span class="sp"></span><button data-tpl="${key}">Tải file mẫu</button><label class="pri" style="display:inline-flex;align-items:center;padding:7px 14px;border-radius:8px;background:var(--pri);color:#fff;font-weight:600;cursor:pointer;min-height:38px">Chọn file…<input type="file" data-impf="${key}" accept=".xlsx,.xls,.csv" hidden></label></div>${help ? `<p class="note">${help}</p>` : ''}<div id="imp-${key}"></div></div>`;
}
function bindImp(key, opts = {}) {
  const b = $(`[data-tpl="${key}"]`); if (!b) return;
  b.onclick = () => { if (key === 'tienan') return mauTienAn(opts.thang); const sp = IMP[key]; const h = allHS()[0] || {};
    const ex = sp.fields.map(f => f.k === 'ma' ? h.ma || 'FLC.0001' : f.k === 'ten' ? h.ten || 'Nguyễn Văn A' : f.k === 'lop' ? h.lop || '' : f.type === 'date' ? '01/01/2027' : f.type === 'month' ? '' : f.type === 'money' ? (f.k === 'soDu' ? 1500000 : f.k === 'tienCoc' ? goiYCoc() : f.k === 'tien' ? 25000000 : '') : f.type === 'num' ? (f.k === 'ky' ? 3 : '') : '');
    saveFile(`Mau_nhap_${key}.xlsx`, xlsxBlob([['Nhap lieu', [sp.fields.map(f => f.l), ex]]])); };
  $(`[data-impf="${key}"]`).onchange = e => readImp(key, e.target.files[0], opts);
  if (S.imp && S.imp.key === key) drawImp();
}
// đọc sheet đầu, tự tìm dòng tiêu đề (dòng khớp nhiều cột nhất trong 30 dòng đầu)
async function docExcel(file, score) {
  const wb = /\.csv$/i.test(file.name) ? XLSX.read(await file.text(), { type: 'string', raw: true }) : XLSX.read(await file.arrayBuffer(), { cellDates: true });
  const aoa = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' }); if (!aoa.length) throw new Error('file trống');
  let hr = 0, best = -1; aoa.slice(0, 30).forEach((r, i) => { const s = score(r.map(String)); if (s > best) { best = s; hr = i; } });
  return { head: aoa[hr].map(c => String(c).trim()), rows: aoa.slice(hr + 1).filter(r => r.some(x => String(x).trim())) };
}
async function readImp(key, file, opts) {
  if (!file) return;
  try {
    const sp = IMP[key];
    const { head, rows } = await docExcel(file, r => sp.fields.filter(f => r.some(c => f.re.some(re => re.test(norm(c))))).length); const used = new Set(); const c = {}, H = head.map(norm);
    // cột trùng trọn tên (mẫu nhập, file xuất từ phần mềm) lấy trước, còn lại mới đoán
    for (const f of sp.fields) { const ten = [f.l, ...(key === 'hs' ? [...HS_FORM, ...HS_DAU].filter(x => x[0] === f.k).map(x => x[1]) : [])].map(norm), i = H.findIndex((h, j) => h && !used.has(j) && ten.includes(h)); c[f.k] = i; if (i >= 0) used.add(i); }
    for (const f of sp.fields) { if (c[f.k] >= 0) continue; for (const re of f.re) { const i = head.findIndex((h, j) => !used.has(j) && re.test(norm(h)) && !/ghi no|debit|rut/.test(norm(h))); if (i >= 0) { c[f.k] = i; used.add(i); break; } } }
    S.imp = Object.assign({ key, name: file.name, head, rows, c, ky: opts.ky || (curKy() || {})._id || 'DAU', thang: opts.thang || '' }, S.imp && S.imp.key === key ? { ky: S.imp.ky, thang: S.imp.thang } : {});
    if (opts.ky) S.imp.ky = opts.ky; if (opts.thang) S.imp.thang = opts.thang;
    buildImp(); drawImp();
  } catch (e) { toast('Không đọc được file: ' + e.message, 5000); }
}
function buildImp() {
  const I = S.imp; const sp = IMP[I.key];
  I.list = I.rows.map(r => {
    const o = { _has: {}, _loi: '' };
    for (const f of sp.fields) { const i = I.c[f.k]; const raw = i >= 0 ? r[i] : ''; o._has[f.k] = i >= 0 && String(raw).trim() !== '';
      o[f.k] = f.type === 'date' ? parseDate(raw) : f.type === 'month' ? parseMonth(raw) : f.type === 'money' ? num(raw) : f.type === 'num' ? (raw === '' ? '' : num(raw)) : String(raw ?? '').trim();
      if ((f.type === 'money' || f.type === 'num') && o._has[f.k] && !/^\s*[-–]\s*$/.test(raw)) { const n = docSo(raw); if (isNaN(n)) o._loi = o._loi || `"${String(raw).trim()}" ở cột ${f.l} không phải số`; else if (n < 0 && !/^(soDu|soDuDau|adjCP|ptt|hl|tien)$/.test(f.k)) o._loi = o._loi || `Cột ${f.l} không nhận số âm`; } }
    if (sp.sua) o._loi = o._loi || sp.sua(o);
    if (sp.student) { const [ma, how] = resolveStudent(o.ma, o.ten, o.nd); o.ma = ma; o.how = how; }
    return o;
  }).filter(o => !sp.keep || sp.keep(o));
  if (I.key === 'hs') { const dem = {}; I.list.forEach(o => { if (o.ma) dem[safe(o.ma)] = (dem[safe(o.ma)] || 0) + 1; }); I.list.forEach(o => { if (o.ma && dem[safe(o.ma)] > 1) o._loi = o._loi || 'Trùng mã HS trong file'; }); }
  I.list.forEach(o => kiemDong(o, I));
}
function kiemDong(o, I) {
  const sp = IMP[I.key]; o.bo = sp.boQua ? sp.boQua(o) : '';
  o.err = sp.student && !o.ma ? 'Chưa xác định học sinh' : o._loi || (!o.bo && sp.check ? sp.check(o, I) : ''); o.dup = sp.dup ? sp.dup(o) : false; o.on = !o.err && !o.dup && !o.bo;
}
function drawImp() {
  const I = S.imp; const el = I && $('#imp-' + I.key); if (!el) return; const sp = IMP[I.key];
  const colSel = f => `<label class="f"><span>${esc(f.l)}</span><select data-ic="${f.k}">${optList([[-1, '(không có)'], ...I.head.map((h, i) => [i, h || 'Cột ' + (i + 1)])], I.c[f.k], false)}</select></label>`;
  const nOn = I.list.filter(x => x.on).length;
  const show = sp.fields.filter(f => I.c[f.k] >= 0 && !(sp.student && (f.k === 'ma' || f.k === 'ten')));
  const fmt = (f, v) => f.type === 'date' ? fd(v) : f.type === 'money' ? money(v) : f.type === 'month' ? (v ? fm(v + '-01') : '') : esc(v);
  el.innerHTML = `<p><b>${esc(I.name)}</b>: ${I.list.length} dòng, ${nOn} dòng sẵn sàng nhập${I.list.some(x => x.err) ? `, <span class="warn">${I.list.filter(x => x.err).length} dòng cần xem lại</span>` : ''}.</p>
  ${sp.extra === 'ky' || sp.extra === 'kythu' ? `<div class="bar"><span>Ghi vào kỳ thu</span><select id="iKy" style="width:auto">${kyOpts(I.ky, sp.extra === 'kythu' ? [['DAU', `Trả nợ đầu kỳ (trước ${fd(HP.toN(soDuNgay()) + 1)})`]] : [])}</select></div>` : ''}
  ${sp.extra === 'thang' ? `<div class="bar"><span>Tháng (khi file không có cột tháng)</span><input type="month" id="iTh" value="${esc(I.thang)}" style="width:auto"></div>` : ''}
  <details><summary class="muted" style="cursor:pointer">Ghép cột (phần mềm tự đoán, sửa nếu sai)</summary><div class="grid" style="margin-top:8px">${sp.fields.map(colSel).join('')}</div></details>
  <div class="tbl" style="margin-top:8px;max-height:50vh"><table><thead><tr><th>Nhập</th>${sp.student ? '<th>Học sinh</th>' : '<th>Mã HS</th><th>Họ tên</th>'}${show.map(f => `<th>${esc(f.l)}</th>`).join('')}<th>Kết quả</th></tr></thead><tbody>
  ${I.list.slice(0, 400).map((x, i) => `<tr><td><input type="checkbox" data-io="${i}" ${x.on ? 'checked' : ''} ${x.err || x.bo ? 'disabled' : ''}></td>
    ${sp.student ? `<td><select data-hs data-im="${i}" style="min-width:220px">${hsOptions(x.ma)}</select><small class="muted">${esc(x.how)}</small></td>` : `<td>${esc(x.ma)}</td><td>${esc(x.ten)}</td>`}
    ${show.map(f => `<td class="${f.type === 'money' || f.type === 'num' ? 'r' : 'wrap'}" style="max-width:340px">${fmt(f, x[f.k])}</td>`).join('')}
    <td>${x.err ? `<span class="warn">${esc(x.err)}</span>` : x.dup ? '<span class="warn">Có thể trùng khoản đã nhập</span>' : x.bo ? `<span class="muted">${esc(x.bo)}</span>` : sp.note ? esc(sp.note(x)) : ''}</td></tr>`).join('')}
  </tbody></table></div>
  <div class="bar"><button class="pri" id="impGo" ${nOn ? '' : 'disabled'}>Nhập ${nOn} dòng</button><button id="impX">Bỏ</button><span id="impP" class="muted"></span></div>`;
  $$('[data-ic]').forEach(s => s.onchange = () => { I.c[s.dataset.ic] = +s.value; buildImp(); drawImp(); });
  $$('[data-io]').forEach(c => c.onchange = () => { I.list[+c.dataset.io].on = c.checked; $('#impGo').textContent = `Nhập ${I.list.filter(x => x.on).length} dòng`; });
  $$('[data-im]').forEach(s => s.onchange = () => { const x = I.list[+s.dataset.im]; x.ma = s.value; x.how = 'chọn tay'; kiemDong(x, I); drawImp(); });
  if ($('#iKy')) $('#iKy').onchange = e => { I.ky = e.target.value; };
  if ($('#iTh')) $('#iTh').onchange = e => { I.thang = e.target.value; buildImp(); drawImp(); };
  $('#impX').onclick = () => { S.imp = null; el.innerHTML = ''; };
  $('#impGo').onclick = async () => {
    if ((sp.extra === 'ky') && !kyById(I.ky)) return toast('Chọn kỳ thu');
    if (sp.extra === 'thang' && !I.thang && I.list.some(x => x.on && !x.thang)) return toast('Chọn tháng');
    const go = I.list.filter(x => x.on); let n = 0; S.busy = true; $('#impGo').disabled = true;
    for (let i = 0; i < go.length; i++) { if (await sp.apply(go[i], I, i)) n++; const p = $('#impP'); if (p) p.textContent = `Đã nhập ${n}/${go.length}…`; await sleep(25); }
    S.busy = false; toast(`Đã nhập ${n} dòng`); S.imp = null; render(true);
  };
}

/* ============================================================ HỒ SƠ HỌC SINH */
const TT = ['Đang học', 'Bảo lưu', 'Nghỉ học', 'Ra trường'];
// nhập 1 lần khi bắt đầu dùng phần mềm; sau đó phần mềm tự theo dõi
const HS_DAU = [['hpDenDau', 'Đã đóng học phí đến ngày', 'date'], ['soDuDau', 'Số dư: dương là còn nợ, âm là đã đóng trước / nộp thừa', 'money'], ['soDuLa', 'Nếu số dư âm thì đó là', 'sd'], ['soDuNote', 'Ghi chú']];
const HS_FORM = [['ma', 'Mã HS'], ['ten', 'Họ tên bé'], ['lop', 'Lớp'], ['ngaySinh', 'Ngày sinh', 'date'], ['nhapHoc', 'Ngày nhập học', 'date'], ['ngayCoc', 'Ngày đặt cọc (để xét chương trình ưu đãi)', 'date'], ['tienCoc', 'Tiền đặt cọc đã thu (0 = miễn cọc)', 'money'], ['trangThai', 'Trạng thái', 'sel'], ['raTruong', 'Ngày ra trường / ngày nghỉ học (nếu khác 30/6 năm bé 6 tuổi)', 'date'], ['hocThem', 'Học thêm sau tốt nghiệp đến ngày', 'date'], ['nghiDuKien', 'Ngày nghỉ dự kiến (phụ huynh báo trước, kỳ thu chỉ tính đến ngày này)', 'date'], ['blTu', 'Bảo lưu từ ngày', 'date'], ['blDen', 'Bảo lưu đến ngày', 'date'], ['maKH', 'Mã khách hàng MISA'], ['tenKH', 'Tên phụ huynh (in hóa đơn)'], ['sdt', 'Số điện thoại'], ['email', 'Email'], ['cccd', 'MST / CCCD'], ['diaChi', 'Địa chỉ'], ['ghiChu', 'Ghi chú']];
VIEWS['hoc-sinh'] = app => {
  const hs = allHS(); const f = S.f;
  const list = filterHS(hs, S.q, { lop: f.lop, tt: f.tt ?? 'Đang học' });
  app.innerHTML = `${ph('Hồ sơ học sinh', 'Thông tin bé và thông tin xuất hóa đơn. Học phí và ưu đãi đặt ở bước 3.', '<button class="pri" id="addHS">+ Thêm học sinh</button>')}
  <div class="bar"><input id="hq" placeholder="Tìm mã, tên bé, lớp, phụ huynh, SĐT…" value="${esc(S.q)}" style="max-width:320px">
  <select id="hl" style="width:auto">${optList([['', 'Tất cả lớp'], ...lopList()], f.lop, false)}</select>
  <select id="ht" style="width:auto">${optList([['', 'Mọi trạng thái'], ...TT], f.tt ?? 'Đang học', false)}</select><span class="sp"></span><span class="muted">${list.length} bé</span><button id="hx">Xuất Excel</button></div>
  <div class="tbl"><table><thead><tr><th>Mã</th><th>Họ tên</th><th>Lớp</th><th>Ngày sinh</th><th>Nhập học</th><th>Trạng thái</th><th>Phụ huynh</th><th>SĐT</th><th>Mã KH MISA</th></tr></thead><tbody>
  ${list.map(h => `<tr class="click" data-ma="${esc(h.ma)}"><td class="nw">${esc(h.ma)}</td><td><b>${esc(h.ten)}</b></td><td>${esc(h.lop)}</td><td>${fd(h.ngaySinh) || '<span class="warn">thiếu</span>'}</td><td>${fd(h.nhapHoc)}</td><td><span class="badge ${h.trangThai === 'Đang học' ? 'g' : ''}">${esc(h.trangThai || '')}</span></td><td>${esc(h.tenKH)}</td><td class="nw">${esc(h.sdt)}</td><td>${h.maKH ? esc(h.maKH) : '<span class="warn">thiếu</span>'}</td></tr>`).join('') || '<tr><td colspan="9" class="muted">Không có học sinh phù hợp</td></tr>'}
  </tbody></table></div>
  <h3>Nạp danh sách từ Excel</h3>${impBox('hs', 'Có mã HS thì cập nhật hồ sơ đó (chỉ ghi đè ô có dữ liệu), mã mới thì thêm học sinh. Bắt buộc có ngày sinh và ngày nhập học.')}
  <details ${S.imp && S.imp.key === 'sodu' ? 'open' : ''} style="margin-top:12px"><summary style="cursor:pointer"><b>Lần đầu dùng phần mềm: nạp nhanh học phí đã đóng và số dư từ Excel</b></summary><p class="note">Chỉ làm 1 lần. Sau đó phần mềm tự chuyển nợ hoặc tiền thừa và ngày đã đóng học phí sang kỳ sau. Sửa từng bé thì bấm tên bé ở bảng trên.</p>${impBox('sodu', 'File gồm mã HS (hoặc họ tên), ngày đã đóng học phí đến, số dư. Học phí đóng trước thì quan trọng nhất là cột ngày. Ô trống giữ nguyên.')}</details>`;
  timNgay('#hq');
  $('#hl').onchange = e => { f.lop = e.target.value; render(true); };
  $('#ht').onchange = e => { f.tt = e.target.value; render(true); };
  $('#addHS').onclick = () => editHS(null);
  $$('tr.click').forEach(tr => tr.onclick = () => editHS(tr.dataset.ma));
  $('#hx').onclick = () => saveFile(`Hoc_sinh_${S.coSo}.xlsx`, xlsxBlob([['Hoc sinh', [[...HS_FORM, ...HS_DAU.filter(x => x[0] !== 'soDuLa')].map(x => x[1]), ...list.map(h => [...HS_FORM, ...HS_DAU.filter(x => x[0] !== 'soDuLa')].map(([k, , t]) => t === 'date' ? fd(h[k]) : h[k] ?? ''))]]]));
  bindImp('hs'); bindImp('sodu');
};
async function editHS(ma, san = {}) {   // san: thông tin điền sẵn khi bé học lại
  const h = ma ? clone(hsByMa(ma)) : { ...san, ma: '', ten: '', trangThai: 'Đang học', ky: '', uuDai: [], csMa: 'HIENHANH', tienCoc: goiYCoc() }; if (san.hoSoCu) ask.dau = `<p class="note">Bé học lại sau khi đã quyết toán: đóng lại ghi danh, đặt cọc theo biểu phí hiện hành. Hồ sơ cũ: <b>${esc(san.hoSoCu)}</b></p>`;
  const o1 = ([k, l, t]) => `<label class="f"><span>${l}${['ma', 'ten', 'ngaySinh', 'nhapHoc'].includes(k) ? ' <b class="warn">*</b>' : ''}</span>${t === 'sel' ? `<select data-hf="${k}">${optList(TT, h[k], false)}</select>` : t === 'sd' ? `<select data-hf="${k}">${optList([['', num(h.soDuDau) < 0 ? 'Tự nhận: ' + (laHPTruoc(h) ? 'học phí đóng trước' : 'tiền nộp thừa') : 'Tự nhận theo số tiền'], ['hp', 'Học phí đóng trước: không trừ vào khoản khác'], ['thua', 'Tiền nộp thừa: trừ vào kỳ tới']], h[k], false)}</select>` : `<input data-hf="${k}" ${t === 'date' ? 'type="date"' : t === 'money' ? 'class="n" data-tien' : ''} value="${esc(t === 'money' ? (h[k] === '' || h[k] == null ? '' : money(h[k])) : h[k] ?? '')}" ${k === 'ma' && ma ? 'readonly' : ''}>`}</label>`;
  const dau = ask.dau || (h.hoSoCu ? `<p class="note">Hồ sơ cũ: <b>${esc(h.hoSoCu)}</b></p>` : ''); ask.dau = '';
  const html = `${dau}<div class="grid">${HS_FORM.map(o1).join('')}</div>
  <h3>Khi bắt đầu dùng phần mềm <span class="muted">(nhập 1 lần, bé mới thì bỏ trống)</span></h3><div class="grid">${HS_DAU.map(o1).join('')}</div>
  <p class="note">Phụ huynh đã đóng học phí trước: nhập <b>Đã đóng học phí đến ngày</b>, kỳ thu sẽ không thu lại và chỉ còn bán trú, trông muộn, đồng phục… Tiền học phí đóng trước không bị trừ vào các khoản đó.</p>
  ${ma ? `<p class="note"><a href="#uu-dai" id="goUD">Xem học phí & ưu đãi của bé →</a> &nbsp; <a href="#quyet-toan" id="goQT">Quyết toán nghỉ học / ra trường →</a></p><label style="display:flex;gap:8px;align-items:center;margin-top:8px" class="warn"><input type="checkbox" data-hf="_del"> Xóa hồ sơ này (lịch sử thu tiền vẫn giữ)</label>` : ''}`;
  const docO = b => { const o = {}; b.querySelectorAll('[data-hf]').forEach(e => o[e.dataset.hf] = e.type === 'checkbox' ? e.checked : 'tien' in e.dataset ? (e.value.trim() === '' ? '' : num(e.value)) : e.value.trim()); return o; }; let goc = {};
  ask.after = b => { goc = docO(b); const g = b.querySelector('#goUD'); if (g) g.onclick = async e => { e.preventDefault(); $('#dlg').close(); if (!(await chonBeUD(ma))) return; if (route() === 'uu-dai') render(true); else location.hash = 'uu-dai'; }; const q = b.querySelector('#goQT'); if (q) q.onclick = e => { e.preventDefault(); $('#dlg').close(); moQT(ma); }; };
  const r = await ask(ma ? h.ten : 'Thêm học sinh', html, 'Lưu', docO,
    b => { const g = k => b.querySelector(`[data-hf=${k}]`), v = k => (g(k) ? g(k).value.trim() : ''); if (g('_del') && g('_del').checked) return ''; return !v('ma') ? 'Chưa nhập mã HS' : !v('ten') ? 'Chưa nhập họ tên bé' : (thieuNgay({ ngaySinh: v('ngaySinh'), nhapHoc: v('nhapHoc') }) || (!ma && hsByMa(v('ma')) ? 'Mã HS đã tồn tại' : '') || (ma && qtChot(ma) && (v('trangThai') !== h.trangThai || v('raTruong') !== (h.raTruong || '')) ? 'Bé đã chốt quyết toán. Mở lại phiếu ở trang "Nghỉ học & đặt cọc"; bé học lại sau khi nghỉ thì tạo hồ sơ mới' : '')); });
  if (!r) return;
  if (r._del) { if (await del(`${base()}/hs/${safe(ma)}`)) toast('Đã xóa hồ sơ'); return; }
  delete r._del;
  let d = Object.assign(h, r); delete d._id;
  if (ma) {   // chỉ ghi các ô vừa đổi lên hồ sơ mới nhất, không kéo phần người khác vừa sửa về số cũ
    const nay = hsByMa(ma); if (!nay) return toast('Hồ sơ này vừa bị xóa ở máy khác, chưa lưu', 6000);
    d = Object.assign(clone(nay), Object.fromEntries(Object.entries(r).filter(([k, v]) => v !== goc[k]))); delete d._id;
  }
  if (await put(`${base()}/hs/${safe(d.ma)}`, d)) toast('Đã lưu ' + d.ten);
}

/* ============================================================ HỌC PHÍ & ƯU ĐÃI TỪNG BÉ */
VIEWS['uu-dai'] = app => {
  const hs = allHS(); const { paidNow } = calc();
  const f = S.f; const cf = S.cfg;
  let list = filterHS(hs, S.q, { lop: f.lop, tt: 'Đang học' });
  if (f.ud === 'thieu') list = list.filter(h => !num(h.hpGoc) && !num(h.hpCoDinh)); if (f.ud === 'chua') list = list.filter(h => !coGoi(h)); if (f.ud === 'khac') list = list.filter(coKyRieng);
  if (f.ud === 'db') list = list.filter(h => h.ctMa || (h.uuDai || []).some(u => (u.gd || ((cf.dmUuDai || []).find(x => x.ma === u.ma) || {}).gd) === 'Đặc biệt'));
  if (f.ud === 'ace') list = list.filter(h => (h.uuDai || []).some(u => u.ma && !u.ace && laUDAnhEm(udCua(u.ma))));
  if (f.ud === 'kt') list = list.filter(h => h.canKiemTra);
  if (!S.sel || !hsByMa(S.sel)) S.sel = (list[0] || hs[0] || {}).ma;
  if (!S.draft || S.draft._for !== S.sel || !udDaDoi()) S.draft = S.sel ? Object.assign(clone(hsByMa(S.sel)), { _for: S.sel, _goc: clone(hsByMa(S.sel)) }) : null;   // nháp chưa sửa gì thì luôn theo hồ sơ mới nhất
  app.innerHTML = `${ph('Học phí & ưu đãi từng bé', 'Nhập 1 lần khi bé nhập học: HP gốc, kỳ đóng, các ưu đãi kèm thời hạn. Phần mềm tự áp từng tháng đến khi ra trường.', '<button id="udX">Xuất danh sách ưu đãi (Excel)</button>')}
  <div class="split"><div>
    <input id="uq" placeholder="Tìm bé…" value="${esc(S.q)}">
    <div class="bar"><select id="ul">${optList([['', 'Tất cả lớp'], ...lopList()], f.lop, false)}</select>
    <select id="uf">${optList([['', 'Tất cả bé đang học'], ['thieu', 'Thiếu HP gốc'], ['chua', 'Chưa đăng ký gói đóng'], ['khac', 'Kỳ đóng khác (đến ngày…)'], ['db', 'Có ưu đãi đặc biệt / chương trình'], ['ace', 'Ưu đãi anh chị em chưa chọn anh/chị/em'], ['kt', 'Cần kiểm tra (từ file cũ)']], f.ud, false)}</select></div>
    <div class="list" id="ulist">${list.map(h => `<a href="#uu-dai" data-ma="${esc(h.ma)}" class="${h.ma === S.sel ? 'on' : ''}"><b>${esc(h.ten)}</b>${h.canKiemTra ? ' <span class="badge y">kiểm tra</span>' : ''}<br><small>${esc(h.ma)} · ${esc(h.lop || '')} · ${num(h.hpGoc) ? money(h.hpGoc) : '<span class="warn">thiếu HP</span>'} · ${coKyRieng(h) ? 'đóng đến ' + fd(h.dongDen) : num(h.ky) ? 'đóng ' + h.ky + 'T' : 'chưa đăng ký gói'} · tính HP đến ${fd(paidNow[h.ma]) || '—'}</small></a>`).join('') || '<p class="muted" style="padding:10px">Không có</p>'}</div>
  </div><div id="udet"></div></div>`;
  timNgay('#uq');
  $('#ul').onchange = e => { f.lop = e.target.value; render(true); };
  $('#uf').onchange = e => { f.ud = e.target.value; render(true); };
  $$('#ulist a').forEach(a => a.onclick = async e => { e.preventDefault(); if (await chonBeUD(a.dataset.ma)) render(true); });
  $('#udX').onclick = xuatUuDai;
  drawUD();
};
const udDaDoi = () => !!S.draft && !!S.draft._goc && oDoi(S.draft._goc, S.draft).length > 0;
async function luuUD() {
  const h = S.draft; if (!h) return true; const x = clone(h); if (x.ctNgoaiLe && !((S.cfg.chuongTrinh || []).some(c => c.ma === x.ctMa))) x.ctNgoaiLe = false;
  x.uuDai = (x.uuDai || []).filter(u => u.ma); if (x.uuDai.some(u => laTien(u.kt) ? !num(u.tien) : u.kt === 'pct' && (u.pct === '' || u.pct == null))) { toast('Chưa lưu: có ưu đãi chưa nhập mức giảm', 6000); return false; }
  x.qdKhac = (x.qdKhac || []).filter(q => q.noiDung); const lg = loiGD(x); if (lg) { toast('Chưa lưu: ' + lg, 7000); return false; }
  const nay = hsByMa(h._for); if (!nay) { toast('Hồ sơ này vừa bị xóa ở máy khác, chưa lưu', 6000); return false; }
  const { d, dung } = ghepSua(h._goc, x, nay), T = { uuDai: 'Ưu đãi riêng', qdKhac: 'Quyết định riêng khác', ky: 'Gói đóng', hpGoc: 'HP gốc', hpCoDinh: 'HP cố định', ctMa: 'Chương trình', ctNhom: 'Diện ưu đãi', csMa: 'Chính sách', tranGD: 'Mức trần', phiNH: 'Khoản nhập học', xeBus: 'Xe buýt', dongDen: 'Kỳ đóng khác' };
  if (dung.length && !(await hoiDe(h.ten, dung.map(k => T[k] || (HS_FORM.find(f => f[0] === k) || [])[1] || k)))) return false;
  if (!(await put(`${base()}/hs/${safe(d.ma)}`, d))) return false;
  toast('Đã lưu ' + d.ten); S.draft = null; return true;
}
async function xongNhapUD() { if (!udDaDoi()) return true; const x = await hoiNhap(`Học phí & ưu đãi của <b>${esc(S.draft.ten)}</b>`); if (x === 'bo') { S.draft = null; return true; } return x === 'luu' ? luuUD() : false; }
async function chonBeUD(ma) { if (S.draft && S.draft._for === ma) { S.sel = ma; return true; } if (!(await xongNhapUD())) return false; S.sel = ma; S.draft = null; return true; }
// mọi ưu đãi của mọi bé, mỗi ưu đãi 1 dòng, để lọc trên Excel
function xuatUuDai() {
  const L = qdEntries();
  const H = ['Mã HS', 'Họ tên', 'Lớp', 'Trạng thái', 'Ngày nhập học', 'Ngày đặt cọc', 'HP gốc', 'Gói đóng', 'Nguồn', 'Ưu đãi', 'Mức', 'Từ ngày', 'Đến ngày', 'Tình trạng', 'Lý do', 'Số QĐ', 'Ngày ký', 'Người duyệt'], co = new Set(L.map(x => x.h.ma));
  const dau = h => [h.ma, h.ten, h.lop || '', h.trangThai || '', fd(h.nhapHoc), fd(h.ngayCoc), num(h.hpGoc) || '', tenGoi(h, 'Chưa đăng ký')];
  saveFile(`Danh_sach_uu_dai_${S.coSo}.xlsx`, xlsxBlob([['Uu dai', [H, ...L.map(x => [...dau(x.h), x.loai, x.nd, x.muc, fd(x.tu), x.den ? fd(x.den) : 'Đến khi ra trường', x.tt, x.lyDo, x.qd, fd(x.ngayKy), x.duyet]), ...allHS().filter(h => !co.has(h.ma)).map(h => [...dau(h), 'Không có ưu đãi'])]]]));
}
/* Ô "Đến ngày" của ưu đãi: gõ dd/mm/yyyy, "Đến khi ra trường", hoặc số tháng ("12 tháng", tính theo quy ước ngày 10) */
function docDen(v, h, tu) {
  const t = norm(v); if (!t || /ra truong/.test(t)) return '';
  const m = t.match(/^(\d{1,3}) ?(thang|t)$/), g = HP.toN(tu || h.nhapHoc); if (m) return g ? HP.toS(HP.hanThang(g, +m[1])) : null;
  return parseDate(v) || null;
}
function chuDen(h, u) {   // dòng nhỏ dưới ô: còn bao nhiêu tháng
  const a = Math.max(HP.toN(u.tu), HP.toN(h.nhapHoc)), G = HP.raTruong(h), b = u.den ? HP.toN(u.den) : G; if (!a || !b || b < a) return b && b < a ? '<span class="warn">trước ngày bắt đầu</span>' : '';
  return `${HP.monthsBetween(a, b) + 1} tháng${u.den ? '' : `, dự kiến ${fd(G)}`}`;
}
async function themTenUuDai() {
  ask.after = b => { const o = k => b.querySelector(`[data-ud=${k}]`), f = () => khoaMuc(o('kt').value, o('pct'), o('tien')); o('ma').placeholder = 'tự đặt nếu bỏ trống'; o('kt').onchange = f; f(); };
  const F = [['ten', 'Tên ưu đãi (in lên biểu phí)'], ['ma', 'Mã'], ['khoan', 'Trừ vào khoản', 'khoanUD'], ['kt', 'Tính theo', 'kt'], ['pct', '% giảm', 'pct'], ['tien', 'Số tiền (đ)', 'money'], ['gd', 'Loại', 'gd'], ['ky', 'Áp dụng khi đóng', 'kyd'], ['qd', 'Số QĐ']];
  const trung = v => (S.cfg.dmUuDai || []).some(u => norm(u.ten) === norm(v('ten')) || (v('ma') && norm(u.ma) === norm(v('ma')))) ? 'Tên hoặc mã này đã có trong danh mục' : '';
  const o = await ask('Thêm tên ưu đãi mới', `<p class="muted">Thêm vào danh mục dùng chung của cơ sở, các bé khác cũng chọn được.</p><div class="grid">${F.map(([k, l, t]) => `<label class="f"><span>${l}</span>${inputFor(t, k === 'gd' ? 'Riêng' : '', `data-ud="${k}" data-t="${t || ''}"`)}</label>`).join('')}</div>`, 'Thêm',
    b => { const x = {}; b.querySelectorAll('[data-ud]').forEach(e => x[e.dataset.ud] = readVal(e.dataset.t, e.value.trim())); x[laTien(x.kt) ? 'pct' : 'tien'] = ''; return x; },
    b => { const v = k => b.querySelector(`[data-ud=${k}]`).value.trim(); return !v('ten') ? 'Chưa nhập tên ưu đãi' : laTien(v('kt')) ? (num(v('tien')) ? trung(v) : 'Chưa nhập số tiền') : !v('pct') ? 'Chưa nhập % giảm' : trung(v); });
  if (!o) return '';
  if (!o.ma) { const g = norm(o.ten).toUpperCase().split(' ').slice(0, 4).join('') || 'UD'; o.ma = g; for (let n = 2; (S.cfg.dmUuDai || []).some(u => u.ma === o.ma); n++) o.ma = g + n; }
  const r = await db.doc(`cfg/${S.coSo}`).get(), c = r.exists ? clone(r.data()) : clone(S.cfg); (c.dmUuDai = c.dmUuDai || []).push(Object.assign({ note: '' }, o));
  if (!(await put(`cfg/${S.coSo}`, c))) return '';
  S.cfg = boSungCfg(clone(c)); inval(); toast('Đã thêm vào danh mục ưu đãi'); return o.ma;
}
function loiGD(h) {   // các giai đoạn trần không được trống, ngược hoặc chồng nhau
  const L = h.tranGD = (h.tranGD || []).filter(g => g.tu || g.den || num(g.tran) || num(g.so)).sort((a, b) => String(a.tu).localeCompare(String(b.tu)));
  for (const [i, g] of L.entries()) { const t = `giai đoạn ${i + 1} của mức trần `; if (!g.tu) return t + 'chưa có ngày bắt đầu'; if (!(num(g.tran) > 0 && num(g.tran) <= 1)) return t + 'phải có trần từ 1 đến 100%'; if (g.den && g.den < g.tu) return t + 'có ngày kết thúc trước ngày bắt đầu'; if (L[i + 1] && (!g.den || L[i + 1].tu <= g.den)) return t + 'chồng lên giai đoạn sau'; }
  return '';
}
function drawUD() {
  const el = $('#udet'); const h = S.draft; const cf = S.cfg; if (!el) return; bamHo();
  if (!h) { el.innerHTML = empty('Chưa có học sinh', 'Thêm học sinh ở bước 2.'); return; }
  // ưu đãi trừ vào khoản nhập học không giảm học phí: chỉ chọn ở Biểu phí nhập học, không hiện ở đây (trừ khi bé đã lỡ chọn)
  const udOpts = (cf.dmUuDai || []).filter(u => !u.khoan || (h.uuDai || []).some(x => x.ma === u.ma)).map(u => [u.ma, `${u.ten} (${HP.chuMuc({ ...HP.mucUD(u), khoan: u.khoan })})`]);
  udOpts.push(['+', '+ Thêm tên ưu đãi mới…']);
  // chỉ hiện chương trình còn hạn tại ngày đặt cọc của bé, trừ khi là ngoại lệ
  const ngayCT = HP.ngayXetCT(h), ct = (cf.chuongTrinh || []).filter(c => c.ma === h.ctMa || h.ctNgoaiLe || HP.ctConHan(c, ngayCT)), ctAn = (cf.chuongTrinh || []).length - ct.length;
  const ctOpts = ct.map(c => [c.ma, `${c.ten}${c.qd ? ' (QĐ ' + c.qd + ')' : ''}`]);
  const nhomCT = [...new Set((((cf.chuongTrinh || []).find(c => c.ma === h.ctMa) || {}).items || []).map(i => i.nhom).filter(Boolean))];
  const csOpts = [['HIENHANH', 'Chính sách hiện hành (tự đổi theo năm học)'], ...[...new Set((cf.chinhSach || []).map(c => c.ma))].filter(m => m !== 'HIENHANH').map(m => [m, `${m} – ${((cf.chinhSach || []).find(c => c.ma === m) || {}).ten || ''}`])];
  const fld = (k, l, t, opts, ph = '') => {
    const v = h[k] ?? '';
    if (t === 'sel') return `<label class="f"><span>${l}</span><select data-k="${k}">${opts}</select></label>`;
    if (t === 'money') return `<label class="f"><span>${l}</span><input class="n" inputmode="numeric" data-k="${k}" data-t="money" value="${num(v) ? money(v) : ''}" placeholder="${ph}"></label>`;
    if (t === 'pct') return `<label class="f"><span>${l}</span><input class="n" data-k="${k}" data-t="pct" value="${num(v) ? Math.round(v * 1000) / 10 : ''}" placeholder="${ph}"></label>`;
    if (t === 'date') return `<label class="f"><span>${l}</span><input type="date" data-k="${k}" data-t="date" value="${esc(v)}"></label>`;
    return `<label class="f"><span>${l}</span><input class="n" data-k="${k}" data-t="int" value="${num(v) || ''}" placeholder="${ph}"></label>`;
  };
  const khu = (n, ten, mo, trong) => `<section class="card khu"><h2><i>${n}</i>${ten}</h2>${mo ? `<p class="note">${mo}</p>` : ''}${trong}</section>`;
  // chính sách hiện hành của bé ở từng gói, tính tại hôm nay (hoặc ngày nhập học nếu chưa đến)
  const C0 = ctxBe(), nay = Math.max(HP.toN(todayS()), HP.toN(h.nhapHoc)), hienHanh = [3, 6, 12].map(k => { const L = HP.chinhSach(C0, h.csMa, k, nay); return `đóng ${k} tháng <b>${L.length ? pct(Math.max(...L.map(r => num(r.pct)))) : 'chưa có'}</b>`; }).join(' · ');
  const oU = (nhan, o, x = '') => `<label class="f"><span>${nhan}</span>${o}${x}</label>`;
  el.innerHTML = `<div class="card dau-be"><div class="bar" style="margin:0"><div style="flex:1"><h2 style="margin:0">${esc(h.ten)}</h2><span class="muted">${esc(h.ma)} · ${esc(h.lop || 'chưa có lớp')} · nhập học ${fd(h.nhapHoc) || '<span class="warn">thiếu</span>'} · ${HP.ngayNghi(h) ? `<b class="warn">nghỉ dự kiến ${fd(HP.ngayNghi(h))}</b>` : h.ngaySinh ? 'ra trường ' + fd(HP.raTruong(h)) : '<span class="warn">thiếu ngày sinh</span>'}</span></div><button id="udQT">Quyết toán nghỉ học / ra trường</button><button class="pri" id="saveUD">Lưu</button></div>
  ${h.canKiemTra ? `<p class="note warn">Cần kiểm tra: ${esc(h.canKiemTra)}</p>` : ''}</div>
  ${khu(1, 'Học phí', '', `<div class="grid">
    ${fld('hpGoc', 'HP gốc/tháng (cố định đến khi ra trường)', 'money')}
    ${fld('ky', 'Gói đóng phụ huynh đăng ký cố định', 'sel', optList([['0', 'Chưa đăng ký'], ['1', '1 tháng (ngoại lệ)'], ['3', '3 tháng'], ['6', '6 tháng'], ['12', '12 tháng'], ['khac', coKyRieng(h) ? `${soRieng(h)} tháng, đến ${fd(h.dongDen)}` : 'Kỳ khác: đóng đến ngày…']], coKyRieng(h) ? 'khac' : num(h.ky), false))}
    ${fld('hpCoDinh', 'HP/tháng cố định (bỏ qua ưu đãi)', 'money', '', 'không dùng')}
    ${fld('dgNgay', 'HP theo ngày tháng đầu (nếu khác)', 'money', '', money((cf.coSo[S.coSo] || {}).dgNgay))}
    ${fld('nghiDuKien', 'Ngày nghỉ dự kiến (thu đến ngày này)', 'date')}
  </div>${coKyRieng(h) ? `<p class="note">Kỳ đóng khác: đóng 1 lần <b>${soRieng(h)} tháng</b>, từ <b>${fd(h.dongTu)}</b> đến <b>${fd(h.dongDen)}</b>, xét ưu đãi như gói ${num(h.dongGoi) || HP.goiTheoThang(soRieng(h))} tháng. Ngoài khoảng này: ${num(h.ky) ? 'gói ' + num(h.ky) + ' tháng' : 'chưa đăng ký gói'}. <button class="link" id="krDoi">Đổi</button></p>` : ''}<h3>Phát triển trường và học liệu</h3><div class="grid">
    ${fld('kyPTT', 'Cách đóng', 'sel', optList([['', num(h.ky) === 1 ? 'Theo tháng' : 'Cả năm (tháng 7)'], ['12', 'Luôn cả năm'], ['6', '6 tháng 1 lần'], ['3', 'Theo quý'], ['1', 'Theo tháng']], h.kyPTT, false))}
    ${fld('pttThang', 'Phí phát triển trường/tháng riêng của bé', 'money', '', 'theo cài đặt')}
    ${fld('hlThang', 'Học liệu/tháng riêng của bé', 'money', '', 'theo cài đặt')}
  </div>${(h.phiNH || []).length ? `<h3>Khoản nộp 1 lần khi nhập học <span class="muted">(từ Biểu phí nhập học)</span></h3><div class="tbl"><table><thead><tr><th>Khoản</th><th class="r">Mức phí</th><th class="r">Giảm</th><th class="r">Phải nộp</th></tr></thead><tbody>${h.phiNH.map((x, i) => `<tr><td class="wrap">${esc(x.ten)}${x.ud ? `<br><small class="muted">${esc(x.ud)}</small>` : ''}</td><td><input class="n" data-nh="${i}" data-f="gia" value="${money(x.gia)}" aria-label="Mức phí"></td><td><input class="n" data-nh="${i}" data-f="giam" value="${money(x.giam)}" aria-label="Giảm"></td><td class="r"><b>${money(num(x.gia) - num(x.giam))}</b></td></tr>`).join('')}</tbody></table></div>` : ''}`)}
  ${khu(2, 'Xe bus', '', `<div class="grid">
    ${fld('xeBus', 'Mức phí/tháng (hủy xe: giữ nguyên mức, nhập ngày)', 'money')}
    ${fld('busTu', 'Đăng ký từ ngày (từ ngày 16: tính nửa tháng)', 'date')}
    ${fld('busDen', 'Đi đến ngày (đến ngày 15: tính nửa tháng)', 'date')}
    ${fld('busHoan', 'Hủy xe giữa kỳ đã thu', 'sel', optList([['', 'Không hoàn (mặc định)'], ['co', 'Trường duyệt hoàn']], h.busHoan, false))}
  </div>`)}
  ${khu(3, 'Chính sách áp dụng', '', `<div class="doi"><div><h3>Chính sách nhập học</h3><div class="grid">
    ${fld('ngayCoc', 'Ngày đặt cọc', 'date')}
    ${fld('ctMa', `Chương trình ưu đãi${ctAn ? ` (đã ẩn ${ctAn} hết hạn)` : ''}`, 'sel', optList(ctOpts, h.ctMa))}
    ${fld('capDB', (h.tranGD || []).length ? 'Trần ngoài các giai đoạn (%)' : 'Trần khi còn UĐ đặc biệt (%)', 'pct', '', '25')}
    ${fld('nDB', 'Số UĐ tối đa khi còn UĐ đặc biệt', 'int', '', '2')}</div>
    <h4 class="gd-tieu">Trần khác nhau theo từng giai đoạn</h4>${(h.tranGD || []).map((g, i) => { const o = (k, l, x) => `<label class="f"><span>${l}</span><input ${x} data-gdt="${i}" data-f="${k}"></label>`; return `<div class="hang gd-hang">${o('tu', `Giai đoạn ${i + 1}: từ ngày`, `type="date" value="${esc(g.tu || '')}"`)}${o('den', 'Đến ngày', `type="date" value="${esc(g.den || '')}"`)}${o('tran', 'Trần (%)', `class="n" inputmode="decimal" value="${num(g.tran) ? Math.round(g.tran * 1000) / 10 : ''}"`)}${o('so', 'Số UĐ tối đa', `class="n" inputmode="numeric" value="${num(g.so) || ''}" placeholder="${num(h.nDB) || 2}"`)}<button class="link" data-delg="${i}" aria-label="Xóa giai đoạn">✕</button></div>`; }).join('') || '<p class="note">Chưa đặt: dùng một mức trần ở trên cho cả thời gian còn ưu đãi đặc biệt.</p>'}
    <div class="bar"><button id="addGD">+ Thêm giai đoạn</button>${(h.tranGD || []).length ? '<span class="note">Chỉ áp dụng khi bé còn ưu đãi loại "Đặc biệt". Hết ưu đãi đặc biệt thì theo chính sách hiện hành.</span>' : ''}</div>
    <label class="bar" style="font-size:13px"><input type="checkbox" id="ctNL" ${h.ctNgoaiLe ? 'checked' : ''}> Ngoại lệ: cho chọn cả chương trình đã hết hạn</label>
    ${nhomCT.length ? `<div class="bar" style="font-size:13px"><b>Bé thuộc diện:</b>${nhomCT.map(n => `<label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" data-nhom="${esc(n)}" ${(h.ctNhom || []).includes(n) ? 'checked' : ''}> ${esc(n)}</label>`).join('')}</div>` : ''}
  </div><div><h3>Chính sách hiện hành</h3><div class="grid">
    ${fld('csMa', 'Chính sách chung', 'sel', optList(csOpts, h.csMa || 'HIENHANH', false))}
    ${fld('capChung', 'Trần giảm riêng của bé (%)', 'pct', '', 'theo chính sách')}
    ${fld('nChung', 'Số ưu đãi tối đa riêng', 'int', '', 'theo chính sách')}</div>
    <p class="note">Mức giảm đang có: ${hienHanh}. Gói nào không có ưu đãi đặc biệt thì tự theo mức này.</p>
  </div></div>`)}
  ${khu(4, 'Ưu đãi riêng của bé', 'Loại, gói đóng và mức giảm tự lấy theo danh mục, sửa được riêng cho bé. "Đến ngày": gõ 31/07/2027, hoặc 12 tháng, hoặc "Đến khi ra trường".', `
  ${(h.uuDai || []).map((u, i) => { const d = (cf.dmUuDai || []).find(x => x.ma === u.ma) || {}, a = f => `data-u="${i}" data-f="${f}"`;
    const gd = u.gd || d.gd || '', ky = u.ky !== '' && u.ky != null ? num(u.ky) : num(d.ky), m = HP.mucUD(u, d), kt = u.kt || m.kt, co = u.ma && kt === m.kt, anhEm = u.ma && laUDAnhEm(d), be = anhEm && u.ace ? traBe(u.ace) : null, hetBe = be ? HP.denUD(C0, { ace: u.ace }) : 0;
    return `<div class="muc-ud"><div class="hang"><label class="f rong"><span>Ưu đãi ${i + 1}</span><select ${a('ma')}>${optList(udOpts, u.ma)}</select></label>
    <div class="f"><span>Mức giảm</span><div style="display:flex;gap:6px"><input class="n" style="width:${laTien(kt) ? 115 : 70}px" ${a('muc')} value="${!co ? '' : laTien(kt) ? money(m.tien) : Math.round(m.pct * 1000) / 10}" placeholder="nhập mức" aria-label="Mức giảm"><select ${a('kt')} style="width:auto" aria-label="Tính theo">${optList([['pct', '%'], ['giam', 'đ giảm/tháng'], ['con', 'đ học phí còn/tháng']], kt, false)}</select></div></div>
    ${oU('Từ ngày', `<input ${a('tu')} value="${fd(u.tu)}" placeholder="từ nhập học">`)}${be ? oU('Đến ngày (tự tính)', `<input ${a('den')} disabled value="${hetBe ? fd(HP.denUD(C0, u)) : 'Đến khi ra trường'}">`, `<small>${hetBe ? chuDen(h, { ...u, den: HP.toS(HP.denUD(C0, u)) }) : ''}</small>`) : oU('Đến ngày', `<input ${a('den')} list="dlDen" value="${u.den ? fd(u.den) : 'Đến khi ra trường'}">`, `<small>${chuDen(h, u)}</small>`)}
    <button class="link" data-delu="${i}" aria-label="Xóa ưu đãi">✕ Xóa</button></div>
    ${anhEm ? `<div class="hang phu"><label class="f rong"><span>Anh/chị/em đi kèm</span>${oAnhEm(h, u.ace, a('ace'))}</label><p class="note" style="flex:3 1 260px;align-self:end">${!be ? `<b class="warn">Chưa chọn.</b> Chọn anh/chị/em để ưu đãi tự hết khi bạn đó ra trường hoặc nghỉ.${anhChiEmCua(h).length ? '' : ' Bé học ở cơ sở khác thì bỏ trống và gõ ngày vào ô "Đến ngày".'}` : hetBe ? `Ưu đãi áp dụng đến khi <b>${esc(be.ten)}</b> ${be.trangThai === 'Nghỉ học' ? 'nghỉ' : HP.ngayNghi(be) ? 'nghỉ dự kiến' : 'ra trường'} ngày <b>${fd(hetBe)}</b>.${conHoc(be) ? '' : ` <span class="warn">Bé này đang ở trạng thái "${esc(be.trangThai)}".</span>`}` : `<span class="warn">${esc(be.ten)} chưa có ngày sinh nên chưa biết ngày ra trường. Bổ sung ở Hồ sơ học sinh.</span>`}</p></div>` : ''}
    ${d.khoan ? `<p class="warn">Ưu đãi này trừ vào ${esc(tenKhoan(d.khoan).toLowerCase())}, không giảm học phí. Chọn ở Biểu phí nhập học; ở đây không có tác dụng.</p>` : ''}
    <div class="hang phu">${oU('Loại', `<select ${a('gd')}>${optList(['Đặc biệt', 'Riêng'], gd, !gd)}</select>`)}${oU('Áp dụng khi đóng', `<select ${a('ky')}>${optList([['0', 'Mọi kỳ'], ['1', '1 tháng'], ['3', '3 tháng'], ['6', '6 tháng'], ['9', '9 tháng'], ['12', '12 tháng']], ky, false)}</select>`)}
    ${oU('Lý do / ghi chú', `<input ${a('note')} value="${esc(u.note)}">`)}${oU('Số QĐ', `<input ${a('qd')} value="${esc(u.qd)}" placeholder="${esc(d.qd || '')}">`)}${oU('Ngày ký', `<input type="date" ${a('ngayKy')} value="${esc(u.ngayKy)}">`)}${oU('Người duyệt', `<input ${a('duyet')} value="${esc(u.duyet)}">`)}</div></div>`; }).join('') || '<p class="muted">Chưa có ưu đãi riêng, bé theo chính sách ở khu 3.</p>'}
  <div class="bar"><datalist id="dlDen"><option value="Đến khi ra trường"><option value="6 tháng"><option value="12 tháng"><option value="24 tháng"></datalist><button id="addUD">+ Thêm ưu đãi</button></div>
  <details><summary class="muted" style="cursor:pointer">Cách tính khi có nhiều ưu đãi</summary><p class="note">Mỗi tháng lấy các ưu đãi cao nhất (kể cả mức của chính sách hiện hành), giảm nối tiếp, chặn trần. "Học phí còn" thì thu đúng số tiền đó. Ưu đãi "Đặc biệt" còn hạn và đúng gói đang đóng thì thay cho chính sách hiện hành; đóng gói khác thì vẫn theo chính sách hiện hành. Ưu đãi khác chính sách cần ghi đủ lý do, số QĐ, ngày ký, người duyệt; ô Số QĐ trống thì lấy số QĐ của danh mục (chữ mờ).</p></details>`)}
  ${khu(5, 'Quyết định riêng', 'Quyết định không phải % ưu đãi, VD hoàn 1 phần cọc, thu PTT theo tháng, miễn giảm khi ốm. Ở đây chỉ ghi quyết định; số tiền thực thu hoặc hoàn nhập ở "Phát sinh" của kỳ.', `
  ${(h.qdKhac || []).map((q, i) => { const o = (f, l, t = '') => `<label class="f"><span>${l}</span><input ${t ? 'type="date"' : ''} data-q="${i}" data-f="${f}" value="${esc(q[f])}"></label>`; return `<div class="muc-ud"><div class="hang"><label class="f rong"><span>Nội dung</span><input data-q="${i}" data-f="noiDung" value="${esc(q.noiDung)}"></label>${o('muc', 'Số tiền / mức')}${o('tu', 'Từ ngày', 1)}${o('den', 'Đến ngày', 1)}<button class="link" data-delq="${i}" aria-label="Xóa quyết định">✕ Xóa</button></div><div class="hang phu">${o('lyDo', 'Lý do')}${o('qd', 'Số QĐ')}${o('ngayKy', 'Ngày ký', 1)}${o('duyet', 'Người duyệt')}</div></div>`; }).join('') || '<p class="muted">Chưa có.</p>'}
  <div class="bar"><button id="addQD">+ Thêm quyết định</button></div>
  ${h.ghiChuCu ? `<p class="note">Ghi chú ưu đãi ở file cũ: ${esc(h.ghiChuCu)}</p>` : ''}`)}
  ${khu(6, 'Đặt cọc', 'Tiền giữ hộ phụ huynh, không phải doanh thu. Khi bé nghỉ, trang Nghỉ học & đặt cọc tự xét hoàn hay mất.', (() => { const c = cocCua(h); return `<div class="grid">
    <label class="f"><span>Tiền cọc đã thu (0 = miễn cọc)</span><input class="n" id="cTien" inputmode="numeric" value="${c.co ? money(c.tien) : ''}" placeholder="chưa nhập, gợi ý ${money(goiYCoc())}"></label>
    ${fld('cocTT', 'Trạng thái', 'sel', optList(COC_TT, c.tt, false))}${fld('cocNgayXL', 'Ngày xử lý', 'date')}<label class="f"><span>Ghi chú</span><input data-k="cocGhiChu" value="${esc(h.cocGhiChu)}"></label></div>
    <p class="note">Ngày nộp cọc là ô "Ngày đặt cọc" ở khu 3${h.ngayCoc ? ` (${fd(h.ngayCoc)})` : ', chưa nhập'}.${c.phat ? ` Đã trừ phạt vào cọc <b>${money(c.phat)}đ</b>: ${c.L.map(x => `${fd(x.ngay)} ${money(x.tien)}đ ${esc(x.note)}`).join('; ')}. Còn giữ <b>${money(c.giu)}đ</b>.` : ''} <button class="link" id="cTru">Trừ tiền phạt vào cọc…</button></p>`; })())}
  ${khu(7, 'Thời gian hiệu lực', '', '<div id="tl"></div>')}
  ${khu(8, 'Lộ trình học phí từng tháng', '', `<div class="bar"><span>Nếu đóng</span><select id="rmK" style="width:auto">${optList(KY.map(k => [k, k + ' tháng']), S.rmK || (coKyRieng(h) ? num(h.dongGoi) || HP.goiTheoThang(soRieng(h)) : h.ky) || 3, false)}</select><span class="note">Tháng nào ưu đãi thay đổi thì tách dòng.</span></div><div id="rm"></div>`)}`;
  $$('#udet [data-nh]').forEach(e => e.onchange = () => { const x = h.phiNH[+e.dataset.nh]; x[e.dataset.f] = Math.max(0, num(e.value)); x.giam = Math.min(num(x.giam), num(x.gia)); drawUD(); });
  // bắt đầu từ ngày đầu tiên chưa tính học phí ở các kỳ đã tạo; muốn áp dụng cho kỳ đang mở thì chọn ở trang Biểu phí
  const kyKhac = async () => { const r = await chonKyRieng(h, coKyRieng(h) ? HP.toN(h.dongTu) : Math.max(HP.toN(h.nhapHoc), num(calc().paidNow[h.ma]) + 1, HP.toN(soDuNgay()) + 1)); if (r) Object.assign(h, r); drawUD(); };
  if ($('#krDoi')) $('#krDoi').onclick = kyKhac;
  $('#udQT').onclick = () => moQT(h.ma); $('#cTru').onclick = () => truCoc(h, () => drawUD());
  $('#cTien').onchange = e => { const v = e.target.value.trim(); h.tienCoc = v === '' ? '' : Math.max(0, num(v)); h.cocTT = v !== '' && !h.tienCoc ? 'Miễn cọc' : h.cocTT === 'Miễn cọc' ? 'Đang giữ' : h.cocTT || ''; drawUD(); };
  $$('#udet [data-k]').forEach(e => e.addEventListener('change', () => {
    if (e.dataset.k === 'ky') { if (e.value === 'khac') return kyKhac(); if (coKyRieng(h)) Object.assign(h, boKyRieng(h)); }
    const k = e.dataset.k, t = e.dataset.t; let v = e.value;
    if (t === 'money') { v = num(v); e.value = v ? money(v) : ''; } else if (t === 'pct') v = v === '' ? 0 : num(v) / 100; else if (t === 'int' || k === 'ky') v = v === '' ? 0 : num(v);
    h[k] = v; if (['ky', 'ctMa', 'ngayCoc', 'nghiDuKien'].includes(k)) return drawUD(); preview();
  }));
  $('#addGD').onclick = () => { const L = h.tranGD = h.tranGD || [], c = L[L.length - 1], tu = c ? c.den ? HP.toN(c.den) + 1 : 0 : HP.toN(h.nhapHoc); if (c && !c.den) return toast('Nhập "Đến ngày" cho giai đoạn trước đã'); L.push({ tu: tu ? HP.toS(tu) : '', den: tu ? HP.toS(HP.hanThang(tu, 12)) : '', tran: '', so: '' }); drawUD(); };
  $$('#udet [data-gdt]').forEach(e => e.onchange = () => { const k = e.dataset.f; h.tranGD[+e.dataset.gdt][k] = k === 'tran' ? (num(e.value.replace(',', '.')) / 100 || '') : k === 'so' ? num(e.value) || '' : e.value; preview(); });
  $$('#udet [data-delg]').forEach(b => b.onclick = () => { h.tranGD.splice(+b.dataset.delg, 1); drawUD(); });
  $('#ctNL').onchange = e => { h.ctNgoaiLe = e.target.checked; drawUD(); };
  $$('#udet [data-nhom]').forEach(e => e.onchange = () => { h.ctNhom = $$('#udet [data-nhom]').filter(x => x.checked).map(x => x.dataset.nhom); preview(); });
  $$('#udet [data-u]').forEach(e => e.addEventListener('change', async () => {
    const u = h.uuDai[+e.dataset.u], f = e.dataset.f, d = (S.cfg.dmUuDai || []).find(x => x.ma === u.ma) || {}; let v = e.value;
    if (f === 'ma') { if (v === '+') { const cu = u.ma; v = await themTenUuDai() || cu; } Object.assign(u, { ma: v, gd: '', ky: '', kt: '', pct: '', tien: '', ace: '' }); if (laUDAnhEm(udCua(v))) { const L = anhChiEmCua(h).filter(conHoc); if (L.length === 1) Object.assign(u, { ace: L[0].ma, den: '' }); } return drawUD(); }
    if (f === 'ace') { Object.assign(u, { ace: v, den: '' }); return drawUD(); }   // trống = theo danh mục
    if (f === 'kt') { Object.assign(u, { kt: v === HP.mucUD(d).kt ? '' : v, pct: '', tien: '' }); return drawUD(); }
    if (f === 'muc') {   // trùng với danh mục hoặc xóa trống thì lấy theo danh mục
      const g = HP.mucUD(d), kt = u.kt || HP.mucUD(u, d).kt, x = v.trim() === '' ? null : laTien(kt) ? num(v) : num(v) / 100;
      if (x === null || (kt === g.kt && x === (laTien(kt) ? g.tien : g.pct))) Object.assign(u, { kt: kt === g.kt ? '' : kt, pct: '', tien: '' }); else Object.assign(u, { kt, pct: laTien(kt) ? '' : x, tien: laTien(kt) ? x : '' });
      return drawUD();
    }
    if (f === 'ky') { v = +v; if (v === num(d.ky)) v = ''; }
    if (f === 'gd' && v === d.gd) v = '';
    if (f === 'tu' || f === 'den') { const x = f === 'den' ? docDen(v, h, u.tu) : v.trim() ? parseDate(v) || null : ''; if (x === null) { toast('Ngày chưa đúng. Gõ dạng 31/07/2027' + (f === 'den' ? ', "12 tháng" hoặc "Đến khi ra trường"' : ''), 5000); return drawUD(); } u[f] = x; return drawUD(); }
    u[f] = v; preview();
  }));
  $$('#udet [data-delu]').forEach(bt => bt.onclick = () => { h.uuDai.splice(+bt.dataset.delu, 1); drawUD(); });
  $('#addUD').onclick = () => { (h.uuDai = h.uuDai || []).push({ ma: '', gd: '', ky: '', kt: '', pct: '', tien: '', tu: '', den: '', note: '', qd: '', ngayKy: '', duyet: '' }); drawUD(); };
  $$('#udet [data-q]').forEach(e => e.addEventListener('change', () => { h.qdKhac[+e.dataset.q][e.dataset.f] = e.value; preview(); }));
  $$('#udet [data-delq]').forEach(bt => bt.onclick = () => { h.qdKhac.splice(+bt.dataset.delq, 1); drawUD(); });
  $('#addQD').onclick = () => { (h.qdKhac = h.qdKhac || []).push({ noiDung: '', muc: '', tu: todayS(), den: '', lyDo: '', qd: '', ngayKy: '', duyet: '' }); drawUD(); };
  $('#rmK').onchange = e => { S.rmK = +e.target.value; preview(); };
  $('#saveUD').onclick = async () => { $$('#udet input,#udet select').forEach(e => e.blur()); await sleep(30); if (await luuUD()) render(true); };
  preview();
}
function preview() {
  const h = S.draft; if (!h || !$('#tl')) return;
  const C = ctxBe();
  const nh = HP.toN(h.nhapHoc);
  if (!nh) { $('#tl').innerHTML = '<p class="note">Nhập ngày nhập học (ở hồ sơ học sinh) để xem lộ trình.</p>'; $('#rm').innerHTML = ''; return; }
  const G = HP.raTruong(h) || HP.som(nh, 36) - 1;
  const rows = HP.udRows(C, h).concat(HP.ctRows(C, h));
  const span = G - nh || 1; const P = x => Math.max(0, Math.min(100, (x - nh) / span * 100));
  const colr = r => r.nguon === 'Chương trình' ? 'var(--pri)' : r.gd === 'Đặc biệt' ? '#c98a00' : 'var(--green)';
  const today = HP.toN(todayS());
  $('#tl').innerHTML = `<div class="tl-axis"><span>Nhập học ${fd(nh)}</span><span>${HP.raTruong(h) ? 'Ra trường ' + fd(G) : 'Chưa có ngày sinh: hiển thị 3 năm'}</span></div>
    ${rows.map(r => { const a = P(Math.max(r.tu, nh)), z = P(Math.min(r.den, G)); return `<div class="tl-row"><div>${esc(r.ten)} <b>${esc(HP.chuMuc(r))}</b>${r.ky ? ' (đóng ' + r.ky + 'T)' : ''}<br><small class="muted">${esc(r.gd)}${r.nguon === 'Chương trình' ? ' · ' + esc(r.note) : ''}${r.qd ? ' · QĐ ' + esc(r.qd) : ''}${r.ngayKy ? ' ký ' + fd(r.ngayKy) : ''}${r.duyet ? ' · ' + esc(r.duyet) : ''}${r.nguon === 'Riêng' && r.note ? ' · ' + esc(r.note) : ''}</small></div><div class="tl-track"><div class="tl-seg" style="left:${a}%;width:${Math.max(1, z - a)}%;background:${colr(r)}">${r.den < HP.FAR ? 'đến ' + fd(r.den) : 'đến khi ra trường'}</div>${today > nh && today < G ? `<div style="position:absolute;left:${P(today)}%;top:-3px;bottom:-3px;border-left:2px solid var(--red)" title="Hôm nay"></div>` : ''}</div></div>`; }).join('') || '<p class="note">Chưa có ưu đãi nào.</p>'}
    ${(h.qdKhac || []).filter(q => q.noiDung).map(q => { const t1 = q.tu ? HP.toN(q.tu) : nh, t2 = q.den ? HP.toN(q.den) : G; const a = P(Math.max(t1, nh)), z = P(Math.min(t2, G)); return `<div class="tl-row"><div>${esc(q.noiDung)} <b>${esc(q.muc || '')}</b><br><small class="muted">QĐ riêng${q.qd ? ' · QĐ ' + esc(q.qd) : ' · <span class="warn">thiếu số QĐ</span>'}${q.ngayKy ? ' ký ' + fd(q.ngayKy) : ''}${q.duyet ? ' · ' + esc(q.duyet) : ''}${q.lyDo ? ' · ' + esc(q.lyDo) : ''}</small></div><div class="tl-track"><div class="tl-seg" style="left:${a}%;width:${Math.max(1, z - a)}%;background:#8a8fa3">${q.den ? 'đến ' + fd(q.den) : 'không thời hạn'}</div></div></div>`; }).join('')}
    <p class="note">Vạch đỏ: hôm nay. Vàng: giai đoạn đặc biệt; xanh lá: ưu đãi riêng cộng thêm; xanh dương: theo chương trình; xám: quyết định riêng khác.</p>`;
  const k = S.rmK || (coKyRieng(h) ? num(h.dongGoi) || HP.goiTheoThang(soRieng(h)) : num(h.ky)) || 3;
  const ms = HP.roadmap(C, h, nh, HP.raTruong(h) ? 84 : 36, k);
  const grp = [];
  for (const m of ms) { const key = m.fee + '|' + m.text.join(';'); const g = grp[grp.length - 1]; if (g && g.key === key) { g.n++; g.to = m.E; } else grp.push({ key, from: m.E, to: m.E, n: 1, m }); }
  $('#rm').innerHTML = `<div class="tbl"><table><thead><tr><th>Từ tháng</th><th>Đến tháng</th><th class="r">Số tháng</th><th>Năm học thứ</th><th>Ưu đãi được xét</th><th class="r">% giảm</th><th class="r">HP/tháng</th></tr></thead><tbody>
    ${grp.map(g => `<tr ${g.from <= today && HP.eom(g.to) >= today ? 'class="sel"' : ''}><td>${fm(g.from)}</td><td>${fm(g.to)}</td><td class="r">${g.n}</td><td>${g.m.namThu}</td><td>${esc(g.m.text.join('; ') || 'Không')}${g.m.H ? ' <span class="badge y">đặc biệt</span>' : ''}</td><td class="r">${pct(g.m.disc)}</td><td class="r"><b>${money(g.m.fee)}</b></td></tr>`).join('')}
    </tbody></table></div>`;
}

/* ============================================================ KHÓA SỔ (tiền ăn theo tháng, phát sinh và đồng phục theo kỳ) */
const daKhoa = id => !!(S.khoaso[id] || {}).khoa;
const nutSo = (id, xuat) => `${daKhoa(id) ? '<button id="ksMo">Mở khóa để sửa</button>' : '<button class="pri" id="ksLuu">Lưu</button><button id="ksKhoa">Khóa sổ</button>'}${xuat ? `<button id="ksXuat">${xuat}</button>` : ''}`;
const theKhoa = id => { const L = ((S.khoaso[id] || {}).lichSu || []).slice().reverse(); if (!L.length) return '';
  return `<div class="card"><b>${daKhoa(id) ? '🔒 Sổ đang khóa, không sửa được.' : 'Sổ đang mở.'}</b><details><summary class="muted" style="cursor:pointer">Lịch sử khóa / mở (${L.length})</summary><ul style="margin:6px 0 0;padding-left:20px">${L.map(x => `<li>${esc(x.luc)} – ${esc(x.viec)}${x.nguoi ? ' – ' + esc(x.nguoi) : ''}${x.lyDo ? `: ${esc(x.lyDo)}` : ''}</li>`).join('')}</ul></details></div>`; };
async function ghiKhoa(id, khoa, lyDo) {
  const d = new Date(), hai = n => String(n).padStart(2, '0');
  const luc = `${hai(d.getDate())}/${hai(d.getMonth() + 1)}/${d.getFullYear()} ${hai(d.getHours())}:${hai(d.getMinutes())}`, nguoi = (window.PHIEN || {}).hoTen || '';
  if (await put(`${base()}/khoaso/${id}`, { khoa, lichSu: [...((S.khoaso[id] || {}).lichSu || []), { viec: khoa ? 'Khóa sổ' : 'Mở khóa', luc, lyDo: lyDo || '', nguoi }] })) toast(khoa ? 'Đã khóa sổ' : 'Đã mở khóa, sửa xong nhớ khóa lại');
}
function bindKhoa(id, ten, canhBao, xuat) {
  if ($('#ksLuu')) $('#ksLuu').onclick = async () => { const a = document.activeElement; if (a && a.blur) a.blur(); await sleep(150); toast(`Đã lưu ${ten}`); render(true); };
  if ($('#ksKhoa')) $('#ksKhoa').onclick = async () => { const cb = canhBao ? canhBao() : ''; if (await ask('Khóa ' + ten, `${cb ? `<p class="warn"><b>${cb}</b></p>` : ''}<p>Khóa rồi thì không ai sửa hoặc nạp Excel vào sổ này được. Muốn sửa phải mở khóa và ghi lý do.</p>`, 'Khóa sổ')) ghiKhoa(id, true); };
  if ($('#ksMo')) $('#ksMo').onclick = async () => { const o = await ask('Mở khóa ' + ten, '<label class="f"><span>Lý do sửa đổi (bắt buộc)</span><textarea id="ksLy" rows="3"></textarea></label>', 'Mở khóa', b => ({ ly: b.querySelector('#ksLy').value.trim() }), b => b.querySelector('#ksLy').value.trim().length < 5 ? 'Ghi rõ lý do sửa đổi trước khi mở khóa' : ''); if (o) ghiKhoa(id, false, o.ly); };
  if ($('#ksXuat')) $('#ksXuat').onclick = xuat;
}

/* ============================================================ SỔ TIỀN ĂN */
const chuLech = (l, hoc) => l > 0 ? `Sai: thừa ${soT(l)} ngày so với ${hoc} ngày học` : `Sai: thiếu ${soT(-l)} ngày so với ${hoc} ngày học`;
const taCua = ma => Object.values(S.tienan).find(x => x.ma === ma) || { ma, months: {} };
const beTienAn = (C, m, key) => allHS().filter(h => h.trangThai === 'Đang học' ? HP.schoolDays(C, h, m) > 0 || h.blTu || (taCua(h.ma).months || {})[key] : (taCua(h.ma).months || {})[key] || ((['Nghỉ học', 'Ra trường'].includes(h.trangThai) ? h.raTruong : h.trangThai === 'Bảo lưu' && h.blTu) && HP.schoolDays(C, h, m) > 0));
// 1 dòng sổ tiền ăn: nd = số ngày T2–T6 bé có trong danh sách (kể cả lễ)
function dongAn(C, h, m, t) {
  const nd = HP.schoolDays(C, h, m), coAn = t.an !== undefined && t.an !== null && t.an !== '', trong = !coAn && !num(t.cp) && !num(t.kp);
  const du = HP.netdays(Math.max(m, HP.toN(h.nhapHoc)), HP.eom(m)), doDang = nd > 0 && nd < du && (h.blTu || h.trangThai === 'Nghỉ học' || h.trangThai === 'Ra trường');   // bảo lưu / nghỉ học giữa tháng
  const an = coAn ? num(t.an) : Math.max(0, nd - num(t.cp) - num(t.kp)), lech = HP.soNgayLech(nd, t);
  const gia = (calc().giaBT[h.ma] || {})[HP.toS(m).slice(0, 7)] || C.tienAn;   // đơn giá lúc thu
  return { nd, coAn, doDang, an, lech, gia, kt: lech ? `<span class="warn"><b>${chuLech(lech, nd)}</b></span>` : trong ? '' : '<span class="ok">Khớp</span>', hoan: (doDang || (coAn && h.trangThai !== 'Đang học') ? du - an - num(t.kp) : num(t.cp)) * gia };
}
function mauTienAn(key) {
  const m = HP.toN(key + '-01'), C = ctxBe(), L = beTienAn(C, m, key);
  const H = ['Mã HS', 'Họ tên bé', 'Lớp', 'Tháng (mm/yyyy)', 'Số ngày học trong tháng (kể cả nghỉ lễ)', 'Nghỉ có phép (gồm cả nghỉ lễ)', 'Nghỉ không phép', 'Ngày ăn thực tế', 'KIỂM TRA', 'Ghi chú'];
  const ws = XLSX.utils.aoa_to_sheet([H, ...L.map(h => [h.ma, h.ten, h.lop || '', fm(m), HP.schoolDays(C, h, m), ...(t => [t.cp || '', t.kp || '', t.an ?? '', '', t.note || ''])((taCua(h.ma).months || {})[key] || {})])]);
  L.forEach((h, i) => { const n = i + 2; ws['I' + n] = { t: 'str', v: '', f: `IF(COUNTA(F${n}:H${n})=0,"",IF(F${n}+G${n}+H${n}=E${n},"Khớp",IF(F${n}+G${n}+H${n}>E${n},"SAI: THỪA "&(F${n}+G${n}+H${n}-E${n})&" ngày","SAI: THIẾU "&(E${n}-F${n}-G${n}-H${n})&" ngày")))` }; });
  ws['!cols'] = [12, 26, 12, 14, 20, 18, 16, 16, 24, 30].map(wch => ({ wch })); ws['!autofilter'] = { ref: `A1:J${L.length + 1}` };
  const hd = XLSX.utils.aoa_to_sheet([['Cách nhập'], ['Số đã nhập trên phần mềm được điền sẵn. Ô để trống thì khi nạp giữ nguyên số đang có, muốn xóa về 0 thì ghi 0.'], ['1. Chỉ điền 3 cột: Nghỉ có phép, Nghỉ không phép, Ngày ăn thực tế. Ngày nghỉ lễ cộng vào Nghỉ có phép để được hoàn tiền.'], ['2. Tổng 3 cột phải bằng Số ngày học trong tháng. Cột KIỂM TRA báo SAI thì xem lại, nạp lên phần mềm dòng sai cũng bị chặn.'], ['3. VD tháng có 22 ngày: có phép 2, không phép 2 thì ăn thực tế phải là 18. Điền 20 là thừa 2 ngày.']]); hd['!cols'] = [{ wch: 120 }];
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'So tien an'); XLSX.utils.book_append_sheet(wb, hd, 'Huong dan');
  saveFile(`Mau_so_tien_an_${S.coSo}_${key}.xlsx`, new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })]));
}
VIEWS['tien-an'] = app => {
  const C = ctxBe();
  const m0 = HP.toN(S.cfg.ThangTA || todayS());
  const months = Array.from({ length: 24 }, (_, i) => HP.som(m0, i));
  if (!S.taMonth) { const t = HP.som(HP.toN(todayS())); S.taMonth = months.includes(t) ? t : months[0]; }
  const m = S.taMonth, key = HP.toS(m).slice(0, 7), id = 'ta_' + key, lock = daKhoa(id), dis = lock ? 'disabled' : '';
  const tOf = ma => (taCua(ma).months || {})[key] || {};
  const all = beTienAn(C, m, key), rows = filterHS(all, S.q, { lop: S.f.lop }).map(h => ({ h, t: tOf(h.ma), x: dongAn(C, h, m, tOf(h.ma)) }));
  const sum = f => rows.reduce((s, r) => s + num(f(r)), 0);
  app.innerHTML = `${ph(`Sổ tiền ăn tháng ${fm(m)}`, `Bán trú ${money(C.tienAn)}đ/ngày. Hoàn ngày nghỉ có phép ở lần thu sau, theo đơn giá phụ huynh đã nộp; nghỉ không phép không hoàn. <b>Ngày nghỉ lễ cộng luôn vào "Nghỉ có phép"</b>.`, nutSo(id, 'Xuất sổ hoàn tiền ăn'))}
  ${theKhoa(id)}
  <div class="bar"><select id="tm" style="width:auto">${optList(months.map(x => [x, 'Tháng ' + fm(x) + (daKhoa('ta_' + HP.toS(x).slice(0, 7)) ? ' 🔒' : '')]), m, false)}</select>
  <input id="tq" placeholder="Tìm bé…" value="${esc(S.q)}" style="max-width:240px"><select id="tl2" style="width:auto">${optList([['', 'Tất cả lớp'], ...lopList()], S.f.lop, false)}</select></div>
  <div class="kpis"><div class="kpi"><b>${rows.length}</b><span>Bé</span></div><div class="kpi"><b>${sum(r => r.t.cp)}</b><span>Ngày nghỉ có phép</span></div><div class="kpi"><b>${sum(r => r.t.kp)}</b><span>Ngày nghỉ không phép</span></div><div class="kpi ${sum(r => r.x.lech ? 1 : 0) ? 'red' : ''}"><b>${sum(r => r.x.lech ? 1 : 0)}</b><span>Bé sai số ngày</span></div><div class="kpi blue"><b>${money(sum(r => r.x.hoan))}</b><span>Tiền hoàn lần thu sau</span></div></div>
  <div class="tbl"><table><thead><tr><th>Mã</th><th>Họ tên</th><th>Lớp</th><th class="r">Số ngày học</th><th class="r">Nghỉ có phép</th><th class="r">Nghỉ không phép</th><th class="r">Ngày ăn thực tế</th><th>Kiểm tra</th><th class="r">Tiền hoàn</th><th>Ghi chú</th></tr></thead><tbody>
  ${rows.map(({ h, t, x }) => { const o = (f, v, w, ph = '') => `<input class="n" style="width:${w}px" inputmode="numeric" data-ta="${esc(h.ma)}" data-f="${f}" value="${v}" placeholder="${ph}" ${dis} aria-label="${f === 'cp' ? 'Nghỉ có phép' : f === 'kp' ? 'Nghỉ không phép' : 'Ngày ăn thực tế'}">`;
    return `<tr><td class="nw">${esc(h.ma)}</td><td>${esc(h.ten)}${x.doDang ? ` <span class="badge ${x.coAn ? 'g' : 'y'}">${h.trangThai === 'Nghỉ học' ? 'nghỉ học' : 'bảo lưu'}${x.coAn ? '' : ': cần nhập'}</span>` : ''}</td><td>${esc(h.lop)}</td><td class="r">${x.nd}</td>
    <td>${o('cp', t.cp || '', 70)}</td><td>${o('kp', t.kp || '', 70)}</td><td>${o('an', x.coAn ? t.an : '', 80, x.an)}</td><td data-kt="${esc(h.ma)}">${x.kt}</td><td class="r" data-hoan="${esc(h.ma)}">${x.nd === 0 && h.blTu && !x.coAn ? '<small class="muted">bảo lưu cả tháng: tính ở kỳ thu sau</small>' : money(x.hoan)}</td><td><input data-ta="${esc(h.ma)}" data-f="note" value="${esc(t.note)}" ${dis}></td></tr>`; }).join('') || '<tr><td colspan="10" class="muted">Không có bé nào</td></tr>'}
  </tbody></table></div>
  ${lock ? '' : `<h3>Nạp từ Excel</h3>${impBox('tienan', 'File mẫu có sẵn danh sách bé, số ngày học của tháng và cột KIỂM TRA tự báo sai khi tổng số ngày không khớp. Dòng sai sẽ không nạp được.')}`}`;
  $('#tm').onchange = e => { S.taMonth = +e.target.value; S.imp = null; render(true); };
  timNgay('#tq');
  $('#tl2').onchange = e => { S.f.lop = e.target.value; render(true); };
  $$('[data-ta]').forEach(e => e.addEventListener('change', async () => {
    const ma = e.dataset.ta; const t = clone(taCua(ma)); delete t._id; t.ma = ma; t.months = t.months || {};
    const x = t.months[key] = t.months[key] || {}; x[e.dataset.f] = e.dataset.f === 'note' ? e.value : num(e.value);
    if (e.dataset.f === 'an' && e.value.trim() === '') delete x.an;   // trống = tự tính; 0 = không ăn ngày nào
    if (!x.cp && !x.kp && !x.note && x.an === undefined) delete t.months[key];
    const d = dongAn(C, hsByMa(ma), m, x), kt = $(`[data-kt="${CSS.escape(ma)}"]`), ho = $(`[data-hoan="${CSS.escape(ma)}"]`); if (kt) kt.innerHTML = d.kt; if (ho) ho.textContent = money(d.hoan);
    await put(`${base()}/tienan/${safe(ma)}`, t);
  }));
  bindKhoa(id, `sổ tiền ăn tháng ${fm(m)}`, () => { const n = all.filter(h => dongAn(C, h, m, tOf(h.ma)).lech).length; return n ? `Còn ${n} bé sai số ngày, nên sửa trước khi khóa.` : ''; },
    () => saveFile(`So_hoan_tien_an_${S.coSo}_${key}.xlsx`, xlsxBlob([['Hoan tien an ' + key, [['Mã HS', 'Họ tên', 'Lớp', 'Tháng', 'Số ngày học', 'Nghỉ có phép', 'Nghỉ không phép', 'Ngày ăn thực tế', 'Kiểm tra', 'Đơn giá', 'Tiền hoàn', 'Ghi chú'],
      ...rows.map(({ h, t, x }) => [h.ma, h.ten, h.lop || '', fm(m), x.nd, num(t.cp), num(t.kp), x.an, x.lech ? chuLech(x.lech, x.nd) : 'Khớp', x.gia, x.hoan, t.note || '']), ['', 'TỔNG', '', '', '', sum(r => r.t.cp), sum(r => r.t.kp), sum(r => r.x.an), '', '', sum(r => r.x.hoan), '']]]])));
  if (!lock) bindImp('tienan', { thang: key });
};

/* ============================================================ PHÁT SINH & ĐỒNG PHỤC */
VIEWS['phat-sinh'] = app => {
  const K = curKy();
  if (!K) { app.innerHTML = ph('Phát sinh & đồng phục', '') + empty('Chưa có kỳ thu', 'Phát sinh và đồng phục được ghi vào 1 kỳ thu. Tạo kỳ thu trước ở mục "Tạo & chốt kỳ thu".'); return; }
  const tab = S.tab.ps || 'ps'; const chot = K.trangThai === 'chot', idK = `${tab}_${K._id}`, lock = chot || daKhoa(idK);
  const hs = allHS(); const hh = S.cfg.hangHoa || [];
  const psOf = ma => S.phatsinh[`${K._id}__${safe(ma)}`] || {};
  const dps = Object.values(S.dongphuc).filter(x => x.kyId === K._id).sort((a, b) => String(a.ma).localeCompare(String(b.ma)));
  const list = filterHS(hs.filter(h => h.trangThai === 'Đang học'), S.q, { lop: S.f.lop });
  const PF = PSF(K._id), laChu = k => k === 'khacND' || k === 'hoanND', coPS = h => PF.some(([k]) => psOf(h.ma)[k]);
  const shown = S.f.psAll || norm(S.q) ? list : list.filter(coPS);   // đang gõ tìm thì hiện mọi bé khớp để nhập luôn
  app.innerHTML = `${ph('Phát sinh & đồng phục', 'Trông muộn, nộp muộn, phí và hoàn khác, đồng phục mua thêm. Ghi vào kỳ thu đang chọn.', `<span>Kỳ thu</span><select id="psK" style="width:auto">${kyOpts(K._id)}</select>`)}
  ${chot ? '' : theKhoa(idK)}${chot ? '<div class="card warn">Kỳ này đã chốt. Muốn sửa phát sinh, mở lại kỳ ở mục "Tạo & chốt kỳ thu".</div>' : ''}
  <div class="tabs"><button data-pt="ps" class="${tab === 'ps' ? 'on' : ''}">Phát sinh khác (${Object.values(S.phatsinh).filter(x => x.kyId === K._id).length} bé)</button><button data-pt="dp" class="${tab === 'dp' ? 'on' : ''}">Đồng phục (${dps.length} dòng)</button></div>
  <div class="bar">${chot ? `<button id="ksXuat">Xuất Excel</button>` : nutSo(idK, tab === 'ps' ? 'Xuất sổ phát sinh khác' : 'Xuất sổ đồng phục')}</div>
  ${tab === 'ps' ? `
  <div class="bar"><input id="pq" placeholder="Gõ tên bé để nhập…" value="${esc(S.q)}" style="max-width:240px"><select id="pl" style="width:auto">${optList([['', 'Tất cả lớp'], ...lopList()], S.f.lop, false)}</select>
  <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="pAll" ${S.f.psAll ? 'checked' : ''}> Hiện tất cả bé (để nhập tay)</label></div>
  <div class="tbl"><table><thead><tr><th>Bé</th>${PF.map(([, l, p]) => `<th>${esc(l)}${p && num(p.gia) ? `<br>× ${money(p.gia)}đ` : ''}</th>`).join('')}</tr></thead><tbody>
  ${shown.map(h => { const p = psOf(h.ma); return `<tr><td><b>${esc(h.ten)}</b><br><small class="muted">${esc(h.ma)} · ${esc(h.lop)}</small></td>${PF.map(([k]) => `<td><input ${laChu(k) ? '' : 'class="n" inputmode="numeric"'} style="width:${laChu(k) ? 160 : isMoneyPS(k) ? 110 : 70}px" data-ps="${esc(h.ma)}" data-f="${k}" value="${p[k] ? (laChu(k) ? esc(p[k]) : isMoneyPS(k) ? money(p[k]) : p[k]) : ''}" ${lock ? 'disabled' : ''}></td>`).join('')}</tr>`; }).join('') || `<tr><td colspan="${PF.length + 1}" class="muted">${norm(S.q) ? `Không có bé đang học nào khớp "${esc(S.q)}"${S.f.lop ? ` trong lớp ${esc(S.f.lop)}` : ''}.` : 'Chưa có phát sinh. Gõ tên bé vào ô tìm để nhập, hoặc nạp từ Excel bên dưới.'}</td></tr>`}
  </tbody></table></div>
  ${lock ? '' : `<h3>Nạp từ Excel</h3>${impBox('phatsinh', 'File gồm mã HS (hoặc họ tên) và các cột phát sinh như file mẫu. Cột nào có trong file thì ghi đè cột đó.')}`}` : `
  ${lock ? '' : `<div class="card"><h2>Thêm đồng phục</h2><div class="grid"><label class="f"><span>Học sinh</span><select id="dM" data-hs>${hsOptions('')}</select></label>
  <label class="f"><span>Mặt hàng</span><select id="dH">${optList(hh.map(x => [x.ma, `${x.ten}${x.gia ? ' – ' + money(x.gia) : ''}`]), '')}</select></label>
  <label class="f"><span>Số lượng</span><input class="n" id="dS" value="1"></label><label class="f"><span>Đơn giá (trống = theo danh mục)</span><input class="n" id="dG"></label></div>
  <div class="bar"><button class="pri" id="dAdd">Thêm</button></div></div>`}
  <div class="tbl"><table><thead><tr><th>Bé</th><th>Mặt hàng</th><th class="r">SL</th><th class="r">Đơn giá</th><th class="r">Thành tiền</th><th></th></tr></thead><tbody>
  ${dps.map(x => `<tr><td>${esc(studentName(x.ma))} <small class="muted">${esc(x.ma)}</small></td><td>${esc(x.ten)}</td><td class="r">${esc(x.sl)}</td><td class="r">${money(x.gia)}</td><td class="r">${money(num(x.sl) * num(x.gia))}</td><td>${lock ? '' : `<button class="link" data-ddp="${esc(x._id)}" aria-label="Xóa">✕</button>`}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Chưa có</td></tr>'}
  </tbody><tfoot><tr><td colspan="4">Tổng</td><td class="r">${money(dps.reduce((s, x) => s + num(x.sl) * num(x.gia), 0))}</td><td></td></tr></tfoot></table></div>
  ${lock ? '' : `<h3>Nạp từ Excel</h3>${impBox('dongphuc', 'File gồm mã HS (hoặc họ tên), mã hàng hoặc tên hàng đúng như danh mục ở Cài đặt, số lượng, đơn giá.')}`}`}`;
  $('#psK').onchange = e => { S.ky = e.target.value; render(true); };
  $$('[data-pt]').forEach(b => b.onclick = () => { S.tab.ps = b.dataset.pt; S.imp = null; render(true); });
  bindKhoa(idK, `sổ ${tab === 'ps' ? 'phát sinh' : 'đồng phục'} ${K.ten}`, null, () => tab === 'ps'
    ? saveFile(`So_phat_sinh_${S.coSo}_${K._id}.xlsx`, xlsxBlob([[K.ten, [['Mã HS', 'Họ tên', 'Lớp', ...PF.map(x => x[1]), 'Tiền trông muộn', 'Tiền nộp muộn'], ...hs.filter(coPS).map(h => { const p = psOf(h.ma); return [h.ma, h.ten, h.lop || '', ...PF.map(([k]) => p[k] || ''), [1, 2, 3, 4, 5].reduce((s, i) => s + num(p['tm' + i]) * num(S.cfg['TM' + i]), 0), num(p.nm) * num(S.cfg.PhiNopMuon)]; })]]]))
    : saveFile(`So_dong_phuc_${S.coSo}_${K._id}.xlsx`, xlsxBlob([[K.ten, [['Ngày', 'Mã HS', 'Họ tên', 'Lớp', 'Mã hàng', 'Tên hàng', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền'], ...dps.map(x => [fd(x.ngay), x.ma, studentName(x.ma), (hsByMa(x.ma) || {}).lop || '', x.hh, x.ten, x.dvt || '', num(x.sl), num(x.gia), num(x.sl) * num(x.gia)])]]])));
  if (tab === 'ps') {
    timNgay('#pq');
    $('#pl').onchange = e => { S.f.lop = e.target.value; render(true); };
    $('#pAll').onchange = e => { S.f.psAll = e.target.checked; render(true); };
    $$('[data-ps]').forEach(e => e.addEventListener('change', async () => {
      const ma = e.dataset.ps; const p = Object.assign({ ma, kyId: K._id }, clone(psOf(ma))); delete p._id;
      const k = e.dataset.f; p[k] = laChu(k) ? e.value : num(e.value);
      if (isMoneyPS(k) && p[k]) e.value = money(p[k]);
      await put(`${base()}/phatsinh/${K._id}__${safe(ma)}`, p);
    }));
    bindImp('phatsinh', { ky: K._id });
  } else {
    if ($('#dAdd')) $('#dAdd').onclick = async () => {
      const ma = $('#dM').value, code = $('#dH').value; const it = hh.find(x => x.ma === code);
      if (!ma || !it) return toast('Chọn học sinh và mặt hàng');
      const gia = num($('#dG').value) || num(it.gia); if (!gia) return toast('Mặt hàng chưa có giá, nhập đơn giá');
      await khoaNut($('#dAdd'), async () => { const o = $('#dM'); if (await put(`${base()}/dongphuc/D${Date.now()}`, { ngay: todayS(), ma, hh: it.ma, ten: it.ten, dvt: it.dvt, sl: num($('#dS').value) || 1, gia, kyId: K._id })) { toast('Đã thêm'); o.value = ''; } });
    };
    $$('[data-ddp]').forEach(bt => bt.onclick = () => del(`${base()}/dongphuc/${bt.dataset.ddp}`));
    bindImp('dongphuc', { ky: K._id });
  }
};

/* ============================================================ FILE */
// khóa nút trong lúc lưu để bấm đúp không ghi 2 lần
async function khoaNut(n, viec) { if (!n || n.disabled) return; n.disabled = true; try { await viec(); } finally { setTimeout(() => { n.disabled = false; }, 600); } }
async function saveFile(name, data) {
  if (!dl) { toast('Trang này chưa tải file được ở chế độ xem hiện tại'); return; }
  try { await dl.save({ filename: name, data }); } catch (e) { if (e.code !== 'declined') toast('Không tải được: ' + (e.message || e.code)); }
}
function xlsxBlob(sheets) {
  const wb = XLSX.utils.book_new();
  for (const [name, aoa] of sheets) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), String(name).replace(/[:\\/?*\[\]]/g, '.').slice(0, 31));   // Excel không nhận các dấu này trong tên sheet ("Tháng 02/2027")
  return new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })]);
}

/* ============================================================ DÒNG BIỂU PHÍ & MISA */
function noticeLines(C, K, h, b) {
  const cf = S.cfg; const k = num(h.ky);
  const I = [], II = [], B = [];
  const mLines = b.hpLines.filter(l => !l.day);
  b.hpLines.forEach(l => {
    if (l.day) I.push([`Học phí từ ${fd(l.tu)} đến ${fd(l.den)} (tính theo ngày học)`, 'Ngày', l.qty, l.price, l.amount]);
    else { const gi = mLines.indexOf(l) + 1;
      I.push([`Học phí${b.kyRieng ? ` đóng ${b.O} tháng` : b.catNghi ? '' : k >= 6 ? ` gói ${k} tháng` : ''}${!b.kyRieng && !b.catNghi && k >= 6 && b.O !== k && gi === 1 ? ` (thu ${b.O} tháng)` : ''} từ ${fd(l.tu)} đến ${fd(l.den)}`, 'Tháng', l.qty, l.price, l.amount]); }
  });
  I.push([`Phí dịch vụ bán trú từ ${fd(b.btTu)} đến ${fd(b.btDen)}`, 'Ngày', b.btDays, C.tienAn, b.banTru]);
  I.push(['Phí xe buýt', 'Tháng', b.busThang, num(h.xeBus), b.bus]);
  if (b.busDC > 0) I.push([`Phí xe buýt thu thêm kỳ trước (tháng ${fm(b.qt1)} - ${fm(b.qt2)}, đăng ký thêm)`, 'Tháng', b.busDCThang, b.busDCGia, b.busDC]);
  const TEN = { ptt: 'Phí phát triển trường', hl: 'Phí học liệu và hoạt động ngoại khóa' };
  b.namRows.forEach(x => I.push([`${TEN[x.k]} (không hoàn lại) từ ${fd(x.tu)} đến ${fd(x.den)}`, x.nam ? (HP.monthsBetween(x.tu, x.den) === 11 ? 'Năm' : 'Kỳ') : 'Tháng', x.sl, x.gia, x.tien]));
  I.push([TEN.ptt + ' (điều chỉnh)', '', '', '', b.adjPTT]);
  I.push([TEN.hl + ' (điều chỉnh)', '', '', '', b.adjHL]);
  b.dpList.forEach(x => II.push([`Đồng phục: ${x.ten}`, x.dvt || '', num(x.sl), num(x.gia), num(x.sl) * num(x.gia)]));
  [['17h30-17h59', 'TM1'], ['18h-18h14', 'TM2'], ['18h15-18h29', 'TM3'], ['18h30-19h29', 'TM4'], ['19h30-20h29', 'TM5']].forEach(([t, kk], i) => II.push([`Phí trông muộn (${t})`, 'Lần', b.tm[i], num(cf[kk]), b.tm[i] * num(cf[kk])]));
  II.push(['Phí nộp học phí muộn', 'Ngày', b.nmDays, num(cf.PhiNopMuon), b.nopMuon]);
  II.push(['CLB thứ 7', '', '', '', b.clb]);
  b.phiThem.forEach(x => II.push([x.ten, ...(x.dvt ? [x.dvt, x.sl, x.gia] : ['', '', '']), x.tien]));
  II.push([`Phí khác${b.khacND ? ' (' + b.khacND + ')' : ''}`, '', '', '', b.khacTay]);
  const kt = `tháng ${fm(b.kt1)}${fm(b.kt1) === fm(b.kt2) ? '' : ' - ' + fm(b.kt2)}`, qt = `tháng ${fm(b.qt1)} - ${fm(b.qt2)}`;
  B.push([`Phí bán trú hoàn ngày nghỉ có phép, nghỉ lễ (${kt})`, 'Ngày', b.cpDays - b.cpMuon, b.giaHoan, (b.cpDays - b.cpMuon) * b.giaHoan]);
  for (const x of b.muonGia) B.push([`Phí bán trú ${x.ngay < 0 ? 'điều chỉnh' : 'hoàn bổ sung'} ngày nghỉ của tháng ${x.thang.map(m => fm(m + '-01')).join(', ')} (chưa tính ở biểu phí trước)`, 'Ngày', x.ngay, x.gia, x.ngay * x.gia]);
  B.push([`Phí bán trú ${b.dcDays < 0 ? 'thu thêm' : 'hoàn'} theo số ngày ăn thực tế (${kt})`, 'Ngày', b.dcDays, b.giaHoan, b.dcDays * b.giaHoan]);
  if (b.busDC < 0) B.push([`Phí xe buýt hoàn theo quyết định của trường (${qt})`, 'Tháng', -b.busDCThang, b.busDCGia, -b.busDC]);
  B.push([`Hoàn khác${b.hoanND ? ' (' + b.hoanND + ')' : ''}`, '', '', '', b.hoanKhac]);
  const nz = a => a.filter(r => Math.abs(r[4]) >= 1);
  const N = b.nhLines.map(x => [`${x.ten}${num(x.giam) ? ` (giá ${money(x.gia)}, giảm ${money(x.giam)}${x.ud ? ': ' + x.ud : ''})` : ''}`, x.dv || 'Lần', 1, x.tien, x.tien]);
  return { I: nz(I), II: nz(II), B: nz(B), ...(N.length ? { N } : {}) };
}
function misaLines(C, K, h, b) {
  const cf = S.cfg, md = i => (cf.misaDV || [])[i - 1] || {};
  const L = [];
  const add = (i, ten, qty, price) => { const amount = Math.round(qty * price); if (!amount) return; const d = md(i); L.push({ i, ma: d.ma || '', ten: `${d.hd || ''} ${ten} của bé ${h.ten}`.replace(/\s+/g, ' ').trim(), dvt: d.dvt || '', qty, price, amount }); };
  for (const l of b.hpLines) add(l.day ? 1 : 2, `từ ${fd(l.tu)}-${fd(l.den)}`, l.qty, l.price);
  // ngày hoàn cùng đơn giá thì trừ thẳng vào số ngày; khác giá thì 1 dòng tiền đã trừ hoàn (file MISA không nhận dòng âm)
  const tu = `${K.ten} từ ${fd(b.btTu)} đến ${fd(b.btDen)}`, hoan = [[b.giaHoan, b.cpDays - b.cpMuon + b.dcDays], ...b.muonGia.map(x => [x.gia, x.ngay])].filter(x => x[1]);
  if (hoan.every(x => x[0] === C.tienAn)) add(4, tu, b.btDays - b.cpDays - b.dcDays, C.tienAn);
  else { add(4, `${tu} (${b.btDays} ngày × ${money(C.tienAn)}đ, ${hoan.map(([g, n]) => `${n < 0 ? 'thu thêm' : 'trừ hoàn'} ${soT(Math.abs(n))} ngày × ${money(g)}đ`).join(', ')})`, 1, b.banTru - b.hoanBT); const d = L[L.length - 1]; if (d && d.i === 4) d.dvt = 'Kỳ'; }
  const gop = b.bus && b.busDC && b.busDCGia === num(h.xeBus);   // cùng đơn giá thì gộp 1 dòng, tránh dòng âm
  if (b.bus) add(5, K.ten, b.busThang + (gop ? b.busDCThang : 0), num(h.xeBus));
  if (b.busDC && !gop) add(5, 'điều chỉnh kỳ trước', b.busDCThang, b.busDCGia);
  for (const [k, nam, thang, dc] of [['ptt', 6, 14, b.adjPTT], ['hl', 7, 15, b.adjHL]]) {
    const R = b.namRows.filter(x => x.k === k);
    R.forEach((x, i) => { const d = i ? 0 : dc; add(x.nam ? nam : thang, cf.NamHoc || '', d ? 1 : x.sl, d ? x.tien + d : x.gia); });
    if (!R.length && dc) add(nam, cf.NamHoc || '', 1, dc);
  }
  ['TM1', 'TM2', 'TM3', 'TM4'].forEach((k, i) => add(8 + i, K.ten, b.tm[i], num(cf[k])));
  if (b.tm[4]) add(md(16).ma ? 16 : 11, K.ten + ' (19h30-20h29)', b.tm[4], num(cf.TM5));
  add(12, K.ten, b.nmDays, num(cf.PhiNopMuon));
  add(20, K.ten, 1, b.clb);
  for (const x of b.nhLines) { const i = { phiGhiDanh: 17, phiHocThu: 18, phiDongPhuc: 19 }[x.khoan]; if (i) add(i, '', 1, x.tien); }   // đặt cọc là tiền giữ hộ, không xuất hóa đơn
  for (const x of b.phiThem) { const d = dvCua({ px: x.ma }); L.push({ i: 13, px: x.ma, ma: d.ma, ten: `${x.ten} của bé ${h.ten}`, dvt: x.dvt || d.dvt || '', qty: x.sl, price: x.gia, amount: x.tien }); }
  if (b.khacTay) add(13, b.khacND || K.ten, 1, b.khacTay);
  return L;
}

/* ============================================================ KỲ THU */
function nextKyDefault() {
  const L = kyQuy(); const last = L[L.length - 1];
  const d = last ? HP.toN(last.cuoi) + 1 : HP.toN(soDuNgay()) + 1;
  const [y, m] = HP.ymd(d); const q = Math.floor((m - 1) / 3) + 1;
  return { ten: `Quý ${['I', 'II', 'III', 'IV'][q - 1]}.${y}`, dau: HP.toS(d), cuoi: HP.toS(HP.eom(d, 2)), hanNop: HP.toS(d + 7), ngayLap: HP.toS(d), truocTu: HP.toS(HP.som(d, -3)), truocDen: HP.toS(d - 1) };
}
/* Bé đóng theo tháng: tháng đầu quý nằm trong kỳ quý, tháng 2 và 3 của quý thu bằng "kỳ tháng".
   Hạn tính và xuất biểu phí: ngày 05 của tháng đó. */
// tiền của bé không có trong kỳ tháng thì ghi vào kỳ quý chứa tháng đó
function kyChoBe(kyId, ma) {
  const K = kyById(kyId); if (!K || K.loai !== 'thang' || (calc().per[kyId] || {})[ma]) return kyId;
  const Q = kyQuy().filter(k => k.dau <= K.dau).pop(); return Q ? Q._id : kyId;
}
function thangCanLap() {
  const { paidNow } = calc(); const kids = allHS().filter(h => h.trangThai === 'Đang học' && num(h.ky) === 1); const out = [];
  if (!kids.length) return out;
  const L = kyList();
  for (const Q of kyQuy()) for (let m = HP.som(HP.toN(Q.dau), 1); m <= HP.toN(Q.cuoi); m = HP.som(m, 1)) {
    const K = L.find(k => k.loai === 'thang' && k.dau === HP.toS(m)); if (K && K.trangThai === 'chot') continue;
    const be = K ? kids.filter(h => num(((calc().per[K._id] || {})[h.ma] || {}).phaiNop) && !(K.daXuat || {})[h.ma])
      : kids.filter(h => (paidNow[h.ma] || 0) < HP.eom(m) && HP.toN(h.nhapHoc) <= HP.eom(m) && (HP.raTruong(h) || HP.FAR) >= m);
    if (be.length) out.push({ m, K, be });
  }
  return out;
}
const kyThangDefault = m => ({ loai: 'thang', ten: `Tháng ${fm(m)}`, dau: HP.toS(m), cuoi: HP.toS(HP.eom(m)), ngayLap: HP.toS(m), truocTu: '', truocDen: '' });
/* Hạn nộp trên biểu phí. Kỳ tháng: 5 ngày làm việc kể từ ngày xuất PDF của từng bé; tải lại bản không đổi số tiền thì giữ hạn cũ. */
function hanNop(K, ma, tien) {
  if (K.loai !== 'thang') {   // bé nhập học giữa kỳ: 5 ngày làm việc kể từ ngày nhập học, như trên biểu phí nhập học
    const nh = HP.toN((hsByMa(ma) || {}).nhapHoc);
    return nh > HP.toN(K.dau) && nh <= HP.toN(K.cuoi) ? { han: HP.toS(Math.max(HP.toN(K.hanNop), HP.workdaysAfter(nh, 5, (S.cfg.ngayLe || []).map(HP.toN)))) } : { han: K.hanNop };
  }
  const x = (K.daXuat || {})[ma], chot = K.trangThai === 'chot';
  if (x && x.han && (chot || Math.abs(num(x.tien) - num(tien)) < 1)) return { han: x.han, tu: x.tuNgay };
  const tu = chot ? K.ngayChot || todayS() : todayS();
  return { han: HP.toS(HP.workdaysAfter(HP.toN(tu), 5, (S.cfg.ngayLe || []).map(HP.toN))), tu };
}
function nhacXe() {
  const nay = HP.toN(todayS()), n = allHS().filter(h => h.trangThai === 'Đang học' && num(h.xeBus) && (!h.busDen || HP.toN(h.busDen) >= nay)).length;
  const huy = allHS().filter(h => num(h.xeBus) && h.busDen && !h.busHoan && HP.toN(h.busDen) < nay && HP.toN(h.busDen) >= nay - 92);
  if (n >= 3 || (!n && !huy.length)) return '';
  return `<div class="card" style="border-color:var(--amber)"><b>Xe buýt: còn ${n} bé đăng ký, dưới mức 3 bé để chạy tuyến</b><br><span class="muted">Trường chọn: chịu lỗ giữ tuyến, hoặc đóng tuyến (nhập "Đi xe đến ngày" cho các bé còn lại và chọn "Trường duyệt hoàn" nếu hoàn tiền).${huy.length ? ' Vừa ngừng đi: ' + esc(huy.map(h => h.ten).join(', ')) + '.' : ''}</span></div>`;
}
function nhacNghi() {
  const nay = todayS(), L = canQT().filter(h => h.trangThai === 'Đang học'), D = Object.values(S.quyettoan).filter(p => p.trangThai !== 'chot' && p.ngayCuoi && p.ngayCuoi <= nay && hsByMa(p.ma)), T = Object.values(S.quyettoan).filter(p => hsByMa(p.ma)).map(p => [p, treQT(p)]).filter(x => x[1]); if (!L.length && !D.length && !T.length) return '';
  return `<div class="card" style="border-color:var(--amber)"><b>Quyết toán nghỉ học: ${L.length + D.length + T.length} bé cần xử lý</b><br><span class="muted">${esc([...L.map(h => `${h.ten} nghỉ ${fd(h.nghiDuKien)}`), ...T.map(([p, t]) => `${studentName(p.ma)} quá hạn nộp thêm ${t.ngay} ngày`), ...D.map(p => `${studentName(p.ma)} có phiếu chưa chốt`)].slice(0, 8).join(', '))}. <a href="#quyet-toan">Mở trang quyết toán</a></span></div>`;
}
function nhacThang() {
  const nay = HP.toN(todayS());
  return thangCanLap().filter(x => x.m - 5 <= nay).map(x => { const han = x.m + 4, tre = nay > han;
    return `<div class="card" style="border-color:var(--${tre ? 'red' : 'amber'})"><div class="bar" style="margin:0"><div style="flex:1"><b class="${tre ? 'warn' : ''}">${tre ? 'QUÁ HẠN' : 'Đến hạn'}: biểu phí tháng ${fm(x.m)} cho ${x.be.length} bé đóng theo tháng</b><br><span class="muted">Phải tính và xuất trước hết ngày ${fd(han)}. ${esc(x.be.slice(0, 6).map(h => h.ten).join(', '))}${x.be.length > 6 ? '…' : ''}</span></div>${x.K ? `<button class="pri" data-ktx="${esc(x.K._id)}">Mở biểu phí để xuất</button>` : `<button class="pri" data-ktm="${x.m}">Tạo kỳ tháng ${fm(x.m)}</button>`}</div></div>`; }).join('');
}
function bindNhacThang() {
  $$('[data-ktm]').forEach(b => b.onclick = () => kyForm(null, kyThangDefault(+b.dataset.ktm)));
  $$('[data-ktx]').forEach(b => b.onclick = () => { S.ky = b.dataset.ktx; S.f.bpChg = false; location.hash = 'bieu-phi'; });
}
async function kyForm(K, def) {
  const k = K ? clone(K) : def || nextKyDefault(); const thang = k.loai === 'thang';
  const F = [['ten', 'Tên kỳ (in trên biểu phí)'], ['dau', 'Từ ngày', 'date'], ['cuoi', 'Đến ngày', 'date'], ['hanNop', 'Hạn nộp', 'date'], ['ngayLap', 'Ngày lập biểu / chứng từ MISA', 'date'], ['truocTu', 'Hoàn tiền ăn của các tháng từ', 'date'], ['truocDen', 'đến', 'date']].filter(x => !thang || !(x[0].startsWith('truoc') || x[0] === 'hanNop'));
  const r = await ask(K ? 'Sửa kỳ thu' : thang ? 'Tạo kỳ tháng' : 'Tạo kỳ thu mới', `<p class="muted">${thang ? 'Thu của các bé đóng theo tháng: học phí, bán trú, phí phát triển trường, học liệu của tháng này và phát sinh ghi vào kỳ này; hoàn tiền ăn của tháng trước. Xe buýt vẫn thu theo quý. Hạn nộp tự tính: 5 ngày làm việc (T2–T6) kể từ ngày xuất PDF.' : 'Kỳ thu lấy học phí theo kỳ đóng của từng bé, bán trú theo số ngày học, và hoàn ngày nghỉ có phép (đã gồm nghỉ lễ) của các tháng kỳ trước.'}</p><div class="grid">${F.map(([f, l, t]) => `<label class="f"><span>${l}</span><input data-kf="${f}" ${t ? 'type="date"' : ''} value="${esc(k[f] || '')}"></label>`).join('')}</div>`, K ? 'Lưu' : 'Tạo kỳ thu', b => { const o = {}; b.querySelectorAll('[data-kf]').forEach(e => o[e.dataset.kf] = e.value); return o; });
  if (!r) return;
  if (!r.ten || !r.dau || !r.cuoi || r.cuoi < r.dau) return toast('Cần tên kỳ, ngày đầu và ngày cuối hợp lệ');
  if (thang && kyList().some(x => x.loai === 'thang' && x.dau === r.dau && !(K && x._id === K._id))) return toast('Đã có kỳ của tháng này');
  const id0 = (thang ? 'T' : 'K') + r.dau.slice(0, 7).replace('-', '');
  const id = K ? K._id : id0 + (S.kythu[id0] ? '_' + Date.now() % 1000 : '');
  const d = Object.assign(K ? clone(K) : { trangThai: 'nhap', tao: todayS(), ...(thang ? { loai: 'thang' } : {}) }, r); delete d._id;
  if (await put(`${base()}/kythu/${id}`, d)) { S.ky = id; toast(K ? 'Đã lưu' : 'Đã tạo ' + r.ten); }
}
const khacOf = v => num(v.bus) + Math.max(0, num(v.busDC)) + num(v.dongPhuc) + num(v.trongMuon) + num(v.nopMuon) + num(v.khac) + num(v.clb) + num(v.phiNH);
// các bé có trong bảng của 1 kỳ, theo số liệu mới nhất
function dongKy(K) { const { hs, per, ledger } = calc(), v = per[K._id] || {};
  return hs.filter(h => v[h.ma] && (K.loai === 'thang' || h.trangThai === 'Đang học' || (v[h.ma].warn || []).length || num(v[h.ma].phaiNop) || (ledger[h.ma].byKy[K._id] || {}).tong)).map(h => ({ h, v: v[h.ma], l: ledger[h.ma].byKy[K._id] })); }
VIEWS['ky-thu'] = app => {
  const { hs, per } = calc(); const L = kyList(); const K = curKy();
  const tabs = `<div class="tabs">${L.map(k => `<button data-ky="${k._id}" class="${K && k._id === K._id ? 'on' : ''}">${esc(k.ten)} <span class="badge ${k.trangThai === 'chot' ? 'g' : 'y'}">${k.trangThai === 'chot' ? 'đã chốt' : 'nháp'}</span></button>`).join('')}</div>`;
  if (!K) {
    app.innerHTML = `${ph('Tạo & chốt kỳ thu', 'Mỗi kỳ (thường là 1 quý) gồm học phí, bán trú, phí năm học, phát sinh và hoàn tiền kỳ trước.', '<button class="pri" id="kNew">+ Tạo kỳ thu mới</button>')}${empty('Chưa có kỳ thu nào', `Kiểm tra lại Cài đặt, Hồ sơ học sinh và Học phí & ưu đãi, rồi bấm "Tạo kỳ thu mới". Kỳ đầu tiên bắt đầu từ ${fd(HP.toN(soDuNgay()) + 1)}.`)}`;
    $('#kNew').onclick = () => kyForm(); return;
  }
  const lock = K.trangThai === 'chot';
  const act = hs.filter(h => h.trangThai === 'Đang học');
  const laThang = K.loai === 'thang';
  const rows = dongKy(K);
  const bs = rows.filter(r => r.v.boSung);
  const missHP = act.filter(h => !num(h.hpGoc) && !num(h.hpCoDinh)), chuaChon = rows.filter(r => r.v.chuaChon);
  const tm = []; if (!laThang) for (let m = HP.som(HP.toN(K.truocTu || K.dau)); m <= HP.toN(K.truocDen || K.dau); m = HP.som(m, 1)) tm.push(HP.toS(m).slice(0, 7));
  const taCnt = m => Object.values(S.tienan).filter(t => (t.months || {})[m]).length;
  const nPS = Object.values(S.phatsinh).filter(x => x.kyId === K._id).length, nDP = Object.values(S.dongphuc).filter(x => x.kyId === K._id).length;
  const INFO = ['Chưa có ngày sinh', 'Đã đóng HP hết kỳ này', THEO_THANG, CHUA_CHON]; const realW = r => (r.v.warn || []).filter(w => !INFO.includes(w)); const nW = rows.filter(r => realW(r).length).length; const nNS = rows.filter(r => (r.v.warn || []).includes('Chưa có ngày sinh')).length;
  const earlierDraft = L.find(k => k.dau < K.dau && k.trangThai !== 'chot');
  const laterChot = L.find(k => k.dau > K.dau && k.trangThai === 'chot');
  const T = f => rows.reduce((s, r) => s + num(f(r)), 0);
  const chk = (ok, t, href) => `<li class="${ok ? 'ok' : 'warn'}">${ok ? '✓' : '!'} ${t}${href ? ` · <a href="#${href}">mở</a>` : ''}</li>`;
  app.innerHTML = `${ph('Tạo & chốt kỳ thu', 'Kỳ nháp tự tính lại khi bạn sửa dữ liệu. Chốt kỳ sau khi đã kiểm tra và gửi biểu phí; kỳ đã chốt giữ nguyên số liệu.', '<button id="kNew">+ Tạo kỳ thu mới</button>')}
  ${nhacThang()}${tabs}
  <div class="card"><div class="bar" style="margin-top:0"><div style="flex:1"><h2 style="margin:0">${esc(K.ten)} <span class="badge ${lock ? 'g' : 'y'}">${lock ? 'Đã chốt ' + fd(K.ngayChot) : 'Nháp'}</span></h2>
  <span class="muted">Từ ${fd(K.dau)} đến ${fd(K.cuoi)} · hạn nộp ${laThang ? '5 ngày làm việc từ ngày xuất PDF' : fd(K.hanNop)}${laThang ? ' · chỉ thu bé đóng theo tháng' : ` · hoàn tiền ăn tháng ${fm(K.truocTu)} – ${fm(K.truocDen)}`}</span></div>
  ${lock ? `${bs.length ? `<button class="pri" id="kBS">Chốt bổ sung ${bs.length} bé mới</button>` : ''}<button id="kOpen" ${laterChot ? 'disabled title="Mở lại kỳ sau trước"' : ''}>Mở lại kỳ</button>` : `<button id="kEdit">Sửa thông tin kỳ</button><button class="danger" id="kDel">Xóa kỳ</button><button class="pri" id="kChot" ${earlierDraft ? 'disabled' : ''}>Chốt kỳ</button>`}</div>
  ${bs.length ? `<p class="warn">${bs.length} bé nhập học sau khi kỳ đã chốt: ${esc(bs.map(r => r.h.ten).join(', '))}. Kiểm tra biểu phí rồi bấm "Chốt bổ sung".</p>` : ''}
  ${lock ? '' : `<h3>Kiểm tra trước khi chốt</h3><ul style="margin:0;padding-left:4px;list-style:none;line-height:1.9">
    ${chk(!missHP.length, missHP.length ? `${missHP.length} bé thiếu HP gốc` : 'Tất cả bé đã có HP gốc', missHP.length ? 'uu-dai' : '')}
    ${laThang ? '' : chk(tm.every(m => taCnt(m)), 'Sổ tiền ăn kỳ trước: ' + tm.map(m => `tháng ${fm(m + '-01')} (${taCnt(m)} bé có nghỉ)`).join(', '), 'tien-an')}
    ${laThang ? '' : chk(!chuaChon.length, chuaChon.length ? `${chuaChon.length} bé phụ huynh chưa chọn gói 3/6/12 tháng: chọn ở trang Biểu phí khi phụ huynh trả lời` : 'Các bé đều đã chọn gói đóng', chuaChon.length ? 'bieu-phi' : '')}
    ${chk(true, `Phát sinh: ${nPS} bé · đồng phục: ${nDP} dòng`, 'phat-sinh')}
    ${chk(!nW, nW ? `${nW} bé có cảnh báo cần xem (lọc "Có cảnh báo")` : 'Không có cảnh báo')}
    ${nNS ? `<li class="muted">· ${nNS} bé chưa có ngày sinh: chưa tự rút kỳ năm cuối được · <a href="#hoc-sinh">bổ sung</a></li>` : ''}
    ${earlierDraft ? chk(false, `Cần chốt ${esc(earlierDraft.ten)} trước`) : ''}</ul>`}
  </div>
  <div class="kpis">
    <div class="kpi blue"><b>${money(T(r => r.v.phaiNop))}</b><span>Phải nộp kỳ này</span></div>
    <div class="kpi"><b>${money(T(r => r.l && r.l.noTruoc))}</b><span>Nợ (+) / thừa (−) kỳ trước</span></div>
    <div class="kpi"><b>${money(T(r => r.l && r.l.tong))}</b><span>Tổng cần thanh toán</span></div>
    <div class="kpi green"><b>${money(T(r => r.l && r.l.daNop))}</b><span>Đã thu</span></div>
    <div class="kpi red"><b>${money(T(r => r.l && r.l.conLai))}</b><span>Còn lại</span></div>
  </div>
  <div class="bar"><input id="kq" placeholder="Tìm bé…" value="${esc(S.q)}" style="max-width:260px"><select id="kl" style="width:auto">${optList([['', 'Tất cả lớp'], ...lopList()], S.f.lop, false)}</select>
  <select id="kf" style="width:auto">${optList([['', 'Tất cả'], ['thu', 'Có khoản thu'], ['no', 'Còn phải nộp'], ['warn', `Có cảnh báo (${nW})`]], S.f.k, false)}</select><span class="sp"></span><button id="kX">Xuất bảng kỳ thu</button></div>
  <div class="tbl"><table><thead><tr><th>Mã</th><th>Họ tên</th><th>Lớp</th><th class="r">Kỳ</th><th>Thu HP</th><th class="r">Học phí</th><th class="r">Bán trú</th><th class="r">PTT+HL</th><th class="r">Khác</th><th class="r">Hoàn</th><th class="r">Phải nộp</th><th class="r">Nợ/thừa trước</th><th class="r">Cần thanh toán</th><th class="r">Đã thu</th><th>Cảnh báo</th></tr></thead><tbody id="kb"></tbody><tfoot id="kft"></tfoot></table></div>`;
  const draw = () => {
    let list = rows.filter(r => filterHS([r.h], S.q, { lop: S.f.lop }).length);
    if (S.f.k === 'thu') list = list.filter(r => num(r.v.phaiNop));
    if (S.f.k === 'no') list = list.filter(r => r.l && r.l.conLai >= 1000);
    if (S.f.k === 'warn') list = list.filter(r => realW(r).length);
    $('#kb').innerHTML = list.map(({ h, v: b, l }) => `<tr class="click" data-ma="${esc(h.ma)}"><td class="nw">${esc(h.ma)}</td><td><b>${esc(h.ten)}</b></td><td>${esc(h.lop)}</td><td class="r">${b.chuaChon ? '<span class="badge y">chưa chọn</span>' : esc(b.ky || h.ky || '')}</td>
      <td class="nw">${b.soThang ? `${fd(b.hpTu)} – ${fd(b.hpDen)} (${b.soThang}T)` : `<span class="muted">đã đóng đến ${fd(b.paidTo) || '—'}</span>`}</td><td class="r">${money(b.hp)}</td><td class="r">${money(b.banTru)}</td><td class="r">${money(num(b.ptt) + num(b.hl))}</td><td class="r">${money(khacOf(b))}</td><td class="r">${money(b.tongHoan)}</td>
      <td class="r"><b>${money(b.phaiNop)}</b></td><td class="r">${l && Math.abs(l.noTruoc) >= 1 ? money(l.noTruoc) : ''}</td><td class="r"><b>${money(l && l.tong)}</b></td><td class="r ok">${l && l.daNop ? money(l.daNop) : ''}</td><td class="warn wrap" style="font-size:12px">${esc((b.warn || []).filter(w => w !== 'Chưa có ngày sinh').join('; '))}</td></tr>`).join('') || '<tr><td colspan="15" class="muted">Không có</td></tr>';
    const t = f => list.reduce((s, r) => s + num(f(r)), 0);
    $('#kft').innerHTML = `<tr><td colspan="5">${list.length} bé</td><td class="r">${money(t(r => r.v.hp))}</td><td class="r">${money(t(r => r.v.banTru))}</td><td class="r">${money(t(r => num(r.v.ptt) + num(r.v.hl)))}</td><td class="r">${money(t(r => khacOf(r.v)))}</td><td class="r">${money(t(r => r.v.tongHoan))}</td><td class="r">${money(t(r => r.v.phaiNop))}</td><td class="r">${money(t(r => r.l && r.l.noTruoc))}</td><td class="r">${money(t(r => r.l && r.l.tong))}</td><td class="r">${money(t(r => r.l && r.l.daNop))}</td><td></td></tr>`;
    $$('#kb tr.click').forEach(tr => tr.onclick = () => { S.bpSel = tr.dataset.ma; location.hash = 'bieu-phi'; });
  };
  draw();
  $('#kq').oninput = e => { S.q = e.target.value; draw(); };
  $('#kl').onchange = e => { S.f.lop = e.target.value; draw(); };
  $('#kf').onchange = e => { S.f.k = e.target.value; draw(); };
  $$('[data-ky]').forEach(b => b.onclick = () => { S.ky = b.dataset.ky; render(true); });
  $('#kNew').onclick = () => kyForm(); bindNhacThang();
  if ($('#kEdit')) $('#kEdit').onclick = () => kyForm(K);
  if ($('#kDel')) $('#kDel').onclick = async () => {
    // xóa kỳ đã có số liệu thì tiền đã thu, phát sinh không còn thuộc kỳ nào
    const dem = (b, f = () => true) => Object.values(S[b]).filter(x => x.kyId === K._id && f(x)).length, co = [[dem('sothu'), 'khoản thu'], [dem('phatsinh', x => Object.keys(x).some(k => !['_id', 'ma', 'kyId'].includes(k) && x[k])), 'bé có phát sinh'], [dem('dongphuc'), 'dòng đồng phục']].filter(x => x[0]);
    if (co.length) return ask('Chưa xóa được ' + K.ten, `<p>Kỳ này đã ghi <b>${co.map(x => x.join(' ')).join(', ')}</b>. Xóa kỳ thì các số này không còn thuộc kỳ nào.</p><p>Nhập sai tên, ngày hoặc hạn nộp thì bấm <b>Sửa thông tin kỳ</b>. Muốn xóa hẳn thì xóa các dòng đó trước.</p>`, '');
    if (await ask('Xóa ' + K.ten, '<p>Xóa kỳ thu nháp này?</p>', 'Xóa')) { await del(`${base()}/kythu/${K._id}`); S.ky = null; } };
  if ($('#kChot')) $('#kChot').onclick = () => chotKy(K, rows);
  if ($('#kBS')) $('#kBS').onclick = () => chotBoSung(K, bs);
  if ($('#kOpen')) $('#kOpen').onclick = () => moLai(K);
  $('#kX').onclick = () => saveFile(`Ky_thu_${S.coSo}_${K._id}.xlsx`, xlsxBlob([[K.ten, [['Mã HS', 'Họ tên', 'Lớp', 'Kỳ đóng', 'Đã đóng HP đến', 'Thu HP từ', 'Thu HP đến', 'Số tháng', 'Học phí', 'Ngày bán trú', 'Bán trú', 'PTT', 'Học liệu', 'Số tháng xe', 'Xe bus', 'Xe bus điều chỉnh kỳ trước', 'Đồng phục', 'Trông muộn', 'Nộp muộn', 'Phí khác', 'CLB thứ 7', 'Khoản nộp khi nhập học', 'Tổng thu', 'Ngày có phép hoàn', 'Ngày hoàn theo ăn thực tế', 'Tổng hoàn', 'Phải nộp kỳ này', 'Nợ/thừa kỳ trước', 'Tổng cần thanh toán', 'Đã thu', 'Còn lại', 'Ưu đãi', 'Cảnh báo'],
    ...rows.map(({ h, v: b, l }) => [h.ma, h.ten, h.lop, b.chuaChon ? 'chưa chọn' : b.ky || h.ky, fd(b.paidTo), fd(b.hpTu), fd(b.hpDen), b.soThang, b.hp, b.btDays, b.banTru, b.ptt, b.hl, b.busThang ?? '', b.bus, num(b.busDC), b.dongPhuc, b.trongMuon, b.nopMuon, b.khac, num(b.clb), num(b.phiNH), b.tongThu, b.cpDays, num(b.dcDays), b.tongHoan, b.phaiNop, l ? l.noTruoc : 0, l ? l.tong : 0, l ? l.daNop : 0, l ? l.conLai : 0, b.ud, (b.warn || []).join('; ')])]]]));
};
async function chotKy(K, rows) {
  const list = rows.filter(r => !r.v.frozen).filter(r => r.v.soThang || Math.abs(num(r.v.phaiNop)) >= 1 || (r.l && Math.abs(r.l.noTruoc) >= 1));
  const ok = await ask('Chốt ' + K.ten, `<p>Lưu cố định biểu phí của ${list.length} bé: học phí đóng đến ngày nào, số phải nộp, nợ hoặc tiền thừa kỳ trước. Sau khi chốt, sửa hồ sơ hay ưu đãi không làm đổi số của kỳ này; kỳ sau tự tính tiếp từ ngày đã đóng.</p><p>Thu tiền vẫn nhập bình thường sau khi chốt. Cần sửa thì bấm "Mở lại kỳ".</p>${list.some(r => r.v.chuaChon) ? `<p class="warn"><b>${list.filter(r => r.v.chuaChon).length} bé chưa chọn gói đóng</b>, chốt bây giờ thì tính theo gói 3 tháng: ${esc(list.filter(r => r.v.chuaChon).slice(0, 10).map(r => r.h.ten).join(', '))}…</p>` : ''}`, 'Chốt kỳ');
  if (!ok) return;
  // trong lúc hộp thoại mở, máy khác có thể vừa sửa: chốt theo số mới nhất, khác số vừa xem thì hỏi lại
  const moi = kyById(K._id); if (!moi || moi.trangThai === 'chot') return toast(moi ? `${K.ten} vừa được chốt ở máy khác` : `${K.ten} vừa bị xóa ở máy khác`, 6000);
  const rm = dongKy(moi), tom = L => L.map(r => [r.h.ma, Math.round(num(r.v.phaiNop)), Math.round(num(r.l && r.l.noTruoc))].join()).join('|');
  if (tom(rm) !== tom(rows)) { toast('Số liệu vừa thay đổi từ máy khác, xem lại rồi xác nhận', 7000); return chotKy(moi, rm); }
  K = moi; S.busy = true; const n = await luuBieuPhi(K, list);
  if (n < list.length) { S.busy = false; toast(`Mới lưu được ${n}/${list.length} bé nên CHƯA chốt ${K.ten}. Kiểm tra mạng rồi bấm Chốt lại.`, 9000); return; }
  const xong = await put(`${base()}/kythu/${K._id}`, (() => { const d = Object.assign(clone(kyById(K._id) || K), { trangThai: "chot", ngayChot: todayS(), soBe: n }); delete d._id; return d; })());
  S.busy = false; if (xong) toast(`Đã chốt ${K.ten} (${n} bé)`, 5000);
}
async function chotBoSung(K, rows) {
  if (!(await ask('Chốt bổ sung ' + K.ten, `<p>Lưu cố định biểu phí của ${rows.length} bé nhập học sau khi kỳ đã chốt: ${rows.map(r => esc(r.h.ten)).join(', ')}. Các bé khác giữ nguyên.</p>`, 'Chốt bổ sung'))) return;
  const ma = new Set(rows.map(r => r.h.ma)); rows = dongKy(kyById(K._id) || K).filter(r => ma.has(r.h.ma) && !r.v.frozen);   // số mới nhất
  S.busy = true; const n = await luuBieuPhi(K, rows); S.busy = false; toast(`Đã chốt bổ sung ${n}/${rows.length} bé`, 5000);
}
async function luuBieuPhi(K, list) {
  let n = 0;
  for (const { h, v, l } of list) {
    const d = clone(v); delete d.frozen; delete d.boSung; delete d.pa; delete d.chuaChon; d.warn = (d.warn || []).filter(w => w !== CHUA_CHON);
    Object.assign(d, { kyId: K._id, noTruoc: l ? l.noTruoc : 0, ngayChot: todayS() });
    if (await put(`${base()}/kyhs/${K._id}__${safe(h.ma)}`, d)) n++;
    toast(`Đang chốt ${n}/${list.length}… đừng đóng trang`, 4000);
  }
  return n;
}
async function moLai(K) {
  // bé đã bảo lưu / nghỉ học sau khi chốt: tính lại sẽ ra 0đ và mất khoản phải nộp cũ
  const mat = Object.values(S.kyhs).filter(x => x.kyId === K._id && num(x.tongThu) && !qtChot(x.ma) && (hsByMa(x.ma) || {}).trangThai !== 'Đang học');
  if (!(await ask('Mở lại ' + K.ten, `<p>Mở lại kỳ để sửa. Số liệu sẽ tính lại theo dữ liệu hiện tại (hồ sơ, ưu đãi, tiền ăn, phát sinh). Biểu phí đã gửi có thể khác số mới.</p>${mat.length ? `<p class="warn"><b>${mat.length} bé hiện không còn "Đang học"</b> (${mat.slice(0, 10).map(x => esc(x.ten)).join(', ')}${mat.length > 10 ? '…' : ''}). Mở lại thì khoản phải nộp kỳ này của các bé đó về 0. Hãy tạm đổi trạng thái về "Đang học" trước khi chốt lại.</p>` : ''}<p>Chỉ để thêm bé mới nhập học thì không cần mở lại, dùng "Chốt bổ sung".</p>`, 'Mở lại'))) return;
  const d = clone(K); delete d._id; d.trangThai = 'nhap'; delete d.ngayChot;
  if (!(await put(`${base()}/kythu/${K._id}`, d))) return;
  S.busy = true; const ids = Object.keys(S.kyhs).filter(id => id.startsWith(K._id + '__') && !qtChot(S.kyhs[id].ma));   // bé đã quyết toán giữ nguyên biểu phí
  let n = 0;
  for (const id of ids) { if (await del(`${base()}/kyhs/${id}`)) n++; toast(`Đang mở lại ${n}/${ids.length}…`, 3000); }
  S.busy = false; toast(n < ids.length ? `Đã mở lại kỳ, còn ${ids.length - n} biểu phí cũ chưa xóa được` : 'Đã mở lại kỳ', 5000);
}

/* ============================================================ BIỂU PHÍ */
/* Biểu phí tiếng Anh cho gia đình nước ngoài: hồ sơ bé có nn = 'en' thì in tiếng Anh. Chỉ đổi lúc in, dữ liệu vẫn lưu tiếng Việt.
   Tên do trường tự đặt lấy ở Cài đặt (tuDien: [{vi, en}]); tên chưa có bản dịch được gom vào thieuAnh để nhắc. */
let EN = false; const thieuAnh = new Set();
const nn = (vi, en) => EN ? en : vi;
const traAnh = (s, thu) => { const c = x => window.TiengAnh.chuan(x).toLowerCase(), x = (S.cfg.tuDien || []).find(x => String(x.en || '').trim() && c(x.vi) === c(s)); if (!x && !thu) thieuAnh.add(s); return x ? x.en.trim() : ''; };
const chuIn = s => EN ? window.TiengAnh.dich(s, traAnh) : String(s ?? '');
const chuPhu = s => EN ? traAnh(String(s ?? ''), true) || String(s ?? '') : String(s ?? '');   // tên riêng, địa chỉ, lớp: có bản dịch thì dùng, không thì giữ nguyên và không nhắc
const tienIn = v => EN ? Math.round(+v || 0).toLocaleString('en-US') : money(v), dongIn = v => EN ? 'VND ' + tienIn(v) : money(v) + 'đ', ngayIn = d => EN ? window.TiengAnh.ngay(fd(d)) : fd(d);
const inBang = (tiengAnh, f) => { const cu = EN; EN = !!tiengAnh; try { return f(); } finally { EN = cu; } };
const nutNN = v => `<span class="tabs" style="margin:0" role="group" aria-label="Ngôn ngữ biểu phí">${[['', 'Tiếng Việt'], ['en', 'English']].map(([k, t]) => `<button data-nn="${k}" id="nn${k || 'vi'}" class="${(v === 'en' ? 'en' : '') === k ? 'on' : ''}">${t}</button>`).join('')}</span>`;
const duocDich = () => !SALE && (!window.PHIEN || ['chu_truong', 'ke_toan'].includes(window.PHIEN.vaiTro));
const nhacDich = L => !L.length ? '' : `<div class="card" id="thieuAnh" style="border-color:var(--amber)"><div class="bar" style="margin:0"><span style="flex:1"><b>Chưa có tên tiếng Anh:</b> ${L.map(esc).join(' · ')}. Đang in bằng tiếng Việt.</span>${duocDich() ? '<button id="dichTen">Nhập tên tiếng Anh</button>' : ''}</div></div>`;
async function nhapDich(L, nut = 'Lưu') {
  const r = await ask('Tên tiếng Anh trên biểu phí', `<p>Nhập 1 lần, các biểu phí sau tự dùng lại. Ô để trống thì in tiếng Việt.</p>${L.map((x, i) => `<label class="f" style="margin-bottom:10px"><span>${esc(x)}</span><input data-da="${i}"></label>`).join('')}<p class="note">Sửa lại ở Cài đặt → Cơ sở & in ấn.</p>`, nut, b => [...b.querySelectorAll('[data-da]')].map(e => ({ vi: L[+e.dataset.da], en: e.value.trim() })).filter(x => x.en));
  if (!r) return false; if (!r.length) return true;
  const d = await db.doc(`cfg/${S.coSo}`).get(), c = d.exists ? clone(d.data()) : clone(S.cfg), gop = o => { o.tuDien = [...(o.tuDien || []).filter(x => !r.some(y => y.vi === x.vi)), ...r]; return o; };
  if (!(await put(`cfg/${S.coSo}`, gop(c)))) return false; if (S.cfgDraft) { gop(S.cfgDraft); gop(S.cfgGoc); } S.cfg.tuDien = c.tuDien; return true;
}
/* Các phần dùng chung của mẫu gửi phụ huynh (biểu phí kỳ thu, biểu phí nhập học) */
const dauTruong = () => { const cf = S.cfg, cs = (cf.coSo || {})[S.coSo] || {}, L = [[cs.td2, 'Địa chỉ'], [cs.td3, 'Điện thoại'], [cs.td4, 'Website'], [cs.td5, 'Email']].filter(x => String(x[0] || '').trim());
  // trường gõ sẵn "Website: …" thì không thêm nhãn lần nữa
  return `<div class="bp-dau">${cf.Logo ? `<img src="${esc(cf.Logo)}" alt="">` : ''}<div><b>${esc(chuPhu(cs.td1))}</b>${L.map(([v, n]) => `<div>${/:/.test(String(v).slice(0, 14)) || n === 'Địa chỉ' ? '' : (n === 'Điện thoại' ? nn(n, 'Phone') : n) + ': '}${esc(EN ? chuPhu(v).replace(/^(Điện thoại|ĐT|Hotline) *:/i, 'Phone:').replace(/^Địa chỉ *:/i, 'Address:') : v)}</div>`).join('')}</div></div>`; };
const dauGiay = tieuDe => `${dauTruong()}<div class="bp-ten">${tieuDe}</div>`;
/* Nội dung chuyển khoản: "tên bé" nộp học phí quý "…", không cần mã. Trùng tên thì thêm lớp. Ngân hàng chỉ nhận 50 ký tự: dài quá thì rút chữ trước, cắt tên sau cùng. */
function noiDungCK(ten, viec, ngan, be) {
  const sach = x => String(x || '').normalize('NFC').replace(/[^\p{L}\p{N} .\-/]/gu, ' ').replace(/ +/g, ' ').trim(), laTin = !!norm(ten),   // tên toàn chữ Hàn, Trung: ngân hàng bỏ hết chữ nên dùng mã thay tên
    trung = laTin ? allHS().filter(h => h.trangThai === 'Đang học' && norm(h.ten) === norm(ten)) : [], t = laTin ? sach(ten) : sach((be || {}).ma) || 'Ma hoc sinh';
  const lop = trung.length > 1 && be && be.lop ? ' ' + (/^lớp/i.test(be.lop) ? '' : 'lớp ') + sach(be.lop) : '', ds = [viec, ngan].map(v => `${t}${lop} ${sach(v)}`);
  return ds.find(x => x.length <= 50) || `${t.slice(0, 49 - sach(ngan).length).trim()} ${sach(ngan)}`;
}
const chuKy = ten => String(ten).replace(/^(Quý|Tháng)/, x => x.toLowerCase());
/* Logo trường: tải lên ngay tại trang biểu phí, lưu vào Cài đặt → Cơ sở & in ấn */
const nutLogo = () => SALE ? '' : S.cfg.Logo ? '<label class="link-nut">Đổi logo<input type="file" id="logoTai" accept="image/*" hidden></label>' : '<div class="card" style="border-color:var(--amber);margin-bottom:12px"><div class="bar" style="margin:0"><span style="flex:1"><b>Biểu phí chưa có logo trường.</b> Chọn ảnh logo trên máy, logo sẽ tự hiện ở góc trái đầu mọi biểu phí.</span><label class="nut">Chọn ảnh logo…<input type="file" id="logoTai" accept="image/*" hidden></label></div></div>';
function bindLogo() {
  const o = $('#logoTai'); if (!o) return;
  o.onchange = async () => { try { if (!o.files[0]) return; const Logo = await docAnh(o.files[0], 500), r = await db.doc(`cfg/${S.coSo}`).get(), c = r.exists ? clone(r.data()) : clone(S.cfg); if (S.cfgDraft) S.cfgDraft.Logo = S.cfgGoc.Logo = Logo; if (await put(`cfg/${S.coSo}`, Object.assign(c, { Logo }))) { toast('Đã thêm logo vào biểu phí'); render(true); } } catch (x) { toast('Không dùng được: ' + x.message, 5000); } };
}
const anhQR = {};
function maQR(tien, noiDung) {
  const cs = (S.cfg.coSo || {})[S.coSo] || {}; if (cs.anhQR) return { src: cs.anhQR };
  const s = window.VietQR.chuoi({ nganHang: cs.tkNH, soTK: cs.tkSo, tien, noiDung }); if (!s) return null;
  if (!anhQR[s]) { const q = window.qrcode(0, 'M'); q.addData(s); q.make(); const n = q.getModuleCount(), c = 6, w = (n + 8) * c, cv = document.createElement('canvas'); cv.width = cv.height = w; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = '#000';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * c, (y + 4) * c, c, c); anhQR[s] = cv.toDataURL('image/png'); }
  return { src: anhQR[s], tuDong: true, tien: Math.round(num(tien)) > 0 };
}
function khungCK(tien, noiDung) {
  const cf = S.cfg, cs = (cf.coSo || {})[S.coSo] || {}, q = maQR(tien, noiDung);
  return `<div class="bp-tt"><div><h4>${nn('Chuyển khoản', 'Bank transfer')}</h4><div>${nn('Tên tài khoản', 'Account name')}: <b>${esc(cs.tkTen)}</b></div><div>${nn('Số tài khoản', 'Account number')}: <b class="bp-stk">${esc(cs.tkSo)}</b></div><div>${nn('Ngân hàng', 'Bank')}: <b>${esc(cs.tkNH)}</b></div><div>${nn('Nội dung', 'Transfer note (please keep as is)')}: <b>${esc(noiDung)}</b></div></div>
  ${q ? `<div class="bp-qr"><img src="${esc(q.src)}" alt="${nn('Mã QR chuyển khoản', 'Bank transfer QR code')}"><small>${q.tuDong ? (q.tien ? nn('Quét mã: có sẵn số tiền', 'Scan to pay: amount included') : nn('Quét mã, tự nhập số tiền', 'Scan and enter the amount')) : nn('Quét mã để chuyển khoản', 'Scan to pay')}</small></div>` : ''}
  <div><h4>${nn('Nộp trực tiếp tại văn phòng Nhà trường', 'Pay at the school office')}</h4><div>${nn('Tiền mặt hoặc quẹt thẻ. Phí quẹt thẻ:', 'Cash or card. Card fees:')}</div>${String(cf.PhiThe || '').split('\n').filter(x => x.trim()).map(x => `<div>${esc(chuIn(x))}</div>`).join('')}</div></div>`;
}
function chanGiay({ luuY, tien, noiDung, ngay, khongNop }) {
  const cf = S.cfg, d = HP.ymd(HP.toN(ngay)), hai = n => String(n).padStart(2, '0');
  return `<div class="bp-luuy">${luuY}</div>
  ${khongNop ? '' : khungCK(tien, noiDung)}
  ${khongNop ? '' : `<div class="bp-nho">${nn('<b>Xác nhận hoàn thành học phí:</b> từ 17h–17h30 hàng ngày, Nhà trường gửi email xác nhận số tiền đã chuyển khoản trong ngày. Chuyển khoản sau 17h hoặc ngày nghỉ được xác nhận vào ngày làm việc tiếp theo.', '<b>Payment confirmation:</b> the school emails a confirmation of transfers received that day between 17:00 and 17:30. Transfers made after 17:00 or on a day off are confirmed on the next working day.')}</div>`}
  <div class="bp-ky"><div><i>${nn(`Hà Nội, ngày ${hai(d[2])} tháng ${hai(d[1])} năm ${d[0]}`, `Hanoi, ${ngayIn(ngay)}`)}</i><b>${nn('Người lập biểu', 'Prepared by')}</b><div class="bp-cky">${cf.ChuKy ? `<img src="${esc(cf.ChuKy)}" alt="">` : ''}</div><b>${esc(cf.NguoiLap || '')}</b></div></div>`;
}
// ưu đãi ghi theo từng giai đoạn, chỉ ghi tên và mức, không ghi "tổng giảm"
const khoiUuDai = (D, cu) => !D ? esc(chuIn(String(cu || '').replace(/\s*⇒.*$/, '') || 'Không có')) : !D.length ? '' : D.map(d => `${D.length > 1 ? `<div class="bp-gd">${nn('Từ', 'From')} ${ngayIn(d.tu)} ${nn('đến', 'to')} ${ngayIn(d.den)}</div>` : ''}<ul>${(d.muc.length ? d.muc : ['Không có ưu đãi']).map(m => `<li>${esc(chuIn(m))}</li>`).join('')}${d.chan ? `<li>${nn('Tổng ưu đãi tối đa', 'Total discount capped at')} ${esc(nn(d.chan, String(d.chan).replace(',', '.')))}</li>` : ''}</ul>`).join('');
const noticeHTML = (v, K, l) => inBang((hsByMa(v.ma) || {}).nn === 'en', () => toBieuPhi(v, K, l));
function toBieuPhi(v, K, l) {
  const cf = S.cfg, { I, II, B, N = [] } = v.lines || { I: [], II: [], B: [] }, T = L => L.reduce((s, r) => s + r[4], 0);
  const noTruoc = v.frozen ? num(v.noTruoc) : (l ? l.noTruoc : 0), h = hsByMa(v.ma) || {};
  const pa = v.pa && v.chuaChon ? v.pa.filter((p, i, a) => a.findIndex(x => x.soThang === p.soThang) === i) : null;
  const tong = num(v.phaiNop) + noTruoc, da = !pa && l && num(l.daNop) >= 1 ? num(l.daNop) : 0, con = tong - da, khongNop = !pa && con < 1, hn = hanNop(K, v.ma, l ? l.tong : tong);
  const row = r => `<tr><td>${esc(chuIn(r[0]))}</td><td class="c">${esc(chuIn(r[1]))}</td><td class="c">${r[2] === '' ? '' : esc(nn(String(r[2]).replace('.', ','), String(r[2])))}</td><td class="r">${r[3] === '' ? '' : tienIn(r[3])}</td><td class="r">${tienIn(r[4])}</td></tr>`;
  const sec = (t, x, cls = 'sec') => `<tr class="${cls}"><td colspan="4">${t}</td><td class="r">${x === '' ? '' : tienIn(x)}</td></tr>`;
  const Ih = pa ? I.filter(r => !/^Học phí /.test(r[0])) : I;   // 3 phương án: học phí tách ra bảng riêng
  // cách cộng ra tổng: mỗi nhóm khoản có 1 chữ cái. (A) đến (D) luôn hiện, các nhóm khác chỉ hiện khi có tiền
  const nhom = [[nn('Các khoản phí định kỳ cần đóng', 'Regular fees due'), T(I), 1, Ih], [nn('Các khoản phí phát sinh khác phải nộp', 'Additional fees due'), T(II), 1, II], [nn('Các khoản được hoàn từ kỳ trước', 'Refunds from the previous period'), T(B), -1, B], [nn('Nộp thừa từ kỳ trước', 'Overpayment from the previous period'), noTruoc < 0 ? -noTruoc : 0, -1, []],
    ...(N.length ? [[nn('Các khoản nộp 1 lần khi nhập học', 'One-time enrolment fees'), T(N), 1, N]] : []), ...(noTruoc >= 1 ? [[nn('Còn nợ từ kỳ trước', 'Outstanding balance from the previous period'), noTruoc, 1, []]] : [])].map(([ten, tien, dau, dong], i) => ({ ten, chu: `(${'ABCDEF'[i]})`, tien: Math.round(tien), dau, dong }));
  const congThuc = (f, d = 1) => [...nhom].sort((a, b) => d < 0 ? a.dau - b.dau : 0).map((x, i) => (x.dau * d < 0 ? (i ? ' − ' : '−') : i ? ' + ' : '') + f(x)).join(''), so = x => x < 0 ? `(${tienIn(x)})` : tienIn(x) || '0';
  const dongTong = (tong, t) => { const d = tong < 0 ? -1 : 1, khop = Math.abs(nhom.reduce((s, x) => s + x.dau * x.tien, 0) - tong) < 2; return `${t || (d > 0 ? nn('TỔNG TIỀN CẦN THANH TOÁN', 'TOTAL AMOUNT DUE') : nn('SỐ DƯ CÒN THỪA, CHUYỂN SANG KỲ SAU', 'CREDIT BALANCE CARRIED FORWARD'))} = ${congThuc(x => x.chu, d)}${khop && !t ? `<div class="bp-ct">= ${congThuc(x => so(x.tien), d)}</div>` : ''}`; };
  const goc = num(v.hpGoc) || num(h.hpCoDinh) || num(h.hpGoc);
  const daDong = v.paidTo && v.paidTo >= K.dau;
  const bang = !pa || Ih.length || II.length || B.length || N.length ? `<table class="bp-b"><tr class="hdr"><td>${pa ? nn('Các khoản khác của kỳ này', 'Other fees for this period') : nn('Nội dung', 'Description')}</td><td class="c">${nn('Đơn vị', 'Unit')}</td><td class="c">${nn('Số lượng', 'Quantity')}</td><td class="r">${nn('Mức phí', 'Rate')}</td><td class="r">${nn('Thành tiền', 'Amount')}</td></tr>
  ${nhom.filter(x => !pa || x.dong.length).map(x => sec(pa && x.chu === '(A)' ? nn('Các khoản phí định kỳ, chưa gồm học phí', 'Regular fees, excluding tuition') : `${x.ten} ${x.chu}`, pa && x.chu === '(A)' ? T(Ih) : x.tien || '0', x.dau < 0 ? 'sec hoan' : 'sec') + x.dong.map(row).join('')).join('')}
  ${pa ? '' : sec(dongTong(tong), Math.abs(tong), 'tot')}${da ? sec(nn('Đã nộp', 'Already paid'), da) + sec(con <= -1 ? nn('NỘP THỪA, CHUYỂN SANG KỲ SAU', 'OVERPAID, CARRIED FORWARD') : nn('CÒN PHẢI NỘP', 'BALANCE DUE'), con >= 1 || con <= -1 ? Math.abs(con) : '0', 'tot') : ''}</table>` : '';
  const hang = (t, f, cls = '') => `<tr class="${cls}"><td>${t}</td>${pa.map(p => `<td class="${cls ? 'r' : ''}">${f(p)}</td>`).join('')}</tr>`;
  const bangPA = !pa ? '' : `<table class="bp-b bp-pa"><tr class="hdr"><td>${pa.length > 1 ? nn('Phụ huynh chọn 1 phương án', 'Please choose one option') : nn('Gói đóng học phí', 'Payment plan')}</td>${pa.map(p => `<td class="c">${nn(`ĐÓNG ${p.k} THÁNG`, `${p.k}-MONTH PLAN`)}</td>`).join('')}</tr>
  ${hang(nn('Thời gian học phí', 'Tuition period'), p => `${nn('Từ', 'From')} ${ngayIn(p.hpTu)} ${nn('đến', 'to')} ${ngayIn(p.hpDen)}${p.soThang !== p.k ? `<br><small>(${p.soThang} ${nn('tháng', p.soThang === 1 ? 'month' : 'months')})</small>` : ''}`)}
  ${hang(nn('Ưu đãi áp dụng', 'Discounts applied'), p => khoiUuDai(p.udDoan))}
  ${hang(nn('Mức học phí', 'Tuition rate'), p => p.dong.map(d => `${d.day ? `${d.sl} ${nn('ngày', d.sl === 1 ? 'day' : 'days')}` : `${d.sl} ${nn('tháng', d.sl === 1 ? 'month' : 'months')}`} × <b>${tienIn(d.gia)}</b>`).join('<br>'))}
  ${hang(nn('Học phí', 'Tuition'), p => `<b>${tienIn(p.hp)}</b>`, 'so')}
  ${nhom.map(x => hang(x.chu === '(A)' ? nn('Các khoản phí định kỳ cần đóng, gồm học phí (A)', 'Regular fees due, including tuition (A)') : `${x.ten} ${x.chu}`, p => x.chu === '(A)' ? tienIn(p.phaiNop + noTruoc - nhom.slice(1).reduce((s, y) => s + y.dau * y.tien, 0)) : tienIn(x.tien) || '0', x.dau < 0 ? 'sec hoan' : 'sec')).join('')}
  ${hang(dongTong(1, nn('TỔNG TIỀN CẦN THANH TOÁN', 'TOTAL AMOUNT DUE')), p => tienIn(p.phaiNop + noTruoc), 'tot')}</table>${(v.hetGoi || []).length ? `<div style="margin:-10px 0 14px;font-size:12px"><i>${nn(`Bé tốt nghiệp ngày ${fd(v.totNghiep)} nên không áp dụng gói ${v.hetGoi.join(', ')} tháng.`, `The ${v.hetGoi.join('- and ')}-month plan${v.hetGoi.length > 1 ? 's are' : ' is'} not available because the student graduates on ${ngayIn(v.totNghiep)}.`)}</i></div>` : ''}`;
  return `<div class="paper bp">${dauGiay(nn('BIỂU PHÍ ', 'FEE NOTICE, ') + esc(chuIn(K.ten).toUpperCase()))}
  <div class="bp-phu">${nn('Thời gian', 'Period')}: ${ngayIn(K.dau)} – ${ngayIn(K.cuoi)}</div>
  <div class="bp-tin"><div><div>${nn('Họ tên bé', 'Student')}: <b class="bp-be">${esc(v.ten)}</b></div><div>${nn('Lớp', 'Class')}: <b>${esc(chuPhu(v.lop))}</b></div>${goc ? `<div>${nn('Học phí cơ bản', 'Standard tuition')}: <b>${dongIn(goc)}${nn('/tháng', '/month')}</b></div>` : ''}${daDong ? `<div class="bp-xanh">${nn('Học phí đã đóng đến ngày', 'Tuition paid until')} <b>${ngayIn(v.paidTo)}</b></div>` : ''}</div>
  <div>${pa ? `<b>${nn('Gói đóng học phí', 'Payment plan')}:</b> ${pa.length > 1 ? nn(`phụ huynh chọn ${pa.map(p => p.k).join(', ').replace(/, (\d+)$/, ' hoặc $1')} tháng ở bảng dưới`, `please choose ${pa.map(p => p.k).join(', ').replace(/, (\d+)$/, ' or $1')} months in the table below`) : nn('xem bảng dưới', 'see the table below')}` : v.soThang ? `<div>${nn('Học phí kỳ này', 'Tuition covered')}: <b>${nn('từ', 'from')} ${ngayIn(v.hpTu)} ${nn('đến', 'to')} ${ngayIn(v.hpDen)}</b></div><div><b>${nn('Ưu đãi học phí', 'Tuition discounts')}:</b></div>${khoiUuDai(v.udDoan, v.ud) || nn('Không có', 'None')}` : ''}</div></div>
  <div class="bp-dv">${nn('Đơn vị: VNĐ', 'Currency: VND')}</div>${bang}${bangPA}
  ${chanGiay({ khongNop, tien: pa ? 0 : con, noiDung: noiDungCK(v.ten, 'nộp học phí ' + chuKy(K.ten), 'nộp HP ' + chuKy(K.ten), h), ngay: K.ngayLap || K.dau,
    luuY: (khongNop && da ? nn('<b>Phụ huynh đã nộp đủ, không cần nộp thêm.</b>', '<b>Paid in full. No further payment is due.</b>') : khongNop ? nn('<b>Kỳ này phụ huynh không cần nộp thêm.</b>', '<b>No payment is due for this period.</b>') : nn(`Phụ huynh vui lòng thanh toán chậm nhất ngày <b class="bp-do">${fd(hn.han)}</b>${hn.tu ? ` (5 ngày làm việc kể từ ngày xuất biểu phí ${fd(hn.tu)})` : ''}. Quá hạn, phí nộp muộn là <b class="bp-do">${money(cf.PhiNopMuon)}đ/ngày</b>.`,
      `Please pay no later than <b class="bp-do">${ngayIn(hn.han)}</b>${hn.tu ? ` (5 working days from the date of this notice, ${ngayIn(hn.tu)})` : ''}. A late fee of <b class="bp-do">${dongIn(cf.PhiNopMuon)} per day</b> applies after this date.`)) + '<br>' + nn(`Phí bán trú được hoàn khi phụ huynh báo nghỉ <b>trước 7h sáng</b> ngày bé nghỉ, qua app Littlelives hoặc email của cơ sở.`,
      `Meals and day care fees are refunded for absences reported <b>before 7:00 am</b> on the day of absence, via the Littlelives app or the campus email.`) })}</div>`;
}
// phụ huynh đã nộp đúng số tiền của gói nào trong 3 phương án thì gợi ý gói đó
const goiKhop = (v, l) => { const p = v && v.chuaChon && l && num(l.daNop) && v.pa.find(p => Math.abs(num(l.daNop) - (p.phaiNop + l.noTruoc)) < 1000); return p ? p.k : 0; };
VIEWS['bieu-phi'] = app => {
  const K = curKy();
  if (!K) { app.innerHTML = ph('Biểu phí gửi phụ huynh', '') + empty('Chưa có kỳ thu', 'Tạo kỳ thu trước, biểu phí sẽ có ở đây.'); return; }
  const { hs, per, ledger } = calc(); const v = per[K._id] || {};
  const all = hs.filter(h => v[h.ma] && (K.loai !== 'thang' || num(v[h.ma].phaiNop)) && (Math.abs(num(v[h.ma].phaiNop)) >= 1 || Math.abs((ledger[h.ma].byKy[K._id] || {}).tong || 0) >= 1));
  const sent = K.daXuat || {}; const nSent = Object.keys(sent).length;
  const chg = x => nSent && (!sent[x.ma] || (sent[x.ma].pa && !v[x.ma].chuaChon && !v[x.ma].frozen) || khacLanGui(sent[x.ma], v[x.ma], ledger[x.ma].byKy[K._id]));
  const nChg = all.filter(chg).length, nChua = all.filter(x => v[x.ma].chuaChon).length;
  let list = filterHS(all, S.q, { lop: S.f.lop });
  if (S.f.bpChg && nSent) list = list.filter(chg);
  if (S.f.bpGoi === 'chua') list = list.filter(x => v[x.ma].chuaChon); else if (S.f.bpGoi === 'khac') list = list.filter(x => v[x.ma].kyRieng); else if (S.f.bpGoi) list = list.filter(x => !v[x.ma].chuaChon && !v[x.ma].kyRieng && num(v[x.ma].ky) === +S.f.bpGoi);
  if (!S.bpSel || !list.some(h => h.ma === S.bpSel)) S.bpSel = (list[0] || {}).ma;
  const h = list.find(x => x.ma === S.bpSel); thieuAnh.clear(); const giay = h ? noticeHTML(v[h.ma], K, ledger[h.ma].byKy[K._id]) : '', thieu = [...thieuAnh];
  app.innerHTML = `${ph('Biểu phí gửi phụ huynh', 'Bé chưa đăng ký gói thì biểu phí hiện 3 phương án 3, 6, 12 tháng cho phụ huynh chọn. Khi phụ huynh trả lời, bấm chọn gói ngay phía trên biểu phí.', `<span>Kỳ thu</span><select id="bK" style="width:auto">${kyOpts(K._id)}</select>`)}
  ${K.trangThai !== 'chot' ? `<div class="card"><span class="badge y">Nháp</span> Số liệu còn thay đổi theo dữ liệu. Cách làm: xuất biểu phí trước (coi các ngày còn lại là đi học đủ) → ngày cuối tháng nhập ngày nghỉ còn thiếu ở Sổ tiền ăn → lọc <b>"Bé thay đổi"</b> và xuất lại các bé đó (PDF ghi "Bản điều chỉnh") → chốt kỳ.
    ${nSent ? `<div class="bar"><span>Đã xuất <b>${nSent}</b> bé (lần gần nhất ${fd(K.ngayXuat)}). <b class="${nChg ? 'warn' : ''}">${nChg}</b> bé có số tiền khác bản đã gửi hoặc chưa xuất.</span><label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="bChg" ${S.f.bpChg ? 'checked' : ''}> Chỉ hiện bé thay đổi</label></div>` : ''}</div>` : ''}
  <div class="split"><div>
    <input id="bq" placeholder="Tìm bé…" value="${esc(S.q)}">
    <div class="bar"><select id="bl">${optList([['', `Tất cả lớp (${all.length} bé)`], ...lopList()], S.f.lop, false)}</select><select id="bg">${optList([['', 'Mọi gói đóng'], ['chua', `Chưa chọn gói (${nChua})`], ['3', 'Gói 3 tháng'], ['6', 'Gói 6 tháng'], ['12', 'Gói 12 tháng'], ['1', 'Đóng theo tháng'], ['khac', 'Kỳ đóng khác']], S.f.bpGoi, false)}</select></div>
    <div class="bar"><button class="pri" id="bpAll" ${list.length ? '' : 'disabled'}>Tải PDF ${list.length} bé đang lọc</button></div><div id="bpProg" class="muted"></div>
    <div class="list">${list.map(x => { const l = ledger[x.ma].byKy[K._id] || {}; const sx = sent[x.ma]; return `<a href="#bieu-phi" data-ma="${esc(x.ma)}" class="${x.ma === S.bpSel ? 'on' : ''}"><b>${esc(x.ten)}</b>${x.nn === 'en' ? ' <span class="badge b">EN</span>' : ''}${chg(x) ? ` <span class="badge y">${sx ? 'đổi' : 'chưa xuất'}</span>` : ''}${v[x.ma].chuaChon ? ` <span class="badge b">${goiKhop(v[x.ma], l) ? `đã nộp đúng gói ${goiKhop(v[x.ma], l)}T` : `${v[x.ma].pa.length} phương án`}</span>` : ''}${v[x.ma].thieuGoi ? ` <span class="badge r">tốt nghiệp, không đủ gói ${v[x.ma].ky}T</span>` : ''}<br><small>${esc(x.ma)} · ${esc(x.lop)} · cần TT <b>${money(l.tong)}</b>đ${chg(x) && sx ? ` (đã gửi ${money(sx.tien)}đ)` : ''}${sx && sx.han ? ` · hạn ${fd(sx.han)}` : ''}</small></a>`; }).join('') || '<p class="muted" style="padding:10px">Không có bé nào có phí</p>'}</div>
  </div><div>${h ? `<div class="bar" style="margin-top:0">${K.trangThai !== 'chot' && K.loai !== 'thang' && (v[h.ma].soThang || v[h.ma].chuaChon) ? `<span>Gói đóng kỳ này:</span><div class="tabs" style="margin:0">${[...(num(h.ky) === 1 ? [[1, '1 tháng']] : []), [3, '3 tháng'], [6, '6 tháng'], [12, '12 tháng'], ['khac', v[h.ma].kyRieng ? `${v[h.ma].soThang} tháng, đến ${fd(v[h.ma].hpDen)} (đổi)` : 'Kỳ khác…'], ['PA', (v[h.ma].hetGoi || []).length ? 'Để phụ huynh chọn' : 'Cả 3 phương án']].map(([k, t]) => `<button data-goi="${k}" ${(v[h.ma].hetGoi || []).includes(k) ? `disabled title="Bé tốt nghiệp ${fd(v[h.ma].totNghiep)}, không thu đủ gói này"` : ''} class="${String(v[h.ma].chuaChon ? 'PA' : v[h.ma].kyRieng ? 'khac' : v[h.ma].ky) === String(k) ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}<span class="sp"></span>${nutNN(h.nn)}<button class="pri" id="bpOne">Tải PDF bé này</button></div>${goiKhop(v[h.ma], ledger[h.ma].byKy[K._id]) ? `<p class="ok"><b>Phụ huynh đã nộp đúng số tiền gói ${goiKhop(v[h.ma], ledger[h.ma].byKy[K._id])} tháng, bấm chọn gói đó để ghi nhận.</b></p>` : ''}${v[h.ma].thieuGoi ? `<div class="card" id="bpThieu" style="border-color:var(--red)"><b class="warn">Không gửi được biểu phí gói ${v[h.ma].ky} tháng.</b> Bé tốt nghiệp ${fd(v[h.ma].totNghiep)}, chỉ còn ${v[h.ma].soThang} tháng. Bấm chọn gói còn dùng được, hoặc "Kỳ khác…" để đóng 1 lần đến ngày ra trường.</div>` : (v[h.ma].hetGoi || []).length ? `<p class="note">Bé tốt nghiệp ${fd(v[h.ma].totNghiep)}: không có gói ${v[h.ma].hetGoi.join(', ')} tháng.</p>` : ''}${nhacDich(thieu)}${nutLogo()}<div class="scroll">${giay}</div>` : ''}</div></div>`;
  bindLogo();
  $('#bK').onchange = e => { S.ky = e.target.value; render(true); };
  timNgay('#bq');
  $('#bl').onchange = e => { S.f.lop = e.target.value; render(true); };
  $('#bg').onchange = e => { S.f.bpGoi = e.target.value; render(true); };
  $$('[data-goi]').forEach(b => b.onclick = () => b.dataset.goi === 'khac' ? datKyRieng(K, h, v[h.ma]) : datGoi(K, h.ma, b.dataset.goi === 'PA' ? 'PA' : +b.dataset.goi));
  $$('[data-nn]').forEach(b => b.onclick = async () => { if ((h.nn || '') === b.dataset.nn) return; if (await patchHS(h.ma, { nn: b.dataset.nn })) toast(`Biểu phí của ${h.ten} in bằng ${b.dataset.nn ? 'tiếng Anh' : 'tiếng Việt'}, áp dụng cả các kỳ sau`); });
  if ($('#dichTen')) $('#dichTen').onclick = async () => { if (await nhapDich(thieu)) { inval(); render(true); } };
  if ($('#bChg')) $('#bChg').onchange = e => { S.f.bpChg = e.target.checked; render(true); };
  $$('.list a[data-ma]').forEach(a => a.onclick = e => { e.preventDefault(); S.bpSel = a.dataset.ma; render(true); });
  if ($('#bpOne')) $('#bpOne').onclick = () => makePdf(K, [h], `Bieu phi ${tenKy(K)} be ${boDau(h.ten) || safe(h.ma)}.pdf`);
  $('#bpAll').onclick = () => makePdf(K, list, `Bieu phi ${tenKy(K)} ${S.coSo}${S.f.lop ? ' ' + boDau(S.f.lop) : ''}.pdf`);
};
const vePdf = (to, prog) => window.VePdf.ve(to, t => { if (prog) prog.textContent = t; });
const tenKy = K => boDau(String(K.ten).replace(/\//g, '.')).replace(/^[A-Z]/, x => x.toLowerCase());   // "Quý I.2027" → "quy I.2027"
// số in trên biểu phí, và số đó có khác lần gửi trước không. Gửi 3 phương án thì so cả 3 số; phụ huynh chọn xong gói thì không tính là điều chỉnh
const soIn = (v, l) => num(v.phaiNop) + (v.frozen ? num(v.noTruoc) : num((l || {}).noTruoc));
const soPA = (v, l) => v.chuaChon ? v.pa.map(p => Math.round(p.phaiNop + num((l || {}).noTruoc))).join('|') : '';
const khacLanGui = (x, v, l) => !!x && !(x.pa && !v.chuaChon) && (x.pa && x.paSo ? x.paSo !== soPA(v, l) : Math.abs(num(x.tien) - soIn(v, l)) >= 1);
async function makePdf(K, list, name) {
  if (!dl) return toast('Trang này chưa tải file được ở chế độ xem hiện tại');
  const prog = $('#bpProg') || { set textContent(x) {} };
  const hong = list.filter(h => (calc().per[K._id][h.ma] || {}).thieuGoi && K.trangThai !== 'chot');
  if (hong.length) {   // bé tốt nghiệp không thu đủ gói 6, 12 tháng: không gửi biểu phí gói đó
    const con = list.filter(h => !hong.includes(h)), r = await ask('Bé tốt nghiệp không thu đủ gói', `<p>${hong.length} bé tốt nghiệp trước khi hết gói 6 hoặc 12 tháng nên <b>không xuất biểu phí</b>:</p><ul style="padding-left:20px">${hong.map(h => { const x = calc().per[K._id][h.ma]; return `<li><b>${esc(h.ten)}</b>: gói ${x.ky} tháng, tốt nghiệp ${fd(x.totNghiep)}, chỉ còn ${x.soThang} tháng</li>`; }).join('')}</ul><p>Chọn lại gói cho bé ở phía trên biểu phí rồi xuất.</p>`, con.length ? `Tải PDF ${con.length} bé còn lại` : '');
    if (!r || !con.length) return; list = con;
  }
  try {
    const { per, ledger } = calc();
    const sent = K.daXuat || {}, today = todayS(), V = h => [per[K._id][h.ma], ledger[h.ma].byKy[K._id]];
    const dc = Object.fromEntries(list.map(h => [h.ma, khacLanGui(sent[h.ma], ...V(h)) ? today : (sent[h.ma] || {}).dcNgay || '']));   // ngày điều chỉnh: tải lại vẫn in dòng này
    const banner = h => inBang(h.nn === 'en', () => `<div style="text-align:right;font-size:11px;font-weight:700;color:#b00020">${nn(`BẢN ĐIỀU CHỈNH ngày ${fd(dc[h.ma])} – thay thế biểu phí đã gửi trước đó`, `REVISED on ${ngayIn(dc[h.ma])}, replaces the notice sent earlier`)}</div>`);
    thieuAnh.clear(); list.forEach(h => noticeHTML(per[K._id][h.ma], K, ledger[h.ma].byKy[K._id]));
    if (thieuAnh.size && duocDich() && !(await nhapDich([...thieuAnh], 'Lưu và tải PDF'))) return;
    const blob = await vePdf(list.map(h => noticeHTML(per[K._id][h.ma], K, ledger[h.ma].byKy[K._id]).replace('<div class="paper bp">', '<div class="paper bp">' + (dc[h.ma] ? banner(h) : ''))), prog);
    // ghi lại số tiền đã gửi để biết bé nào thay đổi sau này; ghi lên bản mới nhất của kỳ
    const nay = kyById(K._id), ds = Object.assign({}, (nay || K).daXuat);
    list.forEach(h => { const [v, l] = V(h), old = ds[h.ma], hn = hanNop(K, h.ma, num((l || {}).tong));
      ds[h.ma] = { tien: soIn(v, l), ngay: today, lan: (old ? num(old.lan) : 0) + 1, ...(hn.tu ? { han: hn.han, tuNgay: hn.tu } : {}), ...(v.chuaChon ? { pa: 1, paSo: soPA(v, l) } : {}), ...(dc[h.ma] ? { dcNgay: dc[h.ma] } : {}) }; });
    const d = Object.assign(clone(nay || K), { daXuat: ds, ngayXuat: today }); delete d._id;
    if (nay && (!window.PHIEN || ['chu_truong', 'ke_toan'].includes(window.PHIEN.vaiTro))) put(`${base()}/kythu/${K._id}`, d);
    await saveFile(name, blob);
  } catch (e) { prog.textContent = ''; toast('Không tạo được PDF: ' + e.message, 5000); }
}

/* ============================================================ MISA */
const MV = ['Phương thức thanh toán', 'Lập kèm hóa đơn', 'Đã lập hóa đơn', 'Ngày hạch toán (*)', 'Ngày chứng từ (*)', 'Số chứng từ (*)', 'Mẫu số HĐ', 'Ký hiệu HĐ', 'Số hóa đơn', 'Ngày hóa đơn', 'Mã khách hàng', 'Tên khách hàng', 'Địa chỉ', 'Mã số thuế', 'Người nộp', 'Nộp vào TK', 'Tên ngân hàng', 'Diễn giải/Lý do nộp', 'Mã nhân viên bán hàng', 'Mã dịch vụ (*)', 'Tên dịch vụ', 'Là dòng ghi chú', 'Hàng khuyến mại', 'TK Tiền/Chi phí/Nợ (*)', 'TK Doanh thu/Có (*)', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Tỷ lệ CK (%)', 'Tiền chiết khấu', 'TK chiết khấu', '% thuế GTGT', '% thuế suất KHAC', 'Tiền thuế GTGT', 'TK thuế GTGT', 'HH không TH trên tờ khai thuế GTGT'];
const MBH = ['Hình thức bán hàng', 'Phương thức thanh toán', 'Kiêm phiếu xuất kho', 'Lập kèm hóa đơn', 'Đã lập hóa đơn', 'Ngày hạch toán (*)', 'Ngày chứng từ (*)', 'Số chứng từ (*)', 'Số phiếu xuất', 'Mẫu số HĐ', 'Ký hiệu HĐ', 'Số hóa đơn', 'Ngày hóa đơn', 'Mã khách hàng', 'Tên khách hàng', 'Địa chỉ', 'Mã số thuế', 'Đơn vị giao đại lý', 'Người nộp', 'Nộp vào TK', 'Tên ngân hàng', 'Diễn giải/Lý do nộp', 'Lý do xuất', 'Mã hàng (*)', 'Tên hàng', 'Là dòng ghi chú', 'Hàng khuyến mại', 'Chiết khấu thương mại', 'TK Tiền/Chi phí/Nợ (*)', 'TK Doanh thu/Có (*)', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Tỷ lệ CK (%)', 'Tiền chiết khấu', 'TK chiết khấu', 'Giá tính thuế XK', '% thuế xuất khẩu', 'Tiền thuế xuất khẩu', 'TK thuế xuất khẩu', '% thuế GTGT', '% thuế suất KHAC', 'Tiền thuế GTGT', 'TK thuế GTGT', 'HH không TH trên tờ khai thuế GTGT', 'Mã kho', 'TK giá vốn', 'TK Kho', 'Đơn giá vốn', 'Tiền vốn', 'Hàng hóa giữ hộ/bán hộ'];
// dòng MISA → khoản thu trong Cài đặt (biểu phí chốt từ bản cũ chưa ghi số thứ tự thì dò theo mã hoặc tên)
function dvCua(l) { const L = S.cfg.misaDV || [];
  if (l.px) { const p = (S.cfg.phiPS || []).find(x => x.ma === l.px), c = L[12] || {}; return p ? { ten: p.ten, hd: p.ten, ma: p.misa || c.ma || '', tk: p.tk || c.tk || '', thue: p.thue || '', dvt: p.dvt || c.dvt || '' } : c; }
  return L[l.i - 1] || (l.ma && L.find(x => x.ma === l.ma)) || L.filter(x => x.hd && String(l.ten).startsWith(x.hd)).sort((a, b) => b.hd.length - a.hd.length)[0] || {}; }
// giá đã gồm thuế → [đơn giá trước thuế, tiền trước thuế, tiền thuế, chữ ở cột % thuế]
function tachThue(co, sl, tien) { const r = co ? num(S.cfg.M_VAT) : 0; if (!r) return [sl ? tien / sl : tien, tien, 0, co ? 0 : S.cfg.M_ThueKhong]; const t = Math.round(tien / (1 + r / 100)); return [Math.round(t / (sl || 1) * 100) / 100, t, tien - t, r]; }
const dongMV = (h, l, so, nl, noi, thieu) => { const cf = S.cfg, d = dvCua(l), [gia, truoc, thue, ts] = tachThue(d.thue === 'co', l.qty, l.amount); if (!d.tk) thieu.add(d.ten || l.ten);
  return [cf.M_PTTT, cf.M_LapHD, cf.M_DaLap, nl, nl, so, cf.M_MauSo, cf.M_KyHieu, '', nl, h.maKH || '', h.tenKH || '', h.diaChi || '', '', h.tenKH || '', '', '', noi, '', l.ma, l.ten, 'Không', 'Không', cf.M_TKNo, d.tk || cf.M_TKDV || '', l.dvt, l.qty, gia, truoc, '', '', '', ts, '', thue, thue ? cf.M_TKThue : '', '']; };
const dongBH = (h, it, so, nl, noi) => { const cf = S.cfg, r = new Array(MBH.length).fill(''), [gia, truoc, thue, ts] = tachThue(true, it.sl, it.sl * it.gia);
  return Object.assign(r, { 0: 'Bán hàng hóa trong nước', 1: cf.M_PTTT, 2: 'Có', 3: cf.M_LapHD, 4: cf.M_DaLap, 5: nl, 6: nl, 7: so, 9: cf.M_MauSo, 10: cf.M_KyHieu, 12: nl, 13: h.maKH || '', 14: h.tenKH || '', 15: h.diaChi || '', 18: h.tenKH || '', 21: `Bán đồng phục ${noi} cho bé ${h.ten}`, 22: `Xuất kho đồng phục cho bé ${h.ten}`, 23: it.hh, 24: it.ten, 25: 'Không', 26: 'Không', 28: cf.M_TKNo, 29: cf.M_TKHH, 30: it.dvt, 31: it.sl, 32: gia, 33: truoc, 41: ts, 43: thue, 44: thue ? cf.M_TKThue : '', 46: cf.M_Kho, 47: cf.M_TKGV, 48: cf.M_TKKho }); };
function misaRows(K) {
  const { hs, per } = calc(); const cf = S.cfg; const v = per[K._id] || {}; const nl = fd(K.ngayLap || K.dau);
  const dv = [MV], bh = [MBH]; let n = 0, m = 0; const miss = [], tkThieu = new Set();
  for (const h of hs) {
    const b = v[h.ma]; if (!b) continue;
    const L = (b.misa || []).filter(l => l.amount > 0);
    if (L.length && num(b.phaiNop) > 0) { n++; if (!h.maKH) miss.push(h.ten);
      const so = (cf.M_TienTo || 'HP') + String(num(cf.M_SoBD || 1) + n - 1).padStart(4, '0');
      for (const l of L) dv.push(dongMV(h, l, so, nl, `Thu tiền ${K.ten} của bé ${h.ten}`, tkThieu)); }
    if ((b.dp || []).length) { m++;
      const so = (cf.M_TienToBH || 'DP') + String(num(cf.M_SoBD || 1) + m - 1).padStart(4, '0');
      for (const it of b.dp) bh.push(dongBH(h, it, so, nl, K.ten)); }
  }
  return { dv, bh, n, m, miss, tkThieu: [...tkThieu] };
}
VIEWS['misa'] = app => {
  const K = curKy();
  if (!K) { app.innerHTML = ph('Xuất MISA', '') + empty('Chưa có kỳ thu'); return; }
  const R = misaRows(K); const cong = i => R.dv.slice(1).reduce((s, r) => s + num(r[i]), 0), sumDV = cong(28) + cong(34);
  const { hs, per } = calc(); const tay = [];
  for (const h of hs) { const b = (per[K._id] || {})[h.ma]; if (!b) continue; const t = [];
    const hk = b.hoanKhac ?? num(((b.lines || {}).B || []).filter(r => String(r[0]).startsWith('Hoàn khác')).reduce((s, r) => s + r[4], 0));
    if (hk) t.push('hoàn khác / voucher ' + money(hk) + 'đ');
    (b.misa || []).filter(l => l.amount < 0).forEach(l => t.push('dòng âm "' + l.ten + '" ' + money(l.amount) + 'đ'));
    const coc = (b.nh || []).filter(x => x.khoan === 'phiCoc').reduce((s, x) => s + num(x.tien), 0); if (coc) t.push('đặt cọc ' + money(coc) + 'đ (giữ hộ, không xuất hóa đơn)');
    if (num(b.phaiNop) <= 0 && (b.misa || []).some(l => l.amount > 0)) t.push('tổng kỳ không dương nên không xuất chứng từ');
    if (t.length) tay.push(h.ten + ': ' + t.join('; ')); }
  const noCode = [...(S.cfg.misaDV || []).filter(x => !x.ma), ...(S.cfg.phiPS || []).filter(x => x.ten && !x.ngung && !dvCua({ px: x.ma }).ma)].map(x => x.ten);
  app.innerHTML = `${ph('Xuất MISA', 'Tạo file nạp vào MISA mục Bán hàng: bán dịch vụ (học phí, bán trú, phí năm học, trông muộn…) và bán hàng (đồng phục).', `<span>Kỳ thu</span><select id="mK" style="width:auto">${kyOpts(K._id)}</select>`)}
  <div class="kpis"><div class="kpi blue"><b>${R.n}</b><span>Chứng từ bán dịch vụ</span></div><div class="kpi"><b>${money(sumDV)}</b><span>Tổng tiền dịch vụ (gồm thuế)</span></div><div class="kpi"><b>${money(cong(34))}</b><span>Trong đó thuế GTGT ${num(S.cfg.M_VAT)}%</span></div><div class="kpi"><b>${R.m}</b><span>Chứng từ đồng phục</span></div></div>
  <div class="card"><h2>Tải file</h2><div class="bar"><button class="pri" id="mDV" ${R.n ? '' : 'disabled'}>Mẫu bán dịch vụ (${R.dv.length - 1} dòng)</button><button id="mBH" ${R.m ? '' : 'disabled'}>Mẫu bán hàng – đồng phục (${R.bh.length - 1} dòng)</button></div>
  <p class="note">Ngày chứng từ = ngày lập của kỳ (${fd(K.ngayLap || K.dau)}). Số chứng từ bắt đầu từ ${esc(S.cfg.M_TienTo || 'HP')}${String(num(S.cfg.M_SoBD || 1)).padStart(4, '0')}, đổi ở Cài đặt → MISA.</p>
  ${R.miss.length ? `<p class="warn">${R.miss.length} bé chưa có mã khách hàng MISA: ${esc(R.miss.slice(0, 8).join(', '))}${R.miss.length > 8 ? '…' : ''}</p>` : ''}
  ${noCode.length ? `<p class="warn">Khoản thu chưa có mã dịch vụ MISA: ${esc(noCode.join(', '))}</p>` : ''}
  ${R.tkThieu.length ? `<p class="warn">Chưa có TK Có riêng, đang dùng ${S.cfg.M_TKDV ? 'TK chung ' + esc(S.cfg.M_TKDV) : 'ô trống'}: ${esc(R.tkThieu.join(', '))}. Nhập ở Cài đặt → MISA.</p>` : ''}
  <p class="note">TK Nợ ${esc(S.cfg.M_TKNo)}, TK Có theo từng khoản, thuế suất ${num(S.cfg.M_VAT)}% cho khoản có thuế: sửa ở Cài đặt → MISA. Giá trong phần mềm đã gồm thuế nên file tự tách, tổng không đổi.</p></div>
  ${tay.length ? `<div class="card"><b class="warn">${tay.length} bé có khoản không nằm trong file, cần điều chỉnh tay trên MISA</b><ul style="margin:6px 0 0;padding-left:20px">${tay.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
  <h3>Xem trước 30 dòng đầu</h3>
  <div class="tbl"><table><thead><tr><th>Số CT</th><th>Mã KH</th><th>Mã DV</th><th>Tên dịch vụ</th><th>TK Có</th><th class="r">SL</th><th class="r">Đơn giá</th><th class="r">Tiền trước thuế</th><th class="r">% thuế</th><th class="r">Tiền thuế</th></tr></thead><tbody>
  ${R.dv.slice(1, 31).map(r => `<tr><td>${esc(r[5])}</td><td>${esc(r[10])}</td><td>${esc(r[19])}</td><td>${esc(r[20])}</td><td>${esc(r[24])}</td><td class="r">${esc(r[26])}</td><td class="r">${money(r[27])}</td><td class="r">${money(r[28])}</td><td class="r">${esc(r[32])}</td><td class="r">${money(r[34])}</td></tr>`).join('') || '<tr><td colspan="9" class="muted">Không có</td></tr>'}</tbody></table></div>`;
  $('#mK').onchange = e => { S.ky = e.target.value; render(true); };
  $('#mDV').onclick = () => saveFile(`MISA_ban_dich_vu_${S.coSo}_${K._id}.xlsx`, xlsxBlob([['Ban dich vu', R.dv]]));
  $('#mBH').onclick = () => saveFile(`MISA_ban_hang_dong_phuc_${S.coSo}_${K._id}.xlsx`, xlsxBlob([['Ban hang', R.bh]]));
};

/* ============================================================ THU TIỀN */
const kyName = id => id === 'DAU' ? 'Nợ đầu kỳ' : id === 'QT' ? 'Quyết toán nghỉ học' : (kyById(id) || {}).ten || id || '';
VIEWS['thu-tien'] = app => {
  const { sothu } = calc(); const K = curKy();
  const fk = S.f.stk ?? (K ? K._id : '');
  const nq = norm(S.q);
  const list = sothu.filter(x => (!fk || x.kyId === fk) && (!nq || norm(`${x.ma} ${studentName(x.ma)} ${x.note}`).includes(nq))).sort((a, b) => String(b.ngay).localeCompare(String(a.ngay)));
  const nho = S.f.st && S.f.st.luc === todayS() ? S.f.st : {};   // ngày, hình thức, kỳ vừa chọn giữ lại cho khoản sau (trong ngày)
  const dauOpt = [['DAU', `Trả nợ đầu kỳ (trước ${fd(HP.toN(soDuNgay()) + 1)})`], ['QT', 'Quyết toán nghỉ học']];
  app.innerHTML = `${ph(`Thu tiền: ${money(list.filter(x => x.hinhThuc !== TRU_COC).reduce((s, x) => s + num(x.tien), 0))}đ`, 'Mỗi khoản thu ghi vào 1 kỳ thu. Tiền thừa tự chuyển sang kỳ sau, tiền thiếu thành công nợ. Trả lại tiền cho phụ huynh thì nhập số âm.')}
  <div class="card"><h2>Thêm 1 khoản thu</h2><div class="grid">
    <label class="f"><span>Ngày</span><input type="date" id="sN" value="${esc(nho.ngay || todayS())}"></label>
    <label class="f"><span>Học sinh</span><select id="sM" data-hs>${hsOptions('')}</select></label>
    <label class="f"><span>Số tiền</span><input class="n" id="sT" inputmode="numeric"></label>
    <label class="f"><span>Hình thức</span><select id="sH">${optList(['Chuyển khoản', 'Tiền mặt', 'Quẹt thẻ'], nho.ht || 'Chuyển khoản', false)}</select></label>
    <label class="f"><span>Ghi vào kỳ</span><select id="sK">${kyOpts(nho.ky || (K ? K._id : 'DAU'), dauOpt)}</select></label>
    <label class="f"><span>Ghi chú</span><input id="sG"></label>
  </div><div class="bar"><button class="pri" id="sAdd">Thêm</button></div></div>
  <h3>Nạp từ Excel (sao kê ngân hàng hoặc bảng thu)</h3>
  ${impBox('sothu', 'Phần mềm tự nhận cột ngày, số tiền, nội dung và đoán học sinh theo mã HS, tên bé hoặc tên phụ huynh trong nội dung chuyển khoản. Bỏ qua dòng tiền ra. Kiểm tra lại trước khi nhập.')}
  <h3>Danh sách</h3>
  <div class="bar"><select id="sFk" style="width:auto">${kyOpts(fk, [['', 'Mọi kỳ'], ...dauOpt])}</select><input id="sQ" placeholder="Tìm…" value="${esc(S.q)}" style="max-width:240px"><span class="sp"></span><button id="sX">Xuất Excel</button></div>
  <div class="tbl"><table><thead><tr><th>Ngày</th><th>Mã</th><th>Họ tên</th><th class="r">Số tiền</th><th>Hình thức</th><th>Kỳ</th><th>Ghi chú</th><th></th></tr></thead><tbody>
  ${list.map(x => `<tr><td class="nw">${fd(x.ngay)}</td><td class="nw">${esc(x.ma)}</td><td>${esc(studentName(x.ma))}</td><td class="r">${money(x.tien)}</td><td>${esc(x.hinhThuc)}</td><td>${esc(kyName(x.kyId))}</td><td class="wrap" style="max-width:320px">${esc(x.note)}</td><td><button class="link" data-dst="${esc(x._id)}" aria-label="Xóa">✕</button></td></tr>`).join('') || '<tr><td colspan="8" class="muted">Chưa có</td></tr>'}
  </tbody></table></div>`;
  for (const o of ['#sN', '#sH', '#sK']) $(o).addEventListener('change', () => { S.f.st = { luc: todayS(), ngay: $('#sN').value, ht: $('#sH').value, ky: $('#sK').value }; });
  $('#sAdd').onclick = async () => {
    if (!$('#sN').value) return toast('Chọn ngày thu');
    const d = { ngay: $('#sN').value, ma: $('#sM').value, tien: num($('#sT').value), hinhThuc: $('#sH').value, kyId: kyChoBe($('#sK').value, $('#sM').value), note: $('#sG').value, tao: todayS() };
    if (!d.ma || !d.tien) return toast('Chọn học sinh và nhập số tiền');
    if (d.kyId === 'QT' && !qtChot(d.ma)) return toast('Bé này chưa có phiếu quyết toán đã chốt', 5000);
    await khoaNut($('#sAdd'), async () => { const o = [$('#sT'), $('#sG'), $('#sM')]; if (await put(`${base()}/sothu/T${Date.now()}`, d)) { toast(`Đã thêm ${money(d.tien)}đ của ${studentName(d.ma)}`); o.forEach(e => { e.value = ''; }); } });
  };
  $('#sFk').onchange = e => { S.f.stk = e.target.value; render(true); };
  timNgay('#sQ');
  $('#sX').onclick = () => saveFile(`Thu_tien_${S.coSo}.xlsx`, xlsxBlob([['Thu tien', [['Ngày', 'Mã HS', 'Họ tên', 'Số tiền', 'Hình thức', 'Kỳ', 'Ghi chú'], ...list.map(x => [fd(x.ngay), x.ma, studentName(x.ma), num(x.tien), x.hinhThuc, kyName(x.kyId), x.note])]]]));
  $$('[data-dst]').forEach(bt => bt.onclick = async () => { if (await ask('Xóa khoản thu', '<p>Xóa khoản thu này?</p>', 'Xóa')) del(`${base()}/sothu/${bt.dataset.dst}`); });
  bindImp('sothu', { ky: K ? K._id : 'DAU' });
};

/* ============================================================ CÔNG NỢ */
VIEWS['cong-no'] = app => {
  const { hs, ledger } = calc(); const fk = S.f.cnk || 'all'; const K = fk !== 'all' ? kyById(fk) : null;
  let rows = hs.map(h => { const L = ledger[h.ma]; const r = K ? L.byKy[K._id] : null;
    return K ? { h, a: r ? r.noTruoc : 0, b: r ? r.phaiNop : 0, c: r ? r.tong : 0, d: r ? r.daNop : 0, e: r ? r.conLai : 0 }
      : { h, a: L.soDu, b: L.qt + L.rows.reduce((s, x) => s + x.phaiNop, 0), c: L.soDu + L.qt + L.rows.reduce((s, x) => s + x.phaiNop, 0), d: L.payments.reduce((s, x) => s + num(x.tien), 0), e: L.bal }; });
  rows = rows.filter(r => filterHS([r.h], S.q, { lop: S.f.lop }).length);
  if (S.f.cn === 'no') rows = rows.filter(r => r.e >= 1000); else if (S.f.cn === 'thua') rows = rows.filter(r => r.e <= -1000); else if (!S.f.cn) rows = rows.filter(r => Math.abs(r.e) >= 1000 || Math.abs(r.c) >= 1000);
  rows.sort((x, y) => y.e - x.e);
  const T = k => rows.reduce((s, r) => s + r[k], 0);
  const H = K ? ['Nợ/thừa kỳ trước', 'Phải nộp kỳ', 'Cần thanh toán', 'Đã thu trong kỳ', 'Còn lại'] : [`Số dư ${fd(soDuNgay())}`, 'Tổng phải nộp các kỳ', 'Tổng phải thu', 'Tổng đã thu', 'Còn nợ (+) / thừa (−)'];
  app.innerHTML = `${ph(`Công nợ phụ huynh`, 'Số dương là phụ huynh còn nợ, số âm là nộp thừa (tự trừ vào kỳ sau). Bấm vào 1 bé để xem lịch sử phải nộp và đã nộp.')}
  <div class="kpis"><div class="kpi red"><b>${money(rows.reduce((s, r) => s + Math.max(0, r.e), 0))}</b><span>Còn nợ</span></div><div class="kpi green"><b>${money(-rows.reduce((s, r) => s + Math.min(0, r.e), 0))}</b><span>Nộp thừa</span></div><div class="kpi"><b>${rows.filter(r => r.e >= 1000).length}</b><span>Bé còn nợ</span></div></div>
  <div class="bar"><select id="ck" style="width:auto">${kyOpts(fk, [['all', 'Lũy kế đến nay']])}</select><input id="cq" placeholder="Tìm…" value="${esc(S.q)}" style="max-width:240px"><select id="cl" style="width:auto">${optList([['', 'Tất cả lớp'], ...lopList()], S.f.lop, false)}</select>
  <select id="cf" style="width:auto">${optList([['', 'Bé có phát sinh'], ['no', 'Chỉ bé còn nợ'], ['thua', 'Chỉ bé nộp thừa'], ['all', 'Tất cả']], S.f.cn, false)}</select><span class="sp"></span><button id="cx">Xuất Excel</button></div>
  <div class="tbl"><table><thead><tr><th>Mã</th><th>Họ tên</th><th>Lớp</th><th>Phụ huynh</th><th>SĐT</th>${H.map(x => `<th class="r">${x}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(r => `<tr class="click" data-ma="${esc(r.h.ma)}"><td class="nw">${esc(r.h.ma)}</td><td><b>${esc(r.h.ten)}</b></td><td>${esc(r.h.lop)}</td><td>${esc(r.h.tenKH)}</td><td class="nw">${esc(r.h.sdt)}</td><td class="r">${money(r.a)}</td><td class="r">${money(r.b)}</td><td class="r">${money(r.c)}</td><td class="r ok">${money(r.d)}</td><td class="r ${r.e >= 1000 ? 'warn' : r.e <= -1000 ? 'ok' : ''}"><b>${money(r.e)}</b></td></tr>`).join('') || '<tr><td colspan="10" class="muted">Không có</td></tr>'}
  </tbody><tfoot><tr><td colspan="5">${rows.length} bé</td><td class="r">${money(T('a'))}</td><td class="r">${money(T('b'))}</td><td class="r">${money(T('c'))}</td><td class="r">${money(T('d'))}</td><td class="r">${money(T('e'))}</td></tr></tfoot></table></div>`;
  $('#ck').onchange = e => { S.f.cnk = e.target.value; render(true); };
  $('#cq').onchange = e => { S.q = e.target.value; render(true); };
  $('#cl').onchange = e => { S.f.lop = e.target.value; render(true); };
  $('#cf').onchange = e => { S.f.cn = e.target.value; render(true); };
  $$('tr.click').forEach(tr => tr.onclick = () => showLedger(tr.dataset.ma));
  $('#cx').onclick = () => saveFile(`Cong_no_${S.coSo}_${K ? K._id : 'luyke'}.xlsx`, xlsxBlob([['Cong no', [['Mã HS', 'Họ tên', 'Lớp', 'Phụ huynh', 'SĐT', ...H], ...rows.map(r => [r.h.ma, r.h.ten, r.h.lop, r.h.tenKH, r.h.sdt, r.a, r.b, r.c, r.d, r.e])]]]));
};
function ledgerRows(ma) {
  const L = calc().ledger[ma]; const h = hsByMa(ma); const out = []; let bal = 0;
  const push = (ngay, nd, no, co) => { bal += no - co; out.push({ ngay, nd, no, co, bal }); };
  push(soDuNgay(), `Số dư khi bắt đầu dùng phần mềm${h.soDuNote ? ' (' + h.soDuNote + ')' : ''}${laHPTruoc(h) ? ` – học phí đóng trước ${money(-num(h.soDuDau))}đ theo dõi riêng bằng ngày đã đóng, không trừ khoản khác` : ''}`, L.soDu, 0);
  L.payments.filter(x => x.kyId === 'DAU').sort((a, b) => String(a.ngay).localeCompare(String(b.ngay))).forEach(x => push(x.ngay, `Nộp tiền – trả nợ đầu kỳ${x.note ? ': ' + x.note : ''}`, 0, num(x.tien)));
  const qt = qtChot(ma), cuoiQT = qt ? L.rows.reduce((a, r, i) => calc().per[r.K._id][ma] ? i : a, -1) : -2;
  const ghiQT = () => { push(qt.ngayChot, `${qt.loai === 'chuyen' ? 'Chuyển' : 'Quyết toán:'} ${tenLoaiQT(qt).toLowerCase()} (học cuối ${fd(qt.ngayCuoi)})`, num(qt.kq.butToan), 0); L.payments.filter(x => x.kyId === 'QT').sort((a, b) => String(a.ngay).localeCompare(String(b.ngay))).forEach(x => push(x.ngay, `${num(x.tien) < 0 ? 'Trường trả phụ huynh' : 'Nộp tiền'} quyết toán (${x.hinhThuc || ''})${x.note ? ': ' + x.note : ''}`, 0, num(x.tien))); };
  if (qt && cuoiQT < 0) ghiQT();
  for (const [i, r] of L.rows.entries()) {
    const v = calc().per[r.K._id][ma];
    if (Math.abs(r.phaiNop) >= 1) push(r.K.ngayLap || r.K.dau, `Phải nộp ${r.K.ten}${v && v.soThang ? ` (HP ${fd(v.hpTu)} – ${fd(v.hpDen)})` : ''}${r.K.trangThai !== 'chot' ? ' – nháp' : ''}`, r.phaiNop, 0);
    L.payments.filter(x => x.kyId === r.K._id).sort((a, b) => String(a.ngay).localeCompare(String(b.ngay))).forEach(x => push(x.ngay, `Nộp tiền ${r.K.ten} (${x.hinhThuc || ''})${x.note ? ': ' + x.note : ''}`, 0, num(x.tien)));
    if (i === cuoiQT) ghiQT();
  }
  return out;
}
/* Học phí đã đóng THẬT đến ngày nào: tiền đã nộp trừ dần vào các kỳ theo thứ tự, kỳ nào đủ tiền mới tính là đã đóng.
   conLai = học phí của các tháng sau tháng đang xem (đã đóng nhưng chưa học). */
function tinhTrangHP(ma, nay) {
  const { per, ledger, kys } = calc(), h = hsByMa(ma), L = ledger[ma], G = HP.raTruong(h), dauNay = HP.som(HP.toN(nay), 1);
  const nop = L.payments.reduce((s, x) => s + num(x.tien), 0); let den = hpDenDau(h), no = L.soDu, conLai = 0, thieu = null; const dot = [];
  if (den >= dauNay && (num(h.hpGoc) || num(h.hpCoDinh))) for (const m of HP.roadmap(ctxBe(), h, dauNay, HP.monthsBetween(dauNay, den) + 1, num(h.ky) || 3)) conLai += m.fee;
  for (const K of kys) {
    const v = per[K._id][ma]; if (!v) continue; no += num(v.phaiNop); if (!v.soThang) continue;
    const du = nop >= no - 1000; dot.push({ K, v, du });
    if (!du) { thieu = thieu || { K, v }; continue; }
    den = Math.max(den, HP.toN(v.hpDen));
    const T = v.hpThang || Array.from({ length: v.soThang }, (_, i) => [HP.toS(HP.som(HP.toN(v.hpTu), i)).slice(0, 7), num(v.hp) / v.soThang]);
    T.forEach(([m, t]) => { if (HP.toN(m + '-01') >= dauNay) conLai += t; });
  }
  const n = HP.toN(nay), con = den >= n ? HP.monthsBetween(n, den) + (den === HP.eom(den) ? 0 : -1) : 0;
  const tt = h.trangThai !== 'Đang học' ? h.trangThai : !den ? 'Chưa đóng' : G && den >= G ? 'Đủ đến khi ra trường' : den < n ? 'Đã hết hạn' : den - n <= 31 ? 'Sắp hết hạn' : 'Còn hạn';
  if (qtChot(ma)) conLai = 0;
  return { h, den, conLai, con: Math.max(0, con), dot, thieu, tt, no: L.bal };
}
async function showLedger(ma) {
  const h = hsByMa(ma), R = ledgerRows(ma), last = R[R.length - 1] || { bal: 0 }, t = tinhTrangHP(ma, todayS());
  const H1 = ['Kỳ thu', 'Gói', 'Học phí từ', 'Đến', 'Số tháng', 'Học phí', 'Tổng phải nộp cả kỳ', 'Tình trạng'], D1 = t.dot.map(({ K, v, du }) => [K.ten, v.chuaChon ? 'chưa chọn' : v.ky + ' tháng', fd(v.hpTu), fd(v.hpDen), v.soThang, v.hp, v.phaiNop, du ? 'Đã đóng đủ' : 'Chưa đóng đủ']);
  $('#dlg').style.maxWidth = '980px';
  ask.after = () => { $('#lsX').onclick = () => saveFile(`Lich_su_hoc_phi_${safe(ma)}.xlsx`, xlsxBlob([['Lich su nop tien', [['Mã HS', h.ma, 'Họ tên', h.ten, 'Lớp', h.lop || ''], ['Đã đóng học phí đến', fd(t.den), 'Học phí còn lại', Math.round(t.conLai), 'Còn nợ (+) / thừa (−)', Math.round(last.bal)], [], ['Ngày', 'Nội dung', 'Phải nộp', 'Đã nộp', 'Còn nợ'], ...R.map(r => [fd(r.ngay), r.nd, r.no, r.co, r.bal])]], ['Cac dot hoc phi', [H1, ...D1]]])); };
  await ask(`${h.ten} – lịch sử học phí`, `<div class="bar" style="margin-top:0"><span class="muted">${esc(h.ma)} · ${esc(h.lop)} · PH ${esc(h.tenKH)} ${esc(h.sdt)} · ${coGoi(h) ? 'gói ' + tenGoi(h) : 'chưa đăng ký gói'}</span><span class="sp"></span><button type="button" id="lsX">Xuất Excel</button></div>
  <div class="kpis"><div class="kpi blue"><b>${fd(t.den) || '—'}</b><span>Đã đóng học phí đến (${t.tt.toLowerCase()})</span></div><div class="kpi"><b>${money(t.conLai)}</b><span>Học phí còn lại (các tháng chưa học)</span></div><div class="kpi ${last.bal >= 1000 ? 'red' : 'green'}"><b>${money(Math.abs(last.bal))}</b><span>${last.bal >= 1000 ? 'Còn nợ' : 'Nộp thừa'}</span></div></div>
  ${D1.length ? `<h3>Các đợt học phí</h3><div class="tbl"><table><thead><tr>${H1.map((x, i) => `<th class="${i > 3 && i < 7 ? 'r' : ''}">${x}</th>`).join('')}</tr></thead><tbody>${D1.map(d => `<tr>${d.map((x, i) => `<td class="${i > 3 && i < 7 ? 'r' : ''}">${i === 5 || i === 6 ? money(x) : i === 7 ? `<span class="badge ${x === 'Đã đóng đủ' ? 'g' : 'y'}">${x}</span>` : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
  <h3>Phải nộp và đã nộp</h3><div class="tbl" style="max-height:45vh"><table><thead><tr><th>Ngày</th><th>Nội dung</th><th class="r">Phải nộp</th><th class="r">Đã nộp</th><th class="r">Còn nợ</th></tr></thead><tbody>
  ${R.map(r => `<tr><td class="nw">${fd(r.ngay)}</td><td class="wrap">${esc(r.nd)}</td><td class="r">${r.no ? money(r.no) : ''}</td><td class="r ok">${r.co ? money(r.co) : ''}</td><td class="r"><b>${money(r.bal)}</b></td></tr>`).join('')}
  </tbody></table></div>`, '');
  $('#dlg').style.maxWidth = '';
}

/* ============================================================ THEO DÕI HỌC PHÍ */
const KHOAN = [['hp', 'Học phí'], ['banTru', 'Bán trú'], ['ptt', 'Phát triển trường'], ['hl', 'Học liệu'], ['bus', 'Xe buýt'], ['dongPhuc', 'Đồng phục'], ['trongMuon', 'Trông muộn'], ['nopMuon', 'Nộp muộn'], ['clb', 'CLB thứ 7'], ['nhapHoc', 'Ghi danh, học trải nghiệm'], ['coc', 'Đặt cọc (giữ hộ)'], ['matCoc', 'Mất cọc'], ['khac', 'Phí khác'], ['noCu', 'Nợ trước khi dùng phần mềm'], ['thua', 'Nộp trước / nộp thừa']];
// các khoản của 1 biểu phí sau khi trừ tiền hoàn: hoàn bán trú trừ vào bán trú trước, phần dư trừ sang khoản khác. Tổng luôn bằng số phải nộp
function khoanCua(v) {
  const o = { hp: num(v.hp), banTru: num(v.banTru), ptt: num(v.ptt), hl: num(v.hl), bus: num(v.bus) + num(v.busDC), dongPhuc: num(v.dongPhuc), trongMuon: num(v.trongMuon), nopMuon: num(v.nopMuon), khac: num(v.khac), clb: num(v.clb), nhapHoc: 0, coc: 0 };
  for (const x of v.nh || []) o[x.khoan === 'phiCoc' ? 'coc' : x.khoan === 'phiDongPhuc' ? 'dongPhuc' : 'nhapHoc'] += num(x.tien);
  let du = Object.values(o).reduce((a, b) => a + b, 0) - num(v.phaiNop);   // tiền hoàn cần trừ
  for (const k of ['banTru', 'khac', 'trongMuon', 'clb', 'dongPhuc', 'nhapHoc', 'bus', 'hl', 'ptt', 'hp']) { if (du <= 0) break; const t = Math.min(du, Math.max(0, o[k])); o[k] -= t; du -= t; }
  if (Math.abs(du) >= 1) o.khac -= du;
  return o;
}
/* Các dòng {ma, thang:'yyyy-mm', khoan, tien} trong khoảng ngày.
   kieu 'thu': tiền thực nhận theo ngày nộp, trừ lần lượt vào nợ cũ rồi từng kỳ, từng khoản. 'phai': số trên biểu phí theo tháng của kỳ. 'hoc': học phí chia về đúng tháng học. */
// phiếu quyết toán đã chốt đổi thành các khoản như biểu phí (âm = trả lại phụ huynh); tổng = bút toán quyết toán
function khoanQT(q) {
  const o = {}, c = (k, t) => { o[k] = num(o[k]) + t; };
  for (const x of dongKQ(q)) if (x.nhom === 'coc') { const giu = num(q.giuCoc) - num(q.matCoc); c('coc', -num(q.giuCoc)); c('matCoc', num(q.matCoc)); if (giu !== x.dc) c('khac', giu - x.dc); } else if (x.dc) c(x.nhom === 'no' ? 'khac' : x.nhom, -x.dc);
  return o;
}
function dongDoanhThu(kieu, tu, den, ds) {
  const { per, ledger, kys } = calc(), out = [], them = (ma, ngay, khoan, tien) => { if (Math.abs(tien) >= 1 && ngay >= tu && ngay <= den) out.push({ ma, thang: ngay.slice(0, 7), khoan, tien }); };
  for (const h of ds) {
    const L = ledger[h.ma], qt = qtChot(h.ma), kQT = qt ? khoanQT(qt.kq) : {};
    if (kieu === 'thu') {
      const no = [], coSan = Math.max(0, -L.soDu); if (L.soDu > 0) no.push(['noCu', L.soDu]);
      for (const K of kys) { const v = per[K._id][h.ma]; if (v) { const k = khoanCua(v); let am = 0; for (const [x] of KHOAN) { const t = num(k[x]); if (t > 0) no.push([x, t]); else am += t; } if (am < 0) no.push(['thua', am]); } }
      // quyết toán: khoản thu thêm (phạt, mất cọc) cấn trừ luôn vào khoản được hoàn trong ngày chốt; phần còn lại chờ chi trả hoặc nộp thêm
      const traLai = []; if (qt) {
        for (const [x] of KHOAN) if (num(kQT[x]) < 0) traLai.push([x, -num(kQT[x])]);
        for (const [x] of KHOAN) { let t = num(kQT[x]); if (t <= 0) continue;
          for (const y of x === 'matCoc' ? [...traLai].sort((a, b) => (b[0] === 'coc') - (a[0] === 'coc')) : traLai) { const b = Math.min(t, y[1]); if (b <= 0) continue; them(h.ma, qt.ngayChot, x, b); them(h.ma, qt.ngayChot, y[0], -b); y[1] -= b; t -= b; }
          if (t >= 1) no.push([x, t]); }
      }
      // khoản âm (được hoàn nhiều hơn phải nộp) và tiền thừa cũ trừ bớt vào nợ kế tiếp
      let co = coSan; const hang = []; for (const [x, t] of no) { if (t < 0) { co -= t; continue; } const b = Math.min(co, t); co -= b; if (t - b >= 1) hang.push([x, t - b]); }
      for (const p of L.payments.slice().sort((a, b) => String(a.ngay).localeCompare(String(b.ngay)))) { let t = num(p.tien); if (t < 0) { if (p.kyId === 'QT') for (const y of traLai) { const b = Math.min(-t, y[1]); them(h.ma, p.ngay || '', y[0], -b); y[1] -= b; t += b; } them(h.ma, p.ngay || '', 'thua', t); continue; }
        if (p.hinhThuc === TRU_COC) them(h.ma, p.ngay || '', 'coc', -t);   // không phải tiền mới nhận: chuyển từ cọc sang khoản bị trừ
        while (t >= 1 && hang.length) { const b = Math.min(t, hang[0][1]); them(h.ma, p.ngay || '', hang[0][0], b); t -= b; hang[0][1] -= b; if (hang[0][1] < 1) hang.shift(); }
        if (t >= 1) them(h.ma, p.ngay || '', 'thua', t); }
    } else for (const K of kys) { const v = per[K._id][h.ma]; if (!v) continue;
      if (kieu === 'phai') { const k = khoanCua(v); for (const [x] of KHOAN) them(h.ma, K.dau, x, num(k[x])); }
      else (v.hpThang || Array.from({ length: num(v.soThang) }, (_, i) => [HP.toS(HP.som(HP.toN(v.hpTu), i)).slice(0, 7), num(v.hp) / v.soThang])).forEach(([m, t]) => them(h.ma, m + '-01', 'hp', t)); }
    if (qt && kieu === 'phai') for (const [x] of KHOAN) them(h.ma, qt.ngayChot, x, num(kQT[x]));
    if (qt && kieu === 'hoc') { for (const x of dongKQ(qt.kq).filter(y => y.nhom === 'hp')) { const L2 = x.hpHoan || [], S0 = L2.reduce((s, y) => s + y[1], 0); if (S0) L2.forEach(([m, t]) => them(h.ma, m + '-01', 'hp', -t * x.dc / S0)); else them(h.ma, x.k.startsWith('XH_') ? x.k.slice(3) + '-01' : qt.ngayChot, 'hp', -x.dc); } }
  }
  return out;
}
VIEWS['theo-doi'] = app => {
  const tab = S.tab.td || 'hp', f = S.f, nay = f.tdNay || todayS();
  let ds = filterHS(allHS(), S.q, { lop: f.lop }); if (f.tdGoi) ds = ds.filter(h => f.tdGoi === 'chua' ? !coGoi(h) : f.tdGoi === 'khac' ? coKyRieng(h) : num(h.ky) === +f.tdGoi && !coKyRieng(h)); if (f.tdMa) ds = ds.filter(h => h.ma === f.tdMa);
  const loc = `<input id="dq" placeholder="Tìm bé…" value="${esc(S.q)}" style="max-width:200px"><select id="dl" style="width:auto">${optList([['', 'Tất cả lớp'], ...lopList()], f.lop, false)}</select><select id="dg" style="width:auto">${optList([['', 'Mọi gói đóng'], ['chua', 'Chưa đăng ký gói'], ['1', '1 tháng'], ['3', '3 tháng'], ['6', '6 tháng'], ['12', '12 tháng'], ['khac', 'Kỳ đóng khác']], f.tdGoi, false)}</select><select id="dm" style="width:auto;max-width:230px"><option value="">Tất cả học sinh</option>${optList(allHS().map(h => [h.ma, `${h.ten} (${h.ma})`]), f.tdMa, false)}</select>`;
  let html = '', xuat;
  if (tab === 'hp') {
    let R = ds.filter(h => f.tdTT || h.trangThai === 'Đang học').map(h => tinhTrangHP(h.ma, nay)); if (f.tdTT && f.tdTT !== 'all') R = R.filter(x => x.tt === f.tdTT); if (S.f.tdTT !== 'all') R.sort((a, b) => a.den - b.den);
    const H = ['Mã HS', 'Họ tên', 'Lớp', 'Gói đóng', 'Đã đóng học phí đến', 'Còn (tháng)', 'Học phí còn lại', 'Tình trạng', 'Còn nợ (+) / thừa (−)'], mau = { 'Còn hạn': 'g', 'Đủ đến khi ra trường': 'g', 'Sắp hết hạn': 'y', 'Đã hết hạn': 'r', 'Chưa đóng': 'r' };
    const dem = t => R.filter(x => x.tt === t).length, D = x => [x.h.ma, x.h.ten, x.h.lop || '', tenGoi(x.h, 'chưa đăng ký'), fd(x.den), x.con, Math.round(x.conLai), x.tt, Math.round(x.no)];
    html = `<div class="bar">${loc}<select id="dt" style="width:auto">${optList([['', 'Bé đang học'], 'Đã hết hạn', 'Sắp hết hạn', 'Còn hạn', 'Chưa đóng', ['all', 'Mọi học sinh']], f.tdTT, false)}</select><span>Tính đến ngày</span><input type="date" id="dn" value="${esc(nay)}" style="width:auto"></div>
    <div class="kpis"><div class="kpi blue"><b>${money(R.reduce((s, x) => s + x.conLai, 0))}</b><span>Học phí đã thu, chưa học (${R.length} bé)</span></div><div class="kpi red"><b>${dem('Đã hết hạn') + dem('Chưa đóng')}</b><span>Bé hết hạn / chưa đóng</span></div><div class="kpi"><b>${dem('Sắp hết hạn')}</b><span>Bé hết hạn trong 31 ngày</span></div><div class="kpi red"><b>${money(R.reduce((s, x) => s + Math.max(0, x.no), 0))}</b><span>Còn nợ</span></div></div>
    <div class="tbl"><table><thead><tr>${H.map((x, i) => `<th class="${[5, 6, 8].includes(i) ? 'r' : ''}">${x}</th>`).join('')}</tr></thead><tbody>${R.map(x => `<tr class="click" data-ma="${esc(x.h.ma)}">${D(x).map((v, i) => `<td class="${[5, 6, 8].includes(i) ? 'r' : ''}">${i === 1 ? `<b>${esc(v)}</b>` : i === 7 ? `<span class="badge ${mau[v] || ''}">${esc(v)}</span>` : i === 6 || i === 8 ? money(v) : esc(v)}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="9" class="muted">Không có</td></tr>'}</tbody></table></div>
    <p class="note">Bấm tên bé để xem từng lần đóng. "Đã đóng đến" chỉ tính các kỳ phụ huynh đã nộp đủ tiền. "Học phí còn lại" là tiền của các tháng sau tháng ${fm(nay)}.</p>`;
    xuat = () => saveFile(`Theo_doi_hoc_phi_${S.coSo}_${nay}.xlsx`, xlsxBlob([['Tinh trang hoc phi', [H, ...R.map(D)]]]));
  } else {
    const y = todayS().slice(0, 4), tu = f.tdTu || y + '-01-01', den = f.tdDen || y + '-12-31', kieu = f.tdKieu || 'thu', quy = f.tdNhom === 'quy';
    const nhan = m => quy ? `Quý ${['I', 'II', 'III', 'IV'][Math.floor((+m.slice(5) - 1) / 3)]}.${m.slice(0, 4)}` : 'Tháng ' + m.slice(5) + '/' + m.slice(0, 4);
    const L = dongDoanhThu(kieu, tu, den, ds), cot = KHOAN.filter(([k]) => L.some(x => x.khoan === k)), cong = (A, k) => A.filter(x => !k || x.khoan === k).reduce((s, x) => s + x.tien, 0);
    const ky = [...new Set(L.map(x => x.thang).sort().map(nhan))], theoKy = ky.map(k => [k, L.filter(x => nhan(x.thang) === k)]), theoBe = ds.map(h => [h, L.filter(x => x.ma === h.ma)]).filter(x => x[1].length);
    const dong = A => [...cot.map(([k]) => Math.round(cong(A, k))), Math.round(cong(A))], so = A => dong(A).map((v, i, a) => `<td class="r">${i === a.length - 1 ? `<b>${money(v)}</b>` : money(v)}</td>`).join(''), dau = cot.map(x => `<th class="r">${x[1]}</th>`).join('') + '<th class="r">Tổng</th>';
    html = `<div class="bar">${loc}</div><div class="bar"><select id="dk" style="width:auto">${optList([['thu', 'Tiền thực thu (theo ngày nộp)'], ['phai', 'Phải thu theo biểu phí'], ['hoc', 'Học phí chia theo tháng học']], kieu, false)}</select><span>Từ</span><input type="date" id="dtu" value="${tu}" style="width:auto"><span>đến</span><input type="date" id="dden" value="${den}" style="width:auto"><select id="dnh" style="width:auto">${optList([['thang', 'Theo tháng'], ['quy', 'Theo quý']], quy ? 'quy' : 'thang', false)}</select></div>
    <div class="kpis"><div class="kpi blue"><b>${money(cong(L))}</b><span>Tổng</span></div>${cot.slice(0, 5).map(([k, t]) => `<div class="kpi"><b>${money(cong(L, k))}</b><span>${t}</span></div>`).join('')}</div>
    ${L.length ? `<h3>${quy ? 'Theo quý' : 'Theo tháng'}</h3><div class="tbl"><table><thead><tr><th>Thời gian</th>${dau}</tr></thead><tbody>${theoKy.map(([k, A]) => `<tr><td><b>${k}</b></td>${so(A)}</tr>`).join('')}</tbody><tfoot><tr><td>Tổng</td>${so(L)}</tr></tfoot></table></div>
    <h3>Theo từng bé (${theoBe.length})</h3><div class="tbl"><table><thead><tr><th>Mã</th><th>Họ tên</th><th>Lớp</th>${dau}</tr></thead><tbody>${theoBe.map(([h, A]) => `<tr class="click" data-ma="${esc(h.ma)}"><td>${esc(h.ma)}</td><td><b>${esc(h.ten)}</b></td><td>${esc(h.lop)}</td>${so(A)}</tr>`).join('')}</tbody></table></div>` : empty('Không có khoản nào trong khoảng thời gian này', kieu === 'thu' ? 'Tiền thực thu lấy từ trang Thu tiền.' : '')}
    <p class="note">${kieu === 'thu' ? 'Tiền phụ huynh nộp được trừ lần lượt vào nợ cũ, rồi học phí, bán trú và các khoản còn lại của từng kỳ. Tiền hoàn bán trú đã trừ vào cột Bán trú. "Nộp trước / nộp thừa" là tiền chưa có biểu phí tương ứng.' : kieu === 'phai' ? 'Lấy theo tháng đầu của kỳ thu, gồm cả kỳ nháp. Tiền hoàn bán trú đã trừ vào cột Bán trú.' : 'Học phí trên các biểu phí được chia về đúng tháng bé học, kể cả phần chưa thu tiền. Không gồm học phí đã đóng trước khi dùng phần mềm.'}</p>`;
    xuat = () => saveFile(`Doanh_thu_${S.coSo}_${tu}_${den}.xlsx`, xlsxBlob([[quy ? 'Theo quy' : 'Theo thang', [['Thời gian', ...cot.map(x => x[1]), 'Tổng'], ...theoKy.map(([k, A]) => [k, ...dong(A)]), ['TỔNG', ...dong(L)]]],
      ['Theo tung be', [['Mã HS', 'Họ tên', 'Lớp', ...cot.map(x => x[1]), 'Tổng'], ...theoBe.map(([h, A]) => [h.ma, h.ten, h.lop || '', ...dong(A)])]],
      ['Chi tiet', [['Thời gian', 'Mã HS', 'Họ tên', 'Lớp', 'Khoản', 'Số tiền'], ...L.map(x => ['Tháng ' + x.thang.slice(5) + '/' + x.thang.slice(0, 4), x.ma, studentName(x.ma), (hsByMa(x.ma) || {}).lop || '', KHOAN.find(k => k[0] === x.khoan)[1], Math.round(x.tien)])]]]));
  }
  app.innerHTML = `${ph('Theo dõi học phí', 'Học phí từng bé còn đến ngày nào, còn lại bao nhiêu, và doanh thu theo tháng hoặc quý của toàn trường, một nhóm hay một bé.', '<button class="pri" id="dX">Xuất Excel</button>')}
  <div class="tabs"><button data-td="hp" class="${tab === 'hp' ? 'on' : ''}">Học phí từng bé</button><button data-td="dt" class="${tab === 'dt' ? 'on' : ''}">Doanh thu</button></div>${html}`;
  $$('[data-td]').forEach(b => b.onclick = () => { S.tab.td = b.dataset.td; render(true); });
  [['dl', 'lop'], ['dg', 'tdGoi'], ['dm', 'tdMa'], ['dt', 'tdTT'], ['dn', 'tdNay'], ['dk', 'tdKieu'], ['dtu', 'tdTu'], ['dden', 'tdDen'], ['dnh', 'tdNhom']].forEach(([id, k]) => { if ($('#' + id)) $('#' + id).onchange = e => { f[k] = e.target.value; render(true); }; });
  $('#dq').onchange = e => { S.q = e.target.value; render(true); };
  $$('#app tr.click').forEach(tr => tr.onclick = () => showLedger(tr.dataset.ma)); $('#dX').onclick = xuat;
};

/* ============================================================ DỰ TOÁN */
VIEWS['du-toan'] = app => {
  const { hs, paidNow } = calc(); const n = S.f.dtN || 4;
  const L = kyQuy(); const last = L[L.length - 1];
  const start = S.f.dtFrom || (last ? HP.toS(HP.toN(last.cuoi) + 1) : HP.toS(HP.toN(soDuNgay()) + 1));
  const act = hs.filter(h => h.trangThai === 'Đang học');
  const paid = {}; act.forEach(h => paid[h.ma] = paidNow[h.ma] || 0);
  const Q = [];
  for (let i = 0, d = HP.som(HP.toN(start)); i < n; i++, d = HP.som(d, 3)) {
    const [y, m] = HP.ymd(d); const K = { ten: `Quý ${['I', 'II', 'III', 'IV'][Math.floor((m - 1) / 3)]}.${y}`, dau: HP.toS(d), cuoi: HP.toS(HP.eom(d, 2)), id: 'SIM' + i };
    const C = ctxBe(K); C.le = [];
    const q = { K, rows: [] };
    for (const h0 of act) { const h = num(h0.ky) ? h0 : Object.assign({}, h0, { ky: 3 }); const b = HP.billing(C, h, { lichsu: [{ ma: h.ma, den: HP.toS(paid[h.ma]) }], sothu: [], tienan: {}, phatsinh: [], dongphuc: [] }); if (b.O) paid[h.ma] = Math.max(paid[h.ma], b.N);
      if (num(h.ky) === 1 && !b.kyRieng) for (let t = HP.som(d, 1); t <= HP.toN(K.cuoi); t = HP.som(t, 1)) {   // tháng 2, 3 của quý
        const CT = ctxBe(Object.assign(kyThangDefault(t), { id: 'SIMT' })); const x = HP.billing(CT, h, { lichsu: [{ ma: h.ma, den: HP.toS(paid[h.ma]) }] });
        ['banTru', 'ptt', 'hl'].forEach(k => b[k] += x[k]); if (x.O) { b.hp += x.hp; b.O += x.O; paid[h.ma] = Math.max(paid[h.ma], x.N); } }
      q.rows.push({ h, hp: b.hp, bt: b.banTru, ptt: b.ptt + b.hl, bus: b.bus, tong: b.hp + b.banTru + b.ptt + b.hl + b.bus, O: b.O }); }
    Q.push(q);
  }
  const S_ = (q, k) => q.rows.reduce((s, r) => s + r[k], 0);
  const lops = lopList();
  const grand = k => Q.reduce((s, q) => s + S_(q, k), 0);
  app.innerHTML = `${ph('Dự toán khoản thu', 'Ước tính tiền thu theo kỳ đóng của từng bé (bé đóng 12 tháng sẽ nộp dồn vào 1 quý), làm căn cứ lên dự toán.')}
  <div class="bar"><span>Bắt đầu từ</span><input type="date" id="dF" value="${esc(start)}" style="width:auto"><span>Số quý</span><select id="dN" style="width:auto">${optList([1, 2, 3, 4, 6, 8].map(x => [x, x + ' quý' + (x === 4 ? ' (1 năm)' : '')]), n, false)}</select><span class="sp"></span><button id="dX">Xuất Excel chi tiết</button></div>
  <div class="kpis"><div class="kpi blue"><b>${money(grand('tong'))}</b><span>Tổng dự kiến ${n} quý</span></div><div class="kpi"><b>${money(grand('hp'))}</b><span>Học phí</span></div><div class="kpi"><b>${money(grand('bt'))}</b><span>Bán trú</span></div><div class="kpi"><b>${money(grand('ptt'))}</b><span>PTT + học liệu</span></div></div>
  <div class="card"><h2>Theo quý</h2><div class="tbl"><table><thead><tr><th>Quý</th><th class="r">Số bé đóng HP</th><th class="r">Học phí</th><th class="r">Bán trú</th><th class="r">PTT + học liệu</th><th class="r">Xe bus</th><th class="r">Tổng</th></tr></thead><tbody>
  ${Q.map(q => `<tr><td><b>${esc(q.K.ten)}</b><br><small class="muted">${fd(q.K.dau)} – ${fd(q.K.cuoi)}</small></td><td class="r">${q.rows.filter(r => r.O).length}</td><td class="r">${money(S_(q, 'hp'))}</td><td class="r">${money(S_(q, 'bt'))}</td><td class="r">${money(S_(q, 'ptt'))}</td><td class="r">${money(S_(q, 'bus'))}</td><td class="r"><b>${money(S_(q, 'tong'))}</b></td></tr>`).join('')}
  </tbody><tfoot><tr><td>Tổng</td><td></td><td class="r">${money(grand('hp'))}</td><td class="r">${money(grand('bt'))}</td><td class="r">${money(grand('ptt'))}</td><td class="r">${money(grand('bus'))}</td><td class="r">${money(grand('tong'))}</td></tr></tfoot></table></div></div>
  <div class="card"><h2>Theo lớp</h2><div class="tbl"><table><thead><tr><th>Lớp</th><th class="r">Số bé</th>${Q.map(q => `<th class="r">${esc(q.K.ten)}</th>`).join('')}<th class="r">Tổng</th></tr></thead><tbody>
  ${lops.map(lp => { const t = Q.map(q => q.rows.filter(r => r.h.lop === lp).reduce((s, r) => s + r.tong, 0)); return `<tr><td>${esc(lp)}</td><td class="r">${act.filter(h => h.lop === lp).length}</td>${t.map(x => `<td class="r">${money(x)}</td>`).join('')}<td class="r"><b>${money(t.reduce((a, b) => a + b, 0))}</b></td></tr>`; }).join('')}
  </tbody></table></div></div>
  <div class="card"><b>Giả định</b><ul style="margin:6px 0 0;padding-left:20px" class="muted"><li>Chỉ tính ${act.length} bé đang học, giữ nguyên kỳ đóng và ưu đãi đã cài; chưa có bé mới nhập học. Bé chưa đăng ký gói tạm tính theo 3 tháng.</li><li>Bán trú tính đủ ngày T2–T6, chưa trừ ngày nghỉ có phép; chưa có phát sinh, đồng phục.</li><li>${hs.some(h => h.trangThai === 'Đang học' && !h.ngaySinh) ? '<span class="warn">Nhiều bé chưa có ngày sinh nên chưa tính được bé ra trường; bổ sung ngày sinh ở Hồ sơ học sinh để dự toán sát hơn.</span>' : 'Bé ra trường theo ngày sinh (30/6 năm 6 tuổi).'}</li></ul></div>`;
  $('#dF').onchange = e => { S.f.dtFrom = e.target.value; render(true); };
  $('#dN').onchange = e => { S.f.dtN = +e.target.value; render(true); };
  $('#dX').onclick = () => saveFile(`Du_toan_${S.coSo}_${start}.xlsx`, xlsxBlob([['Theo quy', [['Quý', 'Từ', 'Đến', 'Số bé đóng HP', 'Học phí', 'Bán trú', 'PTT + học liệu', 'Xe bus', 'Tổng'], ...Q.map(q => [q.K.ten, fd(q.K.dau), fd(q.K.cuoi), q.rows.filter(r => r.O).length, S_(q, 'hp'), S_(q, 'bt'), S_(q, 'ptt'), S_(q, 'bus'), S_(q, 'tong')])]],
    ['Chi tiet tung be', [['Mã HS', 'Họ tên', 'Lớp', 'Kỳ đóng', ...Q.flatMap(q => [q.K.ten + ' HP', q.K.ten + ' bán trú', q.K.ten + ' PTT+HL', q.K.ten + ' tổng'])], ...act.map((h, i) => [h.ma, h.ten, h.lop, coKyRieng(h) ? tenGoi(h) : num(h.ky) || 'chưa đăng ký', ...Q.flatMap(q => [q.rows[i].hp, q.rows[i].bt, q.rows[i].ptt, q.rows[i].tong])])]]]));
};

/* ============================================================ BIỂU PHÍ NHẬP HỌC (học sinh mới đang tìm hiểu; lưu phiếu, chuyển thành học sinh) */
// k = 3 / 6 / 12, hoặc 'khac' = đóng đến hết ngày T.den
function tinhNhapHoc(T, k) {
  const cf = S.cfg, cs = (cf.coSo || {})[S.coSo] || {}, nh = HP.toN(T.ngay), sinh = HP.toN(T.sinh);
  const [y, m, d] = HP.ymd(nh), [sy, sm, sd] = sinh ? HP.ymd(sinh) : [y, m, d], tuoi = y - sy - (m < sm || (m === sm && d < sd) ? 1 : 0), lon = tuoi >= 5;
  const hienHanh = (lon && num(cs.hpMoi5)) || num(cs.hpMoi), goc = num(T.hp) || hienHanh;
  const h = { ma: 'MOI', ten: T.ten || '', lop: T.lop || '', trangThai: 'Đang học', nhapHoc: T.ngay, ngayCoc: T.coc, ngaySinh: T.sinh || '', hpGoc: goc, dgNgay: lon ? num(cs.dgNgay5) : 0, csMa: 'HIENHANH', ctMa: T.ct || '', ctNhom: T.nhom || [], ctNgoaiLe: true, uuDai: (T.ud || []).map(ma => ({ ma, ...(T.ace && laUDAnhEm(udCua(ma)) ? { ace: T.ace } : {}) })), ...(k === 'khac' ? { ky: 0, dongTu: T.ngay, dongDen: T.den, dongGoi: T.goi || '' } : { ky: k }) };
  const dau = HP.mk(y, m - (m - 1) % 3, 1), C = ctxBe({ ten: '', dau: HP.toS(dau), cuoi: HP.toS(HP.eom(dau, 2)), id: 'MOI' });
  const b = HP.billing(C, h, { lichsu: [], tienan: {}, truoc: { btDays: 0, bus: 0, busThang: 0 } });
  const so = k === 'khac' ? b.O : k, L = HP.uuDaiKhoan(C, h, b.k), T2 = nh - (HP.wd(nh) - 1) - 7;   // thứ Hai của tuần trước tuần nhập học
  const D = [], daTru = [];
  // khoản nộp 1 lần khi nhập học, trừ đúng ưu đãi đặt cho khoản đó
  const them = (khoan, ten, dv) => { const gia = num(cs[khoan]); if (!gia) return; const U = HP.giamKhoan(L, khoan, gia).filter(x => x.giam > 0); daTru.push(...U);
    D.push({ khoan, stt: D.length + 1, ten, dv, sl: 1, gia, tien: gia, giam: U.reduce((s, x) => s + x.giam, 0), ud: U.map(x => x.ten).join(', ') }); };
  them('phiGhiDanh', 'Phí đăng ký (nộp 1 lần duy nhất, không hoàn lại)', 'Lần');
  them('phiCoc', 'Phí đặt cọc (nộp 1 lần duy nhất)', 'Lần');
  them('phiDongPhuc', 'Phí đồ dùng cá nhân, đồng phục cơ bản', 'Set');
  if (T.hocThu !== false) them('phiHocThu', `Phí 1 tuần học trải nghiệm từ ngày ${fd(T2)} đến ${fd(T2 + 5)}`, 'Tuần');
  const n = D.length + 1;
  D.push({ dau: true, stt: n, ten: k === 3 && b.O && b.O < 3 ? `Học phí gói 3 tháng, lần đầu đóng đến hết quý (${b.O} tháng)` : k === 'khac' ? `Học phí đóng ${so} tháng, đến hết ${fd(b.N)}` : `Học phí trọn gói ${k} tháng` }); let s = 1;
  b.namRows.forEach(x => D.push({ stt: `${n}.${s++}`, ten: `${x.k === 'ptt' ? 'Phí phát triển trường' : 'Phí học liệu và hoạt động ngoại khóa'} (không hoàn lại) từ ${fd(Math.max(nh, x.tu))} đến ${fd(x.den)}`, dv: x.nam ? (HP.monthsBetween(x.tu, x.den) === 11 ? 'Năm' : 'Kỳ') : 'Tháng', sl: x.sl, gia: x.gia, tien: x.tien, giam: 0 }));
  // học phí: hiện mức gốc, số tiền ưu đãi và mức sau ưu đãi
  b.hpLines.forEach(l => { const gia = l.day ? num(h.dgNgay) || C.dgNgay : goc, tien = gia * l.qty; D.push({ stt: `${n}.${s++}`, ten: `Học phí từ ${fd(l.tu)} đến ${fd(l.den)}`, dv: l.day ? 'Ngày' : 'Tháng', sl: l.qty, gia, tien, giam: tien - l.amount, con: tien > l.amount ? l.price : 0 }); });
  if (b.banTru) D.push({ stt: n + 1, ten: `Phí dịch vụ bán trú từ ${fd(b.btTu)} đến ${fd(b.btDen)}`, dv: 'Ngày', sl: b.btDays, gia: C.tienAn, tien: b.banTru, giam: 0 });
  // tên ưu đãi in đúng như đã đặt trong Cài đặt
  const p = (cf.chuongTrinh || []).find(c => c.ma === T.ct) || {}, tangKhac = (p.qua || []).filter(q => q.khoan === 'khac' && HP.hopNhom(q, h) && num(q.kyTu) <= b.k).map(q => q.chu);
  const ud = [...daTru.map(x => `${x.ten}: giảm ${money(x.giam)}đ ${x.khoan === 'phiCoc' ? 'phí đặt cọc' : x.khoan === 'phiGhiDanh' ? 'phí đăng ký' : x.khoan === 'phiDongPhuc' ? 'phí đồng phục' : 'phí học trải nghiệm'}`), ...tangKhac].filter(Boolean);
  const coUD = b.udDoan.some(d => d.muc.length), tong = D.reduce((a, x) => a + num(x.tien), 0), giam = D.reduce((a, x) => a + num(x.giam), 0);
  return { k, so, goi: b.k, h, b, goc, hienHanh, lon, ud, udHP: coUD ? b.udDoan : [], tenCT: ud.length || coUD ? p.ten || '' : '', D, L, tong, giam, can: tong - giam };
}
/* 1 ưu đãi chọn thêm có tác dụng gì ở gói k: số tiền giảm thêm, hoặc vì sao không được tính */
function tacDungUD(T, ma, R) {
  const u = (S.cfg.dmUuDai || []).find(x => x.ma === ma); if (!u) return [false, 'không còn trong danh mục'];
  const giam = tinhNhapHoc({ ...T, ud: (T.ud || []).filter(x => x !== ma) }, R.k).can - R.can, m = HP.mucUD(u);
  if (num(u.ky) && num(u.ky) !== R.goi && num(u.ky) !== R.so) return [false, `không tính: chỉ áp dụng khi đóng ${u.ky} tháng, đang xem gói ${R.so} tháng`];
  if (!m.pct && !m.tien) return [false, 'không tính: danh mục chưa nhập mức giảm'];
  if (u.khoan) return giam > 0 ? [true, `giảm ${money(giam)}đ vào ${tenKhoan(u.khoan).toLowerCase()}`] : [false, R.D.some(x => x.khoan === u.khoan) ? `không giảm thêm: ${tenKhoan(u.khoan).toLowerCase()} đã được miễn hết` : `không tính: biểu phí này không có khoản ${tenKhoan(u.khoan).toLowerCase()}`];
  const t = R.b.months[0]; if (!t) return [false, 'không tính: gói này chưa thu học phí'];
  const tran = pct(t.cap);
  if (giam > 0) return [true, `giảm thêm ${money(giam)}đ học phí cả gói${t.chan ? `, đã chạm mức tối đa ${tran}` : ''}`];
  if (giam < 0) return [false, `học phí tăng ${money(-giam)}đ: ưu đãi loại "Đặc biệt" thay cho chính sách hiện hành`];
  if (t.dung.some(r => r.kt === 'con')) return [false, 'không cộng thêm: bé đã có ưu đãi "Học phí còn…"'];
  if (!t.dung.some(r => r.ma === ma)) return [false, `không cộng thêm: chỉ tính tối đa ${t.N} ưu đãi cao nhất, bé đã đủ`];
  return [false, t.chan ? `không giảm thêm: tổng ưu đãi đã chạm mức tối đa ${tran}` : 'không làm đổi học phí'];
}
const giayNhapHoc = (T, R) => inBang(T.nn === 'en', () => toNhapHoc(T, R));
function toNhapHoc(T, R) {
  const { b, D } = R, ds = R.ud.length ? `<ul>${R.ud.map(x => `<li>${esc(chuIn(x))}</li>`).join('')}</ul>` : '';
  return `<div class="paper bp">${dauGiay(nn('BIỂU PHÍ NHẬP HỌC', 'ENROLMENT FEE NOTICE'))}
  <div class="bp-phu">${nn('Nhập học dự kiến ngày', 'Expected start date')}: ${ngayIn(T.ngay)}${b.O ? `<br>${nn(`Học phí ${b.O} tháng từ ngày ${fd(b.J)} tới ngày ${fd(b.N)}`, `Tuition for ${b.O} month${b.O === 1 ? '' : 's'} from ${ngayIn(b.J)} to ${ngayIn(b.N)}`)}` : ''}</div>
  <div class="bp-tin"><div><div>${nn('Tên bé', 'Student')}: <b class="bp-be">${esc(T.ten || '………………………')}</b></div>${T.lop ? `<div>${nn('Lớp', 'Class')}: <b>${esc(chuPhu(T.lop))}</b></div>` : ''}<div>${nn('Học phí cơ bản áp dụng', 'Standard tuition')}: <b>${dongIn(R.goc)}${nn('/tháng', '/month')}</b></div></div><div>${R.udHP.length || ds ? `<b>${nn('Ưu đãi', 'Discounts')}${R.tenCT ? ` (${esc(chuIn(R.tenCT))})` : ''}:</b>${khoiUuDai(R.udHP)}${ds}` : ''}</div></div>
  <div class="bp-dv">${nn('Đơn vị: VNĐ', 'Currency: VND')}</div>
  <table class="bp-b"><tr class="hdr"><td class="c">${nn('STT', 'No.')}</td><td>${nn('Tên các loại phí', 'Description')}</td><td class="c">${nn('Đơn vị', 'Unit')}</td><td class="c">${nn('Số lượng', 'Quantity')}</td><td class="r">${nn('Mức phí', 'Rate')}</td><td class="r">${nn('Thành tiền', 'Amount')}</td><td class="r">${nn('Ưu đãi', 'Discount')}</td><td class="r">${nn('Sau ưu đãi', 'After discount')}</td></tr>
  ${D.map(x => x.dau ? `<tr class="sec"><td class="c">${x.stt}</td><td colspan="7">${esc(chuIn(x.ten))}</td></tr>` : `<tr><td class="c">${x.stt}</td><td>${esc(chuIn(x.ten))}${x.con ? `<br><small>${nn('Sau ưu đãi còn', 'After discount:')} ${dongIn(x.con)}/${chuIn(x.dv).toLowerCase()}</small>` : ''}</td><td class="c">${esc(chuIn(x.dv))}</td><td class="c">${x.sl}</td><td class="r">${tienIn(x.gia)}</td><td class="r">${tienIn(x.tien)}</td><td class="r giam">${x.giam ? '-' + tienIn(x.giam) : '-'}</td><td class="r giam"><b>${tienIn(x.tien - x.giam)}</b></td></tr>`).join('')}
  <tr class="hdr"><td></td><td colspan="4">${nn('TỔNG', 'TOTAL')}</td><td class="r">${tienIn(R.tong)}</td><td class="r">${R.giam ? '-' + tienIn(R.giam) : '-'}</td><td class="r" style="background:#c00000;font-size:15px">${tienIn(R.can)}</td></tr></table>
  ${chanGiay({ tien: R.can, noiDung: noiDungCK(T.ten || 'Tên bé', 'nộp phí nhập học', 'nhập học', norm(T.ten) ? null : { ma: norm(T.tenKH) ? T.tenKH : T.sdt }), ngay: todayS(),
    luuY: nn(`Phụ huynh vui lòng đóng học phí trong <b class="bp-do">05 ngày làm việc</b> kể từ ngày bé nhập học chính thức. Quá thời hạn trên, phí nộp muộn là <b class="bp-do">${money(S.cfg.PhiNopMuon)}đ/ngày</b>.`,
      `Please pay within <b class="bp-do">5 working days</b> of the student's official start date. A late fee of <b class="bp-do">${dongIn(S.cfg.PhiNopMuon)} per day</b> applies after that.`) })}</div>`;
}
/* Phiếu tư vấn đã lưu: cs/{coSo}/tuvan/{id}. Chỉ giữ các ô sale đã nhập, tiền luôn tính lại theo cài đặt hiện tại; `can` là số tiền lúc lưu để đối chiếu. */
const PHIEU_CHU = ['ten', 'lop', 'tenKH', 'sdt', 'ngay', 'coc', 'sinh', 'den', 'ct', 'luc', 'nguoi', 'chu', 'maHS', 'ace', 'nn'];
function sachPhieu(o) {   // chỉ nhận đúng các ô của phiếu (file sale gửi là dữ liệu từ bên ngoài)
  const chu = v => typeof v === 'string' ? v.slice(0, 200) : '', ds = v => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string').slice(0, 30), x = {};
  PHIEU_CHU.forEach(k => { x[k] = chu(o[k]); }); for (const k of ['ngay', 'coc', 'sinh', 'den', 'luc']) if (HP.toS(HP.toN(/^\d{4}-\d{2}-\d{2}$/.test(x[k]) ? x[k] : '')) !== x[k]) x[k] = '';
  return Object.assign(x, { hp: num(o.hp), can: num(o.can), k: o.k === 'khac' && x.den >= x.ngay && x.den ? 'khac' : [3, 6, 12].includes(+o.k) ? +o.k : 12, goi: [3, 6, 12].includes(+o.goi) ? String(+o.goi) : '', hocThu: o.hocThu !== false, nhom: ds(o.nhom), ud: ds(o.ud) });
}
// nguoi, chu = họ tên và tên đăng nhập người lập phiếu, giữ nguyên khi kế toán sửa. Sale chỉ sửa, xóa phiếu của mình (máy chủ cũng chặn); phiếu cũ chưa có chu thì so họ tên
const lapPhieu = cu => cu && (cu.chu || cu.nguoi) ? { chu: cu.chu || '', nguoi: cu.nguoi || '' } : { chu: (window.PHIEN || {}).tenDn || '', nguoi: (window.PHIEN || {}).hoTen || '' };
const phieuCuaToi = x => !SALE || !x || !window.PHIEN || (x.chu ? x.chu === window.PHIEN.tenDn : !x.nguoi || x.nguoi === window.PHIEN.hoTen);
async function luuPhieu() {
  const T = S.tv; if (!String(T.ten || '').trim()) { toast('Nhập tên bé trước khi lưu'); return ''; }
  const id = T._id || `P${Date.now()}${Math.random().toString(36).slice(2, 6)}`, cu = S.tuvan[id] || {};
  if (cu._id && T._goc !== undefined && oDoi(T._goc, cu).length) {   // người khác vừa lưu phiếu này: không ghi đè
    if (await ask('Phiếu vừa được người khác sửa', `<p>Phiếu của <b>${esc(cu.ten)}</b> vừa được người khác lưu lại sau khi bạn mở (tổng cần nộp <b>${money(cu.can)}đ</b>). Phiếu của bạn <b>chưa lưu</b>.</p><p>Mở bản mới nhất rồi sửa tiếp, hoặc bấm Hủy để chép lại phần bạn vừa sửa.</p>`, 'Mở bản mới nhất')) moPhieu(id);
    return '';
  }
  const d = { ...sachPhieu({ ...T, can: tinhNhapHoc(T, T.k).can, luc: todayS(), ...lapPhieu(cu) }), maHS: cu.maHS || '' };
  if (!(await put(`${base()}/tuvan/${id}`, d))) return '';
  T._id = id; T._goc = d; return id;
}
// học sinh đã tạo từ 1 phiếu (kể cả khi phiếu bị nạp lại và mất mã)
const hsTuPhieu = x => x && (hsByMa(x.maHS) || allHS().find(h => h.phieu && h.phieu === x._id));
const tenK = x => x.k === 'khac' ? `${HP.monthsBetween(HP.toN(x.ngay), HP.toN(x.den)) + 1} tháng, đến ${fd(x.den)}` : `${num(x.k)} tháng`;
const moPhieu = id => { const x = clone(S.tuvan[id]); S.tv = Object.assign(x, { _id: id, ctTay: x.ct, _goc: clone(S.tuvan[id]) }); render(true); window.scrollTo(0, 0); };
// mã học sinh kế tiếp theo kiểu mã đang dùng
function maMoi() { let tot = null; for (const h of allHS()) { const m = String(h.ma).match(/^(.*?)(\d+)$/); if (m && (!tot || +m[2] > tot.n)) tot = { d: m[1], n: +m[2], w: m[2].length }; } return tot ? tot.d + String(tot.n + 1).padStart(tot.w, '0') : S.coSo + '001'; }
/* Chuyển phiếu thành học sinh thật: tạo hồ sơ đủ thông tin, mang theo học phí, gói, ưu đãi và các khoản nộp 1 lần.
   Kỳ thu chứa ngày nhập học tự tính đúng số tiền của biểu phí nhập học. */
async function chuyenHS() {
  const T = S.tv, id = await luuPhieu(); if (!id) return; const daChuyen = () => { const da = hsTuPhieu({ ...S.tuvan[id], _id: id }); if (da) toast(`Phiếu này đã chuyển thành ${da.ma} – ${da.ten}`, 5000); return da; }; if (daChuyen()) return;
  const O = [['ma', 'Mã HS', maMoi(), 1], ['ten', 'Họ tên bé', T.ten, 1], ['lop', 'Lớp', T.lop, 1], ['ngaySinh', 'Ngày sinh', T.sinh, 1, 'date'], ['nhapHoc', 'Ngày nhập học chính thức', T.ngay, 1, 'date'], ['ngayCoc', 'Ngày đặt cọc', T.coc, 1, 'date'], ['tenKH', 'Tên phụ huynh (in hóa đơn)', T.tenKH, 1], ['sdt', 'Số điện thoại', T.sdt, 1], ['diaChi', 'Địa chỉ', '', 1], ['email', 'Email', ''], ['cccd', 'MST / CCCD', ''], ['maKH', 'Mã khách hàng MISA', ''], ['ghiChu', 'Ghi chú', '']];
  // đổi ngày mà bé không còn học đủ gói đã chọn thì phải chọn gói khác trước
  const khongDu = (sinh, ngay) => { const x = tinhNhapHoc({ ...T, sinh, ngay, hp: tinhNhapHoc(T, T.k).goc }, T.k).b; return !x.O ? `Theo ngày sinh, bé đã ra trường ${fd(x.G)}, không thu được học phí` : x.thieuGoi ? `Bé tốt nghiệp ${fd(x.G)}, không thu đủ gói ${T.k} tháng. Đóng hộp này, chọn gói khác trên phiếu rồi chuyển lại` : ''; };
  const r = await ask('Chuyển thành học sinh nhập học', `<p>Điền đủ các ô có dấu <b class="warn">*</b>. Gói <b>${tenK(T)}</b>, học phí, ưu đãi và các khoản ghi danh, đặt cọc, đồng phục lấy từ phiếu này, không phải nhập lại.</p><div class="grid">${O.map(([k, l, v, bb, t]) => `<label class="f"><span>${l}${bb ? ' <b class="warn">*</b>' : ''}</span><input data-hf="${k}" ${t ? 'type="date"' : ''} value="${esc(v || '')}"></label>`).join('')}</div><p class="note">Sửa ngày nhập học, ngày đặt cọc hoặc ngày sinh thì tiền tự tính lại theo ngày mới.</p>`, 'Tạo hồ sơ học sinh',
    b => Object.fromEntries([...b.querySelectorAll('[data-hf]')].map(e => [e.dataset.hf, e.value.trim()])),
    b => { const v = k => b.querySelector(`[data-hf=${k}]`).value.trim(), thieu = O.filter(x => x[3] && !v(x[0])).map(x => x[1]); return thieu.length ? 'Còn thiếu: ' + thieu.join(', ') : thieuNgay({ ngaySinh: v('ngaySinh'), nhapHoc: v('nhapHoc') }) || (hsByMa(v('ma')) ? 'Mã HS đã tồn tại' : T.k === 'khac' && v('nhapHoc') > T.den ? `Ngày nhập học sau ngày đóng đến (${fd(T.den)})` : '') || khongDu(v('ngaySinh'), v('nhapHoc')); });
  if (!r || daChuyen()) return;
  const cu = tinhNhapHoc(T, T.k), ct = (S.cfg.chuongTrinh || []).find(p => p.ma === T.ct); let ngoaiLe = false, boCT = {};
  if (ct && !HP.ctConHan(ct, HP.toN(r.ngayCoc))) {   // sửa ngày cọc ra ngoài chương trình: trường quyết định
    const v = await ask('Ngày đặt cọc ngoài chương trình', `<p>Ngày đặt cọc <b>${fd(r.ngayCoc)}</b> nằm ngoài thời gian của chương trình <b>${esc(ct.ten)}</b> (${ct.tu ? 'từ ' + fd(ct.tu) : ''}${ct.den ? ' đến ' + fd(ct.den) : ''}).</p><label style="display:block;margin:8px 0"><input type="radio" name="ctX" value="bo" style="width:auto;min-height:0" checked> Bỏ chương trình, tính lại tiền</label><label style="display:block;margin:8px 0"><input type="radio" name="ctX" value="giu" style="width:auto;min-height:0"> Giữ chương trình: ngoại lệ đã được duyệt</label>`, 'Tiếp tục', b => b.querySelector('[name=ctX]:checked').value);
    if (!v) return; if (v === 'giu') ngoaiLe = true; else boCT = { ct: '', ctTay: '', nhom: [] };
  }
  const T1 = { ...T, ...boCT, ten: r.ten, lop: r.lop, sinh: r.ngaySinh, ngay: r.nhapHoc, coc: r.ngayCoc, hp: cu.goc }, R = tinhNhapHoc(T1, T.k), dm = ma => (S.cfg.dmUuDai || []).find(x => x.ma === ma) || {};
  const h = { ...r, trangThai: 'Đang học', hpGoc: R.goc, ...(T.k === 'khac' ? { ky: 0, dongTu: r.nhapHoc, dongDen: T.den, dongGoi: T.goi || '' } : { ky: T.k }), dgNgay: num(R.h.dgNgay), ...(T.nn === 'en' ? { nn: 'en' } : {}), csMa: 'HIENHANH', ctMa: T1.ct || '', ctNhom: clone(T1.nhom || []), ...(ngoaiLe ? { ctNgoaiLe: true } : {}), qdKhac: [], phieu: id,
    uuDai: (T.ud || []).filter(ma => dm(ma).ma && !dm(ma).khoan).map(ma => ({ ma, gd: '', ky: '', kt: '', pct: '', tien: '', tu: '', den: '', note: 'Chọn khi tư vấn nhập học', ...(T.ace && laUDAnhEm(dm(ma)) ? { ace: T.ace } : {}), qd: '', ngayKy: '', duyet: '' })),
    tienCoc: R.D.filter(x => x.khoan === 'phiCoc').reduce((s, x) => s + num(x.tien) - num(x.giam), 0),
    phiNH: R.D.filter(x => x.khoan).map(x => ({ khoan: x.khoan, ten: x.ten, dv: x.dv, gia: x.tien, giam: x.giam, ud: x.ud })) };
  if (R.hienHanh && R.hienHanh !== R.goc) h.canKiemTra = `Học phí theo phiếu ${money(R.goc)}đ, mức hiện hành của tuổi bé là ${money(R.hienHanh)}đ`;
  if (!(await put(`${base()}/hs/${safe(h.ma)}`, h))) return;
  await put(`${base()}/tuvan/${id}`, { ...sachPhieu({ ...T1, tenKH: r.tenKH, sdt: r.sdt, hp: T.hp, can: R.can, luc: todayS(), ...lapPhieu(S.tuvan[id]) }), maHS: h.ma });
  S.sel = h.ma; S.draft = null; S.bpSel = h.ma; S.tv = {}; inval();
  const { per } = calc(), K = kyList().find(k => num(((per[k._id] || {})[h.ma] || {}).phaiNop)), v = K && per[K._id][h.ma];
  if (K) S.ky = K._id;
  const lech = K && Math.abs(num(v.phaiNop) - R.can) >= 1, doi = Math.abs(R.can - cu.can) >= 1;
  render(true);
  if (await ask('Đã tạo hồ sơ ' + h.ten, `<p>Mã <b>${esc(h.ma)}</b>, gói ${tenK(T1)}. ${K ? `Công nợ đã ghi vào <b>${esc(K.ten)}</b>: phải nộp <b>${money(v.phaiNop)}đ</b>${lech ? `, <span class="warn">khác biểu phí nhập học ${money(R.can)}đ, hãy mở biểu phí để kiểm tra</span>` : doi ? '' : ', đúng bằng biểu phí nhập học'}.` : `<span class="warn">Chưa có kỳ thu chứa ngày nhập học ${fd(h.nhapHoc)}.</span> Khi tạo kỳ thu đó, ${money(R.can)}đ của biểu phí nhập học tự vào công nợ của bé.`}</p>${doi ? `<p class="warn"><b>Phiếu đã lưu ${money(cu.can)}đ, theo thông tin mới là ${money(R.can)}đ. Cần gửi lại biểu phí cho phụ huynh.</b></p>` : ''}${h.canKiemTra ? `<p class="warn">${esc(h.canKiemTra)}. Kiểm tra lại ở trang Học phí & ưu đãi từng bé.</p>` : ''}`, K ? 'Mở biểu phí của bé' : 'Đến trang tạo kỳ thu')) location.hash = K ? 'bieu-phi' : 'ky-thu';
}
/* File cài đặt cho sale: chỉ có mức phí, ưu đãi và phần in trên biểu phí. Không có học sinh, công nợ, mã MISA. */
function cfgChoSale(kemKy) {
  const c = S.cfg, o = {}; for (const k of ['NamHoc', 'LamTron', 'MocHSCu', 'PTT_Cu', 'HL_Cu', 'PTT_Thang', 'HL_Thang', 'PTT_ThangCu', 'HL_ThangCu', 'PhiNopMuon', 'PhiThe', 'chinhSach', 'dmUuDai', 'chuongTrinh', 'ngayLe', 'Logo', 'tuDien', ...(kemKy ? ['NguoiLap', 'ChuKy'] : [])]) if (c[k] !== undefined) o[k] = clone(c[k]);
  for (const k of ['chinhSach', 'dmUuDai', 'chuongTrinh']) (o[k] || []).forEach(x => { delete x.note; });
  o.coSo = { [S.coSo]: clone((c.coSo || {})[S.coSo] || {}) }; return o;
}
async function chiaSale() {
  const tinh = !!window.BAN_THU, link = tinh ? new URL('sale.html', location.href.split('#')[0]).href : location.origin;
  ask.after = b => { const o = k => b.querySelector(k);
    if (o('#slChep')) o('#slChep').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('Đã chép đường dẫn'); } catch (e) { o('#slLink').select(); } };
    if (o('#slFile')) o('#slFile').onclick = () => saveFile(`Cai_dat_cho_sale_${S.coSo}.json`, new Blob([JSON.stringify({ loai: 'hocphi-cai-dat-sale', coSo: S.coSo, luc: todayS(), cfg: cfgChoSale(o('#slKy').checked) })])); };
  await ask('Chia sẻ biểu phí nhập học cho sale', tinh ? `<p>Sale dùng một trang riêng, <b>chỉ có Biểu phí nhập học</b>, không thấy học sinh, công nợ hay thu tiền.</p>
    <p><b>1. Gửi sale đường dẫn này</b></p><div class="bar"><input id="slLink" readonly value="${esc(link)}" style="flex:1"><button type="button" id="slChep">Chép</button></div>
    <p><b>2. Gửi kèm file cài đặt</b> (qua Zalo hoặc email). Sale mở đường dẫn, bấm "Nạp file cài đặt", chọn file này là dùng được.</p>
    <label style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><input type="checkbox" id="slKy"> Kèm tên và ảnh chữ ký người lập biểu</label><div class="bar"><button type="button" class="pri" id="slFile">Tải file cài đặt cơ sở ${esc(S.coSo)}</button></div>
    <p class="note">File có mức phí, ưu đãi, logo, số tài khoản nhận tiền; không có dữ liệu học sinh. Khi đổi phí hoặc ưu đãi, tải và gửi lại file mới. Phiếu sale lưu nằm trên máy của sale: sale bấm "Gửi phiếu cho kế toán", bạn bấm "Nạp phiếu từ sale" ở trang này.</p>`
    : '<p>Mỗi sale dùng một tài khoản vai trò <b>Tuyển sinh</b>, chủ trường tạo ở trang <b>Tài khoản</b> trong menu. Tài khoản này chỉ thấy trang Biểu phí nhập học, không xem được học sinh, công nợ. Phiếu sale lưu sẽ hiện ngay ở trang này của bạn.</p>', '');
}
async function napPhieu(f) {
  try {
    let j; try { j = JSON.parse(await f.text()); } catch (e) { throw new Error('file không đọc được'); }
    if (!j || j.loai !== 'hocphi-phieu-sale' || typeof j.docs !== 'object' || !j.docs) throw new Error('đây không phải file phiếu của sale');
    if (j.coSo !== S.coSo) throw new Error(`file này của cơ sở ${String(j.coSo).slice(0, 5)}, đang mở cơ sở ${S.coSo}`);
    let n = 0, bo = 0, giong = 0; const khac = []; for (const [id, x] of Object.entries(j.docs)) { if (!/^P[0-9a-z]{5,40}$/.test(id) || !x || typeof x !== 'object') continue; const s = sachPhieu(x); if (!s.ten || !s.ngay) continue; const cu = S.tuvan[id]; if (hsTuPhieu({ ...cu, _id: id }) || (cu || {}).maHS) { bo++; continue; }
      if (cu) { const bo2 = o => ({ ...sachPhieu(o), luc: '', nguoi: '', chu: '', maHS: '' }); if (!oDoi(bo2(cu), bo2(s)).length) giong++; else khac.push([id, s, cu]); continue; }
      if (await put(`${base()}/tuvan/${id}`, { ...s, maHS: '' })) n++; }
    if (khac.length) {   // phiếu đã có trên phần mềm mà nội dung khác: người dùng chọn, mặc định giữ bản đang có
      const lay = await ask('Phiếu đã có, nội dung khác', `<p>${khac.length} phiếu trong file khác bản đang có trên phần mềm. Tích vào phiếu muốn <b>thay bằng bản trong file</b>, không tích thì giữ bản đang có.</p><div class="tbl"><table><thead><tr><th>Lấy bản trong file</th><th>Bé</th><th class="r">Đang có</th><th class="r">Trong file</th></tr></thead><tbody>${khac.map(([, a, b], i) => `<tr><td><input type="checkbox" data-np="${i}"></td><td>${esc(b.ten)}</td><td class="r">${money(b.can)}đ<br><small>lưu ${fd(b.luc)}</small></td><td class="r">${money(a.can)}đ<br><small>lưu ${fd(a.luc)}</small></td></tr>`).join('')}</tbody></table></div>`, 'Xong', b => [...b.querySelectorAll('[data-np]:checked')].map(e => +e.dataset.np));
      for (const i of lay || []) if (await put(`${base()}/tuvan/${khac[i][0]}`, { ...khac[i][1], ...lapPhieu(khac[i][2]), maHS: '' })) { n++; khac[i].xong = true; }
    }
    const giu = khac.filter(x => !x.xong).length + giong;
    toast(`Đã nạp ${n} phiếu${giu ? `, giữ nguyên ${giu} phiếu đã có` : ''}${bo ? `, bỏ qua ${bo} phiếu đã thành học sinh` : ''}`, 5000);
  } catch (e) { toast('Không nạp được: ' + e.message, 6000); }
}
/* ============================================================ TÀI KHOẢN (chỉ có trên máy chủ, chỉ chủ trường) */
const VAI_TRO = [['ke_toan', 'Kế toán', 'Mọi việc hằng ngày; không sửa Cài đặt, không mở lại kỳ đã chốt'], ['tuyen_sinh', 'Tuyển sinh (sale)', 'Chỉ trang Biểu phí nhập học'], ['quan_ly', 'Quản lý cơ sở', 'Xem tất cả, chỉ nhập Sổ tiền ăn'], ['chu_truong', 'Chủ trường', 'Mọi việc, kể cả quản lý tài khoản']];
async function lamTk(b) { try { const r = await window.GOI_TAI_KHOAN(b); S.tk = (await window.GOI_TAI_KHOAN()).ds; render(true); return r; } catch (e) { toast('Chưa làm được: ' + e.message, 7000); return null; } }
const hienMk = (tenDn, mk) => ask('Mật khẩu tạm', `<p>Tên đăng nhập: <b>${esc(tenDn)}</b></p><p>Mật khẩu tạm: <b id="tkMk" style="font-size:20px;user-select:all">${esc(mk)}</b></p><p class="note">Chỉ hiện một lần, hãy chép lại rồi đưa cho người dùng. Địa chỉ đăng nhập: ${esc(location.origin)}. Đăng nhập xong thì bấm "Đổi mật khẩu" ở cuối menu.</p>`, '');
const formTk = (n, moi) => ask(moi ? 'Tạo tài khoản' : `Sửa tài khoản ${n.tenDn}`, `<div class="grid">${moi ? '<label class="f"><span>Tên đăng nhập (chữ thường không dấu, số)</span><input id="tkTen" autocomplete="off" autocapitalize="none" placeholder="vd: ketoan1"></label>' : ''}<label class="f"><span>Họ tên</span><input id="tkHo" autocomplete="off" value="${esc(n.hoTen || '')}"></label></div>
  <p style="margin:14px 0 4px"><b>Vai trò</b></p>${VAI_TRO.map(([k, t, m]) => `<label style="display:block;margin:6px 0"><input type="radio" style="width:auto;min-height:0;margin:0 4px 0 0" name="tkVai" value="${k}" ${k === n.vaiTro ? 'checked' : ''}> <b>${t}</b> <span class="muted">– ${m}</span></label>`).join('')}
  <p style="margin:14px 0 4px"><b>Cơ sở được dùng</b></p>${window.PHIEN.coSo.map(c => `<label style="margin-right:16px"><input type="checkbox" data-tkcs="${c}" ${n.coSo.includes(c) ? 'checked' : ''}> ${c}</label>`).join('')}`, moi ? 'Tạo tài khoản' : 'Lưu',
  b => ({ tenDn: moi ? b.querySelector('#tkTen').value.trim().toLowerCase() : n.tenDn, hoTen: b.querySelector('#tkHo').value.trim(), vaiTro: (b.querySelector('[name=tkVai]:checked') || {}).value, coSo: [...b.querySelectorAll('[data-tkcs]:checked')].map(e => e.dataset.tkcs) }),
  b => { const t = moi ? b.querySelector('#tkTen').value.trim().toLowerCase() : n.tenDn; return !/^[a-z0-9._-]{3,40}$/.test(t) ? 'Tên đăng nhập từ 3 đến 40 ký tự: chữ thường không dấu, số, dấu . _ -' : moi && (S.tk || []).some(x => x.tenDn === t) ? 'Tên đăng nhập này đã có' : !b.querySelector('#tkHo').value.trim() ? 'Chưa nhập họ tên' : !b.querySelector('[name=tkVai]:checked') ? 'Chưa chọn vai trò' : !b.querySelector('[data-tkcs]:checked') ? 'Chọn ít nhất 1 cơ sở' : ''; });
if (LA_CHU) VIEWS['tai-khoan'] = app => {
  if (!S.tk) { app.innerHTML = ph('Tài khoản', 'Đang tải…'); window.GOI_TAI_KHOAN().then(r => { S.tk = r.ds; if (route() === 'tai-khoan') render(true); }, e => { app.innerHTML = ph('Tài khoản') + empty('Chưa tải được danh sách', esc(e.message)); }); return; }
  app.innerHTML = `${ph('Tài khoản', 'Mỗi người một tài khoản, để nhật ký ghi đúng ai đã sửa.', '<button class="pri" id="tkMoi">Tạo tài khoản</button>')}
  <div class="card scroll"><table class="tbl"><thead><tr><th>Tên đăng nhập</th><th>Họ tên</th><th>Vai trò</th><th>Cơ sở</th><th>Tình trạng</th><th></th></tr></thead><tbody>${S.tk.map(n => `<tr><td><b>${esc(n.tenDn)}</b></td><td>${esc(n.hoTen)}</td><td>${esc((VAI_TRO.find(v => v[0] === n.vaiTro) || [])[1] || n.vaiTro)}</td><td>${esc(n.coSo.join(', '))}</td><td>${n.khoa ? '<span class="warn">Đã khóa</span>' : 'Đang dùng'}</td><td>${n.tenDn === window.PHIEN.tenDn ? '<span class="muted">tài khoản của bạn</span>' : `<button class="link" data-tk-sua="${esc(n.tenDn)}">Sửa</button> <button class="link" data-tk-mk="${esc(n.tenDn)}">Cấp lại mật khẩu</button> <button class="link" data-tk-khoa="${esc(n.tenDn)}">${n.khoa ? 'Mở khóa' : 'Khóa'}</button>`}</td></tr>`).join('')}</tbody></table></div>
  <p class="note">Người nghỉ việc thì bấm Khóa: họ bị đăng xuất ngay, các việc đã làm vẫn còn trong nhật ký.</p>`;
  const tim = t => S.tk.find(n => n.tenDn === t), gan = (k, f) => $$(`[data-tk-${k}]`).forEach(b => b.onclick = () => f(tim(b.getAttribute('data-tk-' + k))));
  $('#tkMoi').onclick = async () => { const v = await formTk({ vaiTro: '', coSo: window.PHIEN.coSo.length === 1 ? window.PHIEN.coSo : [] }, true); if (!v) return; const r = await lamTk({ viec: 'tao', ...v }); if (r) hienMk(v.tenDn, r.matKhau); };
  gan('sua', async n => { const v = await formTk(n, false); if (v && await lamTk({ viec: 'sua', ...v })) toast('Đã lưu. Người này cần đăng nhập lại'); });
  gan('mk', async n => { if (!await ask('Cấp lại mật khẩu', `<p>Mật khẩu hiện tại của <b>${esc(n.hoTen)}</b> sẽ hết hiệu lực ngay và người này bị đăng xuất.</p>`, 'Cấp lại')) return; const r = await lamTk({ viec: 'mat-khau', tenDn: n.tenDn }); if (r) hienMk(n.tenDn, r.matKhau); });
  gan('khoa', async n => { if (n.khoa || await ask('Khóa tài khoản', `<p><b>${esc(n.hoTen)}</b> sẽ bị đăng xuất ngay và không đăng nhập được nữa. Mở khóa lại lúc nào cũng được.</p>`, 'Khóa')) lamTk({ viec: n.khoa ? 'mo-khoa' : 'khoa', tenDn: n.tenDn }); });
};
VIEWS['tu-van'] = app => {
  const cf = S.cfg, T = S.tv; if (!T.ngay) { T.ngay = todayS(); } if (!T.coc) T.coc = todayS();
  // chương trình đang chạy tại ngày đặt cọc; nhiều chương trình thì lấy cái mới nhất, chọn lại được
  const con = (cf.chuongTrinh || []).filter(p => HP.ctConHan(p, HP.toN(T.coc))).sort((a, b) => String(b.tu || '').localeCompare(String(a.tu || '')));
  if (T.ctTay === undefined || (T.ctTay && !con.some(p => p.ma === T.ctTay))) T.ctTay = undefined; T.ct = T.ctTay !== undefined ? T.ctTay : (con[0] || {}).ma || '';
  const p = con.find(x => x.ma === T.ct), nhom = [...new Set([...((p || {}).items || []), ...((p || {}).qua || [])].map(i => i.nhom).filter(Boolean))];
  T.nhom = (T.nhom || []).filter(x => nhom.includes(x)); if (T.den && T.den < T.ngay) T.den = ''; if (T.k === 'khac' && !T.den) T.k = 0; T.k = T.k || 12;
  const R0 = [3, 6, 12, ...(T.den ? ['khac'] : [])].map(k => tinhNhapHoc(T, k)), R = R0.filter(x => !x.b.thieuGoi), bo = R0.filter(x => x.b.thieuGoi); if (!R.some(x => x.k === T.k)) T.k = R.filter(x => x.k !== 'khac').pop().k;   // bé tốt nghiệp không thu đủ gói thì bỏ gói đó
  const ch = R.find(x => x.k === T.k), cs = (cf.coSo || {})[S.coSo] || {}, tenMuc = u => `${u.ten} (${u.khoan ? tenKhoan(u.khoan) + ': ' : ''}${HP.chuMuc({ ...HP.mucUD(u), khoan: u.khoan })}${num(u.ky) ? `, đóng ${u.ky} tháng` : ''})`;
  thieuAnh.clear(); const giay = giayNhapHoc(T, ch), thieu = [...thieuAnh];
  const con2 = (cf.dmUuDai || []).filter(u => u.ma && !(T.ud || []).includes(u.ma)), P = Object.values(S.tuvan).sort((a, b) => String(b._id).localeCompare(String(a._id))), mo = T._id && S.tuvan[T._id], daCo = mo && hsTuPhieu(mo), khoaSua = !mo || !SALE ? '' : mo.maHS ? 'Phiếu đã thành học sinh, không sửa được' : phieuCuaToi(mo) ? '' : `Phiếu do ${mo.nguoi || mo.chu} lập, chỉ xem được`, raRoi = !ch.b.O;
  app.innerHTML = `${ph('Biểu phí nhập học cho phụ huynh mới', 'Nhập tên bé và ngày nhập học dự kiến. Học phí, chương trình ưu đãi và chính sách tự lấy theo cài đặt hiện hành.', SALE ? '' : '<button id="tvSale">Chia sẻ cho sale</button>')}
  <div class="card"><div class="grid">
    <label class="f"><span>Tên bé</span><input id="tvTen" value="${esc(T.ten || '')}"></label>
    <label class="f"><span>Ngày nhập học dự kiến</span><input type="date" id="tvN" value="${esc(T.ngay)}"></label>
    <label class="f"><span>Lớp (không bắt buộc)</span><input id="tvL" value="${esc(T.lop || '')}"></label>
    <label class="f"><span>Ngày sinh (để tính ngày ra trường)</span><input type="date" id="tvS" value="${esc(T.sinh || '')}"></label>
    <label class="f"><span>Tên phụ huynh</span><input id="tvPH" value="${esc(T.tenKH || '')}"></label>
    <label class="f"><span>Số điện thoại</span><input id="tvSDT" value="${esc(T.sdt || '')}"></label>
    <label class="f"><span>Ngày đặt cọc dự kiến (xét chương trình ưu đãi)</span><input type="date" id="tvD" value="${esc(T.coc)}"></label>
    <label class="f"><span>Học phí cơ bản/tháng (sửa nếu khác)</span><input class="n" id="tvB" value="${money(ch.goc)}"></label>
  </div><label style="display:inline-flex;gap:6px;align-items:center;margin-top:10px"><input type="checkbox" id="tvH" ${T.hocThu !== false ? 'checked' : ''}> Có tuần học trải nghiệm</label>
  ${num(cs.hpMoi) ? '' : '<p class="warn">Chưa có "Học phí cơ bản hiện hành cho HS mới" trong Cài đặt.</p>'}</div>
  <div class="card"><h2>Ưu đãi</h2><div class="grid"><label class="f"><span>Chương trình ưu đãi đang chạy</span><select id="tvP">${optList([['', 'Không áp dụng'], ...con.map(c => [c.ma, c.ten])], T.ct, false)}</select></label>
    <label class="f"><span>Ưu đãi khác của bé, lấy từ danh mục</span><select id="tvU"><option value="">+ Chọn thêm ưu đãi…</option>${con2.map(u => `<option value="${esc(u.ma)}">${esc(tenMuc(u))}</option>`).join('')}</select></label></div>
  ${nhom.length ? `<div class="bar"><b>Diện ưu đãi:</b>${nhom.map(x => `<label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" data-tn="${esc(x)}" ${T.nhom.includes(x) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</div>` : ''}
  ${(T.ud || []).length ? `<ul class="ud-chon">${T.ud.map(ma => { const u = (cf.dmUuDai || []).find(x => x.ma === ma), [ok, chu] = tacDungUD(T, ma, ch); return `<li><b>${esc(u ? tenMuc(u) : ma)}</b><span class="${ok ? 'ok' : 'warn'}">Gói ${ch.so} tháng: ${esc(chu)}</span><button class="link" data-tux="${esc(ma)}" aria-label="Bỏ ưu đãi">✕ Bỏ</button></li>`; }).join('')}</ul>` : '<p class="note">Chưa chọn thêm ưu đãi nào.</p>'}${!SALE && (T.ud || []).some(ma => laUDAnhEm(udCua(ma))) ? `<div class="grid"><label class="f"><span>Anh/chị/em đi kèm (ưu đãi hết khi bạn này ra trường)</span>${oAnhEm({ ma: '', sdt: T.sdt }, T.ace, 'id="tvA"')}</label></div>` : ''}</div>
  ${bo.length ? `<p class="warn">Bé tốt nghiệp ${fd(bo[0].b.G)}, không thu đủ gói ${bo.map(x => x.k).join(', ')} tháng nên không tính các gói này. Muốn đóng 1 lần đến ngày ra trường thì bấm "Kỳ khác…".</p>` : ''}
  <div class="kpis">${R.map(x => `<button type="button" class="kpi ${x.k === T.k ? 'blue' : ''}" data-tk="${x.k}" style="text-align:left;cursor:pointer;display:block"><b>${money(x.can)}</b><span>Đóng ${x.so} tháng · học phí đến ${fd(x.b.N)}${x.giam ? ` · đã giảm ${money(x.giam)}` : ''}</span></button>`).join('')}</div>
  <div class="bar"><div class="tabs" style="margin:0">${R.map(x => `<button data-tk="${x.k}" class="${x.k === T.k ? 'on' : ''}">${x.k === 'khac' ? `${x.so} tháng, đến ${fd(x.b.N)}` : `Gói ${x.k} tháng`}</button>`).join('')}<button id="tvKhac">${T.den ? 'Đổi kỳ khác' : 'Kỳ khác…'}</button></div><span class="sp"></span>${nutNN(T.nn)}<button id="tvLuu" ${khoaSua ? `disabled title="${esc(khoaSua)}"` : ''}>${T._id ? 'Lưu lại phiếu' : 'Lưu phiếu'}</button>${SALE ? '' : `<button id="tvHS" ${daCo || raRoi ? 'disabled' : ''}>${daCo ? 'Đã là học sinh ' + esc(daCo.ma) : 'Chuyển thành học sinh'}</button>`}<button id="tvP1" ${raRoi ? 'disabled' : ''}>Tải PDF gói ${ch.so} tháng</button><button class="pri" id="tvP3" ${raRoi ? 'disabled' : ''}>Tải PDF cả ${R.length} gói</button></div>${khoaSua ? `<p class="note" id="tvKhoa">${esc(khoaSua)}. Cần phiếu riêng thì bấm "Làm phiếu mới".</p>` : ''}<div id="tvProg" class="muted"></div>
  ${T._id ? `<p class="note">Đang mở phiếu đã lưu của <b>${esc((mo || T).ten)}</b>. <button class="link" id="tvMoi">Làm phiếu mới</button>${mo && !daCo && num(mo.can) && T.k === mo.k && num(mo.can) !== ch.can ? `<span class="warn"> Lúc lưu là ${money(mo.can)}đ, nay là ${money(ch.can)}đ (đã sửa phiếu hoặc cài đặt).</span>` : ''}</p>` : ''}
  ${raRoi ? `<div class="card warn" id="tvRa"><b>${ch.b.G && ch.b.G < HP.toN(T.ngay) ? `Theo ngày sinh, bé đã ra trường ${fd(ch.b.G)}` : 'Không tính được học phí với các ngày này'}.</b> Kiểm tra lại ngày sinh, ngày nhập học, hoặc bấm "Kỳ khác…" nếu bé học thêm.</div>` : ''}${nhacDich(thieu)}${nutLogo()}<div class="scroll">${giay}</div>
  <div class="card" style="margin-top:20px"><h2>Phiếu đã lưu (${P.length})</h2><div class="bar">${SALE ? (window.BAN_SALE ? `<button class="pri" id="tvGui" ${P.length ? '' : 'disabled'}>Gửi phiếu cho kế toán (tải file)</button>` : '') : window.BAN_THU ? '<label class="nut">Nạp phiếu từ sale<input type="file" id="tvNap" accept=".json,application/json" hidden></label>' : ''}</div>
  <div class="tbl"><table><thead><tr><th>Bé</th><th>Phụ huynh</th><th>Nhập học</th><th>Gói</th><th class="r">Tổng cần nộp</th><th>Ngày lưu</th><th>Tình trạng</th><th></th></tr></thead><tbody>${P.map(x => { const b = hsTuPhieu(x), xong = b || (SALE && x.maHS); return `<tr><td><b>${esc(x.ten)}</b></td><td>${esc(x.tenKH)} ${esc(x.sdt)}</td><td>${fd(x.ngay)}</td><td>${tenK(x)}</td><td class="r">${money(x.can)}</td><td>${fd(x.luc)}${x.nguoi ? ' · ' + esc(x.nguoi) : ''}</td><td>${xong ? `<span class="badge g">đã nhập học${b ? ': ' + esc(b.ma) : ''}</span>` : '<span class="badge y">đang tư vấn</span>'}</td><td><button class="link" data-pm="${esc(x._id)}">Mở</button>${SALE && (x.maHS || !phieuCuaToi(x)) ? '' : `<button class="link" data-px="${esc(x._id)}">Xóa</button>`}</td></tr>`; }).join('') || '<tr><td colspan="8" class="muted">Chưa có phiếu nào. Bấm "Lưu phiếu" để giữ lại biểu phí đang làm.</td></tr>'}</tbody></table></div></div>`;
  const up = (k, v) => { T[k] = v; render(true); bamHo(); }; bindLogo();
  $('#tvTen').onchange = e => up('ten', e.target.value.trim()); $('#tvL').onchange = e => up('lop', e.target.value.trim());
  $('#tvPH').onchange = e => { T.tenKH = e.target.value.trim(); }; $('#tvSDT').onchange = e => { T.sdt = e.target.value.trim(); };
  $('#tvN').onchange = e => { if (e.target.value) up('ngay', e.target.value); }; $('#tvD').onchange = e => up('coc', e.target.value); $('#tvS').onchange = e => up('sinh', e.target.value);
  $('#tvP').onchange = e => up('ctTay', e.target.value); $('#tvB').onchange = e => { const v = num(e.target.value); up('hp', v === ch.hienHanh ? 0 : v); }; $('#tvH').onchange = e => up('hocThu', e.target.checked);
  $('#tvU').onchange = e => { if (e.target.value) up('ud', [...(T.ud || []), e.target.value]); }; $$('[data-tux]').forEach(b => b.onclick = () => up('ud', T.ud.filter(x => x !== b.dataset.tux)));
  $$('[data-nn]').forEach(b => b.onclick = () => up('nn', b.dataset.nn)); if ($('#dichTen')) $('#dichTen').onclick = async () => { if (await nhapDich(thieu)) render(true); };
  if ($('#tvA')) $('#tvA').onchange = e => up('ace', e.target.value);
  $$('[data-tn]').forEach(c => c.onchange = () => up('nhom', $$('[data-tn]').filter(x => x.checked).map(x => x.dataset.tn)));
  $$('[data-tk]').forEach(b => b.onclick = () => up('k', +b.dataset.tk || 'khac'));
  $('#tvKhac').onclick = async () => { const r = await chonKyRieng({ ten: T.ten, ngaySinh: T.sinh, dongDen: T.den, dongGoi: T.goi }, HP.toN(T.ngay)); if (r) { T.den = r.dongDen; T.goi = r.dongGoi; up('k', 'khac'); } };
  $('#tvLuu').onclick = async () => { if (await luuPhieu()) { toast('Đã lưu phiếu, xem ở bảng "Phiếu đã lưu" cuối trang'); render(true); } };
  if ($('#tvHS')) $('#tvHS').onclick = chuyenHS; if ($('#tvSale')) $('#tvSale').onclick = chiaSale; if ($('#tvMoi')) $('#tvMoi').onclick = () => { S.tv = {}; render(true); };
  if ($('#tvNap')) $('#tvNap').onchange = async e => { if (e.target.files[0]) await napPhieu(e.target.files[0]); render(true); };
  if ($('#tvGui')) $('#tvGui').onclick = () => saveFile(`Phieu_nhap_hoc_${S.coSo}_${todayS()}.json`, new Blob([JSON.stringify({ loai: 'hocphi-phieu-sale', coSo: S.coSo, luc: todayS(), docs: Object.fromEntries(P.map(x => [x._id, sachPhieu(x)])) })]));
  $$('[data-pm]').forEach(b => b.onclick = () => moPhieu(b.dataset.pm));
  $$('[data-px]').forEach(b => b.onclick = async () => { const x = S.tuvan[b.dataset.px]; if (x && await ask('Xóa phiếu của ' + x.ten, '<p>Xóa phiếu tư vấn này? Hồ sơ học sinh (nếu đã chuyển) vẫn giữ nguyên.</p>', 'Xóa')) { await del(`${base()}/tuvan/${x._id}`); if (T._id === x._id) delete T._id; render(true); } });
  const pdf = async L => { if (!dl) return toast('Trang này chưa tải file được ở chế độ xem hiện tại'); thieuAnh.clear(); L.forEach(x => giayNhapHoc(T, x)); if (thieuAnh.size && duocDich() && !(await nhapDich([...thieuAnh], 'Lưu và tải PDF'))) return; try { await saveFile(`Bieu phi nhap hoc be ${boDau(T.ten) || 'moi'} ${L.map(x => x.so + 'T').join(' ')}.pdf`, await vePdf(L.map(x => giayNhapHoc(T, x)), $('#tvProg'))); } catch (e) { toast('Không tạo được PDF: ' + e.message, 5000); } };
  $('#tvP1').onclick = () => pdf([ch]); $('#tvP3').onclick = () => pdf(R);
};

/* ============================================================ khởi động */
render();
(async () => {
  try { db = await window.claude?.use?.('db'); } catch (e) { db = null; }
  try { dl = await window.claude?.use?.('downloads'); } catch (e) { dl = null; }
  if (!db) { S.noDb = true; render(); return; }
  subscribe();
})();


/* ============================================================ NGHỈ HỌC & ĐẶT CỌC
   Phiếu quyết toán: cs/{coSo}/quyettoan/{maHS} = {loai, ngayDon, ngayCuoi, ps, busHoan, sua, them, trangThai: nhap | chot, kq (lưu khi chốt), lichSu}. Cách tính: HP.quyetToan.
   Tiền cọc nằm trong hồ sơ bé (tienCoc, cocTT, cocNgayXL, cocGhiChu); số phạt trừ vào cọc là các khoản thu hình thức TRU_COC nên công nợ tự giảm theo. */
const COC_TT = ['Đang giữ', 'Đã hoàn', 'Hoàn một phần', 'Mất cọc', 'Chuyển nhượng', 'Miễn cọc'], LOAI_QT = [['nghi', 'Nghỉ học'], ['ra', 'Ra trường'], ['chuadi', 'Chưa đi học ngày nào'], ['truong', 'Trường cho nghỉ'], ['baoluu', 'Nghỉ khi đang bảo lưu'], ['chuyen', 'Chuyển sang cơ sở khác (không phải quyết toán)']];
const TEN_CS = { FLC: 'Mỹ Đình (FLC)', HK: 'Chùa Láng (HK)', KM: 'Kim Mã (KM)' }, tenLoaiQT = p => p.loai === 'chuyen' ? `sang cơ sở ${TEN_CS[p.coSoMoi] || 'khác'}` : (LOAI_QT.find(x => x[0] === p.loai) || LOAI_QT[0])[1];
// phiếu chốt trước bản 28/12/2026 chưa có cột đã nộp / phải thu
const dongKQ = q => (q.dong || []).filter(x => x.nhom || x.tien).map(x => x.nhom ? x : { ...x, nhom: { A: 'hp', B: 'banTru', C: 'bus', G: 'coc', E: 'no' }[x.k[0]] || 'khac', a: Math.max(0, x.tien), b: Math.max(0, -x.tien), dc: x.k === 'E' ? 0 : x.tien, ct: [x.cach].filter(Boolean), hd: x.ps });
const goiYCoc = () => num(((S.cfg.coSo || {})[S.coSo] || {}).phiCoc);
const suaCoc = (h, v) => ({ tienCoc: num(v), cocTT: !num(v) ? 'Miễn cọc' : h.cocTT && h.cocTT !== 'Miễn cọc' ? h.cocTT : 'Đang giữ' });
function cocCua(h) {
  const nh = (h.phiNH || []).find(x => x.khoan === 'phiCoc'), co = h.tienCoc !== undefined && h.tienCoc !== null && h.tienCoc !== '', tien = co ? num(h.tienCoc) : nh ? num(nh.gia) - num(nh.giam) : 0, L = Object.values(S.sothu).filter(x => x.ma === h.ma && x.hinhThuc === TRU_COC), phat = L.reduce((s, x) => s + num(x.tien), 0);
  return { co: co || !!nh, tien, phat, L, tt: h.cocTT || ((co || nh) && !tien ? 'Miễn cọc' : 'Đang giữ'), get giu() { return this.tt === 'Đang giữ' ? Math.max(0, this.tien - this.phat) : 0; } };
}
async function truCoc(h, xong) {
  const c = cocCua(h); if (c.giu <= 0) return toast('Bé không còn tiền cọc để trừ');
  const r = await ask('Trừ tiền phạt vào đặt cọc', `<p><b>${esc(h.ten)}</b> đang giữ cọc <b>${money(c.giu)}đ</b>. Dùng khi phụ huynh không nộp tiền phạt (nộp muộn, trông muộn) <b>đã có trong công nợ</b>: công nợ và tiền cọc cùng giảm đúng số này.</p><div class="grid"><label class="f"><span>Ngày</span><input type="date" id="tcN" value="${todayS()}"></label><label class="f"><span>Số tiền trừ</span><input class="n" id="tcT" inputmode="numeric"></label><label class="f"><span>Lý do</span><input id="tcL"></label></div>`, 'Trừ vào cọc',
    b => ({ ngay: b.querySelector('#tcN').value, tien: num(b.querySelector('#tcT').value), note: b.querySelector('#tcL').value.trim() }), b => { const t = num(b.querySelector('#tcT').value); return !(t > 0) ? 'Nhập số tiền trừ' : t > c.giu ? 'Nhiều hơn số cọc đang giữ' : b.querySelector('#tcL').value.trim().length < 3 ? 'Ghi lý do trừ cọc' : ''; });
  const K = curKy(); if (r && await put(`${base()}/sothu/C${Date.now()}`, { ...r, ma: h.ma, hinhThuc: TRU_COC, kyId: K ? kyChoBe(K._id, h.ma) : 'DAU', tao: todayS() })) { toast('Đã trừ vào tiền cọc'); if (xong) xong(); }
}
// các khoản khác trên 1 biểu phí (ngoài học phí, bán trú, xe buýt) để đưa vào phiếu khi biểu phí chưa nộp
function dongBP(v) {
  const L = [], them = (nhom, ten, tien, thang) => { if (Math.round(num(tien))) L.push({ nhom, ten, tien: num(tien), ...(thang ? { thang } : {}) }); }, T = { ptt: 'Phí phát triển trường', hl: 'Học liệu' };
  for (const k of ['ptt', 'hl']) { const R = (v.nam || []).filter(x => x.k === k); R.forEach(x => them(k, T[k], x.tien, x.den.slice(0, 7) === x.tu.slice(0, 7) ? x.tu.slice(0, 7) : '')); them(k, R.length ? `${T[k]} (điều chỉnh)` : T[k], num(v[k]) - R.reduce((s, x) => s + num(x.tien), 0)); }
  (v.nh || []).forEach(x => them(x.khoan === 'phiCoc' ? 'khac' : x.khoan === 'phiDongPhuc' ? 'dongPhuc' : 'nhapHoc', x.khoan === 'phiCoc' ? 'Tiền đặt cọc chưa nộp' : x.ten || 'Khoản nhập học', x.tien));
  them('trongMuon', 'Trông muộn kỳ trước', v.trongMuon); them('nopMuon', 'Nộp học phí muộn kỳ trước', v.nopMuon); them('dongPhuc', 'Đồng phục', v.dongPhuc); them('clb', 'CLB thứ 7', v.clb); (v.phiThem || []).forEach(x => them('khac', x.ten, x.tien)); them('khac', 'Phí khác', num(v.khac) - (v.phiThem || []).reduce((s, x) => s + num(x.tien), 0));
  if (num(v.bus) && !num(v.busThang)) them('bus', 'Xe buýt', v.bus); them('bus', 'Xe buýt kỳ trước', v.busDC);
  them('banTru', 'Tiền ăn kỳ trước đã trừ trong biểu phí', -num(v.hoanBT)); them('khac', 'Hoàn khác đã trừ trong biểu phí', -num(v.hoanKhac)); return L;
}
/* Gom số liệu của bé cho phiếu. Chỉ tính các kỳ bé đã có biểu phí: kỳ đã chốt, và kỳ nháp bắt đầu trước ngày học cuối (phải chốt kỳ đó rồi mới chốt được phiếu). */
function tinhQT(h, p0) {
  const chua = p0.loai === 'chuadi', p = { ...p0, ngayCuoi: chua ? HP.toS(HP.toN(h.nhapHoc) - 1) : p0.ngayCuoi || todayS() }, { per, kys } = calc(), C = ctxBe(), cuoi = HP.toN(p.ngayCuoi), chan = [], w = [], coc = cocCua(h), moc = chua ? h.nhapHoc : p.ngayCuoi;
  const co = kys.map(K => ({ K, v: per[K._id][h.ma] })).filter(x => x.v), trong = co.filter(x => x.v.frozen || x.K.dau <= moc), id = new Set(trong.map(x => x.K._id));
  const nop = Object.values(S.sothu).filter(x => x.ma === h.ma), theoNgay = nop.filter(x => x.ngay).sort((a, b) => a.ngay.localeCompare(b.ngay));
  // học phí đã đóng trước khi dùng phần mềm, xem từ đầu quý có ngày học cuối
  const [cy, cm] = HP.ymd(cuoi), dau = Math.max(HP.mk(cy, cm - (cm - 1) % 3, 1), HP.som(HP.toN(h.nhapHoc))), hetCu = hpDenDau(h), goi0 = num(h.ky) || 3; let den = hetCu, can = soDuMo(h);
  const thangCu = hetCu >= dau && (num(h.hpGoc) || num(h.hpCoDinh)) ? HP.roadmap(C, { ...h, nghiDuKien: '', raTruong: '2099-12-31' }, dau, HP.monthsBetween(dau, hetCu) + (hetCu === HP.eom(hetCu) ? 1 : 0), goi0).map(m => [HP.toS(m.E).slice(0, 7), m.fee, goi0]) : [];
  const cpDaHoan = {}; let daDC = 0, pttDen = '';
  const bp = trong.map(({ K, v }) => {
    if (v.hpDen) den = Math.max(den, HP.toN(v.hpDen)); can += num(v.phaiNop);
    for (const k in v.cpThang || {}) cpDaHoan[k] = num(cpDaHoan[k]) + num(v.cpThang[k]);
    if (v.ktDen > p.ngayCuoi) daDC += num(v.dcDays);
    const goi = v.goi ?? (v.kyRieng ? HP.goiTheoThang(num(v.ky)) : num(v.ky)), het = v.btKyDen || (K.loai === 'thang' ? '' : K.cuoi); if (het > pttDen) pttDen = het;
    let du = 0, nopDu = ''; for (const x of theoNgay) { du += num(x.tien); if (du >= can - 1) { nopDu = x.ngay; break; } }
    return { id: K._id, ten: K.ten, dau: K.dau, cuoi: K.cuoi, thang: (v.hpThang || []).map(([m, t]) => [m, t, goi]), bt: v.btKyTu && num(v.btDays) ? { tu: v.btTu || (v.btKyTu > h.nhapHoc ? v.btKyTu : h.nhapHoc), den: v.btDen || v.btKyDen, days: num(v.btDays), gia: num(v.banTru) / num(v.btDays) } : null,
      xe: num(v.bus) && num(v.busThang) ? { dau: K.dau, cuoi: K.cuoi, thang: num(v.busThang), tien: num(v.bus) } : null, dong: dongBP(v), phaiNop: num(v.phaiNop), han: num(v.phaiNop) > 0 ? hanNop(K, h.ma, v.phaiNop).han : '', nopDu, nmDays: num(S.cfg.PhiNopMuon) ? num(v.nopMuon) / num(S.cfg.PhiNopMuon) : 0 };
  });
  const cho = x => x.ma === h.ma && kyById(x.kyId) && !id.has(x.kyId);   // phát sinh, đồng phục đã ghi vào kỳ mà bé sẽ không có biểu phí
  const no = can - nop.reduce((s, x) => s + num(x.tien), 0);
  const kq = HP.quyetToan(C, h, p, { bp, thangCu, cpDaHoan, daDC, no, coc, pttDen, tienan: (calc().tienan || {})[h.ma] || {}, ps: Object.values(S.phatsinh).filter(cho), dp: Object.values(S.dongphuc).filter(cho) });
  // việc phải xong mới được chốt
  if (!chua && !p0.ngayCuoi) chan.push('Chưa nhập ngày học cuối. Số bên dưới đang tạm tính theo hôm nay');
  else {
    if (!chua && cuoi < HP.toN(h.nhapHoc)) chan.push('Ngày học cuối trước ngày nhập học. Bé chưa học ngày nào thì chọn loại "Chưa đi học ngày nào"');
    if (!chua && p.ngayCuoi >= todayS()) chan.push(`Chỉ chốt được từ sau ngày học cuối ${fd(cuoi)}`);
    if (p.ngayNghi && p.ngayNghi <= p.ngayCuoi) chan.push('Ngày nghỉ đầu tiên phải sau ngày học cuối');
    const nhap = trong.filter(x => !x.v.frozen); if (nhap.length) chan.push(`${nhap.map(x => x.K.ten).join(', ')} chưa chốt${h.trangThai !== 'Đang học' ? '. Bé đang để "' + h.trangThai + '" nên kỳ này không thu gì: đổi về "Đang học" và nhập Ngày nghỉ dự kiến trước khi chốt kỳ' : ': chốt kỳ (hoặc chốt bổ sung) trước'}`);
    if (den && den < cuoi && !(h.hocThem && cuoi > HP.raMacDinh(h))) w.push(`Học phí mới tính đến ${fd(den)}, bé học đến ${fd(cuoi)}: kiểm tra xem còn kỳ nào chưa thu`);
    if (!chua && !(h.hocThem && cuoi > HP.raMacDinh(h)) && !bp.some(b => b.bt && HP.toN(b.bt.den) >= HP.som(cuoi) && HP.toN(b.bt.tu) <= cuoi)) w.push(`Không có biểu phí nào thu tiền ăn tháng ${fm(cuoi)}: phiếu có thể thiếu tiền ăn`);
  }
  if (p.loai === 'nghi' && !p.ngayDon) chan.push('Chưa nhập ngày nhận đơn. Không có đơn thì nhập ngày phụ huynh báo và tích "Nghỉ ngang"');
  if (p.loai === 'baoluu' && !p.ngayDon) w.push('Chưa nhập ngày báo nghỉ: đang tính là hết hạn bảo lưu mà không báo, không hoàn học phí');
  if (p.loai === 'baoluu' && !p.ngayNghi && !h.blDen) chan.push('Chưa có ngày dự kiến quay lại (ô Ngày nghỉ đầu tiên)');
  if (p.loai === 'chuyen') { if (!p.coSoMoi || p.coSoMoi === S.coSo) chan.push('Chọn cơ sở chuyển đến'); if (!String(p.maMoi || '').trim()) chan.push('Nhập mã học sinh ở cơ sở mới'); }
  if (!coc.co) chan.push('Chưa nhập tiền đặt cọc của bé (không có cọc thì nhập 0)');
  if (laHPTruoc(h) && !hetCu) chan.push('Hồ sơ có học phí đóng trước nhưng chưa nhập "Đã đóng học phí đến ngày"');
  if (kq.canQD) chan.push('Biểu phí mới nộp một phần mà trường phải hoàn: cần có dòng quyết định riêng');
  if (kq.dong.some(x => x.sua && !['lyDo', 'qd', 'ngayKy', 'duyet'].every(k => String(x.sua[k] || '').trim()))) chan.push('Có dòng quyết định riêng thiếu lý do, số QĐ, ngày ký hoặc người duyệt');
  kq.warn.unshift(...w); return Object.assign(kq, { chan });
}
const tienDau = t => `${t > 0 ? '+' : t < 0 ? '−' : ''}${money(Math.abs(t))}`;
const chuKQ = kq => kq > 0 ? 'Trường trả phụ huynh' : kq < 0 ? 'Phụ huynh còn phải nộp' : 'Hai bên không còn nợ';
const luuQT = (ma, patch) => { const d = Object.assign(clone(qtCua(ma) || {}), patch); delete d._id; return put(`${base()}/quyettoan/${safe(ma)}`, d); };
const ghiLS = (p, viec, lyDo = '') => [...(p.lichSu || []), { viec, luc: `${todayS()} ${new Date().toTimeString().slice(0, 5)}`, nguoi: (window.PHIEN || {}).hoTen || '', lyDo }];
async function moQT(ma) {   // mở phiếu của bé, chưa có thì tạo phiếu nháp
  const h = hsByMa(ma); if (!h) return toast('Chọn học sinh');
  if (!qtCua(ma)) { const g = HP.raMacDinh(h), cuoi = h.nghiDuKien || (h.trangThai !== 'Đang học' && h.raTruong) || '', ra = h.trangThai === 'Ra trường' || (g && HP.toN(cuoi || todayS()) >= g - 31), loai = h.trangThai === 'Bảo lưu' ? 'baoluu' : ra ? 'ra' : 'nghi';
    if (!(await luuQT(ma, { ma, loai, ngayDon: '', ngayCuoi: loai === 'baoluu' && h.blTu ? HP.toS(HP.toN(h.blTu) - 1) : cuoi || (ra ? HP.toS(HP.raTruong(h)) : ''), tm: {}, thu: [], sua: {}, them: [], trangThai: 'nhap', tao: todayS() }))) return; }
  S.qtMa = ma; S.tab.qt = 'phieu'; S.q = ''; if (route() === 'quyet-toan') render(true); else location.hash = 'quyet-toan';
}
async function suaDongQT(p, x, i) {   // x: dòng tự tính; i: vị trí dòng tự do (i = -1: thêm mới)
  const tuDo = i !== undefined, s = tuDo ? (p.them || [])[i] || {} : (p.sua || {})[x.k] || {}, o = (k, l, t = '') => `<label class="f"><span>${l} <b class="warn">*</b></span><input data-qs="${k}" ${t ? 'type="date"' : ''} value="${esc(s[k] || '')}"></label>`;
  const so = ['tien', 'pct', 'giam', 'sl', 'gia'], cach = tuDo ? [] : [['tien', 'Nhập số tiền còn lại'], ...(x.goc < 0 ? [['mien', 'Miễn hoàn toàn'], ['pct', 'Giảm %'], ['giam', 'Giảm số tiền']] : []), ['sl', 'Đổi số lượng, đơn giá']];
  const onum = (k, l, v) => `<label class="f" data-cach="${k}"><span>${l} <b class="warn">*</b></span><input class="n" inputmode="decimal" data-qs="${k}" value="${v}"></label>`, tien = v => v === undefined || v === '' ? '' : money(v);
  const doc = b => { const v = Object.fromEntries([...b.querySelectorAll('[data-qs]')].filter(e => !(e.closest('[data-cach]') || {}).hidden).map(e => [e.dataset.qs, so.includes(e.dataset.qs) ? (e.dataset.qs === 'pct' || e.dataset.qs === 'sl' ? num(e.value.replace(',', '.')) : num(e.value)) : e.value.trim()])); return v; };
  ask.after = b => { const k = b.querySelector('[data-qs=kieu]'), ve = () => b.querySelectorAll('[data-cach]').forEach(e => { e.hidden = e.dataset.cach !== k.value && !(k.value === 'sl' && e.dataset.cach === 'gia'); e.style.display = e.hidden ? 'none' : ''; }); if (k) { k.onchange = ve; ve(); } };
  const r = await ask(tuDo ? 'Dòng điều chỉnh theo quyết định' : `Sửa: ${x.ten}`, `${tuDo ? '' : `<p>Theo chính sách: <b>${tienDau(x.goc)}đ</b>. ${esc(x.cach)}</p>`}<div class="grid">${tuDo ? o('nd', 'Nội dung') : `<label class="f"><span>Cách điều chỉnh</span><select data-qs="kieu">${optList(cach, s.kieu || 'tien', false)}</select></label>`}
    ${onum('tien', 'Số tiền: trường hoàn ghi số dương, thu thêm ghi số âm', s.tien !== undefined ? money(s.tien) : tuDo ? '' : money(x.goc))}${tuDo ? '' : onum('pct', 'Giảm bao nhiêu %', esc(s.pct ?? '')) + onum('giam', 'Giảm số tiền', tien(s.giam)) + onum('sl', 'Số lượng', esc(s.sl ?? '')) + onum('gia', 'Đơn giá', tien(s.gia))}
    ${o('lyDo', 'Lý do')}${o('qd', 'Số quyết định')}${o('ngayKy', 'Ngày ký', 1)}${o('duyet', 'Người duyệt')}</div><p class="note">Phiếu in số sau điều chỉnh kèm số quyết định. Khi chốt, dòng này tự ghi vào Sổ quyết định riêng của bé.</p>`, 'Lưu', doc,
    b => { const v = doc(b), thieu = [['nd', 'nội dung'], ['lyDo', 'lý do'], ['qd', 'số quyết định'], ['ngayKy', 'ngày ký'], ['duyet', 'người duyệt']].filter(([k]) => k in v && !v[k]).map(y => y[1]); if (thieu.length) return 'Còn thiếu: ' + thieu.join(', ');
      if ('tien' in v && b.querySelector('[data-qs=tien]').value.trim() === '') return 'Chưa nhập số tiền'; if (tuDo) return v.tien ? '' : 'Số tiền phải khác 0'; if ('pct' in v && !(v.pct > 0 && v.pct <= 100)) return 'Phần trăm từ 1 đến 100'; if ('giam' in v && !(v.giam > 0)) return 'Nhập số tiền giảm'; if ('sl' in v && (v.sl < 0 || !(v.gia > 0))) return 'Nhập số lượng và đơn giá';
      const t = HP.theoQD(x.goc, v); return x.k === 'G' && (t < 0 || t > cocCua(hsByMa(p.ma)).giu) ? 'Tiền cọc hoàn phải từ 0 đến số cọc đang giữ' : ''; });
  if (!r) return; Object.assign(r, { nguoi: (window.PHIEN || {}).hoTen || '', luc: `${todayS()} ${new Date().toTimeString().slice(0, 5)}` });
  if (tuDo) { const L = clone(p.them || []); if (i < 0) L.push(r); else L[i] = r; await luuQT(p.ma, { them: L }); } else await luuQT(p.ma, { sua: { ...(p.sua || {}), [x.k]: { ...r, goc: x.goc } } }); render(true);
}
// Khoản phải thu thêm, chọn từ danh mục hoặc ghi tự do
const mucThu = h => [['baoLuu', 'Phí bảo lưu', 'tháng', 3000000], ['ptt', 'Phí phát triển trường theo tháng', 'tháng', num(S.cfg.PTT_Thang)], ['hl', 'Học liệu theo tháng', 'tháng', num(S.cfg.HL_Thang)], ['clb', 'CLB thứ 7', 'kỳ', ''], ['dongPhuc', 'Đồng phục mua thêm', 'cái', ''], ['bus', 'Xe buýt', 'tháng', num(h.xeBus) || ''], ...(S.cfg.phiPS || []).filter(p => p.ma && p.ten && !p.ngung).map(p => ['x_' + p.ma, p.ten, String(p.dvt || 'lần').toLowerCase(), num(p.gia) || '']), ['khac', 'Khoản khác', 'lần', '']];
async function themThuQT(p, h, i) {
  const M = mucThu(h), s = (p.thu || [])[i] || { loai: 'baoLuu', ten: M[0][1], dvt: M[0][2], gia: M[0][3], sl: 1 }, o = (k, l, v, n) => `<label class="f"><span>${l}</span><input data-qt="${k}" ${n ? 'class="n" inputmode="decimal"' : ''} value="${esc(v ?? '')}"></label>`;
  const doc = b => Object.fromEntries([...b.querySelectorAll('[data-qt]')].map(e => [e.dataset.qt, e.dataset.qt === 'sl' ? num(e.value.replace(',', '.')) : e.dataset.qt === 'gia' ? num(e.value) : e.value.trim()]));
  ask.after = b => { const q = k => b.querySelector(`[data-qt=${k}]`); q('loai').onchange = () => { const m = M.find(x => x[0] === q('loai').value); q('ten').value = m[0] === 'khac' ? '' : m[1]; q('dvt').value = m[2]; q('gia').value = m[3] ? money(m[3]) : ''; }; };
  const r = await ask('Khoản phải thu thêm', `<div class="grid"><label class="f"><span>Loại</span><select data-qt="loai">${optList(M.map(x => [x[0], x[1]]), s.loai, false)}</select></label>${o('ten', 'Tên khoản', s.ten)}${o('ky', 'Tháng hoặc khoảng ngày', s.ky)}${o('sl', 'Số lượng', s.sl, 1)}${o('dvt', 'Đơn vị', s.dvt)}${o('gia', 'Đơn giá', s.gia ? money(s.gia) : '', 1)}${o('ghiChu', 'Ghi chú (khoản khác phải ghi lý do)', s.ghiChu)}</div><p class="note">Chỉ thêm khoản <b>chưa có</b> trong biểu phí nào.</p>`, 'Lưu', doc,
    b => { const v = doc(b); return !v.ten ? 'Nhập tên khoản' : !(v.sl > 0 && v.gia > 0) ? 'Nhập số lượng và đơn giá' : v.loai === 'khac' && v.ghiChu.length < 3 ? 'Khoản khác phải ghi lý do' : ''; });
  if (!r) return; const L = clone(p.thu || []); if (i < 0) L.push(r); else L[i] = r; await luuQT(p.ma, { thu: L }); render(true);
}
async function chotQT(h, p, kq) {
  if (kq.chan.length) return toast('Chưa chốt được: ' + kq.chan[0], 6000);
  if (p.loai === 'chuyen') return chuyenCoSo(h, p, kq);
  const tt = p.loai === 'ra' ? 'Ra trường' : 'Nghỉ học', G = kq.dong.find(x => x.k === 'G');
  if (!(await ask('Chốt phiếu quyết toán', `<p><b>${esc(h.ten)}</b>: ${chuKQ(kq.kq).toLowerCase()} <b>${money(Math.abs(kq.kq))}đ</b>.</p><ul style="padding-left:20px"><li>Trạng thái chuyển thành <b>${tt}</b>, ngày học cuối ${fd(kq.ngayCuoi)}; bé không vào các kỳ thu sau.</li><li>Ghi bút toán quyết toán vào công nợ.</li>${kq.giuCoc ? `<li>Tiền cọc: hoàn ${money(kq.hoanCoc)}đ, mất ${money(kq.matCoc)}đ.</li>` : ''}<li>Số liệu trên phiếu được khóa lại.</li></ul>${kq.warn.length ? `<p class="warn">Còn ${kq.warn.length} điểm cần xem: ${esc(kq.warn.join('. '))}</p>` : ''}`, 'Chốt phiếu'))) return;
  const { chan, warn, ...so } = kq, qd = kq.dong.filter(x => x.sua).map(x => ({ noiDung: `Quyết toán: ${x.ten}`, muc: `${tienDau(x.tien)}đ${x.k[0] === 'H' ? '' : ` (chính sách ${tienDau(x.goc)}đ)`}`, tu: kq.ngayCuoi, den: kq.ngayCuoi, lyDo: x.sua.lyDo, qd: x.sua.qd, ngayKy: x.sua.ngayKy, duyet: x.sua.duyet, qt: true }));
  const truoc = Object.fromEntries(['trangThai', 'raTruong', 'nghiDuKien', 'cocTT', 'cocNgayXL'].map(k => [k, h[k] || '']));
  // ghi hồ sơ trước, khóa phiếu sau: phiếu đã khóa thì kế toán không tự gỡ được nếu bước sau lỗi
  const ok = await patchHS(h.ma, { trangThai: tt, raTruong: kq.ngayCuoi, nghiDuKien: '', qdKhac: [...(h.qdKhac || []).filter(q => !q.qt), ...qd], ...(kq.giuCoc ? { cocTT: !kq.matCoc ? 'Đã hoàn' : G.tien > 0 ? 'Hoàn một phần' : 'Mất cọc', cocNgayXL: todayS() } : {}) });
  if (!ok) return;
  if (!(await luuQT(h.ma, { trangThai: 'chot', ngayCuoi: kq.ngayCuoi, ngayChot: todayS(), kq: so, truoc, lichSu: ghiLS(p, 'Chốt phiếu') }))) { await patchHS(h.ma, { ...truoc, qdKhac: h.qdKhac || [] }); return toast('Chưa chốt được phiếu, hồ sơ bé trở lại như cũ. Thử chốt lại', 7000); }
  S.draft = null; toast('Đã chốt phiếu quyết toán'); render(true);
}
/* Chuyển cơ sở trong trường: không phải quyết toán. Số dư học phí, tiền ăn và tiền cọc chuyển nguyên sang hồ sơ mới; từ tháng chuyển tính theo biểu phí cơ sở mới. */
async function chuyenCoSo(h, p, kq) {
  const cs = p.coSoMoi, ma = String(p.maMoi).trim(), duong = `cs/${cs}/hs/${safe(ma)}`, ngay = kq.ngayNghi, coc = cocCua(h); let cu, cfg;
  try { cu = (await db.doc(duong).get()).data(); cfg = (await db.doc('cfg/' + cs).get()).data(); } catch (e) { return toast('Không đọc được dữ liệu cơ sở mới. Tài khoản cần được giao cả 2 cơ sở', 7000); }
  if (cu) return toast(`Mã ${ma} đã có ở cơ sở ${TEN_CS[cs]}`, 6000); if (!cfg) return toast(`Cơ sở ${TEN_CS[cs]} chưa có cài đặt phí`, 6000);
  const con = (h.uuDai || []).filter(u => (cfg.dmUuDai || []).some(x => x.ma === u.ma)), bo = (h.uuDai || []).filter(u => u.ma && !con.includes(u));
  if (!(await ask('Chuyển cơ sở', `<p><b>${esc(h.ten)}</b> chuyển sang <b>${TEN_CS[cs]}</b> từ ${fd(ngay)}, mã mới <b>${esc(ma)}</b>.</p><ul style="padding-left:20px"><li>${kq.kq < 0 ? 'Nợ' : 'Số dư'} chuyển sang: <b>${money(Math.abs(kq.kq))}đ</b>.</li><li>Tiền cọc chuyển sang: <b>${money(coc.giu)}đ</b>.</li><li>Từ tháng ${fm(ngay)} tính học phí theo biểu phí cơ sở mới. Không thu lại ghi danh, phí phát triển trường và học liệu đã nộp cả năm.</li></ul>${bo.length || h.ctMa || num(h.hpCoDinh) ? '<p class="warn">Ưu đãi, chương trình hoặc học phí cố định riêng của cơ sở cũ không tự chuyển hết: kiểm tra lại ở hồ sơ mới.</p>' : ''}`, 'Chuyển'))) return;
  const m = clone(h); for (const k of ['_id', 'phiNH', 'nghiDuKien', 'ctMa', 'ctNhom', 'hpCoDinh', 'cocNgayXL', 'blTu', 'blDen', 'dongTu', 'dongDen', 'dongGoi', 'dgNgay', 'pttThang', 'hlThang']) delete m[k];
  Object.assign(m, { ma, lop: '', trangThai: 'Đang học', hpGoc: num(((cfg.coSo || {})[cs] || {}).hpMoi) || h.hpGoc, uuDai: con, qdKhac: (h.qdKhac || []).filter(q => !q.qt), hpDenDau: HP.toS(HP.som(HP.toN(ngay)) - 1), soDuDau: -kq.kq, soDuLa: kq.kq > 0 ? 'thua' : '', soDuNote: `Chuyển từ cơ sở ${TEN_CS[S.coSo]}`, tienCoc: coc.giu, cocTT: coc.giu ? 'Đang giữ' : 'Miễn cọc', chuyenDen: ngay, hoSoCu: `${S.coSo} ${h.ma}`, ...(num(h.xeBus) ? { busTu: ngay } : {}) });
  if (!(await put(duong, m))) return;
  const { chan, warn, ...so } = kq, truoc = Object.fromEntries(['trangThai', 'raTruong', 'nghiDuKien', 'cocTT', 'cocNgayXL'].map(k => [k, h[k] || '']));
  if (!(await patchHS(h.ma, { trangThai: 'Nghỉ học', raTruong: p.ngayCuoi, nghiDuKien: '', cocTT: coc.giu ? 'Chuyển nhượng' : h.cocTT || '', cocNgayXL: todayS() })) || !(await luuQT(h.ma, { trangThai: 'chot', ngayChot: todayS(), kq: so, truoc, lichSu: ghiLS(p, 'Chuyển cơ sở') }))) return toast('Hồ sơ mới đã tạo nhưng chưa khóa được hồ sơ cũ. Bấm "Chốt phiếu" sẽ báo trùng mã: xóa hồ sơ mới rồi làm lại', 9000);
  if (Math.abs(kq.kq) >= 1) await put(`${base()}/sothu/Q${Date.now()}`, { ma: h.ma, kyId: 'QT', ngay: todayS(), tien: -kq.kq, hinhThuc: 'Chuyển cơ sở', note: `Số dư chuyển sang ${TEN_CS[cs]}, mã ${ma}`, tao: todayS() });
  S.draft = null; toast(`Đã chuyển sang ${TEN_CS[cs]}. Kiểm tra lại học phí và ưu đãi ở hồ sơ mới`, 7000); render(true);
}
async function moLaiQT(h, p) {
  const tra = Object.values(S.sothu).filter(x => x.ma === h.ma && x.kyId === 'QT');
  const r = await ask('Mở lại phiếu quyết toán', `<p>Bé trở về trạng thái <b>${esc(p.truoc?.trangThai || 'Đang học')}</b>, bút toán quyết toán và các quyết định của phiếu được gỡ ra, số liệu tính lại theo dữ liệu hiện tại.</p>${p.loai === 'chuyen' ? `<p class="warn">Hồ sơ mới ${esc(p.maMoi)} ở cơ sở ${TEN_CS[p.coSoMoi]} vẫn còn, phải tự xóa.</p>` : ''}${tra.length ? `<p class="warn">Đã ghi ${tra.length} khoản chi trả hoặc nộp thêm cho phiếu này. Khoản đó vẫn giữ, xóa ở trang Thu tiền nếu ghi nhầm.</p>` : ''}<label class="f"><span>Lý do mở lại (bắt buộc)</span><textarea id="mlLy" rows="2"></textarea></label>`, 'Mở lại', b => b.querySelector('#mlLy').value.trim(), b => b.querySelector('#mlLy').value.trim().length < 5 ? 'Ghi rõ lý do mở lại' : '');
  if (!r) return;
  if (!(await luuQT(h.ma, { trangThai: 'nhap', kq: null, lichSu: ghiLS(p, 'Mở lại phiếu', r) }))) return;
  await patchHS(h.ma, { ...(p.truoc || { trangThai: 'Đang học' }), qdKhac: (h.qdKhac || []).filter(q => !q.qt) }); S.draft = null; toast('Đã mở lại phiếu'); render(true);
}
// Đã chốt mà phụ huynh chưa nộp đủ: đếm ngày quá hạn để nhắc, KHÔNG tự cộng tiền, trường quyết định thu hay không (28/12/2026). Chưa ghi ngày gửi phiếu thì tính từ ngày chốt
function treQT(p) {
  if (!p || p.trangThai !== 'chot' || p.loai === 'chuyen' || conTraQT(p.ma) > -1) return null;
  const han = hanQT({ ngayGui: p.ngayGui || p.ngayChot }), ngay = HP.toN(todayS()) - HP.toN(han); return ngay > 0 ? { han, ngay, tien: ngay * num(S.cfg.PhiNopMuon) } : null;
}
const cauTreQT = t => `Quá hạn nộp ${fd(t.han)}: ${t.ngay} ngày × ${money(S.cfg.PhiNopMuon)} = <b>${money(t.tien)}đ</b> phí nộp muộn. Phần mềm không tự cộng, nhà trường quyết định thu hay không.`;
const hanQT = p => p.ngayGui ? HP.toS(HP.workdaysAfter(HP.toN(p.ngayGui), 5, (S.cfg.ngayLe || []).map(HP.toN))) : '';   // phụ huynh nộp thêm: 5 ngày làm việc từ ngày gửi phiếu
const NHAN_QT = [['nhanTen', 'Chủ tài khoản'], ['nhanQH', 'Quan hệ với bé'], ['nhanSTK', 'Số tài khoản'], ['nhanNH', 'Ngân hàng']];
async function traQT(h, con) {   // con > 0: trường còn phải trả phụ huynh
  const p = qtCua(h.ma), khac = allHS().filter(x => x.ma !== h.ma && x.trangThai === 'Đang học'), tre = treQT(p);
  ask.after = b => { const s = b.querySelector('#qtH'), ve = () => { b.querySelectorAll('[data-ht]').forEach(e => { e.style.display = e.dataset.ht === s.value ? '' : 'none'; }); }; s.onchange = ve; ve(); };
  const r = await ask(con > 0 ? 'Ghi tiền đã trả phụ huynh' : 'Ghi tiền phụ huynh nộp', `${tre ? `<p class="warn">${cauTreQT(tre)}</p>` : ''}<div class="grid"><label class="f"><span>Ngày</span><input type="date" id="qtN" value="${todayS()}"></label><label class="f"><span>Số tiền</span><input class="n" id="qtT" value="${money(Math.abs(con))}"></label><label class="f"><span>Hình thức</span><select id="qtH">${optList(['Chuyển khoản', 'Tiền mặt', ...(con > 0 ? ['Chuyển cho học sinh khác'] : [])], 'Chuyển khoản', false)}</select></label>
    ${con > 0 ? NHAN_QT.map(([k, l]) => `<label class="f" data-ht="Chuyển khoản"><span>${l}</span><input data-nq="${k}" value="${esc(p[k] || '')}"></label>`).join('') + `<label class="f" data-ht="Chuyển cho học sinh khác"><span>Học sinh nhận</span><select id="qtB" data-hs>${optList(khac.map(x => [x.ma, `${x.ten} (${x.ma}, ${x.lop || ''})`]), '')}</select></label>` : ''}<label class="f"><span>Ghi chú</span><input id="qtG"></label></div>`, 'Ghi',
    b => ({ ngay: b.querySelector('#qtN').value, tien: num(b.querySelector('#qtT').value) * (con > 0 ? -1 : 1), hinhThuc: b.querySelector('#qtH').value, note: b.querySelector('#qtG').value, be: (b.querySelector('#qtB') || {}).value || '', ...(con > 0 && b.querySelector('#qtH').value === 'Chuyển khoản' ? Object.fromEntries([...b.querySelectorAll('[data-nq]')].map(e => [e.dataset.nq, e.value.trim()])) : {}) }),
    b => { const t = num(b.querySelector('#qtT').value), v = k => b.querySelector(`[data-nq=${k}]`).value.trim(), H = b.querySelector('#qtH').value; return !(t > 0 && t <= Math.abs(con) + 0.5) ? `Số tiền từ 1 đến ${money(Math.abs(con))}` : !b.querySelector('#qtN').value ? 'Chọn ngày' : con > 0 && H === 'Chuyển khoản' && !(v('nhanTen') && v('nhanQH') && v('nhanSTK')) ? 'Nhập chủ tài khoản, quan hệ với bé và số tài khoản như phụ huynh ghi trên phiếu' : H === 'Chuyển cho học sinh khác' && !b.querySelector('#qtB').value ? 'Chọn học sinh nhận' : ''; });
  if (!r) return; const { be, ...x } = r, n = Date.now(), nhan = r.hinhThuc === 'Chuyển cho học sinh khác' && hsByMa(be), K = curKy(); if (nhan) x.note = `Chuyển cho ${nhan.ten} (${nhan.ma})${x.note ? '. ' + x.note : ''}`;
  if (nhan && !(await put(`${base()}/sothu/N${n}`, { ma: nhan.ma, kyId: K ? kyChoBe(K._id, nhan.ma) : 'DAU', ngay: r.ngay, tien: -r.tien, hinhThuc: r.hinhThuc, note: `Nhận từ quyết toán của ${h.ten} (${h.ma})`, tao: todayS() }))) return;
  if (await put(`${base()}/sothu/Q${n}`, { ...x, ma: h.ma, kyId: 'QT', tao: todayS() })) { toast('Đã ghi'); render(true); }
}
/* Phiếu gửi phụ huynh, theo 2 mẫu của trường (28/12/2026): kết quả ≥ 0 là mẫu hoàn trả, < 0 là mẫu đóng thêm. */
function phieuHTML(h, p, kq) {
  const cs = (S.cfg.coSo || {})[S.coSo] || {}, L = dongKQ(kq).filter(x => x.a || x.b), ra = p.loai === 'ra', hoan = kq.kq >= 0, cham = n => '…'.repeat(n), han = hanQT(p), nhan = p.nhanTen || p.nhanSTK, dau = t => t > 0 ? '+' + money(t) : t < 0 ? '−' + money(-t) : '0', tA = L.reduce((s, x) => s + x.a, 0), tB = L.reduce((s, x) => s + x.b, 0);
  const bao = p.loai === 'chuadi' || !p.ngayDon || !kq.ngayNghi ? '' : kq.duBao ? ' (báo trước đủ 30 ngày)' : kq.soBao > 0 ? ` (báo trước ${kq.soBao} ngày)` : ' (báo sau khi nghỉ)', dong = [['Họ tên bé', h.ten], ['Cơ sở', cs.ten || TEN_CS[S.coSo]], ['Lớp', h.lop], ['Ngày nhập học', fd(h.nhapHoc)], ['Phụ huynh', h.tenKH], [p.nghiNgang ? 'Ngày báo nghỉ' : 'Ngày nhận đơn', fd(p.ngayDon)], ['Lý do nghỉ', p.lyDoNghi || (p.loai === 'truong' ? 'Nhà trường cho nghỉ' : '')], ['Ngày học cuối', p.loai === 'chuadi' ? 'chưa đi học' : fd(p.ngayCuoi) + bao]];
  const qd = x => { if (!x.sua) return ''; const s = `QĐ số ${x.sua.qd || '…'}${x.sua.ngayKy ? ` ngày ${fd(x.sua.ngayKy)}` : ''}`; return x.k === 'G' ? `Nhà trường ${x.tien ? `hỗ trợ hoàn ${money(x.tien)}` : 'không hoàn'} theo ${s}${x.b ? `. Phần không hoàn: ${money(x.b)}` : ''}` : `Theo ${s}`; };
  const viec = ra ? 'quyet toan ra truong' : 'quyet toan nghi hoc', tenCK = norm(h.ten) ? boDau(h.ten) : boDau(h.ma), nd = [`${tenCK} ${boDau(h.lop)} ${viec}`, `${tenCK} ${viec}`].find(x => x.length <= 50) || `${tenCK.slice(0, 49 - viec.length)} ${viec}`, q = hoan ? null : maQR(-kq.kq, nd);
  return `<div class="paper bp qt">${dauTruong()}<h1>PHIẾU QUYẾT TOÁN ${ra ? 'RA TRƯỜNG' : 'NGHỈ HỌC'}</h1>${p.trangThai === 'chot' ? '' : '<div class="qt-nhap">BẢN NHÁP, CHƯA CHỐT</div>'}
  <div class="qt-tin">${dong.map(([t, v]) => `<div>${t}: <b>${esc(v || '')}</b></div>`).join('')}</div>
  <div class="qt-kq"><span>${hoan ? 'NHÀ TRƯỜNG HOÀN LẠI PHỤ HUYNH' : 'PHỤ HUYNH CẦN NỘP THÊM'}</span><b>${money(Math.abs(kq.kq))}đ</b></div>
  <table class="qt-b"><tr class="d"><td>STT</td><td>Khoản</td><td>Phụ huynh đã nộp<br>(A)</td><td>Phí thực tế phải thu<br>(B)</td><td>Còn lại<br>(A − B)</td></tr>
  ${L.map((x, i) => `<tr class="k"><td>${i + 1}</td><td>${esc(x.ten)}</td><td>${dau(x.a).replace('+', '')}</td><td>${dau(x.b).replace('+', '')}</td><td>${dau(x.tien)}</td></tr><tr class="g"><td></td><td colspan="4">${[...(x.sua && x.k[0] !== 'H' && x.k !== 'G' ? x.ct.slice(0, 1) : x.ct), qd(x)].filter(Boolean).map(t => `<div>${esc(t)}</div>`).join('')}</td></tr>`).join('')}
  <tr class="t"><td colspan="2">TỔNG CỘNG</td><td>${dau(tA).replace('+', '')}</td><td>${dau(tB).replace('+', '')}</td><td>${dau(kq.kq)}</td></tr></table>
  <div class="qt-chu">Dấu (+) là tiền phụ huynh được nhận lại, dấu (−) là tiền còn phải nộp.</div>
  ${hoan ? kq.kq ? `<div class="qt-tt"><h4>Phụ huynh chọn cách nhận tiền (đánh dấu ✓):</h4><div>☐ Chuyển khoản. Chủ tài khoản: ${nhan ? `<b>${esc(p.nhanTen)}</b>` : cham(20)} Quan hệ với bé: ${nhan ? `<b>${esc(p.nhanQH)}</b>` : cham(11)}</div><div style="padding-left:18px">Số tài khoản: ${nhan ? `<b>${esc(p.nhanSTK)}</b>` : cham(18)} Ngân hàng: ${nhan ? `<b>${esc(p.nhanNH)}</b>` : cham(16)}</div><div>☐ Tiền mặt &nbsp;&nbsp; ☐ Chuyển cho học sinh khác: ${cham(17)} Lớp: ${cham(7)}</div><div>Nhà trường chuyển tiền trong 7 ngày làm việc kể từ ngày hai bên ký phiếu.</div></div>` : ''
    : `<div class="qt-tt qt-nop"><div><h4>Phụ huynh vui lòng nộp trong 5 ngày làm việc, hạn cuối: ${han ? fd(han) : '……/……/20……'}. Quá hạn tính ${money(S.cfg.PhiNopMuon)}đ/ngày.</h4><div>Chủ tài khoản: <b>${esc(cs.tkTen)}</b></div><div>Số tài khoản: <b>${esc(cs.tkSo)}</b>, Ngân hàng <b>${esc(cs.tkNH)}</b></div><div>Nội dung chuyển khoản: <b>${esc(nd)}</b></div><div>Hoặc nộp tiền mặt, quẹt thẻ tại văn phòng Nhà trường.</div></div>${q ? `<div class="bp-qr"><img src="${esc(q.src)}" alt="Mã QR chuyển khoản"></div>` : ''}</div>`}
  <div class="qt-ngay">Hà Nội, ngày …… tháng …… năm 20……</div>
  <div class="qt-ky">${['Phụ huynh', 'Người lập phiếu', 'Đại diện Nhà trường'].map(x => `<div><b>${x}</b><i>(ký, ghi rõ họ tên)</i></div>`).join('')}</div></div>`;
}
// Dòng xuất hóa đơn của phiếu đã chốt: phí phát sinh thu thêm và tiền cọc bị mất. Tiền hoàn không xuất hóa đơn, kế toán điều chỉnh theo danh sách
function misaQT(ds) {
  const dv = [MV], bh = [MBH], thieu = new Set(), md = i => (S.cfg.misaDV || [])[i - 1] || {}; let n = 0, m = 0;
  for (const { h, p } of ds) {
    // khoản thu thêm ngoài biểu phí; dòng đã sửa theo quyết định thì xuất 1 dòng đúng số sau điều chỉnh
    const ps = dongKQ(p.kq).filter(x => x.dc < 0 && !['coc', 'no'].includes(x.nhom)).flatMap(x => x.hd && !x.sua && !x.k.startsWith('L_') ? x.hd : [{ px: ((x.hd || [])[0] || {}).px, i: ((x.hd || [])[0] || {}).i || { hp: 2, banTru: 4, bus: 5 }[x.nhom] || 13, ten: x.ten, sl: 1, gia: -x.dc }]);
    const L = [...ps.filter(x => !x.dp), ...(num(p.kq.matCoc) ? [{ i: 21, ten: '', sl: 1, gia: p.kq.matCoc }] : [])].filter(x => x.sl * x.gia > 0), dp = ps.filter(x => x.dp), nl = fd(p.ngayChot);
    if (L.length) { const so = 'QT' + String(++n).padStart(4, '0'); L.forEach(x => dv.push(dongMV(h, { i: x.i, px: x.px, ma: dvCua(x.px ? x : { i: x.i }).ma || '', ten: `${x.i === 13 ? x.ten : md(x.i).hd || x.ten} của bé ${h.ten}`, dvt: dvCua(x.px ? x : { i: x.i }).dvt || '', qty: x.sl, price: x.gia, amount: Math.round(x.sl * x.gia) }, so, nl, `Quyết toán ${tenLoaiQT(p).toLowerCase()} của bé ${h.ten}`, thieu))); }
    if (dp.length) { const so = 'QTDP' + String(++m).padStart(4, '0'); dp.forEach(x => bh.push(dongBH(h, { hh: x.dp.hh, ten: x.dp.ten, dvt: x.dp.dvt, sl: x.sl, gia: x.gia }, so, nl, 'quyết toán'))); }
  }
  return { dv, bh, thieu: [...thieu] };
}
const conTraQT = ma => -Math.round((calc().ledger[ma] || {}).bal || 0);   // > 0: trường còn phải trả
VIEWS['quyet-toan'] = app => {
  const tab = S.tab.qt || 'phieu', dau = `${ph('Nghỉ học & đặt cọc', 'Quyết toán khi bé nghỉ học hoặc ra trường, và theo dõi tiền đặt cọc nhà trường đang giữ hộ.')}<div class="tabs">${[['phieu', 'Phiếu quyết toán'], ['bc', 'Báo cáo quyết toán'], ['coc', 'Tiền đặt cọc']].map(([k, t]) => `<button data-qtab="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  ({ phieu: trangPhieu, bc: trangBaoCao, coc: trangCoc })[tab](app, dau);
  $$('[data-qtab]').forEach(b => b.onclick = () => { S.tab.qt = b.dataset.qtab; S.imp = null; render(true); });
};
const canQT = () => { const han = HP.toS(HP.toN(todayS()) + 30), cu = HP.toS(HP.toN(todayS()) - 180); return allHS().filter(h => !qtCua(h.ma) && (h.trangThai === 'Đang học' ? h.nghiDuKien && h.nghiDuKien <= han : ['Nghỉ học', 'Ra trường'].includes(h.trangThai) && (cocCua(h).giu > 0 || h.raTruong >= cu))); };
function trangPhieu(app, dau) {
  const L = Object.values(S.quyettoan).map(p => ({ p, h: hsByMa(p.ma) })).filter(x => x.h && filterHS([x.h], S.q).length).sort((a, b) => (a.p.trangThai === 'chot') - (b.p.trangThai === 'chot') || String(b.p.ngayCuoi).localeCompare(String(a.p.ngayCuoi))), can = canQT().filter(h => filterHS([h], S.q).length);
  if (!S.qtMa || !qtCua(S.qtMa) || !hsByMa(S.qtMa)) S.qtMa = (L[0] || { p: {} }).p.ma || '';
  const p = S.qtMa && qtCua(S.qtMa), h = p && hsByMa(S.qtMa), chot = p && p.trangThai === 'chot';
  app.innerHTML = `${dau}<div class="split"><div><input id="qtQ" placeholder="Tìm bé…" value="${esc(S.q)}">
    <div class="bar"><select id="qtM" data-hs style="flex:1;min-width:0" aria-label="Chọn học sinh">${hsOptions('')}</select><button class="pri" id="qtTao">Lập phiếu</button></div>
    <div class="list">${can.map(x => `<a href="#quyet-toan" data-can="${esc(x.ma)}"><b>${esc(x.ten)}</b> <span class="badge y">cần quyết toán</span><br><small>${esc(x.ma)} · ${esc(x.lop || '')} · nghỉ ${fd(x.nghiDuKien || x.raTruong) || 'chưa có ngày'}</small></a>`).join('')}${L.map(({ p: q, h: x }) => `<a href="#quyet-toan" data-qm="${esc(x.ma)}" class="${x.ma === S.qtMa ? 'on' : ''}"><b>${esc(x.ten)}</b> <span class="badge ${q.trangThai === 'chot' ? 'g' : 'y'}">${q.trangThai === 'chot' ? 'đã chốt' : 'nháp'}</span><br><small>${esc(x.ma)} · ${esc(tenLoaiQT(q).toLowerCase())} ${fd(q.ngayCuoi)}</small></a>`).join('') || (can.length ? '' : '<p class="muted" style="padding:10px">Chưa có phiếu nào. Chọn bé ở trên rồi bấm "Lập phiếu".</p>')}</div>
  </div><div id="qtCT">${p ? '' : empty('Chưa chọn phiếu', 'Chọn học sinh rồi bấm "Lập phiếu". Phần mềm tự tính từng khoản, bạn chỉ kiểm tra và sửa khi có quyết định riêng.')}</div></div>`;
  timNgay('#qtQ');
  $('#qtTao').onclick = () => moQT($('#qtM').value);
  $$('[data-can]').forEach(a => a.onclick = e => { e.preventDefault(); moQT(a.dataset.can); });
  $$('[data-qm]').forEach(a => a.onclick = e => { e.preventDefault(); S.qtMa = a.dataset.qm; render(true); });
  if (!p) return;
  const kq = chot ? { ...p.kq, chan: [], warn: [] } : tinhQT(h, p), coc = cocCua(h), con = chot ? conTraQT(h.ma) : 0, coMo = !window.PHIEN || (window.PHIEN || {}).vaiTro === 'chu_truong', kh = chot ? 'disabled' : '';
  const o = (k, l, t) => `<label class="f"><span>${l}</span><input data-qf="${k}" ${t ? `type="${t}"` : ''} value="${esc(p[k] || '')}" ${kh}></label>`, la = (...x) => x.includes(p.loai), tich = (k, l) => `<label class="qt-tich"><input type="checkbox" data-qc="${k}" ${p[k] ? 'checked' : ''} ${kh}> ${l}</label>`;
  const mc = HP.toN(p.ngayCuoi || todayS()), [my, mm] = HP.ymd(mc), TM = [...new Set([...[0, 1, 2].map(i => HP.mk(my, mm - (mm - 1) % 3 + i, 1)).filter(m => m <= mc).map(m => HP.toS(m).slice(0, 7)), ...Object.keys(p.tm || {}).filter(m => Object.values(p.tm[m] || {}).some(num))])].sort(), D = dongKQ(kq);
  $('#qtCT').innerHTML = `<div class="card"><div class="bar" style="margin:0"><div style="flex:1"><h2 style="margin:0">${esc(h.ten)} <span class="badge ${chot ? 'g' : 'y'}">${chot ? 'Đã chốt ' + fd(p.ngayChot) : 'Nháp'}</span></h2><span class="muted">${esc(h.ma)} · ${esc(h.lop || '')} · nhập học ${fd(h.nhapHoc)} · ${h.trangThai}</span></div>
    ${la('chuyen') ? '' : '<button id="qtPdf">Tải phiếu PDF</button>'}${chot ? (la('chuyen') ? '' : '<button id="qtLai">Bé học lại</button>') + (coMo ? '<button id="qtMo">Mở lại</button>' : '') : `<button class="danger" id="qtXoa">Xóa phiếu</button><button class="pri" id="qtChot" ${kq.chan.length ? 'disabled' : ''}>${la('chuyen') ? 'Chuyển cơ sở' : 'Chốt phiếu'}</button>`}</div><div id="bpProg" class="muted"></div>
    <div class="grid" style="margin-top:12px"><label class="f"><span>Loại</span><select data-qf="loai" ${kh}>${optList(LOAI_QT, p.loai, false)}</select></label>
    ${la('chuyen') ? '' : o('ngayDon', p.nghiNgang ? 'Ngày phụ huynh báo' : `Ngày nhận đơn${la('nghi', 'baoluu') ? '' : ' (không bắt buộc)'}`, 'date')}${la('chuadi') ? '' : o('ngayCuoi', la('chuyen') ? 'Ngày học cuối ở cơ sở này' : 'Ngày học cuối', 'date')}
    ${la('nghi', 'baoluu') ? `<label class="f"><span>${la('baoluu') ? 'Ngày dự kiến quay lại' : 'Ngày nghỉ đầu tiên'}</span><input type="date" data-qf="ngayNghi" value="${esc(p.ngayNghi || kq.ngayNghi || '')}" ${kh}></label>` : ''}${la('ra') ? `<label class="f"><span>Học thêm sau tốt nghiệp đến ngày</span><input type="date" id="qtHT" value="${esc(h.hocThem || '')}" ${kh}></label>` : ''}
    ${la('chuyen') ? `<label class="f"><span>Cơ sở chuyển đến</span><select data-qf="coSoMoi" ${kh}>${optList(Object.entries(TEN_CS).filter(x => x[0] !== S.coSo), p.coSoMoi)}</select></label>${o('maMoi', 'Mã học sinh ở cơ sở mới')}` : o('lyDoNghi', 'Lý do nghỉ (in trên phiếu)')}
    ${chot ? '' : `<label class="f"><span>Tiền đặt cọc đã thu (0 = không có)</span><input class="n" id="qtCoc" value="${coc.co ? money(coc.tien) : ''}" placeholder="chưa nhập, gợi ý ${money(goiYCoc())}"></label>`}${la('chuyen') ? '' : o('ngayGui', 'Ngày gửi phiếu (tính hạn nộp thêm)', 'date')}</div>
    ${la('nghi') ? `<div class="bar" style="margin:12px 0 0">${tich('nghiNgang', 'Nghỉ ngang, không có đơn')}${p.ngayDon && p.ngayDon > p.ngayCuoi ? tich('baoSom', 'Phụ huynh báo trước 7h00') : ''}</div><details ${p.omTu ? 'open' : ''} style="margin-top:8px"><summary class="muted" style="cursor:pointer">Bé nghỉ ốm dài ngày rồi nghỉ hẳn</summary><div class="grid" style="margin-top:8px">${o('omTu', 'Miễn 70% học phí từ tháng', 'month')}${o('omDen', 'Đến tháng', 'month')}</div><p class="note">Chỉ nhập các tháng <b>chưa được trừ</b> ở biểu phí.</p></details>` : ''}
    ${la('nghi', 'baoluu') && p.ngayDon && p.ngayCuoi ? `<p class="${kq.duBao ? 'ok' : 'warn'}"><b>${kq.duBao ? `Báo trước ${kq.soBao} ngày, đủ điều kiện.` : `Báo trước ${Math.max(0, kq.soBao)} ngày, chưa đủ 30 ngày.`}</b></p>` : ''}
    ${kq.chan.length ? `<p class="warn"><b>Cần làm trước khi chốt:</b></p><ul style="margin:0;padding-left:20px" class="warn">${kq.chan.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${kq.warn.length ? `<p><b>Kiểm tra lại:</b></p><ul style="margin:0;padding-left:20px">${kq.warn.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>
  <div class="kpis"><div class="kpi ${kq.kq < 0 ? 'red' : 'green'}"><b>${money(Math.abs(kq.kq))}</b><span>${la('chuyen') ? kq.kq < 0 ? 'Nợ chuyển sang cơ sở mới' : 'Số dư chuyển sang cơ sở mới' : chuKQ(kq.kq)}</span></div>${chot && !la('chuyen') ? `<div class="kpi"><b>${money(Math.abs(con))}</b><span>${con > 0 ? 'Còn phải trả phụ huynh' : con < 0 ? 'Phụ huynh còn nợ' : 'Đã thanh toán xong'}</span></div>` : ''}</div>
  ${chot && treQT(p) ? `<div class="card" id="qtTre" style="border-color:var(--amber)">${cauTreQT(treQT(p))}</div>` : ''}
  ${chot && con && !la('chuyen') ? `<div class="bar"><button class="pri" id="qtTra">${con > 0 ? 'Ghi tiền đã trả phụ huynh' : 'Ghi tiền phụ huynh nộp'}</button></div>` : ''}
  <div class="tbl"><table><thead><tr><th>Khoản</th><th class="r">Đã nộp</th><th class="r">Phải thu</th><th class="r">Còn lại</th>${chot ? '' : '<th></th>'}</tr></thead><tbody>${D.map(x => `<tr><td class="wrap" style="white-space:normal;min-width:260px"><b>${esc(x.ten)}</b>${x.ct.map(t => `<div class="muted">${esc(t)}</div>`).join('')}${x.sua ? `<div>${x.k[0] === 'H' ? '' : `Theo chính sách ${tienDau(x.goc) || 0}. `}QĐ ${esc(x.sua.qd)} ký ${fd(x.sua.ngayKy)}, ${esc(x.sua.duyet)} duyệt: ${esc(x.sua.lyDo)}${x.sua.luc ? ` <span class="muted">(${esc(x.sua.nguoi ? x.sua.nguoi + ', ' : '')}${esc(x.sua.luc)})</span>` : ''}</div>` : ''}</td><td class="r">${money(x.a)}</td><td class="r">${money(x.b)}</td><td class="r ${x.tien < 0 ? 'warn' : x.tien > 0 ? 'ok' : ''}"><b>${tienDau(x.tien) || 0}</b></td>${chot ? '' : `<td class="nw">${['E', 'V'].includes(x.k) ? '' : x.k[0] === 'T' ? `<button class="link" data-tt="${+x.k.slice(1) - 1}">Sửa khoản</button><button class="link" data-tx="${+x.k.slice(1) - 1}">Xóa</button>` : ''}${['E', 'V'].includes(x.k) ? '' : `<button class="link" data-sd="${esc(x.k)}">${x.k[0] === 'H' ? 'Sửa' : 'Sửa theo QĐ'}</button>${x.sua ? `<button class="link" data-bo="${esc(x.k)}">${x.k[0] === 'H' ? 'Xóa' : 'Bỏ sửa'}</button>` : ''}`}</td>`}</tr>`).join('') || `<tr><td colspan="5" class="muted">Chưa có khoản nào</td></tr>`}</tbody><tfoot><tr><td>${la('chuyen') ? 'Tổng' : chuKQ(kq.kq)}</td><td class="r">${money(D.reduce((s, x) => s + x.a, 0))}</td><td class="r">${money(D.reduce((s, x) => s + x.b, 0))}</td><td class="r">${tienDau(kq.kq) || 0}</td>${chot ? '' : '<td></td>'}</tr></tfoot></table></div>
  ${chot || la('chuyen') ? '' : `<div class="bar"><button id="qtThu">+ Khoản phải thu thêm</button><button id="qtThem">+ Dòng theo quyết định</button></div>`}
  ${la('chuyen') ? '' : `<div class="card"><h2>Trông muộn, nộp muộn chưa thu</h2><p class="note">Chỉ nhập phần <b>chưa có</b> trong biểu phí nào.</p><div class="tbl"><table><thead><tr><th>Số lần trông muộn</th>${HP.KHUNG_TM.map(t => `<th class="r">${t}</th>`).join('')}</tr></thead><tbody>${TM.map(m => `<tr><td class="nw">Tháng ${m.slice(5)}/${m.slice(0, 4)}</td>${HP.KHUNG_TM.map((t, i) => `<td class="r"><input class="n" style="width:64px" inputmode="numeric" data-tm="${m}|tm${i + 1}" value="${num(((p.tm || {})[m] || {})['tm' + (i + 1)]) || ''}" aria-label="Trông muộn ${t} tháng ${m}" ${kh}></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="grid" style="margin-top:12px"><label class="f"><span>Số ngày nộp học phí muộn (để trống = tự đếm)</span><input class="n" inputmode="numeric" data-qf="nm" value="${esc(p.nm ?? '')}" ${kh}></label>${S.coSo === 'KM' ? '' : `<label class="f"><span>Voucher Đại sứ chưa dùng (đ)</span><input class="n" inputmode="numeric" data-qf="voucher" value="${num(p.voucher) ? money(p.voucher) : ''}" placeholder="3.000.000" ${kh}></label>`}</div>
    ${D.some(x => x.nhom === 'bus') || p.busHoan ? `<label class="qt-tich" style="margin-top:12px"><input type="checkbox" id="qtXe" ${p.busHoan || h.busHoan ? 'checked' : ''} ${kh}> Trường duyệt hoàn tiền xe buýt dù chưa đủ điều kiện</label>` : ''}</div>
  <div class="card"><h2>Tài khoản nhận tiền của phụ huynh</h2><p class="note">Không bắt buộc. Để trống thì phiếu in dòng chấm để phụ huynh tự ghi, nhập lại khi trả tiền.</p><div class="grid">${NHAN_QT.map(([k, l]) => o(k, l)).join('')}${o('ghiChu', 'Ghi chú nội bộ (không in)')}</div></div>`}
  <p class="note">Ngày nghỉ có phép lấy từ <a href="#tien-an">Sổ tiền ăn</a>, chỉ ghi các ngày đến hết ngày học cuối. Ngày lễ lấy từ lịch nghỉ trong Cài đặt; nếu Sổ tiền ăn đã cộng ngày lễ thì không tính trùng. ${chot ? '' : 'Phiếu nháp tự tính lại khi bạn sửa dữ liệu.'}</p>
  ${(p.lichSu || []).length ? `<details><summary class="muted" style="cursor:pointer">Lịch sử phiếu (${p.lichSu.length})</summary><ul style="padding-left:20px">${p.lichSu.map(x => `<li>${esc(x.luc)} – ${esc(x.viec)}${x.nguoi ? ' – ' + esc(x.nguoi) : ''}${x.lyDo ? ': ' + esc(x.lyDo) : ''}</li>`).join('')}</ul></details>` : ''}`;
  const luu = async patch => { if (await luuQT(h.ma, patch)) render(true); };
  $$('[data-qf]').forEach(e => e.onchange = () => { const k = e.dataset.qf, v = e.value.trim(); luu({ [k]: k === 'nm' ? v === '' ? '' : Math.max(0, num(v)) : k === 'voucher' ? Math.max(0, num(v)) : v, ...(k === 'ngayCuoi' && p.loai !== 'baoluu' && !p.omTu ? { ngayNghi: '' } : {}), ...(k === 'loai' ? { ngayNghi: '' } : {}) }); });
  $$('[data-qc]').forEach(e => e.onchange = () => luu({ [e.dataset.qc]: e.checked }));
  $$('[data-tm]').forEach(e => e.onchange = () => { const [m, k] = e.dataset.tm.split('|'); luu({ tm: { ...(p.tm || {}), [m]: { ...((p.tm || {})[m] || {}), [k]: Math.max(0, num(e.value)) } } }); });
  if ($('#qtHT')) $('#qtHT').onchange = async e => { const v = e.target.value, g = HP.raMacDinh(h); if (v && HP.toN(v) <= g) return toast(`Phải sau ngày tốt nghiệp ${fd(g)}`); if (await patchHS(h.ma, { hocThem: v })) luu({ ngayCuoi: v || HP.toS(g) }); };
  $$('[data-tt]').forEach(b => b.onclick = () => themThuQT(p, h, +b.dataset.tt));
  $$('[data-tx]').forEach(b => b.onclick = () => { const i = +b.dataset.tx, s = {}; for (const k in p.sua || {}) if (!/^T\d+$/.test(k)) s[k] = p.sua[k]; else { const n = +k.slice(1) - 1; if (n !== i) s['T' + (n > i ? n : n + 1)] = p.sua[k]; } luu({ thu: p.thu.filter((x, n) => n !== i), sua: s }); });
  if ($('#qtThu')) $('#qtThu').onclick = () => themThuQT(p, h, -1);
  if ($('#qtLai')) $('#qtLai').onclick = () => editHS(null, Object.fromEntries([...['ten', 'ngaySinh', 'maKH', 'tenKH', 'sdt', 'email', 'cccd', 'diaChi'].map(k => [k, h[k] || '']), ['hoSoCu', h.ma]]));
  if ($('#qtCoc')) $('#qtCoc').onchange = async e => { const v = e.target.value.trim(); if (await patchHS(h.ma, { tienCoc: v === '' ? '' : Math.max(0, num(v)), ...(v !== '' && !num(v) ? { cocTT: 'Miễn cọc' } : h.cocTT === 'Miễn cọc' ? { cocTT: 'Đang giữ' } : {}) })) render(true); };
  if ($('#qtXe')) $('#qtXe').onchange = e => luu({ busHoan: e.target.checked });
  $$('[data-sd]').forEach(b => b.onclick = () => { const k = b.dataset.sd; suaDongQT(p, kq.dong.find(x => x.k === k), k[0] === 'H' ? +k.slice(1) - 1 : undefined); });
  $$('[data-bo]').forEach(b => b.onclick = () => { const k = b.dataset.bo; if (k[0] === 'H') return luu({ them: (p.them || []).filter((x, i) => i !== +k.slice(1) - 1) }); const s = { ...p.sua }; delete s[k]; luu({ sua: s }); });
  if ($('#qtThem')) $('#qtThem').onclick = () => suaDongQT(p, null, -1);
  if ($('#qtChot')) $('#qtChot').onclick = () => chotQT(h, p, tinhQT(h, p));
  if ($('#qtMo')) $('#qtMo').onclick = () => moLaiQT(h, p);
  if ($('#qtTra')) $('#qtTra').onclick = () => traQT(h, con);
  if ($('#qtXoa')) $('#qtXoa').onclick = async () => { if (await ask('Xóa phiếu nháp', '<p>Xóa phiếu quyết toán nháp của bé? Hồ sơ và công nợ không đổi.</p>', 'Xóa') && await del(`${base()}/quyettoan/${safe(h.ma)}`)) { S.qtMa = ''; render(true); } };
  if ($('#qtPdf')) $('#qtPdf').onclick = async () => { if (!dl) return toast('Trang này chưa tải file được ở chế độ xem hiện tại'); try { await saveFile(`Quyet_toan_${safe(h.ma)}.pdf`, await vePdf([phieuHTML(h, p, kq)], $('#bpProg'))); } catch (e) { toast('Không tạo được PDF: ' + e.message, 5000); } };
}
function trangBaoCao(app, dau) {
  const y = todayS().slice(0, 4), tu = S.f.qtTu || y + '-01-01', den = S.f.qtDen || y + '-12-31', ds = Object.values(S.quyettoan).map(p => ({ p, h: hsByMa(p.ma) })).filter(x => x.h && x.p.loai !== 'chuyen' && qtChot(x.p.ma) && x.p.ngayChot >= tu && x.p.ngayChot <= den).sort((a, b) => a.p.ngayChot.localeCompare(b.p.ngayChot));
  const lay = (q, k) => dongKQ(q).filter(x => x.nhom === { A: 'hp', B: 'banTru' }[k] && x.tien > 0).reduce((s, x) => s + x.tien, 0), H = ['Mã HS', 'Họ tên', 'Loại', 'Ngày học cuối', 'Ngày chốt', 'Học phí hoàn', 'Bán trú hoàn', 'Tổng hoàn', 'Tổng thu thêm', 'Cọc hoàn', 'Cọc mất', 'Kết quả (+ trả PH)', 'Còn phải trả'];
  const D = ds.map(({ p, h }) => [h.ma, h.ten, tenLoaiQT(p), fd(p.ngayCuoi), fd(p.ngayChot), lay(p.kq, 'A'), lay(p.kq, 'B'), p.kq.hoan, p.kq.thu, p.kq.hoanCoc, p.kq.matCoc, p.kq.kq, conTraQT(h.ma)]), T = i => D.reduce((s, r) => s + num(r[i]), 0), R = misaQT(ds);
  app.innerHTML = `${dau}<div class="bar"><span>Chốt từ</span><input type="date" id="bcTu" value="${tu}" style="width:auto"><span>đến</span><input type="date" id="bcDen" value="${den}" style="width:auto"><span class="sp"></span><button id="bcX" ${ds.length ? '' : 'disabled'}>Xuất báo cáo</button></div>
  <div class="kpis"><div class="kpi"><b>${ds.length}</b><span>Bé quyết toán</span></div><div class="kpi green"><b>${money(T(7))}</b><span>Tổng hoàn</span></div><div class="kpi red"><b>${money(T(8))}</b><span>Tổng thu thêm</span></div><div class="kpi"><b>${money(T(9))}</b><span>Cọc hoàn</span></div><div class="kpi"><b>${money(T(10))}</b><span>Cọc mất</span></div></div>
  <div class="tbl"><table><thead><tr>${H.map((x, i) => `<th class="${i > 4 ? 'r' : ''}">${x}</th>`).join('')}</tr></thead><tbody>${D.map(r => `<tr class="click" data-ma="${esc(r[0])}">${r.map((v, i) => `<td class="${i > 4 ? 'r' : ''}">${i > 4 ? money(v) : esc(v)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${H.length}" class="muted">Chưa có phiếu nào được chốt trong thời gian này</td></tr>`}</tbody>${D.length ? `<tfoot><tr><td colspan="5">${D.length} bé</td>${H.slice(5).map((x, i) => `<td class="r">${money(T(i + 5))}</td>`).join('')}</tr></tfoot>` : ''}</table></div>
  <div class="card"><h2>MISA</h2><p class="note">Tiền hoàn học phí, bán trú và hoàn khác là <b>giảm doanh thu</b>, kế toán điều chỉnh hóa đơn trên MISA theo danh sách. Hoàn cọc không xuất hóa đơn. Phí phát sinh thu thêm và tiền cọc bị mất có trong file hóa đơn.</p><div class="bar"><button class="pri" id="bcG" ${ds.length ? '' : 'disabled'}>Danh sách điều chỉnh giảm</button><button id="bcDV" ${R.dv.length > 1 ? '' : 'disabled'}>File hóa đơn dịch vụ (${R.dv.length - 1} dòng)</button>${R.bh.length > 1 ? `<button id="bcBH">File đồng phục (${R.bh.length - 1} dòng)</button>` : ''}</div>${R.thieu.length ? `<p class="warn">Chưa có TK Có riêng: ${esc(R.thieu.join(', '))}. Nhập ở Cài đặt → MISA.</p>` : ''}</div>`;
  $('#bcTu').onchange = e => { S.f.qtTu = e.target.value; render(true); }; $('#bcDen').onchange = e => { S.f.qtDen = e.target.value; render(true); };
  $$('#app tr.click').forEach(tr => tr.onclick = () => { S.qtMa = tr.dataset.ma; S.tab.qt = 'phieu'; render(true); });
  $('#bcX').onclick = () => saveFile(`Quyet_toan_${S.coSo}_${tu}_${den}.xlsx`, xlsxBlob([['Quyet toan', [H, ...D, ['', 'TỔNG', '', '', '', ...H.slice(5).map((x, i) => T(i + 5))]]]]));
  $('#bcG').onclick = () => saveFile(`MISA_dieu_chinh_giam_quyet_toan_${S.coSo}.xlsx`, xlsxBlob([['Dieu chinh giam', [['Ngày chốt', 'Mã KH MISA', 'Tên khách hàng', 'Mã HS', 'Họ tên bé', 'Khoản', 'Cách tính', 'Số tiền giảm'], ...ds.flatMap(({ p, h }) => dongKQ(p.kq).filter(x => x.dc > 0 && !['no', 'coc'].includes(x.nhom)).map(x => [fd(p.ngayChot), h.maKH || '', h.tenKH || '', h.ma, h.ten, x.ten, x.sua ? `QĐ ${x.sua.qd}: ${x.sua.lyDo}` : x.cach, x.dc]))]]]));
  $('#bcDV').onclick = () => saveFile(`MISA_quyet_toan_dich_vu_${S.coSo}.xlsx`, xlsxBlob([['Ban dich vu', R.dv]]));
  if ($('#bcBH')) $('#bcBH').onclick = () => saveFile(`MISA_quyet_toan_dong_phuc_${S.coSo}.xlsx`, xlsxBlob([['Ban hang', R.bh]]));
}
function trangCoc(app, dau) {
  const f = S.f.coc ?? 'Đang giữ', A = filterHS(allHS(), S.q, { lop: S.f.lop }).map(h => ({ h, c: cocCua(h) })), chua = A.filter(x => !x.c.co && x.h.trangThai === 'Đang học'), L = f === 'chua' ? chua : A.filter(x => x.c.co && (!f || x.c.tt === f)), T = k => L.reduce((s, x) => s + x.c[k], 0);
  app.innerHTML = `${dau}<div class="kpis"><div class="kpi blue"><b>${money(A.reduce((s, x) => s + x.c.giu, 0))}</b><span>Tiền cọc đang giữ (giữ hộ, không phải doanh thu)</span></div><div class="kpi"><b>${A.filter(x => x.c.giu > 0).length}</b><span>Bé đang có cọc</span></div><div class="kpi red"><b>${chua.length}</b><span>Bé đang học chưa nhập cọc</span></div></div>
  <div class="bar"><input id="cqQ" placeholder="Tìm bé…" value="${esc(S.q)}" style="max-width:220px"><select id="cqL" style="width:auto">${optList([['', 'Tất cả lớp'], ...lopList()], S.f.lop, false)}</select><select id="cqF" style="width:auto">${optList([['', 'Mọi trạng thái cọc'], ...COC_TT, ['chua', 'Chưa nhập cọc']], f, false)}</select><span class="sp"></span><button id="cqX">Xuất Excel</button></div>
  <div class="tbl"><table><thead><tr><th>Mã</th><th>Họ tên</th><th>Lớp</th><th>Trạng thái bé</th><th>Ngày nộp cọc</th><th class="r">Tiền cọc</th><th class="r">Đã trừ phạt</th><th class="r">Đang giữ</th><th>Trạng thái cọc</th><th>Ngày xử lý</th><th>Ghi chú</th></tr></thead><tbody>${L.map(({ h, c }) => `<tr class="click" data-ma="${esc(h.ma)}"><td>${esc(h.ma)}</td><td><b>${esc(h.ten)}</b></td><td>${esc(h.lop)}</td><td>${esc(h.trangThai)}</td><td>${fd(h.ngayCoc)}</td><td class="r">${c.co ? money(c.tien) : '<span class="warn">chưa nhập</span>'}</td><td class="r">${c.phat ? money(c.phat) : ''}</td><td class="r"><b>${money(c.giu)}</b></td><td>${c.co ? `<span class="badge ${c.tt === 'Đang giữ' ? 'g' : ''}">${esc(c.tt)}</span>` : ''}</td><td>${fd(h.cocNgayXL)}</td><td class="wrap">${esc(h.cocGhiChu)}</td></tr>`).join('') || '<tr><td colspan="11" class="muted">Không có</td></tr>'}</tbody><tfoot><tr><td colspan="5">${L.length} bé</td><td class="r">${money(T('tien'))}</td><td class="r">${money(T('phat'))}</td><td class="r">${money(T('giu'))}</td><td colspan="3"></td></tr></tfoot></table></div>
  <h3>Nạp tiền cọc từ Excel</h3>${impBox('coc', `Dùng cho các bé đang học. File gồm mã HS (hoặc họ tên), số tiền cọc <b>đã thu thực tế</b>, ngày nộp. Bé được miễn cọc thì ghi 0. Mức hiện hành ${money(goiYCoc())}đ chỉ là gợi ý, sửa ở Cài đặt → Loại phí & đơn giá, không làm đổi số cọc đã lưu.`)}`;
  $('#cqQ').onchange = e => { S.q = e.target.value; render(true); }; $('#cqL').onchange = e => { S.f.lop = e.target.value; render(true); }; $('#cqF').onchange = e => { S.f.coc = e.target.value; render(true); };
  $$('#app tr.click').forEach(tr => tr.onclick = async () => { if (await chonBeUD(tr.dataset.ma)) location.hash = 'uu-dai'; });
  $('#cqX').onclick = () => saveFile(`Tien_coc_${S.coSo}.xlsx`, xlsxBlob([['Tien coc', [['Mã HS', 'Họ tên', 'Lớp', 'Trạng thái bé', 'Ngày nộp cọc', 'Tiền cọc', 'Đã trừ phạt', 'Đang giữ', 'Trạng thái cọc', 'Ngày xử lý', 'Ghi chú'], ...L.map(({ h, c }) => [h.ma, h.ten, h.lop || '', h.trangThai || '', fd(h.ngayCoc), c.co ? c.tien : '', c.phat, c.giu, c.co ? c.tt : 'Chưa nhập', fd(h.cocNgayXL), h.cocGhiChu || ''])]]]));
  bindImp('coc');
}

/* ============================================================ SỔ QUYẾT ĐỊNH RIÊNG */
function qdEntries() {
  const cf = S.cfg; const C = ctxBe(); const out = [];
  const dm = ma => (cf.dmUuDai || []).find(x => x.ma === ma) || {};
  for (const h of allHS()) {
    for (const u of (h.uuDai || []).filter(u => u.ma)) {
      const d = dm(u.ma); const p = HP.chuMuc(HP.mucUD(u, d));
      const rieng = !!u.qd || p !== HP.chuMuc(HP.mucUD(d)) || !d.qd || (u.gd || d.gd) === 'Đặc biệt';
      out.push({ h, loai: rieng ? 'Ưu đãi riêng' : 'Ưu đãi theo chính sách', rieng, nd: (d.ten || u.ma) + (u.ace && traBe(u.ace) ? ` (đi cùng ${traBe(u.ace).ten})` : ''), muc: p, tu: u.tu || h.nhapHoc || '', den: HP.toS(HP.denUD(C, u)) || '', lyDo: u.note || '', qd: u.qd || (rieng ? '' : d.qd || ''), ngayKy: u.ngayKy || '', duyet: u.duyet || '' });
    }
    if (h.ctMa) { const p = (cf.chuongTrinh || []).find(c => c.ma === h.ctMa) || {}; HP.ctRows(C, h).forEach(r => out.push({ h, loai: 'Chương trình ưu đãi', rieng: false, nd: r.ten + ' (' + (p.ten || h.ctMa) + ')', muc: HP.chuMuc(r), tu: HP.toS(r.tu), den: r.den < HP.FAR ? HP.toS(r.den) : '', lyDo: '', qd: p.qd || '', ngayKy: p.ngayQD || '', duyet: '' })); }
    for (const q of (h.qdKhac || []).filter(q => q.noiDung)) out.push({ h, loai: 'Quyết định khác', rieng: true, nd: q.noiDung, muc: q.muc || '', tu: q.tu || '', den: q.den || '', lyDo: q.lyDo || '', qd: q.qd || '', ngayKy: q.ngayKy || '', duyet: q.duyet || '' });
    const ov = [['capChung', 'Trần giảm riêng', 'pct'], ['nChung', 'Số ưu đãi tối đa riêng'], ['hpCoDinh', 'HP cố định (bỏ qua ưu đãi)', 'money'], ['capDB', 'Trần riêng khi còn UĐ đặc biệt', 'pct'], ['nDB', 'Số UĐ riêng khi còn UĐ đặc biệt']];
    const has = (h.qdKhac || []).some(q => q.noiDung && q.qd);
    (h.tranGD || []).forEach((g, i) => out.push({ h, loai: 'Cài đặt riêng của bé', rieng: true, nd: `Trần khi còn UĐ đặc biệt, giai đoạn ${i + 1}`, muc: pct(g.tran) + (num(g.so) ? `, tối đa ${g.so} ưu đãi` : ''), tu: g.tu || '', den: g.den || '', lyDo: has ? 'xem Quyết định khác' : '', qd: has ? '(xem QĐ khác)' : '', ngayKy: '', duyet: has ? '(xem QĐ khác)' : '' }));
    for (const [k, t, ty] of ov) if (num(h[k])) {
      out.push({ h, loai: 'Cài đặt riêng của bé', rieng: true, nd: t, muc: ty === 'pct' ? pct(h[k]) : ty === 'money' ? money(h[k]) : String(h[k]), tu: h.nhapHoc || '', den: '', lyDo: has ? 'xem Quyết định khác' : '', qd: has ? '(xem QĐ khác)' : '', ngayKy: '', duyet: has ? '(xem QĐ khác)' : '' });
    }
  }
  const today = HP.toN(todayS());
  out.forEach(e => { const a = e.tu ? HP.toN(e.tu) : 0, z = e.den ? HP.toN(e.den) : HP.FAR;
    e.tt = z < today ? 'Hết hạn' : a > today ? 'Sắp hiệu lực' : z - today <= 60 ? 'Sắp hết hạn' : 'Đang hiệu lực';
    e.thieu = e.rieng && !(e.qd && e.duyet); });
  return out;
}
VIEWS['so-qd'] = app => {
  const all = qdEntries(); const f = S.f; const mode = f.qd ?? 'rieng';
  let list = all.filter(e => filterHS([e.h], S.q, { lop: f.lop }).length);
  if (mode === 'rieng') list = list.filter(e => e.rieng);
  if (mode === 'thieu') list = list.filter(e => e.thieu);
  if (mode === 'het') list = list.filter(e => e.tt === 'Sắp hết hạn');
  if (mode === 'hl') list = list.filter(e => e.tt === 'Đang hiệu lực' || e.tt === 'Sắp hết hạn');
  list.sort((a, b) => String(a.h.ma).localeCompare(String(b.h.ma)) || String(a.tu).localeCompare(String(b.tu)));
  const R = all.filter(e => e.rieng);
  const ttCls = t => t === 'Hết hạn' ? '' : t === 'Sắp hết hạn' ? 'y' : t === 'Sắp hiệu lực' ? '' : 'g';
  app.innerHTML = `${ph('Sổ quyết định riêng', 'Tất cả ưu đãi và quyết định khác chính sách của từng bé, lấy thẳng từ trang "Học phí & ưu đãi từng bé". Muốn sửa: bấm tên bé.', '<button id="qdX">Xuất Excel</button>')}
  <div class="kpis"><div class="kpi"><b>${R.filter(e => e.tt === 'Đang hiệu lực' || e.tt === 'Sắp hết hạn').length}</b><span>QĐ riêng đang hiệu lực</span></div><div class="kpi red"><b>${R.filter(e => e.thieu).length}</b><span>Thiếu số QĐ hoặc người duyệt</span></div><div class="kpi"><b>${R.filter(e => e.tt === 'Sắp hết hạn').length}</b><span>Hết hạn trong 60 ngày</span></div></div>
  <div class="bar"><input id="qq" placeholder="Tìm bé…" value="${esc(S.q)}" style="max-width:240px"><select id="ql" style="width:auto">${optList([['', 'Tất cả lớp'], ...lopList()], f.lop, false)}</select>
  <select id="qm" style="width:auto">${optList([['rieng', 'Quyết định riêng (khác chính sách)'], ['thieu', 'Thiếu số QĐ / người duyệt'], ['het', 'Sắp hết hạn'], ['hl', 'Đang hiệu lực'], ['all', 'Tất cả kể cả theo chính sách']], mode, false)}</select></div>
  <div class="tbl"><table><thead><tr><th>Mã</th><th>Bé</th><th>Lớp</th><th>Loại</th><th>Nội dung</th><th>Mức</th><th>Từ</th><th>Đến</th><th>Trạng thái</th><th>Lý do</th><th>Số QĐ</th><th>Ngày ký</th><th>Người duyệt</th></tr></thead><tbody>
  ${list.map(e => `<tr class="click" data-ma="${esc(e.h.ma)}"><td class="nw">${esc(e.h.ma)}</td><td><b>${esc(e.h.ten)}</b></td><td>${esc(e.h.lop || '')}</td><td>${esc(e.loai)}</td><td>${esc(e.nd)}</td><td class="r">${esc(e.muc)}</td><td class="nw">${fd(e.tu)}</td><td class="nw">${e.den ? fd(e.den) : '—'}</td><td><span class="badge ${ttCls(e.tt)}">${e.tt}</span></td><td>${esc(e.lyDo)}</td><td>${e.qd ? esc(e.qd) : (e.rieng ? '<span class="warn">thiếu</span>' : '')}</td><td class="nw">${fd(e.ngayKy)}</td><td>${e.duyet ? esc(e.duyet) : (e.rieng ? '<span class="warn">thiếu</span>' : '')}</td></tr>`).join('') || '<tr><td colspan="13" class="muted">Không có</td></tr>'}
  </tbody></table></div>`;
  timNgay('#qq');
  $('#ql').onchange = e => { f.lop = e.target.value; render(true); };
  $('#qm').onchange = e => { f.qd = e.target.value; render(true); };
  $$('#app tr.click').forEach(tr => tr.onclick = async () => { if (await chonBeUD(tr.dataset.ma)) location.hash = 'uu-dai'; });
  $('#qdX').onclick = () => saveFile(`So_quyet_dinh_${S.coSo}.xlsx`, xlsxBlob([['So QD', [['Mã', 'Bé', 'Lớp', 'Loại', 'Nội dung', 'Mức', 'Từ', 'Đến', 'Trạng thái', 'Lý do', 'Số QĐ', 'Ngày ký', 'Người duyệt'], ...list.map(e => [e.h.ma, e.h.ten, e.h.lop || '', e.loai, e.nd, e.muc, fd(e.tu), fd(e.den), e.tt, e.lyDo, e.qd, fd(e.ngayKy), e.duyet])]]]));
};

}
