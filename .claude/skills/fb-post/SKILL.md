---
name: fb-post
description: "Soạn và đăng bài lên fanpage Bìa Cứng qua Meta Graph API: tin phát hành từng tựa (lấy từ data/book), bài tổng hợp lịch phát hành tháng/tuần, bài tự do (kiến thức sưu tầm, so sánh ấn bản, giải thưởng, bình chọn); người dùng chỉ ra lệnh đăng ngay hoặc hẹn giờ, Claude chịu trách nhiệm nội dung, tự kiểm tra rồi đăng; link biacung.com ở bình luận đầu tiên; rà soát số liệu thật hằng tuần. Dùng khi gọi /fb-post [bookId | từ khóa | moi [n] | thang [YYYY-MM] | tuan | note <chủ đề>] [ngay | giờ hẹn]."
disable-model-invocation: true
---

# Đăng bài lên fanpage Bìa Cứng

**Đọc [voice.md](references/voice.md) trước khi viết.** Hai nguyên tắc bất biến:
1. Chân thật, chân thành: chỉ nói điều có căn cứ.
2. Bìa Cứng là cầu nối thông tin giữa đơn vị phát hành và bạn đọc, không bán sách, không có sách để pass, không tham gia giao dịch.

## Phân vai (người dùng chốt 16/12/2026)

- **Người dùng** quyết định *đăng hay không và khi nào*: gọi lệnh kèm `ngay` hoặc giờ hẹn. Lệnh có thời điểm chính là sự đồng ý đăng, không hỏi duyệt lại.
- **Claude** chịu trách nhiệm *nội dung*: chọn edition, viết, chọn ảnh, tự kiểm tra theo voice.md và `preview`, rồi đăng. Sau khi đăng, báo toàn văn kèm link để người dùng theo dõi.
- Lệnh không có thời điểm: soạn nháp, hiện toàn văn và hỏi đúng một câu: đăng ngay hay hẹn giờ nào.

## Cách dùng nhanh

| Gõ | Kết quả |
| --- | --- |
| `/fb-post moi` | Danh sách tựa mới chưa có bài, kèm gợi ý lịch đăng |
| `/fb-post shogun ngay` | Viết và đăng ngay bài về Shōgun |
| `/fb-post shogun 20:00` · `mai 12:00` · `T6 20:00` · `2026-12-20 20:00` | Viết và hẹn giờ đăng (giờ Việt Nam) |
| `/fb-post thang ngay` | Bài lịch phát hành tháng hiện tại |
| `/fb-post note thuật ngữ S100 mai 20:00` | Bài tự do (kiến thức, so sánh, giải thưởng, bình chọn) |
| `/fb-post tuan` | Số liệu tuần + kế hoạch 7 ngày; trả lời `ok` để Claude soạn và hẹn giờ cả kế hoạch |
| `/fb-post shogun` | Chỉ soạn nháp để xem trước, chưa đăng |

Mỗi bài là một nháp `data/_fb-post/<id>.md` (gitignore), có ba loại:

| Loại | Tạo nháp | Id nháp | Nội dung |
| --- | --- | --- | --- |
| `book` | `draft <bookId>` | `<bookId>` | Thông tin ấn bản do script sinh + memo + ảnh edition |
| `roundup` | `roundup <YYYY-MM \| week>` | `roundup-2026-12`, `roundup-week-<ngày>` | Danh sách ấn bản theo tháng/tuần + lời mở đầu + ảnh bìa |
| `note` | `note <slug>` | `note-<slug>` | Claude viết toàn bộ; ảnh tùy chọn (không ảnh thì đăng bài chữ) |

Mẫu bài `book` người dùng đã chốt (11/12/2026, bổ sung dòng hook và nguồn ảnh 16/12/2026):

```
🔔 Ấn Bản Giới Hạn · 333 bản        ← chỉ có khi edition có Caption / đánh số / ≤ 1.000 bản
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
📷 Ảnh: Đông A
```

- Giá ghi theo nghìn kèm 🐳 (`390 🐳`, `1.200 🐳`); thêm `/ bộ` khi giá là của cả bộ.
- Không hashtag, không link trong thân bài. Link nằm ở trường `comment:` và được đăng làm bình luận đầu tiên.
- Dòng `ℹ️ … không có sách để pass.` bắt buộc ở mọi loại bài (script chặn nếu thiếu).

Lệnh chạy từ repo root bằng `node script/fb-post.js`. Cấu hình token ở `.env` (gitignore). Lần đầu hoặc khi `check` báo lỗi token, làm theo [setup](references/setup.md).

## Đầu vào

- `/fb-post <bookId>`: một tựa. Có thể kèm STT/tên edition hoặc `tất cả edition`.
- `/fb-post <từ khóa>`: tìm trong `data/book.json` (`search_text`). Nhiều kết quả thì hỏi người dùng chọn.
- `/fb-post moi [n]`: chạy `pending [n]` (mặc định 10), liệt kê các tựa có edition sắp phát hành hoặc phát hành trong 45 ngày gần đây mà chưa đăng riêng. Hiện danh sách gọn kèm gợi ý lịch (xem voice.md, mục Nhịp đăng). Chỉ đăng những bài người dùng chọn kèm thời điểm.
- `/fb-post thang [YYYY-MM]`: bài lịch phát hành tháng (mặc định tháng hiện tại). Với tháng hiện tại, danh sách gồm cả các edition sắp phát hành chưa có ngày.
- `/fb-post tuan`: lượt rà soát hằng tuần (xem bên dưới). Muốn đăng bài điểm tin tuần thì dùng `roundup week`.
- `/fb-post note <chủ đề>`: bài tự do, ví dụ `note thuật ngữ S100`, `note so sánh Bằng lửa và gươm`, `note Nobel 2026`.
- Thời điểm: `ngay`, hoặc giờ hẹn như `20:00`, `2026-12-12 08:00`, hay cách nói tự nhiên (`mai 12:00`, `T6 20:00`). Claude quy đổi sang `YYYY-MM-DD HH:mm` giờ Việt Nam; giờ hẹn phải cách hiện tại ít nhất 10 phút và không quá 30 ngày.

## Quy trình

1. `node script/fb-post.js check` để xác nhận token, tên page và quyền (`ok: true`). Lỗi hoặc `missing_scopes` khác rỗng thì báo đúng lỗi, dẫn tới [setup](references/setup.md) và dừng. Sau đó chạy `node script/fb-post.js comments` để thêm bình luận link cho các bài hẹn giờ đã lên; báo lại nếu có mục `done`/`waiting`.
2. Tạo nháp theo loại bài:
   - `book`: `draft <bookId> [--edition id1,id2|all]`. Mặc định script chọn edition sắp phát hành hoặc mới phát hành; nếu không có thì lấy bản mới nhất.
   - `roundup`: `roundup <YYYY-MM|week>`.
   - `note`: `note <slug>` (slug tiếng Việt không dấu, ví dụ `thuat-ngu-s100`).

   Đã có nháp thì đọc lại nháp đó; chỉ dùng `--force` khi người dùng muốn tạo lại.
3. Đọc dữ liệu liên quan, mở các ảnh trong nháp (`absolute_path`), rồi sửa file nháp theo [voice.md](references/voice.md):
   - **book:** thay `[MEMO]` bằng memo (xem bên dưới).
     - Có thể lược bớt dòng trùng ý (ví dụ `•` lặp lại số bản đã có ở dòng 🔢) hoặc gộp chi tiết vào dòng chính, nhất là khi bài dài (`warnings` báo trên 2.500 ký tự, hoặc có trên 3 edition).
     - Giữ nguyên các dữ kiện: tên, tác giả, dịch giả, đơn vị phát hành, giá, số bản, ngày phát hành. Dòng 🔔 có thể sửa gọn nhưng chỉ dùng dữ kiện trong JSON.
   - **roundup:** thay `[MEMO]` bằng 1–2 câu mở đầu nói ngay bài có gì, dựa trên con số thật trong danh sách (ví dụ "Tháng 12 có 10 ấn bản đã phát hành, 6 trong số đó là bản giới hạn"). Có thể bỏ những dòng thiếu thông tin. Không thêm tựa ngoài dữ liệu.
   - **note:** thay `[NỘI DUNG]` bằng toàn bộ bài, giữ phần `=====` và dòng cuối. Mọi dữ kiện phải có nguồn: `data/book`, `data/awards`, `data/vote`, bảng Caption/Format. Thêm ảnh vào `images:` (đường dẫn `/assets/img/...` có sẵn) nếu phù hợp. Thêm `comment:` là link biacung.com tương ứng (trang chi tiết, `/series?id=`, trang giải thưởng, `/vote/<poll>`) nếu có.
   - Không thêm dữ kiện không có căn cứ. Giữ dòng `=====`, câu “không có sách để pass” và dòng `📷 Ảnh:` (sửa nếu ảnh không phải của đơn vị phát hành).
   - Có thể bỏ bớt hoặc đổi thứ tự ảnh trong `images:`; ảnh đầu tiên là ảnh lớn của bài. Tối đa 10 ảnh.
4. `node script/fb-post.js preview <id> [--at "..."]`:
   - `problems` phải rỗng. Script chặn: thiếu nội dung, thiếu ảnh (trừ `note`), thiếu dòng cuối, từ ngữ mua bán/pass, hối thúc mua, xin tương tác kiểu mồi, link trong thân bài.
   - `warnings` (từ cường điệu, hashtag, bài dài, bài khác đăng cách dưới 3 giờ) thì sửa hoặc nêu rõ cho người dùng.
5. **Lệnh có thời điểm:** sau khi `problems` rỗng và Claude đã tự sửa `warnings` về nội dung, đăng luôn, không hỏi duyệt lại.
   - Giờ người dùng chọn sát bài khác dưới 3 giờ: vẫn đăng đúng giờ đã chọn và nhắc lại trong báo cáo.
   - **Dừng lại hỏi** chỉ khi: tựa/bài đã từng đăng (cần `--force`); dữ liệu có vẻ sai hoặc thiếu đến mức bài không đủ thông tin; buộc phải đoán dữ kiện để viết; lỗi token/API.

   **Lệnh không có thời điểm:** hiện toàn văn bài, bình luận link, danh sách ảnh; hỏi “Đăng ngay hay hẹn giờ nào?”. Người dùng sửa nội dung thì cập nhật nháp, chạy lại `preview`.
6. Đăng: `node script/fb-post.js publish <id> [--at "YYYY-MM-DD HH:mm"]`.
   - Muốn kiểm tra trước khi gửi thì dùng `--dry-run` (không gọi API).
   - Không dùng `--force` để đăng lại nếu người dùng chưa yêu cầu.
   - Script chặn cả khi tựa đã từng đăng dưới id edition khác (id đổi khi cập nhật giá/năm), hoặc id roundup/note đã đăng; `pending` đánh dấu `posted_before`. Gặp trường hợp này thì nêu ngày và link bài cũ, hỏi người dùng có phải tin mới không trước khi dùng `--force`.
   - Bài roundup không tính là đã đăng riêng cho từng tựa.
7. Báo kết quả: toàn văn bài đã đăng, `permalink` (bài hẹn giờ có thể chưa có link), giờ đăng/hẹn và bình luận link.
   - Người dùng muốn gỡ hoặc sửa bài đã lên: hướng dẫn làm trên Facebook (skill không xóa/sửa bài qua API).
   - Đăng ngay thì bình luận link được thêm luôn (`comment_id`).
   - Bài hẹn giờ giữ `comment_pending` và được bình luận khi chạy `comments` sau giờ đăng (lần gọi `/fb-post` kế tiếp tự chạy).
   - Có `comment_error` thì báo lỗi; bài vẫn đã đăng, chạy lại `comments` sau khi sửa quyền.
   - Script đã ghi `data/fb-post-log.json`. Nhắc người dùng file này cần commit cùng dữ liệu để lần sau không đăng trùng. Không tự commit.

## Memo (bài `book`)

- Đặt sau `💬 `, không ghi nhãn “Memo:”. Viết 2–4 câu tiếng Việt, giọng thân thiện và trung lập, như người sưu tầm chia sẻ thông tin.
- Nêu điểm đáng chú ý *có căn cứ*:
  - Từ dữ liệu: ấn bản giới hạn, số bản, đánh số, chất liệu bìa, hộp, quà tặng, giải thưởng, tủ sách, lần đầu xuất bản/tái bản nếu `detail` ghi.
  - Từ ảnh: chỉ những gì nhìn thấy rõ, như màu bìa, áo ôm, họa tiết.
  - Kiến thức phổ biến, chắc chắn về tác giả hoặc tác phẩm, ví dụ năm xuất bản nguyên tác hay vị trí trong văn học. Không chắc thì bỏ.
  - Nếu tựa đã có ấn bản khác trong `data/book`, có thể nhắc ngắn (ví dụ "đây là ấn bản thứ ba của tác phẩm tại Việt Nam") khi đếm được chính xác.
- Khoảng 1/3 số bài có thể kết bằng một câu hỏi thật, đúng chủ đề (xem voice.md). Không xin comment, react, tag hay share.
- Không bịa con số, ngày hay đánh giá chất lượng in/dịch chưa ai kiểm chứng. Không kêu gọi mua, đặt trước, inbox; không nhận giữ hay pass sách.
- Không lặp lại nguyên văn các dòng thông tin phía trên.

## Rà soát hằng tuần (`/fb-post tuan`)

1. `node script/fb-post.js check`, rồi `node script/fb-post.js stats`. Lệnh `stats`:
   - Lấy reaction, bình luận của người đọc (đã trừ bình luận link của page) và lượt chia sẻ của mọi bài đã lên. Có quyền `read_insights` thì lấy thêm lượt xem.
   - Ghi số người theo dõi theo ngày vào `data/fb-post-stats.json`.
2. Báo cáo ngắn cho người dùng:
   - Người theo dõi: hiện tại, thay đổi 7 ngày.
   - Top/bottom bài theo `interactions`, ưu tiên share và bình luận.
   - So sánh `by_kind`, `by_hour`, `by_weekday`.
   - Nhận xét điểm chung của bài tốt. Số bài còn ít thì chỉ nói "xu hướng", không kết luận chắc.
   - Có `views` báo thiếu quyền thì nhắc mục `read_insights` trong setup một lần, không lặp lại mỗi tuần.
3. Đề xuất kế hoạch 7 ngày tới (3–5 bài) dạng bảng: Ngày | Giờ | Loại | Nội dung | Vì sao.
   - Nguồn: `pending`, đầu tháng thì `roundup`, ý tưởng `note` trong voice.md, dịp giải thưởng.
   - Khung giờ dựa trên số liệu nếu đủ.
   - Người dùng trả lời `ok` (hoặc sửa vài dòng rồi `ok`) là kích hoạt cả kế hoạch: Claude soạn từng bài theo quy trình trên và hẹn giờ đúng bảng. Bài nào gặp trường hợp “dừng lại hỏi” thì bỏ qua bài đó, hẹn các bài còn lại và báo riêng.
   - Báo lại danh sách bài đã hẹn: giờ, tựa, toàn văn từng bài.
4. Nhắc commit `data/fb-post-stats.json` cùng log. Không tự commit.

## Giới hạn

- Chỉ đăng lên page cấu hình trong `.env`. Ngoài bình luận link dưới bài của chính page, không like, bình luận, chia sẻ hay nhắn tin. Không trả lời bình luận của người đọc thay người dùng.
- Không in token ra màn hình, không ghi token vào file nào khác ngoài `.env`.
- Lỗi Graph API thì báo nguyên thông điệp lỗi và mã lỗi, giữ nháp và dừng. Không chuyển sang đăng bằng Chrome MCP. Nếu ảnh đã tải lên mà bài chưa tạo được, các ảnh chưa công khai đó không hiện trên page.
- Không sửa `data/book/*.json` từ skill này. Thấy dữ liệu sai thì báo người dùng để sửa qua `/book-intake` hoặc form, rồi `draft --force` lại.
- Không áp dụng các mẹo tăng trưởng trái với voice.md: chuỗi bình luận tự viết, phễu inbox, "comment từ khóa nhận quà", đăng dày để đủ số bài.
