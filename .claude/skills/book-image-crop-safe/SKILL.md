---
name: book-image-crop-safe
description: Nhập và đặt tên ảnh sách theo dự án, kiểm tra kích thước/dung lượng, resize và tối ưu nhẹ khi cần, cập nhật thumbnail/gellery_imgs. Mỗi ảnh nguồn tạo tối đa một file website; giữ bố cục và không tự tạo clone, backup hay biến thể crop.
---

# Đặt tên và tối ưu ảnh sách

Mục tiêu là giảm dung lượng tải và lưu trữ, giữ chất lượng chữ/chi tiết và toàn bộ bố cục. **Một ảnh nguồn → tối đa một file website được tối ưu**; không giữ thêm bản gốc, clone, backup hay biến thể trong assets. Khi tối ưu ảnh đã có, thay nội dung tại cùng đường dẫn để các vị trí tiếp tục dùng chung URL.

**Phạm vi nguồn:** khi người dùng đã cung cấp ảnh, chỉ xử lý tập ảnh đó; không tự tìm/tải thêm ảnh web, ảnh “official”, ảnh cùng bìa/góc chụp hoặc ảnh khác kích thước để bổ sung thumbnail/gallery. Nguồn web có thể dùng đối chiếu metadata mà không nhập ảnh vào website. Nếu ảnh cung cấp không dùng được, báo rõ thay vì tự thêm ảnh. Chỉ tìm ảnh khi chưa có ảnh đầu vào hoặc người dùng yêu cầu bổ sung/tìm ảnh; không tự mở rộng thành gallery.

## Nhập ảnh từ data/_raw

1. Dùng sources và evidence.image_reviews đã có từ book-intake; chỉ chạy `node script/book-intake.js sources` khi chưa làm hoặc nguồn thay đổi. Mở ảnh chưa xem, đọc thông tin và gán đúng edition; raw bị gitignore nên không suy thiếu ảnh từ rg mặc định. Chưa nhận diện được thì giữ nguồn và ghi unresolved.
2. Đặt một tên kebab-case mô tả đúng ảnh, ví dụ `bach-viet-gioi-han-cover.jpeg`. Giữ codec/đuôi đúng. Asset nằm ở `/assets/img/books/<bookId>/`; không tạo bản có prefix bookId để backup.
3. Chọn thumbnail trong tập ảnh được phép xử lý, ưu tiên bìa rõ, đủ nét và đúng bản khi xem ở kích thước card. Một ảnh đầu vào thì chỉ tạo thumbnail, `gellery_imgs: []` với edition mới; không tìm hoặc tạo ảnh thứ hai để có gallery. Với nhiều ảnh đầu vào, gallery chỉ dùng ảnh có nội dung bổ sung, không trùng/gần trùng thumbnail. Khác tên file, URL, kích thước, watermark hoặc cách crop không tự biến một ảnh thành nguồn độc lập cần lưu thêm. Đánh dấu nguồn trùng là reference và ghi lý do; không xuất asset. Khi thay thumbnail bằng ảnh nguyên bản, giữ ảnh thumbnail cũ thể hiện sách sau bảo dưỡng trong gallery nếu chưa có; giữ các ảnh gallery sẵn có. Một ảnh dùng nhiều vị trí thì dùng chung URL.
4. Tạo `data/_raw/image-plan.json` theo mẫu trong [workflow](../book-intake/references/book-intake-workflow.md#image-planjson): mỗi nguồn đúng một entry với source/name/edition_id/role/reason. Không thêm vùng crop. Công cụ chặn cùng ảnh xuất thành hai file, kể cả đã đổi tên nguồn.
5. Chạy `python3 script/book-images.py preview`. File trong previews chỉ là tạm để kiểm tra trước apply, không phải asset thứ hai và được dọn cùng raw. Xem ảnh, đối chiếu bố cục, số pixel và bytes_before/bytes_after trong image-report.json.
6. Đánh giá cả số pixel và dung lượng byte. Giới hạn 1200 × 1600 là trần, không phải kích thước đích hay bằng chứng ảnh đã tối ưu; giữ tỷ lệ/toàn khung, không upscale. Thử nén nhẹ ngay cả khi không cần resize: giữ codec, JPEG/WebP/AVIF quality khoảng 85, PNG lossless. Chỉ chọn kết quả nhẹ hơn và vẫn rõ chữ, nét da/giấy, màu sắc sau khi xem preview; nếu không đạt thì giữ nguồn. Không ép mọi ảnh vào một mức KB hoặc tiếp tục giảm chất lượng chỉ để đạt dung lượng tùy ý. Không tạo thêm asset để so sánh; mọi thử nghiệm chỉ ở raw, đầu ra cuối vẫn một file.
7. Khi preview đạt, chạy `python3 script/book-images.py apply` cho cả sách mới/thêm edition. Helper dùng `data/_raw/book.json`, chỉ ghi asset, nháp và evidence.images; không ghi JSON chính thức. Sau đó điền URL và lưu bằng nút form book-input qua `script/book-form.js`. Sách đã có cần nháp chứa baseline và edition mới trước preview. Giữ nguồn ở raw đến khi xác minh detail thành công; chỉ một asset mỗi nguồn, không clone/backup.
8. Khi book-intake điều phối, xác nhận ảnh cùng bước detail/cleanup của workflow, không chạy check/UI riêng. Chạy độc lập thì kiểm đúng URL ảnh/edition trên detail sau lưu. Ảnh chỉ đọc dữ liệu đánh dấu reference với lý do; unresolved giữ để xử lý tiếp.

Tối ưu một lượt rồi xem preview; chỉ thử lại khi chất lượng/bố cục có vấn đề. Không lặp tinh chỉnh để đạt một mức KB tùy ý.

## Ảnh đã có trên website

Chỉ xử lý ảnh được yêu cầu, giữ nguyên bố cục, so sánh pixel/dung lượng trước và sau. Khi chỉ đổi tên phải cập nhật đúng URL JSON; không tự tạo gallery, backup hoặc crop. Không xử lý lại ảnh đã tối ưu nếu không có lợi ích. Không xóa ảnh của sách khác.

- **Tối ưu hàng loạt khi người dùng yêu cầu:** `python3 script/book-images.py optimize <file|thư mục>... [--report file.json]` áp đúng quy tắc ảnh mới (trần 1200 × 1600, quality 85, giữ codec/ICC, xoay theo EXIF) và ghi đè **tại cùng đường dẫn** chỉ khi file mới nhẹ hơn; không đổi URL nên không sửa JSON. Chạy `--dry-run` trước, xem mẫu ảnh giảm nhiều nhất (chữ, nét da/giấy) rồi mới ghi.
- **Ảnh trùng lặp:** chỉ coi là trùng khi cùng SHA-256 hoặc cùng một ảnh nén lại (so pixel và xem bằng mắt); bìa khác màu/tập, cùng bố cục không phải trùng. Giữ bản nét hơn (nhiều pixel hơn, bằng nhau thì file lớn hơn; bằng nhau nữa thì bản đã được tham chiếu trước/đường dẫn gốc), trỏ mọi vị trí về URL đó (sách khác lưu qua form như mục dưới, chỉ thay URL tại chỗ; series sửa `thumbnail`), xác minh rồi mới xóa bản thừa.
- **Cập nhật ảnh cho edition đã có nhiều ảnh:** khi người dùng yêu cầu cập nhật/nhập thêm ảnh mà edition đã có từ hai ảnh trở lên, xem lại cả bộ cũ lẫn mới rồi lọc, không chỉ nối thêm. Gỡ ảnh cũ đã bị ảnh mới thay thế: file thiết kế/mockup phẳng (áo bọc, bìa trải phẳng) có từ trước ngày phát hành khi đã có ảnh chụp sách thật cùng nội dung, hoặc ảnh cũ cùng góc/nội dung nhưng kém nét hơn. Giữ ảnh cũ còn nội dung riêng (mặt sau, gáy, ruột, phụ kiện). Ghi lý do từng ảnh gỡ vào `evidence.image_reviews`, xóa file theo mục dưới và báo người dùng danh sách đã gỡ.
- **Thay ảnh của edition (xóa ảnh cũ):** `book-images.py apply` chỉ nối ảnh mới vào `gellery_imgs`, không gỡ URL cũ. Trước khi xóa file cũ, kiểm không edition nào khác dùng nó; sau đó gỡ URL cũ khỏi `gellery_imgs`/`thumbnail` trong candidate `book.json` rồi lưu qua form. Sau khi lưu, quét mọi `thumbnail`/`gellery_imgs` local của sách vừa sửa, mỗi URL phải có file tồn tại; `verify` báo `images_ok` không thay thế bước quét này.
- **File dư:** ảnh/CSS/JS không còn được HTML/JS/CSS/JSON nào tham chiếu thì báo danh sách cho người dùng duyệt trước khi xóa.

Báo một tên file đầu ra cho mỗi nguồn, kích thước và dung lượng trước/sau, mức giảm; nếu giữ nguyên thì nêu lý do thực tế về dung lượng/chất lượng, không chỉ vì ảnh nằm trong giới hạn pixel. Chỉ dọn các file tạm hoặc biến thể do chính lượt xử lý tạo ra sau khi URL đúng và UI tải được.

## Chuyển ảnh ngoài (legacy) về local

`thumbnail`/`gellery_imgs` chỉ dùng asset local `/assets/img/books/<bookId>/...`: website resize ảnh qua Cloudflare Image Transformations, chỉ áp dụng cho ảnh cùng domain; link ảnh ngoài (fahasa, hstatic, nxbtre...) tải bản gốc nặng và hỏng khi nguồn xóa. URL ngoài còn trong dữ liệu là lỗi nhập liệu cũ; không thêm domain ngoài vào Cloudflare/JS để né. Khi người dùng yêu cầu chuyển, mỗi lượt một sách qua `data/_raw/`:

1. `node script/book-image-localize.js list` liệt kê sách còn URL ngoài; `prepare <bookId>` tải **đúng URL đang lưu** (không tìm ảnh khác/đẹp hơn), kiểm codec theo magic bytes, ghi baseline, candidate `book.json` (URL ngoài thay **tại chỗ** bằng URL local dự kiến, giữ thứ tự gallery và mọi trường khác; chỉ theo đúng quy ước form tự áp khi nạp như khoảng trắng `size_cm` `20x13` → `20 x 13`, để preview không lệch), `image-plan.json`, `evidence.json` (scope.baseline, `localize` URL → nguồn).
2. Một URL → một asset: URL dùng chung nhiều edition chỉ tạo một file và thay ở mọi vị trí. Tên: `<phần edition ID sau bookId>-cover` cho thumbnail, gallery đặt tên mô tả nội dung sau khi xem (vd. `-gay-sach`, `-bia-sau`), chưa rõ thì `-anh-<vị trí>`; đuôi theo codec thật.
3. Mở từng ảnh nguồn, đối chiếu đúng sách/edition rồi ghi review bằng `review <file.json>` (`{ "<source>": { "observations": "...", "name"?: "..." } }`). Ảnh lỗi/không phải bìa sách đó: dừng sách này, báo người dùng; không tự thay ảnh khác.
4. `python3 script/book-images.py preview` → xem report → `apply` (như ảnh mới: trần 1200 × 1600, quality 85, giữ nguồn nếu nhẹ hơn).
5. Lưu qua form: `node script/book-form.js preview` (`diff` phải `{}`), `save --only detail`, `verify --cleanup`. Lỗi thì giữ raw, báo và dừng.
