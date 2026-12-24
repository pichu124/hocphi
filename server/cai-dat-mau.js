'use strict';
/* Cài đặt ban đầu của từng cơ sở, lấy từ docs/Quy_tac_..., mục 2.1, 2.3, 2.6.
   Chỉ dùng khi cơ sở chưa có cài đặt. Các ô không có trong tài liệu (địa chỉ, tài khoản,
   mã MISA, đồng phục) để trống cho nhà trường điền. */
const cs = (goi6, goi12, tran6) => [[3, 0, .15], [6, goi6, tran6], [12, goi12, .15]].map(([ky, pct, tran]) =>
  ({ ma: 'HIENHANH', ten: 'Chính sách 2026-2027', tu: '2026-07-01', den: '', pv: '', ky, nam: 1, pct, tran, soUD: 2, note: '' }));
const ud = (ma, ten, pct, ky = 0) => ({ ma, ten, pct, gd: 'Riêng', ky, qd: '', note: '' });
const MISA = ['HP theo ngày', 'HP tháng', 'HP tháng (giai đoạn 2)', 'Bán trú', 'Xe buýt', 'PTT năm', 'Học liệu năm', 'Trông muộn 17h30–17h59', 'Trông muộn 18h00–18h14', 'Trông muộn 18h15–18h29', 'Trông muộn 18h30–19h29', 'Nộp muộn', 'Phí khác', 'PTT theo tháng', 'Học liệu theo tháng', 'Trông muộn 19h30–20h29'];
const DVT = ['Ngày', 'Tháng', 'Tháng', 'Ngày', 'Tháng', 'Năm', 'Năm', 'Lần', 'Lần', 'Lần', 'Lần', 'Ngày', '', 'Tháng', 'Tháng', 'Lần'];

function mau(coSo) {
  const km = coSo === 'KM';
  return {
    NamHoc: '2026-2027', LamTron: -3, MocHSCu: '2026-07-01', ThangTA: '2026-07-01',
    PTT_Cu: km ? 3500000 : 4500000, HL_Cu: 4500000, PTT_Thang: km ? 340000 : 420000, HL_Thang: 420000,
    TM1: 50000, TM2: 75000, TM3: 100000, TM4: 200000, TM5: 300000, PhiNopMuon: 50000,
    chinhSach: km ? cs(.04, .07, .15) : cs(.04, .10, .10),
    dmUuDai: km ? [ud('ACE', 'Anh chị em ruột (bé thứ 2 trở đi)', .05)]
      : [ud('CUDAN', 'Cư dân tòa nhà', .05), ud('ACE', 'Anh chị em ruột (bé thứ 2 trở đi)', .10), ud('ACEG6', 'Anh chị em cùng đóng 6 tháng', .10, 6), ud('ACEG12', 'Anh chị em cùng đóng 12 tháng', .15, 12)],
    chuongTrinh: [], hangHoa: [],
    ngayLe: ['2027-01-01', '2027-02-04', '2027-02-05', '2027-02-08', '2027-02-09', '2027-02-10', '2027-04-16', '2027-04-30', '2027-09-02'],   // chỉ để tính hạn nộp, không tự hoàn bán trú
    misaDV: MISA.map((ten, i) => ({ stt: i + 1, ten, ma: '', hd: ten, dvt: DVT[i] })),
    coSo: { [coSo]: {
      ten: { FLC: 'Mỹ Đình', HK: 'Chùa Láng', KM: 'Kim Mã' }[coSo], he: km ? 'Song ngữ' : 'Quốc tế',
      tienAn: km ? 75000 : 85000, dgNgay: km ? 250000 : 480000, pttMoi: km ? 4000000 : 5000000, hlMoi: 5000000, tkNH: 'TPBank',
    } },
  };
}
module.exports = { mau };
