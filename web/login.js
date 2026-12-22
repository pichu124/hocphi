const f = document.getElementById('f'), loi = document.getElementById('loi');
f.onsubmit = async e => {
  e.preventDefault(); const b = f.querySelector('button'); b.disabled = true; loi.textContent = '';
  try {
    const r = await fetch('/api/dang-nhap', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tenDn: f.tenDn.value, matKhau: f.matKhau.value }) });
    if (r.ok) { location.href = '/'; return; }
    loi.textContent = (await r.json()).loi;
  } catch (x) { loi.textContent = 'Không kết nối được máy chủ'; }
  b.disabled = false;
};
