'use strict';
/* Tạo thư mục trang tĩnh cho GitHub Pages: node ban-thu/tao.js [thư mục ra, mặc định _site]
   Chỉ gồm web/ và phần lưu trên trình duyệt; không kèm docs/, server/, tests/. */
const fs = require('node:fs'), path = require('node:path');
const goc = path.join(__dirname, '..'), ra = path.resolve(process.argv[2] || path.join(goc, '_site'));
fs.mkdirSync(ra, { recursive: true });
for (const f of ['app.js', 'engine.js', 'vietqr.js', 've-pdf.js', 'tieng-anh.js', 'lib']) fs.cpSync(path.join(goc, 'web', f), path.join(ra, f), { recursive: true });
for (const f of ['kho-trinh-duyet.js', 'du-lieu-mau.js']) fs.copyFileSync(path.join(__dirname, f), path.join(ra, f));
fs.writeFileSync(path.join(ra, 'cai-dat-mau.js'), `window.CAI_DAT_MAU=(()=>{const module={};\n${fs.readFileSync(path.join(goc, 'server/cai-dat-mau.js'), 'utf8')}\nreturn module.exports.mau;})();\n`);
let h = fs.readFileSync(path.join(goc, 'web/index.html'), 'utf8');
const doi = (a, b) => { if (h.split(a).length !== 2) throw new Error('web/index.html đã đổi, không thấy: ' + a); h = h.replace(a, () => b); };
doi('<script src="phien.js"></script>', '<script src="cai-dat-mau.js"></script>\n<script src="du-lieu-mau.js"></script>');
doi('<script src="kho-du-lieu.js"></script>', '<script src="kho-trinh-duyet.js"></script>');
doi('<link href="lib/font.css" rel="stylesheet">', `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; base-uri 'none'; form-action 'self'">\n<meta name="robots" content="noindex">\n<link href="lib/font.css" rel="stylesheet">`);
fs.writeFileSync(path.join(ra, 'index.html'), h);
// trang cho sale: cùng mã nguồn, chỉ hiện Biểu phí nhập học, kho dữ liệu riêng
doi('<html lang="vi">', '<html lang="vi" data-sale>'); doi('<title>Quản lý học phí</title>', '<title>Biểu phí nhập học</title>');
doi('<script src="cai-dat-mau.js"></script>\n<script src="du-lieu-mau.js"></script>\n', '');
fs.writeFileSync(path.join(ra, 'sale.html'), h); fs.writeFileSync(path.join(ra, '.nojekyll'), '');
console.log('Đã tạo trang tĩnh tại', ra);
