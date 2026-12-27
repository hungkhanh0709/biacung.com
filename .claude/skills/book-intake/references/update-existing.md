# Cập nhật sách đã có

Chỉ đổi sách/trường người dùng yêu cầu, qua form `book-input` hiện có, bằng `script/book-form.js` ([cách dùng](../../book-batch-input/SKILL.md#lệnh)). Tuân thủ quy tắc bắt buộc trong [SKILL.md](../SKILL.md): không gọi API ghi trực tiếp; script hoặc Chrome lỗi thì báo người dùng và giữ nháp. Không vá `data/book/*.json` hoặc `data/book.json` trực tiếp.

## Chuẩn bị trước khi lưu

1. Xác nhận bookId/tác phẩm và phạm vi. Đọc [Caption/Format](caption-format.md) hoặc [tra tên nguyên tác](book-intake-workflow.md#tra-tên-nguyên-tác) khi sửa các trường đó. Chỉ sửa awards thì giữ edition/ID/ảnh/author/series.
2. Dùng `data/_raw/` cho một tựa, tiếp tục nháp cùng lượt. Giữ `baseline-book.json` và candidate `book.json`, ghi `evidence.scope.baseline: "data/_raw/baseline-book.json"`. Không tạo thư mục phiên hay chụp lại toàn bộ kho; không gửi snapshot index/author lên server. Raw của tựa khác đang dở thì giữ nguyên.
3. Candidate sao sâu baseline, chỉ sửa trường được phép. Awards theo [quy tắc dữ liệu](book-intake-workflow.md#quy-tắc-dữ-liệu): tra `data/awards/` và nguồn chính thức, hợp nhất nhãn không trùng, ghi award_claims. Nobel của tác giả được kế thừa; giải tác phẩm không lan sang sách cùng tác giả.
   - Khi bổ sung gallery, URL ảnh ngoài đã có trong baseline được giữ theo từng URL, kể cả khi mảng được nối thêm ảnh local. Kiểm tra cuối chỉ chấp nhận URL ngoài đã tồn tại ở cùng trường của đúng edition; không yêu cầu tải lại hoặc xóa ảnh cũ để vượt kiểm tra.
   - Nếu một edition cũ đã lặp URL giữa thumbnail và gallery, giữ nguyên khi đang nhập edition khác. Bước kiểm tra cuối chấp nhận đúng danh sách ảnh giữ nguyên từ baseline của edition đó và vẫn chặn ảnh lặp mới.
   - Ngoại lệ về ảnh: yêu cầu cập nhật ảnh cho edition đã có nhiều ảnh được phép lọc lại và gỡ ảnh cũ bị ảnh mới thay thế, theo [Cập nhật ảnh cho edition đã có nhiều ảnh](../../book-image-crop-safe/SKILL.md#ảnh-đã-có-trên-website).
   - Yêu cầu bổ sung dữ liệu/ảnh không cho phép xóa dữ liệu cũ (trừ ngoại lệ ảnh ở trên). Giữ các phần tử đã có trong mảng, nhất là `translators`, `illustrators`, `proofreaders`; hợp nhất thông tin mới không trùng. Không dùng default rỗng cho trường đã có dữ liệu chỉ vì nguồn mới không nhắc lại.
   - Nguồn mới ghi thêm vai trò khác không tự cho phép chuyển hoặc xóa vai trò đang lưu. Ví dụ ảnh ghi Nguyễn Thạch Giang khảo đính/chú giải: bổ sung vào `detail`, vẫn giữ tên trong `translators` nếu người dùng chưa yêu cầu sửa trường đó. Ghi nhận mâu thuẫn thực tế khi có, không tự giải quyết bằng cách bỏ dữ liệu.
   - Khi bổ sung edition thiếu thông tin, chủ động đề xuất nguồn theo [tham khảo edition tương đồng](book-intake-workflow.md#tham-khảo-edition-tương-đồng); chỉ sao chép các trường được người dùng xác nhận. Ngụ ngôn La Fontaine S100 đã được chốt dùng NXB và họa sĩ của bản phổ thông; danh sách 13 dịch giả của S895 được người dùng yêu cầu đồng bộ cho cả S100 và bản phổ thông, thay nhãn chung `Nhiều Người Dịch`. ISBN, khối lượng và dải số S100 chưa có thì giữ trống, bỏ khỏi Memo checklist theo yêu cầu người dùng.
4. Giữ số lượng/dữ kiện ngoài phạm vi; thêm edition theo yêu cầu và sort theo năm/ngày. Format là mảng nhãn theo [bảng chuẩn](caption-format.md), nhập các nhãn cách nhau bằng `;`; đổi hoặc làm rõ Format giữ ID cũ. Vật liệu từng biến thể giữ trong detail. Đổi năm/giá thì theo ID của form và rà tham chiếu liên quan. Giá theo [quy cách giá](book-intake-workflow.md#giá-bìa), không lấy giá sale. Mâu thuẫn trang/ISBN ưu tiên nguồn đơn vị phát hành.
5. Nếu cần chuyển thumbnail/gallery ngoài về local, theo [Chuyển ảnh ngoài (legacy) về local](../../book-image-crop-safe/SKILL.md#chuyển-ảnh-ngoài-legacy-về-local): tải đúng URL hiện có, xem ảnh/codec, một nguồn → một asset, thay tại chỗ giữ thứ tự. Không xử lý lại ảnh ngoài phạm vi.

Form tự sort edition theo năm giảm dần, cùng năm theo ngày giảm dần; trong cùng năm bản có ngày đứng trước bản thiếu ngày, cùng khóa giữ thứ tự. Thiếu cả năm/ngày đứng cuối. Không đổi dữ kiện/ID để sort, không bổ sung ngày giả cho edition cũ. Đối chiếu thứ tự trong preview và output một lần.

Khi rà checklist Đông A, người dùng đã chốt không cần thu thập `copy_numbering` còn thiếu cho các bản S100. Giữ `null` nếu chưa biết, không đưa vào danh sách thiếu/Memo; giữ nguyên dải số đã có, chỉ bổ sung khi có thông tin trực tiếp, không suy dải số từ mã S100.

`Ấn Bản Giới Hạn` là loại phiên bản hợp lệ, không phải trạng thái chưa xác định mã bản. Khi đã xác nhận đúng edition này, dùng Caption đó trong cột Mã bản của checklist; không yêu cầu mã S hay số lượng in chỉ để hoàn tất hồ sơ, không tự ghi Memo thu thập hai thông tin này. `print_run` chưa rõ giữ `null`. Hai tập Lịch sử La Mã bìa buckram đã được người dùng xác nhận theo loại phiên bản này.

Lựa chọn đã chốt cho Nghìn lẻ một đêm S100 năm 2023: gộp V20/S80 dù khác màu/logo bìa; 100 bộ, giá cơ bản 12tr, V20 13tr và S80 12tr. Caption giữ S100, thông tin biến thể ở detail; không hỏi/tách lại.

Khi năm/giá làm đổi edition ID, ghi `evidence.scope.edition_id_map` dạng `{ "id-cu": "id-moi" }`. Bước kiểm tra cuối dùng ánh xạ này để đối chiếu đúng edition trong baseline sau khi form sắp xếp lại; không lấy vị trí mảng để xác nhận các URL ảnh cũ của edition đã đổi ID.

## Lưu qua ứng dụng

### Sửa Book ID theo yêu cầu

Book ID dùng chung cho file, ảnh, edition ID và liên kết. Không tạo hồ sơ trùng để đổi ID. Chuẩn bị candidate, baseline và bản đồ ID cũ → mới ở raw; chỉ đổi khi form hỗ trợ đủ tham chiếu. Nếu chưa hỗ trợ, báo giới hạn và giữ nháp, không dùng API/script thay form. Cập nhật liên kết bằng control/nút lưu của form; rà tham chiếu cũ bằng rg. Không thêm endpoint/logic ứng dụng cho việc nhập dữ liệu.

Kiểm tra `GET /api/index-state` và `GET /api/books/<bookId>` cùng origin; chạy `preview --show index` với candidate (thêm `--fill` nếu cần), so baseline. Nếu Lưu tất cả chuẩn hóa ngoài phạm vi, dùng `save --only` (các nút lưu riêng của form). Nếu vẫn không giữ được đúng phạm vi thì báo lỗi và giữ nháp; không tự gửi candidate tới API:

Trước khi lưu, rà riêng các giá trị/phần tử bị xóa hoặc làm rỗng so baseline. Mỗi thay đổi giảm dữ liệu phải có yêu cầu sửa/xóa tương ứng của người dùng; nếu chưa có thì giữ baseline và chỉ bổ sung. Không coi việc thêm thông tin đó vào `detail` là thay thế cho dữ liệu có cấu trúc đã lưu.

Chạy `preview`, rồi `save` (**Lưu tất cả**) hoặc `save --only detail,index,authors,series` (**Lưu detail.json**, **Lưu book.json**, **Lưu author.json**, **Lưu series.json**) đúng phạm vi. Các request do nút lưu của ứng dụng phát sinh là một phần của form; agent không tự tạo request ghi.

- Giữ metadata/search_text cũ, bổ sung keyword mới không trùng theo cách form chuẩn hóa; đồng bộ caption/format/awards cuối. `updated_at` là thời điểm sửa dữ liệu cho sitemap, chỉ dùng sort trong nhóm sắp phát hành. API tự suy `is_upcoming`/`last_pub_date`/`last_pub_year` từ edition, kể cả khi xóa/sửa ngày hoặc bỏ trạng thái sắp phát hành. Chỉ thêm `pub_date` cho edition đã đối chứng trong phạm vi; giữ edition cũ thiếu key nếu chưa tra.
- Khi sửa `format`, kiểm tra preview và output `book.json` chứa đầy đủ keyword Format mới trong `search_text`. Nếu nút Lưu detail.json chưa đồng bộ index, lưu thêm book.json bằng nút form sau khi đối chiếu và giữ các cụm tìm kiếm cũ; kiểm tra lại index sau lưu.
- Giữ cụm từ trong search_text cũ; chỉ nối keyword/cụm còn thiếu, không loại trùng từng từ làm mất tựa/tên tác giả. Đối chiếu field với baseline; không bắt kiểm UI search khi chỉ nhập dữ liệu.
- Chỉ sửa awards thì không lưu lại author/series. Trước mỗi lần ghi, đọc lại so baseline để tránh đè thay đổi mới.
- Các nút lưu riêng có thể chỉ hoàn tất một phần: lỗi thì đọc lại, xác định phần đã lưu và chỉ thao tác lại phần còn thiếu qua form. Sai dữ liệu/quy tắc thì sửa nháp/hướng dẫn rồi lưu lại qua form bằng script, không vá output.
- **Chuyển Sắp phát hành → đã phát hành:** form chỉ gửi trạng thái mới khi card được nạp từ edition đang `is_upcoming: true` (`dataset.wasUpcoming`). Nháp thiếu key thì form không gửi trạng thái và server giữ `true` cũ. Cách làm: nháp ghi `"is_upcoming": false` (đặt trước `pub_year`), chạy `preview`/`save` cùng `--fill` đặt `card.dataset.wasUpcoming = 'true'` và bỏ chọn ô `edition-publication-status-N` của đúng card. Server sẽ bỏ key khỏi output, nên `compare` báo lệch `false` ↔ `null`: đọc lại output, xác nhận key đã bị bỏ và các trường khác khớp, rồi xóa key khỏi nháp trước khi `verify --cleanup`. Form giữ edition ID cũ khi chỉ thêm năm/ngày cho bản chuyển trạng thái.
- Khi đổi năm làm đổi edition ID, kiểm lại thumbnail/gallery sau khi lưu hoàn tất. Nếu thao tác lưu form làm mất ảnh so với candidate đã duyệt, điền lại URL ảnh trên form, xem preview và bấm nút lưu rồi đọc lại đối chiếu; nếu form tiếp tục làm mất ảnh thì báo lỗi, giữ nháp, không dùng API fallback; không lấy bản đã mất ảnh làm baseline mới.

## Xác minh và kết thúc

1. Đọc lại đúng output sách và entry index; phần sửa khớp candidate, dữ liệu/ảnh ngoài phạm vi khớp baseline (trừ thứ tự sort). Form đã sort, không chạy sort-book/check riêng nếu output đúng. cleanup tự kiểm quan hệ liên quan và dùng evidence.scope.baseline để giữ giá/URL cũ không sửa; không chuẩn hóa edition khác để vượt kiểm tra.
   - Lỗi kiểm tra đã có y hệt trong baseline (vd. `book.series` chưa gán `edition.series_ids`, liên kết author cũ) không chặn cleanup của cập nhật có phạm vi; `finish` trả về `preexisting_errors`. Báo các lỗi này cho người dùng, giữ nguyên, chỉ sửa khi được yêu cầu. Lỗi mới phát sinh so với baseline vẫn chặn.
   - Cập nhật metadata không bắt bổ sung thumbnail vốn đã rỗng trong baseline của đúng edition. Giữ trạng thái thiếu ảnh/Memo; helper cho phép thumbnail rỗng không đổi khi khớp edition ID (hoặc ánh xạ ID), vẫn chặn xóa thumbnail đã có và edition mới thiếu thumbnail.
2. Chạy `node script/book-form.js verify` (mở detail của edition vừa thêm/sửa, kiểm metadata/ảnh, ghi verification.json theo workflow). Không kiểm home/search hay trang tác giả/series. Khi sửa awards ở cấp sách, xác nhận nhãn trên detail đúng sách.
3. Nếu raw chứa nháp của sách này, chỉ merge trường được yêu cầu cùng evidence; giữ các thay đổi chưa lưu khác. Trường đó đã đổi độc lập thì đối chiếu/hợp nhất trước; không chép toàn bộ output đè nháp.
4. Chạy cleanup một lần (`verify --cleanup` đã gồm cả bước này), không check → finish → cleanup. Báo thay đổi, link detail, dữ kiện thiếu và trạng thái dọn; giữ thư mục raw/.gitkeep. Không tạo hồ sơ lâu dài.
