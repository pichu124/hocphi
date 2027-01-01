'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { moKho, LoiKho, CO_SO, VAI_TRO, HAN_PHIEN } = require('./kho.js');
const { mau } = require('./cai-dat-mau.js');

const WEB = path.join(__dirname, '..', 'web');
const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const MAX = 5 * 1024 * 1024;
const CHUNG = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

function docThan(req) {
  return new Promise((ok, loi) => {
    const buf = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > MAX) { loi(new LoiKho(413, 'Dữ liệu quá lớn')); req.resume(); } else buf.push(c); });
    req.on('error', loi);
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(buf).toString('utf8'))); } catch { loi(new LoiKho(400, 'JSON không hợp lệ')); } });
  });
}
const cookie = req => (/(?:^|;\s*)hp_phien=([\w-]+)/.exec(req.headers.cookie || '') || [])[1];

function taoMayChu(kho) {
  const sai = new Map();   // tên đăng nhập + IP -> số lần sai gần đây
  const tinh = new Map();  // chỉ phục vụ đúng các file web có sẵn lúc khởi động
  (function quet(d, u) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name.startsWith('.') || e.name.startsWith('seed-')) continue; if (e.isDirectory()) quet(path.join(d, e.name), u + e.name + '/'); else if (LOAI[path.extname(e.name)]) tinh.set(u + e.name, path.join(d, e.name)); } })(WEB, '/');

  async function xuLy(req, res) {
    const url = new URL(req.url, 'http://x'); const p = url.pathname;
    const https = String(req.headers['x-forwarded-proto'] || '').split(',')[0] === 'https';
    const gui = (ma, obj, h = {}) => { res.writeHead(ma, { ...CHUNG, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h }); res.end(JSON.stringify(obj)); };
    const datCookie = (v, s) => `hp_phien=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${s}${https ? '; Secure' : ''}`;
    const chuyen = u => { res.writeHead(302, { ...CHUNG, Location: u, 'Cache-Control': 'no-store' }); res.end(); };
    const u = kho.nguoiCuaPhien(cookie(req));

    if (!p.startsWith('/api/')) {
      if (req.method !== 'GET' && req.method !== 'HEAD') return gui(405, { loi: 'Không hỗ trợ' });
      if (p === '/phien.js') {
        res.writeHead(200, { ...CHUNG, 'Content-Type': LOAI['.js'], 'Cache-Control': 'no-store' });
        return res.end(u ? `window.PHIEN=${JSON.stringify({ ...u, tenVaiTro: VAI_TRO[u.vaiTro] }).replace(/</g, '\\u003c')};` : `location.href='/login.html';`);
      }
      const t = p === '/' ? '/index.html' : p;
      if (t === '/index.html' && !u) return chuyen('/login.html');
      const f = tinh.get(t); if (!f) return gui(404, { loi: 'Không tìm thấy' });
      res.writeHead(200, { ...CHUNG, 'Content-Type': LOAI[path.extname(f)], 'Cache-Control': t.startsWith('/lib/') ? 'public, max-age=86400' : 'no-cache' });
      return req.method === 'HEAD' ? res.end() : res.end(await fs.promises.readFile(f));
    }

    if (p === '/api/suc-khoe') return gui(200, { ok: true });
    // chặn trang web khác gửi lệnh ghi bằng phiên của người dùng
    if (req.method !== 'GET' && !/^application\/json/.test(req.headers['content-type'] || '')) throw new LoiKho(415, 'Cần gửi JSON');

    if (p === '/api/dang-nhap' && req.method === 'POST') {
      const b = await docThan(req) || {}; const ten = String(b.tenDn || '').trim().toLowerCase().slice(0, 60);
      const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
      const k = ten + '|' + ip; const s = sai.get(k);
      if (s && s.n >= 5 && Date.now() - s.luc < 60e3) throw new LoiKho(429, 'Sai quá nhiều lần, thử lại sau 1 phút');
      const nd = kho.dungMk(ten, b.matKhau || '');
      if (!nd) { if (sai.size > 5000) sai.clear(); sai.set(k, { n: s && Date.now() - s.luc < 600e3 ? s.n + 1 : 1, luc: Date.now() }); throw new LoiKho(401, 'Sai tên đăng nhập hoặc mật khẩu'); }
      sai.delete(k);
      return gui(200, { ok: true }, { 'Set-Cookie': datCookie(kho.moPhien(nd.tenDn), HAN_PHIEN / 1000) });
    }
    if (!u) throw new LoiKho(401, 'Chưa đăng nhập');
    if (p === '/api/dang-xuat' && req.method === 'POST') { kho.dongPhien(cookie(req)); return gui(200, { ok: true }, { 'Set-Cookie': datCookie('', 0) }); }
    if (p === '/api/doi-mat-khau' && req.method === 'POST') {
      const b = await docThan(req) || {};
      if (!kho.dungMk(u.tenDn, b.cu || '')) throw new LoiKho(400, 'Mật khẩu hiện tại không đúng');
      kho.datMk(u.tenDn, b.moi);   // đồng thời đóng mọi phiên cũ
      return gui(200, { ok: true }, { 'Set-Cookie': datCookie(kho.moPhien(u.tenDn), HAN_PHIEN / 1000) });
    }
    if (p === '/api/tai-khoan') {
      if (u.vaiTro !== 'chu_truong') throw new LoiKho(403, 'Chỉ Chủ trường được quản lý tài khoản');
      if (req.method === 'GET') return gui(200, { ds: kho.dsNguoi().map(n => ({ tenDn: n.ten_dn, hoTen: n.ho_ten, vaiTro: n.vai_tro, coSo: n.co_so.split(','), khoa: !!n.khoa })).filter(n => n.coSo.every(c => u.coSo.includes(c))) });
      if (req.method === 'POST') return gui(200, kho.quanLyTk(u, await docThan(req) || {}));
    }
    if (p === '/api/thay-doi' && req.method === 'GET') {
      const c = url.searchParams.get('coSo'); if (!CO_SO.includes(c)) throw new LoiKho(400, 'Sai cơ sở');
      kho.duocXem(u, c); return gui(200, kho.thayDoi(c, Math.max(0, parseInt(url.searchParams.get('tu'), 10) || 0), u));
    }
    if (p === '/api/doc') {
      const d = url.searchParams.get('path');
      if (req.method === 'GET') return gui(200, kho.docCho(d, u) || { data: null, rev: 0 });
      if (req.method === 'PUT') {
        const b = await docThan(req);
        if (!b || !Number.isInteger(b.rev) || b.data === undefined) throw new LoiKho(400, 'Thiếu data hoặc rev');
        return gui(200, { rev: kho.ghi(d, b.data, u, b.rev) });   // data = null là xóa
      }
    }
    throw new LoiKho(404, 'Không tìm thấy');
  }
  return http.createServer((req, res) => xuLy(req, res).catch(e => {
    const ma = e instanceof LoiKho ? e.ma : 500; if (ma === 500) console.error(e);
    if (res.headersSent) return res.destroy();
    res.writeHead(ma, { ...CHUNG, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ loi: ma === 500 ? 'Lỗi máy chủ' : e.message }));
  }));
}
// tạo cài đặt mẫu cho cơ sở chưa có
function khoiTao(kho) { for (const c of CO_SO) if (!kho.doc('cfg/' + c)) kho.napNhieu({ ['cfg/' + c]: mau(c) }, 'he-thong'); }

const thuMuc = () => process.env.DU_LIEU || path.join(__dirname, '..', 'du-lieu');
if (require.main === module) {
  const kho = moKho(path.join(thuMuc(), 'hocphi.db')); khoiTao(kho);
  if (!kho.dsNguoi().length) console.log('Chưa có tài khoản nào. Tạo bằng:\n  node server/quan-tri.js tao <tên-đăng-nhập> "<Họ tên>" chu_truong FLC,HK,KM');
  const saoLuu = () => { try { console.log('Đã sao lưu:', kho.saoLuu(path.join(thuMuc(), 'sao-luu'))); } catch (e) { console.error('SAO LƯU LỖI:', e.message); } };
  const cong = +process.env.PORT || 3000, may = process.env.HOST || '127.0.0.1';
  const sv = taoMayChu(kho).listen(cong, may, () => { console.log(`Học phí chạy tại http://${may}:${cong}`); saoLuu(); setInterval(saoLuu, 24 * 3600e3).unref(); });   // mở được cổng rồi mới sao lưu
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { sv.close(() => { kho.dong(); process.exit(0); }); sv.closeAllConnections(); });
}
module.exports = { taoMayChu, khoiTao, thuMuc };
