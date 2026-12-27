# biacung.com

Website tĩnh giới thiệu sách bìa cứng/limited. Dữ liệu sách ở `data/`, script Node ở `script/`.

## Lệnh thường dùng
- Kiểm thử: `npm test`
- Chạy site + form nhập sách (cùng một server): `npm start`
- Tạo lại dữ liệu sinh tự động (sort index, trang award, sitemap, catalog, thống kê about): `npm run build`
- Trước khi phát hành: `npm run release:check` (= `build` + audit)
- Site chạy trên Cloudflare (Worker `biacung-site`, tên miền `biacung.com`, từ 27/12/2026; GitHub Pages không còn phục vụ tên miền): `npm run build:site` dựng `dist/`, `npm run site:dev` chạy thử, `npm run site:check` kiểm URL. Push lên `main` chưa tự lên site: deploy (chỉ khi được yêu cầu) bằng `npm run site:deploy` từ nhánh `main`. Xem `worker/README.md`
- API bình chọn local (trang `/vote/<poll>`): `npm run vote:dev`; Worker + D1 và cách deploy ở `worker/README.md`
- Ảnh xem trước khi chia sẻ link `/detail`, `/series?id=` (og:image theo sách/series): Worker `biacung-og` (`worker/src/og.js`), deploy `cd worker && npm run deploy:og`, xem `worker/README.md`

## Skills dự án (`.claude/skills/`)
- `/book-intake` — nhập trọn một tựa sách (chỉ chạy khi gọi thủ công).
- `/book-batch-input`, `/book-image-crop-safe` — bước con: lưu form / xử lý ảnh.
- `/book-queue [list] [n | chọn tựa]` — nhập 1-n tựa từ checklist (theo thứ tự hoặc STT/khoảng/handle/từ khóa) qua queue JSON (`script/book-queue.js`).
- Điểm tin sách mới từ fanpage (`/check-book-news`) đã tách sang repo `../news.biacung.com`.
- `/award-data-collector`, `/chauchaubook-input`.
- Tạo hình ảnh bằng mô hình chạy trên máy (tranh thuỷ mạc, `/ink-wash-art`) đã chuyển sang repo dùng chung `../paint.biacung.com`; repo này không giữ model, prompt hay script vẽ. Khi cần tranh: đọc `../paint.biacung.com/.claude/skills/ink-wash-art/SKILL.md`, chạy lệnh từ repo đó (webp xuất về `assets/img/...` của repo này theo `out_dir` trong `projects/<tên>/scenes.json`). Commit hai repo riêng: prompt/script ở paint, webp đã ráp ở đây.
- Đăng sách mới lên fanpage (`/fb-post`) đã tách sang repo `../news.biacung.com`, đổi tên thành `/biacung-fb-post`; skill đó chỉ đọc `data/book` và ảnh của repo này.

## Quy tắc chung
- Trả lời người dùng bằng tiếng Việt.
- Không commit/push/deploy khi chưa được yêu cầu.
- Khi được yêu cầu commit thì luôn push ngay lên remote (cùng nhánh hiện tại), không cần hỏi lại.
- Trước khi báo xong, kiểm lại kết quả tổng thể trên trang thật, không chỉ chỗ vừa sửa:
  - cuộn thật cả hai chiều;
  - xem ở nhiều khổ: điện thoại dọc và ngang, máy tính bảng, ngay hai bên mỗi breakpoint, máy tính nhỏ và lớn;
  - so với các phần cùng loại trên trang (ví dụ một tranh phải cùng cỡ với các bìa ở các mục khác);
  - xem lại các trang khác dùng chung file vừa sửa;
  - thử tắt JS.
  Mở ảnh chụp ra xem bằng mắt, không chỉ đọc số đo. Thấy một lỗi thì tìm hết các lỗi cùng loại rồi mới báo.
- Comment trong source code (`.js`, `.html`, `.css`, `.py`...) viết bằng tiếng Anh đơn giản, dễ hiểu. Chỉ áp dụng cho code mới hoặc đang sửa; không tự dịch comment cũ đã commit. Thông báo cho người dùng, tên test và tài liệu skill (`.md`) giữ tiếng Việt như hiện có.

## Nhập sách

Khi người dùng gọi `/book-intake` để nhập trọn sách mới từ tin phát hành/nội dung tự nhiên và ảnh,
đọc `.claude/skills/book-intake/SKILL.md` và dùng workflow trong
`.claude/skills/book-intake/references/book-intake-workflow.md`. Skill này điều phối `book-batch-input`
và `book-image-crop-safe`; không dừng sau khi chỉ tạo JSON.

Chỉ dùng `book-batch-input` cho yêu cầu riêng về form/lưu dữ liệu đã chuẩn bị;
chỉ dùng `book-image-crop-safe` cho yêu cầu riêng về ảnh. Tôn trọng yêu cầu
chỉ lập nháp hoặc chỉ làm một bước của người dùng.

Thư mục đầu vào/nháp cố định là `data/_raw/`, một tựa sách mỗi lượt. Người dùng
có thể đặt ảnh trực tiếp vào đây trước khi chạy; không yêu cầu thư mục con hay
tên phiên. Sau hoàn tất dọn nội dung, giữ thư mục cho lượt tiếp theo.
`data/_raw/` bị gitignore: bắt đầu bằng `node script/book-intake.js sources`,
mở từng ảnh được liệt kê rồi ghi evidence.image_reviews trước khi lưu.
Không kết luận không có ảnh từ git status hay `rg --files` mặc định;
nếu cần, dùng `rg --files --hidden --no-ignore data/_raw`.
Tra `title_original` theo mục “Tra tên nguyên tác” trong workflow: ưu tiên
trang bản quyền, nguồn tác giả/NXB và thư viện; Goodreads chỉ là nguồn bổ sung,
không bắt buộc truy cập, gặp chặn thì chuyển nguồn. Đối chiếu đúng tác phẩm/tác giả
và tên ở ngôn ngữ gốc, không lấy tựa bản dịch hoặc năm nguyên tác làm dữ liệu edition Việt.
Không đưa nguồn thô/preview vào git,
mỗi ảnh nguồn tạo một file website; giữ bố cục, chỉ resize khi cần, không tự
clone/crop thành nhiều ảnh hoặc tạo backup. Schema chuẩn nằm ở
`data/template/book-detail.json`; nguồn chuẩn tập trung cho keyword Caption/Format
là `.claude/skills/book-intake/references/caption-format.md`. Đọc file này khi nhập/cập nhật các trường đó;
ưu tiên keyword và Memo trong bảng, Format chưa rõ thì hỏi người dùng trước khi lưu.

Workflow/skill xử lý dữ liệu nháp và kiểm tra riêng. Không thêm whitelist,
chuẩn hóa mới hoặc ràng buộc của skill vào form/API nhập liệu đang có.
Cải tiến skill không mặc nhiên cho phép đổi logic ứng dụng.
Không dùng `vocab` để chọn hoặc kiểm tra keyword; tham khảo trực tiếp bảng Caption/Format.

Khi sửa lỗi nhập liệu: cập nhật workflow/skill trước, áp dụng lại qua cơ chế lưu
hiện có rồi xác minh. Không vá thủ công JSON đầu ra để che lỗi quy trình.
Nobel có thể là nhãn kế thừa từ tác giả; giải riêng tác phẩm chỉ gắn đúng sách.
