'use strict';
/* Dịch biểu phí sang tiếng Anh. Phần mềm và kỳ đã chốt lưu nội dung bằng tiếng Việt, đến lúc in mới dịch.
   dich(chữ, tra): tra(tên) là bản dịch của trường cho tên tự đặt (ưu đãi, khoản phí, đồng phục…), trả '' nếu chưa có thì giữ tiếng Việt. */
(root => {
  const THANG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const D = '(\\d{2}/\\d{2}/\\d{4})', M = '(\\d{2}/\\d{4})', chuan = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  // 05/01/2027 → 05 Jan 2027: người nước ngoài không nhầm ngày với tháng
  const ngay = s => String(s || '').replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, (x, d, m, y) => `${d} ${THANG[m - 1].slice(0, 3)} ${y}`);
  const thang = s => String(s).replace(/^(\d{1,2})\/(\d{4})$/, (x, m, y) => `${THANG[m - 1].slice(0, 3)} ${y}`);
  const tien = s => String(s).replace(/\./g, ','), pt = s => String(s).replace(',', '.'), so = (n, x) => `${n} ${x}${+n === 1 ? '' : 's'}`;
  const TEN = {
    'Ngày': 'Day', 'Tháng': 'Month', 'Năm': 'Year', 'Kỳ': 'Period', 'Lần': 'Occasion', 'Tuần': 'Week', 'Set': 'Set', 'Bộ': 'Set', 'Cái': 'Piece', 'Chiếc': 'Piece', 'Đôi': 'Pair', 'Buổi': 'Session', 'Suất': 'Serving', 'Quyển': 'Book',
    'Phí phát triển trường': 'School development fee', 'Phí học liệu và hoạt động ngoại khóa': 'Learning materials and extracurricular activities fee',
    'Phí xe buýt': 'School bus fee', 'Phí nộp học phí muộn': 'Late payment fee', 'CLB thứ 7': 'Saturday club', 'Phí khác': 'Other fees', 'Hoàn khác': 'Other refunds', 'Voucher Đại sứ': 'Ambassador voucher',
    'Phí đăng ký (nộp 1 lần duy nhất, không hoàn lại)': 'Registration fee (one-time, non-refundable)', 'Phí đặt cọc (nộp 1 lần duy nhất)': 'Deposit (one-time)', 'Phí đồ dùng cá nhân, đồng phục cơ bản': 'Personal supplies and basic uniform fee',
    'phí đặt cọc': 'deposit', 'phí đăng ký': 'registration fee', 'phí đồng phục': 'uniform fee', 'phí học trải nghiệm': 'trial week fee',
    'Cư dân tòa nhà': 'Building resident discount', 'Anh chị em ruột (bé thứ 2 trở đi)': 'Sibling discount (second child onwards)',
    'Thẻ Visa, Master, JCB, UPI phát hành tại Việt Nam': 'Visa, Mastercard, JCB, UPI cards issued in Vietnam', 'Thẻ ngân hàng có vốn nước ngoài tại Việt Nam': 'Cards issued by foreign-invested banks in Vietnam', 'Thẻ ATM': 'Domestic ATM cards',
    'Không có': 'None', 'Không có ưu đãi': 'No discount',
  };
  const KY = '( \\(không hoàn lại\\))?', CHU = { khongHoan: x => x ? ' (non-refundable)' : '' };
  const MUC = '(\\d+(?:,\\d+)?%|(?:giảm|học phí còn) [\\d.]+đ/tháng|miễn 100%|giảm [\\d.,]+[đ%]|còn [\\d.]+đ)';
  const muc = s => { let m; if ((m = /^giảm ([\d.]+)đ\/tháng$/.exec(s))) return `VND ${tien(m[1])} off per month`; if ((m = /^học phí còn ([\d.]+)đ\/tháng$/.exec(s))) return `tuition reduced to VND ${tien(m[1])} per month`; if (s === 'miễn 100%') return '100% waived'; if ((m = /^giảm ([\d.]+)đ$/.exec(s))) return `VND ${tien(m[1])} off`; if ((m = /^giảm ([\d,]+%)$/.exec(s))) return `${pt(m[1])} off`; if ((m = /^còn ([\d.]+)đ$/.exec(s))) return `reduced to VND ${tien(m[1])}`; return pt(s); };
  // [mẫu câu phần mềm tạo ra, bản dịch]; t = dịch tiếp phần tên nằm trong câu
  const MAU = [
    [`Học phí(?: đóng (\\d+) tháng| gói (\\d+) tháng)?(?: \\(thu (\\d+) tháng\\))? từ ${D} đến ${D}( \\(tính theo ngày học\\))?`, (t, r, g, th, a, b, n) => `Tuition fee${r ? ` (${so(r, 'month')})` : g ? `, ${g}-month plan${th ? ` (${so(th, 'month')} charged)` : ''}` : ''} from ${ngay(a)} to ${ngay(b)}${n ? ' (charged per school day)' : ''}`],
    [`Học phí gói 3 tháng, lần đầu đóng đến hết quý \\((\\d+) tháng\\)`, (t, n) => `Tuition, 3-month plan, first payment to the end of the quarter (${so(n, 'month')})`],
    [`Học phí đóng (\\d+) tháng, đến hết ${D}`, (t, n, d) => `Tuition for ${so(n, 'month')}, until ${ngay(d)}`],
    [`Học phí trọn gói (\\d+) tháng`, (t, n) => `Tuition package, ${so(n, 'month')}`],
    [`Phí dịch vụ bán trú từ ${D} đến ${D}`, (t, a, b) => `Meals and day care fee from ${ngay(a)} to ${ngay(b)}`],
    [`Phí 1 tuần học trải nghiệm từ ngày ${D} đến ${D}`, (t, a, b) => `One-week trial fee from ${ngay(a)} to ${ngay(b)}`],
    [`Phí xe buýt thu thêm kỳ trước \\(tháng ${M} - ${M}, đăng ký thêm\\)`, (t, a, b) => `School bus fee, additional charge for the previous period (${thang(a)} – ${thang(b)}, late registration)`],
    [`Phí xe buýt hoàn theo quyết định của trường \\(tháng ${M} - ${M}\\)`, (t, a, b) => `School bus fee refund approved by the school (${thang(a)} – ${thang(b)})`],
    [`(Phí phát triển trường|Phí học liệu và hoạt động ngoại khóa)${KY} từ ${D} đến ${D}`, (t, x, k, a, b) => `${TEN[x]}${CHU.khongHoan(k)} from ${ngay(a)} to ${ngay(b)}`],
    [`(Phí phát triển trường|Phí học liệu và hoạt động ngoại khóa) \\(điều chỉnh\\)`, (t, x) => `${TEN[x]} (adjustment)`],
    [`Đồng phục: (.+)`, (t, x) => `Uniform: ${t(x)}`],
    [`Phí trông muộn \\((.+)-(.+)\\)`, (t, a, b) => `Late pick-up fee (${[a, b].map(x => { const [h, m] = x.split('h'); return `${h}:${m || '00'}`; }).join(' – ')})`],
    [`Phí khác \\((.+)\\)`, (t, x) => `Other fees (${t(x)})`], [`Hoàn khác \\((.+)\\)`, (t, x) => `Other refunds (${t(x)})`],
    [`Phí bán trú hoàn ngày nghỉ có phép, nghỉ lễ \\(tháng ${M}(?: - ${M})?\\)`, (t, a, b) => `Meals and day care refund for notified absences and public holidays (${thang(a)}${b ? ' – ' + thang(b) : ''})`],
    [`Phí bán trú (điều chỉnh|hoàn bổ sung) ngày nghỉ của tháng (.+) \\(chưa tính ở biểu phí trước\\)`, (t, x, m) => `Meals and day care ${x === 'điều chỉnh' ? 'adjustment' : 'additional refund'} for absences in ${m.split(', ').map(thang).join(', ')} (not included in the previous notice)`],
    [`Phí bán trú (thu thêm|hoàn) theo số ngày ăn thực tế \\(tháng ${M}(?: - ${M})?\\)`, (t, x, a, b) => `Meals and day care ${x === 'hoàn' ? 'refund' : 'additional charge'} based on actual days (${thang(a)}${b ? ' – ' + thang(b) : ''})`],
    [`(.+) \\(giá ([\\d.]+), giảm ([\\d.]+)(?:: (.+))?\\)`, (t, x, a, b, u) => `${t(x)} (price ${tien(a)}, discount ${tien(b)}${u ? ': ' + u.split(', ').map(t).join(', ') : ''})`],
    [`(.+): giảm ([\\d.]+)đ (phí đặt cọc|phí đăng ký|phí đồng phục|phí học trải nghiệm)`, (t, x, a, k) => `${t(x)}: VND ${tien(a)} off the ${TEN[k]}`],
    [`Anh chị em cùng đóng (\\d+) tháng`, (t, n) => `Sibling discount (both children on the ${n}-month plan)`],
    [`Đóng (\\d+) tháng ([\\d,]+%) \\(chính sách hiện hành(?:, theo gói (\\d+) tháng)?\\)`, (t, n, p, g) => `${n}-month payment ${pt(p)} (current policy${g ? `, as the ${g}-month plan` : ''})`],
    [`(Thẻ .+): ([\\d,]+%)`, (t, x, p) => `${t(x)}: ${pt(p)}`],
    [`(.+) ${MUC}(?: đến (khi ra trường|\\d{2}/\\d{2}/\\d{4}))?`, (t, x, m, d) => `${t(x)} ${muc(m)}${d ? d === 'khi ra trường' ? ' until graduation' : ' until ' + ngay(d) : ''}`],
    [`Quý (I|II|III|IV)\\.(\\d{4})`, (t, q, y) => `Quarter ${{ I: 1, II: 2, III: 3, IV: 4 }[q]}, ${y}`],
    [`Tháng (\\d{1,2})[/.](\\d{4})`, (t, m, y) => `${THANG[m - 1] || m} ${y}`],
  ].map(([m, f]) => [new RegExp(`^${m}$`, 'u'), f]);
  function dich(s, tra = () => '') {
    const c = chuan(s); if (!c) return ''; const rieng = tra(c, true); if (rieng) return rieng; if (TEN[c]) return TEN[c];
    if (/^[\d\s.,:/%()+-]+$/.test(c)) return c;
    for (const [m, f] of MAU) { const x = m.exec(c); if (x) return f(y => dich(y, tra), ...x.slice(1)); }
    return tra(c) || c;
  }
  const API = { dich, ngay, chuan };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TiengAnh = API;
})(typeof window !== 'undefined' ? window : globalThis);
