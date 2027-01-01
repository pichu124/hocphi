# Phần mềm tính và theo dõi học phí – Casa dei Bambini

Phần mềm quản lý học phí cho 3 cơ sở (mã trong phần mềm: **FLC**, **HK**, **KM**): cài đặt biểu phí và ưu đãi, hồ sơ học sinh, sổ tiền ăn, kỳ thu, in biểu phí PDF gửi phụ huynh, xuất bảng kê hóa đơn MISA, thu tiền, công nợ, theo dõi học phí và doanh thu, dự toán, biểu phí nhập học cho phụ huynh mới, sổ quyết định riêng.

Gốc: `tuyensinh-casa/hoc-phi` (bản chạy trên claude.ai). Bản này đã có máy chủ, đăng nhập, phân quyền, nhật ký và sao lưu riêng, chạy độc lập. Kết quả rà soát: `docs/Ra_soat_ma_nguon.md`.

> **Kho này không chứa dữ liệu học sinh hay số tiền thật.** Mọi số liệu trong `tests/` là giả lập. Dữ liệu thật được chuyển riêng (xem mục 8), không đưa lên GitHub.

---

## 1. Chạy thử trên máy

Cần Node.js 22.13 trở lên. Không phải cài thư viện nào để chạy.

```bash
npm run quan-tri -- tao chutruong "Họ Tên" chu_truong FLC,HK,KM   # in ra mật khẩu tạm
npm start                                                          # mở http://localhost:3000
```

Lần chạy đầu tự tạo cài đặt mẫu cho 3 cơ sở theo `docs/Quy_tac_...md`. **Phải kiểm tra và điền thêm** trong mục Cài đặt: địa chỉ, tài khoản ngân hàng (mã QR lấy từ đây), logo, ảnh chữ ký, mã MISA, đồng phục. Danh sách ngày lễ chỉ dùng để đếm hạn nộp của bé đóng theo tháng.

Kiểm thử: `npm test` (ví dụ trong quy tắc + máy chủ). Hai kịch bản in kết quả của bản gốc: `npm ci`, rồi `npm run test:engine`, `npm run test:giao-dien`.

## 2. Đưa lên máy chủ (VPS)

**VPS đang có app khác và Caddy** (máy của trường): làm theo `docs/CAI-DAT-VPS.md`, script `may-chu/hocphi.sh`. Không dùng Docker bên dưới vì nó chiếm cổng 80/443.

VPS trống: cần Docker và một tên miền đã trỏ về VPS. Caddy tự cấp HTTPS.

```bash
echo "TEN_MIEN=hocphi.ten-truong.vn" > .env
docker compose up -d --build
docker compose exec app node server/quan-tri.js tao chutruong "Họ Tên" chu_truong FLC,HK,KM
```

Không mở thẳng cổng 3000 ra Internet: mật khẩu sẽ đi qua mạng không mã hóa. Biến môi trường: `PORT` (3000), `HOST` (127.0.0.1), `DU_LIEU` (thư mục dữ liệu, mặc định `du-lieu/`).

### Bản xem thử trên GitHub Pages

`ban-thu/tao.js` tạo trang tĩnh, workflow `.github/workflows/ban-thu.yml` đưa lên `https://pichu124.github.io/hocphi/` mỗi lần push. Bật một lần: Settings → Pages → Source: **GitHub Actions**. Bản này **không có đăng nhập, phân quyền, nhật ký**; dữ liệu chỉ nằm trong trình duyệt của từng máy. Không dùng thay bản máy chủ.

`tao.js` còn tạo `sale.html`: cùng mã nguồn, chỉ có trang Biểu phí nhập học, kho dữ liệu riêng (`hocphi-sale`). Sale nạp file cài đặt do kế toán tải từ nút "Chia sẻ cho sale" và gửi phiếu lại bằng file.

## 3. Cấu trúc

```
server/index.js        Máy chủ web và API
server/kho.js          SQLite, phân quyền, nhật ký, phiên đăng nhập
server/quan-tri.js     Lệnh quản trị (tài khoản, nạp/xuất, nhật ký, sao lưu)
may-chu/hocphi.sh      Cài, cập nhật, sao lưu, khôi phục trên VPS
server/cai-dat-mau.js  Cài đặt ban đầu theo quy tắc 2026-2027
web/engine.js          BỘ MÁY TÍNH PHÍ
web/app.js             Toàn bộ màn hình
web/tieng-anh.js       Dịch biểu phí sang tiếng Anh lúc in (hồ sơ bé hoặc phiếu nhập học có nn = 'en'); tên tự đặt lấy ở cfg.tuDien [{vi, en}]
web/vietqr.js          Mã VietQR chuyển khoản, tạo ngay trên máy
web/kho-du-lieu.js     Nối app.js với máy chủ
web/lib/               Thư viện Excel, PDF, mã QR, phông chữ (không tải từ Internet)
```

**Không sửa `engine.js` khi chưa có quyết định của nhà trường**: đây là phần quyết định số tiền thu phụ huynh.

## 4. Lệnh quản trị

`npm run quan-tri` in danh sách lệnh. Trong Docker: `docker compose exec app node server/quan-tri.js ...`.

## 5. Mô hình dữ liệu

Dữ liệu là các **tài liệu JSON** đặt theo đường dẫn. Mỗi cơ sở tách riêng hoàn toàn.

| Đường dẫn | Nội dung | Khóa (id) |
|---|---|---|
| `cfg/{coSo}` | Cài đặt của cơ sở: năm học, đơn giá (`coSo.{cs}.tienAn, dgNgay, pttMoi, hlMoi`), `PTT_Cu/HL_Cu/PTT_Thang/HL_Thang`, `chinhSach[]` (gói 3/6/12 tháng: % giảm, trần, số ưu đãi tối đa), `phiPS[]` (phí phát sinh tự thêm), `dmUuDai[]` (danh mục ưu đãi + số QĐ; mức theo `kt`: `pct` dùng `pct`, `giam` / `con` dùng `tien`; mã không được trùng), `chuongTrinh[]`, `ngayLe[]`, `hangHoa[]` (đồng phục), `tuDien[]` (`vi`, `en`: tên tiếng Anh trên biểu phí), phí trông muộn `TM*`, mã MISA `M_*`, làm tròn `LamTron` | 1 tài liệu / cơ sở |
| `cs/{coSo}/hs/{maHS}` | Hồ sơ + học phí từng bé: `nn` (`en` = biểu phí tiếng Anh), `ma, ten, lop, ngaySinh, nhapHoc, raTruong, trangThai` (Đang học / Bảo lưu / Nghỉ học), `blTu/blDen`, `uuDai[].ace` (mã anh/chị/em đi kèm), `tranGD[]` (trần theo giai đoạn), `hpGoc, ky` (gói đóng 1/3/6/12, trống = chưa đăng ký), `dongTu/dongDen/dongGoi` (kỳ đóng khác: đóng 1 lần đến hết 1 tháng tự chọn, ưu đãi xét như gói nào), `uuDai[]` (mã, %, từ–đến, số QĐ, ngày ký, người duyệt, ghi chú), `qdKhac[]`, trần riêng `capChung/nChung/capDB/nDB`, `hpCoDinh`, `xeBus, busTu, busDen` (đi xe từ–đến), `busHoan` (`co` = trường duyệt hoàn khi hủy), số dư đầu kỳ `hpDenDau, soDuDau, soDuNote`, `soDuLa` (`hp` = học phí đóng trước, không trừ khoản khác / `thua`), `ngayCoc`, `ctNhom[]`, `ctNgoaiLe`, `kyPTT/pttThang/hlThang`, thông tin hóa đơn `maKH, tenKH, diaChi, sdt` | mã học sinh |
| `cs/{coSo}/kythu/{id}` | Kỳ thu: `ten, dau, cuoi, hanNop, truocTu/truocDen` (quý trước để hoàn bán trú), `trangThai` (nhap/chot), `loai: 'thang'` nếu là kỳ tháng (id `T202702`), `chonKy{maHS: 3/6/12/'PA'}` (gói chọn riêng kỳ này), `daXuat{maHS:{tien,ngay,lan,pa,paSo,dcNgay}}` (đã gửi biểu phí lần mấy, số bao nhiêu; `pa/paSo` khi gửi 3 phương án, `dcNgay` là ngày điều chỉnh gần nhất) | `K202701`… |
| `cs/{coSo}/kyhs/{kyId}__{maHS}` | **Biểu phí đã chốt** của 1 bé trong 1 kỳ (ảnh chụp cố định kết quả `billing`, kèm `noTruoc, ngayChot`). Sau khi chốt, sửa hồ sơ không làm đổi số kỳ này | |
| `cs/{coSo}/sothu/{id}` | Khoản đã thu: `ngay, ma, tien, hinhThuc, kyId` (`'DAU'` = trả nợ đầu kỳ), `note, nguon` | |
| `cs/{coSo}/tienan/{maHS}` | Sổ ăn: `months{'YYYY-MM': {cp, kp, an, note}}` (ngày nghỉ có phép / không phép / ăn thực tế) | mã học sinh |
| `cs/{coSo}/phatsinh/{kyId}__{maHS}` | Phát sinh trong kỳ: trông muộn, nộp muộn, điều chỉnh PTT/HL, hoàn khác, `x_<mã>` cho từng phí tự thêm… | |
| `cs/{coSo}/dongphuc/{id}` | Đồng phục đã giao: `ngay, ma, hh, ten, dvt, sl, gia, kyId` | |
| `cs/{coSo}/khoaso/{id}` | Khóa sổ `ta_YYYY-MM` (tiền ăn), `ps_{kyId}` (phát sinh), `dp_{kyId}` (đồng phục): `khoa, lichSu[{viec, luc, lyDo, nguoi}]`. Đang khóa thì máy chủ từ chối ghi vào sổ | |
| `cs/{coSo}/tuvan/{id}` | Phiếu biểu phí nhập học đã lưu: các ô đã nhập, gói `k`, số tiền lúc lưu `can`, `maHS` khi đã chuyển thành học sinh. Hồ sơ bé mang theo `phiNH[]` (khoản nộp 1 lần khi nhập học) | |
| `cs/{coSo}/quyettoan/{maHS}` | Phiếu quyết toán: `loai` (nghi/ra/chuadi/truong/baoluu/chuyen), `ngayDon, ngayCuoi, ngayNghi, tm, nm, thu, voucher, sua, them, trangThai` (nhap/chot), `kq` (số liệu lúc chốt), `truoc`, `lichSu`. Đã chốt thì máy chủ chỉ cho Chủ trường mở lại kèm lý do | |
| `cs/{coSo}/lichsu/{id}` | Ngày "đã đóng HP đến" chuyển từ file Excel cũ (`ma, den`) | |

Ngày lưu dạng chuỗi `YYYY-MM-DD`, tiền là số nguyên đồng.

**Gợi ý lưu trữ đơn giản nhất:** một bảng `tai_lieu(path PRIMARY KEY, co_so, bang, data JSON, cap_nhat_luc, cap_nhat_boi)` trên PostgreSQL/MySQL/SQLite. Không cần thiết kế lại thành nhiều bảng ngay; báo cáo vẫn truy vấn được trên cột JSON. Nên có thêm bảng **nhật ký** `nhat_ky(thoi_gian, nguoi, path, du_lieu_cu, du_lieu_moi)` ghi mỗi lần PUT/DELETE (xem mục 6).

## 6. Đăng nhập và phân quyền (máy chủ kiểm tra)

| Vai trò | Được làm |
|---|---|
| `chu_truong` | Mọi việc ở các cơ sở được giao |
| `ke_toan` | Ghi mọi mục, trừ Cài đặt (chỉ được thêm tên ưu đãi mới vào danh mục). Không xóa hồ sơ, khoản thu, sổ ăn. Không mở lại hay sửa kỳ, phiếu quyết toán đã chốt (chỉ được chốt bổ sung bé mới và ghi lần xuất biểu phí) |
| `quan_ly` | Xem tất cả, chỉ ghi và khóa Sổ tiền ăn |
| `tuyen_sinh` | Chỉ thấy trang Biểu phí nhập học; đọc cài đặt phí (không có phần MISA, chữ ký) và phiếu tư vấn, chỉ sửa, xóa phiếu tư vấn do mình lập (`chu` = tên đăng nhập người lập), phiếu của người khác chỉ xem. Không xem được học sinh, công nợ |

- Mỗi người một tài khoản, chủ trường quản lý ở trang Tài khoản (`/api/tai-khoan`), chỉ trong các cơ sở mình được giao. Phiên hết hạn sau 12 giờ.
- Mọi lần ghi/xóa đều vào nhật ký kèm giá trị trước và sau: `quan-tri nhat-ky cs/FLC/hs/A01`.
- Hai người sửa cùng một mục: người lưu sau bị từ chối và app tải lại số mới.

## 7. Sao lưu

Máy chủ tự sao lưu lúc khởi động và mỗi 24 giờ vào `du-lieu/sao-luu/` (Docker: volume `du-lieu`, lấy ra bằng `docker compose cp app:/du-lieu/sao-luu ./sao-luu`), giữ bản của 30 ngày gần nhất và luôn giữ ít nhất 10 bản mới nhất. **Vẫn phải tự chép ra ngoài VPS**, vì hỏng VPS là mất cả hai. Cài bằng `may-chu/hocphi.sh` thì dùng `hocphi lay-sao-luu` và `hocphi khoi-phuc`. Khôi phục tay: dừng app, xóa `hocphi.db-wal` và `hocphi.db-shm`, chép bản sao lưu đè lên `hocphi.db`, chạy lại. Mỗi quý nên thử khôi phục 1 lần. Không đưa file này lên GitHub.

## 8. Chuyển dữ liệu từ bản claude.ai

(Từ bản trên trình duyệt: `quan-tri nap` nhận thẳng file "Tải file sao lưu", xem `docs/CAI-DAT-VPS.md` mục 4.)

1. Ngừng nhập ở bản cũ, xuất JSON từng cơ sở dạng `{ "đường dẫn": {tài liệu}, ... }`.
2. `quan-tri nap seed-FLC.json`. File có `cfg/FLC` thì thay cài đặt mẫu. Không đặt file này trong `web/`.
3. Đối chiếu số học sinh, tổng phải nộp kỳ đang mở và tổng công nợ với bản cũ.

## 9. Việc còn mở về nghiệp vụ (không phải việc của IT)

- `docs/Bao_cao_kiem_nghiem_phan_mem_v2.md`, mục 3: các nghiệp vụ T1–T7 (quyết toán bảo lưu, danh sách đóng muộn tự động…) chưa có trong phần mềm.
- `docs/Quy_tac_...md`, Phần 3: các điểm nhà trường chưa chốt.
- Mọi thay đổi cách tính phí phải được nhà trường chốt và ghi vào file quy tắc trước, rồi mới sửa `engine.js`, `tests/quy-tac.test.js` và chạy `npm test`.
