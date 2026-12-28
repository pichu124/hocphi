/* BẢN XEM THỬ: thay web/kho-du-lieu.js khi chạy trên GitHub Pages.
   Không có máy chủ, không đăng nhập: mọi dữ liệu nằm trong IndexedDB của trình duyệt này. */
(function () {
  // sale.html (có data-sale) dùng kho riêng 'hocphi-sale', không đụng tới dữ liệu của kế toán trên cùng máy
  const SALE = document.documentElement.hasAttribute('data-sale'); window.BAN_THU = true; window.BAN_SALE = SALE;
  const CO_SO = ['FLC', 'HK', 'KM'], TEN_DB = SALE ? 'hocphi-sale' : 'hocphi-xem-thu', NGAY_SL = 'hp_sao_luu';
  const HOP_LE = /^(cfg\/(FLC|HK|KM)|cs\/(FLC|HK|KM)\/(hs|lichsu|kythu|kyhs|sothu|tienan|phatsinh|dongphuc|khoaso|tuvan|quyettoan)\/[A-Za-z0-9_\-.~:@+]{1,200})$/;
  const chep = o => JSON.parse(JSON.stringify(o));
  const laObj = d => d !== null && typeof d === 'object' && !Array.isArray(d);
  const chaCua = p => p.slice(0, p.lastIndexOf('/'));
  const kho = new Map(), nghe = new Set();
  const kenh = 'BroadcastChannel' in window ? new BroadcastChannel(TEN_DB) : null;   // các tab đang mở cùng lúc
  let hd;

  // ghi nhiều mục trong 1 giao dịch: hoặc lưu hết, hoặc không lưu gì
  const giaoDich = f => new Promise((ok, loi) => {
    const t = hd.transaction('doc', 'readwrite'); f(t.objectStore('doc'));
    t.oncomplete = ok; t.onabort = t.onerror = () => loi(t.error || new Error('trình duyệt từ chối lưu'));
  });
  const san = new Promise((ok, loi) => {
    const r = indexedDB.open(TEN_DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('doc');
    r.onerror = () => loi(new Error('trình duyệt không cho lưu dữ liệu (đang ở chế độ ẩn danh?)'));
    r.onsuccess = () => {
      hd = r.result; const s = hd.transaction('doc').objectStore('doc').openCursor();
      s.onerror = () => loi(s.error);
      s.onsuccess = () => { const c = s.result; if (c) { kho.set(c.key, c.value); c.continue(); } else ok(); };
    };
  }).then(async () => {
    if (SALE) return;
    const thieu = CO_SO.filter(c => !kho.has('cfg/' + c)).map(c => ['cfg/' + c, window.CAI_DAT_MAU(c)]);
    if (thieu.length) { await giaoDich(s => thieu.forEach(([k, v]) => s.put(v, k))); thieu.forEach(([k, v]) => kho.set(k, v)); }
  });

  const chupDoc = p => ({ id: p.split('/').pop(), exists: kho.has(p), data: () => kho.has(p) ? chep(kho.get(p)) : undefined, metadata: { fromCache: false } });
  const chupBang = p => ({ docs: [...kho].filter(([k]) => chaCua(k) === p).map(([k, d]) => ({ id: k.split('/').pop(), data: () => chep(d) })), metadata: { fromCache: false } });
  const baoTin = L => L.cb(L.bang ? chupBang(L.path) : chupDoc(L.path));
  const baoDoi = p => nghe.forEach(L => { if (L.path === (L.bang ? chaCua(p) : p)) baoTin(L); });
  const dat = (p, d) => { if (d === null) kho.delete(p); else kho.set(p, d); baoDoi(p); };
  async function ghi(p, data) {
    if (!HOP_LE.test(p)) throw new Error('đường dẫn dữ liệu không hợp lệ');
    await san; const moi = data === null ? null : chep(data), co = kho.has(p), cu = kho.get(p);
    dat(p, moi);   // hiện ngay để nhập nhanh 2 ô liên tiếp không mất ô trước
    try { await giaoDich(s => moi === null ? s.delete(p) : s.put(moi, p)); }
    catch (e) { if (moi === null ? !kho.has(p) : kho.get(p) === moi) dat(p, co ? cu : null); throw e; }
    if (kenh) kenh.postMessage({ p, d: moi });
  }
  if (kenh) kenh.onmessage = e => { if (e.data.taiLai) location.reload(); else dat(e.data.p, e.data.d); };
  function theoDoi(path, bang, cb, loi) {
    const L = { path, bang, cb }; let song = true;
    san.then(() => { if (song) { nghe.add(L); baoTin(L); } }, e => song && loi && loi(e));
    return () => { song = false; nghe.delete(L); };
  }
  const db = {
    doc: p => ({ get: async () => { await san; return chupDoc(p); }, set: d => ghi(p, d), delete: () => ghi(p, null), onSnapshot: (cb, loi) => theoDoi(p, false, cb, loi) }),
    collection: p => ({ onSnapshot: (cb, loi) => theoDoi(p, true, cb, loi) }),
  };
  function taiFile(filename, data) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  window.claude = { use: async n => (n === 'db' ? db : n === 'downloads' ? { save: async ({ filename, data }) => taiFile(filename, data) } : null) };

  /* ---------- thanh công cụ của bản xem thử ---------- */
  const thay = async (docs, xoaHet) => {
    await giaoDich(s => { if (xoaHet) s.clear(); for (const [k, v] of Object.entries(docs)) s.put(v, k); });
    if (kenh) kenh.postMessage({ taiLai: true });
    location.reload();
  };
  const thanh = document.createElement('div'); thanh.id = 'banThu';
  thanh.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:8px 14px;background:#fff4d6;color:#5c3c00;border-bottom:1px solid #f5d48a;font-size:13px';
  const chu = document.createElement('span'); chu.style.cssText = 'flex:1 1 260px'; thanh.appendChild(chu);
  const veChu = () => {
    let n = ''; try { n = localStorage.getItem(NGAY_SL) || ''; } catch (e) {}
    chu.innerHTML = '<b>BẢN XEM THỬ.</b> Dữ liệu chỉ nằm trên trình duyệt này, xóa lịch sử duyệt web là mất. ' + (/^[\d/]+$/.test(n) ? 'Sao lưu gần nhất: ' + n + '.' : 'Chưa sao lưu lần nào.');
  };
  const loiRa = e => alert('Không làm được: ' + (e && e.message || e));
  const nut = (ten, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = ten; b.style.cssText = 'padding:4px 10px;font-size:13px'; b.onclick = () => san.then(f).catch(loiRa); thanh.appendChild(b); };
  if (SALE) {
    chu.innerHTML = '<b>TRANG DÀNH CHO TUYỂN SINH.</b> Phiếu bạn lưu chỉ nằm trên máy này, nhớ gửi cho kế toán.';
    const o = document.createElement('input'); o.type = 'file'; o.id = 'napCaiDat'; o.accept = '.json,application/json'; o.hidden = true; thanh.appendChild(o);
    o.onchange = async () => {
      const f = o.files[0]; o.value = ''; if (!f) return;
      try {
        let j; try { j = JSON.parse(await f.text()); } catch (e) { throw new Error('file không đọc được'); }
        if (!laObj(j) || j.loai !== 'hocphi-cai-dat-sale' || !CO_SO.includes(j.coSo) || !laObj(j.cfg)) throw new Error('đây không phải file cài đặt kế toán gửi cho sale');
        await san; await ghi('cfg/' + j.coSo, j.cfg); try { localStorage.setItem('hp_coso_sale', j.coSo); } catch (e) {} location.reload();
      } catch (e) { loiRa(e); }
    };
    nut('Nạp file cài đặt', () => o.click()); document.body.prepend(thanh); return;
  }
  nut('Nạp dữ liệu mẫu', () => {
    const c = document.querySelector('#coso').value;
    if ([...kho.keys()].some(k => k.startsWith(`cs/${c}/`))) return alert('Cơ sở này đã có dữ liệu. Muốn nạp mẫu thì bấm "Xóa hết" trước, hoặc chọn cơ sở khác.');
    return thay(window.DU_LIEU_MAU(c), false);
  });
  nut('Tải file sao lưu', () => {
    const n = new Date(), hai = x => String(x).padStart(2, '0');
    taiFile(`hocphi-sao-luu-${n.getFullYear()}-${hai(n.getMonth() + 1)}-${hai(n.getDate())}.json`, JSON.stringify({ loai: TEN_DB, luc: n.toISOString(), docs: Object.fromEntries(kho) }));
    try { localStorage.setItem(NGAY_SL, `${hai(n.getDate())}/${hai(n.getMonth() + 1)}/${n.getFullYear()}`); } catch (e) {} veChu();
  });
  const chon = document.createElement('input'); chon.type = 'file'; chon.accept = '.json,application/json'; chon.hidden = true; thanh.appendChild(chon);
  chon.onchange = async () => {
    const f = chon.files[0]; chon.value = ''; if (!f) return;
    try {
      let j; try { j = JSON.parse(await f.text()); } catch (e) { throw new Error('file không đọc được'); }
      const docs = laObj(j) && j.loai === TEN_DB && j.docs;
      if (!laObj(docs) || !Object.keys(docs).length || !Object.entries(docs).every(([k, v]) => HOP_LE.test(k) && laObj(v))) throw new Error('đây không phải file sao lưu của phần mềm này');
      if (confirm(`Thay TOÀN BỘ dữ liệu đang có bằng file "${f.name}"?`)) { await san; await thay(docs, true); }
    } catch (e) { loiRa(e); }
  };
  nut('Khôi phục từ file', () => chon.click());
  nut('Xóa hết', () => { if (confirm('Xóa TOÀN BỘ dữ liệu của cả 3 cơ sở trên trình duyệt này? Không lấy lại được nếu chưa tải file sao lưu.')) return thay({}, true); });
  veChu(); document.body.prepend(thanh);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});   // xin trình duyệt đừng tự dọn
})();
