# Giao diện web và app (UI-0 đến UI-7)

Việc xen giữa giai đoạn 1 theo yêu cầu của chủ dự án: bộ giao diện riêng cho web. UI-0 đến UI-4 không thêm tính năng, route API hay bảng dữ liệu. Cách dùng: [`../DESIGN.md`](../DESIGN.md).

| Phase | Nội dung                                                                                                          | Trạng thái       |
| ----- | ----------------------------------------------------------------------------------------------------------------- | ---------------- |
| UI-0  | Merge PR #10 (T1.2) và #11 (T1.7) vào `main`                                                                      | Xong, 17/12/2026 |
| UI-1  | Token, font Nunito, icon                                                                                          | Xong             |
| UI-1B | Logo và linh vật Capy, 9 biểu cảm (chủ dự án duyệt 16/12/2026)                                                    | Xong             |
| UI-2  | Component dùng chung, menu mới                                                                                    | Xong             |
| UI-3  | Áp vào đăng nhập, giáo viên, admin, học sinh                                                                      | Xong             |
| UI-4  | 4 mẫu trang với dữ liệu giả, trang `/ui-kit`                                                                      | Xong             |
| UI-5  | Bộ element theo bản thiết kế duyệt 29/12/2026: màu dùng chung web và app, icon kỹ năng, ô trả lời, khung menu mới | Xong             |
| UI-6  | Áp vào web: Tổng quan, ngân hàng câu hỏi, khu học sinh                                                            | Xong             |
| UI-7  | Áp vào app: font Nunito, icon, Capy, các màn hình                                                                 | Chưa bắt đầu     |

## Nghiệm thu (16/12/2026)

- Chrome, `pnpm dev`: tải PDF mới, báo trùng, lọc theo tên, lớp và trạng thái vẫn chạy đúng trên giao diện mới. Không có lỗi console khi mở các trang giáo viên, admin và `/ui-kit`.
- Khung 360px: các trang giáo viên, admin, học sinh và `/ui-kit` không tràn ngang.
- Phân quyền giữ nguyên: học sinh mở `/teacher` hay `/admin` bị chuyển về `/student`; giáo viên mở `/admin` bị chuyển về `/teacher`.
- Focus bàn phím thấy rõ. Các cặp màu chữ và nền chính đạt từ 5.3:1.
- Bản build production: `/ui-kit` trả 404.
- Test mới: chọn mục menu đang mở (`nav-active.test.ts`).

Còn thiếu (ghi trong `TODO.md`): giao diện, logo và icon của app mobile.

## UI-5 (29/12/2026)

Đã kiểm tra bằng Chrome với dữ liệu mẫu ở 1360 px và 360 px: không tràn ngang, không lỗi console. Test mới: màu web trùng màu dùng chung (`theme.test.ts`), chọn mục cho thanh menu dưới (`nav-items.test.ts`).

## UI-6 (29/12/2026)

- Giáo viên: Tổng quan có "Việc cần làm" (câu chờ chấm, tài liệu chờ soát, buổi trùng giờ trong 7 ngày, học phí chưa thu đến hết tháng trước), lịch hôm nay, kỳ thi, bảng học sinh. Trang mới `/teacher/students` và `/teacher/grading`. Ngân hàng câu hỏi có lọc theo kỹ năng, hiện đáp án, thanh "câu đã chọn" ghim ở cuối màn hình.
- Học sinh: Hôm nay mở đầu bằng bài đang làm dở (hoặc bài gần hạn nhất); Bài tập chia "Cần làm" và "Đã nộp"; bài còn câu chờ thầy cô chấm thì chưa hiện điểm trong danh sách và chưa tính vào điểm trung bình của em.
- Ô tìm kiếm chung và chuông thông báo trong bản thiết kế chưa làm vì chưa có tính năng phía sau (ghi trong `TODO.md`).
- Đã kiểm tra bằng Chrome với dữ liệu mẫu ở 1360 px và 360 px: không tràn ngang, không lỗi console.
