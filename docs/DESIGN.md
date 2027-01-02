# Hệ thống thiết kế web và app

Áp dụng cho `apps/web`; app mobile dùng chung màu và nguyên tắc. Bản thiết kế chủ dự án duyệt ngày 29/12/2026: https://claude.ai/artifact/7cUwqsp9QQxjhhKk5MkuoL. Xem mọi component và mẫu trang tại `http://localhost:3000/ui-kit` khi chạy `pnpm dev` (production trả 404).

## Nguyên tắc

1. Mỗi màn hình có một việc chính, một nút `primary`.
2. Khu học sinh: ít chữ, chữ lớn, nút `lg`, thẻ viền đáy dày (`play`). Khu giáo viên: gọn, thẻ phẳng, ưu tiên bảng và bộ lọc.
3. Nút, ô nhập và mục menu cao tối thiểu 48px. Chữ đạt tương phản 4.5:1.
4. Dùng được ở 360px: trang không cuộn ngang, chỉ bảng và thanh menu được cuộn riêng.
5. Không dùng chữ in hoa toàn bộ. Không truyền nghĩa chỉ bằng màu hay bằng hình linh vật: luôn có chữ.

## Token

Giá trị gốc ở `packages/shared/src/theme.ts`, dùng chung với app. Web khai báo lại trong `apps/web/src/app/globals.css` (`@theme`) để dùng qua class Tailwind; `theme.test.ts` báo lỗi khi hai nơi lệch nhau.

| Token                                     | Dùng cho                                                           |
| ----------------------------------------- | ------------------------------------------------------------------ |
| `primary`, `primary-dark`, `primary-soft` | Nút chính, mục đang chọn, link. `primary` trùng màu của app mobile |
| `accent`                                  | Chỉ tô mảng, icon, viền focus: quá sáng để làm chữ trên nền trắng  |
| `accent-edge`                             | Viền của nút `accent`                                              |
| `accent-dark` trên `accent-soft`          | Nhãn cần chú ý, đang xử lý                                         |
| `danger` trên `danger-soft`               | Lỗi                                                                |
| `ink`, `muted`                            | Chữ chính, chữ phụ                                                 |
| `canvas`, `line`                          | Nền trang, viền                                                    |
| `rounded-card`                            | Bo góc thẻ                                                         |

Font: Nunito (`next/font`, có tiếng Việt). Icon: `lucide-react`, cỡ 16 đến 24.

## Component

Trong `apps/web/src/components/`. Dùng lại trước khi viết class mới.

| Component                                            | Khi dùng                                                                                                                                                                                    |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppShell`                                           | Khung có menu theo nhóm. Từ `lg`: menu bên trái, thu gọn được (nhớ bằng cookie). Nhỏ hơn: thanh menu dưới gồm các mục có `tab`, còn lại nằm trong "Thêm". Mục không có `href` hiện "Sắp có" |
| `PageHeader`                                         | Đầu mỗi trang: tiêu đề, một câu giới thiệu, hành động chính bên phải                                                                                                                        |
| `SectionTitle`, `MoreLink`                           | Tiêu đề khối và link "xem tất cả"                                                                                                                                                           |
| `Card`, `cardClass(play)`, `DataTable`, `EmptyState` | Khối nội dung, bảng, danh sách trống. `play`: viền đáy dày, chỉ dùng trong khu học sinh                                                                                                     |
| `Badge`                                              | Trạng thái; mỗi trang giữ bảng `TONE` từ trạng thái sang màu                                                                                                                                |
| `SkillTile`, `SkillBadge`                            | Icon và màu của kỹ năng (`skillColors`). Luôn có chữ đi kèm                                                                                                                                 |
| `Field`, `inputClass`                                | Nhãn và ô nhập                                                                                                                                                                              |
| `buttonClass(variant, size)`                         | Class cho cả `<button>` lẫn `<Link>`. `accent` chỉ dùng trên nền teal                                                                                                                       |
| `choiceClass`, `ChoiceContent`                       | Ô trả lời: chưa chọn, đang chọn, đúng, sai (đúng và sai luôn có dấu)                                                                                                                        |
| `StatTile`, `CountTile`, `Avatar`                    | Một con số, số ngày còn lại, chữ viết tắt tên                                                                                                                                               |
| `WeekStrip`                                          | Bảy ngày trong tuần, chấm dưới ngày có buổi học                                                                                                                                             |
| `ProgressBar`, `ProgressRing`                        | Tiến độ, `value` từ 0 đến 1, bắt buộc có `label`                                                                                                                                            |

```tsx
<PageHeader title={t.documents.title} intro={t.documents.intro}>
  <Link href="/teacher/documents" className={buttonClass()}>
    {t.teacher.openDocuments}
  </Link>
</PageHeader>
```

## Dark Mode trên mobile

`packages/shared/src/theme.ts` dùng bảng màu **Rose Berry & Soft Blush**, giữ `colors` và `skillColors` khớp tuyệt đối với `globals.css` của web (kiểm bởi `theme.test.ts`), đồng thời bổ sung `darkColors`, `darkSkillColors` và `surfaceColors` (`light`/`dark`) cho `apps/mobile`.

- `apps/mobile/app.json` đặt `userInterfaceStyle: "automatic"`. Người dùng có thể chọn `Theo máy / Sáng / Tối` ở mục **Giao diện** trong tab **Tôi** của cả 3 vai trò (`ThemePicker`).
- Chữ và nền chính trong chế độ tối đạt tương phản tối thiểu 4.5:1 (`ink: #faf5f8` trên `canvas: #120d14` / `surface: #1c1420`).

## App mobile

Trong `apps/mobile/src/components/`, cùng tên và cùng hình với web khi có thể.

- Chữ: dùng `Text`, `TextInput` từ `text.tsx`, không lấy từ `react-native`. Android cần mỗi độ đậm một font, hai component này tự đổi `fontWeight` thành font Nunito tương ứng; `Text` hỗ trợ prop `tabular` (`tabular-nums`) cho điểm số, tiền và giờ.
- Icon: thêm vào `icons.ts` rồi import từ đó, để app chỉ chứa các icon đang dùng.
- Linh vật: `<Mascot pose size />` dùng bộ 9 ảnh PNG nhân vật chibi trong `apps/mobile/assets/mascot/` (đồng bộ với `apps/web/public/mascot/`).
- Phân tầng mật độ theo vai trò:
  - **Học sinh** (`(student)/`, `ui.tsx`): `<Screen title onRefresh>`, nút chính cao 60dp, ô trả lời từ 64dp, thẻ viền đáy dày, linh vật chibi.
  - **Giáo viên & Admin** (`(teacher)/`, `(admin)/`, `pro-ui.tsx`): `<ProScreen>`, thẻ `ProCard` mảnh kiểu iOS (viền 1px, đổ bóng nhẹ), nút `ProButton` 46dp, `StatCard`, `SegmentedControl` trượt mượt, `BottomSheet` neo đáy ngay từ frame đầu (không nhảy vị trí), `FormField` tích hợp nút hiện/ẩn mật khẩu (`Eye`/`EyeOff`), `SwipeableRow` cho thao tác 1 tay.
- Nhập liệu native (`input-fields.tsx`): `DateField` và `TimeField` dùng `@react-native-community/datetimepicker`, `CurrencyField` tự định dạng `1.000.000 VND` với bàn phím `number-pad`; các ô điểm/số lượng/SĐT dùng `decimal-pad`/`number-pad`/`phone-pad`.
- Chuyển động & xúc giác (`motion.tsx`, `lib/haptics.ts`): dùng đường cong mượt `Easing.out(Easing.cubic)` (`180–220ms`, không bounce/spring quá đà), `AnimatedPressable`, `FadeInItem`, `SkeletonCard`, `ToastProvider`; mọi chuyển động tôn trọng `useReducedMotion()`. `useLoad` tải ngay khi mount + khi focus kèm dedupe và timeout 15s để không treo skeleton. Haptics tự bỏ qua an toàn trên web.
- Tối ưu Android: edge-to-edge mặc định (Android 16+), `expo-system-ui` (nền cửa sổ theo Light/Dark), `softwareKeyboardLayoutMode: "resize"`, đồng bộ nút thanh điều hướng hệ thống (`expo-navigation-bar` `<NavigationBar />`), `includeFontPadding: false` cho Nunito, `android_ripple` (`foreground: true`, `overflow: "hidden"`), `tabBarHideOnKeyboard` + `tabBarAllowFontScaling: false`, `Modal` tràn viền (`statusBarTranslucent`, `navigationBarTranslucent`), và hỗ trợ nút Back phần cứng quay từ chế độ Giáo viên về Quản trị cho Admin. Build APK nội bộ qua `apps/mobile/eas.json` (`pnpm --filter @cts/mobile build:apk`) hoặc GitHub Actions (`Android test APK`).

## Mẫu trang

Trong `apps/web/src/components/templates/`. Chưa nối dữ liệu thật: nhận mọi thứ qua props, dữ liệu giả chỉ nằm ở `app/ui-kit/sample-data.ts`.

| Mẫu             | Dùng khi làm task                                                          |
| --------------- | -------------------------------------------------------------------------- |
| `ContentReview` | T1.10 trình soạn và duyệt                                                  |
| `StudentToday`  | Chuỗi ngày học, bảng xếp hạng (trang Hôm nay thật: `app/student/page.tsx`) |
| `UnitPath`      | T1.12, T1.14                                                               |
| `ExamList`      | T2.3, T2.4                                                                 |

## Logo và linh vật

Linh vật là nhân vật chibi cô gái đeo kính tròn, tóc buộc đuôi ngựa, áo hồng trên nền Rose Berry & Soft Blush (`#fce7f3`).

- Logo: `components/logo.tsx` (dùng `apps/web/public/brand/logo.png` và `apps/web/src/app/icon.png`); trên mobile dùng `apps/mobile/assets/{icon,splash-icon,android-icon-foreground,android-icon-background,android-icon-monochrome,favicon}.png`.
- Logo cao tối thiểu 24px trong trang (bản 16px chỉ dành cho favicon). Chừa quanh logo khoảng trống bằng 1/4 chiều cao. Không đổi màu, không kéo méo.
- Linh vật: `<Mascot pose="..." />`. Chỉ để trang trí (`aria-hidden`). Dùng bộ 9 ảnh PNG (`apps/web/public/mascot/*.png` và `apps/mobile/assets/mascot/*.png`).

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
