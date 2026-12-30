'use strict';
/* 16 ca kiểm tra trong yêu cầu "Quyết toán nghỉ học / ra trường" bản 3 (28/12/2026), phải khớp từng đồng. */
const test = require('node:test'), assert = require('node:assert/strict');
const HP = require('../web/engine.js'); const { mau } = require('../server/cai-dat-mau.js');
const LE = ['2027-01-01', '2027-02-05', '2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-04-16', '2027-04-30', '2027-05-03'];
const CS = (cs, sua) => HP.ctx({ ...mau(cs), ngayLe: LE, ...sua }, cs, { dau: '2027-01-01', cuoi: '2027-03-31' });
const thang = (a, n, tien, goi) => Array.from({ length: n }, (_, i) => [HP.toS(HP.som(HP.toN(a), i)).slice(0, 7), tien, goi]);
const an = (tu, den, gia = 85000) => ({ tu, den, days: HP.netdays(HP.toN(tu), HP.toN(den)), gia });
const Q1 = ['2027-01-01', '2027-03-31'], Q2 = ['2027-04-01', '2027-06-30'];
// biểu phí: tự cộng ra số phải nộp
const bp = (x = {}) => { const b = { id: 'K1', ten: 'Quý I/2027', dau: Q1[0], cuoi: Q1[1], thang: [], bt: an(...Q1), dong: [], ...x }; b.phaiNop = b.thang.reduce((s, m) => s + m[1], 0) + (b.bt ? b.bt.days * b.bt.gia : 0) + (b.xe ? b.xe.tien : 0) + b.dong.reduce((s, l) => s + l.tien, 0); return b; };
const chay = (cs, h, p, d) => { const r = HP.quyetToan(CS(cs), { ma: 'X', ngaySinh: '2023-03-01', trangThai: 'Đang học', ky: 3, ...h }, { loai: 'nghi', ...p }, { no: 0, ...d });
  // luôn đúng: tổng cột Còn lại = A − B, và bút toán đưa công nợ về đúng kết quả
  assert.equal(r.tongA - r.tongB, r.kq); assert.equal((d.no || 0) + r.butToan, -r.kq || 0); assert.equal(r.dong.reduce((s, x) => s + x.dc, 0), -r.butToan || 0); return r; };
const dg = (r, k) => r.dong.find(x => x.k === k) || { a: 0, b: 0, tien: 0, ct: [] };
const abc = (r, k) => { const x = dg(r, k); return [x.a, x.b, x.tien]; };
const QD = x => ({ lyDo: 'hỗ trợ', qd: '05/QĐ', ngayKy: '2027-01-29', duyet: 'BGH', ...x });

const CA1 = () => ['HK', { nhapHoc: '2025-09-01', ky: 12 }, { ngayDon: '2026-12-10', ngayCuoi: '2027-01-08', tm: { '2027-01': { tm4: 1 } } }, { bp: [bp({ thang: thang('2027-01-01', 6, 9450000, 12) })], coc: { tien: 5000000 } }];
test('ca 1: HK nghỉ học, trường hoàn', () => {
  const r = chay(...CA1());
  assert.deepEqual([abc(r, 'A'), abc(r, 'B'), abc(r, 'M_2027-01'), abc(r, 'G'), r.kq], [[56700000, 18900000, 37800000], [5440000, 425000, 5015000], [0, 200000, -200000], [5000000, 0, 5000000], 47615000]);
  assert.deepEqual([r.tongA, r.tongB, r.soBao, r.duBao], [67140000, 19525000, 30, true]);
  assert.deepEqual(dg(r, 'A').ct, ['Đã nộp: tháng 1–6/2027, 6 tháng × 9.450.000 = 56.700.000', 'Tháng 1/2027 (đã học): 9.450.000', 'Tháng 2–6/2027 (chưa học): 5 tháng × 9.450.000 = 47.250.000', 'Đóng gói 12 tháng nên được hoàn 80% = 37.800.000. Phần không hoàn 20% = 9.450.000']);
  assert.deepEqual(dg(r, 'B').ct, ['Đã nộp: 64 ngày × 85.000 = 5.440.000', 'Bé ăn 5 ngày (04–08/01) × 85.000 = 425.000', 'Được hoàn 59 ngày × 85.000 = 5.015.000, gồm ngày lễ 01/01 và 58 ngày sau khi nghỉ']);
  assert.equal(dg(r, 'B').ten, 'Tiền ăn quý I/2027');
  const x = CA1(); x[2].ngayDon = '2026-12-11'; assert.deepEqual([dg(chay(...x), 'A').tien, dg(chay(...x), 'G').tien], [0, 0]);   // 29 ngày: chưa đủ
});
const CA2 = () => ['KM', { nhapHoc: '2026-09-01' }, { ngayDon: '2027-01-20', ngayCuoi: '2027-01-29' }, { bp: [bp({ thang: thang('2027-01-01', 3, 5500000, 3), bt: an(...Q1, 75000) })], coc: { tien: 3000000 } }];
test('ca 2: KM báo trễ, đã nộp đủ', () => {
  const r = chay(...CA2()); assert.deepEqual([dg(r, 'A').tien, dg(r, 'B').tien, dg(r, 'G').tien, r.matCoc, r.kq], [0, 3300000, 0, 3000000, 3300000]);
  assert.match(dg(r, 'A').ct.join(), /Không hoàn vì báo trước chưa đủ 30 ngày/); assert.match(dg(r, 'G').ct.join(), /không hoàn cọc, vì bé học dưới 1 năm và báo trước chưa đủ 30 ngày/);
});
const CA3 = () => ['HK', { nhapHoc: '2023-09-01', ngaySinh: '2021-05-01', hpGoc: 10500000, ky: 12 }, { loai: 'ra', ngayCuoi: '2027-06-30' }, { bp: [bp({ id: 'K2', ten: 'Quý II/2027', dau: Q2[0], cuoi: Q2[1], thang: thang('2027-04-01', 3, 9450000, 12), bt: an(...Q2) })], tienan: { '2027-04': { cp: 3 }, '2027-05': { cp: 3 } }, no: -2000000, coc: { tien: 5000000 } }];
test('ca 3: HK ra trường, nộp thừa, hoàn cọc', () => {
  const r = chay(...CA3()); assert.deepEqual([dg(r, 'B').tien, dg(r, 'E').tien, dg(r, 'G').tien, r.kq], [510000, 2000000, 5000000, 7510000]);
  assert.match(dg(r, 'B').ct.join(), /ngày lễ 16\/04, 30\/04, 03\/05 và 3 ngày nghỉ có phép/);
  const x = CA3(); x[2].ngayCuoi = '2027-05-31'; assert.equal(dg(chay(...x), 'A').tien, 9450000);
});
test('ca 4: quyết định riêng hoàn 50% cọc', () => {
  const x = CA2(); x[2].sua = { G: QD({ tien: 1500000 }) }; const r = chay(...x);
  assert.deepEqual([r.kq, r.matCoc, r.hoanCoc, dg(r, 'G').goc, abc(r, 'G')], [4800000, 1500000, 1500000, 0, [3000000, 1500000, 1500000]]);
});
const CA5 = (dong = []) => { const b = bp({ thang: thang('2027-01-01', 3, 10500000, 3), dong, han: '2027-01-08' }); return ['FLC', { nhapHoc: '2026-09-01' }, { ngayDon: '2027-01-20', ngayCuoi: '2027-01-29', sua: { G: QD({ tien: 1500000 }) } }, { bp: [b], no: b.phaiNop, coc: { tien: 5000000 } }]; };
test('ca 5: FLC chưa nộp biểu phí, chỉ thu tháng đã học', () => {
  const r = chay(...CA5());
  assert.deepEqual([abc(r, 'A'), abc(r, 'B'), abc(r, 'N'), abc(r, 'G'), r.kq], [[0, 10500000, -10500000], [0, 1700000, -1700000], [0, 1050000, -1050000], [5000000, 3500000, 1500000], -11750000]);
  assert.deepEqual(dg(r, 'A').ct, ['Quý I/2027 chưa nộp', 'Tháng 1/2027 (đã học): 10.500.000', 'Tháng 2–3/2027: không thu, vì phụ huynh chưa nộp và bé không học']);
  assert.deepEqual(dg(r, 'N').ct, ['Hạn nộp 08/01/2027. Từ 09/01 đến 29/01: 21 ngày × 50.000 = 1.050.000']);
  assert.deepEqual(dg(r, 'B').ct, ['Quý I/2027 chưa nộp', 'Bé ăn 20 ngày (04–29/01) × 85.000 = 1.700.000. Không tính ngày lễ 01/01']);
});
test('ca 6: biểu phí chưa nộp đã trừ tiền ăn quý trước', () => {
  const x = CA5([{ nhom: 'banTru', ten: 'Tiền ăn kỳ trước đã trừ trong biểu phí', tien: -255000 }]); assert.equal(chay(...x).kq, -11495000);
});
test('ca 7: voucher Đại sứ chỉ trừ số còn phải nộp', () => {
  let x = CA5(); x[2].voucher = 3000000; assert.equal(chay(...x).kq, -8750000);
  x = CA5(); x[2].voucher = 3000000; x[2].them = [QD({ nd: 'Giảm', tien: 9750000 })]; assert.equal(chay(...x).kq, 0);
  x = CA2(); x[2].voucher = 3000000; assert.equal(chay(...x).kq, 3300000);
});
test('ca 8: HK đóng theo tháng, không hoàn lại ngày nghỉ tháng 12', () => {
  const r = chay('HK', { nhapHoc: '2025-09-01', ky: 1 }, { ngayDon: '2027-01-15', ngayCuoi: '2027-01-22' }, { bp: [bp({ ten: 'Quý I/2027', thang: thang('2027-01-01', 1, 10500000, 1), bt: an('2027-01-01', '2027-01-31') })], cpDaHoan: { '2026-12': 3 }, tienan: { '2026-12': { cp: 5 } }, pttDen: '2027-01-31' });
  assert.deepEqual([r.kq, dg(r, 'B').ten], [510000, 'Tiền ăn tháng 1/2027']); assert.match(r.warn.join(), /12\/2026/);   // 2 ngày nhập sau: chỉ nhắc, không tự hoàn
});
test('ca 9: trông muộn mỗi tháng một dòng', () => {
  const r = chay('HK', { nhapHoc: '2025-09-01' }, { ngayDon: '2027-02-01', ngayCuoi: '2027-03-31', tm: { '2027-01': {}, '2027-02': { tm4: 1 }, '2027-03': { tm4: 2 } } }, { bp: [bp({ thang: thang('2027-01-01', 3, 10500000, 3) })] }), L = r.dong.filter(x => x.nhom === 'trongMuon');
  assert.deepEqual(L.map(x => [x.ten, x.tien]), [['Trông muộn tháng 2/2027', -200000], ['Trông muộn tháng 3/2027', -400000]]);
});
test('ca 10: HK học thêm tháng 7 sau tốt nghiệp', () => {
  const x = CA3(); Object.assign(x[1], { hocThem: '2027-07-31', uuDai: [{ ma: 'CUDAN' }] }); x[2].ngayCuoi = '2027-07-31'; const r = chay(...x);
  assert.deepEqual(['hp', 'banTru', 'ptt', 'hl'].map(n => r.dong.filter(y => y.nhom === n && y.k[0] === 'X').reduce((s, y) => s + y.tien, 0)), [-9975000, -1870000, -420000, -420000]);
  assert.equal(r.kq, -5175000);
});
test('ca 10b: bé khóa cũ học thêm không áp chính sách đồng hành', () => {
  const dh = { chinhSach: [{ ma: 'DH', ten: 'Đồng hành', pv: '', ky: 3, nam: 1, pct: 0.1, tu: '2020-01-01', tran: 0.15, soUD: 2 }] }, h = { nhapHoc: '2023-09-01', ngaySinh: '2021-05-01', hpGoc: 8500000, ky: 3, hocThem: '2027-07-31', uuDai: [{ ma: 'CUDAN' }] }, E = HP.toN('2027-07-01');
  assert.equal(HP.hpHocThem(CS('HK', dh), h, E).fee, 8075000);
  const ud = [...mau('HK').dmUuDai, { ma: 'DH5', ten: 'Đồng hành năm 3', pct: 0.1 }, { ma: 'G3', ten: 'Ưu đãi quý', pct: 0.1, ky: 3 }];
  assert.equal(HP.hpHocThem(CS('HK', { dmUuDai: ud }), { ...h, uuDai: [{ ma: 'CUDAN' }, { ma: 'DH5' }, { ma: 'G3' }] }, E).fee, 8075000);
  // kỳ quý III: thu đúng mức đó, PTT và học liệu theo tháng, không thu cả năm
  for (const raTruong of ['', '2027-06-30']) { const b = HP.billing(HP.ctx({ ...mau('HK'), ngayLe: LE, ...dh }, 'HK', { id: 'Q3', ten: 'Q3', dau: '2027-07-01', cuoi: '2027-09-30' }), { ma: 'X', trangThai: 'Đang học', ...h, raTruong }, { lichsu: [{ ma: 'X', den: '2027-06-30' }] }); assert.deepEqual([b.hp, b.ptt, b.hl, b.btDays], [8075000, 420000, 420000, 22]); }
});
test('ca 11: HK chưa đi học ngày nào', () => {
  const r = chay('HK', { nhapHoc: '2027-01-01' }, { loai: 'chuadi', ngayCuoi: '' }, { bp: [bp({ thang: thang('2027-01-01', 3, 10500000, 3), dong: [{ nhom: 'nhapHoc', ten: 'Phí ghi danh', tien: 5000000 }, { nhom: 'ptt', ten: 'PTT', tien: 2520000 }, { nhom: 'hl', ten: 'Học liệu', tien: 2520000 }] })], coc: { tien: 5000000 } });
  assert.deepEqual([dg(r, 'A').tien, dg(r, 'B').tien, dg(r, 'G').tien, r.matCoc, r.kq], [31500000, 5440000, 0, 5000000, 36940000]);
  assert.ok(!r.dong.some(x => ['ptt', 'hl', 'nhapHoc'].includes(x.nhom)));
});
test('ca 12: HK trường cho nghỉ', () => {
  const r = chay('HK', { nhapHoc: '2026-09-01', ky: 12 }, { loai: 'truong', ngayCuoi: '2027-02-26' }, { bp: [bp({ thang: thang('2027-01-01', 6, 9450000, 12) })], coc: { tien: 5000000 } });
  assert.deepEqual([dg(r, 'A').tien, dg(r, 'B').tien, dg(r, 'G').tien, r.kq], [37800000, 2465000, 5000000, 45265000]);
});
test('ca 13: HK nghỉ khi bảo lưu', () => {
  const f = ngayDon => chay('HK', { nhapHoc: '2025-09-01', ky: 12, blTu: '2027-03-01', blDen: '2027-04-30' }, { loai: 'baoluu', ngayDon, ngayCuoi: '2027-02-26' }, { bp: [bp({ thang: thang('2027-01-01', 6, 9450000, 12), bt: null })], coc: { tien: 5000000 } });
  const r = f('2027-03-25'); assert.deepEqual([dg(r, 'A').tien, r.soBao, dg(r, 'G').tien], [30240000, 37, 5000000]);
  assert.deepEqual([dg(f('2027-04-15'), 'A').tien, f('').kq], [0, 0]);
});
test('ca 14: HK nghỉ ốm rồi nghỉ hẳn', () => {
  const r = chay('HK', { nhapHoc: '2025-09-01', ky: 12 }, { ngayDon: '2027-03-20', ngayCuoi: '2027-02-26', ngayNghi: '2027-05-01', omTu: '2027-03', omDen: '2027-04' }, { bp: [bp({ thang: thang('2027-01-01', 6, 9450000, 12), bt: null })] });
  assert.deepEqual([dg(r, 'OM').tien, dg(r, 'A').tien, r.kq], [13230000, 15120000, 28350000]);
});
test('ca 15: HK nghỉ ngang, báo sau 7h00', () => {
  const x = ['HK', { nhapHoc: '2026-09-01' }, { ngayDon: '2027-01-13', ngayCuoi: '2027-01-08', nghiNgang: true }, { bp: [bp({ thang: thang('2027-01-01', 3, 10500000, 3) })], coc: { tien: 5000000 } }];
  const r = chay(...x); assert.deepEqual([dg(r, 'A').tien, dg(r, 'G').tien, r.kq], [0, 0, 4760000]); assert.match(dg(r, 'B').ct.join(), /Không hoàn 3 ngày nghỉ trước khi báo \(11–13\/01\)/);
  x[2].baoSom = true; assert.equal(chay(...x).kq, 4845000);   // báo trước 7h00: hoàn từ chính ngày 13/01
});

// ---- các quy tắc không có trong 16 ca ----
test('nộp một phần: cột A ghi số đã nộp; ra số dương thì cần quyết định riêng', () => {
  let x = CA5(); x[3].no -= 5000000; let r = chay(...x); assert.deepEqual([abc(r, 'A'), r.kq, r.canQD], [[5000000, 10500000, -5500000], -6750000, false]);
  x = CA5(); x[2].sua = {}; x[3].no -= 20000000; r = chay(...x); assert.deepEqual([r.kq > 0, r.canQD], [true, true]);
});
test('nộp muộn: đã nộp thì đếm đến ngày nộp đủ; kế toán sửa được số ngày; nợ kỳ cũ không đếm trùng', () => {
  let x = CA2(); Object.assign(x[3].bp[0], { han: '2027-01-08', nopDu: '2027-01-12' }); assert.equal(dg(chay(...x), 'N').tien, -200000); x[2].nm = '0'; assert.equal(dg(chay(...x), 'N').tien, 0);
  const cu = bp({ id: 'K0', ten: 'Quý IV/2026', dau: '2026-10-01', cuoi: '2026-12-31', thang: thang('2026-10-01', 3, 10500000, 3), bt: an('2026-10-01', '2026-12-31'), han: '2026-12-31' });
  x = CA5(); x[3].bp.unshift(cu); x[3].no += cu.phaiNop; x[3].cpDaHoan = { '2026-10': 0, '2026-11': 0, '2026-12': 0 }; const r = chay(...x);
  assert.equal(dg(r, 'N').tien, -29 * 50000); assert.equal(dg(r, 'A').tien, -42000000);
});
test('điều chỉnh theo quyết định: miễn, giảm %, giảm tiền, đổi số lượng và đơn giá', () => {
  const f = s => { const x = CA5(); x[2].sua = { N: QD(s) }; return dg(chay(...x), 'N').tien; };
  assert.deepEqual([f({ kieu: 'mien' }), f({ kieu: 'pct', pct: 50 }), f({ kieu: 'giam', giam: 50000 }), f({ kieu: 'sl', sl: 10, gia: 50000 }), f({ tien: -7 })], [0, -525000, -1000000, -500000, -7]);
});
test('xe buýt: hoàn khi không đi từ 30 ngày và báo trước 30 ngày, hoặc trường duyệt; chưa nộp chỉ thu phần đã đi', () => {
  const xe = { dau: Q1[0], cuoi: Q1[1], thang: 3, tien: 9000000 }, f = (p, no) => { const b = bp({ thang: thang('2027-01-01', 3, 10500000, 3), xe }); return dg(chay('HK', { nhapHoc: '2025-09-01', xeBus: 3000000 }, p, { bp: [b], no: no ? b.phaiNop : 0 }), 'C'); };
  assert.equal(f({ ngayDon: '2027-01-02', ngayCuoi: '2027-01-31' }).tien, 6000000);
  assert.equal(f({ ngayDon: '2027-01-20', ngayCuoi: '2027-01-31' }).tien, 0); assert.equal(f({ ngayDon: '2027-01-20', ngayCuoi: '2027-01-31', busHoan: true }).tien, 6000000);
  assert.deepEqual([f({ ngayDon: '2027-01-20', ngayCuoi: '2027-01-31' }, 1).tien], [-3000000]);
});
test('PTT, học liệu theo tháng: thu các tháng chưa có biểu phí đến hết tháng học cuối', () => {
  const r = chay('HK', { nhapHoc: '2026-09-01', ky: 1 }, { ngayDon: '2027-01-02', ngayCuoi: '2027-02-10' }, { bp: [bp({ thang: thang('2027-01-01', 1, 10500000, 1), bt: an('2027-01-01', '2027-01-31') })], pttDen: '2027-01-31' });
  assert.deepEqual(r.dong.filter(x => ['ptt', 'hl'].includes(x.nhom)).map(x => x.tien), [-420000, -420000]);
  const b = bp({ thang: thang('2027-01-01', 3, 10500000, 3), dong: ['2027-01', '2027-02', '2027-03'].map(m => ({ nhom: 'ptt', ten: 'PTT tháng ' + m, tien: 420000, thang: m })) });
  assert.equal(chay('HK', { nhapHoc: '2026-09-01', kyPTT: 1 }, { ngayDon: '2027-01-02', ngayCuoi: '2027-01-29' }, { bp: [b], no: b.phaiNop, pttDen: '2027-03-31' }).dong.filter(x => x.nhom === 'ptt').reduce((s, x) => s + x.tien, 0), -420000);
});
test('đóng theo tháng hoàn 100% tháng tròn; khoản phải thu thêm; phạt đã trừ vào cọc; chỉ còn 1 tháng tròn thì không hoàn', () => {
  assert.equal(dg(chay('HK', { nhapHoc: '2025-09-01', ky: 1 }, { ngayDon: '2027-01-20', ngayCuoi: '2027-01-29' }, { bp: [bp({ thang: thang('2027-01-01', 2, 1000000, 1) })] }), 'A').tien, 1000000);
  const x = CA1(); x[2].thu = [{ loai: 'baoLuu', ten: 'Phí bảo lưu', sl: 2, dvt: 'tháng', gia: 3000000 }]; x[3].coc.phat = 500000; const r = chay(...x); assert.deepEqual([dg(r, 'T1').tien, dg(r, 'G').tien], [-6000000, 4500000]);
  assert.match(dg(chay('HK', { nhapHoc: '2025-09-01' }, { ngayDon: '2027-01-02', ngayCuoi: '2027-02-05' }, { bp: [bp({ thang: thang('2027-01-01', 3, 10500000, 3) })] }), 'A').ct.join(), /còn dưới 2 tháng tròn/);
});
test('chuyển cơ sở: chuyển 100% học phí từ tháng chuyển và tiền ăn chưa dùng, không đụng tiền cọc', () => {
  const x = CA1(); Object.assign(x[2], { loai: 'chuyen', ngayDon: '', ngayCuoi: '2027-01-31', tm: {} }); const r = chay(...x);
  assert.deepEqual([dg(r, 'A').tien, dg(r, 'B').tien, dg(r, 'G').tien, r.matCoc], [47250000, 44 * 85000, 0, 0]);
});
test('chuyển cơ sở: ngày chuyển là ngày học kế tiếp, nghỉ cuối tuần cuối tháng không bị tính lại cả tháng', () => {
  const x = CA1(); Object.assign(x[2], { loai: 'chuyen', ngayDon: '', ngayCuoi: '2027-01-29', tm: {} }); const r = chay(...x);
  assert.deepEqual([r.ngayNghi, dg(r, 'A').tien, dg(r, 'B').tien], ['2027-02-01', 47250000, 44 * 85000]);
});
test('ngày lễ lệch giữa Sổ tiền ăn và lịch nghỉ: báo trường kiểm tra, kể cả khi sổ ghi 0', () => {
  const canh = ta => { const x = CA1(); if (ta) x[3].tienan = ta; return chay(...x).warn.filter(t => /Lệch ngày lễ/.test(t)); };
  assert.match(canh({ '2027-01': { cp: 0, kp: 0 } })[0], /Lệch ngày lễ tháng 01\/2027: lịch nghỉ có 1 ngày \(01\/01\), Sổ tiền ăn ghi 0 ngày.*Nhà trường kiểm tra lại/);
  assert.deepEqual([canh({ '2027-01': { cp: 1 } }), canh()], [[], []]);
});
test('phí phát sinh tự thêm chưa vào biểu phí nào: thu trên phiếu, kèm mã để xuất hóa đơn', () => {
  const c = { ...mau('HK'), phiPS: [{ ma: 'P1', ten: 'Dã ngoại', dvt: 'Lần', gia: 350000 }] };
  const r = HP.quyetToan(HP.ctx(c, 'HK', { dau: '2027-01-01', cuoi: '2027-03-31' }), { ma: 'X', ngaySinh: '2023-03-01', nhapHoc: '2025-09-01', trangThai: 'Đang học', ky: 3 }, { loai: 'nghi', ngayCuoi: '2027-03-31', thu: [{ loai: 'x_P1', ten: 'Dã ngoại', sl: 1, gia: 350000 }] }, { no: 0, bp: [], ps: [{ x_P1: 2 }] });
  assert.deepEqual([dg(r, 'KX_P1').tien, dg(r, 'KX_P1').hd[0].px, dg(r, 'T1').tien, dg(r, 'T1').hd[0].px], [-700000, 'P1', -350000, 'P1']);
});
