# Giai đoạn 0: Nền móng (xong 14/12/2026)

Mục tiêu: repo, cơ sở dữ liệu, đăng nhập, khung app và hàng đợi AI chạy được, chưa có tính năng cho người dùng cuối. Tiêu chí nghiệm thu gốc ở `PLAN.md`, mục "Giai đoạn 0".

| Task                       | PR                                                                                                                             | Kết quả nghiệm thu                                                                                                                                                 | Còn thiếu (xem `TODO.md`)                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| T0.1 Monorepo              | commit `d76c72d`                                                                                                               | pnpm + Turborepo, apps web/mobile/api/worker, packages shared/db/ai; `pnpm test`, `typecheck`, `lint` chạy trong CI GitHub Actions                                 |                                                           |
| T0.2 Cơ sở dữ liệu         | [#1](https://github.com/MichelDevWeb/cts-english-tutor/pull/1), [#2](https://github.com/MichelDevWeb/cts-english-tutor/pull/2) | 29 bảng Drizzle cho D1, CHECK cho enum, test schema trên SQLite in-memory; chuyển hẳn sang Cloudflare, bỏ Docker                                                   |                                                           |
| T0.3 Dữ liệu chương trình  | [#3](https://github.com/MichelDevWeb/cts-english-tutor/pull/3), [#4](https://github.com/MichelDevWeb/cts-english-tutor/pull/4) | Global Success lớp 1 đến 12: 170 Unit, 882 bài học; 63 điểm ngữ pháp. Đã nạp lên D1 thật, checksum khớp bản local                                                  | Tên Unit chưa đối chiếu sách in (`verified: false`)       |
| T0.4 Đăng nhập, phân quyền | [#5](https://github.com/MichelDevWeb/cts-english-tutor/pull/5)                                                                 | Better Auth; admin tạo giáo viên, giáo viên tạo học sinh hoặc phát mã mời; giáo viên khác nhận 404; học sinh không thấy bản nháp; 21 test quyền truy cập           | Đăng nhập Google; đặt lại mật khẩu học sinh               |
| T0.5 Khung web và mobile   | [#7](https://github.com/MichelDevWeb/cts-english-tutor/pull/7)                                                                 | Web: trang theo vai trò, chuyển trang đúng, đăng xuất. Mobile: đăng nhập, 4 tab, kiểm tra ở khung 360x640, đóng gói Android thành công                             | Thử trên điện thoại thật                                  |
| T0.6 Hàng đợi, gọi Claude  | [#8](https://github.com/MichelDevWeb/cts-english-tutor/pull/8)                                                                 | Job mẫu qua queue và Workflow, ghi đúng token và chi phí (812/245 token, 0,008148 USD); vượt hạn mức thì `waiting_budget`, không gọi API; retry 3 lần; 26 test API | Chạy với Claude thật (để sau); tạo queue và deploy worker |

Ghi chú `PR #6`: thêm `docs/TODO.md`, không phải một task.

## Điều đã học

- D1 không đổi tên được: tạo mới, áp lại migration và seed, xoá cái cũ.
- File seed SQL 278 KB quá lớn để gửi qua connector Cloudflare; dùng câu lệnh gọn JSON + `json_each` (25 KB). Từ máy có wrangler thì dùng `db:seed:remote`.
- `drizzle-kit` sinh migration dựng lại bảng có lỗi khi thêm cột (SELECT cột chưa có) và dùng `PRAGMA foreign_keys` mà D1 bỏ qua: luôn đọc lại migration, dùng `PRAGMA defer_foreign_keys`.
- Queue local chỉ nối các worker chạy chung một `wrangler dev`.
- Trong môi trường cloud của Claude, `api.expo.dev` bị chặn: `npx expo install` cần `EXPO_OFFLINE=1`.
