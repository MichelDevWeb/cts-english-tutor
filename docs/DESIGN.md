# Hệ thống thiết kế web

Áp dụng cho `apps/web`. Xem mọi component và mẫu trang tại `http://localhost:3000/ui-kit` khi chạy `pnpm dev` (production trả 404).

## Nguyên tắc

1. Mỗi màn hình có một việc chính, một nút `primary`.
2. Khu học sinh: ít chữ, chữ lớn, nút `lg`. Khu giáo viên: gọn, ưu tiên bảng và bộ lọc.
3. Nút, ô nhập và mục menu cao tối thiểu 48px. Chữ đạt tương phản 4.5:1.
4. Dùng được ở 360px: trang không cuộn ngang, chỉ bảng và thanh menu được cuộn riêng.
5. Không dùng chữ in hoa toàn bộ. Không truyền nghĩa chỉ bằng màu hay bằng hình Capy: luôn có chữ.

## Token

Khai báo trong `apps/web/src/app/globals.css` (`@theme`), dùng qua class Tailwind.

| Token                                     | Dùng cho                                                           |
| ----------------------------------------- | ------------------------------------------------------------------ |
| `primary`, `primary-dark`, `primary-soft` | Nút chính, mục đang chọn, link. `primary` trùng màu của app mobile |
| `accent`                                  | Chỉ tô mảng, icon, viền focus: quá sáng để làm chữ trên nền trắng  |
| `accent-dark` trên `accent-soft`          | Nhãn cần chú ý, đang xử lý                                         |
| `danger` trên `danger-soft`               | Lỗi                                                                |
| `ink`, `muted`                            | Chữ chính, chữ phụ                                                 |
| `canvas`, `line`                          | Nền trang, viền                                                    |
| `rounded-card`                            | Bo góc thẻ                                                         |

Font: Nunito (`next/font`, có tiếng Việt). Icon: `lucide-react`, cỡ 16 đến 24.

## Component

Trong `apps/web/src/components/`. Dùng lại trước khi viết class mới.

| Component                         | Khi dùng                                                                         |
| --------------------------------- | -------------------------------------------------------------------------------- |
| `AppShell`                        | Khung có header và menu; nhận `nav` theo nhóm. Mục không có `href` hiện "Sắp có" |
| `PageHeader`                      | Đầu mỗi trang: tiêu đề, một câu giới thiệu, một hành động, Capy                  |
| `Card`, `DataTable`, `EmptyState` | Khối nội dung, bảng, danh sách trống                                             |
| `Badge`                           | Trạng thái; mỗi trang giữ bảng `TONE` từ trạng thái sang màu                     |
| `Field`, `inputClass`             | Nhãn và ô nhập                                                                   |
| `buttonClass(variant, size)`      | Class cho cả `<button>` lẫn `<Link>`                                             |
| `ProgressBar`, `ProgressRing`     | Tiến độ, `value` từ 0 đến 1, bắt buộc có `label`                                 |

```tsx
<PageHeader title={t.documents.title} intro={t.documents.intro} pose="read">
  <Link href="/teacher/documents" className={buttonClass()}>
    {t.teacher.openDocuments}
  </Link>
</PageHeader>
```

## Mẫu trang

Trong `apps/web/src/components/templates/`. Chưa nối dữ liệu thật: nhận mọi thứ qua props, dữ liệu giả chỉ nằm ở `app/ui-kit/sample-data.ts`.

| Mẫu             | Dùng khi làm task                                                  |
| --------------- | ------------------------------------------------------------------ |
| `ContentReview` | T1.10 trình soạn và duyệt                                          |
| `StudentToday`  | T1.12 giao bài (chuỗi ngày học và bảng xếp hạng: khi có tính năng) |
| `UnitPath`      | T1.12, T1.14                                                       |
| `ExamList`      | T2.3, T2.4                                                         |

## Logo và linh vật

Linh vật là Capy, capybara chibi đội quả quýt, quàng khăn teal. Tự vẽ bằng SVG trong code, không dùng ảnh của bên khác.

- Logo: `components/logo.tsx`. Hình gốc là `app/icon.svg`, cũng là favicon: sửa một chỗ, đổi cả hai.
- Logo cao tối thiểu 24px trong trang (bản 16px chỉ dành cho favicon). Chừa quanh logo khoảng trống bằng 1/4 chiều cao. Không đổi màu, không kéo méo.
- Linh vật: `<Mascot pose="..." />`. Chỉ để trang trí (`aria-hidden`). Cử động tắt khi máy bật giảm chuyển động.

| Biểu cảm | Dùng khi                     |
| -------- | ---------------------------- |
| `wave`   | Đăng nhập, tổng quan         |
| `read`   | Tài liệu, bài học            |
| `cheer`  | Hoàn thành bài               |
| `sleep`  | Danh sách trống, chưa có bài |
| `wink`   | Mẹo học, động viên           |
| `love`   | Điểm cao, giữ chuỗi ngày học |
| `think`  | Gợi ý, đang xử lý            |
| `sad`    | Lỗi hệ thống, không tải được |
| `wow`    | Kỷ lục mới, mở khóa Unit     |

Học sinh trả lời sai: dùng `think` hoặc `wink`, không dùng `sad`. Không đặt linh vật trong lúc đang làm đề thi.

## Tham khảo: hanbeego.com

Xem ngày 16/12/2026: trang chủ, `/hsk/1`, `/grammar`, `/exam`, `/materials`, `/login`. Chỉ học cách bố cục, không lấy mã nguồn, hình hay câu chữ.

- Học: menu chia nhóm có icon; banner đầu trang cạnh thẻ tiến độ; nút viên thuốc có viền đáy đậm; chọn cấp độ bằng hàng thẻ, danh sách chủ đề bên trái và bài bên phải; hàng đề thi có thời gian, điểm và nút làm bài.
- Không lấy: màu đỏ, linh vật gấu trúc và ong, chữ in hoa trên nút, quảng cáo và nút nổi.
