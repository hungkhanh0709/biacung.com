# Soát thiết kế theo impeccable và ui-ux-pro-max

Ngày 24/12/2026. Đối tượng: bộ kế hoạch `plan.md`, `pages.md`, `content/xa-dieu.md`, `art-list.md` và trang POC `/kim-dung/`.

Cách soát: một người soát, đọc thẳng tài liệu của hai skill. Không chạy được bộ dò tự động của impeccable (launcher không có quyền thực thi), không tách hai lượt soát độc lập như skill yêu cầu. Kết luận dưới đây là đánh giá thiết kế, chưa có số đo tự động.

## Kết luận

Bộ kế hoạch **chưa** được làm theo hai triết lý này. Nó là kế hoạch sản xuất (bao nhiêu trang, bao nhiêu hình, chạy script gì), chưa phải kế hoạch thiết kế. Thiếu phần quyết định quan trọng nhất: trang này cho ai, họ tới trong hoàn cảnh nào, và một ý tưởng nào khiến trang này không thể là trang của ai khác.

## Phát hiện

| # | Mức | Vấn đề | Theo | Sửa |
|---|---|---|---|---|
| F1 | P0 | Không có PRODUCT.md, không hỏi mục đích, người dùng, thước đo thành công trước khi lập kế hoạch. Trang Kim Dung nằm trên biacung.com, trang sách bìa cứng, nhưng kế hoạch chỉ nhắc sách ở dòng cuối trang | impeccable: init → shape trước new-work | Viết PRODUCT.md (biacung.com và trang Kim Dung): người tới, việc của trang, thành công là gì, mối nối với sách bìa cứng |
| F2 | P0 | Không có luận đề (thesis) và tầm nhìn màn hình đầu. "Phép thử trí nhớ": ai rời trang sau một màn hình sẽ kể lại "kiếm khách đứng trên vách đá, mặt trời đỏ". Đó chính là hình mặc định của mọi thứ "võ hiệp", ai cũng làm được | impeccable: first viewport is a thesis; liệt kê lối mòn của thể loại, loại nó ra | Chọn một cơ chế riêng của vũ trụ Kim Dung làm màn hình đầu (xem mục Hướng đi) |
| F3 | P1 | Bảng màu và font rơi đúng cụm mặc định mà impeccable cảnh báo: nền kem, chữ có chân tương phản cao, điểm nhấn đỏ. Giấy, mực, son là chất liệu thật của thuỷ mạc nên được giữ (anh/chị đã chốt). Nhưng font tiêu đề đề xuất (Noto Serif Display, dự phòng Cormorant) là chọn theo thói quen, chưa lấy từ thế giới của đề tài | impeccable: chọn font như đồ vật trong thế giới đề tài; Cormorant nằm trong danh sách mặc định cần lý do | Tìm chữ từ văn hoá đọc Kim Dung ở Việt Nam: bìa truyện chưởng Sài Gòn thập niên 60–70 với chữ tựa vẽ tay, chữ khắc mộc bản, chữ trên phim, tập TVB. Rồi mới chọn font gần nhất |
| F4 | P1 | Màn "Vũ trụ gồm những gì" là 5 ô số liệu kèm biểu tượng: khuôn mẫu chung của mọi trang giới thiệu, tuyên bố bằng con số thay vì cho thấy | impeccable: prove, don't claim | Cho thấy vũ trụ như một vật thể: người xem thấy 15 bộ nằm trên một mặt phẳng, các sợi nối hiện ra khi cuộn. Con số chỉ là chú thích |
| F5 | P1 | Bộ "9 chiêu cuộn" là một danh mục hiệu ứng, chưa có một tương tác đặc trưng. Impeccable yêu cầu chuyển động là chất liệu, dàn dựng một lần, không rải hiệu ứng | impeccable: signature interaction, motion grammar | Chọn đúng một ngữ pháp chuyển động gắn với vật thật của thuỷ mạc (ví dụ: mở cuộn tranh, thấm mực, đóng ấn), các chiêu khác phục vụ nó hoặc bỏ |
| F6 | P1 | Kế hoạch coi trang cổng là lối vào chính. Thực tế người đọc biacung.com tới từ link chia sẻ trên Facebook, bằng điện thoại, và thường rơi thẳng vào một trang bộ hoặc một nhân vật | impeccable: người tới, hoàn cảnh thật; ui-ux-pro-max: deep-linking | Thiết kế trang bộ truyện và hồ sơ như cửa vào độc lập: màn đầu tự giải thích "đây là đâu trong vũ trụ", có đường về bức tranh lớn |
| F7 | P1 | Trên điện thoại, kế hoạch dùng nhiều cử chỉ ngang: cuộn tranh dòng thời gian trôi ngang, hàng chân dung kéo ngang. Dễ đá nhau với cuộn dọc và cử chỉ quay lại của hệ điều hành | ui-ux-pro-max: gesture-conflicts, horizontal-scroll, scroll-behavior | Trên điện thoại chỉ cuộn dọc; dòng thời gian dựng dọc; chân dung xếp lưới hoặc lần lượt theo cuộn |
| F8 | P1 | Trang trải nghiệm cuộn dài không có lối tắt cho người vội: không có "bỏ qua phần kể, tới thông tin", không lưu vị trí khi bấm sang trang khác rồi quay lại | ui-ux-pro-max: immersive pattern cần skip; state-preservation, back-behavior | Mỗi trang có lối tắt tới mục lục màn; quay lại thì về đúng chỗ; mỗi phân đoạn có neo URL để chia sẻ |
| F9 | P2 | Chỉ đỏ quan hệ, ấn son nhỏ, chấm trên bản đồ là mục tiêu bấm mảnh, khó chạm bằng ngón tay | ui-ux-pro-max: touch-target-size 44 px, no-precision-required | Vùng bấm tối thiểu 44 px quanh mọi chỉ, ấn, chấm; trên điện thoại bấm vào tên, không bấm vào sợi chỉ |
| F10 | P2 | Đỏ son `#b3332b` trên giấy đậm `#e4dac5` chỉ đạt 4,42:1, dưới 4,5:1 cho chữ nhỏ. Chữ đặt trên tranh dựa vào lớp giấy mờ, chưa đo từng cảnh | ui-ux-pro-max: color-contrast | Không dùng đỏ son cho chữ nhỏ trên giấy đậm; đo tương phản chữ trên từng tranh nền ở cả hai khung |
| F11 | P2 | 469 trang hồ sơ sinh tự động, phần lớn không có hình, chữ chép từ thẻ: trang mỏng, khó giữ chất lượng, khác hẳn trải nghiệm các tầng trên | impeccable: mỗi mặt phải có chủ đích; mode Read cần cấu trúc rõ | Hồ sơ là mode Read: thiết kế như một trang tra cứu tốt (một mẫu, ít chuyển động), hoặc thu hẹp về nhân vật, vật nổi bật |
| F12 | P2 | Tranh lớn, nhiều; kế hoạch có ngân sách nhưng chưa có bản nhẹ cho mạng chậm, chưa giữ chỗ cho ảnh nạp lười | ui-ux-pro-max: network-fallback, image-dimension, content-jumping | Mỗi ảnh có `width`, `height`; ảnh nhỏ cho mạng chậm qua `srcset`; đo CLS |

Điểm làm được:

- Chất liệu tranh đã có tiếng nói riêng và đúng đề tài; quy trình vẽ có kiểm chứng, sửa lỗi thật (Dương Quá cụt tay).
- Nội dung dựa trên thẻ nguồn, đã soát dữ kiện; có quy tắc chữ, quy tắc tiết lộ kết cục.
- Có tính tới giảm chuyển động, chữ thay hình, ngân sách tải.

## Cần làm lại, theo đúng trình tự của impeccable

1. **PRODUCT.md** (`init`): biacung.com là gì, trang Kim Dung phục vụ ai, vì sao, đo thành công bằng gì.
2. **Định hình** (`shape`): mode của từng loại trang (trang cổng, trang bộ: Experience; hồ sơ, mục lục: Read), người tới và hoàn cảnh, việc chính, nội dung thật và các trạng thái.
3. **Thế giới hình ảnh** (`new-work`): giữ thuỷ mạc làm chất liệu đã chốt; từ văn hoá Kim Dung ở Việt Nam liệt kê 7 vật, nơi, nghi thức người đọc thuộc lòng; dựng thành các hướng đi hoàn chỉnh; chọn một. Viết "hợp đồng hướng đi" sáu khối: luận đề, thế giới riêng, câu chuyện, màn hình đầu, hình thức, hoàn thiện.
4. **Sửa lại** `plan.md`, `pages.md`, `art-list.md` theo hướng đã chọn. Nội dung mẫu Xạ điêu giữ phần dữ kiện, viết lại phần dàn dựng.
5. Khi dựng trang thí điểm: chụp màn hình đầu ở máy tính và điện thoại, chạy phần soát hoàn thiện của impeccable, rồi viết `DESIGN.md`.

## Tình trạng xử lý (24/12/2026)

| # | Tình trạng |
|---|---|
| F1 | Xong: có `PRODUCT.md`, đã hỏi mục đích, người xem, điều làm trang hỏng |
| F2 | Xong ở mức hướng đi: đã chọn Cuộn tranh tay qua trang so sánh của impeccable. Hợp đồng hướng đi ở `.impeccable/surfaces/kim-dung-index-html.md` |
| F3 | Màu: thêm lụa bồi, gỗ trục, dây chàm (pages.md, mục 5). Font: còn mở, thử ở giai đoạn 0 |
| F4 | Xong trên giấy: bỏ 5 ô số liệu |
| F5 | Xong trên giấy: một ngữ pháp chuyển động (mở cuộn, mực thấm, đóng triện, phóng vào lá tranh) |
| F6 | Xong trên giấy: mỗi trang con có lá định vị, đường về cổng, ảnh chia sẻ riêng |
| F7 | Xong trên giấy: chỉ cuộn dọc; cuộn tranh ghim, dịch theo cuộn dọc |
| F8 | Xong trên giấy: lối bỏ qua, giữ vị trí bằng neo URL |
| F9 | Ghi vào quy tắc (plan.md, mục 6); kiểm khi dựng |
| F10 | Xong trên giấy: thêm `--cinnabar-text` `#9e2a22` (5,50:1) cho chữ đỏ nhỏ |
| F11 | Xong trên giấy: bỏ 469 trang hồ sơ, chỉ còn khoảng 80 trang nhân vật có chân dung và một trang tra cứu |
| F12 | Ghi vào quy tắc (plan.md, mục 6); đo CLS khi dựng |

"Xong trên giấy" nghĩa là đã sửa trong kế hoạch, chưa dựng. Cổng 4 của từng giai đoạn sẽ kiểm trên trang thật.

Cập nhật cùng ngày: hướng nhiều trang và cuộn tranh tay đã bỏ. Trang được gói lại thành một trang `/kim-dung/` kể bằng cuộn, có thanh kiếm chỉ năm; xem [plan.md](plan.md). Các mục F3, F5, F6, F11 ở bảng trên không còn áp dụng.
