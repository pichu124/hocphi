'use strict';
/* Các ví dụ bằng số trong docs/Quy_tac_... phải ra đúng với engine.js + cài đặt mẫu. */
const test = require('node:test'), assert = require('node:assert/strict');
const HP = require('../web/engine.js'); const { mau } = require('../server/cai-dat-mau.js');
const KY = { Q3: ['2026-07-01', '2026-09-30'], Q1: ['2027-01-01', '2027-03-31'], Q2: ['2027-04-01', '2027-06-30'] };
function tinh(cs, ky, h, data = {}) {
  const [dau, cuoi] = KY[ky];
  h = { ma: 'X', trangThai: 'Đang học', ngaySinh: '2023-03-01', hpGoc: cs === 'KM' ? 5500000 : 10500000, ky: 3, nhapHoc: '2025-09-01', ...h };
  return HP.billing(HP.ctx(mau(cs), cs, { id: ky, ten: ky, dau, cuoi }), h, { lichsu: h.den ? [{ ma: 'X', den: h.den }] : [], ...data });
}
const ud = (...m) => m.map(ma => ({ ma }));
test('2.3 ưu đãi', () => {
  const gia = (cs, h) => tinh(cs, 'Q3', h).months[0].fee;
  assert.equal(gia('HK', { uuDai: ud('CUDAN', 'ACE') }), 8978000);
  assert.equal(gia('HK', { ky: 6 }), 10080000);
  assert.equal(gia('HK', { ky: 6, uuDai: ud('ACE') }), 9450000);
  assert.equal(gia('HK', { ky: 12 }), 9450000);
  assert.equal(gia('FLC', { ky: 12, uuDai: ud('ACEG12') }), 8925000);
  assert.equal(gia('KM', { ky: 12, uuDai: ud('ACE') }), 4859000);
});
test('2.4 nhập học giữa tháng, giữa năm', () => {
  let b = tinh('HK', 'Q1', { ky: 12, nhapHoc: '2027-01-15' });
  assert.deepEqual([b.months[0].amount, b.ptt, b.hl], [4752000, 2520000, 2520000]);
  b = tinh('KM', 'Q1', { nhapHoc: '2027-01-15' });
  assert.deepEqual([b.months[0].amount, b.ptt, b.hl], [2750000, 2040000, 2520000]);
  assert.equal(tinh('HK', 'Q1', { nhapHoc: '2027-03-02' }).hp, 10500000);
  assert.equal(tinh('HK', 'Q2', { nhapHoc: '2027-05-03' }).months[0].amount, 10500000);
});
test('2.1 PTT và học liệu học sinh cũ / mới', () => {
  const f = (cs, nhapHoc) => { const b = tinh(cs, 'Q3', { nhapHoc }); return [b.ptt, b.hl]; };
  assert.deepEqual(f('HK', '2024-09-01'), [4500000, 4500000]);
  assert.deepEqual(f('KM', '2024-09-01'), [3500000, 4500000]);
  assert.deepEqual(f('HK', '2026-07-15'), [5000000, 5000000]);
});
test('2.5 bán trú: thu 64 ngày, quý sau hoàn đúng số ngày có phép kế toán nhập (đã gồm 6 lễ), không tự hoàn lễ', () => {
  assert.equal(tinh('HK', 'Q1', {}).banTru, 5440000);
  assert.equal(tinh('HK', 'Q2', {}, { tienan: { X: { '2027-01': { cp: 1 }, '2027-02': { cp: 8 } } } }).hoanBT, 765000);
  assert.equal(tinh('HK', 'Q2', {}).hoanBT, 0);
});
test('2.2 kỳ đóng lệch quý và năm cuối', () => {
  const b = tinh('HK', 'Q1', { ky: 6, den: '2027-01-31' });
  assert.deepEqual([HP.toS(b.J), HP.toS(b.N), b.O], ['2027-02-01', '2027-06-30', 5]);
  assert.equal(tinh('HK', 'Q1', { ky: 12, ngaySinh: '2021-03-01' }).O, 6);
});
// ---- Quyết định 22/12/2026 ----
const thang = (m, h, data = {}) => HP.billing(HP.ctx(mau('HK'), 'HK', { id: 'T', loai: 'thang', dau: `2027-0${m}-01`, cuoi: HP.toS(HP.eom(HP.toN(`2027-0${m}-01`))) }),
  { ma: 'X', trangThai: 'Đang học', ngaySinh: '2023-03-01', hpGoc: 10500000, nhapHoc: '2025-09-01', ...h }, { lichsu: h.den ? [{ ma: 'X', den: h.den }] : [], ...data });
test('đóng theo tháng: học phí, bán trú, PTT, học liệu và hoàn bán trú đều theo tháng; xe buýt vẫn theo quý', () => {
  let b = tinh('HK', 'Q1', { ky: 1, den: '2026-12-31', xeBus: 3000000 });       // kỳ quý: chỉ tháng 1 (21 ngày), HS cũ 4.500.000/12
  assert.deepEqual([b.hp, b.btDays, b.ptt, b.hl, b.bus], [10500000, 21, 375000, 375000, 9000000]);
  b = thang(2, { ky: 1, den: '2027-01-31', xeBus: 3000000 }, { tienan: { X: { '2027-01': { cp: 2 }, '2026-12': { cp: 5 } } } });
  assert.deepEqual([b.hp, b.btDays, b.bus, b.ptt, b.hoanBT, HP.toS(b.N)], [10500000, 20, 0, 375000, 170000, '2027-02-28']);
  assert.equal(thang(2, { ky: 1, den: '2027-01-31', nhapHoc: '2027-01-15' }).ptt, 420000);          // HS mới
  assert.equal(thang(2, { ky: 1, den: '2027-01-31', pttThang: 300000 }).ptt, 300000);               // mức riêng của bé
  assert.equal(thang(2, { ky: 1, den: '2027-01-31', kyPTT: 12 }).ptt, 0);
  assert.equal(thang(2, { ky: 1, den: '2027-01-31' }, { btDaThu: '2027-03-31' }).banTru, 0);        // kỳ cũ đã thu bán trú cả quý: không thu lần 2
  assert.equal(thang(2, { ky: 3, den: '2027-01-31' }).phaiNop, 0);
});
test('PTT và học liệu đóng theo quý hoặc 6 tháng', () => {
  const f = (ky, h) => { const b = tinh('HK', ky, h); return [b.ptt, b.hl]; };
  assert.deepEqual(f('Q3', { kyPTT: 3 }), [1125000, 1125000]); assert.deepEqual(f('Q1', { kyPTT: 3 }), [1125000, 1125000]);
  assert.deepEqual(f('Q3', { kyPTT: 6 }), [2250000, 2250000]); assert.deepEqual(f('Q1', { kyPTT: 6 }), [2250000, 2250000]); assert.deepEqual(f('Q2', { kyPTT: 6 }), [0, 0]);
  assert.deepEqual(f('Q1', { kyPTT: 3, nhapHoc: '2027-02-15' }), [840000, 840000]);                  // nhập giữa năm: 2 tháng × 420.000
  assert.deepEqual(f('Q2', { kyPTT: 3, nhapHoc: '2027-02-15' }), [1260000, 1260000]);
});
// ---- Quyết định 24/12/2026 ----
test('hạn ưu đãi tính theo ngày nhập học: trước ngày 10 tính luôn tháng đó', () => {
  const f = (d, n) => HP.toS(HP.hanThang(HP.toN(d), n));
  assert.equal(f('2026-02-02', 12), '2027-01-31'); assert.equal(f('2026-02-15', 12), '2027-02-28');
  assert.equal(f('2026-02-09', 12), '2027-01-31'); assert.equal(f('2026-02-10', 12), '2027-02-28');
  assert.equal(f('2027-03-08', 24), '2029-02-28');
});
test('gói đóng lệch quý: đã đóng hết T1 thu 5 tháng, hết T2 thu 7 tháng', () => {
  const f = den => { const b = tinh('HK', 'Q1', { ky: 6, den }); return [HP.toS(b.J), HP.toS(b.N), b.O]; };
  assert.deepEqual(f('2027-01-31'), ['2027-02-01', '2027-06-30', 5]);
  assert.deepEqual(f('2027-02-28'), ['2027-03-01', '2027-09-30', 7]);
});
test('biểu phí nhập học mẫu của trường: nhập học 08/03/2027, đóng 12 tháng', () => {
  const c = mau('FLC'); c.chuongTrinh = [{ ma: 'CT', ten: 'CT', items: [{ ud: 'KM', gd: 'Đặc biệt', thang: 24, nhom: 'Cá nhân' }, { ud: 'NHOM', gd: 'Đặc biệt', thang: 24, nhom: 'Gom nhóm' }] }];
  c.dmUuDai.push({ ma: 'KM', ten: 'KM', pct: 1.2 / 9 }, { ma: 'NHOM', ten: 'Nhóm', pct: .2 }); c.coSo.FLC.dgNgay = 360000 / (1 - 1.2 / 9);
  const b = HP.billing(HP.ctx(c, 'FLC', { id: 'Q', dau: '2027-01-01', cuoi: '2027-03-31' }), { ma: 'M', trangThai: 'Đang học', ngaySinh: '2024-01-01', nhapHoc: '2027-03-08', ky: 12, hpGoc: 9000000, ctMa: 'CT', ctNhom: ['Cá nhân'] }, {});
  assert.deepEqual([b.hpLines.map(l => [l.qty, l.price]), HP.toS(b.N), b.hp, b.ptt, b.hl, b.banTru], [[[18, 360000], [11, 7800000]], '2028-02-29', 92280000, 1680000, 1680000, 1530000]);
});
test('chính sách chung: có ngày kết thúc, đổi mã theo năm học, bé tự theo chính sách mới', () => {
  const c = mau('HK'), fee = (d, h = {}) => HP.month(HP.ctx(c, 'HK'), { nhapHoc: '2025-09-01', hpGoc: 10000000, ...h }, HP.toN(d), 12, false).fee;
  c.chinhSach.forEach(r => { r.den = '2027-06-30'; });
  assert.equal(fee('2027-08-01'), 9000000);                                                          // chưa có chính sách mới: tạm theo chính sách cũ
  c.chinhSach.push({ ma: 'CS2728', tu: '2027-07-01', ky: 12, nam: 1, pct: .08, tran: .15, soUD: 2, pv: '' }, { ma: 'KHOA24', tu: '2024-07-01', ky: 12, nam: 1, pct: .12, tran: .2, soUD: 2, pv: 'chon' });
  assert.equal(fee('2027-06-01'), 9000000); assert.equal(fee('2027-08-01'), 9200000);
  assert.equal(fee('2027-08-01', { csMa: 'KHOA24' }), 8800000);
});
test('ghi ưu đãi theo từng giai đoạn, đến khi ra trường không ghi ngày', () => {
  const g = { ma: 'DB', gd: 'Đặc biệt', ky: 12, pct: .15, den: '2027-07-31' };
  let b = tinh('HK', 'Q1', { ky: 12, den: '2026-12-31', uuDai: [g, { ma: 'CUDAN' }], capDB: .15 });
  assert.deepEqual(b.udDoan.map(d => [HP.toS(d.tu), HP.toS(d.den), d.muc, d.chan]), [
    ['2027-01-01', '2027-07-31', ['DB 15%', 'Cư dân tòa nhà 5%'], '15%'], ['2027-08-01', '2027-12-31', ['Cư dân tòa nhà 5%', 'Đóng 12 tháng 10% (chính sách hiện hành)'], '']]);
  b = tinh('HK', 'Q1', { den: '2026-12-31', ngaySinh: '2021-03-01', uuDai: [{ ma: 'CUDAN', den: '2027-06-30' }] });
  assert.equal(b.ud, 'Cư dân tòa nhà 5% đến khi ra trường');
});
test('chương trình xét theo ngày đặt cọc, có ngoại lệ', () => {
  const p = { tu: '2026-01-01', den: '2026-02-28' }, f = h => HP.ctConHan(p, HP.ngayXetCT(h));
  assert.equal(f({ ngayCoc: '2026-02-20', nhapHoc: '2026-03-15' }), true); assert.equal(f({ nhapHoc: '2026-03-15' }), false);
});
test('sổ tiền ăn: có phép + không phép + ăn thực tế phải bằng số ngày học', () => {
  assert.equal(HP.soNgayLech(22, { cp: 2, kp: 2, an: 20 }), 2); assert.equal(HP.soNgayLech(22, { cp: 2, kp: 2, an: 18 }), 0); assert.equal(HP.soNgayLech(22, { cp: 1, an: 20 }), -1); assert.equal(HP.soNgayLech(22, { cp: 3 }), 0);
  // bé học đủ kỳ: chỉ hoàn ngày có phép, nhập ăn thực tế không làm hoàn cả ngày không phép
  assert.equal(tinh('HK', 'Q2', {}, { tienan: { X: { '2027-03': { cp: 2, kp: 2, an: 19 } } } }).hoanBT, 170000);
});
test('xe buýt: tính tròn nửa tháng, hủy giữa quý không hoàn trừ khi trường duyệt', () => {
  const x = 3000000, q = (ky, h, truoc) => tinh('HK', ky, { xeBus: x, ...h }, { truoc });
  const chuaThu = { btDays: 64, bus: 0, busThang: 0 }, daThu = { btDays: 64, bus: 9000000, busThang: 3 };
  assert.equal(q('Q1', {}).bus, 9000000);
  assert.equal(q('Q1', { busTu: '2027-02-15' }).bus, 6000000);
  assert.equal(q('Q1', { busTu: '2027-02-16' }).bus, 4500000);
  assert.equal(q('Q1', { busDen: '2027-02-15' }).bus, 4500000);
  assert.equal(q('Q1', { busDen: '2027-02-28' }).bus, 6000000);
  assert.equal(q('Q1', { nhapHoc: '2027-05-10' }).bus, 0);
  assert.equal(q('Q1', { blTu: '2027-02-01', blDen: '2027-02-28' }).bus, 9000000);   // không được bảo lưu
  let b = q('Q2', { busDen: '2027-02-10' }, daThu);
  assert.deepEqual([b.bus, b.busDC, b.busKhongHoan, b.tongHoan], [0, 0, 1.5, 0]);
  b = q('Q2', { busDen: '2027-02-10', busHoan: 'co' }, daThu);
  assert.deepEqual([b.busDC, b.busKhongHoan, b.tongHoan], [-4500000, 0, 4500000]);
  b = q('Q2', { trangThai: 'Nghỉ học', raTruong: '2027-02-26' }, daThu);
  assert.deepEqual([b.busDC, b.busKhongHoan], [0, 1]);
  b = q('Q2', { blTu: '2027-02-01', blDen: '2027-03-31' }, daThu);
  assert.deepEqual([b.busDC, b.busKhongHoan], [0, 0]);
  b = q('Q2', { busTu: '2027-02-16' }, chuaThu);   // đăng ký sau khi chốt: thu thêm 1,5 tháng
  assert.deepEqual([b.bus, b.busDC], [9000000, 4500000]);
  assert.equal(q('Q2', {}, chuaThu).busDC, 0);
  assert.equal(q('Q2', { busTu: '2026-09-01', blTu: '2027-01-01', blDen: '2027-03-31' }, chuaThu).busDC, 0);   // bảo lưu cả quý, không truy thu
});
test('hạn nộp kỳ tháng: 5 ngày làm việc sau ngày xuất, trừ T7, CN và ngày lễ', () => {
  const han = (d, le = []) => HP.toS(HP.workdaysAfter(HP.toN(d), 5, le.map(HP.toN)));
  assert.equal(han('2027-03-01'), '2027-03-08');
  assert.equal(han('2027-03-05'), '2027-03-12');
  assert.equal(han('2027-03-06'), '2027-03-12');
  assert.equal(han('2027-03-01', ['2027-03-03']), '2027-03-09');
});
test('bảo lưu / nghỉ học giữa quý: hoàn = ngày đã thu − ngày ăn thực tế', () => {
  const truoc = { btDays: 64, bus: 0, busThang: 0 }, G = 85000;
  const bl = { ky: 12, den: '2027-06-30', blTu: '2027-02-01', blDen: '2027-03-31' };
  let b = tinh('HK', 'Q2', bl, { truoc });                      // ăn 20 ngày tháng 1
  assert.deepEqual([b.hoanBT, b.dcDays, b.thieuAn], [43 * G, 43, []]);
  b = tinh('HK', 'Q2', bl, { truoc, tienan: { X: { '2027-01': { cp: 1 } } } });   // ngày lễ 01/01 cộng vào có phép
  assert.equal(b.hoanBT, 44 * G);
  const nghi = { trangThai: 'Nghỉ học', raTruong: '2027-02-26', den: '2027-03-31' };
  b = tinh('HK', 'Q2', nghi, { truoc });
  assert.equal(b.hoanBT, (64 - 21 - 20) * G);
  b = tinh('HK', 'Q2', { ...nghi, raTruong: '2027-02-17' }, { truoc, tienan: { X: { '2027-02': { an: 6 } } } });
  assert.equal(b.hoanBT, (64 - 21 - 6) * G); assert.deepEqual(b.thieuAn, []);
  assert.deepEqual(tinh('HK', 'Q2', { ...nghi, raTruong: '2027-02-17' }, { truoc }).thieuAn, ['2027-02']);
  // bảo lưu đã khai trước khi thu: đã trừ sẵn, không hoàn lần 2
  assert.equal(tinh('HK', 'Q2', bl, { truoc: { btDays: 21, bus: 0, busThang: 0 } }).hoanBT, 0);
  // nghỉ từ kỳ trước nữa: không hoàn mãi
  assert.equal(tinh('HK', 'Q2', { ...nghi, raTruong: '2026-11-15' }).hoanBT, 0);
});

test('mã VietQR: đúng ngân hàng, số tiền, nội dung không dấu và mã kiểm tra', () => {
  const V = require('../web/vietqr.js');
  assert.equal(V.binCua('TP Bank - Chi nhánh Tây Hà Nội'), '970423'); assert.equal(V.binCua('Ngân hàng lạ'), '');
  assert.equal(V.chuoi({ nganHang: 'TPBank', soTK: '00.123.456.789', tien: 35550000, noiDung: 'FLC001 Nguyễn Văn Đức nop Quý I.2027' }),
    '00020101021238550010A000000727012500069704230111001234567890208QRIBFTTA53037045408355500005802VN62400836FLC001 Nguyen Van Duc nop Quy I.202763047EA6');
});

test('2.3 ưu đãi ghi bằng tiền', () => {
  const c = mau('HK'), u = (ma, kt, tien, them) => c.dmUuDai.push({ ma, ten: ma, kt, tien, gd: 'Riêng', ky: 0, ...them });
  u('G500', 'giam', 500000); u('G2TR', 'giam', 2000000); u('C79', 'con', 7900000); u('C82', 'con', 8250500); u('C12', 'con', 12000000); u('C6T', 'con', 7000000, { ky: 6 }); u('TRONG', 'con', '');
  const b = (h, ky = ['2026-07-01', '2026-09-30']) => HP.billing(HP.ctx(c, 'HK', { id: 'K', ten: 'K', dau: ky[0], cuoi: ky[1] }), { ma: 'X', trangThai: 'Đang học', ngaySinh: '2023-03-01', hpGoc: 10500000, ky: 3, nhapHoc: '2025-09-01', ...h }, {});
  const gia = (h) => b(h).months[0].fee;
  assert.equal(gia({ uuDai: ud('G500') }), 10000000);
  assert.equal(gia({ uuDai: ud('CUDAN', 'G500') }), 9475000);            // 5% trước, rồi trừ đúng 500.000
  assert.equal(gia({ uuDai: ud('G2TR') }), 8925000);                     // vượt trần 15%
  assert.equal(gia({ ky: 6, uuDai: ud('G500') }), 9580000);              // cộng chính sách đóng 6 tháng 4%
  assert.equal(gia({ uuDai: ud('C79') }), 7900000);                      // không chặn trần
  assert.equal(gia({ ky: 12, uuDai: ud('C82', 'CUDAN', 'ACE') }), 8250500);   // đúng số tiền, không cộng ưu đãi khác, không làm tròn
  assert.equal(gia({ uuDai: ud('C12', 'CUDAN') }), 9975000);             // cao hơn HP gốc: không tác dụng
  assert.equal(gia({ uuDai: ud('C6T') }), 10500000); assert.equal(gia({ ky: 6, uuDai: ud('C6T') }), 7000000);
  assert.equal(gia({ uuDai: ud('TRONG') }), 10500000);                   // chưa nhập số tiền: không được thành miễn phí
  assert.equal(gia({ uuDai: [{ ma: 'G500', kt: 'giam', tien: 700000 }] }), 9800000);   // sửa riêng cho bé
  assert.equal(gia({ uuDai: [{ ma: 'G500', kt: 'pct', pct: .1 }] }), 9450000); assert.equal(gia({ uuDai: [{ ma: 'ACE', kt: 'con', tien: 9000000 }] }), 9000000);
  assert.equal(gia({ uuDai: [{ ma: 'C79', den: '2026-06-30' }] }), 10500000);
  const x = b({ uuDai: [{ ma: 'C79', den: '2026-08-31' }] }); assert.deepEqual(x.months.map(m => m.fee), [7900000, 7900000, 10500000]); assert.equal(x.udDoan[0].muc[0], 'C79 học phí còn 7.900.000đ/tháng');
  const m = b({ nhapHoc: '2027-01-15', uuDai: ud('C79') }, ['2027-01-01', '2027-03-31']).months; assert.deepEqual([m[0].days, m[0].dg, m[1].fee], [11, 361000, 7900000]);
});
test('2.3 ưu đãi đặc biệt chỉ thay chính sách hiện hành khi đúng gói đang đóng', () => {
  const uuDai = [{ ma: 'CUDAN' }, { ma: 'ACEG12', gd: 'Đặc biệt', ky: 12, pct: 0.15, den: '2027-07-31' }], p = ky => { const m = tinh('HK', 'Q1', { ky, den: '2026-12-31', capChung: 0.15, uuDai }).months[0]; return [m.H, m.p, m.fee]; };
  assert.deepEqual(p(6), [false, 0.04, 9576000]);    // cư dân 5% nối tiếp chính sách gói 6 tháng 4%
  assert.deepEqual(p(3), [false, 0, 9975000]);
  assert.deepEqual(p(12), [true, 0, 8479000]);       // đúng gói 12 tháng: 15% + 5%, không cộng chính sách 10%
});
test('2.3 ưu đãi trừ vào khoản nhập học: đúng khoản, không trừ học phí, không âm', () => {
  const c = mau('HK'); c.dmUuDai.push({ ma: 'GD', ten: 'Miễn phí ghi danh', khoan: 'phiGhiDanh', kt: 'giam', tien: 5000000, gd: 'Đặc biệt' }, { ma: 'DP', ten: 'Giảm đồng phục', khoan: 'phiDongPhuc', pct: 0.5, ky: 12 });
  c.chuongTrinh = [{ ma: 'CT', ten: 'Chào xuân', items: [{ ud: 'DP' }], qua: [{ khoan: 'phiCoc', kyTu: '6', chu: 'Miễn đặt cọc' }] }];
  const h = { ma: 'X', trangThai: 'Đang học', hpGoc: 10500000, nhapHoc: '2027-01-04', ctMa: 'CT', ky: 12, uuDai: [{ ma: 'GD' }] }, C = HP.ctx(c, 'HK', { id: 'Q', ten: 'Q', dau: '2027-01-01', cuoi: '2027-03-31' });
  assert.equal(HP.billing(C, h, {}).months[0].fee, 9450000);   // chỉ còn chính sách gói 12 tháng
  const giam = (k, khoan, gia) => HP.giamKhoan(HP.uuDaiKhoan(C, h, k), khoan, gia).map(x => x.giam);
  assert.deepEqual([giam(12, 'phiGhiDanh', 5000000), giam(12, 'phiGhiDanh', 3000000), giam(12, 'phiDongPhuc', 2800000), giam(6, 'phiDongPhuc', 2800000), giam(6, 'phiCoc', 5000000), giam(3, 'phiCoc', 5000000)], [[5000000], [3000000], [1400000], [], [5000000], []]);
  assert.equal(HP.chuMuc({ khoan: 'phiGhiDanh', kt: 'giam', tien: 5000000 }), 'giảm 5.000.000đ');
});
test('2.7 khoản nộp khi nhập học chỉ thu 1 lần, ở kỳ chứa ngày nhập học', () => {
  const phiNH = [{ khoan: 'phiGhiDanh', ten: 'Ghi danh', gia: 5000000, giam: 5000000 }, { khoan: 'phiCoc', ten: 'Đặt cọc', gia: 5000000, giam: 0 }], h = { nhapHoc: '2027-02-15', phiNH };
  assert.equal(tinh('HK', 'Q1', h).phiNH, 5000000);
  assert.equal(tinh('HK', 'Q1', { ...h, nhapHoc: '2027-04-05' }).phiNH, 0);
  assert.equal(tinh('HK', 'Q2', h, { phiNHXong: true }).phiNH, 0);
  assert.equal(tinh('HK', 'Q1', { ...h, ky: 1 }).phiNH, 0);   // đóng theo tháng: thu ở kỳ tháng 2
});
// ---- Kỳ đóng khác 1/3/6/12 tháng (25/12/2026) ----
test('2.2 đóng đến hết 1 ngày tự chọn: 4 tháng (04–07/2027) và 8 tháng (01–08/2027), bé năm cuối', () => {
  const cuoi = { ngaySinh: '2021-03-01' }, f = (ky, h, d) => { const b = tinh('HK', ky, { ...cuoi, ...h }, d); return [b.O, HP.toS(b.N), b.k, b.hp]; };
  const a = { ky: 3, den: '2027-03-31', dongTu: '2027-04-01', dongDen: '2027-07-31' };
  assert.deepEqual(f('Q2', a), [4, '2027-07-31', 3, 42000000]);
  assert.deepEqual(f('Q1', { ...a, den: '2026-12-31' }), [3, '2027-03-31', 3, 31500000]);           // chưa tới ngày bắt đầu: vẫn theo gói 3 tháng
  assert.deepEqual(f('Q1', { ky: 0, den: '2026-12-31', dongTu: '2027-01-01', dongDen: '2027-08-31' }), [8, '2027-08-31', 6, 80640000]);   // ưu đãi như gói 6 tháng: 4%
  assert.equal(f('Q1', { ky: 0, den: '2026-12-31', dongTu: '2027-01-01', dongDen: '2027-08-31', dongGoi: '3' })[3], 84000000);
  assert.equal(f('Q2', { ...a, raTruong: '2027-06-30' })[0], 3);                                       // hồ sơ ghi rõ ngày ra trường thì theo ngày đó
});
test('2.2 học thêm sau 30/6 năm cuối: bán trú đến ngày đóng, PTT và học liệu theo tháng, không thu cả năm', () => {
  const g = (dongDen, nhapHoc = '2025-09-01') => { const b = HP.billing(HP.ctx(mau('HK'), 'HK', { id: 'Q3', dau: '2027-07-01', cuoi: '2027-09-30' }), { ma: 'X', trangThai: 'Đang học', ngaySinh: '2021-03-01', hpGoc: 10500000, ky: 3, nhapHoc, dongTu: '2027-04-01', dongDen }, { lichsu: [{ ma: 'X', den: dongDen }] }); return [b.O, b.hp, b.btDays, b.ptt, b.hl]; };
  assert.deepEqual(g('2027-07-31'), [0, 0, 22, 420000, 420000]); assert.deepEqual(g('2027-08-31'), [0, 0, 44, 840000, 840000]);
  assert.equal(HP.toS(HP.raTruong({ ngaySinh: '2021-03-01' })), '2027-06-30');
});
test('2.2 bé đóng theo tháng chuyển sang đóng đến hết 31/07: thu đủ quý, không sót PTT theo tháng', () => {
  const b = tinh('HK', 'Q2', { ky: 1, den: '2027-03-31', dongTu: '2027-04-01', dongDen: '2027-07-31' });
  assert.deepEqual([b.O, b.btDays, b.ptt], [4, 65, 1125000]);
});
test('mức học phí ngày sau ưu đãi làm tròn đến nghìn (ảnh 25/12/2026: học phí còn 7.800.000đ, vào học 25/12)', () => {
  const cf = mau('HK'); cf.dmUuDai = [...cf.dmUuDai, { ma: 'C78', ten: 'Còn 7,8', kt: 'con', tien: 7800000 }];
  const f = uuDai => { const b = HP.billing(HP.ctx(cf, 'HK', { id: 'Q', dau: '2026-10-01', cuoi: '2026-12-31' }), { ma: 'X', trangThai: 'Đang học', hpGoc: 10500000, ky: 12, nhapHoc: '2026-12-25', uuDai }, {}); const l = b.hpLines[0]; return [l.qty, l.price, l.amount]; };
  assert.deepEqual(f([{ ma: 'C78' }]), [5, 357000, 1785000]);
  assert.deepEqual(f([])[1] % 1000, 0);
});

// ---- Yêu cầu 26/12/2026: quyết toán nghỉ học, ngày nghỉ dự kiến ----
test('ngày nghỉ dự kiến: học phí, bán trú, xe chỉ thu đến ngày đó; ưu đãi theo số tháng thực đóng', () => {
  let b = tinh('HK', 'Q1', { nghiDuKien: '2027-01-31', xeBus: 3000000 }); assert.deepEqual([b.O, b.btDays, b.banTru, b.bus], [1, 21, 1785000, 3000000]);
  assert.match(b.warn.join(), /Bé nghỉ dự kiến ngày 31\/01\/2027/); assert.doesNotMatch(b.warn.join(), /Năm cuối/);
  b = tinh('HK', 'Q1', { ky: 12, nghiDuKien: '2027-02-28' }); assert.deepEqual([b.hp, b.btDays, b.k], [21000000, 41, 3]);
  b = tinh('HK', 'Q1', { ky: 0, dongTu: '2027-01-01', dongDen: '2027-02-28', nghiDuKien: '2027-02-28' }); assert.deepEqual([b.hp, b.btDays], [21000000, 41]);
  b = tinh('HK', 'Q2', { ky: 12, nghiDuKien: '2027-02-28' }); assert.deepEqual([b.hp, b.banTru, b.ptt], [0, 0, 0]);
  assert.equal(tinh('HK', 'Q1', { ky: 12, nghiDuKien: '2029-12-31' }).O, 12);                                                      // sau ngày ra trường: không có tác dụng
  assert.equal(tinh('HK', 'Q1', { nhapHoc: '2027-01-15' }).banTru, 4590000);
});
test('ngày nghỉ có phép nhập muộn: hoàn đúng 1 lần ở kỳ sau', () => {
  const tienan = { X: { '2026-12': { cp: 3 }, '2027-01': { cp: 2 } } };
  let b = tinh('HK', 'Q2', {}, { tienan, cpDaHoan: { '2026-12': 1 } }); assert.deepEqual([b.cpMuon, b.hoanBT, b.cpThang['2026-12']], [2, 4 * 85000, 2]);
  b = tinh('HK', 'Q2', {}, { tienan, cpDaHoan: { '2026-12': 3 } }); assert.deepEqual([b.cpMuon, b.hoanBT], [0, 170000]);
});
// ---- Yêu cầu 30/12/2026 ----
test('trần ưu đãi đặc biệt khác nhau theo từng giai đoạn của bé', () => {
  const db = [{ ma: 'A1', kt: 'pct', pct: .2, gd: 'Đặc biệt' }, { ma: 'A2', kt: 'pct', pct: .1, gd: 'Đặc biệt' }], h = { nhapHoc: '2026-07-01', hpGoc: 10000000, uuDai: db, capDB: .12,
    tranGD: [{ tu: '2026-07-01', den: '2027-06-30', tran: .25 }, { tu: '2027-07-01', den: '2028-06-30', tran: .15 }, { tu: '2028-07-01', den: '2028-12-31', tran: '', so: 1 }] };
  const f = d => HP.month(HP.ctx(mau('HK'), 'HK'), h, HP.toN(d), 3, false).fee;
  assert.equal(f('2026-09-01'), 7500000); assert.equal(f('2027-06-01'), 7500000);    // 1 − 0,8 × 0,9 = 28% → trần 25%
  assert.equal(f('2027-07-01'), 8500000);                                            // năm thứ 2: trần 15%
  assert.equal(f('2028-08-01'), 8800000);                                            // giai đoạn không ghi trần: theo trần chung của bé 12%
  assert.equal(f('2029-01-01'), 8800000);                                            // ngoài các giai đoạn
  const het = { ...h, uuDai: db.map(u => ({ ...u, den: '2026-12-31' })) }, C = HP.ctx(mau('HK'), 'HK');
  assert.equal(HP.month(C, het, HP.toN('2027-02-01'), 3, false).H, false);           // hết ưu đãi đặc biệt thì về chính sách hiện hành
  assert.equal(HP.month(C, het, HP.toN('2027-02-01'), 3, false).fee, 10000000);
});
test('trần của chương trình theo năm học thứ 1, 2, 3 của bé, đếm từ ngày nhập học', () => {
  const c = mau('HK'); c.chuongTrinh = [{ ma: 'CT', ten: 'CT', tran: .25, tran2: .15, items: [{ ud: 'S', gd: 'Đặc biệt', thang: 36 }] }]; c.dmUuDai.push({ ma: 'S', ten: 'S', pct: .3 });
  const f = (d, x = {}) => HP.month(HP.ctx(c, 'HK'), { nhapHoc: '2026-02-15', ngayCoc: '2026-02-01', hpGoc: 10000000, ctMa: 'CT', ...x }, HP.toN(d), 3, false).fee;
  assert.equal(f('2027-02-01'), 7500000); assert.equal(f('2027-03-01'), 8500000);    // nhập học sau ngày 10: năm thứ 1 hết tháng 2 năm sau
  assert.equal(f('2028-06-01'), 8500000);                                            // năm 3 để trống: như năm 2
  assert.equal(f('2027-03-01', { capDB: .2 }), 8000000);                             // trần riêng của bé vẫn được ưu tiên
});
test('biểu phí tách dòng khi trần đổi giữa kỳ dù ưu đãi giữ nguyên', () => {
  const b = tinh('HK', 'Q3', { hpGoc: 10000000, uuDai: [{ ma: 'DB', kt: 'pct', pct: .3, gd: 'Đặc biệt' }], tranGD: [{ tu: '2026-07-01', den: '2026-07-31', tran: .25 }, { tu: '2026-08-01', den: '', tran: .15 }] });
  assert.deepEqual(b.udDoan.map(d => d.chan), ['25%', '15%']); assert.equal(b.hp, 7500000 + 2 * 8500000);
});
test('ưu đãi anh chị em: hết hạn khi anh/chị/em được chọn ra trường hoặc nghỉ', () => {
  const anh = { ma: 'A', ngaySinh: '2021-03-01', nhapHoc: '2023-09-01', trangThai: 'Đang học' }, h = { ma: 'X', trangThai: 'Đang học', ngaySinh: '2024-03-01', nhapHoc: '2025-09-01', hpGoc: 10000000, ky: 3, uuDai: [{ ma: 'ACE', ace: 'A' }] };
  const f = (a, d, x = h) => HP.month(HP.ctx(mau('HK'), 'HK', {}, ma => ma === 'A' ? a : null), x, HP.toN(d), 3, false).fee;
  assert.equal(f(anh, '2027-06-01'), 9000000); assert.equal(f(anh, '2027-07-01'), 10000000);          // anh ra trường 30/6/2027
  const nghi = { ...anh, trangThai: 'Nghỉ học', raTruong: '2027-01-20' };
  assert.equal(f(nghi, '2027-01-01'), 9000000); assert.equal(f(nghi, '2027-02-01'), 10000000);
  assert.equal(f({ ...anh, nghiDuKien: '2027-01-20' }, '2027-02-01'), 10000000);
  assert.equal(f(null, '2027-07-01'), 9000000);                                                         // không tìm thấy hồ sơ: không tự cắt
  assert.equal(f(anh, '2027-03-01', { ...h, uuDai: [{ ma: 'ACE', ace: 'A', den: '2027-02-28' }] }), 10000000);   // có ngày kết thúc sớm hơn thì theo ngày sớm
});
test('bé tốt nghiệp trong thời gian của gói 6, 12 tháng: cảnh báo không tính được gói đó', () => {
  const f = (ky, h = {}) => tinh('HK', 'Q1', { ky, ngaySinh: '2021-03-01', den: '2026-12-31', ...h }), co = b => b.warn.some(w => /không thể tính gói/.test(w));
  assert.equal(f(12).thieuGoi, true); assert.equal(co(f(12)), true); assert.equal(f(12).O, 6);
  assert.equal(f(6).thieuGoi, false); assert.equal(co(f(6)), false);                 // đủ đúng 6 tháng đến 30/6
  assert.equal(f(3).thieuGoi, false); assert.equal(f(12, { ngaySinh: '2023-03-01' }).thieuGoi, false);
  assert.equal(f(12, { dongTu: '2027-01-01', dongDen: '2027-06-30' }).thieuGoi, false);   // kỳ đóng khác đến ngày ra trường
  assert.equal(tinh('HK', 'Q1', { ky: 6, den: '2027-02-28', raTruong: '2027-08-31' }).thieuGoi, false);   // đóng lệch quý 7 tháng nhưng vẫn thu đủ 6 tháng
  assert.equal(tinh('HK', 'Q2', { ky: 6, ngaySinh: '2021-03-01', den: '2027-03-31' }).thieuGoi, true);
});
test('phí phát sinh tự thêm: số lượng × đơn giá, không có đơn giá thì nhập thẳng số tiền', () => {
  const c = mau('HK'); c.phiPS = [{ ma: 'P1', ten: 'Dã ngoại', dvt: 'Lần', gia: 350000 }, { ma: 'P2', ten: 'Chụp ảnh', dvt: '', gia: 0 }];
  const h = { ma: 'X', trangThai: 'Đang học', ngaySinh: '2023-03-01', hpGoc: 10500000, ky: 3, nhapHoc: '2025-09-01' }, C = HP.ctx(c, 'HK', { id: 'K', ten: 'K', dau: '2027-01-01', cuoi: '2027-03-31' });
  const b = HP.billing(C, h, { phatsinh: [{ ma: 'X', kyId: 'K', x_P1: 2, x_P2: 150000, khac: 40000, khacND: 'Khác' }] }), b0 = HP.billing(C, h, {});
  assert.deepEqual(b.phiThem.map(x => [x.ten, x.sl, x.gia, x.tien]), [['Dã ngoại', 2, 350000, 700000], ['Chụp ảnh', 1, 150000, 150000]]);
  assert.deepEqual([b.khac, b.khacTay, b.phaiNop - b0.phaiNop], [890000, 40000, 890000]);
});
test('làm tròn: số lẻ của máy tính không làm mất 1.000đ', () => {
  assert.equal(HP.round(9000000 * 0.95 * 0.91, -3), 7781000); assert.equal(HP.round(232499.99999999997, -3), 233000);
  assert.equal(HP.round(1.005 * 1000 * 500, -3), 503000); assert.equal(HP.round(-2500, -3), -3000);
});
test('biểu phí không có dòng học phí 0đ: tổng số lượng × đơn giá = học phí', () => {
  for (const nhapHoc of ['2027-02-27', '2027-02-28', '2027-01-30', '2027-01-15']) for (const ky of [3, 6, 12]) {
    const b = tinh('HK', 'Q1', { ky, nhapHoc });
    assert.ok(b.hpLines.every(l => l.qty > 0 && l.amount > 0), nhapHoc);
    assert.equal(b.hpLines.reduce((s, l) => s + l.qty * l.price, 0), b.hp, nhapHoc);
  }
});
test('hoàn tiền ăn theo đơn giá phụ huynh đã nộp, không theo giá mới', () => {
  const X = { '2026-12': { cp: 2 }, '2027-01': { cp: 10 }, '2027-02': { cp: 1 } }, d = { tienan: { X }, giaBT: { '2026-12': 75000, '2027-01': 80000, '2027-02': 80000, '2027-03': 80000 } };
  let b = tinh('HK', 'Q2', {}, d); assert.deepEqual([b.giaHoan, b.hoanBT, b.banTru / b.btDays], [80000, 880000, 85000]);
  b = tinh('HK', 'Q2', {}, { ...d, cpDaHoan: { '2026-12': 1 } });   // tháng 12 nhập muộn 1 ngày: hoàn theo giá tháng 12
  assert.deepEqual([b.cpMuon, b.hoanBT, b.muonGia], [1, 955000, [{ gia: 75000, ngay: 1, thang: ['2026-12'] }]]);
  assert.equal(tinh('HK', 'Q2', {}, { tienan: { X } }).hoanBT, 935000);   // kỳ trước không có trong phần mềm: giá hiện tại
});
test('nghỉ giữa tháng vẫn thu trọn học phí tháng đó', () => {
  const b = tinh('HK', 'Q1', { nghiDuKien: '2027-02-10' }); assert.deepEqual([b.O, b.hp], [2, 21000000]);
});
test('nhập học vào cuối tuần cuối tháng: gói tính từ tháng sau, đủ số tháng', () => {
  const f = (ky, h) => { const b = tinh('HK', ky, h); return [b.O, HP.toS(b.J), b.O ? HP.toS(b.N) : '', b.hp]; };
  assert.deepEqual(f('Q1', { ky: 12, nhapHoc: '2027-01-30' }), [12, '2027-02-01', '2028-01-31', 113400000]);
  assert.deepEqual(f('Q1', { ky: 12, nhapHoc: '2027-01-29' }).slice(0, 3), [12, '2027-01-29', '2027-12-31']);   // thứ Sáu: còn 1 ngày học, tính từ tháng 1
  assert.deepEqual(f('Q1', { ky: 3, nhapHoc: '2027-01-30' }), [2, '2027-02-01', '2027-03-31', 21000000]);
  // tháng sau rơi sang quý khác: gói 12 vẫn thu ngay lúc nhập học, bé đóng theo tháng thì chờ kỳ của tháng đó
  const C = HP.ctx(mau('HK'), 'HK', { id: 'a', ten: 'a', dau: '2028-07-01', cuoi: '2028-09-30' }), g = ky => { const b = HP.billing(C, { ma: 'X', trangThai: 'Đang học', ngaySinh: '2025-03-01', hpGoc: 10500000, ky, nhapHoc: '2028-09-30' }, { lichsu: [] }); return [b.O, HP.toS(b.J), HP.toS(b.N)]; };
  assert.deepEqual(g(12), [12, '2028-10-01', '2029-09-30']); assert.equal(g(1)[0], 0);
});
