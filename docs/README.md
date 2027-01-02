# Tài liệu dự án

Mục lục cho người và cho Claude Code (CLI). Đọc file này đầu mỗi phiên làm việc, rồi mở đúng file cần cho task.

| File                                       | Nội dung                                                                                                                                                                                                       | Khi nào đọc                         |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| [`../CLAUDE.md`](../CLAUDE.md)             | Giai đoạn hiện tại, lệnh, quy tắc, thuật ngữ. Claude Code tự đọc file này.                                                                                                                                     | Luôn luôn                           |
| [`PLAN.md`](PLAN.md)                       | Kế hoạch đầy đủ: sản phẩm, người dùng, tính năng, kiến trúc dự kiến, pipeline AI, chi phí, lộ trình, tiêu chí nghiệm thu từng task. Bản xuất của [bản gốc](https://claude.ai/artifact/UYH6hSxbPDb5fnYGUn3gEd). | Trước mỗi task                      |
| [`ARCHITECTURE.md`](ARCHITECTURE.md)       | Kiến trúc đã xây thật: các app, route API, luồng đăng nhập, luồng job AI, tài nguyên Cloudflare.                                                                                                               | Khi sửa hoặc thêm thành phần        |
| [`DECISIONS.md`](DECISIONS.md)             | Nhật ký quyết định kỹ thuật, kèm lý do.                                                                                                                                                                        | Trước khi đổi một lựa chọn đã có    |
| [`phases/phase-0.md`](phases/phase-0.md)   | Giai đoạn 0 (đã xong): từng task, PR, kết quả nghiệm thu.                                                                                                                                                      | Tra cứu                             |
| [`phases/phase-1.md`](phases/phase-1.md)   | Giai đoạn 1 (đang làm): trạng thái từng task, điều kiện để bắt đầu.                                                                                                                                            | Khi chọn task tiếp theo             |
| [`phases/phase-4.md`](phases/phase-4.md)   | Giai đoạn 4 (làm trước một phần): thời khoá biểu, lịch thi, học phí, thu tiền.                                                                                                                                 | Tra cứu                             |
| [`phases/phase-ui.md`](phases/phase-ui.md) | Bộ giao diện web (UI-0 đến UI-4): trạng thái, nghiệm thu.                                                                                                                                                      | Tra cứu                             |
| [`DESIGN.md`](DESIGN.md)                   | Hệ thống thiết kế web: token, component, mẫu trang, logo và linh vật Capy.                                                                                                                                     | Trước khi làm hoặc sửa màn hình web |
| [`TODO.md`](TODO.md)                       | Việc còn tồn: cần bạn làm, để sau, hoặc nợ kỹ thuật.                                                                                                                                                           | Khi chọn việc tiếp theo             |
| [`plans/v2-brand-onboarding-ux-expansion.md`](plans/v2-brand-onboarding-ux-expansion.md) | Master Plan v2: Hệ màu Rose Berry & linh vật mới, sửa animation/BottomSheet/skeleton/inputs, luồng đăng ký & phê duyệt giáo viên (`migration 0009`), lịch tháng, quản lý HS, ngân hàng câu hỏi & ôn thi mobile. | Theo dõi tiến độ v2 |

## Giao một task cho Claude Code

Mỗi lần một task, theo mẫu:

```text
Task T1.2 from docs/PLAN.md.
Read CLAUDE.md, docs/README.md, docs/ARCHITECTURE.md and the T1.2 entry in docs/phases/phase-1.md first.
Propose a short plan (files, schemas, job flow) and wait for my OK before writing code.
List each acceptance criterion in the PR description with how it was verified.
Do not run pnpm eval:ocr / eval:gen without asking me; they cost money.
```

## Khi xong một task

Cùng một PR:

1. Đánh dấu task xong trong `phases/phase-N.md`: PR, kết quả nghiệm thu, điều còn thiếu.
2. Thêm quyết định mới (nếu có) vào `DECISIONS.md`.
3. Cập nhật `ARCHITECTURE.md` nếu có app, route, bảng, binding hoặc luồng mới.
4. Cập nhật `TODO.md`: xoá mục đã làm, thêm mục bỏ dở.
5. Cập nhật mục "Current phase" trong `CLAUDE.md`.

Khi kế hoạch thay đổi (phạm vi, thứ tự task, tiêu chí): sửa [bản gốc](https://claude.ai/artifact/UYH6hSxbPDb5fnYGUn3gEd), rồi xuất ra Markdown và thay `PLAN.md`.
