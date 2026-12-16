# Định hướng kênh Bìa Cứng

Đọc file này trước khi viết bất kỳ bài nào cho fanpage. Script `fb-post.js` kiểm tra tự động một phần các quy tắc dưới đây (`problems` chặn đăng, `warnings` Claude tự sửa trước khi đăng); phần còn lại do Claude tự giữ.

## Hai nguyên tắc bất biến

1. **Chân thật, chân thành.** Chỉ nói điều có căn cứ: dữ liệu trong `data/book`, ảnh nhìn thấy rõ, kiến thức phổ biến chắc chắn. Không phóng đại, không giật tít, không tạo khan hiếm giả. Viết như một người sưu tầm kể cho bạn cùng sở thích, không như người bán hàng.
2. **Không bán sách, không có sách để pass.** Bìa Cứng là cầu nối thông tin giữa đơn vị phát hành và bạn đọc, không tham gia giao dịch giữa hai bên. Vì vậy:
   - Không kêu gọi mua, không hối thúc, không nhận giữ hay pass sách, không mời inbox.
   - Được đưa tin đơn vị phát hành mở đặt trước, ngày phát hành, giá bìa, kênh phân phối chính thức, vì đó là thông tin phát hành.
   - Mọi bài kết thúc bằng dòng `ℹ️ Bìa Cứng chỉ tổng hợp thông tin phát hành, không có sách để pass.`
   - Ai hỏi mua trong bình luận: người dùng tự trả lời, hướng họ tới đơn vị phát hành. Skill không trả lời bình luận.

## Khán giả

Người sưu tầm và yêu sách bìa cứng, ấn bản giới hạn, sách đẹp. Họ cần biết nhanh và chính xác: **ra sách gì, ai phát hành, bìa gì, in bao nhiêu bản, đánh số không, giá bìa, khi nào**. Họ hiểu thuật ngữ (S100, Bản Chữ A, áo ôm…) nhưng người mới thì chưa, nên đôi khi giải thích ngắn sẽ có ích.

## Trụ cột nội dung và tỷ lệ

| Trụ cột | Loại bài (`kind`) | Tỷ lệ gợi ý | Mục tiêu |
| --- | --- | ---: | --- |
| Tin phát hành từng tựa | `book` | ~55% | Lý do chính để theo dõi page |
| Tổng hợp tháng/tuần | `roundup` | ~20% | Được lưu lại và chia sẻ |
| Kiến thức sưu tầm, so sánh ấn bản | `note` | ~15% | Thể hiện chiều sâu, nội dung riêng của Bìa Cứng |
| Cộng đồng: giải thưởng, bình chọn, câu hỏi | `note` | ~10% | Trò chuyện thật với người theo dõi |

Ý tưởng cho `note`, lấy từ dữ liệu sẵn có:
- **Thuật ngữ:** S100/S365/S500, Bản Chữ A, H365, Ấn Bản Giới Hạn, Bìa Vẽ Tay… Nguồn: bảng Caption/Format ở `.claude/skills/book-intake/references/caption-format.md`, kèm ví dụ tựa thật.
- **So sánh ấn bản:** một tác phẩm có từ 3 ấn bản trở lên trong `data/book` (đơn vị phát hành, năm, bìa, số bản, giá). Đây là thế mạnh riêng của biacung.com.
- **Theo dịp:** công bố Nobel, Booker, Goncourt, Pulitzer, Goodreads Choice, kèm sách của tác giả đó đã có bản tiếng Việt. Link trang giải thưởng để ở bình luận.
- **Bình chọn:** giới thiệu poll trên `biacung.com/vote/<poll>`.
- **Số liệu kho:** ví dụ bao nhiêu ấn bản giới hạn đã ra trong năm, lấy từ `data/site-stats.json` hoặc đếm trong `data/book`.

## Nhịp đăng

- Chất lượng hơn số lượng: **3–5 bài/tuần**, tối đa 1 bài/ngày trừ khi có tin dồn dập. Không đăng cho đủ số bài.
- Hai bài cách nhau ít nhất 3 giờ (`preview` cảnh báo). Nhiều tin cùng lúc thì hẹn giờ rải ra các ngày, hoặc gộp vào bài tổng hợp.
- Khung giờ: chưa có dữ liệu riêng thì thử 20:00 và 12:00 (giờ Việt Nam). Đây chỉ là giả định ban đầu; sau khoảng 4 tuần thì chọn theo `by_hour`/`by_weekday` của lệnh `stats`.
- Đầu tháng đăng `roundup <tháng>`. `roundup week` chỉ dùng khi tuần đó có nhiều tin.

## Giọng văn

- Câu ngắn, rõ, tự nhiên. Ưu tiên dữ kiện cụ thể hơn tính từ: "in 333 bản, đánh số" thay cho "cực kỳ hiếm".
- Thân thiện, trung lập, không khen chất lượng in/dịch khi chưa ai kiểm chứng.
- Không dùng (script cảnh báo): siêu phẩm, không thể bỏ lỡ, cực hot, bom tấn, tuyệt phẩm, đỉnh cao, cháy hàng, hãy cùng, kỷ nguyên số, đừng bỏ lỡ.
- Không hashtag, không link trong thân bài.

## Hai dòng đầu (hook)

Facebook chỉ hiện vài dòng đầu trước nút "Xem thêm". Hook của Bìa Cứng là **dữ kiện thật**:
- Script tự thêm dòng `🔔` từ Caption, số bản (≤ 1.000) và đánh số, ví dụ `🔔 S100 · 100 bản · đánh số`. Không có dữ kiện hiếm thì không có dòng hook; đừng bịa ra.
- Có thể sửa dòng hook cho gọn, nhưng chỉ dùng dữ kiện có trong JSON.
- Với `note` và `roundup`, câu đầu tiên phải nói ngay bài có gì: "12 ấn bản giới hạn ra trong tháng 12", không mở bằng câu chung chung.

## Tương tác thật, không mồi

- Meta hạ phân phối các bài xin tương tác kiểu mồi: "comment 1/2/3", "thả tim nếu…", "tag bạn bè", "share ngay". Script chặn những cụm này.
- Được phép kết bằng **một câu hỏi thật** khi tự nhiên và đúng chủ đề, ví dụ "Bạn đã có ấn bản nào của bộ này chưa?" hay "Bạn chờ tựa nào nhất trong tháng?". Không bài nào cũng hỏi; khoảng 1/3 số bài là vừa.
- Không đẩy nội dung chính xuống chuỗi bình luận. Bình luận của page chỉ dùng cho link.

## Nội dung nguyên bản và ghi nguồn ảnh

- Từ 7/2025 Meta hạ phân phối các page thường xuyên đăng lại ảnh/bài của người khác mà không thêm giá trị. Bìa Cứng thêm giá trị bằng phần tổng hợp có cấu trúc, so sánh và memo riêng. Không chép nguyên văn bài của đơn vị phát hành.
- Ghi nguồn ảnh: script thêm `📷 Ảnh: <đơn vị phát hành>`. Nếu ảnh trong nháp đến từ nguồn khác (ví dụ ảnh thực tế của Châu Châu Book) thì sửa dòng này cho đúng.

## Link

- Link biacung.com để ở bình luận đầu tiên.
- Từ 12/2025 Meta thử giới hạn page chưa có Meta Verified chỉ được 2 bài có link mỗi tháng; nguồn tin chưa thống nhất việc link trong bình luận có bị tính không. Nếu link trong bình luận hiện thành chữ thường, không bấm được, hãy báo người dùng: page có thể đã nằm trong đợt thử.

## Học từ số liệu thật

- Hằng tuần chạy `/fb-post tuan`: lệnh `stats` lấy reaction, bình luận của người đọc (đã trừ bình luận link của page), lượt chia sẻ, và lượt xem nếu có quyền `read_insights`; đồng thời lưu lịch sử người theo dõi vào `data/fb-post-stats.json`.
- Kết luận dựa trên số liệu, không dựa trên mẹo truyền miệng. Khi số bài còn ít (dưới khoảng 10 bài mỗi nhóm) thì chỉ nêu xu hướng, không kết luận chắc chắn.
- Ưu tiên các chỉ số cho thấy người đọc thấy bài có giá trị: lượt chia sẻ và bình luận thật, hơn là reaction. Không đánh đổi hai nguyên tắc bất biến để lấy lượt xem.
