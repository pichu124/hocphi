/* Bộ máy tính học phí – dùng chung cho trang web và kiểm thử.
   Ngày lưu dạng chuỗi 'YYYY-MM-DD'. Bên trong đổi ra số ngày (UTC). */
(function (root) {
  const DAY = 86400000;
  const toN = s => { if (!s) return 0; if (typeof s === 'number') return s; const [y, m, d] = s.slice(0, 10).split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; };
  const toS = n => { if (!n) return ''; const d = new Date(n * DAY); return d.toISOString().slice(0, 10); };
  const ymd = n => { const d = new Date(n * DAY); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };
  const mk = (y, m, d) => Date.UTC(y, m - 1, d) / DAY;           // tháng tràn được xử lý như DATE() của Excel
  const eom = (n, k = 0) => { const [y, m] = ymd(n); return mk(y, m + k + 1, 0); };
  const som = (n, k = 0) => { const [y, m] = ymd(n); return mk(y, m + k, 1); };
  const wd = n => { const w = new Date(n * DAY).getUTCDay(); return w === 0 ? 7 : w; };   // 1=T2 … 7=CN
  const netdays = (a, b) => { if (b < a) return 0; let c = 0; for (let x = a; x <= b; x++) if (wd(x) < 6) c++; return c; };
  const monthsBetween = (a, b) => { const [y1, m1] = ymd(a), [y2, m2] = ymd(b); return (y2 - y1) * 12 + m2 - m1; };
  const yearsDiff = (a, b) => { const [y1, m1, d1] = ymd(a), [y2, m2, d2] = ymd(b); let y = y2 - y1; if (m2 < m1 || (m2 === m1 && d2 < d1)) y--; return y; };
  const round = (x, p) => { const f = Math.pow(10, -p); return Math.sign(x) * Math.round(Math.abs(x) / f) * f; };
  const num = v => (v === '' || v == null || isNaN(+v)) ? 0 : +v;
  const FAR = mk(2099, 12, 31), PAST = mk(2000, 1, 1);

  function ctx(cfg, coSo, kyObj) {
    const cs = (cfg.coSo || {})[coSo] || {};
    const ky = kyObj || cfg.ky || { dau: '2000-01-01', cuoi: '2000-01-01', ten: '' };
    return {
      cfg, cs, coSo,
      dau: toN(ky.dau), cuoi: toN(ky.cuoi), tenKy: ky.ten, kyId: ky.id || '',
      thang: ky.loai === 'thang',   // kỳ tháng: tháng 2, 3 của quý, chỉ dành cho bé đóng theo tháng
      truocTu: toN(ky.truocTu || cfg.kyTruocTu), truocDen: toN(ky.truocDen || cfg.kyTruocDen),
      tienAn: num(cs.tienAn), pttMoi: num(cs.pttMoi), hlMoi: num(cs.hlMoi), dgNgay: num(cs.dgNgay),
      lamTron: cfg.LamTron == null ? -3 : num(cfg.LamTron),
      ud: Object.fromEntries((cfg.dmUuDai || []).map(u => [u.ma, u])),
      ct: Object.fromEntries((cfg.chuongTrinh || []).map(c => [c.ma, c])),
      le: (cfg.ngayLe || []).map(toN).filter(Boolean),   // chỉ để tính hạn nộp và ngày học đầu tiên của tháng, KHÔNG tự hoàn bán trú
    };
  }

  // ngày ra trường mặc định 30/6 năm 6 tuổi; phụ huynh đăng ký đóng đến sau ngày đó (VD 31/7) thì bé học đến hết kỳ đóng
  const raMacDinh = h => h.ngaySinh ? mk(ymd(toN(h.ngaySinh))[0] + 6, 6, 30) : 0;
  function raGoc(h) {
    if (h.raTruong) return toN(h.raTruong);
    const g = raMacDinh(h); return g ? Math.max(g, toN(h.dongDen)) : 0;
  }
  // Phụ huynh báo trước ngày nghỉ (h.nghiDuKien): mọi khoản chỉ thu đến ngày đó. Trả 0 khi không có hoặc sau ngày ra trường
  const ngayNghi = h => { const n = toN(h.nghiDuKien), g = raGoc(h); return n && (!g || n < g) ? n : 0; };
  const raTruong = h => ngayNghi(h) || raGoc(h);
  /* Kỳ đóng khác 1/3/6/12 tháng (25/12/2026): h.dongTu – h.dongDen là khoảng phụ huynh đóng 1 lần, h.dongGoi = tính ưu đãi như gói nào (trống = tự xếp).
     Có hiệu lực khi ngày đầu tiên chưa đóng HP (J) nằm trong khoảng đó; ngoài khoảng thì theo gói h.ky. Kỳ tháng không dùng. */
  const goiTheoThang = n => n >= 12 ? 12 : n >= 6 ? 6 : 3;
  const kyRieng = (C, h, J) => { const d = toN(h.dongDen); return d && !C.thang && J >= toN(h.dongTu) && J <= d ? eom(d) : 0; };

  const coNhap = v => v !== undefined && v !== null && v !== '';
  /* Mức của ưu đãi có 3 cách tính (kt): 'pct' = giảm %, 'giam' = giảm số tiền/tháng, 'con' = học phí còn đúng số tiền/tháng.
     Lấy lớp đầu tiên có nhập mức (riêng của bé → dòng chương trình → danh mục). */
  function mucUD(...lop) {
    for (const x of lop) {
      if (x.kt === 'giam' || x.kt === 'con') { if (num(x.tien) > 0) return { kt: x.kt, tien: num(x.tien), pct: 0 }; }
      else if (coNhap(x.pct)) return { kt: 'pct', tien: 0, pct: num(x.pct) };
    }
    return { kt: 'pct', tien: 0, pct: 0 };
  }
  // kèm % tương đương trên HP gốc của bé, để xếp hạng và chặn trần chung với các ưu đãi %
  function mucTheoBe(h, ...lop) {
    const m = mucUD(...lop), goc = num(h.hpGoc);
    if (m.kt !== 'pct') m.pct = goc > 0 ? Math.max(0, Math.min(1, m.kt === 'giam' ? m.tien / goc : 1 - m.tien / goc)) : 0;
    return m;
  }
  const chuTien = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ/tháng';
  // khoản mà ưu đãi được trừ vào: trống = học phí hằng tháng; còn lại là khoản nộp 1 lần khi nhập học
  const KHOAN_NH = ['phiGhiDanh', 'phiCoc', 'phiDongPhuc', 'phiHocThu'];
  const choHocPhi = d => !KHOAN_NH.includes(d.khoan);
  const chuMuc = m => KHOAN_NH.includes(m.khoan) ? (m.kt === 'giam' ? 'giảm ' + chuTien(m.tien).slice(0, -6) : m.kt === 'con' ? 'còn ' + chuTien(m.tien).slice(0, -6) : num(m.pct) >= 1 ? 'miễn 100%' : 'giảm ' + String(Math.round(num(m.pct) * 1000) / 10).replace('.', ',') + '%') : m.kt === 'giam' ? 'giảm ' + chuTien(m.tien) : m.kt === 'con' ? 'học phí còn ' + chuTien(m.tien) : String(Math.round(num(m.pct) * 1000) / 10).replace('.', ',') + '%';

  // ưu đãi riêng của HS, đã điền mặc định từ danh mục
  function udRows(C, h) {
    return (h.uuDai || []).filter(u => u.ma && choHocPhi(C.ud[u.ma] || {})).map(u => {
      const d = C.ud[u.ma] || {};
      return {
        ma: u.ma, ten: d.ten || u.ma,
        gd: u.gd || d.gd || 'Riêng',
        ky: u.ky !== '' && u.ky != null ? num(u.ky) : num(d.ky),
        ...mucTheoBe(h, u, d),
        tu: u.tu ? toN(u.tu) : PAST, den: u.den ? toN(u.den) : FAR, denRaw: u.den ? toN(u.den) : 0,
        note: u.note || '', nguon: 'Riêng', qd: u.qd || d.qd || '', ngayKy: u.ngayKy || '', duyet: u.duyet || '',
      };
    });
  }
  // Ngày cuối của ưu đãi "th tháng" tính từ ngày nhập học: nhập học trước ngày 10 thì tháng nhập học là tháng thứ 1,
  // từ ngày 10 trở đi thì đếm từ tháng sau (quyết định 24/12/2026)
  const hanThang = (tu, th) => { const [y, m, d] = ymd(tu); return mk(y, m + th + (d < 10 ? 0 : 1), 1) - 1; };
  const ngayXetCT = h => toN(h.ngayCoc) || toN(h.nhapHoc);   // chương trình xét theo ngày đặt cọc; chưa có thì theo ngày nhập học
  const ctConHan = (p, n) => !(p.tu && n < toN(p.tu)) && !(p.den && n > toN(p.den));
  // ưu đãi theo chương trình
  function ctRows(C, h) {
    const p = C.ct[h.ctMa]; const nh = toN(h.nhapHoc);
    if (!p || !nh) return [];
    return (p.items || []).filter(i => i.ud && hopNhom(i, h) && choHocPhi(C.ud[i.ud] || {})).map(i => {
      const dd = C.ud[i.ud] || {};
      const th = num(i.thang);
      const den = th > 0 ? hanThang(nh, th) : (i.den ? toN(i.den) : FAR);
      return {
        ma: i.ud, ten: dd.ten || i.ud, gd: i.gd || dd.gd || 'Riêng',
        ky: i.ky !== '' && i.ky != null ? num(i.ky) : num(dd.ky),
        ...mucTheoBe(h, i, dd),
        tu: nh, den, denRaw: den, note: p.ten + (p.qd ? ' (QĐ ' + p.qd + ')' : ''), nguon: 'Chương trình',
      };
    });
  }

  // đối tượng của 1 dòng chương trình (cá nhân / gom nhóm / giới thiệu…); trống = ai cũng được
  const hopNhom = (i, h) => !i.nhom || (h.ctNhom || []).includes(i.nhom);

  /* Ưu đãi trừ vào khoản nộp 1 lần khi nhập học (ghi danh, đặt cọc, đồng phục, học thử): từ danh mục (chọn riêng hoặc theo chương trình)
     và từ mục "Miễn phí / tặng kèm" của chương trình. */
  function uuDaiKhoan(C, h, k) {
    const p = C.ct[h.ctMa] || {}, nh = toN(h.nhapHoc), out = [];
    const them = (ma, ky, nguon, ...lop) => { const d = C.ud[ma] || {}; if (!choHocPhi(d) && (!num(ky) || num(ky) === k)) out.push({ ma, khoan: d.khoan, ten: d.ten || ma, ...mucUD(...lop, d), nguon }); };
    const ky = (u, d) => u.ky !== '' && u.ky != null ? u.ky : (d || {}).ky;
    for (const q of p.qua || []) if (KHOAN_NH.includes(q.khoan) && hopNhom(q, h) && num(q.kyTu) <= k) out.push({ ma: '', khoan: q.khoan, ten: q.chu || 'Miễn phí', kt: 'pct', pct: 1, tien: 0, nguon: 'Chương trình', qua: true });
    for (const i of p.items || []) if (i.ud && hopNhom(i, h) && !(i.den && toN(i.den) < nh)) them(i.ud, ky(i, C.ud[i.ud]), 'Chương trình', i);
    for (const u of h.uuDai || []) if (u.ma && !(u.tu && toN(u.tu) > nh) && !(u.den && toN(u.den) < nh)) them(u.ma, ky(u, C.ud[u.ma]), 'Riêng', u);
    return out;
  }
  // số tiền từng ưu đãi trừ vào 1 khoản, trừ lần lượt trên phần còn lại nên không bao giờ âm
  function giamKhoan(L, khoan, gia) {
    let con = num(gia);
    return L.filter(x => x.khoan === khoan).map(x => { const g = Math.max(0, Math.min(con, x.kt === 'giam' ? x.tien : x.kt === 'con' ? con - x.tien : Math.round(con * num(x.pct)))); con -= g; return { ...x, giam: g }; });
  }

  /* Chính sách chung áp cho 1 tháng. 'HIENHANH' (mặc định) = tự lấy chính sách mới nhất còn hiệu lực trong các dòng "Mọi bé";
     chọn mã cụ thể thì chỉ lấy dòng của mã đó. Hết hạn mà chưa có chính sách mới thì vẫn theo chính sách gần nhất. */
  function chinhSach(C, csMa, k, E) {
    const all = (C.cfg.chinhSach || []).filter(r => num(r.ky) === k);
    const rieng = csMa && csMa !== 'HIENHANH' ? all.filter(r => r.ma === csMa) : [];
    const ds = (rieng.length ? rieng : all.filter(r => (r.pv == null ? (r.ma === 'HIENHANH' ? '' : 'chon') : r.pv) !== 'chon')).filter(r => toN(r.tu) <= E);
    const con = ds.filter(r => !r.den || toN(r.den) >= E), L = con.length ? con : ds;
    const J = Math.max(0, ...L.map(r => toN(r.tu)));
    const dung = L.filter(r => toN(r.tu) === J), ma = (dung[dung.length - 1] || {}).ma;
    return dung.filter(r => r.ma === ma);
  }

  // Tính 1 tháng: E = ngày bắt đầu tháng (hoặc ngày bắt đầu thu), k = kỳ đóng, slot1 = tháng đầu của kỳ thu
  function month(C, h, E, k, slot1, cache) {
    // học phí ấn định cao hơn hoặc bằng HP gốc của bé thì không có tác dụng
    const rows = (cache || udRows(C, h).concat(ctRows(C, h))).filter(r => r.kt !== 'con' || r.pct > 0);
    const nh = toN(h.nhapHoc);
    const namThu = nh ? Math.max(1, yearsDiff(som(nh), som(E)) + 1) : 1;
    // ưu đãi Đặc biệt chỉ thay chính sách hiện hành khi đúng gói đang đóng (VD "Đóng 12 tháng 15%" không chặn chính sách của gói 6 tháng)
    const H = rows.some(r => r.gd === 'Đặc biệt' && r.tu <= E && r.den >= E && (r.ky === 0 || r.ky === k));
    const polJ = chinhSach(C, h.csMa, k, E);
    const Kn = Math.max(0, ...polJ.filter(r => num(r.nam) <= namThu).map(r => num(r.nam)));
    const p = H ? 0 : polJ.filter(r => num(r.nam) === Kn).reduce((s, r) => s + num(r.pct), 0);
    const maxTran = Math.max(0, ...polJ.map(r => num(r.tran)));
    const maxSo = Math.max(0, ...polJ.map(r => num(r.soUD)));
    const prog = C.ct[h.ctMa] || {};
    const cap = H ? (num(h.capDB) > 0 ? num(h.capDB) : num(prog.tran) > 0 ? num(prog.tran) : 0.25)
                  : (num(h.capChung) > 0 ? num(h.capChung) : (maxTran === 0 ? 1 : maxTran));
    let N = H ? (num(h.nDB) > 0 ? num(h.nDB) : num(prog.soUD) > 0 ? num(prog.soUD) : 2)
              : (num(h.nChung) > 0 ? num(h.nChung) : (maxSo === 0 ? 2 : maxSo));
    N = Math.max(1, Math.min(3, N));
    const act = rows.filter(r => r.tu <= E && r.den >= E && (r.ky === 0 || r.ky === k));
    // "Học phí còn" = mức trường đã ấn định: thu đúng số đó, không cộng ưu đãi khác, không chặn trần (nhiều dòng thì lấy mức thấp nhất)
    const con = act.filter(r => r.kt === 'con').sort((a, b) => a.tien - b.tien)[0];
    const xep = act.filter(r => r.pct > 0).sort((a, b) => b.pct - a.pct);
    const layCS = !con && p > (xep[N - 1] ? xep[N - 1].pct : 0);
    const dung = con ? [con] : xep.slice(0, layCS ? N - 1 : N);   // các ưu đãi thực sự được tính
    // giảm % nối tiếp nhau trước, rồi trừ các khoản giảm bằng tiền
    const factor = Math.max(0, dung.reduce((f, r) => r.kt === 'giam' ? f : f * (1 - r.pct), layCS ? 1 - p : 1) - dung.reduce((t, r) => r.kt === 'giam' ? t + r.pct : t, 0));
    const disc = con ? con.pct : Math.min(1 - factor, cap), chan = !con && 1 - factor > cap + 1e-9;
    const fixed = num(h.hpCoDinh);
    const fee = fixed > 0 ? fixed : con ? con.tien : round(num(h.hpGoc) * (1 - disc), C.lamTron);
    let days = 0, dg = 0, amount = fee;
    const [, , dE] = ymd(E);
    if (slot1 && dE > 1 && E > firstSchoolDay(C, E)) {
      // nhập học giữa tháng: đơn giá ngày × số ngày T2–T6; không vượt HP 1 tháng (quyết định 21/12/2026)
      const d0 = netdays(E, eom(E));
      const goc = num(h.dgNgay) > 0 ? num(h.dgNgay) : C.dgNgay, dg0 = fixed > 0 ? 0 : disc ? round(goc * (1 - disc), C.lamTron) : goc;   // mức ngày sau giảm cũng làm tròn như mức tháng
      if (d0 * dg0 < fee) { days = d0; dg = dg0; amount = days * dg; }
    }
    const text = (con ? [con] : act).map(r => `${r.ten} ${chuMuc(r)}` + (r.ky ? ` (đóng ${r.ky}T)` : '') + (r.denRaw && r.denRaw < FAR ? ` đến ${fmtD(r.denRaw)}` : ''))
      .concat(p > 0 && !con ? [`Chính sách chung ${Math.round(p * 1000) / 10}%`] : []);
    return { E, k, namThu, H, p: layCS ? p : 0, cap, chan, N, disc, fee, days, dg, amount, text, act, dung, fixed: fixed > 0 };
  }
  // ngày học đầu tiên của tháng chứa E: ngày T2–T6 đầu tiên không phải ngày lễ
  function firstSchoolDay(C, E) {
    const end = eom(E);
    for (let x = som(E); x <= end; x++) if (wd(x) < 6 && !C.le.includes(x)) return x;
    return som(E);
  }
  // khoảng bảo lưu của bé (nếu có)
  const blRange = h => (h.blTu ? [toN(h.blTu), h.blDen ? toN(h.blDen) : FAR] : null);
  const fmtD = n => { const [y, m, d] = ymd(n); return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`; };

  function sum(arr, f) { return arr.reduce((s, x) => s + num(f(x)), 0); }

  /* Phí phát triển trường (PTT) và học liệu (HL) thu trong khoảng [a, b]. Năm học 01/7 – 30/6.
     Bé chọn cách đóng: 12 = cả năm vào tháng 7 (mặc định), 6 = tháng 7 và 1, 3 = đầu mỗi quý, 1 = từng tháng (mặc định của bé đóng HP theo tháng).
     Nhập học từ tháng 8 thì tính theo tháng từ tháng nhập học. Trả về các dòng {k:'ptt'|'hl', tu, den, nam, sl, gia, tien}. */
  function phiNam(C, h, k, a, b) {
    const cf = C.cfg, nh = toN(h.nhapHoc), G = raTruong(h), cu = nh < toN(cf.MocHSCu), them6 = !h.raTruong && G > raMacDinh(h);   // học thêm sau 30/6 năm cuối
    const p = num(h.kyPTT) || (k === 1 ? 1 : 12), out = [];
    const muc = [['ptt', cu ? num(cf.PTT_Cu) : C.pttMoi, num(cf.PTT_Thang), num(cf.PTT_ThangCu), num(h.pttThang)],
      ['hl', cu ? num(cf.HL_Cu) : C.hlMoi, num(cf.HL_Thang) || num(cf.PTT_Thang), num(cf.HL_ThangCu), num(h.hlThang)]];
    const them = (tu, den, nam, sl, i, gia) => { const tien = Math.round(sl * gia); if (tien) out.push({ k: muc[i][0], tu, den, nam, sl, gia, tien }); };
    for (let m = som(a); m <= b; m = som(m, 1)) {
      if (eom(m) < nh || (G && m >= G)) continue;
      const [y, mo] = ymd(m), fy = mo >= 7 ? y : y - 1, i7 = (mo + 5) % 12;            // tháng 7 = 0
      const le = them6 && G < mk(fy + 1, 6, 30), caNam = !le && nh < mk(fy, 8, 1),   // chỉ học vài tháng của năm học mới: thu theo tháng, không thu cả năm
         dau = Math.max(som(nh), mk(fy, 7, 1));
      if (m !== Math.max(som(m, -(i7 % p)), dau)) continue;                            // chỉ thu ở tháng đầu của mỗi đợt
      const soT = Math.min(p - i7 % p, le ? monthsBetween(m, G) + 1 : 12), den = eom(m, soT - 1);
      [0, 1].forEach(i => { const [, nam, thMoi, thCu, rieng] = muc[i];
        const thang = rieng || (cu && caNam ? thCu || round(nam / 12, -3) : thMoi);
        if (p === 1 || !caNam || rieng) them(m, den, false, soT, i, thang); else them(m, den, p === 12, 1, i, nam * p / 12); });
    }
    return out;
  }

  // Tính cả kỳ cho 1 HS. data: {lichsu, sothu, tienan, phatsinh, dongphuc}
  function billing(C, h, data) {
    const out = { ma: h.ma, warn: [] };
    const act = h.trangThai === 'Đang học';
    const nh = toN(h.nhapHoc);
    const G = raTruong(h);
    const ls = (data.lichsu || []).filter(x => x.ma === h.ma);
    const paidTo = Math.max(0, ...ls.map(x => toN(x.den)));
    out.paidTo = paidTo;
    const J = Math.max(C.dau, paidTo + 1, nh), Dn = kyRieng(C, h, J), soRieng = Dn ? monthsBetween(J, Dn) + 1 : 0;
    const k = Dn ? num(h.dongGoi) || goiTheoThang(soRieng) : num(h.ky);   // gói để xét ưu đãi
    out.kyRieng = soRieng;
    // bé đóng theo tháng: kỳ quý chỉ thu tháng đầu quý (mọi khoản trừ xe buýt), tháng 2 và 3 thu ở kỳ tháng (quyết định 24/12/2026)
    const theoThang = k === 1, coKy = !C.thang || theoThang;
    const cuoi = theoThang ? Math.min(C.cuoi, eom(C.dau)) : C.cuoi;
    out.cuoi = cuoi;
    const off = (ymd(J)[1] - 1) % 3;
    // gói 6, 12 tháng đóng lệch quý thì quy tròn về cuối quý; riêng lần đóng đầu của bé mới thu đúng số tháng của gói
    const lanDau = J === nh && paidTo < nh;
    const L = Dn ? soRieng : k <= 1 ? 1 : k === 3 ? 3 - off : off === 0 || lanDau ? k : off === 1 ? k - 1 : k + 1;
    const M = eom(J, L - 1);
    const Nn = G ? Math.min(M, G) : M;
    const O = (!act || k === 0 || !coKy || J > cuoi || Nn < J) ? 0 : monthsBetween(J, Nn) + 1;
    /* Bé báo nghỉ sớm: đóng ít tháng hơn gói thì xét ưu đãi theo số tháng thực đóng (đăng ký gói 12 mà chỉ đóng 2 tháng thì như gói 3) */
    const nghiSom = ngayNghi(h), cat = !!nghiSom && O > 0 && Nn < M, kUD = cat && !Dn && k > 3 ? Math.min(k, goiTheoThang(O)) : k;
    out.nghiSom = nghiSom; out.catNghi = cat;
    Object.assign(out, { J, L, M, N: Nn, O, G, k: kUD });
    // ưu đãi đặt cho đúng số tháng đang đóng (VD "đóng 9 tháng") cũng được tính
    const cache = udRows(C, h).concat(ctRows(C, h)).map(r => Dn && r.ky && r.ky === soRieng ? { ...r, ky: k } : r);
    out.months = [];
    for (let b = 1; b <= O; b++) {
      const E = b === 1 ? J : som(J, b - 1);
      out.months.push(Object.assign(month(C, h, E, kUD, b === 1, cache), { soRieng: soRieng || (cat ? O : 0) }));
    }
    out.hp = sum(out.months, m => m.amount);
    // nhóm dòng học phí theo mức
    out.hpLines = [];
    for (const m of out.months) {
      const isDay = m.days > 0;
      const last = out.hpLines[out.hpLines.length - 1];
      if (!isDay && last && !last.day && last.price === m.fee) { last.qty++; last.den = eom(m.E); last.amount += m.amount; }
      else out.hpLines.push({ day: isDay, tu: m.E, den: eom(m.E), qty: isDay ? m.days : 1, price: isDay ? m.dg : m.fee, amount: m.amount, disc: m.disc, text: m.text });
    }
    out.udDoan = udDoan(out.months, Nn, G);
    out.ud = out.udDoan.map(d => (out.udDoan.length > 1 ? `Từ ${fmtD(d.tu)} đến ${fmtD(d.den)}: ` : '') + (d.muc.join(', ') || 'không có ưu đãi') + (d.chan ? ` (tối đa ${d.chan})` : '')).join('; ');
    // bán trú
    const btFrom = Math.max(C.dau, nh, data.btDaThu ? toN(data.btDaThu) + 1 : 0), btTo = G ? Math.min(cuoi, G) : cuoi;
    out.btTu = btFrom; out.btDen = btTo;
    out.btDays = act && coKy ? Math.max(0, netdays(btFrom, btTo) - blDays(h, btFrom, btTo)) : 0;
    out.banTru = out.btDays * C.tienAn;
    const soThangKy = monthsBetween(C.dau, C.cuoi) + 1;
    // xe buýt: thu trước cả quý, tính theo số tháng đăng ký, tròn nửa tháng (quyết định 22/12/2026)
    out.busThang = act && !C.thang && num(h.xeBus) ? busMonths(h, C.dau, C.cuoi) : 0;
    out.bus = num(h.xeBus) * out.busThang;
    out.soThangKy = soThangKy;
    // phát sinh kỳ
    const ps = (data.phatsinh || []).filter(x => x.ma === h.ma && (C.kyId ? x.kyId === C.kyId : (!x.kyTen || x.kyTen === C.tenKy)));
    const P = f => sum(ps, x => x[f]);
    // PTT / học liệu
    out.namRows = act && coKy ? phiNam(C, h, num(h.ky), C.dau, cuoi) : [];
    out.adjPTT = P('ptt'); out.adjHL = P('hl');
    out.ptt = sum(out.namRows.filter(x => x.k === 'ptt'), x => x.tien) + out.adjPTT;
    out.hl = sum(out.namRows.filter(x => x.k === 'hl'), x => x.tien) + out.adjHL;
    out.dpList = (data.dongphuc || []).filter(x => x.ma === h.ma && (C.kyId ? x.kyId === C.kyId : x.kyTen === C.tenKy));
    out.dongPhuc = sum(out.dpList, x => num(x.sl) * num(x.gia));
    const cf = C.cfg;
    out.tm = [P('tm1'), P('tm2'), P('tm3'), P('tm4'), P('tm5')];
    out.trongMuon = out.tm[0] * num(cf.TM1) + out.tm[1] * num(cf.TM2) + out.tm[2] * num(cf.TM3) + out.tm[3] * num(cf.TM4) + out.tm[4] * num(cf.TM5);
    out.nmDays = P('nm'); out.nopMuon = out.nmDays * num(cf.PhiNopMuon);
    out.clb = P('clb');
    out.khac = P('khac'); out.khacND = ps.map(x => x.khacND).filter(Boolean).join(', ');
    // các khoản nộp 1 lần khi nhập học (chuyển từ Biểu phí nhập học): thu 1 lần, ở kỳ đầu tiên tính cho bé kể từ ngày nhập học
    out.nhLines = h.phiNH && !data.phiNHXong && coKy && nh <= cuoi ? h.phiNH.map(x => ({ ...x, tien: num(x.gia) - num(x.giam) })) : [];
    out.phiNH = sum(out.nhLines, x => x.tien);
    // xe buýt kỳ trước: đăng ký thêm giữa kỳ thì thu thêm; hủy, bảo lưu, nghỉ học thì KHÔNG hoàn, trừ khi trường duyệt (h.busHoan)
    const qt1 = C.truocTu || som(C.dau, -3), qt2 = C.truocDen || C.dau - 1;
    const tr0 = data.truoc, tr = C.thang ? null : tr0;   // biểu phí kỳ trước của bé: {btDays, tu, den, bus, busThang}; null = kỳ trước không có trong phần mềm
    out.busDCThang = 0; out.busDCGia = 0; out.busKhongHoan = 0;
    if (tr && num(h.xeBus)) {
      const daThu = num(tr.busThang), d = busMonths(h, qt1, qt2) - daThu;
      if (d < 0 && !h.busHoan) out.busKhongHoan = -d;
      else if (d < 0 || (d > 0 && h.busTu && toN(h.busTu) >= qt1)) { out.busDCThang = d; out.busDCGia = daThu ? num(tr.bus) / daThu : num(h.xeBus); }
    }
    out.busDC = out.busDCThang * out.busDCGia;   // dương: thu thêm, âm: hoàn
    out.tongThu = out.hp + out.banTru + out.bus + Math.max(0, out.busDC) + out.ptt + out.hl + out.dongPhuc + out.trongMuon + out.nopMuon + out.khac + out.clb + out.phiNH;
    /* Hoàn bán trú của lần thu trước: quý trước, hoặc tháng trước nếu bé đóng theo tháng.
       Ngày lễ KHÔNG tự hoàn: văn phòng cộng ngày lễ vào ô "Nghỉ có phép" của Sổ tiền ăn (quyết định 24/12/2026). */
    const kt1 = tr0 && tr0.tu ? toN(tr0.tu) : theoThang ? som(C.dau, -1) : qt1, kt2 = tr0 && tr0.den ? toN(tr0.den) : theoThang ? C.dau - 1 : qt2;
    out.kt1 = kt1; out.kt2 = kt2; out.qt1 = qt1; out.qt2 = qt2;
    const ta = (data.tienan || {})[h.ma] || {};
    const nghi = h.trangThai === 'Nghỉ học' || h.trangThai === 'Ra trường', bl = blRange(h);
    let cp = 0, kp = 0, an = 0, coAn = false; out.thieuAn = []; out.lechAn = []; out.cpThang = {};
    if (coKy) for (let m0 = som(kt1); m0 <= kt2; m0 = som(m0, 1)) {
      const key = toS(m0).slice(0, 7), r = ta[key] || {}, hoc = schoolDays(C, h, m0), du = netdays(Math.max(m0, nh), eom(m0));
      cp += num(r.cp); kp += num(r.kp); out.cpThang[key] = num(r.cp);
      if (coNhap(r.an)) { an += num(r.an); coAn = true; if (soNgayLech(hoc, r)) out.lechAn.push(key); }
      else {
        an += Math.max(0, hoc - num(r.cp) - num(r.kp));
        if (hoc > 0 && hoc < du && (bl || (nghi && h.raTruong))) out.thieuAn.push(key);   // tháng học dở: cần kế toán nhập
      }
    }
    // Bảo lưu / nghỉ học giữa kỳ: hoàn = ngày đã thu − ngày ăn thực tế − ngày nghỉ không phép
    const giuaKy = (bl && bl[0] <= kt2 && bl[1] >= kt1) || (nghi && h.raTruong && G >= kt1 && G < kt2) || (coAn && !act);
    out.dcDays = 0;
    if (coKy && giuaKy) {
      // kỳ trước không có trong phần mềm (kỳ đầu tiên): coi như đã thu đủ kỳ, trừ khi bé vốn đã bảo lưu/nghỉ từ trước kỳ đó
      const daThu = tr0 ? num(tr0.btDays) : (bl && bl[0] <= kt1) || (nghi && G && G < kt1) ? 0
        : netdays(Math.max(kt1, nh), nghi || !G ? kt2 : Math.min(kt2, G));
      out.daThuBT = daThu; out.dcDays = daThu - an - cp - kp;
    }
    if (!out.dcDays) out.thieuAn = out.daThuBT ? out.thieuAn : [];
    /* Ngày nghỉ có phép nhập (hoặc sửa) sau khi tháng đó đã được hoàn ở kỳ trước: chỉ hoàn phần chưa hoàn, mỗi ngày đúng 1 lần.
       data.cpDaHoan = {'2027-01': số ngày các kỳ trước đã hoàn}; out.cpThang ghi số ngày kỳ này hoàn cho từng tháng. */
    out.cpMuon = 0; out.thangMuon = [];
    if (coKy) for (const [key, da] of Object.entries(data.cpDaHoan || {})) if (!(key in out.cpThang)) {
      const d = num((ta[key] || {}).cp) - num(da); if (d) { out.cpMuon += d; out.thangMuon.push(key); out.cpThang[key] = d; }
    }
    cp += P('adjCP') + out.cpMuon;
    out.cpDays = cp;
    out.hoanBT = (cp + out.dcDays) * C.tienAn;
    out.hoanKhac = P('hoan'); out.hoanND = ps.map(x => x.hoanND).filter(Boolean).join(', ');
    out.tongHoan = out.hoanBT + out.hoanKhac + Math.max(0, -out.busDC);
    out.phaiNop = out.tongThu - out.tongHoan;
    const st = (data.sothu || []).filter(x => x.ma === h.ma);
    out.daNop = sum(st.filter(x => C.kyId ? x.kyId === C.kyId : x.kyTen === C.tenKy), x => x.tien);
    out.conLai = out.phaiNop - out.daNop;
    out.noCu = sum(ls, x => x.phaiNop) - sum(st, x => x.tien) + out.daNop;
    // cảnh báo
    const w = out.warn;
    if (!num(h.hpGoc) && !num(h.hpCoDinh)) w.push('Thiếu HP gốc');
    const levels = new Set(out.months.filter(m => !m.days).map(m => m.fee));
    if (O > 0 && levels.size > 1) w.push('HP đổi mức trong kỳ (ưu đãi bắt đầu/hết hạn)');
    if (act && !G) w.push('Chưa có ngày sinh');
    if (h.trangThai === 'Bảo lưu' && !h.blTu) w.push('Bảo lưu: chưa nhập ngày bảo lưu từ/đến');
    if (nghi && h.trangThai === 'Nghỉ học' && !h.raTruong) w.push('Nghỉ học: chưa nhập ngày nghỉ (ô Ngày ra trường)');
    if (act && nghiSom && nghiSom <= C.cuoi) w.push(`Bé nghỉ dự kiến ngày ${fmtD(nghiSom)}: ${nghiSom < C.dau ? 'kỳ này không thu, cần làm quyết toán' : 'chỉ thu học phí, bán trú, xe buýt đến ngày này'}${cat && kUD !== k ? `, ưu đãi xét như gói ${kUD} tháng` : ''}`);
    else if (O > 0 && Nn < M) w.push(cat ? `Bé nghỉ dự kiến ngày ${fmtD(nghiSom)}: học phí chỉ thu đến ngày này` : 'Năm cuối: rút kỳ đến ngày ra trường');
    if (out.cpMuon) w.push(`Hoàn bán trú bổ sung ${out.cpMuon} ngày của tháng ${out.thangMuon.map(m => m.slice(5) + '/' + m.slice(0, 4)).join(', ')} (Sổ tiền ăn nhập sau khi đã chốt kỳ trước)`);
    if (act && O === 0 && J > cuoi) w.push('Đã đóng HP hết kỳ này');
    if (out.phaiNop !== 0 && !h.maKH) w.push('Chưa có mã KH MISA');
    if (h.ctMa) {
      const p = C.ct[h.ctMa];
      if (!p) w.push('Mã chương trình UĐ sai');
      else if (!h.ctNgoaiLe && !ctConHan(p, ngayXetCT(h))) w.push(`${h.ngayCoc ? 'Ngày đặt cọc' : 'Ngày nhập học (chưa nhập ngày đặt cọc)'} ngoài thời gian chương trình. Là ngoại lệ thì tích "Ngoại lệ" ở trang ưu đãi của bé`);
    }
    return out;
  }

  /* QUYẾT TOÁN khi bé nghỉ học / ra trường (yêu cầu 26/12/2026, quy tắc mục 2.10). Mọi số là đề xuất theo chính sách; dòng nào có quyết định riêng thì lấy số của quyết định.
     p: phiếu {loai: 'nghi' | 'ra', ngayDon, ngayCuoi, busHoan, ps, sua: {A: {tien, …}}, them: [{nd, tien, …}]}
     d: {thang: [[ 'yyyy-mm', tiền tháng, gói ]] học phí đã tính cho phụ huynh, theo tháng,
         bt: [{tu, den, days, gia}] các lần đã thu bán trú, cpDaHoan, daDC: ngày đã hoàn sau ngày nghỉ, tienan: {thang: {cp, kp}},
         xe: [{dau, cuoi, thang, tien}] các quý đã thu xe chưa đối chiếu, ps: phát sinh đã ghi mà chưa vào kỳ nào, no: công nợ (+ là phụ huynh còn nợ), coc: {tien, phat, tt}}
     Tiền: dương = hoàn cho phụ huynh, âm = thu thêm. */
  const HOAN_HP = { 3: 0.6, 6: 0.7, 12: 0.8 }, BAO_TRUOC = 30;
  function quyetToan(C, h, p, d) {
    const cf = C.cfg, ra = p.loai === 'ra', cuoi = toN(p.ngayCuoi), don = toN(p.ngayDon), nh = toN(h.nhapHoc), w = [], dong = [], T = n => chuTien(n).replace('/tháng', '');
    const duBao = !!don && cuoi + 1 - don >= BAO_TRUOC;   // đơn 10/12, học cuối 08/01: ngày nghỉ đầu tiên 09/01 là ngày thứ 30
    const them = (k, ten, tien, cach, x) => { const s = (p.sua || {})[k], tt = s ? num(s.tien) : Math.round(tien); dong.push({ k, ten, tien: tt, goc: Math.round(tien), cach, ...(s ? { sua: { ...s } } : {}), ...x }); return tt; };
    // A. học phí còn dư: chỉ tháng tròn
    // bé đóng theo tháng (con giáo viên, gần như miễn học phí): hoàn 100% các tháng sau ngày nghỉ, không xét báo trước
    const tron = n => ymd(n)[2] === 1 ? n : som(n, 1), moc = ra ? cuoi + 1 : Math.max(don + BAO_TRUOC, cuoi + 1), tuT = tron(moc), tuC = tron(cuoi + 1);
    const thang = d.thang || [], theoThang = x => !ra && num(x[2]) === 1, con = thang.filter(x => toN(x[0] + '-01') >= (theoThang(x) ? tuC : tuT)), conGoi = con.filter(x => !theoThang(x));
    const pc = g => num(cf['HoanHP' + g]) || HOAN_HP[g], goiCua = x => x[2] >= 12 ? 12 : x[2] >= 6 ? 6 : 3, mm = m => m.slice(5) + '/' + m.slice(0, 4);
    const xetGoi = ra || (duBao && conGoi.length > 1), tyLe = x => ra || theoThang(x) ? 1 : xetGoi ? pc(goiCua(x)) : 0;
    const gom = (L, t) => L.reduce((N, x) => { const l = N[N.length - 1], k = t ? tyLe(x) : 1; if (l && l.gia === x[1] && l.t === k) { l.n++; l.den = x[0]; } else N.push({ n: 1, gia: x[1], t: k, tu: x[0], den: x[0] }); return N; }, []);
    const hpHoan = con.filter(tyLe).map(x => [x[0], Math.round(x[1] * tyLe(x))]), nhom = gom(con.filter(tyLe), 1), tA = hpHoan.reduce((s, x) => s + x[1], 0);
    const khong = !don ? 'chưa có đơn xin nghỉ' : !duBao ? `báo trước chưa đủ ${BAO_TRUOC} ngày` : 'chỉ còn 1 tháng tròn, chính sách yêu cầu trên 1 tháng';
    them('A', 'Học phí đã đóng còn dư', tA, hpHoan.length ? nhom.map(x => `${x.n} tháng (${mm(x.tu)}${x.n > 1 ? ' – ' + mm(x.den) : ''}) × ${T(x.gia)}${x.t === 1 ? '' : ` × ${Math.round(x.t * 1000) / 10}%`}`).join(' + ') + (ra || !conGoi.length ? '' : `, tính từ ${fmtD(moc)}`)
      : !con.length ? 'Không còn tháng tròn nào đã đóng' + (ra ? ' sau ngày học cuối' : ` từ ${fmtD(moc)}`) : `Không hoàn: ${khong}`,
      { hpHoan, soThang: hpHoan.length, ct: { dong: gom(thang.filter(x => x[0] >= (d.tuThang || ''))), hoc: gom(thang.filter(x => x[0] >= (d.tuThang || '') && !con.includes(x))), du: gom(con), hoan: nhom, khong: con.length && !hpHoan.length ? khong : '', baoTruoc: con.length > 0 && tuT > tuC } });
    // B. bán trú: ngày có phép (gồm lễ) chưa hoàn + ngày đã thu sau khi nghỉ
    const mocBT = ra ? cuoi + 1 : don ? Math.max(cuoi, don) + 1 : FAR, denCP = Math.max(cuoi, don && !ra ? don : 0), ta = d.tienan || {}, da = d.cpDaHoan || {};
    let tB = 0; const cB = [], thangCP = {}, bHoan = [], bThu = []; for (const b of d.bt || []) {
      const a = toN(b.tu), z = toN(b.den), dem = netdays(a, z), sot = dem - num(b.days);   // sot: ngày bảo lưu đã trừ sẵn lúc thu
      if (!num(b.days)) continue;
      const sau = Math.min(num(b.days), Math.max(0, netdays(Math.max(a, mocBT), z) + (mocBT > a ? blDays(h, a, Math.min(z, mocBT - 1)) : 0) - sot));
      if (z >= toN((d.tuThang || '0001-01') + '-01')) bThu.push({ tu: b.tu, den: b.den, sl: num(b.days), gia: num(b.gia) });
      if (sau) { bHoan.push({ nd: `Ngày đã thu sau khi bé nghỉ (từ ${fmtD(Math.max(a, mocBT))} đến ${fmtD(z)})`, sl: sau, gia: num(b.gia) }); tB += sau * num(b.gia); cB.push(`${sau} ngày đã thu sau ngày nghỉ (đến ${fmtD(z)}) × ${T(b.gia)}`); }
      for (let m = som(a); m <= Math.min(z, denCP); m = som(m, 1)) { const key = toS(m).slice(0, 7); if (!(key in da)) thangCP[key] = num((ta[key] || {}).cp); }
    }
    for (const key of Object.keys(da)) { const x = num((ta[key] || {}).cp) - num(da[key]); if (x) thangCP[key] = x; }
    const cpN = Object.values(thangCP).reduce((a, b) => a + b, 0), cpM = Object.keys(thangCP).filter(k => thangCP[k]).sort();
    if (cpN) { bHoan.unshift({ nd: `Ngày nghỉ có phép, nghỉ lễ chưa hoàn (tháng ${cpM.map(mm).join(', ')})`, sl: cpN, gia: C.tienAn }); tB += cpN * C.tienAn; cB.unshift(`${cpN} ngày nghỉ có phép, nghỉ lễ chưa hoàn (tháng ${cpM.map(mm).join(', ')}) × ${T(C.tienAn)}`); }
    for (const key of Object.keys(thangCP)) { const m = toN(key + '-01'), r = ta[key] || {}, hoc = netdays(Math.max(m, nh), Math.min(eom(m), denCP)); if (num(r.cp) + num(r.kp) > hoc) w.push(`Sổ tiền ăn tháng ${mm(key)}: nghỉ ${num(r.cp) + num(r.kp)} ngày, nhiều hơn ${hoc} ngày học trước khi nghỉ. Chỉ ghi các ngày đến ${fmtD(denCP)}, nếu không sẽ hoàn trùng`);
      const le = C.le.filter(x => som(x) === m && x >= nh && x <= denCP && wd(x) < 6).length; if (le > num(r.cp)) w.push(`Tháng ${mm(key)} có ${le} ngày lễ trước khi bé nghỉ, Sổ tiền ăn mới ghi ${num(r.cp)} ngày nghỉ có phép: cộng thêm ngày lễ để được hoàn`); }
    const adj = (d.ps || []).reduce((t, o) => t + num(o.adjCP), 0); if (adj) { bHoan.push({ nd: 'Điều chỉnh số ngày', sl: adj, gia: C.tienAn }); tB += adj * C.tienAn; cB.push(`điều chỉnh ${adj} ngày ghi ở Phát sinh`); }
    if (num(d.daDC)) { bHoan.push({ nd: 'Trừ ngày đã hoàn ở biểu phí trước', sl: -num(d.daDC), gia: C.tienAn }); tB -= num(d.daDC) * C.tienAn; cB.push(`trừ ${num(d.daDC)} ngày đã hoàn ở biểu phí trước`); }
    them('B', 'Phí dịch vụ bán trú', tB, cB.join(' + ') || 'Không có ngày nào phải hoàn', { cpThang: thangCP, ct: { thu: bThu, hoan: bHoan } });
    // C. xe buýt: mặc định không hoàn (quyết định 22/12/2026), trường duyệt mới hoàn
    let tC = 0, thua = 0; const duyetXe = !!(p.busHoan || h.busHoan), hc = { ...h, raTruong: p.ngayCuoi, nghiDuKien: '' };
    for (const x of d.xe || []) { const t = num(x.thang) - busMonths(hc, toN(x.dau), toN(x.cuoi)), g = num(x.thang) ? num(x.tien) / num(x.thang) : num(h.xeBus);
      if (t > 0) { thua += t; if (duyetXe) tC += t * g; } else if (t < 0 && h.busTu && toN(h.busTu) >= toN(x.dau)) tC += t * g; }
    const so = n => String(n).replace('.', ',');
    if (tC || thua) them('C', 'Phí xe buýt', tC, thua ? duyetXe ? `Hoàn ${so(thua)} tháng đã thu, bé không đi (trường duyệt)` : `Đã thu dư ${so(thua)} tháng, không hoàn theo quy tắc${duBao ? '. Đã báo trước 30 ngày: trường có thể duyệt hoàn' : ''}` : 'Thu thêm phần đăng ký giữa kỳ');
    // D. phát sinh chưa thu
    const X = {}; for (const o of [p.ps || {}, ...(d.ps || [])]) for (const k in o) if (typeof o[k] === 'number' || /^-?[\d.]+$/.test(o[k])) X[k] = num(X[k]) + num(o[k]);
    const gTM = [1, 2, 3, 4, 5].map(i => num(cf['TM' + i])), kD = ['17h30–17h59', '18h00–18h14', '18h15–18h29', '18h30–19h29', '19h30–20h29'], psL = [];
    kD.forEach((t, i) => { const n = num(X['tm' + (i + 1)]); if (n) psL.push({ i: i === 4 ? 16 : 8 + i, ten: `Trông muộn ${t}`, sl: n, gia: gTM[i] }); });
    if (num(X.nm)) psL.push({ i: 12, ten: 'Nộp học phí muộn (ngày)', sl: num(X.nm), gia: num(cf.PhiNopMuon) });
    if (num(X.clb)) psL.push({ i: 20, ten: 'CLB thứ 7', sl: 1, gia: num(X.clb) });
    const chu = k => [p.ps || {}, ...(d.ps || [])].map(o => o[k]).filter(Boolean).join(', ');
    if (num(X.khac)) psL.push({ i: 13, ten: 'Phí khác' + (chu('khacND') ? `: ${chu('khacND')}` : ''), sl: 1, gia: num(X.khac) });
    if (num(X.ptt)) psL.push({ i: 14, ten: 'Phí phát triển trường (điều chỉnh)', sl: 1, gia: num(X.ptt) });
    if (num(X.hl)) psL.push({ i: 15, ten: 'Học liệu (điều chỉnh)', sl: 1, gia: num(X.hl) });
    for (const x of d.dp || []) psL.push({ dp: x, ten: `Đồng phục: ${x.ten}`, sl: num(x.sl), gia: num(x.gia) });
    const thu = psL.reduce((s, x) => s + x.sl * x.gia, 0), voucher = num(X.hoan);
    them('D', 'Phí phát sinh chưa thu', -thu, psL.map(x => `${x.ten}: ${so(x.sl)} × ${T(x.gia)}`).join('; ') || 'Không có', { ps: psL });
    if (voucher) them('D2', 'Hoàn khác, voucher chưa trừ', voucher, chu('hoanND') || 'Đã ghi ở mục Phát sinh');
    // E. công nợ
    const no = Math.round(num(d.no)); them('E', no > 0 ? 'Công nợ cũ còn thiếu' : 'Tiền nộp thừa', -no, no ? `Theo sổ công nợ đến ngày quyết toán` : 'Không còn nợ, không nộp thừa');
    them('F', 'Phí phát triển trường, học liệu, đồng phục', 0, 'Không hoàn theo chính sách');
    // G. đặt cọc
    const c = d.coc || {}, giu = Math.max(0, num(c.tien) - num(c.phat)), con1 = !c.tt || c.tt === 'Đang giữ', duNam = nh && yearsDiff(nh, cuoi + 1) >= 1, hoanCoc = con1 && duNam && (ra || duBao);
    const thoi = `học từ ${fmtD(nh)} đến ${fmtD(cuoi)}`, tG = them('G', 'Tiền đặt cọc', hoanCoc ? giu : 0, !con1 ? `Cọc ${c.tt.toLowerCase()}, không còn giữ` : !num(c.tien) ? 'Bé không có tiền cọc' : `Đang giữ ${T(giu)}${num(c.phat) ? ` (cọc ${T(c.tien)}, đã trừ phạt ${T(c.phat)})` : ''}: ${hoanCoc ? `hoàn, ${thoi} (đủ 1 năm)${ra ? '' : ', báo trước đủ 30 ngày'}` : `mất cọc vì ${[duNam ? '' : `${thoi}, chưa đủ 1 năm`, ra || duBao ? '' : 'báo trước chưa đủ 30 ngày'].filter(Boolean).join('; ')}`}`, { ct: { coc: num(c.tien), phat: num(c.phat), mat: con1 && giu && !hoanCoc ? [duNam ? '' : 'học chưa đủ 1 năm', ra || duBao ? '' : `báo trước chưa đủ ${BAO_TRUOC} ngày`].filter(Boolean).join(' và ') : '' } });
    const matCoc = con1 ? Math.max(0, giu - Math.max(0, tG)) : 0;
    (p.them || []).filter(x => x.nd || num(x.tien)).forEach((x, i) => dong.push({ k: 'H' + (i + 1), ten: x.nd || 'Điều chỉnh', tien: Math.round(num(x.tien)), goc: 0, cach: x.lyDo || '', sua: { ...x } }));
    // nhắc việc
    if (!ra && !don) w.push('Chưa nhập ngày nhận đơn: học phí, đặt cọc và tiền ăn sau ngày nghỉ đang tính là không hoàn');
    if (!ra && don > cuoi) w.push(`Đơn nộp sau khi bé đã nghỉ: tiền ăn chỉ hoàn từ sau ngày nhận đơn ${fmtD(don)}; các ngày trước đó chỉ hoàn nếu ghi "Nghỉ có phép" ở Sổ tiền ăn`);
    if (ra && raMacDinh(h) && cuoi < raMacDinh(h) - 31) w.push(`Bé ra trường theo tuổi ngày ${fmtD(raMacDinh(h))}, nghỉ sớm hơn 1 tháng. Nếu là nghỉ giữa chừng thì chọn "Nghỉ học giữa chừng" (hoàn 60/70/80%, phải báo trước 30 ngày)`);
    if (ra && con1 && giu && !duNam) w.push('Bé ra trường nhưng học chưa đủ 1 năm nên theo chính sách mất cọc. Trường muốn hoàn thì sửa dòng Đặt cọc kèm quyết định');
    if (no > 0 && tA) w.push('Phụ huynh còn nợ mà vẫn có học phí dư: % hoàn chỉ dành cho tiền ĐÃ đóng. Nếu các tháng sau ngày nghỉ chưa đóng tiền, xét giảm nợ bằng dòng điều chỉnh kèm quyết định');
    const hoan = dong.reduce((s, x) => s + Math.max(0, x.tien), 0), thuT = -dong.reduce((s, x) => s + Math.min(0, x.tien), 0), kq = hoan - thuT;
    return { dong, hoan, thu: thuT, kq, duBao, moc, matCoc, hoanCoc: Math.max(0, tG), giuCoc: con1 ? giu : 0, butToan: -kq - no, warn: w };   // butToan: ghi vào công nợ để số dư = −kq
  }

  // Các đoạn ưu đãi của kỳ học phí, để ghi lên biểu phí: [{tu, den, muc:['Cư dân tòa nhà 5%'], chan:'15%'}]
  function udDoan(months, het, G) {
    const L = [], pc = x => String(Math.round(x * 1000) / 10).replace('.', ',') + '%';
    for (const m of months) {
      const key = m.fixed ? '' : m.dung.map(r => r.ma + r.kt + r.pct + r.nguon).join('|') + '#' + m.p + '#' + m.chan, last = L[L.length - 1];
      if (last && last.key === key) { last.den = Math.min(eom(m.E), het); last.m.push(m); } else L.push({ key, tu: m.E, den: Math.min(eom(m.E), het), m: [m] });
    }
    return L.map(d => { const m = d.m[0], han = r => (r.den >= FAR || (G && r.den >= G) ? ' đến khi ra trường' : ' đến ' + fmtD(r.den));
      const muc = m.fixed ? [] : m.dung.map(r => `${r.ten} ${chuMuc(r)}${L.length > 1 ? '' : han(r)}`).concat(m.p ? [`Đóng ${m.soRieng || m.k} tháng ${pc(m.p)} (chính sách hiện hành${m.soRieng && m.soRieng !== m.k ? `, theo gói ${m.k} tháng` : ''})`] : []);
      return { tu: d.tu, den: d.den, muc, chan: m.chan && !m.fixed ? pc(m.cap) : '' }; });
  }
  // Số tháng đăng ký xe trong [a, b], tính tròn theo nửa tháng (01–15 và 16–cuối tháng), không tính theo ngày.
  // Xe buýt không được bảo lưu nên không trừ tháng bảo lưu.
  function busMonths(h, a, b) {
    const s0 = Math.max(a, toN(h.nhapHoc), h.busTu ? toN(h.busTu) : 0), e0 = Math.min(b, raTruong(h) || FAR, h.busDen ? toN(h.busDen) : FAR);
    let n = 0;
    for (let m0 = som(a); m0 <= b; m0 = som(m0, 1))
      for (const [s, e] of [[m0, m0 + 14], [m0 + 15, eom(m0)]]) if (Math.max(s, s0) <= Math.min(e, e0)) n += 0.5;
    return n;
  }
  // hạn nộp: n ngày làm việc (T2–T6, trừ ngày nghỉ lễ) sau ngày d
  function workdaysAfter(d, n, le = []) {
    while (n > 0) { d++; if (wd(d) < 6 && !le.includes(d)) n--; }
    return d;
  }
  // Sổ tiền ăn 1 tháng: (có phép + không phép + ăn thực tế) − số ngày học của tháng (kể cả lễ). 0 = khớp, > 0 = thừa, < 0 = thiếu
  function soNgayLech(hoc, r) { const n = num(r.cp) + num(r.kp); return coNhap(r.an) ? n + num(r.an) - hoc : Math.max(0, n - hoc); }
  function blDays(h, a, b) {
    const bl = blRange(h); if (!bl) return 0;
    return netdays(Math.max(a, bl[0]), Math.min(b, bl[1]));
  }
  function schoolDays(C, h, m0) {
    const nh = toN(h.nhapHoc), G = raTruong(h) || FAR;
    const a = Math.max(m0, nh), b = Math.min(eom(m0), G);
    return b < a ? 0 : netdays(a, b) - blDays(h, a, b);
  }

  // lộ trình học phí từng tháng đến khi ra trường (tối đa n tháng)
  function roadmap(C, h, fromN, n, k) {
    const nh = toN(h.nhapHoc); const G = raTruong(h);
    const cache = udRows(C, h).concat(ctRows(C, h));
    const res = []; let E = som(Math.max(fromN, nh || fromN));
    const kk = k || num(h.ky) || 3;
    for (let i = 0; i < n; i++) {
      if (G && E > G) break;
      res.push(month(C, h, Math.max(E, nh), kk, false, cache));   // tháng đầu xét ưu đãi từ ngày nhập học
      E = som(E, 1);
    }
    return res;
  }

  const API = { ngayNghi, quyetToan, HOAN_HP, HOAN_HP_CFG: Object.fromEntries(Object.entries(HOAN_HP).map(([k, v]) => ['HoanHP' + k, v])), toN, toS, ymd, mk, eom, som, wd, netdays, monthsBetween, round, num, fmtD, ctx, raTruong, raMacDinh, kyRieng, goiTheoThang, mucUD, chuMuc, KHOAN_NH, uuDaiKhoan, giamKhoan, chinhSach, udRows, ctRows, hanThang, ngayXetCT, ctConHan, hopNhom, month, billing, soNgayLech, schoolDays, busMonths, workdaysAfter, roadmap, FAR, PAST };
  if (typeof module !== 'undefined') module.exports = API; else root.HP = API;
})(this);
