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
test('2.5 bán trú: thu 64 ngày, quý sau hoàn 6 lễ + 3 có phép', () => {
  assert.equal(tinh('HK', 'Q1', {}).banTru, 5440000);
  assert.equal(tinh('HK', 'Q2', {}, { tienan: { X: { '2027-02': { cp: 3 } } } }).hoanBT, 765000);
});
test('2.2 kỳ đóng lệch quý và năm cuối', () => {
  const b = tinh('HK', 'Q1', { ky: 6, den: '2027-01-31' });
  assert.deepEqual([HP.toS(b.J), HP.toS(b.N), b.O], ['2027-02-01', '2027-06-30', 5]);
  assert.equal(tinh('HK', 'Q1', { ky: 12, ngaySinh: '2021-03-01' }).O, 6);
});
// ---- Quyết định 22/12/2026 ----
test('đóng theo tháng: kỳ quý thu tháng đầu, kỳ tháng chỉ thu học phí', () => {
  assert.equal(tinh('HK', 'Q1', { ky: 1, den: '2026-12-31' }).hp, 10500000);
  const thang = (h, den) => HP.billing(HP.ctx(mau('HK'), 'HK', { id: 'T', loai: 'thang', dau: '2027-02-01', cuoi: '2027-02-28' }), { ma: 'X', trangThai: 'Đang học', ngaySinh: '2023-03-01', hpGoc: 10500000, xeBus: 3000000, nhapHoc: '2025-09-01', ...h }, { lichsu: [{ ma: 'X', den }] });
  const b = thang({ ky: 1 }, '2027-01-31');
  assert.deepEqual([b.hp, b.banTru, b.bus, b.ptt, b.hoanBT, b.phaiNop, HP.toS(b.N)], [10500000, 0, 0, 0, 0, 10500000, '2027-02-28']);
  assert.equal(thang({ ky: 3 }, '2027-01-31').phaiNop, 0);
  assert.equal(thang({ ky: 1, nhapHoc: '2027-01-15' }, '2027-01-31').phaiNop, 10500000);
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
  assert.deepEqual([b.bus, b.busDC, b.busKhongHoan, b.tongHoan], [0, 0, 1.5, 510000]);
  b = q('Q2', { busDen: '2027-02-10', busHoan: 'co' }, daThu);
  assert.deepEqual([b.busDC, b.busKhongHoan, b.tongHoan], [-4500000, 0, 510000 + 4500000]);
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
  assert.deepEqual([b.hoanBT, b.dcDays, b.leDays, b.thieuAn], [44 * G, 43, 1, []]);
  const nghi = { trangThai: 'Nghỉ học', raTruong: '2027-02-26', den: '2027-03-31' };
  b = tinh('HK', 'Q2', nghi, { truoc });
  assert.equal(b.hoanBT, (64 - 20 - 15) * G);
  b = tinh('HK', 'Q2', { ...nghi, raTruong: '2027-02-17' }, { truoc, tienan: { X: { '2027-02': { an: 6 } } } });
  assert.equal(b.hoanBT, (64 - 20 - 6) * G); assert.deepEqual(b.thieuAn, []);
  assert.deepEqual(tinh('HK', 'Q2', { ...nghi, raTruong: '2027-02-17' }, { truoc }).thieuAn, ['2027-02']);
  // bảo lưu đã khai trước khi thu: đã trừ sẵn, không hoàn lần 2
  assert.equal(tinh('HK', 'Q2', bl, { truoc: { btDays: 21, bus: 0, busThang: 0 } }).hoanBT, 1 * G);
  // nghỉ từ kỳ trước nữa: không hoàn mãi
  assert.equal(tinh('HK', 'Q2', { ...nghi, raTruong: '2026-11-15' }).hoanBT, 0);
});
