/* Học sinh GIẢ để xem thử, đủ các tình huống hay gặp. Không phải bé có thật. */
window.DU_LIEU_MAU = c => {
  const km = c === 'KM', docs = {}, p = `cs/${c}/`;
  const hs = (so, ten, lop, ngaySinh, x) => { const ma = c + String(so).padStart(3, '0');
    docs[p + 'hs/' + ma] = { ma, ten, lop, ngaySinh, nhapHoc: '2025-09-01', trangThai: 'Đang học', hpGoc: km ? 5500000 : 10500000, ky: 3, uuDai: [], csMa: 'HIENHANH', maKH: 'KH' + ma, tenKH: 'Phụ huynh ' + ten, hpDenDau: '2026-12-31', soDuDau: 0, ...x }; return ma; };
  const a = hs(1, 'Bé Mẫu An', 'Lớp Mầm', '2023-03-12');
  hs(2, 'Bé Mẫu Bình (đóng 6 tháng)', 'Lớp Mầm', '2023-05-02', { ky: 6 });
  hs(3, 'Bé Mẫu Chi (đóng 12 tháng, có em ruột)', 'Lớp Chồi', '2022-08-20', { ky: 12, uuDai: [{ ma: 'ACE' }] });
  hs(4, 'Bé Mẫu Dương (đóng từng tháng)', 'Lớp Chồi', '2022-10-05', { ky: 1 });
  hs(5, 'Bé Mẫu Giang (đi xe buýt)', 'Lớp Mầm', '2023-01-17', { xeBus: 3000000 });
  hs(6, 'Bé Mẫu Hà (đi xe từ 16/02)', 'Lớp Mầm', '2023-02-09', { xeBus: 3000000, busTu: '2027-02-16' });
  hs(7, 'Bé Mẫu Khôi (nhập học 15/01)', 'Lớp Mầm', '2023-06-30', { nhapHoc: '2027-01-15', hpDenDau: '' });
  hs(8, 'Bé Mẫu Linh (còn nợ kỳ trước)', 'Lớp Chồi', '2022-04-11', { soDuDau: 2000000 });
  hs(9, 'Bé Mẫu Minh (chưa đăng ký gói)', 'Lớp Mầm', '2023-08-08', { ky: '' });
  hs(10, 'Bé Mẫu Nga (đã đóng trước đến 28/02)', 'Lớp Chồi', '2022-12-01', { ky: 6, hpDenDau: '2027-02-28', soDuDau: km ? -11000000 : -21000000 });
  docs[p + 'kythu/K202701'] = { ten: 'Quý I.2027', dau: '2027-01-01', cuoi: '2027-03-31', hanNop: '2027-01-08', ngayLap: '2027-01-01', truocTu: '2026-10-01', truocDen: '2026-12-31', trangThai: 'nhap', tao: '2026-12-22' };
  docs[p + 'tienan/' + a] = { ma: a, months: { '2026-11': { cp: 2, kp: 1, note: '' }, '2026-12': { cp: 3, kp: 0, note: '' } } };
  return docs;
};
