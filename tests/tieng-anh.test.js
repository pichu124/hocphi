'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), { dich, ngay } = require('../web/tieng-anh.js');
test('dịch các dòng biểu phí phần mềm tạo ra', () => {
  for (const [vi, en] of [
    ['Học phí gói 12 tháng (thu 6 tháng) từ 01/01/2027 đến 30/06/2027', 'Tuition fee, 12-month plan (6 months charged) from 01 Jan 2027 to 30 Jun 2027'],
    ['Học phí từ 15/01/2027 đến 31/01/2027 (tính theo ngày học)', 'Tuition fee from 15 Jan 2027 to 31 Jan 2027 (charged per school day)'],
    ['Học phí đóng 1 tháng từ 01/01/2027 đến 31/01/2027', 'Tuition fee (1 month) from 01 Jan 2027 to 31 Jan 2027'],
    ['Phí dịch vụ bán trú từ 01/01/2027 đến 31/03/2027', 'Meals and boarding fee from 01 Jan 2027 to 31 Mar 2027'],
    ['Phí phát triển trường (không hoàn lại) từ 01/07/2026 đến 30/06/2027', 'School development fee (non-refundable) from 01 Jul 2026 to 30 Jun 2027'],
    ['Phí bán trú hoàn ngày nghỉ có phép, nghỉ lễ (tháng 10/2026 - 12/2026)', 'Meals and boarding refund for notified absences and public holidays (Oct 2026 – Dec 2026)'],
    ['Phí bán trú hoàn bổ sung ngày nghỉ của tháng 10/2026, 11/2026 (chưa tính ở biểu phí trước)', 'Meals and boarding additional refund for absences in Oct 2026, Nov 2026 (not included in the previous notice)'],
    ['Phí bán trú thu thêm theo số ngày ăn thực tế (tháng 12/2026)', 'Meals and boarding additional charge based on actual days (Dec 2026)'],
    ['Phí trông muộn (18h-18h14)', 'Late pick-up fee (18:00 – 18:14)'],
    ['Quý I.2027', 'Quarter 1, 2027'], ['Tháng 02/2027', 'February 2027'], ['Thẻ ATM: 0,6%', 'Domestic ATM cards: 0.6%'],
    ['Cư dân tòa nhà 5% đến khi ra trường', 'Building resident discount 5% until graduation'],
    ['Anh chị em cùng đóng 12 tháng 15% đến 30/06/2027', 'Sibling discount (both children on the 12-month plan) 15% until 30 Jun 2027'],
    ['Đóng 8 tháng 4% (chính sách hiện hành, theo gói 6 tháng)', '8-month payment 4% (current policy, as the 6-month plan)'],
  ]) assert.equal(dich(vi), en);
  assert.equal(ngay('05/01/2027'), '05 Jan 2027');
});
test('tên tự đặt lấy theo từ điển của trường, chưa có thì giữ tiếng Việt và báo thiếu', () => {
  const thieu = [], TU = { 'Dã ngoại': 'Field trip', 'Chào hè': 'Summer offer', 'Áo hè': 'Summer shirt' }, tra = (s, thu) => { if (!TU[s] && !thu) thieu.push(s); return TU[s] || ''; };
  assert.equal(dich('Dã ngoại', tra), 'Field trip');
  assert.equal(dich('Chào hè giảm 500.000đ/tháng đến 31/12/2027', tra), 'Summer offer VND 500,000 off per month until 31 Dec 2027');
  assert.equal(dich('Chào hè học phí còn 7.800.000đ/tháng', tra), 'Summer offer tuition reduced to VND 7,800,000 per month');
  assert.equal(dich('Phí đặt cọc (nộp 1 lần duy nhất) (giá 5.000.000, giảm 1.000.000: Chào hè)', tra), 'Deposit (one-time) (price 5,000,000, discount 1,000,000: Summer offer)');
  assert.equal(dich('Chào hè: giảm 1.000.000đ phí đặt cọc', tra), 'Summer offer: VND 1,000,000 off the deposit');
  assert.equal(dich('Đồng phục: Áo hè', tra), 'Uniform: Summer shirt'); assert.deepEqual(thieu, []);
  assert.equal(dich('Phí khác (Vẽ tranh)', tra), 'Other fees (Vẽ tranh)'); assert.deepEqual(thieu, ['Vẽ tranh']);
});
