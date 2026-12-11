---
name: fb-post
description: "Soạn và đăng bài giới thiệu sách mới phát hành lên fanpage Bìa Cứng qua Meta Graph API: lấy thông tin chính từ data/book, Claude viết memo, người dùng duyệt rồi mới đăng (có thể hẹn giờ); link biacung.com đăng ở bình luận đầu tiên. Dùng khi gọi /fb-post [bookId | từ khóa | moi [n]]."
disable-model-invocation: true
---

# Đăng sách mới lên fanpage

Bìa Cứng chỉ đăng **thông tin phát hành**, không bán hay pass sách. Mỗi bài gồm phần thông tin do script sinh từ `data/book/<id>.json`, một memo ngắn do Claude viết và ảnh của edition. Link trang chi tiết **không** nằm trong bài: script đăng nó làm bình luận đầu tiên (trường `comment:` trong nháp).

Mẫu bài người dùng đã chốt (11/12/2026):

```
📚 BẰNG LỬA VÀ GƯƠM - Ogniem i mieczem
✍️ Tác giả: Henryk Sienkiewicz
🖋 Nguyễn Hữu Dũng dịch

🔹 Bìa mềm – bộ 2 tập
🏢 Đông A × NXB Dân Trí
📏 960 trang (tập 1: 492 · tập 2: 468) · 16 x 24 cm
💰 Bìa: 390 🐳 / bộ
🗓 Sắp phát hành

💬 <memo, không ghi nhãn "Memo:">

=====
ℹ️ Bìa Cứng chỉ tổng hợp thông tin phát hành, không có sách để pass.
```

- Giá ghi theo nghìn kèm 🐳 (`390 🐳`, `1.200 🐳`); thêm `/ bộ` khi giá là của cả bộ.
- Không hashtag, không link trong thân bài.

Lệnh chạy từ repo root bằng `node script/fb-post.js`. Cấu hình token ở `.env` (gitignore). Lần đầu hoặc khi `check` báo lỗi token, làm theo [setup](references/setup.md).

## Đầu vào

- `/fb-post <bookId>`: một tựa. Có thể kèm STT/tên edition hoặc `tất cả edition`.
- `/fb-post <từ khóa>`: tìm trong `data/book.json` (`search_text`). Nhiều kết quả thì hỏi người dùng chọn.
- `/fb-post moi [n]`: chạy `pending [n]` (mặc định 10). Danh sách gồm các tựa có edition sắp phát hành hoặc phát hành trong 45 ngày gần đây mà chưa có trong `data/fb-post-log.json`. Hiện danh sách gọn để người dùng chọn tựa cần đăng; không tự đăng hàng loạt.
- Có thể kèm giờ hẹn, ví dụ `20:00` hoặc `2026-12-12 08:00` (giờ Việt Nam).

## Quy trình

1. `node script/fb-post.js check` để xác nhận token, tên page và quyền (`ok: true`). Lỗi hoặc `missing_scopes` khác rỗng thì báo đúng lỗi, dẫn tới [setup](references/setup.md) và dừng. Sau đó chạy `node script/fb-post.js comments` để bổ sung bình luận link cho các bài hẹn giờ đã lên; báo lại nếu có mục `done`/`waiting`.
2. `node script/fb-post.js draft <bookId> [--edition id1,id2|all]`. Mặc định script chọn edition sắp phát hành hoặc mới phát hành; nếu không có thì lấy bản mới nhất. Đã có nháp thì đọc lại nháp đó, chỉ dùng `--force` khi người dùng muốn tạo lại.
3. Đọc file JSON của sách và mở các ảnh trong nháp (`absolute_path`) để hiểu ấn bản. Sau đó sửa file nháp `data/_fb-post/<bookId>.md`:
   - Thay `[MEMO]` bằng memo (xem bên dưới).
   - Có thể lược bớt dòng trùng ý (ví dụ `•` lặp lại số bản đã có ở dòng 🔢) hoặc gộp chi tiết vào dòng chính (ví dụ số trang từng tập vào dòng 📏, “bộ 2 tập” vào dòng 🔹), nhất là khi bài dài (khoảng trên 1.500 ký tự hoặc trên 3 edition). Giữ nguyên các dữ kiện: tên, tác giả, dịch giả, đơn vị phát hành, giá, số bản, ngày phát hành.
   - Không thêm dữ kiện không có trong JSON. Giữ dòng `=====` và câu “không có sách để pass”; giữ trường `comment:` (link) trừ khi người dùng bảo bỏ.
   - Có thể bỏ bớt hoặc đổi thứ tự ảnh trong `images:`; ảnh đầu tiên là ảnh lớn của bài. Tối đa 10 ảnh.
4. `node script/fb-post.js preview <bookId>`. `problems` phải rỗng.
5. **Trình bày cho người dùng duyệt:** toàn văn bài đăng, bình luận link, danh sách ảnh và giờ đăng (ngay hoặc hẹn giờ). Hỏi rõ: “Đăng bài này lên fanpage <tên page> <ngay / lúc ...>?” Người dùng sửa thì cập nhật nháp, chạy lại `preview` và hỏi lại.
6. Chỉ sau khi người dùng đồng ý rõ ràng trong lượt đó: `node script/fb-post.js publish <bookId> [--at "YYYY-MM-DD HH:mm"]`. Muốn kiểm tra trước khi gửi thì dùng `--dry-run` (không gọi API). Không dùng `--force` để đăng lại nếu người dùng chưa yêu cầu. Script chặn cả khi tựa đã từng đăng dưới id edition khác (id đổi khi cập nhật giá/năm); `pending` đánh dấu `posted_before`. Gặp trường hợp này thì nêu ngày và link bài cũ, hỏi người dùng có phải tin/edition mới không trước khi dùng `--force`.
7. Báo kết quả: `post_id`, `permalink` (bài hẹn giờ có thể chưa có link), giờ hẹn và bình luận. Đăng ngay thì bình luận link được thêm luôn (`comment_id`); bài hẹn giờ giữ `comment_pending` và được bình luận khi chạy `comments` sau giờ đăng (lần gọi `/fb-post` kế tiếp tự chạy). Có `comment_error` thì báo lỗi; bài vẫn đã đăng, chạy lại `comments` sau khi sửa quyền. Script đã ghi `data/fb-post-log.json`; nhắc người dùng file này cần commit cùng dữ liệu để lần sau không đăng trùng. Không tự commit.

## Memo

- Đặt sau `💬 `, không ghi nhãn “Memo:”. Viết 2–4 câu tiếng Việt, giọng thân thiện và trung lập, như người sưu tầm chia sẻ thông tin.
- Nêu điểm đáng chú ý *có căn cứ*:
  - Từ dữ liệu: ấn bản giới hạn, số bản, đánh số, chất liệu bìa, hộp, quà tặng, giải thưởng, tủ sách, lần đầu xuất bản/tái bản nếu `detail` ghi.
  - Từ ảnh: chỉ những gì nhìn thấy rõ, như màu bìa, áo ôm, họa tiết.
  - Kiến thức phổ biến, chắc chắn về tác giả hoặc tác phẩm, ví dụ năm xuất bản nguyên tác hay vị trí trong văn học. Không chắc thì bỏ.
- Không bịa con số, ngày hay đánh giá chất lượng in/dịch chưa ai kiểm chứng. Không kêu gọi mua, đặt trước, inbox; không nhận giữ hay pass sách.
- Không lặp lại nguyên văn các dòng thông tin phía trên.

## Giới hạn

- Chỉ đăng lên page cấu hình trong `.env`. Ngoài bình luận link dưới bài của chính page, không like, bình luận, chia sẻ hay nhắn tin.
- Không in token ra màn hình, không ghi token vào file nào khác ngoài `.env`.
- Lỗi Graph API thì báo nguyên thông điệp lỗi và mã lỗi, giữ nháp và dừng. Không chuyển sang đăng bằng Chrome MCP. Nếu ảnh đã tải lên mà bài chưa tạo được, các ảnh chưa công khai đó không hiện trên page.
- Không sửa `data/book/*.json` từ skill này. Thấy dữ liệu sai thì báo người dùng để sửa qua `/book-intake` hoặc form, rồi `draft --force` lại.
