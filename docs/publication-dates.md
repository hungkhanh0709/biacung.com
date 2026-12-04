# Ngày phát hành và chuyển đổi từng tựa

## Quy ước

- Chỉ biết năm: lưu `pub_year` là số năm, không có key `pub_date`. Biết tháng/năm: lưu cả hai, pub_date lấy ngày 01 của tháng. Biết đủ ngày/tháng/năm: lưu cả hai và giữ đúng ngày. Hoàn toàn chưa rõ thì năm/ngày có thể là null.
- Thiếu key pub_date có thể là dữ liệu chỉ biết năm, không tự coi là dữ liệu cũ chưa chuyển đổi. Không suy 01/01 từ năm. Ngày 01/01 đã lưu có thể là ngày thật; không tự xóa/suy độ chính xác từ giá trị đó. Evidence ghi độ chính xác tháng khi bổ sung ngày 01.
- Không suy ngày từ ngày bài đăng, mở đặt trước, năm nguyên tác hoặc quý. Chỉ có quý và năm thì lưu năm, không tạo ngày.
- Edition sắp phát hành lưu `is_upcoming: true` (optional; thiếu/false không suy là sắp phát hành). Chưa có lịch thì `pub_year`/`pub_date` null, không đặt ngày giả. Ngày tương lai có sẵn không tự chuyển trạng thái. Khi đã phát hành, bỏ trạng thái và nhập ngày/năm có nguồn. Đổi trạng thái hoặc bổ sung/xóa năm trong luồng này giữ ID nếu tác phẩm, đơn vị, format và giá không đổi.
- Sắp edition sắp phát hành lên đầu, giữ thứ tự tương đối trong nhóm này. Các edition còn lại theo năm giảm dần (ưu tiên năm từ pub_date hợp lệ, còn lại pub_year); cùng năm sắp pub_date giảm dần. Trong cùng năm bản có ngày đứng trước bản thiếu ngày; cùng khóa giữ thứ tự, thiếu cả năm/ngày đứng cuối. Index tự suy `is_upcoming` từ detail: tựa có edition sắp phát hành đứng đầu theo `updated_at` mới nhất; các tựa còn lại dùng last_pub_year/last_pub_date như trước.
- Metadata index tính độc lập với vị trí hiển thị, không lấy `editions[0]` làm edition mới nhất. Index giữ `last_pub_year` là năm, thêm `last_pub_date` khi edition mới nhất có ngày đã lưu. Nếu có edition chỉ biết năm mới hơn ngày được ghi của edition khác, metadata vẫn phản ánh năm mới hơn và không lấy ngày của edition cũ hơn; vị trí các edition không đổi vì điều này. Xóa ngày/năm cuối cùng phải xóa cả giá trị dẫn xuất đã cũ.
- `updated_at` mới lưu `YYYY-MM-DD HH:mm` theo UTC, dùng sắp xếp nhóm sắp phát hành; cùng phút giữ thứ tự ổn định. Đọc tương thích ngày cũ và ISO có múi giờ, so sánh độc lập múi giờ máy. Sitemap đổi sang ISO UTC hợp lệ ở `lastmod`. Không dùng ngày phát hành thay cho thời điểm sửa nội dung; nhóm đã phát hành không dùng updated_at để sort. Có thể nhập thời điểm riêng trong phần xem trước của form khi cần chỉnh thứ tự theo yêu cầu.
- Home, search, series và Chauchaubook hiển thị tag theo đúng edition trên card; detail hiện `Phát hành: Sắp phát hành`, đồng bộ tag khi đổi edition. Search nhận cả `sắp phát hành` và `sap phat hanh` qua cờ index/edition, không cần thêm từ khóa trạng thái vào search_text. Structured data bỏ datePublished cho edition sắp phát hành.
- Chỉ bổ sung ngày/tháng trong cùng năm không đổi edition ID hay URL đang được tham chiếu.
- Ví dụ `[2024, 18/07/2026, 2025, 26/07/2026]` → `[26/07/2026, 18/07/2026, 2025, 2024]`. Cùng năm chỉ một bản có ngày thì bản có ngày đứng trước. Comparator có thứ tự nhất quán kể cả trộn bản có/thiếu ngày.

## Các bước triển khai

1. Cập nhật workflow/skill và schema mẫu, thống nhất hợp đồng dữ liệu và fallback.
2. Dùng chung module ngày cho Node và trình duyệt: kiểm ngày thực, chuẩn hóa ngày thiếu, so sánh ổn định và suy index.
3. Refactor form/parser, preview, các endpoint lưu detail/index và script sort. API suy index từ detail trên đĩa, không tin ngày dẫn xuất do client gửi; lưu detail cũng đồng bộ entry index hiện có.
4. Refactor home/search/detail/series/Chauchaubook: sort trước khi giới hạn/chọn edition, meta trong danh sách chỉ hiển thị năm; dòng Phát hành trong phần mô tả chi tiết hiển thị tháng/năm (`MM/YYYY`) khi có pub_date, chỉ năm khi có pub_year; structured data vẫn ưu tiên ngày ISO đầy đủ.
5. Kiểm thử dữ liệu trộn mới/cũ, ngày lỗi/năm nhuận, nhiều edition, cập nhật/xóa ngày, các endpoint và UI. Kiểm release/audit; không thay dữ liệu thật để chạy thử.

## Vận hành sau refactor

- Không chạy migration/backfill trên `data/book/*.json`. Code mới đọc được toàn bộ dữ liệu cũ ngay.
- `node script/sort-book.js` (chạy sẵn trong `npm run build`) chỉ tính lại metadata và thứ tự **index**, không sửa detail hay tự tạo `pub_date` cho edition cũ. Không cần chạy lệnh này trên dữ liệu thật chỉ để triển khai code; UI sort index khi đọc.
- Khi có nguồn chính xác của một tựa: giữ baseline, cập nhật `pub_date` đúng edition qua form/API, rà preview/ID/ảnh, đọc lại index rồi kiểm UI theo workflow cập nhật có phạm vi.
- Đánh giá độ phủ theo mức dữ kiện có thật: năm, tháng/năm hoặc ngày đầy đủ; thiếu pub_date không phải lỗi nếu chỉ biết năm. Không suy độ chính xác từ giá trị ngày 01.
- Kiểm chứng hồi quy: `npm test`, `npm run release:check`. API integration chạy trong thư mục tạm với dữ liệu giả lập, không ghi vào kho sách thật.

## Kết quả triển khai ngày 08/11/2026

- Hoàn tất các bước 1–5. `npm test`: 19 bài kiểm thử đạt; bao gồm HTTP API trong workspace tạm và giữ nguyên sách/index không liên quan.
- Test UI chạy script detail thực, xác nhận nhãn `Phát hành:` cho ngày, năm và Chauchaubook; parser nhận nhãn rút gọn và giữ tương thích nhãn nguồn cũ.
- Chrome: kiểm form/preview/lưu thật trên dữ liệu giả, ngày lỗi, tháng/năm được bổ sung, giữ ID và key ngày còn thiếu; kiểm home, search, detail, series, Chauchaubook, chuyển edition và structured data.
- Rà toàn bộ 301 tựa / 387 edition cũ: module mới không tự bổ sung ngày và năm dẫn xuất khớp index hiện có. Không thay `data/book/*.json`, `data/book.json`, author hoặc series thật.
- `npm run release:check` đạt sau khi tái sinh sitemap vốn đang cũ. Còn cảnh báo dữ liệu đã có: một edition của `robert-louis-stevenson-treasure-island` thiếu publisher; không tự đoán NXB trong lượt refactor.
- Không commit hoặc deploy trong lượt này. Những tựa cũ sẽ được cập nhật ngày theo nguồn, từng tựa qua form/API.

## Lịch sử: bảo toàn vị trí khi chưa đủ ngày (đã thay thế 14/11/2026)

Quy tắc giữ vị trí dưới đây là lịch sử triển khai; quy ước hiện hành ở đầu tài liệu thay thế nó. Form/API/UI dùng sort năm rồi ngày, không còn neo vị trí bản thiếu ngày.

- Áp dụng cùng quy tắc ở form/preview, API, sort-book và mọi UI. Metadata ngày/năm vẫn cập nhật khi vị trí hiển thị được giữ.
- Trước đây `sort-book --order-from <snapshot-index.json>` khôi phục thứ tự snapshot. Hiện tại snapshot chỉ làm thứ tự đầu vào cho các khóa năm/ngày bằng nhau; quy tắc năm/ngày vẫn ưu tiên. Snapshot phải cùng tập detail, không ghi đè nội dung entry.
- Khôi phục vị trí Bố Già và các edition theo commit trước refactor `298ee73`, giữ ngày 18/07/2026 và khổ 18.5 x 26.5 đã xác nhận.

- Đã khôi phục đủ thứ tự 301 entry theo snapshot trước refactor, Bố Già ở vị trí 20; edition trắng/đen ở vị trí 2. Giữ toàn bộ metadata hiện tại, 300 detail sách khác và quan hệ không đổi. Chạy lại sort-book giữ nguyên từng byte của index.
- Kiểm Chrome: form/preview giữ thứ tự, home khớp 12 entry đầu, tìm kiếm chọn edition đầu ban đầu; trang detail giữ đủ 9 edition và ngày ở đúng edition thứ 2. Bộ 19 test và release audit đạt. Server API mới để kiểm tra: cổng 3002; các tiến trình Node đã chạy trước chỉnh sửa cần được khởi động lại để nạp thuật toán mới.
