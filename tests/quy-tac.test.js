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
