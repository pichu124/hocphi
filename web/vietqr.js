/* Mã VietQR (chuẩn EMVCo / NAPAS 247) tạo ngay trên máy, không gọi dịch vụ ngoài. */
(function (root) {
  const BIN = { TPBANK: '970423', TIENPHONG: '970423', VIETCOMBANK: '970436', VCB: '970436', BIDV: '970418', VIETINBANK: '970415', AGRIBANK: '970405', TECHCOMBANK: '970407', MBBANK: '970422', MB: '970422', ACB: '970416', VPBANK: '970432', SACOMBANK: '970403', HDBANK: '970437', VIB: '970441', SHB: '970443', MSB: '970426', SEABANK: '970440', OCB: '970448', EXIMBANK: '970431' };
  const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  // tên ngân hàng ghi tự do ("TP Bank - Chi nhánh Tây Hà Nội") -> mã BIN; ghi thẳng 6 số BIN cũng được
  function binCua(ten) {
    const s = khongDau(ten).toUpperCase(), so = s.match(/\b(97\d{4})\b/); if (so) return so[1];
    const t = s.replace(/[^A-Z]/g, ' ').replace(/ BANK\b/g, 'BANK').replace(/ +/g, ' ').trim();
    const k = Object.keys(BIN).sort((a, b) => b.length - a.length).find(x => new RegExp('(^| )' + x + '( |$)').test(t));
    return k ? BIN[k] : t.replace(/ /g, '').startsWith('TPBANK') ? BIN.TPBANK : '';
  }
  const o = (id, v) => id + String(v.length).padStart(2, '0') + v;
  function crc(s) { let c = 0xffff; for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? (c << 1 ^ 0x1021) & 0xffff : c << 1 & 0xffff; } return c.toString(16).toUpperCase().padStart(4, '0'); }
  function chuoi({ nganHang, soTK, tien, noiDung }) {
    const bin = binCua(nganHang), tk = String(soTK || '').replace(/[^0-9A-Za-z]/g, ''); if (!bin || !tk) return '';
    const n = Math.round(+tien || 0), nd = khongDau(noiDung).replace(/[^A-Za-z0-9 .\-]/g, ' ').replace(/ +/g, ' ').trim().slice(0, 50).trim();
    const s = o('00', '01') + o('01', n > 0 ? '12' : '11') + o('38', o('00', 'A000000727') + o('01', o('00', bin) + o('01', tk)) + o('02', 'QRIBFTTA'))
      + o('53', '704') + (n > 0 ? o('54', String(n)) : '') + o('58', 'VN') + (nd ? o('62', o('08', nd)) : '') + '6304';
    return s + crc(s);
  }
  const API = { binCua, chuoi, khongDau };
  if (typeof module !== 'undefined') module.exports = API; else root.VietQR = API;
})(this);
