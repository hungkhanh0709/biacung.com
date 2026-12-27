# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **biacung.com nói chung:** người sưu tầm sách bìa cứng, sách bộ, ấn bản đẹp ở Việt Nam (theo trang Giới thiệu). Nhiều người tới từ fanpage Facebook "sách bìa cứng" và TikTok.
- **Trang Kiếm hiệp Kim Dung (`/story/kim-dung/`):** người xem chính là **người chưa đọc Kim Dung**. Họ nghe danh, có thể đã thấy phim, nhưng chưa biết Kim Dung viết những bộ nào, các bộ nối nhau ra sao, và nên bắt đầu từ bộ nào. Họ tới qua link được chia sẻ, phần lớn trên điện thoại. (Đã xác nhận ngày 24/12/2026.)

## Product Purpose

biacung.com giới thiệu sách bìa cứng, sách bộ và những ấn bản đẹp: thông tin ấn bản, bộ sách, nhà phát hành, giải thưởng, bình chọn.

Trang Kim Dung là **nội dung để chia sẻ**: một trang đủ hay để fanpage, TikTok và người xem tự chia sẻ, kéo người mới về biacung.com. Thành công là lượt chia sẻ và người mới vào site; người xem hiểu được vũ trụ Kim Dung và muốn đọc một bộ. (Đã xác nhận ngày 24/12/2026.)

## Positioning

Một website cá nhân, làm lúc rảnh, do người mê sách làm cho người mê sách ("Nhặt từng bìa, trọn từng bộ!"). Trang Kim Dung là trang tiếng Việt kể 15 bộ kiếm hiệp Kim Dung bằng tranh thuỷ mạc vẽ riêng, dựa trên kho tri thức tự soạn từ nhiều nguồn.

## Operating Context

- Người xem bấm link chia sẻ trên Facebook, TikTok, thường bằng điện thoại, mạng di động; ảnh xem trước khi chia sẻ (og:image) là ấn tượng đầu tiên.
- Dữ kiện Kim Dung nằm ở kho tri thức `../knowledge.biacung.com/kim-dung/` (15 bộ, 311 nhân vật, 77 võ công, 32 binh khí, bảo vật, 49 môn phái), viết theo bản tu đính.

## Capabilities and Constraints

- Site tĩnh chạy trên Cloudflare Worker `biacung-site` (từ 27/12/2026, trước đó là GitHub Pages); script Node trong `script/`; không framework.
- Tranh vẽ bằng mô hình ảnh chạy trên máy (mflux, Z-Image-Turbo), theo skill `ink-wash-art` ở repo dùng chung `../paint.biacung.com`.
- Nguyên tác và bản dịch còn bản quyền: không chép nguyên văn truyện; chữ từ Wikipedia, Fandom theo CC BY-SA, phải ghi nguồn.
- Đã chốt (24/12/2026): trang Kim Dung không giới thiệu hay dẫn tới bán sách; chỉ kể truyện.

## Brand Commitments

- Tên: Bìa Cứng, biacung.com. Khẩu hiệu: "Nhặt từng bìa, trọn từng bộ!".
- Giọng: thân, tự nhiên, của một người mê sách (trang Giới thiệu tự gọi "(chúng) tôi", "ổng").
- Trang Kim Dung dùng tranh thuỷ mạc (mực trên giấy dó). Phong cách này đã chốt ngày 24/12/2026.

## Evidence on Hand

- Kho tri thức Kim Dung (đường dẫn trên), `data/kim-dung/cards.json` (469 thẻ).
- 14 tranh cảnh, 8 tranh binh khí thuỷ mạc trong `assets/img/kim-dung/`; ảnh thử chân dung, phân đoạn trong `../paint.biacung.com/.cache/kim-dung-ink/trial-20261224/` (chưa commit).
- Không có số liệu lượt xem, lượt chia sẻ, lời nhận xét của người đọc: không bịa.

## Product Principles

1. **Viết cho người chưa đọc.** Mọi màn hình phải hiểu được mà không cần biết trước tên người, tên bộ.
2. **Gợi tò mò, không lộ kết cục.** Kể tới chỗ người xem muốn đọc tiếp; ai chết, ai cưới ai, ai là hung thủ thì không nói.
3. **Đáng chia sẻ từ một màn hình.** Mỗi trang, mỗi phần có một hình và một câu đủ để người ta chụp lại hay gửi link; link nào cũng mở ra đúng chỗ.
4. **Văn chương, không phải phim hay game; câu chuyện, không phải wiki.** Ít chữ, không bảng tra cứu dày đặc, không hiệu ứng kiểu trailer.
5. **Nhẹ trên điện thoại.** Mạng di động, máy tầm trung là chuẩn để đo.

## Accessibility & Inclusion

- Tôn trọng giảm chuyển động; chữ thay cho hình; tương phản chữ tối thiểu 4,5:1; vùng chạm tối thiểu 44 px.
