# Giao diện web (UI-0 đến UI-4)

Việc xen giữa giai đoạn 1 theo yêu cầu của chủ dự án: bộ giao diện riêng cho web. Không thêm tính năng, route API hay bảng dữ liệu. Cách dùng: [`../DESIGN.md`](../DESIGN.md).

| Phase | Nội dung                                                       | Trạng thái                    |
| ----- | -------------------------------------------------------------- | ----------------------------- |
| UI-0  | Merge PR #10 (T1.2) và #11 (T1.7) vào `main`                   | Chờ đăng nhập GitHub trên máy |
| UI-1  | Token, font Nunito, icon                                       | Xong                          |
| UI-1B | Logo và linh vật Capy, 9 biểu cảm (chủ dự án duyệt 16/12/2026) | Xong                          |
| UI-2  | Component dùng chung, menu mới                                 | Xong                          |
| UI-3  | Áp vào đăng nhập, giáo viên, admin, học sinh                   | Xong                          |
| UI-4  | 4 mẫu trang với dữ liệu giả, trang `/ui-kit`                   | Xong                          |

## Nghiệm thu (16/12/2026)

- Chrome, `pnpm dev`: tải PDF mới, báo trùng, lọc theo tên, lớp và trạng thái vẫn chạy đúng trên giao diện mới. Không có lỗi console khi mở các trang giáo viên, admin và `/ui-kit`.
- Khung 360px: các trang giáo viên, admin, học sinh và `/ui-kit` không tràn ngang.
- Phân quyền giữ nguyên: học sinh mở `/teacher` hay `/admin` bị chuyển về `/student`; giáo viên mở `/admin` bị chuyển về `/teacher`.
- Focus bàn phím thấy rõ. Các cặp màu chữ và nền chính đạt từ 5.3:1.
- Bản build production: `/ui-kit` trả 404.
- Test mới: chọn mục menu đang mở (`nav-active.test.ts`).

Còn thiếu (ghi trong `TODO.md`): giao diện, logo và icon của app mobile.
