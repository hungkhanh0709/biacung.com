---
name: Bìa Cứng
description: Nhặt từng bìa, trọn từng bộ!
colors:
  paper: "#f3eee3"
  paper-raised: "#faf7f0"
  paper-deep: "#e6dcc8"
  ink: "#1c1b19"
  ink-soft: "#57524a"
  cloth: "#2e2257"
  cloth-raised: "#3b2d6e"
  foil: "#f6f1e7"
  foil-soft: "#c9bfe6"
  violet: "#6f4fc8"
  violet-deep: "#4b27aa"
  violet-wash: "#e7e0f4"
  ribbon: "#b3332b"
typography:
  display:
    fontFamily: "Literata, Georgia, serif"
    fontSize: "clamp(2.25rem, 4vw + 1rem, 4.5rem)"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Literata, Georgia, serif"
    fontSize: "clamp(1.75rem, 2vw + 1rem, 2.75rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Literata, Georgia, serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.08em"
rounded:
  sm: "2px"
  md: "4px"
  lg: "10px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "2rem"
  xl: "4rem"
components:
  button-primary:
    backgroundColor: "{colors.violet}"
    textColor: "{colors.foil}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1.25rem"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.violet-deep}"
  button-on-cloth:
    backgroundColor: "{colors.foil}"
    textColor: "{colors.cloth}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1.25rem"
    height: "44px"
  edition-tag:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0.25rem 0.5rem"
---

# Design System: Bìa Cứng

## Overview

**Thế giới: bìa vải đóng tay, ép nhũ.** Trang web là một cuốn sách bìa cứng mở ra: phần mở màn và sân khấu kể chuyện là mặt vải bọc bìa (tím sẫm lấy từ màu logo), chữ trên vải là chữ ép nhũ trắng; phần đọc là giấy bìa lót; dây đánh dấu đỏ son chỉ chỗ người đọc đang đứng. Ảnh bìa sách thật là nhân vật chính, đặt như tranh dán vào lòng bìa.

- Chế độ theo từng trang (impeccable): trang chủ là Persuade; Ôn truyện, Kim Dung, Chauchaubook là Experience; chi tiết sách, series, Vinh danh, Giới thiệu là Read; tìm kiếm, danh sách series, bình chọn, 404 là Operate.
- Dùng chung với trang kể chuyện thuỷ mạc (`/story/kim-dung/`, sau này `/story/tam-quoc/`, `/story/tay-du/`): cùng giấy `#f3eee3`, mực `#1c1b19`, đỏ son `#b3332b`. Trang truyện chỉ thêm tranh và phông riêng của nó.
- Chauchaubook (`/chauchaubook`, `/chauchaubook/works`, theme bình chọn Chauchaubook) giữ xanh rêu của nghệ nhân; chỉ khung trang (header, footer) theo hệ này.

### Vòng chọn diện mạo (26/12/2026, làm khi bạn ngủ)

Bạn đã giao việc chọn màu cho Claude. Vòng `concept-seed` của impeccable chạy không có người chọn nên không mở trang chọn; ghi lại đây để bạn đổi được.

- Seed: `seed:7275cda3c069332d`, chế độ Persuade. Bảy hướng tự rút từ thế giới người sưu tầm sách Việt, xếp theo độ gần: (1) kệ sách khoe tủ, (2) trang bản quyền cuối sách, (3) bìa vải và ép nhũ, (4) phiếu đánh số ấn bản giới hạn, (5) mộc bản và triện son, (6) phố sách Đinh Lễ, (7) phiếu thư mục thư viện. Lối mòn đã loại: giấy kem, nâu, chữ có chân kiểu thư viện cổ; và ngược lại, nền đen chữ vàng kiểu "kho báu".
- Máy chọn hướng số 3: **bìa vải và ép nhũ**. Đây cũng là cách đọc thẳng tên "Bìa Cứng"; rủi ro là thành đồ giả da, vân vải. Cách đỡ: không dùng ảnh vân, vải chỉ là mảng màu phẳng, chữ ép nhũ chỉ là màu.
- Sáu hướng thách đấu, đã cân trên hai trục (người xem nhận ra mình, sản phẩm rõ ràng), mỗi hướng để lại một kỷ luật:
  - Cắt dán Merz: loại. Giữ: một hộp chữ dùng hết dải, Literata từ cỡ chú thích tới cỡ màn đầu (trục `opsz` 7→72), không thêm phông thứ ba.
  - Bản khắc mezzotint: loại. Giữ: mảng nền cam kết trọn vẹn; màn đầu và sân khấu là cả mảng vải tím, không phải điểm tím trên nền trắng.
  - Cổng WebGL: loại (nặng trên điện thoại). Giữ: tương phản cỡ, một bìa thật lớn giữa các nhãn nhỏ.
  - Bàn dựng phim: loại. Giữ: trạng thái là dấu, không chỉ là màu (đang xem có dây đánh dấu, đang chọn có khung kín, sắp phát hành có khung nét đứt).
  - Bao giấy rập may: loại. Giữ: thông số là bảng thật, cột thẳng, số dùng `tabular-nums`.
  - Dải lụa nguồn gốc (bảo tàng): ngang ngửa ở trục rõ ràng. Giữ: một đường liền chạy suốt dòng thời gian các phiên bản. Muốn đổi sang hướng này thì chạy lại vòng với seed trên.

## Colors

Mỗi màu một việc; không thêm màu ngoài bảng này (trừ Chauchaubook và tranh của trang truyện).

### Primary / Secondary / Neutral

- **Vải `#2e2257` (cloth):** nền màn đầu, sân khấu kể chuyện, footer. `#3b2d6e` cho mảng nổi trên vải.
- **Ép nhũ `#f6f1e7` (foil):** chữ và nút trên vải. Chữ phụ trên vải dùng `#c9bfe6` (tím nhạt), không dùng xám.
- **Giấy `#f3eee3` (paper):** nền phần đọc. `#faf7f0` cho mặt giấy nổi (bảng thông số, ô tìm), `#e6dcc8` cho đường kẻ, khung xương.
- **Mực `#1c1b19`, mực nhạt `#57524a`:** chữ trên giấy (tương phản 16:1 và 6,7:1).
- **Tím logo `#6f4fc8`:** link, nút chính trên giấy (5:1). Rê chuột, đang bấm: `#4b27aa`. Dòng đang chọn: nền `#e7e0f4`.
- **Đỏ son `#b3332b` (ribbon):** dây đánh dấu chỗ đang đứng (mục lục khúc chuyện, mục menu đang xem), thẻ "Sắp phát hành", chấm "đang mở bình chọn". Không dùng làm nền lớn.

### Named Rules

- **Luật dây đánh dấu:** đỏ son chỉ đánh dấu vị trí và trạng thái, mỗi màn hình chỉ một chỗ đỏ chính.
- **Luật ép nhũ:** chữ trên vải luôn là `foil` hoặc `foil-soft`, không đặt tím logo lên vải.

## Typography

- **Literata** (phông dựng cho sách đọc lâu, có trục cỡ quang học) cho tên sách, tiêu đề, số liệu lớn. **Be Vietnam Pro** cho chữ thường, nút, nhãn. Hai phông đang có, giữ để khỏi tải thêm.
- Nhãn (menu, thẻ phiên bản, mục lục khúc chuyện) in hoa, giãn chữ 0,08em, như menu hiện tại.
- Thang: display 36→72 px, headline 28→44 px, title 20 px, body 16 px (dòng 1,6, tối đa 68 ký tự), label 13 px. Số liệu (năm, giá, số lượng in) dùng `font-variant-numeric: tabular-nums`.

## Layout

- Khung nội dung tối đa 72rem, lề hai bên `clamp(1rem, 4vw, 2.5rem)`.
- Khúc chuyện: máy tính chia hai cột, sân khấu dính bên trái (`position: sticky`), nhịp bên phải; điện thoại sân khấu dính phía trên (cao khoảng 44% màn hình), nhịp trôi bên dưới. Vạch đọc ở 55% chiều cao màn hình.
- Không dùng lưới thẻ bằng nhau có bóng làm khung trang; danh sách dùng đường kẻ và khoảng trắng.

## Elevation & Depth

- Chỉ bìa sách có bóng, vì nó là vật thật: `0 1px 2px rgb(28 27 25 / 18%), 0 14px 28px -10px rgb(28 27 25 / 40%)`.
- Mặt giấy, bảng, menu thả xuống: không bóng hoặc bóng rất nhẹ có độ lệch; ngăn cách bằng đường kẻ `#e6dcc8`.

## Shapes

- Góc gần vuông như bìa sách: bìa 2px, nút và thẻ 4px, bảng nổi 10px. Không bo tròn kiểu viên thuốc.

## Components

- **Header:** nền giấy, logo màu gốc. Máy tính một hàng: Nhà sách ▾ · Sách bộ · Vinh danh · Ôn truyện · Bình chọn · Chauchaubook ▾, nút "Tìm kiếm" (phím `/`). Mục đang xem gạch chân đỏ son, có `aria-current`. Dưới khoảng 1.100 px là ngăn kéo.
- **Nhà sách ▾:** hai nhóm, Nhà Xuất Bản trước, Cty phát hành sau; mỗi cột tối đa 4 tên, thêm tên thì thêm cột.
- **Tìm nhanh:** bảng mở từ nút "Tìm kiếm", tải `data/book.json` lần đầu mở, cuối bảng có "Xem thêm".
- **Footer:** nền vải; logo ép nhũ trắng; link Sách bộ, Vinh danh, Ôn truyện, Bình chọn, Chauchaubook, Giới thiệu; dòng `@BIACUNG.COM 2026`.
- **Màn đầu trang chủ:** mảng vải tím trọn màn, bìa lớn như tranh dán vào lòng bìa, thẻ phiên bản khung ép nhũ, tên sách, tác giả, nút "Xem chi tiết".
- **Khúc chuyện:** `<section data-story>` gồm `data-stage` (các `data-scene`) và `data-step`; mục lục `data-chapter-link` có dây đánh dấu đỏ son.
- **Thẻ phiên bản:** khung viền 1px, chữ nhãn; "Sắp phát hành" khung nét đứt đỏ son.

## Do's and Don'ts

- Làm: dùng lại đúng chữ và format đang có (plan mục 2.5); đổi bố cục, không đổi chữ.
- Làm: hình nào cũng rõ ít nhất 1,2 giây ở cả hai chiều cuộn; giảm chuyển động thì đổi ngay; tắt JS vẫn đọc đủ.
- Đừng: nhãn nhỏ phía trên tiêu đề (eyebrow), số thứ tự khu mục khi thứ tự không mang nghĩa, chữ gradient, kính mờ trang trí, vạch màu một bên hộp.
- Đừng: ảnh vân vải, vân da, viền vàng giả nhũ; vải chỉ là mảng màu phẳng.
- Đừng: dùng emoji hay ký tự Unicode thay biểu tượng; biểu tượng là SVG một nét 1,75px.
