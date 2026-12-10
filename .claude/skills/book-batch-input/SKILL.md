---
name: book-batch-input
description: Nhập một hoặc nhiều sách qua form book-input hiện có, điền dữ liệu nháp, xem trước rồi lưu và xác minh trong workspace. Dùng cho bước nhập/lưu dữ liệu; với tin phát hành và ảnh cần nghiên cứu rồi hoàn tất cả quy trình, dùng book-intake điều phối. Chỉ cập nhật sách đã có khi người dùng yêu cầu rõ.
---

# Nhập sách vào workspace

Hoàn tất việc nhập và lưu sách được yêu cầu. Bàn giao bản nháp chưa lưu khi người dùng chỉ muốn điền form, hoặc khi thiếu danh tính tựa/tác giả/edition hay còn mâu thuẫn quan trọng cần họ quyết định. Khi `book-intake` điều phối, tra cứu bổ sung đã nằm trong phạm vi yêu cầu; nếu chỉ nhập dữ liệu đã chốt thì không tự mở rộng thành đợt nghiên cứu.

Luôn nhập/cập nhật và lưu qua form `/book-input.html` để dùng các quy tắc chuẩn hóa, ID và đồng bộ sẵn có, điều khiển bằng `script/book-form.js` (Playwright + Google Chrome cài sẵn). Không gọi API ghi trực tiếp (kể cả `fetch`/POST trong file `--fill`), không dùng shell/script khác hoặc sửa JSON chính thức thay bước lưu form. Script hoặc Chrome lỗi thì báo người dùng, giữ nháp và dừng nhập/lưu; không tự chuyển công cụ. Ngoại lệ: đổi [thứ tự work_ids của series](../book-intake/references/book-intake-workflow.md#thứ-tự-work_ids-trong-series) sau khi lưu.

## Lệnh

Chạy từ repo root, đọc nháp `data/_raw/book.json`. Mỗi lệnh mở một trình duyệt mới, tự đóng khi xong và in JSON gọn; không cần snapshot/screenshot.

```bash
node script/book-form.js preview [--show index,detail,authors,series] [--fill <file.js>]
node script/book-form.js save    [--fill <file.js>] [--only detail,index,authors,series]
node script/book-form.js verify  [--edition <id,..>] [--cleanup]
```

- `preview`: nạp nháp bằng hàm sẵn có của form, bỏ card edition trống; trả `ids`, `diff` (nháp ↔ preview), `index_entry`, và JSON của mục `--show`. Mọi request ghi bị chặn.
- `save`: nạp lại như preview, **dừng nếu `diff` khác `{}`**, rồi bấm **Lưu tất cả**, hoặc đúng các nút lưu riêng theo `--only`. Trả `written` (file trong `data/` đã đổi) và kết quả đối chiếu nháp ↔ file sách.
- `verify`: mở detail của mọi edition mới/thay đổi, ghi `verification.json` khi đạt; `--cleanup` chạy luôn `book-intake cleanup`.
- `--fill <file.js>`: chỉnh control mà nháp không phủ (tên/slug series, `#updated-at`, parser `edition-raw-N`...). File đặt trong scratchpad, nội dung là một hàm `async () => { ... }` chạy trong trang sau khi nạp nháp; chỉ điền control, không bấm nút lưu và không `fetch` ghi. Dùng cùng `--fill` cho cả `preview` và `save`.
- Origin khác `http://127.0.0.1:3000` thì thêm `--origin <origin>`; `--headed` để nhìn trình duyệt khi tìm lỗi. Thiếu `node_modules/playwright-core` thì `npm install`.
- `ok: false`: `stage: preview` là chưa lưu gì; `save`/`compare` thì đọc lại output trước khi chạy lại.

## Trước khi nhập

1. Xác nhận repo có book-input.html, script/book-input.js, script/book-input-server.js; xem git status để không ghi đè thay đổi sẵn có.
2. Kiểm tra API, không chỉ trang HTML: GET /api/index-state phải trả 200 với bookIndex, authors, series là mảng. Nếu chưa có API, khởi động `npm start`, đọc URL thực tế trong log (cổng 3000 bận thì server chọn 3001 trở lên) và kiểm tra lại API tại đúng URL đó. Dùng cùng origin cho form và API; không mặc định localhost:3000 hay 127.0.0.1:3000 chỉ vì trang mở được. Nếu sandbox chặn mở cổng, yêu cầu quyền thực thi cần thiết.
3. Xác định đúng tác phẩm một lần bằng file local hoặc API, không lặp cả hai khi đã rõ. Sách mới dùng slug người dùng chỉ định hoặc tác giả + tựa gốc đã xác minh khi tạo được slug Latin; không tự dịch ngược. Khi book-intake điều phối, chốt gộp/tách nếu còn mơ hồ. Nhập thêm edition vào tác phẩm đã có thì giữ Book ID, tải baseline và giữ các edition cũ; không tạo sách trùng. Yêu cầu chỉ tạo mới mà phát hiện trùng thì báo và giữ nháp. Tái dùng kết quả đối chiếu của skill điều phối, không chạy lại.

Khi được yêu cầu chỉ cập nhật một trường của sách đã có, theo [nhánh cập nhật có phạm vi](../book-intake/references/update-existing.md): lập candidate từ baseline, xem form preview, dùng các nút lưu riêng trong form nếu Lưu tất cả gây chuẩn hóa ngoài phạm vi. Nếu các nút của form vẫn không giữ được phạm vi thì báo lỗi và giữ nháp. Lưu qua form bằng script, không vá JSON đầu ra. Awards cho phép nhãn giải tác giả được kế thừa (Nobel) và giải đúng tác phẩm; ghi nguồn/scope, đồng bộ search_text và kiểm tra UI.

## Điền và kiểm tra

4. Chạy `preview`: script gọi `populateFormFromBookDetail(detail)` sẵn có và chỉ bỏ card `.is-new-edition` rỗng (với sách mới, xác nhận không trùng trước). Cần điền thêm control thì dùng `--fill`. Xem preview và so đúng số edition. Không thêm control import JSON, load script contract/vocabulary hay thay hàm ứng dụng để phục vụ tự động hóa.
5. Chỉ điền dữ kiện có nguồn rõ. Giá theo [quy cách giá](../book-intake/references/book-intake-workflow.md#giá-bìa): dưới 1 triệu dùng `900k`, từ 1 triệu dùng `3tr900k`, tròn triệu dùng `3tr`. Chuẩn hóa khổ 16x24 cm thành 16 x 24; không suy đoán năm xuất bản từ năm sinh/mất của tác giả hoặc năm gốc tác phẩm, giá từ con số khác/giá ưu đãi, hay tên người minh họa từ cả câu văn. Theo schema sống và defaults của form: mảng chưa biết `[]`; isbn, pub_date, pub_year, print_run, page_count, copy_numbering, weight_g chưa biết `null`; text optional khác `""`. Bỏ key edition.title khi không override. Giữ `gellery_imgs`. Optional chưa biết không chặn lưu.
Ngày phát hành theo [quy ước ngày](../book-intake/references/book-intake-workflow.md#ngày-phát-hành): chỉ biết năm thì điền pub_year, để trống ngày và bỏ key pub_date. Biết tháng/năm thì điền cả hai, pub_date lấy ngày 01 của tháng; đủ ngày thì giữ ngày thật. Không suy 01/01 từ năm, không tự đổi ngày cũ khi chưa có nguồn xác định độ chính xác.
Sách đã công bố, chưa phát hành: chọn **Sắp phát hành** (`is_upcoming: true`), không đặt ngày giả; chưa rõ lịch thì để trống ngày/năm. Khi đã phát hành thì bỏ lựa chọn này, nhập ngày/năm có nguồn. Nhóm sắp phát hành đứng đầu index theo `updated_at` mới nhất; sách còn lại vẫn sort năm/ngày.

6. Có thể dùng `--fill` dán nguyên văn vào edition-raw-0; nút Điền vào form chỉ là gợi ý. Sau khi bấm, đối chiếu từng giá trị với nguồn và sửa/xóa mọi kết quả sai, đặc biệt title, authors, pub-year, cover-price, illustrators, format. Điền thủ công các trường rõ ràng mà parser bỏ sót. Giữ quy cách ấn bản trong detail, bỏ heading trang trí và không thêm dữ kiện; detail chỉ lấy từ nguồn người dùng gửi hoặc nguồn uy tín, không tự diễn giải từ hình ([quy cách ấn phẩm](../book-intake/references/book-intake-workflow.md#quy-cách-ấn-phẩm-detail)). Edition title chỉ dùng cho tựa sách thực sự khác; không thêm chất liệu, màu bìa, chữ ký hay hộp vào tựa. Không có tựa riêng thì để trống control và bỏ key khi lưu.
7. Nếu biết series, điền tên hiển thị ở series và slug đúng ở edition-series-ids-N; giữ work_ids cũ. Tái dùng identity tác giả/alias đã có, không tạo author mới vì chú thích `(tuyển chọn)`; xem quy ước collection nếu có. Từ kết quả `preview --show index,authors,series`, so sánh nháp từng field, slug, số edition, ID, thứ tự, tác giả, series và URL ảnh. Form giữ edition ID hiện có nếu các thành phần định danh không đổi; chỉ bổ sung ngày/tháng cùng năm không đổi ID. Khi cần tạo lại, ID theo `<bookId>-<year>-<issuer>-<format>-<price>`; không bỏ qua chênh lệch hoặc làm mất dữ kiện để qua validator. Không tải sách cũ/import lại làm mất bản nháp đang sửa.

### Keyword cho filter

Khi book-intake điều phối, tái dùng sources và image_reviews đã làm; không chạy lại sources/check tại đây. Mọi ảnh phải được xem và ghi review khớp hash; không thêm điều kiện raw/review vào API lưu.

Ưu tiên keyword và Memo trong [bảng Caption/Format](../book-intake/references/caption-format.md), không dùng `vocab`. Khi nhập/sửa format, chưa xác định được thì hỏi người dùng, giữ nháp trước khi lưu. Keyword mới được người dùng chốt cập nhật tại bảng; không thêm whitelist vào form/API hoặc chuẩn hóa hàng loạt.

Format nhập các nhãn cách nhau bằng `;`, preview/lưu thành mảng chuỗi; chưa rõ `[]`. Import chuỗi cũ vẫn được hỗ trợ. Sửa Format giữ ID edition hiện có; edition mới vẫn được form tạo ID.

## Lưu và xác minh

8. Khi đủ danh tính tựa đề, tác giả, edition và dữ liệu không còn mâu thuẫn quan trọng, chạy `save` (bấm **Lưu tất cả**), trừ khi người dùng chỉ muốn nháp. Trong book-intake, title_original/pub_date/publisher chưa tìm được sau tra cứu giữ default và ghi rõ, không bịa. Với title_original, theo [quy trình tra tên nguyên tác](../book-intake/references/book-intake-workflow.md#tra-tên-nguyên-tác); thiếu tên gốc hoặc Goodreads bị chặn không tự chặn lưu khi danh tính sách/edition đã rõ. Cập nhật có phạm vi dùng `save --only` (các nút lưu riêng của form) theo nhánh update-existing. Nếu cơ chế lưu lỗi, đọc lại dữ liệu đã lưu, sửa workflow/nháp và chạy lại `preview`/`save` qua form; không gọi API ghi hay vá file JSON đầu ra. Nếu form không lưu đúng được hoặc script không chạy được, giữ nháp và báo người dùng.
9. Sau khi lưu, đọc lại data/book/<slug>.json và các index liên quan; kiểm tra chỉ có những phiên bản dự định, dữ kiện đúng và git diff không có sửa đổi ngoài phạm vi. Nếu UI báo lỗi, kiểm tra file/API trước khi thử lại: một phần hoặc toàn bộ dữ liệu có thể đã được ghi. Không retry mù hoặc tải hàng loạt JSON tự động. Có series thì sắp [thứ tự work_ids](../book-intake/references/book-intake-workflow.md#thứ-tự-work_ids-trong-series) để tựa sắp phát hành đứng đầu, kế đến là tựa mới thêm vào series.
10. Khi book-intake điều phối, chuyển kết quả đọc lại output về bước detail/cleanup của skill đó; không mở detail hoặc chạy check riêng tại đây. Chạy độc lập thì `node script/book-form.js verify` (thêm `--cleanup` khi đã xong) để xác nhận metadata/ảnh đúng edition vừa thêm/sửa; chỉ dùng check khi cần chẩn đoán lỗi. Form đã sort edition/index theo năm giảm dần, cùng năm theo ngày giảm dần; không lưu lần hai để sort. Không kiểm home/search trùng lặp. Báo link detail, dữ kiện thiếu/lỗi còn lại; giữ server hoạt động.
