# Rà soát mã nguồn – 22/12/2026

Công thức trong `engine.js` ra đúng các ví dụ bằng số ở mục 2.2–2.5 của file quy tắc (`tests/quy-tac.test.js`). Ngày 22/12/2026 `engine.js` được sửa theo 3 quyết định của nhà trường bên dưới.

## Đã sửa
| Lỗi ở bản gốc | Hậu quả |
|---|---|
| Bé nhập học sau khi kỳ đã chốt không được tính ở kỳ nào | Sót HP, bán trú, PTT, học liệu, không cảnh báo. Nay có nút "Chốt bổ sung" |
| Xuất PDF từ khoảng 30 bé một lần ra trang trắng | Vẫn bị ghi là "đã xuất" |
| Chốt kỳ khi có bé lưu lỗi | Kỳ vẫn chốt, bé đó mất khoản phải nộp |
| Số "25,000,000" trong sao kê không đọc được; "4.5" % hiểu thành 45% | Bỏ sót khoản thu; giảm sai |
| Mã "A1" khớp vào "A12" khi đọc sao kê | Ghi tiền nhầm bé |
| File CSV đọc 05/01 thành ngày 1/5 | Sai ngày thu |
| Sao kê Excel có giờ sau 12h trưa bị cộng thêm nửa ngày | Khoản thu ghi sang hôm sau |
| Thư viện đọc Excel (SheetJS 0.18.5) có 2 lỗ hổng đã công bố | Đã nâng lên 0.20.3 |
| Đổi cơ sở khi đang nhập dở vẫn giữ bản nháp cơ sở cũ | Có thể lưu nhầm sang cơ sở khác |
| Bấm Enter trong hộp thoại = Hủy | Mất dữ liệu vừa nhập |
| File mẫu nối máy chủ (shim): nhập nhanh 2 ô khi mạng chậm | Ô sau đè mất ô trước |

## Đã làm theo quyết định của nhà trường 22/12/2026
1. **Bé đóng theo tháng:** kỳ tháng riêng, nhắc hạn xuất biểu phí ngày 05; hạn nộp 5 ngày làm việc từ ngày xuất PDF.
2. **Xe buýt:** tính tròn tháng hoặc nửa tháng đăng ký; hủy giữa quý không hoàn, trừ khi trường duyệt.
3. **Bảo lưu, nghỉ học giữa quý:** hoàn bán trú = ngày đã thu − ngày ăn thực tế.

## Còn làm tay, phần mềm chỉ cảnh báo
- **Học phí khi bảo lưu / nghỉ học:** dời ngày đã đóng, phí bảo lưu, hoàn 60/70/80%, đặt cọc.
- **Mở lại kỳ** sau khi có bé nghỉ/bảo lưu: khoản phải nộp cũ của bé đó về 0. Nay có cảnh báo tên bé.
- **MISA**: voucher/hoàn khác và dòng âm không có trong file. Nay liệt kê để kế toán điều chỉnh.

## Còn lại
- Số chứng từ MISA mỗi kỳ đều bắt đầu lại từ số trong Cài đặt: đổi số trước khi xuất kỳ mới để không trùng.
- Docker: chưa build thử được trong môi trường viết code, cần thử trên VPS.
