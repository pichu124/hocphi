/* Nối app.js với máy chủ của trường: tạo đối tượng window.claude mà app.js đang dùng.
   - Sửa là hiện ngay trên máy mình, rồi mới gửi máy chủ (nhập liên tiếp 2 ô không mất ô trước).
   - Mỗi lần gửi kèm số phiên bản; người khác đã sửa trước thì máy chủ từ chối, app tải lại số mới. */
(function () {
  const HOI_LAI = 10000;
  const P = window.PHIEN; if (!P) return;
  const $ = s => document.querySelector(s);
  const kho = new Map();      // path -> {data, rev}
  const cho = new Map();      // path -> {n: số lần ghi đang chờ, goc: bản đã xác nhận, dot, hang: Promise}
  const coSoTai = new Map();  // coSo -> {rev, san: Promise}
  const nghe = new Set();
  const chep = o => JSON.parse(JSON.stringify(o));
  const coSoCua = p => p.split('/')[1];
  const chaCua = p => p.slice(0, p.lastIndexOf('/'));

  async function goi(method, url, body) {
    let r;
    try { r = await fetch(url, { method, headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); }
    catch (e) { throw new Error('mất kết nối máy chủ'); }
    if (r.status === 401) { location.href = '/login.html'; throw new Error('hết phiên đăng nhập'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.loi || 'lỗi máy chủ ' + r.status), { ma: r.status });
    return j;
  }
  const chupDoc = p => { const d = kho.get(p); return { id: p.split('/').pop(), exists: !!d, data: () => d && chep(d.data), metadata: { fromCache: false } }; };
  const chupBang = p => ({ docs: [...kho].filter(([k]) => chaCua(k) === p).map(([k, d]) => ({ id: k.split('/').pop(), data: () => chep(d.data) })), metadata: { fromCache: false } });
  const baoTin = L => { if (L.song) L.cb(L.bang ? chupBang(L.path) : chupDoc(L.path)); };
  function baoDoi(paths) { const s = new Set(paths); if (!s.size) return; const cha = new Set([...s].map(chaCua)); nghe.forEach(L => { if (L.bang ? cha.has(L.path) : s.has(L.path)) baoTin(L); }); }

  async function dongBo(c) {
    const T = coSoTai.get(c); const r = await goi('GET', `/api/thay-doi?coSo=${c}&tu=${T.rev}`); const doi = [];
    if (r.rev < T.rev) { location.reload(); return; }   // máy chủ vừa khôi phục bản sao lưu: tải lại từ đầu
    for (const d of r.docs) {
      const co = kho.get(d.path);
      if (cho.has(d.path) || (co && co.rev >= d.rev)) continue;
      if (d.data === null) { if (co) { kho.delete(d.path); doi.push(d.path); } } else { kho.set(d.path, { data: d.data, rev: d.rev }); doi.push(d.path); }
    }
    T.rev = Math.max(T.rev, r.rev); baoDoi(doi);
  }
  function taiCoSo(c) {
    let T = coSoTai.get(c);
    if (!T) { T = { rev: 0 }; coSoTai.set(c, T); T.san = dongBo(c).then(() => { T.xong = true; }, e => { coSoTai.delete(c); throw e; }); }
    return T.san;
  }
  function theoDoi(path, bang, cb, loi) {
    const L = { path, bang, cb, song: true }; let hen;
    const thu = () => taiCoSo(coSoCua(path)).then(() => { if (L.song) { nghe.add(L); baoTin(L); } }, e => { if (!L.song) return; matMang(true); if (loi) loi(e); hen = setTimeout(thu, HOI_LAI); });
    thu();
    return () => { L.song = false; clearTimeout(hen); nghe.delete(L); };
  }

  function ghi(path, data) {
    const moi = data === null ? null : chep(data);
    let C = cho.get(path); if (!C) { C = { n: 0, dot: 0, goc: kho.get(path), hang: Promise.resolve() }; cho.set(path, C); }
    C.n++; const dot = C.dot;
    if (moi === null) kho.delete(path); else kho.set(path, { data: moi, rev: C.goc ? C.goc.rev : 0 });
    baoDoi([path]);
    const viec = C.hang.then(async () => {
      if (dot !== C.dot) throw new Error('lần sửa trước của mục này chưa lưu được, hãy nhập lại');
      try {
        const r = await goi('PUT', '/api/doc?path=' + encodeURIComponent(path), { data: moi, rev: C.goc ? C.goc.rev : 0 });
        C.goc = moi === null ? undefined : { data: moi, rev: r.rev };
      } catch (e) {
        C.dot++;
        try { const d = await goi('GET', '/api/doc?path=' + encodeURIComponent(path)); C.goc = d.data ? d : undefined; }
        catch (_) { const T = coSoTai.get(coSoCua(path)); if (T) T.rev = 0; }   // chưa hỏi lại được: lần đồng bộ sau tải lại từ đầu
        if (C.goc) kho.set(path, C.goc); else kho.delete(path);
        throw e;
      }
    }).finally(() => {
      if (kho.has(path) && C.goc) kho.get(path).rev = C.goc.rev;
      if (--C.n === 0) cho.delete(path);
      if (dot !== C.dot) baoDoi([path]);
    });
    C.hang = viec.catch(() => {});
    return viec;
  }

  const db = {
    doc: path => ({
      get: async () => { if (!kho.has(path)) { const d = await goi('GET', '/api/doc?path=' + encodeURIComponent(path)); return { id: path.split('/').pop(), exists: !!d.data, data: () => d.data }; } return chupDoc(path); },
      set: d => ghi(path, d), delete: () => ghi(path, null),
      onSnapshot: (cb, loi) => theoDoi(path, false, cb, loi),
    }),
    collection: path => ({ onSnapshot: (cb, loi) => theoDoi(path, true, cb, loi) }),
  };
  const downloads = { save: async ({ filename, data }) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } };
  window.GOI_TAI_KHOAN = b => b ? goi('POST', '/api/tai-khoan', b) : goi('GET', '/api/tai-khoan');   // trang Tài khoản, chỉ chủ trường
  window.claude = { use: async n => (n === 'db' ? db : n === 'downloads' ? downloads : null) };

  const thanh = document.createElement('div'); thanh.hidden = true; thanh.setAttribute('role', 'alert');
  thanh.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:70;background:#b42318;color:#fff;text-align:center;padding:6px;font-weight:600';
  thanh.textContent = 'Mất kết nối máy chủ. Số đang xem có thể chưa mới nhất, tạm ngừng nhập.'; document.body.appendChild(thanh);
  function matMang(x) { thanh.hidden = !x; }
  setInterval(async () => { if (document.hidden) return; try { for (const [c, T] of [...coSoTai]) if (T.xong) await dongBo(c); if ([...coSoTai.values()].some(T => T.xong)) matMang(false); } catch (e) { matMang(true); } }, HOI_LAI);
  addEventListener('beforeunload', e => { if (cho.size) e.preventDefault(); });

  // chỉ hiện cơ sở được giao (máy chủ vẫn tự chặn)
  [...$('#coso').options].forEach(o => { if (!P.coSo.includes(o.value)) o.remove(); });
  try { if (!P.coSo.includes(localStorage.getItem('hp_coso'))) localStorage.setItem('hp_coso', P.coSo[0]); } catch (e) {}
  const hop = () => {
    const d = document.createElement('div'); d.style.cssText = 'margin-top:16px;padding:12px 10px;border-top:1px solid #2a2e66;font-size:13px;color:#cfd8ea';
    const t = document.createElement('div'); t.textContent = `${P.hoTen} · ${P.tenVaiTro}`; d.appendChild(t);
    const nut = (chu, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'link'; b.style.color = '#8fb0ff'; b.style.paddingLeft = '0'; b.textContent = chu; b.onclick = f; d.appendChild(b); };
    nut('Đổi mật khẩu', doiMk); nut('Đăng xuất', async () => { try { await goi('POST', '/api/dang-xuat', {}); } finally { location.href = '/login.html'; } });
    return d;
  };
  function doiMk() {
    const d = document.createElement('dialog');
    d.innerHTML = `<form><h2>Đổi mật khẩu</h2><label class="f"><span>Mật khẩu hiện tại</span><input type="password" name="cu" autocomplete="current-password" required></label><label class="f" style="margin-top:10px"><span>Mật khẩu mới (ít nhất 10 ký tự)</span><input type="password" name="moi" autocomplete="new-password" minlength="10" required></label><p class="warn" role="alert"></p><div class="bar" style="justify-content:flex-end"><button type="button">Hủy</button><button class="pri">Lưu</button></div></form>`;
    document.body.appendChild(d); const f = d.querySelector('form'); d.onclose = () => d.remove(); d.querySelector('button[type=button]').onclick = () => d.close();
    f.onsubmit = async e => { e.preventDefault(); const p = d.querySelector('.warn'); try { await goi('POST', '/api/doi-mat-khau', { cu: f.cu.value, moi: f.moi.value }); d.close(); } catch (x) { p.textContent = x.message; } };
    d.showModal();
  }
  $('aside').appendChild(hop()); $('.sh-in').appendChild(hop());
})();
