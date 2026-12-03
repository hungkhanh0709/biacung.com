---
name: book-queue
description: "Nhập 1-n sách từ checklist raw (vd. checklist-dong-a-pho-thong-raw.md) theo queue JSON, theo thứ tự hoặc chỉ định tựa: helper lấy thông tin web gọn, đối chiếu hồ sơ, lập nháp; lưu qua form book-input bằng script Playwright; chuyển tựa đã nhập sang checklist sạch. Gọi: /book-queue [list] [n | chọn tựa]."
disable-model-invocation: true
---

# Nhập sách theo queue checklist

Mỗi `list` (mặc định `dong-a-pho-thong`) gồm 3 file trong `.claude/skills/book-intake/`:

- `checklist-<list>-raw.md`: danh sách thô (hàng đợi), **xóa dần** dòng đã nhập; STT giữ nguyên để tham chiếu.
- `checklist-<list>-raw.json`: queue sinh từ raw .md (status TODO/IN_PROGRESS/SKIP/ERROR).
- `checklist-<list>.md`: checklist **sạch**, giữ lâu dài; chỉ tựa đã lưu hồ sơ, link `data/book/<id>.json`, cột STT/Sách/Phát hành/Giá/Hình/Memo, sort theo quy ước trong chính file đó (`Sắp phát hành` → ngày mới đến cũ → `-`). `done` ghi file này; sau khi sửa tay thì chạy `node script/book-queue.js sort`.

Tham số sau `list` là **một** trong hai:

- `n`: số tựa theo thứ tự queue (IN_PROGRESS trước, rồi TODO; mặc định 1) → `next <n>`.
- Chọn tựa, phân tách bằng dấu phẩy: STT `12`, khoảng `3-7`, handle `jane-eyre`, hoặc từ khóa tựa (không cần dấu) `dinh gio hu` → `next --pick "<chọn>"`. Kết quả `selected` giữ thứ tự người dùng ghi; `missing` là bộ chọn không khớp (báo lại). Tựa đã nhập không còn trong raw; muốn sửa lại thì dùng book-intake nhánh cập nhật. Một từ khóa khớp nhiều item (vd. hai bản Sherlock Holmes) thì làm tất cả các item đó nếu người dùng gọi theo tên chung, còn không rõ thì hỏi.

Ví dụ: `/book-queue dong-a-pho-thong 5`, `/book-queue dong-a-pho-thong 17,25,41-42`, `/book-queue dong-a-pho-thong "Jane Eyre, thay-lang"`. Mọi lệnh chạy từ repo root, thêm `--list <list>` nếu khác mặc định; `prepare` nhận STT (luôn dùng STT từ `selected`/`next` để không mơ hồ).

Giữ nguyên quy tắc bắt buộc của [book-intake](../book-intake/SKILL.md): **chỉ lưu qua form `/book-input.html`**, không API ghi/không sửa JSON chính thức. Skill này điều khiển form bằng `script/book-queue-browser.js` (dùng chung `script/book-form.js` với book-intake, thêm bước queue); script lỗi thì báo, giữ nháp, dừng (không tự chuyển sang cách lưu khác). Helper `script/book-queue.js` chỉ đọc web, đối chiếu và ghi nháp trong `data/_raw/` + file queue.

## Tiết kiệm token

- Không mở trang web bằng Chrome/WebFetch: `prepare` đã lấy `/products/<handle>.js` + khối thông số HTML và in báo cáo gọn.
- Không dùng công cụ Chrome MCP, snapshot hay screenshot. `script/book-queue-browser.js` chạy mã trang trong [chrome/](chrome/) (`form-load.js`, `form-save.js`, `detail-check.js`) và chỉ in kết quả gọn.
- Đọc workflow book-intake một lần mỗi phiên, không đọc lại mỗi tựa.
- Không đọc lại `data/book/<id>.json`; dùng `node script/book-queue.js compare` (chỉ in khác biệt).

## Chuẩn bị (một lần mỗi phiên)

1. `node script/book-queue.js import` khi raw .md thay đổi (giữ status cũ theo URL). Lấy danh sách: `node script/book-queue.js next <n>` hoặc `node script/book-queue.js next --pick "<chọn>"`.
2. `data/_raw/` phải rỗng (chỉ `.gitkeep`) hoặc đang là đúng tựa dở; helper từ chối nếu raw có lượt khác.
3. `GET /api/index-state` trả 200; nếu chưa chạy thì `npm run book-input-server` (nền). Origin trong log khác `http://127.0.0.1:3000` thì thêm `--origin <origin>` cho script trình duyệt. Thiếu `node_modules/playwright-core` thì `npm install`.

## Mỗi tựa

1. `node script/book-queue.js prepare <stt>` (sách mới: thêm `--image` để tải đúng 1 ảnh featured làm thumbnail). Đọc `action`, `check` (✓/✗ tựa, tác giả, giá bìa, Format), `diff`, `conflicts`, `format_needs_review`.
   - Người dùng chỉ định ngày phát hành cho một tựa (vd. `published_at` chỉ là ngày đăng lại): thêm `--pub-date DD/MM/YYYY` (hoặc `YYYY` khi chỉ có năm, `none` khi không ghi ngày / giữ ngày hồ sơ); chỉ áp cho tựa đó, không đổi quy ước `published_at` của các tựa khác.
   - `published_at` mới hơn `created_at` nhiều năm (vd. 2023 so với 2018; xem bằng `fetch <stt>`): ưu tiên `created_at`, truyền qua `--pub-date` và nêu rõ trong bảng đề xuất/báo cáo. Cùng năm hoặc sát nhau thì giữ `published_at`.
   - Người dùng xác nhận web là đúng ấn bản đã có dù giá/Format lệch: `--edition <edition_id>`; trường họ yêu cầu lấy theo web: `--take cover_price` (nhiều trường cách nhau dấu phẩy). Không tự dùng hai tùy chọn này khi chưa được xác nhận.
   - Người dùng xác nhận là **ấn bản mới** của sách đã có (helper khớp nhầm edition khác, hoặc không nhận ra sách): `--add <bookId>` (thường kèm `--image`). Không tự dùng khi chưa được xác nhận.
   - Dịch giả/họa sĩ kèm bút danh trong ngoặc, vd. `Vũ Ngọc Cân (Vũ Thanh Xuân)`: ghi tên chính vào trường vai trò, bút danh vào `detail` (form viết thường chữ sau dấu ngoặc; không đổi logic form).
   - Bộ nhiều tập: `detail` ghi số tập và số trang từng tập, **không** ghi ISBN từng tập; `isbn` để trống. Bảng đề xuất phải hỏi rõ Format là `Boxset, bìa cứng` / `Boxset, bìa mềm` hay chỉ `Bìa cứng` / `Bìa mềm`; không suy từ ảnh.
   - `price_needs_review`: giá trong khối thông số khác giá niêm yết của sản phẩm (trang có thể gộp nhiều ấn bản); đối chiếu mô tả trước khi lưu.
   - Trang ghi giá/khối lượng của cả bìa mềm lẫn bìa cứng: chỉ lưu một edition đúng loại bìa của sản phẩm đang xét, không thêm edition cho loại còn lại.
   - `check` có ✗ ở tựa/tác giả, hoặc nhiều `candidates` điểm gần nhau: dừng tựa này, hỏi người dùng (hoặc `mark <stt> SKIP --note ...`).
   - `detail_needs_review`: edition của sách có `detail` không phải danh sách phẳng `- `. Đưa vào bảng duyệt/báo cáo kèm bản trước và sau; chỉ sửa khi người dùng đồng ý, giữ nguyên nội dung.
   - `format_needs_review`: tra [bảng Format](../book-intake/references/caption-format.md); chưa chắc thì hỏi trước khi lưu.
2. Theo `action`:
   - **update-edition**: helper đã tạo `baseline-book.json`, candidate `book.json` (chỉ điền trường đang trống, `published_at` → `pub_year`/`pub_date`; giữ `is_upcoming: true` đã có trong hồ sơ dù web không ghi ĐẶT TRƯỚC — chỉ người dùng quyết định bỏ; web ghi ĐẶT TRƯỚC thì không lấy ngày) và `evidence.json` (scope.baseline, edition_id_map). `conflicts` là giá trị khác giữa web và hồ sơ: **không tự ghi đè**, báo người dùng ở cuối. `changed` rỗng → xóa các file nháp vừa tạo trong `data/_raw/` (giữ `.gitkeep`), chạy `done <stt>` (hồ sơ đã đủ, vẫn chuyển sang checklist sạch) và sang tựa tiếp.
   - **add-edition**: sách có, edition chưa có. `book.json` mới chứa edition từ web; ghép vào baseline theo [book-intake](../book-intake/references/book-intake-workflow.md#cập-nhật-sách-đã-có) (giữ Book ID, edition cũ).
   - **new-book**: `book.json` đã điền dữ kiện web; còn `id` + `title_original` theo [tra tên nguyên tác](../book-intake/references/book-intake-workflow.md#tra-tên-nguyên-tác) (tối đa 2 lượt tra). Ảnh `--image`: `sources` → mở ảnh một lần, ghi `image_reviews` → `image-plan.json` (role thumbnail, gallery `[]`) → `python3 script/book-images.py preview` / `apply`.
3. Preview: `node script/book-queue-browser.js preview`. `diff` phải `{}` (`ok: true`); nếu khác do quy ước form, **sửa helper/hướng dẫn rồi `prepare` lại**, không vá tay nháp. Kiểm `ids`, `index_entry`.
4. Lưu: `node script/book-queue-browser.js save <stt> [--memo "..."]`. Một lệnh làm trọn: nạp lại form và dừng nếu `diff` khác `{}` → bấm **Lưu tất cả** → `compare` → kiểm trang detail của mọi edition mới/thay đổi (`missing: []`, `images_ok`) → ghi `verification.json` → `book-intake cleanup` → `done` (thêm/cập nhật dòng checklist sạch, sort, đánh lại STT; xóa dòng khỏi raw .md và queue; sách mới tự lấy Book ID/edition). `--memo` chỉ khi có điểm cần đối chiếu theo quy ước. Không chạy thêm `compare`/`cleanup`/`done`.
5. Đọc kết quả: cần `ok: true`; `written` chỉ gồm `data/book/<id>.json`, `data/book.json` (+ author/series nếu sách mới). `ok: false` thì `stage` cho biết dừng ở đâu: `preview` chưa lưu gì; `save` form báo lỗi trong `status`, đọc lại `written`; `compare`/`detail` đã lưu nhưng chưa đạt, giữ nháp, sửa qua form rồi chạy lại `save`. Thêm `--headed` khi cần nhìn trình duyệt để tìm lỗi. Script báo lỗi khi `data/_raw/` đã được dọn nghĩa là chỉ bước `done` chưa xong: chạy `node script/book-queue.js done <stt>`.
6. Tựa vừa lưu có series: chạy lệnh sắp [thứ tự work_ids](../book-intake/references/book-intake-workflow.md#thứ-tự-work_ids-trong-series) cho các series đó (tựa sắp phát hành đứng đầu).

Lỗi giữa chừng: giữ raw, `mark <stt> ERROR --note "<lý do>"`, báo người dùng và dừng (không sang tựa kế khi raw còn dở).

## Báo cáo cuối

Bảng ngắn: STT, tựa, action, thay đổi chính, link detail; liệt kê `conflicts` web ↔ hồ sơ và Format cần hỏi. Không commit/push/deploy khi chưa được yêu cầu.
