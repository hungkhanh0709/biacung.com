# Quy trình dựng trang

Dưới đây `<slug>` là tên trang (ví dụ `kim-dung`, `tam-quoc`, `tay-du`).

## Cấu trúc file

| Đường dẫn | Nội dung | Sửa bằng |
|---|---|---|
| `story/<slug>/index.html` | Trang (URL `/story/<slug>/`, thêm một mục vào `data/stories.json` để hiện ở `/story/`). `<main>` do builder dựng; phần còn lại sửa tay | builder + tay |
| `assets/css/<slug>.css`, `assets/js/<slug>.js` | Kiểu và chuyển động | tay |
| `assets/img/<slug>/` | Tranh cảnh `<id>-{bg,mid,fg}-{l,p}.webp`, chân dung `portrait-<id>.webp`, binh khí `arm-<id>.webp` | skill `ink-wash-art` (repo `../paint.biacung.com`) |
| `assets/font/<slug>/` | Font chữ Hán đã cắt (Yuji Boku) | lệnh tải ở mục Font |
| `docs/<slug>/plan.md` | Kế hoạch, khung chương, giọng văn, giới hạn lộ truyện, bàn giao | tay |
| `docs/<slug>/script/*.md` | Lời từng màn | agent lời |
| `docs/<slug>/portrait-looks.md` | Bảng diện mạo phổ biến, kết luận từng tấm | tay |
| `docs/<slug>/copy-review.md` | Nhật ký rà lời: trước, sau, lý do | agent lời |
| `script/<slug>-art/` | `build_page.py`, `qa_page.mjs`, `qa_motion.mjs`, `qa_sheet.py`. Script vẽ, ráp tranh (`ink/`) và `scenes.json` không ở đây mà ở repo `../paint.biacung.com` (`projects/<slug>/scenes.json`) | tay |
| `../knowledge.biacung.com/<universe>/` | Thẻ tri thức (nhân vật, võ công, môn phái...). Đọc `README.md` của kho, tra qua script (`scripts/jy.mjs` cho Kim Dung) trước khi mở thẻ | repo kho tri thức, commit riêng |

Trang mới: chép `script/kim-dung-art/` sang `script/<slug>-art/`, đổi đường dẫn trong `build_page.py` (`PAGE`, `SCRIPT`, `IMG`), `qa_page.mjs` và `qa_motion.mjs` (đường `/story/kim-dung/`, thư mục `.cache/kim-dung-qa`, id chương dùng để vuốt thử) và `qa_sheet.py` (`QA`, `IMG`). Chép CSS, JS của Kim Dung làm khung rồi sửa. Nếu làm từ trang thứ hai trở đi, cân nhắc đưa `<slug>` thành tham số dòng lệnh thay vì chép.

## Loại màn

| Loại (`kind`) | Sân khấu | Chữ | Khi chữ tới (điện thoại) |
|---|---|---|---|
| `top` | Mở đầu, tranh cảnh đầu | Tiêu đề trang, một câu dẫn, chú thích cách đọc | Chữ có sẵn từ đầu |
| `scene` (mở một truyện) | Tranh cảnh 3 lớp | Dòng tên truyện, tiêu đề là một phát hiện, 2 đoạn, kết bằng móc câu | Chữ trên dải giấy mờ |
| `hero` (nhân vật) | Giấy trơn, chân dung nửa phải (máy tính) hoặc nửa dưới (điện thoại), tên chữ Hán dọc rất nhạt phía sau | Dòng "Nhân vật trong *truyện*", tên, dòng đặc điểm, bộ kỹ năng (tuyệt kỹ, binh khí), 2 đoạn | Chân dung lùi thành bóng mờ, chữ có quầng giấy; nhân vật có tranh nền (`scene`) thì dùng dải giấy |
| `link` (mối nối) | Giữ tranh trước, giấy trơn, hoặc một binh khí (`weapon`); trục thời gian là nhân vật chính | Dòng ngữ cảnh, tiêu đề, 1–2 đoạn | Tranh: dải giấy. Binh khí: lùi thành bóng mờ như chân dung |
| `roster` (bàn nhân vật phụ) | Tranh cảnh của truyện, làm tối (`dim`) | Tiêu đề, lời dẫn, một hàng nhân vật cuộn ngang như cuộn tranh | Cả hàng trên dải giấy (máy tính cũng dùng dải ngang hết màn, không dùng elip) |

Không màn nào có chiều cao cố định. Mỗi chương là khoảng tranh (`--room`), chữ, rồi đuôi (`--tail`); chương cuối đuôi dài 55svh. Chương bắt đầu khi đỉnh qua 55% màn; hình trên giấy trơn lùi khi chữ đầu qua 78%; chương thứ tự xếp lại trục khi đoạn hai qua 50%. Chi tiết và lý do ở `motion.md`.

### Bàn nhân vật phụ (`roster`)

Brief của trang cấm hộp sau chữ, nên bàn nhân vật không dùng thẻ có nền, viền hay bo góc. Lần đầu dựng bằng thẻ trắng có viền, người dùng chê "nhìn lạc quẻ chưa đẹp" (25/12/2026). Mẫu đã chốt:

- Mỗi nhân vật là một cột không khung: chân dung đứng trên giấy (cao `--ph`: 32svh điện thoại, 33svh máy tính, 27svh cửa sổ thấp dưới 760px), tên chữ Hán viết dọc màu son bên trái hình như lạc khoản trên tranh, rồi tên Việt đậm, câu móc, bộ kỹ năng có vạch mảnh phía trên. Mọi tên Việt nằm trên một hàng vì chân dung cùng chiều cao.
- Hàng chạy từ mép trái tới mép phải màn hình (`margin-right: calc(var(--edge) + 100% - 100vw)`), hai đầu mờ vào giấy bằng `mask-image`; người kế tiếp ló ra như một gợi ý, không bị cắt ngang giữa trang.
- Cuộn ngang có `scroll-snap`; script nới lề phải để mỗi lần dừng đều là một khung trọn (bốn người trên máy tính, một trên điện thoại), không còn mẩu cột thò ra ở mép trái.
- Điều khiển: mũi tên SVG cùng nét với icon khác của trang (không dùng ký tự ← →). Điện thoại: hàng dưới gồm hai mũi tên và một vạch mảnh, đoạn đỏ son là phần đang xem. Máy tính: hai mũi tên đứng ở hai đầu mờ, ngang tầm hình, nên hàng không cần thêm dòng dưới và vẫn lọt giữa menu và HUD ở 1366×650; mũi tên hết người thì ẩn. Mỗi lần bấm lật cả khung đang thấy.
- Trình đọc màn hình nghe câu "Người 1 đến 4, trong số 8" (chỉ ghi lại khi đổi). Nút đang được focus mà hết người thì trao focus cho nút kia trước khi tự tắt.
- Khi thêm bàn mới: chân dung nền trong suốt, nhân vật đứng giữa khung 3:4, chân sát đáy (khoảng trống trái 23–32% đủ chỗ cho tên Hán dọc).

## Builder (`build_page.py`)

- `FRAME`: danh sách `(id, kind, dict)`. Các khoá: `scene`, `year`, `to`, `when`, `novel`, `toc` (dòng mục lục), `han` (tên Hán của nhân vật), `dim`, `sub="1"` (dòng con trong mục lục).
- `BOOK`: id màn mở truyện → `[(tên Việt, tên Hán, năm viết)]`. Một truyện: chữ Hán đỏ son, tên in nghiêng, "viết năm N". Nhiều truyện: mỗi truyện giữ cả chữ Hán lẫn tên Việt, nhãn "Ba truyện ngắn" hoặc "Hai bộ", "viết A–B".
- `CTX`: dòng ngữ cảnh cho màn không mở truyện. Chuỗi thường là lời dẫn, chuỗi bắt đầu bằng `*` là tên truyện.
- Màn `hero` không có trong `BOOK`, `CTX` sẽ tự có dòng "Nhân vật trong *novel*".
- `ROSTER`: id màn → danh sách id nhân vật phụ, lời lấy từ `docs/<slug>/script/roster-*.md`.
- `OWN`, `ALT`: lời và chữ thay thế (alt) riêng cho từng màn.
- Chạy: `python3 script/<slug>-art/build_page.py`. Không sửa tay trong `<main>`: lần build sau sẽ ghi đè.

Mẫu một màn trong file lời:

```md
## a-thanh
- loại: nhân vật
- tiêu đề: A Thanh
- đặc điểm: Cô bé chăn dê học kiếm từ một con vượn trắng
- tuyệt kỹ: Việt nữ kiếm pháp
- binh khí: gậy trúc
- đoạn 1: ...
- đoạn 2: ...
- nguồn: people/a-thanh.md "Cuộc đời" ý 2–3
- ranh giới: không nói cô bỏ đi, ...
```

`nguồn` và `ranh giới` không lên trang, nhưng bắt buộc: mỗi dữ kiện phải trỏ được về thẻ, và mỗi màn phải ghi rõ điều không được nói.

## Phần ngoài `<main>`

- **Nhập môn từ bộ nào** (`#bat-dau`): mỗi mục là "Nếu bạn thích X → đọc Y". Viết bằng hình ảnh cụ thể của nhân vật hoặc truyện ("Thích nhân vật chính cầm bầu rượu hơn cầm kiếm"), không viết nhãn chung chung ("Thích một kẻ ham rượu").
- **Câu đối** (nếu có): luôn kèm dòng nghĩa tiếng Việt (`p.meaning`, "Đại ý: ..."). Mỗi chữ dẫn tới đúng màn của truyện đó.
- **Footer**: theo nền giấy của trang (`background: none`, viền mảnh phía trên, chữ `--ink-soft`), dạng `@BIACUNG.COM <năm>`. Không để nền trắng mặc định của site.
- Nút "Lên đầu trang" bằng tiếng Việt. Không có nút chia sẻ.

## Font chữ Hán

Font chỉ chứa những chữ trang dùng. Mỗi khi thêm chữ Hán (tên truyện, tên nhân vật, câu đối, builder, JS), cắt lại:

1. Gom mọi chữ Hán trong `story/<slug>/index.html`, `assets/js/<slug>.js`, `docs/<slug>/script/*.md`, `build_page.py`.
2. Tải `https://fonts.googleapis.com/css2?family=Yuji+Boku&text=<các chữ, mã hoá URL>`, lấy file woff2 trong CSS trả về.
3. Thay file trong `assets/font/<slug>/`, tăng `?v=` ở `@font-face`.
4. Kiểm bằng canvas: mọi chữ Hán trên trang vẽ bằng Yuji, không rơi về font hệ thống. Kết quả phải là 0 chữ thiếu.

Thêm `"Yuji KD"` vào biến `--text` để chữ Hán chen trong đoạn văn cũng dùng Yuji.

## Bộ nhớ đệm

Sau mỗi lần sửa CSS, JS: tăng `?v=YYYYMMDD-N` ở cả hai thẻ trong `<slug>/index.html`. Khi xem lại trong DevTools, mở trang kèm `?r=<số>` để không dính HTML cũ.

## Hiệu năng (mốc của Kim Dung)

- Lần tải đầu trên điện thoại khoảng 450–650 KB, LCP dưới 1 giây trên Fast 4G.
- Lướt hết trang với CPU chậm 4 lần: p99 khung hình dưới 16 ms, không tác vụ dài, CLS dưới 0,05.
- `qa_motion.mjs` (390×844, CPU chậm 4 lần): 0/60 vị trí dừng dở dang, 0% quãng cuộn chữ bị ghim, không khung nào trên 20ms khi vuốt, 1–4 lần ghi DOM mỗi khung (mốc đầy đủ ở `motion.md`).
- Chỉ preload tranh nền cảnh đầu. Script nạp tranh của chương trước, chương đang xem và hai chương sau. Chân dung trong bàn nhân vật để `loading="lazy"`, có sẵn `width`, `height` để không xô bố cục.
- Không có JS hoặc bật giảm chuyển động: trang đọc như bài viết thường, mỗi chương một tranh tĩnh, bàn nhân vật vẫn là danh sách cuộn ngang đọc được.

## Chia việc cho agent

- Agent vẽ (theo `ink-wash-art`, repo `../paint.biacung.com`) và agent lời chạy song song; mình giữ phần ráp và kiểm.
- Giao việc kèm đủ ngữ cảnh: đường dẫn file, luật trong `copy.md` hoặc `portraits.md`, danh sách cụ thể cần làm, cách báo kết quả.
- Agent vẽ bị giới hạn lượt thì ghi lại tấm nào đã xong, tấm nào dở vào `plan.md`, để phiên sau làm tiếp được.
- Kết quả của agent phải được kiểm lại bằng `qa.md` trước khi báo người dùng.

## Phát hành (chỉ khi người dùng bảo)

1. Xem `git status -sb` để biết nhánh đang checkout (phiên khác có thể đã đổi nhánh), commit đúng file của mình theo đường dẫn, rồi push ngay đúng nhánh đó; không ghi cứng tên nhánh.
2. Tạo PR vào `main`, hoặc dùng PR đã có. PR đang là draft thì `gh pr ready <số>` trước khi merge.
3. Merge (`gh pr merge <số> --merge`), giữ lại nhánh.
4. Deploy lên `biacung.com` (Worker `biacung-site`, xem `worker/README.md`): checkout `main`, `git pull`, rồi `npm run site:deploy`. Khi đã nối Workers Builds thì push `main` là tự lên: theo dõi lượt build trong Cloudflare tới khi thành công.
5. Kiểm trang thật bằng `curl`: HTML có đúng `?v=` mới, có các id màn mới, một ảnh mới trả về 200. Cloudflare có thể giữ bản cũ vài phút.
