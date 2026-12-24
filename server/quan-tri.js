'use strict';
/* Lệnh quản trị, chạy trên máy chủ:  node server/quan-tri.js <lệnh> ... */
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { moKho, tachDuongDan, VAI_TRO } = require('./kho.js');
const { thuMuc } = require('./index.js');
const [, , lenh, ...a] = process.argv;
const HD = `Lệnh:
  tao <tên-đăng-nhập> "<Họ tên>" <chu_truong|ke_toan|quan_ly|tuyen_sinh> <FLC,HK,KM>   tạo tài khoản, in mật khẩu tạm
  mat-khau <tên-đăng-nhập>      cấp lại mật khẩu tạm
  khoa | mo-khoa <tên-đăng-nhập>
  danh-sach                     danh sách tài khoản
  nap <file.json> [--ghi-de]    nạp file sao lưu tải từ bản trên trình duyệt, hoặc {"đường dẫn": {tài liệu}}
  xuat <FLC|HK|KM> <file.json>  xuất toàn bộ dữ liệu 1 cơ sở
  nhat-ky [đường dẫn] [số dòng] ai sửa gì, lúc nào (VD: nhat-ky cs/FLC/hs/A01)
  sao-luu`;
const mkTam = () => crypto.randomBytes(9).toString('base64url');
const kho = moKho(path.join(thuMuc(), 'hocphi.db'));
const L = {
  tao() { const [t = '', hoTen = '', vaiTro, cs = ''] = a; const mk = mkTam(); kho.taoNguoi({ tenDn: t.toLowerCase(), hoTen, vaiTro, coSo: cs.split(',').filter(Boolean), mk }); console.log(`Đã tạo ${t.toLowerCase()}. Mật khẩu tạm: ${mk}\nĐổi mật khẩu ngay sau lần đăng nhập đầu.`); },
  'mat-khau'() { const mk = mkTam(); kho.datMk(String(a[0]).toLowerCase(), mk); console.log('Mật khẩu tạm mới:', mk); },
  khoa() { kho.khoaNguoi(a[0], true); console.log('Đã khóa', a[0]); },
  'mo-khoa'() { kho.khoaNguoi(a[0], false); console.log('Đã mở khóa', a[0]); },
  'danh-sach'() { for (const n of kho.dsNguoi()) console.log([n.ten_dn, n.ho_ten, VAI_TRO[n.vai_tro], n.co_so, n.khoa ? 'ĐÃ KHÓA' : ''].join('\t')); },
  nap() {
    const tep = JSON.parse(fs.readFileSync(a[0], 'utf8')), docs = tep.loai === 'hocphi-xem-thu' && tep.docs ? tep.docs : tep; const cs = new Set(Object.keys(docs).map(p => tachDuongDan(p).coSo));
    for (const c of cs) if (!a.includes('--ghi-de') && kho.thayDoi(c, 0).docs.some(d => !d.path.startsWith('cfg/'))) throw new Error(`Cơ sở ${c} đã có dữ liệu. Thêm --ghi-de nếu chắc chắn muốn ghi đè.`);
    kho.napNhieu(docs, 'nap-du-lieu');
    const dem = (c, b) => Object.keys(docs).filter(p => p.startsWith(`cs/${c}/${b}/`)).length;
    for (const c of cs) console.log(`Đã nạp ${c}: ${dem(c, 'hs')} học sinh, ${dem(c, 'kythu')} kỳ thu, ${dem(c, 'sothu')} khoản đã thu`);
  },
  xuat() { const o = Object.fromEntries(kho.thayDoi(a[0], 0).docs.map(d => [d.path, d.data])); fs.writeFileSync(a[1], JSON.stringify(o, null, 1), { mode: 0o600 }); console.log('Đã xuất', Object.keys(o).length, 'tài liệu'); },
  'nhat-ky'() { for (const r of kho.nhatKy(a[0], +a[1] || 50)) console.log(`${r.luc}  ${r.nguoi}  ${r.path}\n   trước: ${r.cu ?? '(chưa có)'}\n   sau:   ${r.moi ?? '(xóa)'}`); },
  'sao-luu'() { console.log(kho.saoLuu(path.join(thuMuc(), 'sao-luu'))); },
};
try { if (Object.hasOwn(L, lenh || '')) L[lenh](); else console.log(HD); } catch (e) { console.error('Lỗi:', e.message); process.exitCode = 1; } finally { kho.dong(); }
