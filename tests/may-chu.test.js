'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { moKho } = require('../server/kho.js'); const { taoMayChu, khoiTao } = require('../server/index.js');
const MK = 'mat-khau-thu-1';
let kho, sv, goc;
test.before(async () => {
  kho = moKho(':memory:'); khoiTao(kho);
  for (const [tenDn, vaiTro, coSo] of [['chu', 'chu_truong', ['FLC', 'HK', 'KM']], ['ktoan', 'ke_toan', ['FLC']], ['qly', 'quan_ly', ['FLC']]]) kho.taoNguoi({ tenDn, hoTen: tenDn, vaiTro, coSo, mk: MK });
  sv = taoMayChu(kho); await new Promise(r => sv.listen(0, '127.0.0.1', r)); goc = 'http://127.0.0.1:' + sv.address().port;
});
test.after(() => { sv.closeAllConnections(); sv.close(); kho.dong(); });
const vao = async (tenDn, matKhau = MK) => { const r = await fetch(goc + '/api/dang-nhap', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tenDn, matKhau }) }); return { ma: r.status, ck: (r.headers.get('set-cookie') || '').split(';')[0], tho: r.headers.get('set-cookie') }; };
const ghi = async (ck, p, data, rev = 0) => { const r = await fetch(goc + '/api/doc?path=' + encodeURIComponent(p), { method: 'PUT', headers: { 'Content-Type': 'application/json', cookie: ck }, body: JSON.stringify({ data, rev }) }); return [r.status, await r.json()]; };
const lay = async (ck, u) => { const r = await fetch(goc + u, { headers: { cookie: ck }, redirect: 'manual' }); return [r.status, r]; };

test('chưa đăng nhập thì không xem được gì', async () => {
  assert.equal((await lay('', '/api/thay-doi?coSo=FLC'))[0], 401);
  assert.equal((await lay('', '/api/doc?path=cfg/FLC'))[0], 401);
  assert.equal((await lay('', '/'))[0], 302);
  assert.equal((await ghi('', 'cs/FLC/hs/A', {}))[0], 401);
});
test('đăng nhập sai bị từ chối, sai 5 lần bị khóa tạm; cookie an toàn', async () => {
  assert.match((await vao('chu')).tho, /HttpOnly; SameSite=Strict/);
  for (let i = 0; i < 5; i++) assert.equal((await vao('khong-co', 'sai')).ma, 401);
  assert.equal((await vao('khong-co', 'sai')).ma, 429);
});
test('phân quyền theo vai trò và cơ sở', async () => {
  const kt = (await vao('ktoan')).ck, ql = (await vao('qly')).ck, chu = (await vao('chu')).ck;
  assert.equal((await lay(kt, '/api/thay-doi?coSo=HK'))[0], 403);
  assert.equal((await lay(kt, '/api/doc?path=cfg/HK'))[0], 403);
  assert.equal((await ghi(kt, 'cs/HK/hs/A', { ma: 'A' }))[0], 403);
  assert.equal((await ghi(kt, 'cfg/FLC', {}, kho.doc('cfg/FLC').rev))[0], 403);
  const [m, r] = await ghi(kt, 'cs/FLC/hs/A', { ma: 'A' }); assert.equal(m, 200);
  assert.equal((await ghi(kt, 'cs/FLC/hs/A', null, r.rev))[0], 403);
  assert.equal((await ghi(ql, 'cs/FLC/hs/A', { ma: 'B' }, r.rev))[0], 403);
  assert.equal((await ghi(ql, 'cs/FLC/tienan/A', { ma: 'A', months: {} }))[0], 200);
  assert.equal((await ghi(chu, 'cs/FLC/hs/A', null, r.rev))[0], 200);
});
test('tuyển sinh: chỉ thấy cài đặt phí và phiếu tư vấn, chỉ ghi phiếu tư vấn', async () => {
  kho.taoNguoi({ tenDn: 'sale', hoTen: 'Sale', vaiTro: 'tuyen_sinh', coSo: ['FLC'], mk: MK });
  const s = (await vao('sale')).ck, kt = (await vao('ktoan')).ck;
  await ghi(kt, 'cs/FLC/hs/BIMAT', { ma: 'BIMAT' });
  const [, r] = await lay(s, '/api/thay-doi?coSo=FLC'), j = await r.json();
  assert.deepEqual(j.docs.map(d => d.path), ['cfg/FLC']); assert.equal(j.docs[0].data.misaDV, undefined);
  assert.equal((await lay(s, '/api/doc?path=cs/FLC/hs/BIMAT'))[0], 403); assert.equal((await lay(s, '/api/doc?path=cs/HK/tuvan/P1'))[0], 403);
  assert.equal((await ghi(s, 'cs/FLC/hs/X', { ma: 'X' }))[0], 403);
  const [m, a] = await ghi(s, 'cs/FLC/tuvan/P1', { ten: 'Bé', maHS: '' }); assert.equal(m, 200);
  const [, b] = await ghi(kt, 'cs/FLC/tuvan/P1', { ten: 'Bé', maHS: 'A9' }, a.rev);
  assert.equal((await ghi(s, 'cs/FLC/tuvan/P1', null, b.rev))[0], 403);
});
test('kỳ đã chốt: kế toán chỉ được chốt bổ sung bé mới', async () => {
  const kt = (await vao('ktoan')).ck, chu = (await vao('chu')).ck;
  const [, k] = await ghi(kt, 'cs/FLC/kythu/K1', { trangThai: 'nhap' });
  const [, a] = await ghi(kt, 'cs/FLC/kyhs/K1__A', { phaiNop: 1 });
  const [, c] = await ghi(kt, 'cs/FLC/kythu/K1', { trangThai: 'chot' }, k.rev);
  assert.equal((await ghi(kt, 'cs/FLC/kyhs/K1__A', { phaiNop: 0 }, a.rev))[0], 403);
  assert.equal((await ghi(kt, 'cs/FLC/kyhs/K1__A', null, a.rev))[0], 403);
  assert.equal((await ghi(kt, 'cs/FLC/kythu/K1', { trangThai: 'nhap' }, c.rev))[0], 403);
  assert.equal((await ghi(kt, 'cs/FLC/phatsinh/K1__A', { hoan: 1 }))[0], 403);
  assert.equal((await ghi(kt, 'cs/FLC/kyhs/K1__B', { phaiNop: 2 }))[0], 200);
  assert.equal((await ghi(chu, 'cs/FLC/kythu/K1', { trangThai: 'nhap' }, c.rev))[0], 200);
});
test('khóa sổ: đang khóa không ghi được, mở phải có lý do, không xóa được lịch sử', async () => {
  const kt = (await vao('ktoan')).ck, chu = (await vao('chu')).ck, k = 'cs/FLC/khoaso/ta_2027-01', a = 'cs/FLC/tienan/KS';
  const [, t] = await ghi(kt, a, { ma: 'KS', months: { '2027-01': { cp: 1 } } });
  const L = [{ viec: 'Khóa sổ', luc: 'x', lyDo: '' }]; const [m, r] = await ghi(kt, k, { khoa: true, lichSu: L }); assert.equal(m, 200);
  assert.equal((await ghi(chu, a, { ma: 'KS', months: { '2027-01': { cp: 2 } } }, t.rev))[0], 403);
  const [m2, t2] = await ghi(kt, a, { ma: 'KS', months: { '2027-01': { cp: 1 }, '2027-02': { cp: 3 } } }, t.rev); assert.equal(m2, 200);   // tháng khác vẫn ghi được
  assert.equal((await ghi(kt, k, { khoa: false, lichSu: [...L, { viec: 'Mở khóa', luc: 'y', lyDo: ' ' }] }, r.rev))[0], 400);
  assert.equal((await ghi(chu, k, { khoa: false, lichSu: [] }, r.rev))[0], 403);
  assert.equal((await ghi(chu, k, null, r.rev))[0], 403);
  assert.equal((await ghi(kt, k, { khoa: false, lichSu: [...L, { viec: 'Mở khóa', luc: 'y', lyDo: 'nhập nhầm' }] }, r.rev))[0], 200);
  assert.equal((await ghi(kt, a, { ma: 'KS', months: { '2027-01': { cp: 2 } } }, t2.rev))[0], 200);
});
test('kế toán chỉ được thêm tên ưu đãi, không sửa được phần khác của Cài đặt', async () => {
  const kt = (await vao('ktoan')).ck, d = kho.doc('cfg/FLC'), c = JSON.parse(JSON.stringify(d.data));
  const them = { ...c, dmUuDai: [...c.dmUuDai, { ma: 'MOI', ten: 'Mới', pct: 0.05 }] };
  assert.equal((await ghi(kt, 'cfg/FLC', { ...them, PhiNopMuon: 1 }, d.rev))[0], 403);
  assert.equal((await ghi(kt, 'cfg/FLC', { ...c, dmUuDai: [{ ...c.dmUuDai[0], pct: 0.9 }, ...them.dmUuDai.slice(1)] }, d.rev))[0], 403);
  const r = await ghi(kt, 'cfg/FLC', them, d.rev); assert.equal(r[0], 200);
  const dich = { ...them, tuDien: [{ vi: 'Mới', en: 'New' }] };
  assert.equal((await ghi(kt, 'cfg/FLC', { ...dich, PhiNopMuon: 1 }, r[1].rev))[0], 403);
  assert.equal((await ghi(kt, 'cfg/FLC', { ...dich, dmUuDai: [{ ...c.dmUuDai[0], pct: 0.9 }, ...them.dmUuDai.slice(1)] }, r[1].rev))[0], 403);
  assert.equal((await ghi(kt, 'cfg/FLC', dich, r[1].rev))[0], 200);
});
test('hai người sửa cùng lúc: người sau bị từ chối; nhật ký giữ trước–sau', async () => {
  const kt = (await vao('ktoan')).ck, chu = (await vao('chu')).ck; const p = 'cs/FLC/hs/Z';
  const [, r] = await ghi(kt, p, { hpGoc: 1 });
  assert.equal((await ghi(chu, p, { hpGoc: 2 }, r.rev))[0], 200);
  assert.equal((await ghi(kt, p, { hpGoc: 3 }, r.rev))[0], 409);
  assert.deepEqual(kho.doc(p).data, { hpGoc: 2 });
  const [n] = kho.nhatKy(p, 1); assert.deepEqual([n.nguoi, n.cu, n.moi], ['chu', '{"hpGoc":1}', '{"hpGoc":2}']);
});
test('đường dẫn lạ, file lạ, dữ liệu sai, lệnh từ trang khác', async () => {
  const chu = (await vao('chu')).ck;
  for (const p of ['cs/FLC/hs/../x', 'cs/XX/hs/A', 'cs/FLC/la/A', 'cfg/XX', '']) assert.equal((await ghi(chu, p, {}))[0], 400, p);
  for (const u of ['/seed-FLC.json', '/../server/kho.js', '/%2e%2e/package.json']) assert.equal((await lay(chu, u))[0], 404, u);
  assert.equal((await ghi(chu, 'cs/FLC/hs/Q', [1]))[0], 400);
  assert.equal((await fetch(goc + '/api/dang-xuat', { method: 'POST', headers: { cookie: chu, 'Content-Type': 'text/plain' }, body: '{}' })).status, 415);
});
test('đổi mật khẩu và khóa tài khoản làm mất phiên cũ', async () => {
  kho.taoNguoi({ tenDn: 'tam', hoTen: 'Tạm', vaiTro: 'ke_toan', coSo: ['FLC'], mk: MK });
  const p1 = (await vao('tam')).ck, p2 = (await vao('tam')).ck;
  const r = await fetch(goc + '/api/doi-mat-khau', { method: 'POST', headers: { cookie: p1, 'Content-Type': 'application/json' }, body: JSON.stringify({ cu: MK, moi: 'mat-khau-moi-2' }) });
  assert.equal(r.status, 200); assert.equal((await lay(p2, '/api/doc?path=cfg/FLC'))[0], 401);
  const p3 = (await vao('tam', 'mat-khau-moi-2')).ck; assert.equal((await lay(p3, '/api/doc?path=cfg/FLC'))[0], 200);
  kho.khoaNguoi('tam', true); assert.equal((await lay(p3, '/api/doc?path=cfg/FLC'))[0], 401); assert.equal((await vao('tam', 'mat-khau-moi-2')).ma, 401);
});
test('sao lưu mở lại được và chỉ giữ số bản quy định', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-')); let f; for (let i = 0; i < 3; i++) { f = kho.saoLuu(d, 2); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5); }
  assert.equal(fs.readdirSync(d).length, 2); const k2 = moKho(f); assert.equal(k2.doc('cfg/HK').data.PTT_Cu, 4500000); k2.dong(); fs.rmSync(d, { recursive: true });
});
test('quan-tri nap: nhận thẳng file sao lưu của bản trên trình duyệt, không nạp chồng lên dữ liệu đã có', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-')), f = path.join(d, 'sl.json');
  fs.writeFileSync(f, JSON.stringify({ loai: 'hocphi-xem-thu', docs: { 'cs/FLC/hs/A01': { ma: 'A01', ten: 'Bé Mẫu' } } }));
  const nap = () => require('node:child_process').spawnSync(process.execPath, [path.join(__dirname, '../server/quan-tri.js'), 'nap', f], { env: { ...process.env, DU_LIEU: d }, encoding: 'utf8' });
  const a = nap(); assert.equal(a.status, 0, a.stderr); assert.match(a.stdout, /Đã nạp FLC: 1 học sinh/);
  const k = moKho(path.join(d, 'hocphi.db')); assert.equal(k.doc('cs/FLC/hs/A01').data.ten, 'Bé Mẫu'); k.dong();
  assert.equal(nap().status, 1); fs.rmSync(d, { recursive: true });
});
test('quản lý tài khoản trên web: chỉ chủ trường, chỉ trong cơ sở mình, không tự khóa mình', async () => {
  const chu = (await vao('chu')).ck, kt = (await vao('ktoan')).ck; let r;
  const tk = async (ck, b) => { const x = await fetch(goc + '/api/tai-khoan', b ? { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: ck }, body: JSON.stringify(b) } : { headers: { cookie: ck } }); return [x.status, await x.json()]; };
  const moi = { viec: 'tao', tenDn: 'sale9', hoTen: 'Sale', vaiTro: 'tuyen_sinh', coSo: ['FLC'] };
  assert.equal((await tk('', moi))[0], 401); assert.equal((await tk(kt, moi))[0], 403); assert.equal((await tk(kt))[0], 403);
  r = await tk(chu, moi); assert.equal(r[0], 200); const p = (await vao('sale9', r[1].matKhau)); assert.equal(p.ma, 200);
  assert.equal((await tk(chu, moi))[0], 409); assert.equal((await tk(p.ck))[0], 403);
  for (const sai of [{ tenDn: 'A b' }, { vaiTro: 'constructor' }, { coSo: [] }, { coSo: ['XX'] }, { hoTen: ' ' }]) assert.equal((await tk(chu, { ...moi, tenDn: 'khac1', ...sai }))[0], 400, JSON.stringify(sai));
  assert.equal((await tk(chu, { ...moi, viec: 'sua', vaiTro: 'ke_toan' }))[0], 200); assert.equal((await lay(p.ck, '/api/doc?path=cfg/FLC'))[0], 401);
  const mk2 = (await tk(chu, { viec: 'mat-khau', tenDn: 'sale9' }))[1].matKhau; assert.equal((await vao('sale9', r[1].matKhau)).ma, 401); assert.equal((await vao('sale9', mk2)).ma, 200);
  assert.equal((await tk(chu, { viec: 'khoa', tenDn: 'sale9' }))[0], 200); assert.equal((await vao('sale9', mk2)).ma, 401);
  for (const viec of ['khoa', 'sua', 'mat-khau']) assert.equal((await tk(chu, { ...moi, viec, tenDn: 'chu' }))[0], 400);
  // chủ trường 1 cơ sở không đụng được tài khoản có cơ sở khác, không giao được cơ sở khác
  const c1 = await tk(chu, { ...moi, tenDn: 'chuflc', vaiTro: 'chu_truong' }), ck1 = (await vao('chuflc', c1[1].matKhau)).ck;
  assert.equal((await tk(ck1, { viec: 'mat-khau', tenDn: 'chu' }))[0], 404); assert.equal((await tk(ck1, { ...moi, tenDn: 'x01', coSo: ['HK'] }))[0], 403);
  assert.ok(!(await tk(ck1))[1].ds.some(n => n.tenDn === 'chu')); assert.ok(!JSON.stringify((await tk(chu))[1]).includes('muoi'));
  const nk = JSON.stringify(kho.nhatKy('tai-khoan/sale9', 9)); assert.match(nk, /khóa/); assert.ok(!nk.includes(mk2));
});
test('phiếu quyết toán: thiếu quyết định thì không chốt được, đã chốt thì chỉ chủ trường mở lại', async () => {
  const kt = (await vao('ktoan')).ck, ql = (await vao('qly')).ck, chu = (await vao('chu')).ck, P = 'cs/FLC/quyettoan/A01', q = { ma: 'A01', loai: 'nghi', ngayCuoi: '2027-01-08', trangThai: 'nhap', sua: { G: { tien: 1 } } };
  const rev = () => (kho.doc(P) || { rev: 0 }).rev;
  assert.equal((await ghi(ql, P, q))[0], 403); assert.equal((await ghi(kt, P, q))[0], 200);
  assert.equal((await ghi(kt, P, { ...q, trangThai: 'chot', kq: { dong: [] } }, rev()))[0], 400);
  const c = { ...q, trangThai: 'chot', kq: { dong: [] }, sua: { G: { tien: 1, lyDo: 'a', qd: '1', ngayKy: '2027-01-08', duyet: 'BGH' } }, lichSu: [{ viec: 'Chốt phiếu' }] };
  assert.equal((await ghi(kt, P, c, rev()))[0], 200); assert.equal((await ghi(kt, P, { ...c, trangThai: 'nhap' }, rev()))[0], 403);
  assert.equal((await ghi(chu, P, { ...c, ngayCuoi: '2027-01-09' }, rev()))[0], 403); assert.equal((await ghi(chu, P, { ...c, trangThai: 'nhap' }, rev()))[0], 400);
  assert.equal((await ghi(chu, P, { ...c, trangThai: 'nhap', kq: null, lichSu: [...c.lichSu, { viec: 'Mở lại phiếu', lyDo: 'nhập nhầm' }] }, rev()))[0], 200);
});
test('sao lưu dọn theo ngày: khởi động lại nhiều lần không đẩy mất bản của các ngày trước', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-')), nay = Date.now(), ten = (ngay, gio) => `hocphi-${new Date(nay - ngay * 864e5).toISOString().slice(0, 10)}T${gio}-00-00-000Z.db`;
  for (let i = 1; i <= 40; i++) for (const g of ['01', '02']) fs.writeFileSync(path.join(d, ten(i, g)), 'x');
  for (let i = 0; i < 35; i++) kho.saoLuu(d), Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2);
  const L = fs.readdirSync(d);
  for (let i = 1; i < 30; i++) { assert.ok(L.includes(ten(i, '02')), 'mất bản ngày ' + i); assert.ok(!L.includes(ten(i, '01')), 'thừa bản ngày ' + i); }
  assert.ok(!L.includes(ten(35, '02'))); assert.ok(L.length <= 45, String(L.length)); fs.rmSync(d, { recursive: true });
});
test('kế toán thêm ưu đãi: dòng mới phải có mã và không trùng mã', async () => {
  const kt = (await vao('ktoan')).ck, d = kho.doc('cfg/FLC'), them = (...x) => ({ ...d.data, dmUuDai: [...d.data.dmUuDai, ...x] }), ma = d.data.dmUuDai[0].ma;
  assert.equal((await ghi(kt, 'cfg/FLC', them({ ten: 'Không mã', pct: 0.1 }), d.rev))[0], 403);
  assert.equal((await ghi(kt, 'cfg/FLC', them({ ma, ten: 'Trùng', pct: 1 }), d.rev))[0], 403);
  assert.equal((await ghi(kt, 'cfg/FLC', them({ ma: 'MOI1', ten: 'a' }, { ma: 'MOI1', ten: 'b' }), d.rev))[0], 403);
  assert.equal((await ghi(kt, 'cfg/FLC', them({ ma: 'MOI1', ten: 'a', pct: 0.1 }), d.rev))[0], 200);
});
test('kỳ đã chốt: kế toán chỉ ghi lại được lần xuất biểu phí', async () => {
  const kt = (await vao('ktoan')).ck, p = 'cs/FLC/kythu/KX', d = { ten: 'Quý X', dau: '2027-01-01', cuoi: '2027-03-31', trangThai: 'chot' }; kho.napNhieu({ [p]: d }, 'thu');
  const rev = () => kho.doc(p).rev;
  assert.equal((await ghi(kt, p, { ...d, daXuat: { A: { tien: 1 } }, ngayXuat: '2027-01-02' }, rev()))[0], 200);
  assert.equal((await ghi(kt, p, { ...d, trangThai: 'nhap' }, rev()))[0], 403);
  assert.equal((await ghi(kt, p, { ...d, cuoi: '2027-04-30', daXuat: {} }, rev()))[0], 403);
  assert.equal((await ghi(kt, p, null, rev()))[0], 403);
});
test('tuyển sinh không sửa, xóa phiếu của người khác', async () => {
  for (const [t, h] of [['sale-a', 'Sale A'], ['sale-b', 'Sale B']]) kho.taoNguoi({ tenDn: t, hoTen: h, vaiTro: 'tuyen_sinh', coSo: ['FLC'], mk: MK });
  const a = (await vao('sale-a')).ck, b = (await vao('sale-b')).ck, kt = (await vao('ktoan')).ck, p = 'cs/FLC/tuvan/PA', d = { ten: 'Bé', maHS: '', chu: 'sale-a', nguoi: 'Sale A' }, rev = q => kho.doc(q).rev;
  assert.equal((await ghi(b, p, d))[0], 403);   // không lập phiếu đứng tên người khác
  assert.equal((await ghi(a, p, d))[0], 200);
  assert.equal((await ghi(b, p, { ...d, chu: 'sale-b' }, rev(p)))[0], 403); assert.equal((await ghi(b, p, null, rev(p)))[0], 403);
  assert.equal((await ghi(kt, p, { ...d, ten: 'Bé 2' }, rev(p)))[0], 200);
  assert.equal((await ghi(a, p, { ...d, ten: 'Bé 3' }, rev(p)))[0], 200);
  kho.napNhieu({ 'cs/FLC/tuvan/PB': { ten: 'Cũ', maHS: '', nguoi: 'Sale A' } }, 'thu');   // phiếu cũ chỉ có họ tên
  assert.equal((await ghi(b, 'cs/FLC/tuvan/PB', null, rev('cs/FLC/tuvan/PB')))[0], 403); assert.equal((await ghi(a, 'cs/FLC/tuvan/PB', null, rev('cs/FLC/tuvan/PB')))[0], 200);
});
