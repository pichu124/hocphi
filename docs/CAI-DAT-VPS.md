# Cài phần mềm học phí lên VPS của trường

Dùng cho VPS Ubuntu đang chạy sẵn app khác sau **Caddy** (như app mầm non). App học phí có tài khoản máy, cổng nội bộ, thư mục dữ liệu và khối Caddy **riêng**; không sửa gì của app khác.

| | |
|---|---|
| Mã nguồn | `/opt/hocphi` |
| Dữ liệu | `/var/lib/hocphi` (chỉ tài khoản máy `hocphi` đọc được) |
| Dịch vụ | `hocphi` (systemd), chỉ nghe trong máy, cổng 3200 (bận thì tự lấy cổng kế tiếp) |
| Cần có sẵn | Node 22.13 trở lên cài chung cho cả máy, git, curl, Caddy |

## 1. Trỏ tên miền phụ

Ở trang quản lý tên miền của trường, thêm bản ghi: loại **A**, tên **hocphi**, giá trị là **địa chỉ IP của VPS** (giống bản ghi của app mầm non). Nếu tên miền nằm ở Cloudflare thì tắt đám mây cam (chọn *DNS only*).

## 2. Cài (một lần)

Đăng nhập VPS bằng tài khoản thường dùng (không dùng `root`), rồi chạy từng dòng:

```bash
sudo git clone https://github.com/pichu124/hocphi /opt/hocphi
sudo bash /opt/hocphi/may-chu/hocphi.sh cai-dat hocphi.<tên-miền-trường>
```

Dòng cuối hiện `✔ Xong: https://…` là được. Báo tên miền chưa trỏ về máy thì chờ vài phút rồi chạy lại đúng dòng thứ hai; chạy lại nhiều lần không sao.

## 3. Tạo tài khoản

```bash
sudo hocphi tao chutruong "Họ Tên" chu_truong FLC,HK,KM
```

Lệnh in **một mật khẩu tạm**, chỉ hiện một lần. Đăng nhập xong đổi ngay ở cuối menu.

Các tài khoản còn lại (kế toán, sale, quản lý) thì chủ trường tạo ngay trên web: menu **Tài khoản** → **Tạo tài khoản**. Ở đó cũng sửa vai trò, cấp lại mật khẩu, khóa người nghỉ việc. Mỗi người một tài khoản để nhật ký ghi đúng ai sửa.

| Vai trò | Được làm |
|---|---|
| `chu_truong` | Mọi việc |
| `ke_toan` | Mọi việc hằng ngày; không sửa Cài đặt, không mở lại kỳ đã chốt |
| `quan_ly` | Xem tất cả, chỉ nhập Sổ tiền ăn |
| `tuyen_sinh` | Chỉ trang Biểu phí nhập học |

## 4. Chuyển dữ liệu đang có trên trình duyệt

Làm **trước khi** nhập bất cứ gì ở địa chỉ mới.

1. Trên máy tính đang nhập liệu, mở bản cũ, bấm **Tải file sao lưu**.
2. Từ PowerShell trên máy đó: `scp $HOME\Downloads\hocphi-sao-luu-<ngày>.json <tài-khoản>@<IP>:`
3. Trên VPS: `sudo hocphi nap ~/hocphi-sao-luu-<ngày>.json` → in số học sinh, kỳ thu, khoản đã thu từng cơ sở.
4. Mở địa chỉ mới, so tổng phải thu và công nợ với bản cũ. Khớp rồi thì **ngừng nhập ở bản cũ**: hai bản không tự đồng bộ.
5. Xóa file có tên học sinh khỏi VPS: `rm ~/hocphi-sao-luu-<ngày>.json`

Dữ liệu nằm ở nhiều máy tính thì mỗi lần nạp chỉ được cơ sở chưa có dữ liệu. `--ghi-de` ghi đè mục trùng, không gộp; hỏi trước khi dùng.

## 5. Dùng hằng ngày

| Việc | Lệnh |
|---|---|
| Cập nhật bản mới | `sudo hocphi cap-nhat` – chạy kiểm thử, sao lưu, đổi bản; không lên thì tự quay lại bản cũ |
| App có chạy không | `sudo hocphi trang-thai` |
| Quên mật khẩu / người nghỉ việc | Trên web: menu **Tài khoản**. Chủ trường quên mật khẩu của mình: `sudo hocphi mat-khau chutruong` |
| Ai sửa gì | `sudo hocphi nhat-ky cs/FLC/hs/<mã HS>` |
| Lỗi | `sudo hocphi nhat-ky-may` |

## 6. Sao lưu

App tự sao lưu mỗi lần khởi động và mỗi 24 giờ vào `/var/lib/hocphi/sao-luu`, giữ bản của 30 ngày gần nhất và luôn giữ ít nhất 10 bản mới nhất. Các bản này **nằm cùng ổ với dữ liệu gốc**, ổ hỏng là mất cả hai. Mỗi tuần lấy một bản về máy tính của trường:

```bash
sudo hocphi lay-sao-luu          # in ra đường dẫn file, VD /home/<tài-khoản>/hocphi-20270104-0800.db
```

rồi từ PowerShell: `scp <tài-khoản>@<IP>:hocphi-*.db $HOME\Documents\`, xong xóa bản ở thư mục nhà trên VPS. Lịch đẩy bản sao tự động của app khác trên cùng máy **không** gồm app này.

Khôi phục: `sudo hocphi khoi-phuc <file.db>`. Dữ liệu ngay trước đó được giữ lại, không xóa. Khôi phục xong mọi người phải đăng nhập lại; tài khoản quay về như lúc sao lưu nên xem danh sách in ra và khóa lại người đã nghỉ.

## 7. Gỡ khỏi máy

`sudo systemctl disable --now hocphi`, rồi xóa khối giữa `# >>> hocphi` và `# <<< hocphi` trong `/etc/caddy/Caddyfile`, `sudo systemctl reload caddy`. Dữ liệu vẫn còn ở `/var/lib/hocphi`.
