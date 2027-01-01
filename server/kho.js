'use strict';
/* Kho dữ liệu: SQLite có sẵn trong Node (node:sqlite), không cần cài thêm gì.
   Mỗi tài liệu JSON là 1 dòng; mọi lần ghi/xóa đều vào bảng nhat_ky. */
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const CO_SO = ['FLC', 'HK', 'KM'];
const BANG = ['hs', 'lichsu', 'kythu', 'kyhs', 'sothu', 'tienan', 'phatsinh', 'dongphuc', 'khoaso', 'tuvan', 'quyettoan'];
const VAI_TRO = { chu_truong: 'Chủ trường', ke_toan: 'Kế toán', quan_ly: 'Quản lý cơ sở', tuyen_sinh: 'Tuyển sinh' };
// tuyển sinh chỉ thấy cài đặt phí (đã bỏ phần kế toán) và phiếu tư vấn, không thấy học sinh hay công nợ
const SALE_XEM = ['cfg', 'tuvan'];
const cfgSale = c => { const o = {}; for (const k in c) if (!/^(M_|ChuKy$|misaDV$|phiPS$|hangHoa$|TM\d$)/.test(k)) o[k] = c[k]; return o; };
const HAN_PHIEN = 12 * 3600e3;

class LoiKho extends Error { constructor(ma, msg) { super(msg); this.ma = ma; } }

// 'cs/FLC/hs/A01' -> {coSo, bang, id}; 'cfg/FLC' -> {coSo, bang:'cfg', id:'FLC'}
function tachDuongDan(p) {
  const s = String(p || '');
  let m = /^cfg\/([A-Z]+)$/.exec(s);
  if (m && CO_SO.includes(m[1])) return { coSo: m[1], bang: 'cfg', id: m[1] };
  m = /^cs\/([A-Z]+)\/([a-z]+)\/([A-Za-z0-9_\-.~:@+]{1,200})$/.exec(s);
  if (m && CO_SO.includes(m[1]) && BANG.includes(m[2])) return { coSo: m[1], bang: m[2], id: m[3] };
  throw new LoiKho(400, 'Đường dẫn dữ liệu không hợp lệ');
}

const bam = (mk, muoi) => crypto.scryptSync(mk, muoi, 32).toString('hex');
const bamToken = t => crypto.createHash('sha256').update(t).digest('hex');
const laObj = d => d !== null && typeof d === 'object' && !Array.isArray(d);

function moKho(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS tai_lieu(path TEXT PRIMARY KEY, co_so TEXT NOT NULL, bang TEXT NOT NULL, data TEXT, rev INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS tl_rev ON tai_lieu(co_so, rev);
    CREATE TABLE IF NOT EXISTS nhat_ky(rev INTEGER PRIMARY KEY AUTOINCREMENT, luc TEXT NOT NULL, nguoi TEXT NOT NULL, path TEXT NOT NULL, cu TEXT, moi TEXT);
    CREATE INDEX IF NOT EXISTS nk_path ON nhat_ky(path);
    CREATE TABLE IF NOT EXISTS nguoi_dung(ten_dn TEXT PRIMARY KEY, ho_ten TEXT NOT NULL, vai_tro TEXT NOT NULL, co_so TEXT NOT NULL, muoi TEXT NOT NULL, mk TEXT NOT NULL, khoa INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS phien(token TEXT PRIMARY KEY, ten_dn TEXT NOT NULL, het_han INTEGER NOT NULL);`);
  const q = Object.fromEntries(Object.entries({
    doc: 'SELECT data, rev FROM tai_lieu WHERE path=?',
    ghi: 'INSERT INTO tai_lieu(path,co_so,bang,data,rev) VALUES(?,?,?,?,?) ON CONFLICT(path) DO UPDATE SET data=excluded.data, rev=excluded.rev',
    nk: 'INSERT INTO nhat_ky(luc,nguoi,path,cu,moi) VALUES(?,?,?,?,?)',
    maxRev: 'SELECT COALESCE(MAX(rev),0) r FROM nhat_ky',
    sync: 'SELECT path, data, rev FROM tai_lieu WHERE co_so=? AND rev>?',
    nd: 'SELECT * FROM nguoi_dung WHERE ten_dn=?',
    phien: 'SELECT ten_dn, het_han FROM phien WHERE token=?',
  }).map(([k, s]) => [k, db.prepare(s)]));

  const giaoDich = f => { db.exec('BEGIN IMMEDIATE'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  const doc = p => { const r = q.doc.get(p); return r && r.data != null ? { data: JSON.parse(r.data), rev: r.rev } : null; };

  // data = null là xóa. revGoc: phiên bản người dùng đang nhìn thấy (undefined = không kiểm tra)
  function luu(p, data, nguoi, revGoc) {
    const { coSo, bang } = tachDuongDan(p);
    if (data !== null && !laObj(data)) throw new LoiKho(400, 'Tài liệu phải là đối tượng JSON');
    const cu = q.doc.get(p); const revCu = cu && cu.data != null ? cu.rev : 0;
    if (revGoc !== undefined && revGoc !== revCu) throw new LoiKho(409, 'Người khác vừa sửa mục này. Đã tải lại số mới, hãy kiểm tra rồi nhập lại');
    if (data === null && !revCu) return 0;
    const moi = data === null ? null : JSON.stringify(data);
    const rev = Number(q.nk.run(new Date().toISOString(), nguoi, p, cu ? cu.data : null, moi).lastInsertRowid);
    q.ghi.run(p, coSo, bang, moi, rev);
    return rev;
  }

  function duocXem(u, coSo) { if (!u.coSo.includes(coSo)) throw new LoiKho(403, 'Tài khoản không có quyền ở cơ sở này'); }
  // kế toán được thêm dòng mới vào danh mục ưu đãi và ghi tên tiếng Anh cho biểu phí, không được sửa gì khác trong Cài đặt
  function chiThemUuDai(cu, moi) {
    if (!cu || !moi) return false; const a = cu.dmUuDai || [], b = moi.dmUuDai || [];
    const con = o => { const { dmUuDai, tuDien, ...x } = o; return JSON.stringify(Object.keys(x).sort().map(k => [k, x[k]])); };
    if (!Array.isArray(b)) return false; const ma = b.map(x => laObj(x) ? String(x.ma || '').trim() : ''), daCo = new Set(ma.slice(0, a.length));
    for (const m of ma.slice(a.length)) { if (!m || daCo.has(m)) return false; daCo.add(m); }   // trùng mã là đổi mức ưu đãi có sẵn
    return (b.length > a.length || (b.length === a.length && JSON.stringify(cu.tuDien) !== JSON.stringify(moi.tuDien))) && con(cu) === con(moi) && a.every((x, i) => JSON.stringify(x) === JSON.stringify(b[i]));
  }
  /* Khóa sổ: khoaso/ta_YYYY-MM (tiền ăn), ps_<kỳ> (phát sinh), dp_<kỳ> (đồng phục) = {khoa, lichSu:[{viec, luc, lyDo}]}.
     Đang khóa thì không ai ghi được vào sổ; mở lại phải có lý do; lịch sử khóa/mở không xóa được. */
  function kiemKhoaSo(coSo, bang, id, p, data) {
    const khoa = k => ((doc(`cs/${coSo}/khoaso/${k}`) || {}).data || {}).khoa, cu = (doc(p) || {}).data;
    const chan = k => { if (khoa(k)) throw new LoiKho(403, 'Sổ đã khóa. Bấm "Mở khóa" và ghi lý do trước khi sửa'); };
    if (bang === 'khoaso') {
      const a = (cu || {}).lichSu || [], b = (data || {}).lichSu;
      if (!Array.isArray(b) || b.length !== a.length + 1 || a.some((x, i) => JSON.stringify(x) !== JSON.stringify(b[i]))) throw new LoiKho(403, 'Lịch sử khóa sổ không được sửa hoặc xóa');
      if (cu && cu.khoa && !data.khoa && !String(b[b.length - 1].lyDo || '').trim()) throw new LoiKho(400, 'Mở khóa sổ phải ghi lý do');
    } else if (bang === 'tienan') {
      const a = (cu || {}).months || {}, b = (data || {}).months || {};
      for (const m of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[m]) !== JSON.stringify(b[m])) chan('ta_' + m);
    } else if (bang === 'phatsinh') chan('ps_' + id.split('__')[0]);
    else if (bang === 'dongphuc') for (const d of [data, cu]) if (d) chan('dp_' + d.kyId);
  }
  /* Phiếu quyết toán đã chốt thì khóa: chỉ Chủ trường mở lại (chuyển về nháp, phải có lý do), không xóa hay sửa thẳng.
     Chốt phiếu: dòng sửa tay nào cũng phải đủ lý do, số QĐ, ngày ký, người duyệt. */
  function kiemQuyetToan(u, cu, moi) {
    if (cu && cu.trangThai === 'chot') {
      if (u.vaiTro !== 'chu_truong') throw new LoiKho(403, 'Phiếu quyết toán đã chốt, chỉ Chủ trường được mở lại');
      const ls = ((moi || {}).lichSu || []).slice(-1)[0] || {};
      if (!moi || moi.trangThai === 'chot') throw new LoiKho(403, 'Phiếu quyết toán đã chốt. Mở lại phiếu trước khi sửa hoặc xóa');
      if ((moi.lichSu || []).length <= (cu.lichSu || []).length || !(String(ls.lyDo || '').trim() || !cu.kq)) throw new LoiKho(400, 'Mở lại phiếu quyết toán phải ghi lý do');
    } else if (moi && moi.trangThai === 'chot') {
      const co = v => String(v || '').trim();
      if (!co(moi.ngayCuoi) || !laObj(moi.kq)) throw new LoiKho(400, 'Phiếu quyết toán chưa đủ thông tin để chốt');
      for (const x of [...Object.values(moi.sua || {}), ...(moi.them || [])]) if (!['lyDo', 'qd', 'ngayKy', 'duyet'].every(f => co(x[f]))) throw new LoiKho(400, 'Dòng quyết định riêng phải đủ lý do, số QĐ, ngày ký, người duyệt');
    }
  }
  // README mục "Phân quyền"
  function kiemQuyenGhi(u, p, data) {
    const { coSo, bang, id } = tachDuongDan(p); duocXem(u, coSo);
    kiemKhoaSo(coSo, bang, id, p, data);
    if (bang === 'quyettoan') kiemQuyetToan(u, (doc(p) || {}).data, data);
    if (u.vaiTro === 'chu_truong') return;
    if (u.vaiTro === 'quan_ly') { if (data !== null && (bang === 'tienan' || (bang === 'khoaso' && id.startsWith('ta_')))) return; throw new LoiKho(403, 'Quản lý cơ sở chỉ được ghi Sổ tiền ăn'); }
    if (u.vaiTro === 'tuyen_sinh') {
      if (bang !== 'tuvan') throw new LoiKho(403, 'Tuyển sinh chỉ được ghi phiếu tư vấn');
      if (((doc(p) || {}).data || {}).maHS || (data || {}).maHS) throw new LoiKho(403, 'Phiếu này đã chuyển thành học sinh, không sửa được');
      // phiếu của ai người đó sửa, xóa (trường chốt 01/01/2027); phiếu cũ chưa ghi tên đăng nhập thì so họ tên
      for (const d of [(doc(p) || {}).data, data]) if (d && (d.chu ? d.chu !== u.tenDn : d.nguoi && d.nguoi !== u.hoTen)) throw new LoiKho(403, `Phiếu do ${d.nguoi || d.chu} lập, bạn chỉ xem được`);
      return;
    }
    if (u.vaiTro !== 'ke_toan') throw new LoiKho(403, 'Không có quyền');
    if (bang === 'cfg' && !chiThemUuDai((doc(p) || {}).data, data)) throw new LoiKho(403, 'Chỉ Chủ trường được sửa Cài đặt');
    if (data === null && ['hs', 'sothu', 'lichsu', 'tienan'].includes(bang)) throw new LoiKho(403, 'Chỉ Chủ trường được xóa mục này');
    const chot = kyId => ((doc(`cs/${coSo}/kythu/${kyId}`) || {}).data || {}).trangThai === 'chot';
    // kỳ đã chốt vẫn được ghi lại lần xuất biểu phí, ngoài ra không sửa gì
    const boXuat = o => { const { daXuat, ngayXuat, ...x } = o || {}; return JSON.stringify(Object.keys(x).sort().map(k => [k, x[k]])); };
    if (bang === 'kythu' && chot(id) && !(data && boXuat(data) === boXuat(doc(p).data))) throw new LoiKho(403, 'Kỳ đã chốt, chỉ Chủ trường được mở lại hoặc sửa');
    // chốt bổ sung bé mới thì được, sửa/xóa biểu phí đã chốt thì không
    if (bang === 'kyhs' && chot(id.split('__')[0]) && doc(p)) throw new LoiKho(403, 'Biểu phí đã chốt, chỉ Chủ trường được sửa');
    if (bang === 'phatsinh' && chot(id.split('__')[0])) throw new LoiKho(403, 'Kỳ đã chốt, không sửa được phát sinh');
    if (bang === 'dongphuc') for (const d of [data, (doc(p) || {}).data]) if (d && chot(d.kyId)) throw new LoiKho(403, 'Kỳ đã chốt, không sửa được đồng phục');
  }

  const raNguoi = r => r && !r.khoa ? { tenDn: r.ten_dn, hoTen: r.ho_ten, vaiTro: r.vai_tro, coSo: r.co_so.split(',') } : null;
  const khongDat = mk => { if (typeof mk !== 'string' || mk.length < 10 || mk.length > 200) throw new LoiKho(400, 'Mật khẩu cần ít nhất 10 ký tự'); };
  const MUOI_GIA = crypto.randomBytes(16).toString('hex');
  function dungMk(tenDn, mk) {
    const r = q.nd.get(String(tenDn).toLowerCase());
    const h = bam(String(mk).slice(0, 200), r ? r.muoi : MUOI_GIA);   // vẫn băm khi sai tên, để không lộ tên nào tồn tại
    return r && crypto.timingSafeEqual(Buffer.from(h), Buffer.from(r.mk)) ? raNguoi(r) : null;
  }
  function datMk(tenDn, mk) {
    khongDat(mk); const muoi = crypto.randomBytes(16).toString('hex');
    const n = db.prepare('UPDATE nguoi_dung SET muoi=?, mk=? WHERE ten_dn=?').run(muoi, bam(mk, muoi), tenDn).changes;
    if (!n) throw new LoiKho(404, 'Không có tài khoản ' + tenDn);
    db.prepare('DELETE FROM phien WHERE ten_dn=?').run(tenDn);
  }
  const taoNguoi = ({ tenDn, hoTen, vaiTro, coSo, mk }) => {
    if (!/^[a-z0-9._-]{3,40}$/.test(tenDn)) throw new LoiKho(400, 'Tên đăng nhập: 3–40 ký tự a-z, 0-9, dấu . _ -');
    if (!VAI_TRO[vaiTro]) throw new LoiKho(400, 'Vai trò phải là: ' + Object.keys(VAI_TRO).join(', '));
    if (!coSo.length || coSo.some(c => !CO_SO.includes(c))) throw new LoiKho(400, 'Cơ sở phải thuộc: ' + CO_SO.join(', '));
    if (q.nd.get(tenDn)) throw new LoiKho(409, 'Tài khoản đã tồn tại');
    khongDat(mk); const muoi = crypto.randomBytes(16).toString('hex');
    db.prepare('INSERT INTO nguoi_dung(ten_dn,ho_ten,vai_tro,co_so,muoi,mk) VALUES(?,?,?,?,?,?)').run(tenDn, hoTen, vaiTro, coSo.join(','), muoi, bam(mk, muoi));
  };
  const khoaNguoi = (tenDn, khoa) => {
    if (!db.prepare('UPDATE nguoi_dung SET khoa=? WHERE ten_dn=?').run(khoa ? 1 : 0, tenDn).changes) throw new LoiKho(404, 'Không có tài khoản ' + tenDn);
    db.prepare('DELETE FROM phien WHERE ten_dn=?').run(tenDn);
  };
  return {
    db, doc, tachDuongDan, duocXem, kiemQuyenGhi, dungMk, datMk,
    ghi: (p, data, u, revGoc) => giaoDich(() => { kiemQuyenGhi(u, p, data); return luu(p, data, u.tenDn, revGoc); }),
    napNhieu: (docs, nguoi) => giaoDich(() => { for (const [p, d] of Object.entries(docs)) luu(p, d, nguoi); return Object.keys(docs).length; }),
    // u: người đang xem (bỏ trống khi máy chủ tự gọi)
    docCho: (p, u) => { const { coSo, bang } = tachDuongDan(p); duocXem(u, coSo); const d = doc(p); if (u.vaiTro !== 'tuyen_sinh') return d; if (!SALE_XEM.includes(bang)) throw new LoiKho(403, 'Tài khoản không có quyền xem mục này'); return d && bang === 'cfg' ? { ...d, data: cfgSale(d.data) } : d; },
    thayDoi: (coSo, tu, u) => {
      const sale = u && u.vaiTro === 'tuyen_sinh';
      const docs = q.sync.all(coSo, tu).filter(r => (tu || r.data != null) && (!sale || SALE_XEM.includes(tachDuongDan(r.path).bang))).map(r => { const data = r.data == null ? null : JSON.parse(r.data); return { path: r.path, rev: r.rev, data: sale && data && r.path.startsWith('cfg/') ? cfgSale(data) : data }; });
      return { rev: q.maxRev.get().r, docs };
    },
    taoNguoi, khoaNguoi,
    // chủ trường quản lý tài khoản trên web: chỉ các tài khoản nằm trọn trong cơ sở mình được giao, không tự sửa tài khoản của mình
    quanLyTk: (u, b) => giaoDich(() => {
      if (u.vaiTro !== 'chu_truong') throw new LoiKho(403, 'Chỉ Chủ trường được quản lý tài khoản');
      const tenDn = String(b.tenDn || '').trim().toLowerCase(), r = q.nd.get(tenDn), trong = cs => cs.every(c => u.coSo.includes(c));
      const ghiNk = (cu, moi) => q.nk.run(new Date().toISOString(), u.tenDn, 'tai-khoan/' + tenDn, cu && JSON.stringify(cu), JSON.stringify(moi));
      const tam = () => crypto.randomBytes(9).toString('base64url');
      const kiem = () => {
        const hoTen = String(b.hoTen || '').trim(), coSo = CO_SO.filter(c => Array.isArray(b.coSo) && b.coSo.includes(c));
        if (!hoTen || hoTen.length > 80) throw new LoiKho(400, 'Họ tên cần từ 1 đến 80 ký tự');
        if (!Object.hasOwn(VAI_TRO, String(b.vaiTro))) throw new LoiKho(400, 'Chưa chọn vai trò');
        if (!coSo.length) throw new LoiKho(400, 'Chọn ít nhất 1 cơ sở');
        if (!trong(coSo)) throw new LoiKho(403, 'Không giao được cơ sở mà bạn không quản lý');
        return { hoTen, vaiTro: b.vaiTro, coSo };
      };
      if (b.viec === 'tao') { const d = kiem(), mk = tam(); taoNguoi({ tenDn, ...d, mk }); ghiNk(null, { viec: 'tạo', ...d }); return { matKhau: mk }; }
      if (!r || !trong(r.co_so.split(','))) throw new LoiKho(404, 'Không có tài khoản ' + tenDn);
      if (tenDn === u.tenDn) throw new LoiKho(400, 'Không tự sửa tài khoản của mình. Đổi mật khẩu ở cuối menu');
      if (b.viec === 'mat-khau') { const mk = tam(); datMk(tenDn, mk); ghiNk(null, { viec: 'cấp lại mật khẩu' }); return { matKhau: mk }; }
      if (b.viec === 'khoa' || b.viec === 'mo-khoa') { khoaNguoi(tenDn, b.viec === 'khoa'); ghiNk(null, { viec: b.viec === 'khoa' ? 'khóa' : 'mở khóa' }); return {}; }
      if (b.viec === 'sua') { const d = kiem(); db.prepare('UPDATE nguoi_dung SET ho_ten=?, vai_tro=?, co_so=? WHERE ten_dn=?').run(d.hoTen, d.vaiTro, d.coSo.join(','), tenDn); db.prepare('DELETE FROM phien WHERE ten_dn=?').run(tenDn); ghiNk({ hoTen: r.ho_ten, vaiTro: r.vai_tro, coSo: r.co_so.split(',') }, { viec: 'sửa', ...d }); return {}; }
      throw new LoiKho(400, 'Việc không hợp lệ');
    }),
    dsNguoi: () => db.prepare('SELECT ten_dn, ho_ten, vai_tro, co_so, khoa FROM nguoi_dung ORDER BY ten_dn').all(),
    moPhien: tenDn => {
      db.prepare('DELETE FROM phien WHERE het_han<?').run(Date.now());
      const t = crypto.randomBytes(32).toString('base64url');
      db.prepare('INSERT INTO phien VALUES(?,?,?)').run(bamToken(t), tenDn, Date.now() + HAN_PHIEN); return t;
    },
    nguoiCuaPhien: t => { const r = t && q.phien.get(bamToken(t)); return r && r.het_han > Date.now() ? raNguoi(q.nd.get(r.ten_dn)) : null; },
    dongPhien: t => { if (t) db.prepare('DELETE FROM phien WHERE token=?').run(bamToken(t)); },
    nhatKy: (p, n) => db.prepare('SELECT * FROM nhat_ky WHERE path LIKE ? ORDER BY rev DESC LIMIT ?').all((p || '') + '%', n),
    saoLuu: (thuMuc, giu = 30) => {
      fs.mkdirSync(thuMuc, { recursive: true, mode: 0o700 });
      const f = path.join(thuMuc, `hocphi-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
      db.prepare('VACUUM INTO ?').run(f); fs.chmodSync(f, 0o600);
      // giữ bản cuối của mỗi ngày trong `giu` ngày gần nhất và vài bản mới nhất; máy khởi động lại liên tục cũng không đẩy mất bản cũ
      const cu = fs.readdirSync(thuMuc).filter(x => /^hocphi-.*\.db$/.test(x)).sort(), ngay = x => x.slice(7, 17), moc = new Date(Date.now() - (giu - 1) * 864e5).toISOString().slice(0, 10), moi = cu.length - Math.min(giu, 10);
      cu.forEach((x, i) => { if (i < moi && (ngay(x) < moc || ngay(x) === ngay(cu[i + 1]))) fs.unlinkSync(path.join(thuMuc, x)); });
      return f;
    },
    dong: () => db.close(),
  };
}
module.exports = { moKho, LoiKho, tachDuongDan, CO_SO, VAI_TRO, HAN_PHIEN };
