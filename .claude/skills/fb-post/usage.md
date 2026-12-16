# Hướng dẫn dùng `/fb-post`

Một skill cho mọi bài đăng lên fanpage Bìa Cứng.

- **Người dùng:** gõ lệnh kèm chủ đề bài và thời điểm đăng.
- **Claude:** lo nội dung (chọn ấn bản, viết, chọn ảnh), tự kiểm tra rồi đăng. Đăng xong, Claude gửi lại toàn văn kèm link.

## Lệnh

| Gõ | Kết quả |
| --- | --- |
| `/fb-post moi` | Danh sách tựa mới chưa có bài, kèm gợi ý lịch đăng |
| `/fb-post shogun ngay` | Viết và đăng ngay bài Shōgun |
| `/fb-post shogun 20:00` | Viết và hẹn 20:00 hôm nay |
| `/fb-post shogun mai 12:00` · `T6 20:00` · `2026-12-20 20:00` | Hẹn giờ theo cách nói tự nhiên (giờ Việt Nam) |
| `/fb-post thang ngay` | Bài lịch phát hành tháng |
| `/fb-post note thuật ngữ S100 mai 20:00` | Bài kiến thức, so sánh ấn bản, giải thưởng, bình chọn |
| `/fb-post tuan` | Số liệu tuần và kế hoạch 7 ngày; trả lời `ok` để Claude soạn và hẹn giờ cả kế hoạch |
| `/fb-post shogun` (không kèm giờ) | Chỉ soạn nháp, rồi hỏi một câu: đăng ngay hay hẹn giờ nào |

Giờ hẹn phải cách hiện tại ít nhất 10 phút và không quá 30 ngày.

## Khi nào Claude dừng lại hỏi

- Tựa đó đã từng có bài riêng.
- Dữ liệu sách có vẻ sai hoặc quá thiếu.
- Phải đoán dữ kiện mới viết được.
- Lỗi token hoặc lỗi Facebook.

## Ghi nhớ

- Hai nguyên tắc bất biến: **chân thật** và **không bán, không pass sách**. Script kiểm tra trước mỗi lần đăng.
- Gỡ hoặc sửa bài đã lên: làm trực tiếp trên Facebook. Skill không xóa hay sửa bài qua API.
- Commit `data/fb-post-log.json` và `data/fb-post-stats.json` cùng dữ liệu để không đăng trùng và giữ lịch sử người theo dõi.
- Token lỗi hoặc cần thêm quyền: xem [references/setup.md](references/setup.md).
- Định hướng nội dung, giọng văn, nhịp đăng: xem [references/voice.md](references/voice.md).
