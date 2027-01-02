# Master Plan v2: Rose Berry Rebrand, UX Hotfixes, Teacher Onboarding & Approval, Monthly Calendar, Full Student & Exam Review

> Trạng thái: **Đã hoàn thành & kiểm thử** (nhánh `feat/mobile-teacher-admin-ux`, ngày 02/01/2027)

## Mục tiêu
Khắc phục toàn bộ phản hồi từ quá trình test thực tế trên **iPhone 14 Pro Max** và **Android**, đồng thời mở rộng trải nghiệm Giáo viên, Admin và Học sinh:

1. **UX & Animation Hotfixes**: loại bỏ bounce quá đà, sửa `BottomSheet` mở ngay tại đáy, sửa lỗi treo skeleton ở trang Tổng quan, thêm nút hiện/ẩn mật khẩu, Date/Time picker native, tự động format tiền tệ `1.000.000 ₫`, và bàn phím số cho mọi trường số.
2. **Thương hiệu mới (Rose Berry & Soft Blush + Chibi Girl Mascot)**: đổi toàn bộ bảng màu chủ đạo (Light & Dark Mode đồng bộ Web + Mobile), App Icons, Splash, Favicon và bộ 9 biểu cảm linh vật theo nhân vật cô gái đeo kính tròn, tóc buộc đuôi ngựa, áo hồng.
3. **Luồng tạo & phê duyệt Giáo viên (`migration 0009`)**: hỗ trợ song song (1) Admin tạo trực tiếp và (2) Giáo viên tự đăng ký đề xuất ngay từ màn Đăng nhập (bắt buộc: Họ tên, Email, SĐT, Mật khẩu; tùy chọn điền sau: Ngân hàng/STK/Chủ TK, Địa chỉ, Khối dạy, Giới thiệu, Avatar trên R2). Trạng thái chờ duyệt khóa mọi API dạy học cho tới khi Admin duyệt; sau duyệt STK tự động điền vào phiếu báo học phí.
4. **Mở rộng tính năng quản lý & ôn thi**: Lịch dạy dạng **Tháng** (Monthly Calendar Grid) + điểm danh 1 chạm (`scheduled | present | absent | late`), quản lý lịch cố định hàng tuần, sửa đầy đủ hồ sơ học sinh (phụ huynh, ghi chú riêng, đổi khối), tạo câu hỏi & ghép bộ đề ngay trên Mobile, và tab **Ôn tập** thật cho Học sinh (đếm ngược kỳ thi + luyện lại câu sai gần đây).
5. **Triển khai & phát hành**: cập nhật docs, test/typecheck/lint/prebuild xanh 100%, apply `migration 0009` lên cả Local & Remote D1, deploy `cts-api` lên Cloudflare Workers, push lên GitHub.

---

## Hệ màu Rose Berry & Soft Blush

| Token | Light Mode | Dark Mode | Ghi chú |
| --- | --- | --- | --- |
| `primary` | `#be185d` | `#f472b6` | Nút chính, điểm nhấn thương hiệu |
| `primary-dark` | `#9d174d` | `#f9a8d4` | Hover/chữ trên nền soft |
| `primary-soft` | `#fce7f3` | `#3b0f26` | Nền badge, icon active |
| `accent` | `#7c3aed` | `#a78bfa` | Điểm nhấn tím hài hòa |
| `accent-edge` | `#5b21b6` | `#7c3aed` | Viền đáy nút accent |
| `accent-dark` | `#5b21b6` | `#c4b5fd` | Chữ trên nền accent-soft |
| `accent-soft` | `#ede9fe` | `#281b45` | Nền nhấn phụ |
| `ink` | `#1e1222` | `#faf5f8` | Chữ chính |
| `muted` | `#64536b` | `#b8a3b8` | Chữ phụ |
| `line` | `#f0dce5` | `#332238` | Đường viền mảnh |
| `canvas` | `#fdf8fa` | `#120d14` | Nền trang |
| `surface` | `#ffffff` | `#1c1420` | Nền thẻ / sheet |
| `danger` | `#b91c1c` | `#f87171` | Trạng thái lỗi / quá hạn |
| `danger-soft` | `#fee2e2` | `#3b1318` | Nền cảnh báo lỗi |

---

## Bộ 9 biểu cảm Mascot (đồng bộ Web & Mobile)
- `cheer`: vui mừng, ăn mừng (ảnh gốc nhân vật đính kèm)
- `wave`: vẫy tay chào (đăng nhập, chào hỏi)
- `read`: cầm sách tiếng Anh đọc (tài liệu, bài học)
- `sleep`: nghỉ ngơi (danh sách trống)
- `wink`: nháy mắt cổ vũ (gợi ý, làm lại)
- `love`: trái tim hồng ấm áp (điểm cao, hết bài)
- `think`: suy nghĩ (chờ duyệt, đang xử lý)
- `sad`: buồn nhẹ thông cảm (lỗi mạng, bị từ chối)
- `wow`: mắt sáng ngạc nhiên (kỷ lục, hoàn thành xuất sắc)

---

## DB Migration `0009`
1. **Bảng mới `teacher_profiles`**:
   - `user_id` (unique FK → `users.id` cascade)
   - `status`: `pending | approved | rejected` (giáo viên cũ không có dòng được hiểu mặc định là `approved`)
   - `phone`, `bank_name`, `bank_account_number`, `bank_account_holder`, `address`, `bio`
   - `grade_levels` (JSON `number[]`)
   - `rejection_reason`, `reviewed_by` (FK → `users.id`), `reviewed_at`
2. **Mở rộng `student_profiles`**: `parent_name`, `parent_phone`, `notes`.
3. **Mở rộng `class_sessions`**: `attendance` (`scheduled | present | absent | late`, mặc định `scheduled`).

---

## Danh sách API mới / cập nhật
| Route | Quyền | Mô tả |
| --- | --- | --- |
| `POST /api/teacher/register` | Công khai | GV tự đăng ký đề xuất (`status = pending`) |
| `GET, PATCH /api/teacher/profile` | GV (mọi trạng thái), Admin | Xem/cập nhật hồ sơ, STK, gửi duyệt lại nếu bị từ chối |
| `PUT /api/me/avatar` | Đã đăng nhập | Tải ảnh đại diện lên R2 (`avatars/<userId>`, ≤ 2MB) |
| `GET /api/avatars/:userId` | Công khai (UUID) | Đọc ảnh đại diện từ R2 |
| `GET /api/admin/teachers` | Admin | Trả thêm `status`, hồ sơ chi tiết, ưu tiên `pending` lên đầu |
| `POST /api/admin/teachers` | Admin | Hỗ trợ thêm các trường hồ sơ tùy chọn (`status = approved`) |
| `PATCH /api/admin/teachers/:id` | Admin | Sửa tên, đặt lại mật khẩu, cập nhật hồ sơ tùy chọn |
| `POST /api/admin/teachers/:id/review` | Admin | Duyệt (`approve`) hoặc từ chối (`reject` kèm lý do) |
| `PATCH /api/teacher/students/:id` | GV (sở hữu), Admin | Sửa tên, khối, tên/SĐT phụ huynh, ghi chú riêng |
| `PUT/POST /api/teacher/sessions*` | GV (sở hữu), Admin | Bổ sung trường `attendance` |
| `GET /api/admin/overview` | Admin | Bổ sung `pendingTeacherCount` |
| `GET /api/me/review` | Học sinh | Kỳ thi sắp tới + tối đa 25 câu sai gần đây kèm lời giải |

---

## Tiêu chí nghiệm thu (Checklist)
- [x] `docs/plans/v2-brand-onboarding-ux-expansion.md` + `docs/README.md` đã ghi nhận đầy đủ
- [x] `migration 0009` sạch (chỉ `CREATE TABLE` + `ALTER TABLE ADD COLUMN`), `schema.test.ts` pass
- [x] `packages/shared/src/theme.ts` khớp 100% `apps/web/src/app/globals.css` (`theme.test.ts` pass)
- [x] Toàn bộ 9 pose mascot + App Icons + Web Logo/Favicon đã thay thế Capy
- [x] Không còn `.springify()` gây bounce; `BottomSheet` mở ngay ở đáy
- [x] Trang Tổng quan không treo skeleton (gọi ngay khi mount + timeout 15s + nút thử lại)
- [x] Mọi ô mật khẩu có icon `Eye`/`EyeOff`; có `DateField`, `TimeField`, `CurrencyField` (`1.000.000 ₫`), bàn phím số
- [x] Luồng đăng ký → chờ duyệt → cập nhật hồ sơ/avatar → Admin duyệt/từ chối → tự điền STK học phí hoạt động trên Mobile & Web
- [x] Lịch dạy có chế độ **Tháng / Tuần / Lịch thi**, điểm danh 1 chạm, quản lý lịch cố định hàng tuần
- [x] Quản lý Học sinh (sửa hồ sơ/phụ huynh/ghi chú), tạo câu hỏi & bộ đề trên Mobile, tab Ôn tập thật cho Học sinh
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test`, `validate-worklets-build.js`, Android CNG prebuild, iOS/Android Hermes export đều pass
- [x] Migration `0009` đã chạy trên Local & Remote D1, `cts-api` đã deploy, branch đã push lên GitHub
