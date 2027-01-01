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
  // bỏ đuôi số lẻ của máy tính (502.499,99999… là 502.500) rồi mới làm tròn
  const round = (x, p) => { const f = Math.pow(10, -p); return Math.sign(x) * Math.round(Math.round(Math.abs(x) * 100) / 100 / f) * f; };
  const num = v => (v === '' || v == null || isNaN(+v)) ? 0 : +v;
  const FAR = mk(2099, 12, 31), PAST = mk(2000, 1, 1);

  // tim: hàm tra hồ sơ theo mã HS, để biết ngày ra trường của anh/chị/em đi kèm ưu đãi
  function ctx(cfg, coSo, kyObj, tim) {
    const cs = (cfg.coSo || {})[coSo] || {};
    const ky = kyObj || cfg.ky || { dau: '2000-01-01', cuoi: '2000-01-01', ten: '' };
    return {
      cfg, cs, coSo, tim,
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
    if (h.hocThem && toN(h.hocThem) > Math.max(toN(h.raTruong), raMacDinh(h))) return toN(h.hocThem);   // học thêm sau tốt nghiệp (28/12/2026)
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

  // ngày bắt đầu tính học phí: nhập học vào cuối tuần cuối tháng (tháng đó không còn ngày T2–T6) thì từ đầu tháng sau (trường chốt 01/01/2027)
  const batDauHP = h => { const nh = toN(h.nhapHoc); return nh && !netdays(nh, eom(nh)) ? som(nh, 1) : nh; };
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

  /* Ưu đãi anh chị em (30/12/2026): u.ace = mã HS của anh/chị/em đi kèm; ưu đãi hết khi bé đó ra trường hoặc nghỉ.
     Có thêm "Đến ngày" thì lấy ngày sớm hơn. Trả 0 khi không giới hạn. */
  function denUD(C, u) {
    const a = u.ace && C.tim ? C.tim(u.ace) : null, L = [u.den ? toN(u.den) : 0, a ? raTruong(a) : 0].filter(Boolean);
    return L.length ? Math.min(...L) : 0;
  }
  // ưu đãi riêng của HS, đã điền mặc định từ danh mục
  function udRows(C, h) {
    return (h.uuDai || []).filter(u => u.ma && choHocPhi(C.ud[u.ma] || {})).map(u => {
      const d = C.ud[u.ma] || {}, het = denUD(C, u);
      return {
        ma: u.ma, ten: d.ten || u.ma,
        gd: u.gd || d.gd || 'Riêng',
        ky: u.ky !== '' && u.ky != null ? num(u.ky) : num(d.ky),
        ...mucTheoBe(h, u, d),
        tu: u.tu ? toN(u.tu) : PAST, den: het || FAR, denRaw: het, ace: u.ace || '',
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

  /* Trần khi còn ưu đãi đặc biệt, mỗi giai đoạn một mức (30/12/2026). Thứ tự: giai đoạn đặt riêng cho bé (h.tranGD) → trần riêng của bé (h.capDB)
     → trần của chương trình theo năm thứ 1, 2, 3 kể từ ngày nhập học (năm để trống thì như năm trước) → 25%. */
  function tranDB(h, prog, E, nh) {
    const g = (h.tranGD || []).find(x => (x.tu || x.den) && toN(x.tu) <= E && (!x.den || toN(x.den) >= E)) || {};
    const nam = !nh || E <= hanThang(nh, 12) ? 1 : E <= hanThang(nh, 24) ? 2 : 3, ct = (nam > 2 && num(prog.tran3)) || (nam > 1 && num(prog.tran2)) || num(prog.tran);
    return { cap: num(g.tran) || num(h.capDB) || ct || 0.25, so: num(g.so) || num(h.nDB) || num(prog.soUD) || 2 };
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
    const db = tranDB(h, prog, E, nh);
    const cap = H ? db.cap
                  : (num(h.capChung) > 0 ? num(h.capChung) : (maxTran === 0 ? 1 : maxTran));
    let N = H ? db.so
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
    const cf = C.cfg, nh = toN(h.nhapHoc), G = raTruong(h), cu = nh < toN(cf.MocHSCu), them6 = (!h.raTruong || !!h.hocThem) && G > raMacDinh(h);   // học thêm sau 30/6 năm cuối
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

  /* Phí phát sinh tự thêm trong Cài đặt: cfg.phiPS = [{ma, ten, dvt, gia}], số lượng ghi ở Phát sinh, ô x_<ma>. Không có đơn giá thì ô đó là số tiền. */
  const phiThem = (cfg, lay) => (cfg.phiPS || []).filter(p => p.ma && p.ten).map(p => { const v = num(lay('x_' + p.ma)), gia = num(p.gia); return { ma: p.ma, ten: p.ten, dvt: gia ? p.dvt || 'Lần' : '', sl: gia ? v : 1, gia: gia || v, tien: gia ? Math.round(v * gia) : v }; }).filter(x => x.tien);

  // Tính cả kỳ cho 1 HS. data: {lichsu, sothu, tienan, phatsinh, dongphuc}
  function billing(C, h, data) {
    const out = { ma: h.ma, warn: [] };
    const act = h.trangThai === 'Đang học';
    const nh = toN(h.nhapHoc);
    const G = raTruong(h);
    const ls = (data.lichsu || []).filter(x => x.ma === h.ma);
    const paidTo = Math.max(0, ...ls.map(x => toN(x.den)));
    out.paidTo = paidTo;
    const nhHP = batDauHP(h), J = Math.max(C.dau, paidTo + 1, nhHP), Dn = kyRieng(C, h, J), soRieng = Dn ? monthsBetween(J, Dn) + 1 : 0;
    const k = Dn ? num(h.dongGoi) || goiTheoThang(soRieng) : num(h.ky);   // gói để xét ưu đãi
    out.kyRieng = soRieng;
    // bé đóng theo tháng: kỳ quý chỉ thu tháng đầu quý (mọi khoản trừ xe buýt), tháng 2 và 3 thu ở kỳ tháng (quyết định 24/12/2026)
    const theoThang = k === 1, coKy = !C.thang || theoThang;
    const cuoi = theoThang ? Math.min(C.cuoi, eom(C.dau)) : C.cuoi;
    out.cuoi = cuoi;
    const off = (ymd(J)[1] - 1) % 3;
    // gói 6, 12 tháng đóng lệch quý thì quy tròn về cuối quý; riêng lần đóng đầu của bé mới thu đúng số tháng của gói
    const lanDau = J === nhHP && paidTo < nh, truocKy = lanDau && !theoThang && nhHP > nh && nh >= C.dau && nh <= cuoi;   // truocKy: nhập học cuối quý, gói tính từ quý sau nhưng thu luôn lúc nhập học
    const L = Dn ? soRieng : k <= 1 ? 1 : k === 3 ? 3 - off : off === 0 || lanDau ? k : off === 1 ? k - 1 : k + 1;
    const M = eom(J, L - 1);
    const Nn = G ? Math.min(M, G) : M;
    const O = (!act || k === 0 || !coKy || (J > cuoi && !truocKy) || Nn < J) ? 0 : monthsBetween(J, Nn) + 1;
    /* Bé báo nghỉ sớm: đóng ít tháng hơn gói thì xét ưu đãi theo số tháng thực đóng (đăng ký gói 12 mà chỉ đóng 2 tháng thì như gói 3) */
    const nghiSom = ngayNghi(h), cat = !!nghiSom && O > 0 && Nn < M, kUD = cat && !Dn && k > 3 ? Math.min(k, goiTheoThang(O)) : k;
    out.nghiSom = nghiSom; out.catNghi = cat;
    out.thieuGoi = !cat && !Dn && k >= 6 && O > 0 && O < Math.min(L, k);   // bé tốt nghiệp trước khi hết gói 6, 12 tháng: không thu đủ gói được (30/12/2026)
    Object.assign(out, { J, L, M, N: Nn, O, G, k: kUD });
    // ưu đãi đặt cho đúng số tháng đang đóng (VD "đóng 9 tháng") cũng được tính
    const cache = udRows(C, h).concat(ctRows(C, h)).map(r => Dn && r.ky && r.ky === soRieng ? { ...r, ky: k } : r);
    out.months = [];
    for (let b = 1; b <= O; b++) {
      const E = b === 1 ? J : som(J, b - 1);
      out.months.push(Object.assign(laHocThem(h, E) ? hpHocThem(C, h, E) : month(C, h, E, kUD, b === 1, cache), { soRieng: soRieng || (cat ? O : 0) }));
    }
    out.hp = sum(out.months, m => m.amount);
    // nhóm dòng học phí theo mức
    out.hpLines = [];
    for (const m of out.months) {
      if (!m.amount) continue;   // nhập học rơi vào cuối tuần cuối tháng: không có ngày học nào, không in dòng 0đ
      const isDay = m.days > 0;
      const last = out.hpLines[out.hpLines.length - 1];
      if (!isDay && last && !last.day && last.price === m.fee) { last.qty++; last.den = eom(m.E); last.amount += m.amount; }
      else out.hpLines.push({ day: isDay, tu: m.E, den: eom(m.E), qty: isDay ? m.days : 1, price: isDay ? m.dg : m.fee, amount: m.amount, disc: m.disc, text: m.text });
    }
    out.udDoan = udDoan(out.months, Nn, G);
    out.ud = out.udDoan.map(d => (out.udDoan.length > 1 ? `Từ ${fmtD(d.tu)} đến ${fmtD(d.den)}: ` : '') + (d.muc.join(', ') || 'không có ưu đãi') + (d.chan ? ` (tối đa ${d.chan})` : '')).join('; ');
    // bán trú
    const cd = toN(h.chuyenDen), btFrom = Math.max(C.dau, nh, cd, data.btDaThu ? toN(data.btDaThu) + 1 : 0), btTo = G ? Math.min(cuoi, G) : cuoi;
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
    out.namRows = act && coKy ? phiNam(C, h, num(h.ky), Math.max(C.dau, cd && som(cd)), cuoi) : [];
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
    out.phiThem = phiThem(cf, P); out.khacTay = P('khac'); out.khac = out.khacTay + sum(out.phiThem, x => x.tien); out.khacND = ps.map(x => x.khacND).filter(Boolean).join(', ');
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
    /* Hoàn theo đơn giá phụ huynh đã nộp cho tháng đó (trường chốt 01/01/2027). data.giaBT = {'2027-01': đơn giá lúc thu}; tháng không có biểu phí trong phần mềm thì theo giá hiện tại */
    const giaThang = key => num((data.giaBT || {})[key]) || C.tienAn;
    out.giaHoan = giaThang(Object.keys(out.cpThang).find(k => num((data.giaBT || {})[k])));
    out.cpMuon = 0; out.thangMuon = []; out.muonGia = [];
    if (coKy) for (const [key, da] of Object.entries(data.cpDaHoan || {})) if (!(key in out.cpThang)) {
      const d = num((ta[key] || {}).cp) - num(da); if (d) { const gia = giaThang(key), g = out.muonGia.find(x => x.gia === gia); out.cpMuon += d; out.thangMuon.push(key); out.cpThang[key] = d; if (g) { g.ngay += d; g.thang.push(key); } else out.muonGia.push({ gia, ngay: d, thang: [key] }); }
    }
    cp += P('adjCP') + out.cpMuon;
    out.cpDays = cp;
    out.hoanBT = (cp - out.cpMuon + out.dcDays) * out.giaHoan + sum(out.muonGia, x => x.ngay * x.gia);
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
    else if (O > 0 && Nn < M) w.push(cat ? `Bé nghỉ dự kiến ngày ${fmtD(nghiSom)}: học phí chỉ thu đến ngày này` : out.thieuGoi ? `Bé tốt nghiệp ${fmtD(G)}, chỉ còn ${O} tháng: không thể tính gói ${k} tháng. Chọn gói ${O >= 6 ? '6 tháng, ' : ''}3 tháng hoặc "Kỳ khác" đóng đến ngày ra trường` : 'Năm cuối: rút kỳ đến ngày ra trường');
    if (out.cpMuon) w.push(`Hoàn bán trú bổ sung ${out.cpMuon} ngày của tháng ${out.thangMuon.map(m => m.slice(5) + '/' + m.slice(0, 4)).join(', ')} (Sổ tiền ăn nhập sau khi đã chốt kỳ trước)`);
    if (nhHP > nh && nh >= C.dau && nh <= C.cuoi && act) w.push(`Nhập học ${fmtD(nh)} vào cuối tuần cuối tháng: học phí tính từ ${fmtD(nhHP)}`);
    if (act && O === 0 && J > cuoi && paidTo >= cuoi) w.push('Đã đóng HP hết kỳ này');
    if (out.phaiNop !== 0 && !h.maKH) w.push('Chưa có mã KH MISA');
    if (h.ctMa) {
      const p = C.ct[h.ctMa];
      if (!p) w.push('Mã chương trình UĐ sai');
      else if (!h.ctNgoaiLe && !ctConHan(p, ngayXetCT(h))) w.push(`${h.ngayCoc ? 'Ngày đặt cọc' : 'Ngày nhập học (chưa nhập ngày đặt cọc)'} ngoài thời gian chương trình. Là ngoại lệ thì tích "Ngoại lệ" ở trang ưu đãi của bé`);
    }
    return out;
  }

  /* QUYẾT TOÁN khi bé nghỉ học / ra trường: yêu cầu bản 3 (28/12/2026), quy tắc mục 2.10, 16 ca kiểm tra ở tests/quyet-toan.test.js.
     Mỗi dòng: a = phụ huynh đã nộp, b = phí thực tế phải thu, tien = a − b (dương: trường hoàn), goc = tien theo chính sách, dc = phần làm công nợ thay đổi, ct = các câu giải thích in trên phiếu.
     p: phiếu {loai: nghi | ra | chuadi | truong | baoluu | chuyen, ngayDon, baoSom (báo trước 7h00), ngayCuoi, ngayNghi, omTu, omDen, tm: {thang: {tm1..5}}, nm, thu: [], voucher, busHoan, sua: {khóa: {kieu, …}}, them: []}
     d: {bp: [{id, ten, dau, cuoi, thang: [['yyyy-mm', tiền, gói]], bt: {tu, den, days, gia}, xe: {dau, cuoi, thang, tien}, dong: [{nhom, ten, tien, thang?}], phaiNop, han, nopDu, nmDays}] các biểu phí theo thứ tự thời gian,
         thangCu: tháng đã đóng trước khi dùng phần mềm, no: công nợ (+ là còn nợ), cpDaHoan, daDC, tienan, coc: {tien, phat, tt}, ps, dp: phát sinh chưa vào biểu phí nào, pttDen} */
  const HOAN_HP = { 3: 0.6, 6: 0.7, 12: 0.8 }, BAO_TRUOC = 30, KHUNG_TM = ['17h30–17h59', '18h00–18h14', '18h15–18h29', '18h30–19h29', '19h30–20h29'], NHOM_THU = { ptt: ['ptt', 14], hl: ['hl', 15], clb: ['clb', 20], dongPhuc: ['dongPhuc', 13], bus: ['bus', 5], nopMuon: ['nopMuon', 12] };
  // số tiền của 1 dòng sau quyết định riêng; g = số theo chính sách
  function theoQD(g, s) {
    if (s.kieu === 'mien') return g < 0 ? 0 : g;
    if (s.kieu === 'pct') return g < 0 ? Math.round(g * (1 - num(s.pct) / 100)) || 0 : g;
    if (s.kieu === 'giam') return g < 0 ? Math.min(0, g + num(s.giam)) : g;
    if (s.kieu === 'sl') return Math.round((g < 0 ? -1 : 1) * num(s.sl) * num(s.gia)) || 0;
    return Math.round(num(s.tien));
  }
  // Học phí 1 tháng học thêm sau tốt nghiệp: HP gốc, ưu đãi như bé đóng quý (2 ưu đãi cao nhất, trần 15%), bỏ mọi ưu đãi gắn với kỳ đóng và chính sách đồng hành
  function hpHocThem(C, h, E) {
    const L = udRows(C, h).concat(ctRows(C, h)).filter(r => !r.ky && !/đồng hành/i.test(String(r.ten).normalize('NFC')));
    return month({ ...C, cfg: { ...C.cfg, chinhSach: [] } }, { ...h, capChung: 0.15, nChung: 2, capDB: 0.15, nDB: 2, tranGD: [] }, E, 3, false, L);
  }
  const laHocThem = (h, E) => !!h.hocThem && raMacDinh(h) > 0 && E > raMacDinh(h) && E <= toN(h.hocThem);
  function quyetToan(C, h, p, d) {
    const cf = C.cfg, loai = p.loai || 'nghi', la = (...x) => x.includes(loai), chua = la('chuadi'), nh = toN(h.nhapHoc), cuoi = chua ? nh - 1 : toN(p.ngayCuoi), don = toN(p.ngayDon), w = [], dong = [];
    const T = n => chuTien(n).replace('đ/tháng', ''), so = n => String(n).replace('.', ','), key = n => toS(n).slice(0, 7), hai = n => String(n).padStart(2, '0'), dm = n => { const x = ymd(n); return `${hai(x[2])}/${hai(x[1])}`; };
    const khoang = (a, z) => a === z ? dm(a) : som(a) === som(z) ? `${hai(ymd(a)[2])}–${dm(z)}` : `${dm(a)}–${dm(z)}`, hoaDau = s => s[0].toUpperCase() + s.slice(1);
    const tenThang = L => { const [y1, m1] = L[0].split('-').map(Number), [y2, m2] = L[L.length - 1].split('-').map(Number); return L.length === 1 ? `tháng ${m1}/${y1}` : y1 === y2 ? `tháng ${m1}–${m2}/${y1}` : `tháng ${m1}/${y1} – ${m2}/${y2}`; };
    const nghi1 = la('chuyen') ? workdaysAfter(cuoi, 1, C.le) : Math.max(cuoi + 1, la('nghi', 'baoluu') ? toN(p.ngayNghi) || (la('baoluu') && h.blDen ? toN(h.blDen) + 1 : 0) : 0);   // ngày nghỉ đầu tiên
    const soBao = don ? nghi1 - don : 0, duBao = !!don && soBao >= BAO_TRUOC, mHoc = key(som(la('chuyen') ? nghi1 : cuoi)), conLai = m => chua || (la('chuyen') ? m >= mHoc : m > mHoc);
    const them = (k, nhom, ten, a, b, so1, ct, x) => {
      const goc = Math.round(a - b) || 0, s = (p.sua || {})[k], tien = s ? theoQD(goc, s) : goc; if (!Math.round(a) && !Math.round(b) && !s && !Math.round(so1)) return 0;
      ct = ct.filter(Boolean); a = Math.round(a) || 0; dong.push({ k, nhom, ten, a, b: a - tien || 0, tien, goc, dc: tien - Math.round(so1) || 0, ct, cach: ct.join('. '), ...(s ? { sua: { ...s } } : {}), ...x }); return tien; };

    // Biểu phí nào chưa nộp: công nợ tính vào biểu phí mới nhất trước (tiền nộp trừ nợ cũ trước). b.quy = số đã nộp một phần, chia lần lượt vào từng khoản
    const no = Math.round(num(d.no)), BP = (d.bp || []).map(b => ({ ...b, thang: b.thang || [], dong: b.dong || [] })); let conNo = Math.max(0, no);
    for (const b of [...BP].reverse()) { b.u = Math.min(conNo, Math.max(0, num(b.phaiNop))); if (b.u < 1) b.u = 0; conNo -= b.u; b.quy = b.u ? num(b.phaiNop) - b.u : 0; b.motPhan = b.quy >= 1; b.tt = b.u ? `${b.ten} ${b.motPhan ? `mới nộp ${T(b.quy)} trên ${T(b.phaiNop)}` : 'chưa nộp'}` : ''; }
    const lay = (b, n) => { const t = Math.min(b.quy, Math.max(0, n)); b.quy -= t; return t; };
    const quyDau = n => { const [y, m] = ymd(n); return mk(y, m - (m - 1) % 3, 1); }, tuThang = d.tuThang || key(quyDau(Math.max(cuoi, nh)));

    // 1. Học phí
    const om = m => !!p.omTu && m >= p.omTu.slice(0, 7) && m <= (p.omDen || p.omTu).slice(0, 7), pc = g => num(cf['HoanHP' + g]) || HOAN_HP[g];
    const TH = [...(d.thangCu || []).map(x => ({ m: x[0], gia: num(x[1]), goi: num(x[2]) })), ...BP.flatMap(b => b.thang.map(x => ({ m: x[0], gia: num(x[1]), goi: num(x[2]), b })))].sort((x, y) => x.m < y.m ? -1 : 1);
    const daNop = TH.filter(x => !(x.b && x.b.u)), chuaNop = TH.filter(x => x.b && x.b.u), con = daNop.filter(x => conLai(x.m) && !om(x.m)), conGoi = con.filter(x => x.goi !== 1);
    const het = la('ra', 'chuadi', 'truong', 'chuyen'), xet = duBao && conGoi.length >= 2, tyLe = x => het || x.goi === 1 ? 1 : xet ? pc(x.goi >= 12 ? 12 : x.goi >= 6 ? 6 : 3) : 0;
    const tong = L => L.reduce((s, x) => s + x.gia, 0), gom = (L, f = x => x.gia) => L.reduce((N, x) => { const g = N[N.length - 1]; if (g && f(g[0]) === f(x) && monthsBetween(toN(g[g.length - 1].m + '-01'), toN(x.m + '-01')) === 1) g.push(x); else N.push([x]); return N; }, []);
    const nhan = g => g.length > 1 ? `${g.length} tháng × ${T(g[0].gia)} = ${T(tong(g))}` : T(g[0].gia), ten = g => tenThang(g.map(x => x.m));
    const hien = daNop.filter(x => x.m >= tuThang || conLai(x.m)), hoanHP = con.reduce((s, x) => s + Math.round(x.gia * tyLe(x)), 0), thuHP = tong(chuaNop.filter(x => !conLai(x.m)));
    let tra = 0; for (const b of BP) if (b.u) tra += lay(b, tong(chuaNop.filter(x => x.b === b)));
    const cHP = [];
    if (hien.length) {
      gom(hien).forEach(g => cHP.push(`Đã nộp: ${ten(g)}, ${nhan(g)}`));
      gom(hien.filter(x => !conLai(x.m))).forEach(g => cHP.push(`${hoaDau(ten(g))} (đã học): ${nhan(g)}`));
      gom(hien.filter(x => conLai(x.m) && om(x.m))).forEach(g => cHP.push(`${hoaDau(ten(g))} (nghỉ ốm): ${nhan(g)}`));
      gom(con).forEach(g => cHP.push(`${hoaDau(ten(g))} (chưa học): ${nhan(g)}`));
      gom(con.filter(tyLe), x => `${x.gia}/${x.goi}`).forEach(g => { const t = tyLe(g[0]), S0 = tong(g), H = g.reduce((s, x) => s + Math.round(x.gia * t), 0), goi = g[0].goi;
        cHP.push(t === 1 ? la('chuyen') ? `Chuyển sang cơ sở mới 100% = ${T(H)}` : `Hoàn 100% = ${T(H)}` : `Đóng gói ${goi} tháng nên được hoàn ${so(Math.round(t * 1000) / 10)}% = ${T(H)}. Phần không hoàn ${so(Math.round((1 - t) * 1000) / 10)}% = ${T(S0 - H)}`); });
      if (con.some(x => !tyLe(x))) cHP.push(`Không hoàn vì ${!don ? la('baoluu') ? 'phụ huynh không báo khi hết hạn bảo lưu' : 'chưa có đơn hoặc tin nhắn báo nghỉ' : !duBao ? `báo trước chưa đủ ${BAO_TRUOC} ngày` : 'còn dưới 2 tháng tròn'}`);
    }
    for (const b of BP) if (b.u && b.thang.length) { const L = chuaNop.filter(x => x.b === b), bo = L.filter(x => conLai(x.m)); cHP.push(b.tt); gom(L.filter(x => !conLai(x.m))).forEach(g => cHP.push(`${hoaDau(ten(g))} (đã học): ${nhan(g)}`)); if (bo.length) cHP.push(`${hoaDau(ten(bo))}: không thu, vì phụ huynh chưa nộp${b.motPhan ? ' đủ' : ''} và bé không học`); }
    them('A', 'hp', 'Học phí', tong(hien) + tra, tong(hien) - hoanHP + thuHP, tra - tong(chuaNop), cHP, { hpHoan: [...con.filter(tyLe).map(x => [x.m, Math.round(x.gia * tyLe(x))]), ...chuaNop.filter(x => conLai(x.m)).map(x => [x.m, x.gia])] });
    const OM = TH.filter(x => om(x.m) && (!(x.b && x.b.u) || !conLai(x.m))); if (OM.length) them('OM', 'hp', 'Miễn học phí nghỉ ốm', 0, -Math.round(tong(OM) * 0.7), 0, gom(OM).map(g => `${hoaDau(ten(g))}: ${nhan(g)}, miễn 70%`));

    // 2. Tiền ăn: ngày nghỉ có phép và ngày lễ của kỳ gần nhất + mọi ngày đã thu sau khi nghỉ
    const mocBT = het || la('baoluu') || p.omTu || (don && don <= cuoi) ? cuoi + 1 : don ? don + (p.baoSom ? 0 : 1) : FAR, denCP = mocBT === FAR ? cuoi : mocBT - 1, ta = d.tienan || {}, da = d.cpDaHoan || {}, bl = blRange(h);
    const ngayLe = (a, z) => C.le.filter(x => x >= Math.max(a, nh) && x <= z && wd(x) < 6 && !(bl && x >= bl[0] && x <= bl[1])).sort((x, y) => x - y);
    const phepLe = (a, z) => { const le = [], ph = []; for (let m = som(a); m <= z; m = som(m, 1)) { const k = key(m); if (k in da) continue; const L = ngayLe(Math.max(m, a), Math.min(eom(m), z)), cp = num((ta[k] || {}).cp); le.push(...L); if (cp > L.length) ph.push([k, cp - L.length]);
      if (k in ta && cp < L.length) w.push(`Lệch ngày lễ tháng ${k.slice(5)}/${k.slice(0, 4)}: lịch nghỉ có ${L.length} ngày (${L.map(dm).join(', ')}), Sổ tiền ăn ghi ${cp} ngày nghỉ có phép (phải gồm cả lễ). Nhà trường kiểm tra lại; phiếu đang tạm tính ${L.length} ngày`);
      const kd = num((ta[k] || {}).cp) + num((ta[k] || {}).kp), hoc = netdays(Math.max(m, nh), Math.min(eom(m), denCP)); if (kd > hoc) w.push(`Sổ tiền ăn tháng ${k.slice(5)}/${k.slice(0, 4)}: nghỉ ${kd} ngày, nhiều hơn ${hoc} ngày học trước khi nghỉ. Chỉ ghi các ngày đến ${fmtD(denCP)}, nếu không sẽ hoàn trùng`); } return { le, ph, n: le.length + ph.reduce((s, x) => s + x[1], 0) }; };
    const tenKyAn = (a, z) => { const [y, m] = ymd(a); return som(a) === som(z) ? `tháng ${m}/${y}` : quyDau(a) === quyDau(z) ? `quý ${['I', 'II', 'III', 'IV'][(m - 1) / 3 | 0]}/${y}` : `${fmtD(a)} – ${fmtD(z)}`; };
    const BT = BP.filter(b => b.bt && num(b.bt.days)), cuoiBT = BT.reduce((x, b) => !x || b.bt.den > x.bt.den ? b : x, null), adj = (d.ps || []).reduce((t, o) => t + num(o.adjCP), 0); let truDC = num(d.daDC);
    for (const b of BT) {
      const a = toN(b.bt.tu), z = toN(b.bt.den), days = num(b.bt.days), gia = num(b.bt.gia), sot = netdays(a, z) - days, mot = b === cuoiBT;   // sot: ngày bảo lưu đã trừ sẵn lúc thu
      let sau = Math.min(days, Math.max(0, netdays(Math.max(a, mocBT), z) + (mocBT > a ? blDays(h, a, Math.min(z, mocBT - 1)) : 0) - sot)); const t = Math.min(sau, truDC); sau -= t; truDC -= t;
      const f = phepLe(a, Math.min(z, denCP)), hoan = Math.min(days, sau + f.n + (mot ? adj : 0)); if (!b.u && !hoan && b.bt.den < tuThang) continue;
      const anN = days - hoan, ngang = !het && don > cuoi && mocBT > cuoi + 1 && mocBT < FAR, bo = ngang ? netdays(Math.max(a, cuoi + 1), Math.min(z, mocBT - 1)) - ngayLe(cuoi + 1, mocBT - 1).length : 0;
      let d1 = Math.max(a, nh); while (d1 <= z && (wd(d1) > 5 || C.le.includes(d1))) d1++; const d2 = Math.min(z, cuoi);
      const phep = f.ph.reduce((s, x) => s + x[1], 0) + (mot ? adj : 0), gomC = [f.le.length ? `ngày lễ ${f.le.map(dm).join(', ')}` : '', phep ? `${phep} ngày nghỉ có phép` : '', sau ? chua ? `${sau} ngày bé chưa đi học` : ngang ? `${sau} ngày từ ${dm(mocBT)}` : `${sau} ngày sau khi nghỉ` : ''].filter(Boolean);
      const anT = anN > 0 ? `Bé ăn ${Math.max(0, anN - bo)} ngày${d2 >= d1 ? ` (${khoang(d1, d2)})` : ''} × ${T(gia)} = ${T(Math.max(0, anN - bo) * gia)}` : '', boT = bo > 0 ? `Không hoàn ${bo} ngày nghỉ trước khi báo (${khoang(cuoi + 1 + (wd(cuoi + 1) === 6 ? 2 : wd(cuoi + 1) === 7 ? 1 : 0), Math.min(z, mocBT - 1))})` : '', t1 = b.u ? lay(b, days * gia) : 0;
      const ct = b.u ? [b.tt, anT + (f.le.length ? `. Không tính ngày lễ ${f.le.map(dm).join(', ')}` : ''), phep ? `Không tính ${phep} ngày nghỉ có phép` : '', boT.replace('Không hoàn', 'Vẫn tính')]
        : [`Đã nộp: ${days} ngày × ${T(gia)} = ${T(days * gia)}`, anT, boT, hoan ? `Được hoàn ${hoan} ngày × ${T(gia)} = ${T(hoan * gia)}, gồm ${gomC.join(' và ').replace(/ và (?=.* và )/g, ', ')}` : 'Không có ngày nào phải hoàn'];
      them(mot ? 'B' : 'B_' + b.id, 'banTru', `Tiền ăn ${tenKyAn(a, z)}`, b.u ? t1 : days * gia, (days - hoan) * gia, b.u ? t1 - days * gia : 0, ct);
    }
    for (const k of Object.keys(da).sort()) { const x = num((ta[k] || {}).cp) - num(da[k]); if (x) w.push(`Sổ tiền ăn tháng ${k.slice(5)}/${k.slice(0, 4)} ghi ${num((ta[k] || {}).cp)} ngày nghỉ có phép, biểu phí đã hoàn ${num(da[k])} ngày. Phiếu không hoàn lại kỳ trước; nếu còn thiếu thật thì thêm dòng điều chỉnh`); }

    // 3. Xe buýt: hoàn các tháng đã thu khi không đi từ 30 ngày và báo trước 30 ngày; biểu phí chưa nộp thì chỉ thu phần đã đi
    const hc = { ...h, raTruong: toS(cuoi), nghiDuKien: '', hocThem: '' };
    BP.filter(b => b.xe && num(b.xe.tien)).forEach(b => { const x = b.xe, n = num(x.thang), g = n ? num(x.tien) / n : num(x.tien), di = n ? busMonths(hc, toN(x.dau), toN(x.cuoi)) : 1, thua = Math.max(0, (n || 1) - di), them1 = n && di > n && h.busTu && toN(h.busTu) >= toN(x.dau) ? di - n : 0;
      const du = p.busHoan || h.busHoan || ((duBao || la('truong', 'chuadi', 'chuyen')) && toN(x.cuoi) - nghi1 + 1 >= 30), hoan = b.u || du ? thua * g : 0, tien = num(x.tien); if (!b.u && !thua && !them1) return;
      const t1 = b.u ? lay(b, tien) : tien; them(b === BP[BP.length - 1] ? 'C' : 'C_' + b.id, 'bus', 'Xe buýt', t1, tien - hoan + them1 * g, b.u ? t1 - tien : 0, [b.tt, `Đã đăng ký ${so(n)} tháng × ${T(g)}`, thua ? hoan ? `Bé không đi ${so(thua)} tháng: ${b.u ? 'không thu' : 'hoàn'} ${T(hoan)}` : `Không hoàn ${so(thua)} tháng chưa đi, vì chưa đủ điều kiện nghỉ từ 30 ngày và báo trước 30 ngày` : '', them1 ? `Thu thêm ${so(them1)} tháng đăng ký giữa kỳ` : '']); });

    // 4. Các dòng khác của biểu phí chưa nộp: giữ nguyên. Riêng khoản thu theo tháng thì không thu các tháng sau tháng học cuối
    for (const b of BP) if (b.u) {
      const co = tong(b.thang.map(x => ({ gia: num(x[1]) }))) + (b.bt && num(b.bt.days) ? num(b.bt.days) * num(b.bt.gia) : 0) + (b.xe ? num(b.xe.tien) : 0) + b.dong.reduce((s, x) => s + num(x.tien), 0), lech = Math.round(num(b.phaiNop) - co);
      [...b.dong, ...(lech ? [{ nhom: 'khac', ten: 'Khoản khác trong biểu phí', tien: lech }] : [])].forEach((x, i) => { const t = num(x.tien); if (!t) return; const k = `L_${b.id}_${i}`;
        if (t < 0) return them(k, x.nhom, x.ten, -t, 0, -t, [`Đã trừ sẵn trong biểu phí ${b.ten}`]);
        const t1 = lay(b, t), bo = x.thang && conLai(x.thang); them(k, x.nhom, x.ten, t1, bo ? 0 : t, t1 - t, bo ? [`Không thu tháng ${+x.thang.slice(5)}, sau tháng học cuối`] : [b.tt]); }); }

    // 5. Khoản phải thu chưa nằm trong biểu phí nào
    const X = {}; for (const o of [p.ps || {}, ...(d.ps || [])]) for (const k in o) if (typeof o[k] === 'number' || /^-?[\d.]+$/.test(o[k])) X[k] = num(X[k]) + num(o[k]);
    const chu = k => [p.ps || {}, ...(d.ps || [])].map(o => o[k]).filter(Boolean).join(', '), thuMoi = (k, nhom, tenD, hd, ct) => them(k, nhom, tenD, 0, hd.reduce((s, x) => s + x.sl * x.gia, 0), 0, ct, { hd });
    const muon = (k, tenD, o, dau) => { const hd = KHUNG_TM.map((t, i) => ({ i: i === 4 ? 16 : 8 + i, ten: `Trông muộn ${t}`, khung: t, sl: num(o['tm' + (i + 1)]), gia: num(cf['TM' + (i + 1)]) })).filter(x => x.sl); if (hd.length) thuMoi(k, 'trongMuon', tenD, hd, hd.map(x => `${dau}${so(x.sl)} lần, đón trong khung ${x.khung} × ${T(x.gia)} = ${T(x.sl * x.gia)}`)); };
    muon('M', 'Trông muộn (đã ghi ở Phát sinh)', X, ''); if (dong.some(x => x.k === 'M') && Object.values(p.tm || {}).some(o => Object.values(o || {}).some(num))) w.push('Trông muộn vừa có ở mục Phát sinh của kỳ sau, vừa nhập trên phiếu: kiểm tra để không thu trùng');
    for (const m of Object.keys(p.tm || {}).sort()) muon('M_' + m, `Trông muộn ${tenThang([m])}`, p.tm[m] || {}, '');
    if (la('nghi', 'ra', 'truong', 'baoluu') && cuoi) {   // nộp muộn: mỗi ngày tính 1 lần dù nợ nhiều kỳ, trừ các ngày đã thu ở biểu phí sau
      const tre = (b, S) => { const a = toN(b.han), z = b.u ? cuoi : Math.min(cuoi, toN(b.nopDu)); if (a) for (let x = a + 1; x <= z; x++) S.add(x); return S; };
      const cuoiBP = BP[BP.length - 1], cu = BP.filter(b => b.u && b !== cuoiBP), S1 = new Set(), S2 = cuoiBP ? tre(cuoiBP, new Set()) : new Set(); cu.forEach(b => tre(b, S1));
      const daThu = cu.length ? BP.slice(BP.indexOf(cu[0]) + 1).reduce((s, b) => s + num(b.nmDays), 0) : 0, moi = [...S2].filter(x => !S1.has(x)).length, tuDong = Math.max(0, S1.size - daThu) + moi, tay = coNhap(p.nm), n = tay ? num(p.nm) : num(X.nm) || tuDong, gia = num(cf.PhiNopMuon), L = [...S1, ...S2].sort((x, y) => x - y);
      const b1 = cu[0] || cuoiBP; if (n) thuMoi('N', 'nopMuon', 'Nộp học phí muộn', [{ i: 12, ten: 'Nộp học phí muộn', sl: n, gia }], [n === tuDong && L.length ? `Hạn nộp ${fmtD(toN(b1.han))}. Từ ${dm(L[0])} đến ${dm(L[L.length - 1])}: ${daThu && cu.length ? `còn ${n} ngày chưa thu` : `${n} ngày`} × ${T(gia)} = ${T(n * gia)}` : `${n} ngày × ${T(gia)} = ${T(n * gia)}`]);
    }
    if (num(X.clb)) thuMoi('K1', 'clb', 'CLB thứ 7', [{ i: 20, ten: 'CLB thứ 7', sl: 1, gia: num(X.clb) }], ['Đã ghi ở Phát sinh, chưa vào biểu phí nào']);
    if (num(X.khac)) thuMoi('K2', 'khac', chu('khacND') || 'Phí khác', [{ i: 13, ten: 'Phí khác' + (chu('khacND') ? `: ${chu('khacND')}` : ''), sl: 1, gia: num(X.khac) }], ['Đã ghi ở Phát sinh, chưa vào biểu phí nào']);
    for (const x of phiThem(cf, k => X[k])) thuMoi('KX_' + x.ma, 'khac', x.ten, [{ i: 13, px: x.ma, ten: x.ten, sl: x.sl, gia: x.gia }], [x.dvt ? `${so(x.sl)} ${x.dvt.toLowerCase()} × ${T(x.gia)}` : '', 'Đã ghi ở Phát sinh, chưa vào biểu phí nào']);
    if (num(X.ptt)) thuMoi('K3', 'ptt', 'Phí phát triển trường (điều chỉnh)', [{ i: 14, ten: 'Phí phát triển trường', sl: 1, gia: num(X.ptt) }], []);
    if (num(X.hl)) thuMoi('K4', 'hl', 'Học liệu (điều chỉnh)', [{ i: 15, ten: 'Học liệu', sl: 1, gia: num(X.hl) }], []);
    (d.dp || []).forEach((x, i) => thuMoi('D' + (i + 1), 'dongPhuc', `Đồng phục: ${x.ten}`, [{ dp: x, ten: x.ten, sl: num(x.sl), gia: num(x.gia) }], [`${so(num(x.sl))} × ${T(num(x.gia))}`]));
    const thuThang = (hh, a, z, dau) => { for (const x of phiNam(C, { ...hh, kyPTT: 1 }, 1, a, z)) thuMoi(`${dau}_${x.k}_${key(x.tu)}`, x.k, `${x.k === 'ptt' ? 'Phí phát triển trường' : 'Học liệu'} ${tenThang([key(x.tu)])}`, [{ i: x.k === 'ptt' ? 14 : 15, ten: x.k === 'ptt' ? 'Phí phát triển trường' : 'Học liệu', sl: 1, gia: x.tien }], ['Thu theo tháng, tháng này chưa có trong biểu phí nào']); };
    const G0 = raMacDinh(h), hoc6 = h.hocThem && cuoi > G0 ? som(G0 || cuoi, 1) : 0;
    if ((num(h.kyPTT) || (num(h.ky) === 1 ? 1 : 12)) === 1 && d.pttDen && la('nghi', 'ra', 'truong')) thuThang({ ...h, raTruong: '', nghiDuKien: '', hocThem: '' }, toN(d.pttDen) + 1, hoc6 ? hoc6 - 1 : eom(cuoi), 'P');
    if (hoc6) for (let m = hoc6; m <= cuoi; m = som(m, 1)) { const k = key(m), z = Math.min(eom(m), cuoi); if (TH.some(x => x.m === k)) continue;   // học thêm sau tốt nghiệp
      const x = hpHocThem(C, h, m), le = phepLe(m, z), n = netdays(m, z) - le.n;
      thuMoi('XH_' + k, 'hp', `Học phí ${tenThang([k])} (học thêm)`, [{ i: 2, ten: 'Học phí', sl: 1, gia: x.fee }], [`Học phí gốc ${T(num(h.hpGoc))}${x.dung.length ? `, ưu đãi ${x.dung.map(r => `${r.ten} ${chuMuc(r)}`).join(', ')}` : ''}`]);
      if (n > 0) thuMoi('XA_' + k, 'banTru', `Tiền ăn ${tenThang([k])}`, [{ i: 4, ten: 'Bán trú', sl: n, gia: C.tienAn }], [`${n} ngày × ${T(C.tienAn)}`]);
      thuThang({ ...h, raTruong: '', nghiDuKien: '' }, m, eom(m), 'X'); }
    (p.thu || []).forEach((x, i) => { const [nhom, hd] = NHOM_THU[x.loai] || ['khac', 13]; thuMoi('T' + (i + 1), nhom, x.ten, [{ i: hd, ...(/^x_/.test(x.loai) ? { px: x.loai.slice(2) } : {}), ten: x.ten, sl: num(x.sl), gia: num(x.gia) }], [`${x.ky ? x.ky + ': ' : ''}${so(num(x.sl))}${x.dvt ? ' ' + x.dvt : ''} × ${T(num(x.gia))} = ${T(num(x.sl) * num(x.gia))}`, x.ghiChu]); });

    // 6. Nợ cũ, nộp thừa, tiền cọc, quyết định riêng
    if (conNo >= 1) them('E', 'no', 'Nợ trước khi dùng phần mềm', 0, conNo, -conNo, ['Theo sổ công nợ']); if (no < 0) them('E', 'no', 'Tiền nộp thừa kỳ trước', -no, 0, -no, ['Theo sổ công nợ']);
    const c = d.coc || {}, giu = Math.max(0, num(c.tien) - num(c.phat)), con1 = (!c.tt || c.tt === 'Đang giữ') && !la('chuyen'), duNam = !!nh && yearsDiff(nh, la('baoluu') ? nghi1 : cuoi + 1) >= 1, hoanCoc = con1 && !chua && (la('truong') || (duNam && (la('ra') || duBao)));
    const thieu = [duNam ? '' : 'bé học dưới 1 năm', la('ra') || duBao ? '' : `báo trước chưa đủ ${BAO_TRUOC} ngày`].filter(Boolean).join(' và '), phat = num(c.phat) ? `Cọc ${T(num(c.tien))}, đã trừ tiền phạt ${T(num(c.phat))}` : '';
    const tG = con1 && num(c.tien) ? them('G', 'coc', 'Tiền đặt cọc', num(c.tien), num(c.tien) - (hoanCoc ? giu : 0), 0, [phat, !giu ? '' : hoanCoc ? la('truong') ? 'Nhà trường cho nghỉ nên hoàn toàn bộ cọc' : `Hoàn ${phat ? T(giu) : 'đủ'}: bé học trên 1 năm${la('ra') ? '' : ` và báo trước đủ ${BAO_TRUOC} ngày`}` : `Theo chính sách không hoàn cọc, vì ${chua ? 'bé đăng ký rồi không đi học' : thieu}`]) : 0;
    if (X.hoan && !/voucher|đại sứ/i.test(chu('hoanND').normalize('NFC'))) them('D0', 'khac', chu('hoanND') || 'Hoàn khác', 0, -num(X.hoan), 0, ['Đã ghi ở Phát sinh, chưa trừ vào biểu phí nào']);
    [...((p.sua || {}).F ? [{ nd: 'Phí phát triển trường, học liệu', ...p.sua.F }] : []), ...(p.them || []).filter(x => x.nd || num(x.tien))].forEach((x, i) => { const t = Math.round(num(x.tien)); dong.push({ k: 'H' + (i + 1), nhom: 'khac', ten: x.nd || 'Điều chỉnh', a: 0, b: -t || 0, tien: t, goc: 0, dc: t, ct: [], cach: '', sua: { ...x } }); });
    // voucher Đại sứ tính sau cùng, chỉ giảm số còn phải nộp
    const cong = f => dong.reduce((s, x) => s + f(x), 0), vc = num(p.voucher) + (X.hoan && /voucher|đại sứ/i.test(chu('hoanND').normalize('NFC')) ? num(X.hoan) : 0), dungV = Math.min(vc, Math.max(0, -cong(x => x.tien)));
    if (dungV) them('V', 'khac', 'Voucher Đại sứ', 0, -dungV, 0, [`Voucher ${T(vc)}, trừ vào số còn phải nộp`]); else if (vc) w.push('Voucher Đại sứ không áp dụng, vì phụ huynh không còn khoản phải nộp');

    // nhắc việc
    if (la('nghi') && don > cuoi && don > nghi1 - 1 && !p.omTu) w.push(`Phụ huynh báo sau khi bé đã nghỉ: tiền ăn hoàn từ ${fmtD(mocBT)}`);
    if (la('ra') && G0 && cuoi < G0 - 31) w.push(`Bé ra trường theo tuổi ngày ${fmtD(G0)}, nghỉ sớm hơn 1 tháng. Nếu là nghỉ giữa chừng thì chọn loại "Nghỉ học"`);
    if (la('ra') && con1 && giu && !duNam) w.push('Bé ra trường nhưng học chưa đủ 1 năm nên mất cọc. Trường muốn hoàn thì sửa dòng Tiền đặt cọc kèm quyết định');
    if (chua && BP.some(b => b.u)) w.push('Bé chưa đi học mà biểu phí chưa nộp đủ: ghi danh, phát triển trường, học liệu đang giữ nguyên là phải thu. Trường không thu thì sửa dòng đó kèm quyết định');
    const kq = cong(x => x.tien) || 0, canQD = kq > 0 && BP.some(b => b.motPhan) && !dong.some(x => x.sua);
    if (canQD) w.push('Biểu phí mới nộp một phần mà kết quả là trường phải hoàn: cần quyết định riêng mới chốt được');
    return { dong, hoan: cong(x => Math.max(0, x.tien)), thu: -cong(x => Math.min(0, x.tien)) || 0, kq, tongA: cong(x => x.a), tongB: cong(x => x.b), duBao, soBao, ngayNghi: nghi1 > 1 ? toS(nghi1) : '', ngayCuoi: cuoi > 0 ? toS(cuoi) : '',
      matCoc: con1 ? Math.max(0, giu - Math.max(0, tG)) : 0, hoanCoc: Math.max(0, tG), giuCoc: con1 ? giu : 0, butToan: -cong(x => x.dc) || 0, canQD, warn: [...new Set(w)] };   // butToan: ghi vào công nợ để số dư = −kq
  }

  // Các đoạn ưu đãi của kỳ học phí, để ghi lên biểu phí: [{tu, den, muc:['Cư dân tòa nhà 5%'], chan:'15%'}]
  function udDoan(months, het, G) {
    const L = [], pc = x => String(Math.round(x * 1000) / 10).replace('.', ',') + '%';
    for (const m of months) {
      const key = m.fixed ? '' : m.dung.map(r => r.ma + r.kt + r.pct + r.nguon).join('|') + '#' + m.p + '#' + (m.chan && m.cap), last = L[L.length - 1];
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
    const nh = batDauHP(h); const G = raTruong(h);
    const cache = udRows(C, h).concat(ctRows(C, h));
    const res = []; let E = som(Math.max(fromN, nh || fromN));
    const kk = k || num(h.ky) || 3;
    for (let i = 0; i < n; i++) {
      if (G && E > G) break;
      res.push(laHocThem(h, E) ? hpHocThem(C, h, E) : month(C, h, Math.max(E, nh), kk, false, cache));   // tháng đầu xét ưu đãi từ ngày nhập học
      E = som(E, 1);
    }
    return res;
  }

  const API = { denUD, ngayNghi, quyetToan, theoQD, hpHocThem, KHUNG_TM, HOAN_HP, HOAN_HP_CFG: Object.fromEntries(Object.entries(HOAN_HP).map(([k, v]) => ['HoanHP' + k, v])), toN, toS, ymd, mk, eom, som, wd, netdays, monthsBetween, round, num, fmtD, ctx, raTruong, raMacDinh, kyRieng, batDauHP, goiTheoThang, mucUD, chuMuc, KHOAN_NH, uuDaiKhoan, giamKhoan, chinhSach, udRows, ctRows, hanThang, ngayXetCT, ctConHan, hopNhom, month, billing, soNgayLech, schoolDays, busMonths, workdaysAfter, roadmap, FAR, PAST };
  if (typeof module !== 'undefined') module.exports = API; else root.HP = API;
})(this);
