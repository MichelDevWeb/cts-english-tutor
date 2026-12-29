# Giai đoạn 4: Vận hành lớp (làm trước một phần)

Chủ dự án yêu cầu làm sớm thời khoá biểu và học phí ngày 29/12/2026, khi giai đoạn 1 chưa xong. Phần còn lại của giai đoạn 4 vẫn chờ.

| Task                                       | Trạng thái   | PR                                                               |
| ------------------------------------------ | ------------ | ---------------------------------------------------------------- |
| T4.1 Thời khoá biểu, lịch thi, học phí     | Xong         | [#18](https://github.com/MichelDevWeb/cts-english-tutor/pull/18) |
| T4.2 Thu học phí, phiếu báo                | Xong         | [#19](https://github.com/MichelDevWeb/cts-english-tutor/pull/19) |
| Điểm danh, nhật ký buổi học                | Chưa bắt đầu |                                                                  |
| Nhiều giáo viên, phân quyền theo trung tâm | Chưa bắt đầu |                                                                  |

## T4.1 Thời khoá biểu, lịch thi, học phí (29/12/2026)

Đã làm:

- `/teacher/schedule`: lịch một tuần của mọi học sinh, lọc theo học sinh. Thêm buổi lẻ hoặc buổi lặp lại hằng tuần, kèm học phí mỗi buổi. Bấm vào một buổi để ghi nội dung sẽ học, đổi ngày giờ, đổi học phí, huỷ hoặc khôi phục. Hai buổi trùng giờ có nhãn cảnh báo.
- Lịch thi từng học sinh: tên, ngày, phần cần ôn. Buổi học trong vòng 14 ngày trước ngày thi có nhãn đếm ngày; form buổi học hiện phần cần ôn cạnh ô nội dung.
- Sửa hoặc dừng lịch cố định từ một ngày: các buổi trước ngày đó giữ nguyên giờ và học phí, nội dung đã ghi đi theo lịch mới.
- `/teacher/tuition`: tiền từng tháng của từng học sinh, tính đến hôm nay và cả tháng, xem được từng buổi.
- Học sinh xem lịch học và ngày thi ở `/student/schedule` và tab "Lịch học" trên app. Học sinh không thấy học phí.

Cách tính học phí (giả định, chủ dự án chưa xác nhận): tổng học phí các buổi có ngày trong tháng; buổi huỷ không tính; buổi dời sang tháng khác tính vào tháng học thật. "Tính đến hôm nay" tính theo ngày, không cần điểm danh.

Đã kiểm tra:

- Test: 6 test logic lịch (`packages/shared/src/schedule.test.ts`), 6 test API (`apps/api/src/schedule.test.ts`), 1 test quyền truy cập cho mọi route.
- Chạy thật với `pnpm dev` (D1 local): 3 học sinh, 5 lịch cố định, 1 buổi lẻ, 2 kỳ thi, huỷ một buổi, đổi học phí từ 18/01, dừng một lịch từ 25/01; tiền tháng 01/2027 đúng với tính tay (3.940.000 đồng). Không lỗi console, khung 360 px không tràn. App kiểm tra bằng bản web của Expo ở 360x640; chưa thử trên điện thoại thật.

## T4.2 Thu học phí, phiếu báo (29/12/2026)

Đã làm:

- `/teacher/tuition`: ghi số tiền phụ huynh đã đóng cho một tháng (điền sẵn đủ tháng), ngày đóng, ghi chú; sửa hoặc xoá được. Mỗi học sinh có nhãn Đã đóng, Đóng một phần hoặc Chưa đóng.
- Cột "Nợ tháng trước" và bộ lọc "Còn nợ": gồm cả học sinh đã nghỉ nhưng còn nợ. Tổng đã thu và còn phải thu ở đầu trang.
- Phiếu báo từng học sinh: in A4 hoặc lưu PDF, và tin nhắn để chép gửi qua Zalo. Có ô thông tin chuyển khoản, nhớ trên trình duyệt.

Giả định, chủ dự án chưa xác nhận: gia sư tự gửi phiếu; phiếu tính cả tháng, kể cả buổi chưa dạy; nợ chỉ xét 12 tháng gần nhất.

Đã kiểm tra: test logic, API, quyền truy cập và nội dung tin nhắn; chạy thật trên trình duyệt với D1 local (3 học sinh: đóng đủ, đóng một phần, đã nghỉ còn nợ), số tiền khớp tính tay, không lỗi console, khung 360 px không tràn.
