---
name: book-queue
description: "Nhập 1-n sách từ checklist raw (vd. checklist-dong-a-pho-thong-raw.md) theo queue JSON, theo thứ tự hoặc chỉ định tựa: helper lấy thông tin web gọn, đối chiếu hồ sơ, lập nháp; lưu qua form book-input bằng Chrome MCP; chuyển tựa đã nhập sang checklist sạch. Gọi: /book-queue [list] [n | chọn tựa]."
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

Giữ nguyên quy tắc bắt buộc của [book-intake](../book-intake/SKILL.md): **chỉ lưu qua form `/book-input.html` bằng Chrome MCP**, không API ghi/không sửa JSON chính thức; Chrome MCP lỗi thì báo, giữ nháp, dừng. Helper `script/book-queue.js` chỉ đọc web, đối chiếu và ghi nháp trong `data/_raw/` + file queue.

## Tiết kiệm token

- Không mở trang web bằng Chrome/WebFetch: `prepare` đã lấy `/products/<handle>.js` + khối thông số HTML và in báo cáo gọn.
- Không take_snapshot form/detail. Dùng `evaluate_script` với `sourcePath` tới các file trong [chrome/](chrome/): `form-load.js`, `form-save.js`, `detail-check.js` (tự đọc `/data/_raw/book.json`).
- Đọc workflow book-intake một lần mỗi phiên, không đọc lại mỗi tựa. Mở một tab Chrome, dùng lại cho mọi tựa.
- Không đọc lại `data/book/<id>.json`; dùng `node script/book-queue.js compare` (chỉ in khác biệt).

## Chuẩn bị (một lần mỗi phiên)

1. `node script/book-queue.js import` khi raw .md thay đổi (giữ status cũ theo URL). Lấy danh sách: `node script/book-queue.js next <n>` hoặc `node script/book-queue.js next --pick "<chọn>"`.
2. `data/_raw/` phải rỗng (chỉ `.gitkeep`) hoặc đang là đúng tựa dở; helper từ chối nếu raw có lượt khác.
3. `GET /api/index-state` trả 200; nếu chưa chạy thì `npm run book-input-server` (nền) và dùng đúng origin trong log. Mở `<origin>/book-input.html` một lần.

## Mỗi tựa

1. `node script/book-queue.js prepare <stt>` (sách mới: thêm `--image` để tải đúng 1 ảnh featured làm thumbnail). Đọc `action`, `check` (✓/✗ tựa, tác giả, giá bìa, Format), `diff`, `conflicts`, `format_needs_review`.
   - Người dùng chỉ định ngày phát hành cho một tựa (vd. `published_at` chỉ là ngày đăng lại): thêm `--pub-date DD/MM/YYYY`; chỉ áp cho tựa đó, không đổi quy ước `published_at` của các tựa khác.
   - Người dùng xác nhận web là đúng ấn bản đã có dù giá/Format lệch: `--edition <edition_id>`; trường họ yêu cầu lấy theo web: `--take cover_price` (nhiều trường cách nhau dấu phẩy). Không tự dùng hai tùy chọn này khi chưa được xác nhận.
   - Người dùng xác nhận là **ấn bản mới** của sách đã có (helper khớp nhầm edition khác, hoặc không nhận ra sách): `--add <bookId>` (thường kèm `--image`). Không tự dùng khi chưa được xác nhận.
   - `price_needs_review`: giá trong khối thông số khác giá niêm yết của sản phẩm (trang có thể gộp nhiều ấn bản); đối chiếu mô tả trước khi lưu.
   - Trang ghi giá/khối lượng của cả bìa mềm lẫn bìa cứng: chỉ lưu một edition đúng loại bìa của sản phẩm đang xét, không thêm edition cho loại còn lại.
   - `check` có ✗ ở tựa/tác giả, hoặc nhiều `candidates` điểm gần nhau: dừng tựa này, hỏi người dùng (hoặc `mark <stt> SKIP --note ...`).
   - `detail_needs_review`: edition của sách có `detail` không phải danh sách phẳng `- `. Đưa vào bảng duyệt/báo cáo kèm bản trước và sau; chỉ sửa khi người dùng đồng ý, giữ nguyên nội dung.
   - `format_needs_review`: tra [bảng Format](../book-intake/references/caption-format.md); chưa chắc thì hỏi trước khi lưu.
2. Theo `action`:
   - **update-edition**: helper đã tạo `baseline-book.json`, candidate `book.json` (chỉ điền trường đang trống, `published_at` → `pub_year`/`pub_date`; giữ `is_upcoming: true` đã có trong hồ sơ dù web không ghi ĐẶT TRƯỚC — chỉ người dùng quyết định bỏ; web ghi ĐẶT TRƯỚC thì không lấy ngày) và `evidence.json` (scope.baseline, edition_id_map). `conflicts` là giá trị khác giữa web và hồ sơ: **không tự ghi đè**, báo người dùng ở cuối. `changed` rỗng → xóa các file nháp vừa tạo trong `data/_raw/` (giữ `.gitkeep`), chạy `done <stt>` (hồ sơ đã đủ, vẫn chuyển sang checklist sạch) và sang tựa tiếp.
   - **add-edition**: sách có, edition chưa có. `book.json` mới chứa edition từ web; ghép vào baseline theo [book-intake](../book-intake/references/book-intake-workflow.md#cập-nhật-sách-đã-có) (giữ Book ID, edition cũ).
   - **new-book**: `book.json` đã điền dữ kiện web; còn `id` + `title_original` theo [tra tên nguyên tác](../book-intake/references/book-intake-workflow.md#tra-tên-nguyên-tác) (tối đa 2 lượt tra). Ảnh `--image`: `sources` → mở ảnh một lần, ghi `image_reviews` → `image-plan.json` (role thumbnail, gallery `[]`) → `python3 script/book-images.py preview` / `apply`.
3. Form: `evaluate_script` `sourcePath=.claude/skills/book-queue/chrome/form-load.js` trên `/book-input.html` (reload trang trước nếu đã dùng cho tựa khác). `diff` phải `{}`; nếu khác do quy ước form, **sửa helper/hướng dẫn rồi `prepare` lại**, không vá tay nháp. Kiểm `ids`, `index_entry`.
4. Lưu: `form-save.js` (bấm nút **Lưu tất cả** của form). Rồi `node script/book-queue.js compare` phải `equal: true`; `git diff --stat` chỉ gồm `data/book/<id>.json`, `data/book.json` (+ author/series nếu sách mới, ảnh mới) và các file checklist/queue.
5. Xác minh: `navigate_page` tới `<origin>/detail?id=<bookId>&edition=<edition_id>`, chạy `detail-check.js`; cần `missing: []`, `images_ok: true`. Ghi `data/_raw/verification.json` theo [mẫu](../book-intake/references/book-intake-workflow.md#verificationjson) với `checked_at`/URL từ kết quả.
6. `node script/book-intake.js cleanup` (một lần) → `node script/book-queue.js done <stt> [--memo "..."]`: thêm/cập nhật dòng ở checklist sạch từ hồ sơ đã lưu (Phát hành/Giá/Hình, sort, đánh lại STT; `--memo` chỉ khi có điểm cần đối chiếu theo quy ước), rồi xóa dòng khỏi raw .md và queue. Sách mới (`new-book`) queue chưa có Book ID: `done <stt> --book <bookId> --edition <editionId>`.

Lỗi giữa chừng: giữ raw, `mark <stt> ERROR --note "<lý do>"`, báo người dùng và dừng (không sang tựa kế khi raw còn dở).

## Báo cáo cuối

Bảng ngắn: STT, tựa, action, thay đổi chính, link detail; liệt kê `conflicts` web ↔ hồ sơ và Format cần hỏi. Không commit/push/deploy khi chưa được yêu cầu.
