---
name: check-book-new
description: "Điểm tin sách mới từ danh sách fanpage công ty phát hành qua Apify (server apify-fb, actor facebook-posts-scraper): lấy bài từ mốc lần kiểm tra trước, bỏ bài marketing, lưu lịch sử liên kết theo ngày/tháng trong booknew/. Dùng khi gọi /check-book-new hoặc yêu cầu kiểm tra tin sách mới trên các fanpage đã lưu; không dùng cho bước nhập sách vào website."
---

# Check Book New

Điểm tin phát hành sách từ fanpage. Apify lấy bài; `script/book-news.js` lo mốc thời gian, chống trùng, lịch sử, chi phí và báo cáo. Claude chỉ đọc bản tóm tắt ngắn rồi chọn tin.

## Tham số

- `/check-book-new`: các trang có `Tự động` = `có` trong [fanpages.md](fanpages.md) (nguồn danh sách duy nhất, giữ thứ tự trong báo cáo).
- `/check-book-new <tên trang>[, <tên trang>…]`: chỉ các trang được nêu, kể cả trang `không`.
- `/check-book-new all`: mọi trang.
- Người dùng chỉ định ngày: thêm `--since YYYY-MM-DD` vào `plan`. Mốc đã lưu không bị lùi lại.
- Mục đích là ghi chú tin phát hành; không kiểm tra hay nhập sách vào website. Tựa đã có trên website vẫn có thể có tin tái bản/edition mới.

## Quy trình

1. **Plan:** `node script/book-news.js plan [tên trang, … | all] [--since YYYY-MM-DD]`
   - In mỗi lô hai dòng: tên trang và input JSON cho actor.
   - Mốc mỗi trang = lần kiểm tra trước lùi 10 phút (không cắt cứng 00:00, nên không sót bài tối hôm trước). Trang chưa có mốc bắt đầu từ 00:00 hôm nay; lùi tối đa 7 ngày.
   - In “Hoãn…” cho trang ít bài: với danh sách mặc định, trang chưa tới 1 bài mới dự kiến từ mốc (theo tốc độ đăng đo được ~14 ngày gần nhất) được để lượt sau, chậm nhất 24 giờ sau mốc vẫn kiểm tra. Gọi tên trang, `all`, `--since` hoặc `--force` thì không hoãn.
   - In “Bỏ qua…” khi mọi trang vừa kiểm tra dưới 60 phút hoặc đều đang hoãn: báo người dùng và dừng. Chỉ dùng `--force` khi người dùng yêu cầu.
   - Báo lỗi “Còn kết quả ingest chưa record”: chạy `record` cho kết quả đó trước.
2. **Chạy actor** cho từng lô: `mcp__apify-fb__apify--facebook-posts-scraper` với đúng input JSON, thêm `waitSecs: 45`. Chưa xong thì gọi `get-actor-run` (`waitSecs: 45`). Lấy URL `output.dataset` (có `signature`).
   - Không gọi `get-dataset-items` để đọc bài (tốn token). Không bật `captionText`, không tự đổi `resultsLimit` hay ngày, không chạy actor chỉ để kiểm tra thử.
3. **Ingest:** `node script/book-news.js ingest <lô> '<URL output.dataset>'`
   - Script tự tải dataset và in mỗi bài mới một dòng: `pN dd/mm hh:mm <đoạn đầu>`. Dòng `↻` cho biết bài nhắc đến tựa đã ghi nhận (kèm ngày ghi nhận).
   - `không có bài mới` = actor trả `no_items` trong khoảng mốc. `LỖI` = không có dữ liệu.
   - “Còn lô chưa chạy” (`fN`, trang chạm giới hạn bài): chạy lô đó theo bước 2–3. Lô bổ sung chỉ lấy phần bài cũ hơn còn thiếu.
4. **Đọc thêm khi cần:** `node script/book-news.js show p3 p7` in toàn văn và URL ảnh. Với bài chỉ có ảnh mà ngữ cảnh gợi ý tin phát hành, tải ảnh vào scratchpad rồi xem.
5. **Record** (luôn chạy, kể cả khi không có tựa nào, để lưu mốc):

   ```bash
   node script/book-news.js record <<'EOF'
   {"items": [{"post": "p3", "title": "Thiên thần và ác quỷ", "tag": "bản đặc biệt, đặt trước", "note": "500 bản đánh số; pre-order 15:00 17/12"}],
    "notes": ["Nhã Nam công bố mua bản quyền … chưa có thông tin phát hành."],
    "pages": {"Nhã Nam": {"status": "partial", "note": "lý do"}}}
   EOF
   ```

   - `post` lấy trang, permalink và giờ đăng từ bản tóm tắt. `title` là tựa tiếng Việt như bài đăng. `tag` ngắn: `đặt trước`, `tái bản`, `bản đặc biệt`, `sắp phát hành`…; `note` ghi chi tiết đáng giữ (dịch giả, số bản, ngày mở bán).
   - Tựa được nhận diện theo Cty + tựa + `edition`. Chỉ điền `edition` khi bài nêu rõ một edition khác hẳn của tựa đã ghi nhận (ví dụ bìa da so với bìa mềm). Tin tiếp theo của cùng edition thì để trống để liên kết với lần đầu.
   - `pages` chỉ để ghi đè trạng thái: `partial` (đọc chưa đủ) hoặc `error`, kèm `note`.
   - Script tự làm: đánh `↻` cho tựa đã ghi nhận ở ngày trước (tin tiếp theo, không tính là sách mới), gộp trùng trong ngày, chỉ đẩy mốc cho trang đọc đủ, cộng chi phí tháng, render báo cáo.

## Nhận diện tin phát hành

Chọn bài có **tựa sách nhận diện được** và **nội dung thông báo phát hành/mở bán**. Đây là đánh giá theo ngữ cảnh, không phải phép khớp từ khóa.

- Dấu hiệu: tên sách, tác giả, dịch giả; “mời các bạn đón đọc”, “thông tin phát hành”, “chính thức phát hành”, “tái xuất”, “đặt trước”, “sắp ra mắt”, “mở bán”, “tái bản” kèm tin cụ thể.
- Tính cả sách mới, tái bản/tái xuất, bản dịch/edition mới, mở đặt trước, công bố chi tiết hoặc lịch pre-order của tựa đã teaser (script tự gắn ↻).
- Bỏ bài trích dẫn, review, giới thiệu lại sách cũ, khuyến mãi, dọn kho, hội sách, minigame, livestream, sự kiện nếu không kèm thông báo phát hành cụ thể. Từ khóa trong bài quảng bá lại sách cũ chưa đủ để kết luận có tin mới.
- Không đoán thông tin thiếu. Teaser chưa lộ tựa hoặc tin bản quyền chưa có lịch phát hành thì ghi vào `notes`, không đặt tên thay.
- Bài nhiều tựa: mỗi tựa có thông báo phát hành một item (cùng `post`).

## Lưu trữ (`booknew/`)

| File | Nội dung |
| --- | --- |
| `booknew/YYYY-MM/log.json` | Dữ liệu gốc theo ngày phát hiện: lượt chạy, trạng thái trang, tựa, ghi chú. Chỉ ghi qua `record`. |
| `booknew/YYYY-MM/YYYY-MM-DD.md` | Báo cáo ngày, 2 cột `Cty sách` / `Sách mới`. Bài đăng trước ngày đó có ghi “đăng dd/mm hh:mm”. |
| `booknew/YYYY-MM/README.md` | Mục lục tháng: mỗi tựa một dòng, ngày ghi nhận đầu tiên và link các ngày có tin tiếp theo. |
| `booknew/state.json` | Mốc từng trang, id bài gần nhất để chống trùng, chi phí Apify theo tháng. |
| `booknew/.cache/pending.json` | Kết quả ingest chưa record. |

- Cả thư mục `booknew/` bị gitignore (lịch sử cục bộ, không đưa lên site); không commit.
- Danh sách tựa đã ghi nhận được dựng lại từ mọi `log.json` mỗi lần chạy, không có file riêng phải đồng bộ.
- Không đọc `log.json`/`state.json` vào context trừ khi sửa lỗi. Xem mốc và chi phí: `node script/book-news.js status`. Render lại sau khi đổi định dạng: `node script/book-news.js render [YYYY-MM]`.
- Báo cáo trong ngày được hợp nhất qua nhiều lượt; lỗi ở lượt sau không xóa kết quả lượt trước.

## Chi phí và chạy nhiều lần trong ngày

- Giá gói FREE (`PRICE` trong script): $0.005/bài + $0.002/bài khi lọc ngày + $0.001/lượt chạy. Apify tính tiền mọi dòng trong dataset: trang không có bài mới vẫn trả một dòng `no_items` và bị tính như 1 bài ($0.007), script đã tính vào chi phí. Ngân sách `MONTHLY_BUDGET_USD` = $5; `plan` cảnh báo khi vượt 80%.
- `onlyPostsNewerThan` (theo mốc) là cách rẻ nhất: bỏ lọc ngày thì actor trả đủ `resultsLimit` bài mỗi trang kể cả bài cũ, tốn hơn với trang ít bài. `resultsLimit` không ảnh hưởng chi phí khi đã lọc ngày (chỉ tính bài trong khoảng mốc), chỉ là trần an toàn.
- Nhờ mốc, mỗi lượt chỉ trả tiền cho bài đăng sau lần kiểm tra trước (cộng phần chồng lấn 10 phút). Chi phí thêm khi chạy nhiều lần trong ngày là $0.001 mỗi lượt và $0.007 cho mỗi trang trống; việc hoãn trang ít bài cắt phần trang trống này. Lượt cách lượt trước dưới 60 phút bị bỏ qua. `status` in tốc độ đăng từng trang và trang đang hoãn.
- Các trang có mốc lệch nhau quá 30 phút được tách thành lô riêng để không trả tiền cho bài thừa.

## Lỗi và phương án dự phòng

- `apify-fb` không có tool hoặc trả 401: báo người dùng kiểm tra token (`headers.Authorization: Bearer …` của `apify-fb` trong `~/.claude.json`) rồi reconnect bằng `/mcp`. Không đọc hoặc in token.
- Actor lỗi hoặc hết credit: báo đúng lỗi. Vẫn `record` các trang đã đọc; trang lỗi giữ trạng thái chưa kiểm tra và không đẩy mốc.
- Chỉ dùng Chrome MCP khi người dùng đồng ý. Duyệt feed mặc định từng trang, nghỉ giữa các trang; gặp CAPTCHA hoặc chặn thì dừng. Ghi bằng `record` với `"run": {"at": "<ISO>", "source": "chrome", "note": "<giới hạn>"}`, `pages` đầy đủ, item dùng `page` + `url` thay cho `post`. Lượt Chrome không đẩy mốc.
- Không like, bình luận, chia sẻ, theo dõi, nhắn tin; không lấy cookie/token hay gọi API nội bộ của Facebook.

## Kết thúc lượt

Báo lại theo output của `record`: link file ngày, số sách mới (không tính ↻), các tin tiếp theo, trang chưa kiểm tra (nếu có), chi phí lượt và tháng.
