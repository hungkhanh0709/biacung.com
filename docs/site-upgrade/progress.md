# Tiến độ làm đêm 26/12/2026

Người dùng giao lúc 01:50 ngày 26/12/2026: tự lập kế hoạch và làm từng bước tới khi xong, làm ở local và mở PR; không merge, không deploy. Thắc mắc thì theo [DoD.md](DoD.md), hai skill `impeccable` và `ui-ux-pro-max`, và trang `/kim-dung/`.

Các điểm còn mở ở plan mục 9 làm theo đề xuất trong plan (hướng C, menu, "Nhà sách", Bình chọn kèm `/vote/`, hero gọn và không ghim tay, Cloudflare trước). Người dùng duyệt lại trên PR.

Hết lượt dùng thì có cron mỗi giờ (phút 07) gọi lại phiên này để làm tiếp từ file này.

## Nhánh và PR

| Nhánh | Việc | PR |
|---|---|---|
| `feature/cloudflare-workers` (từ `main`) | Giai đoạn 1: build `dist/`, Worker `biacung-site`, `_headers`, 404, kiểm URL | [#132](https://github.com/hungkhanh0709/biacung.com/pull/132) |
| `feature/site-upgrade` (đã merge `feature/cloudflare-workers` vào) | Giai đoạn 2 đến 7: giao diện mới | [#133](https://github.com/hungkhanh0709/biacung.com/pull/133) |

## Các bước

`[x]` xong · `[~]` đang làm · `[ ]` chưa làm

### A. Cloudflare (nhánh `feature/cloudflare-workers`)

- [x] A1. `script/build-site.js`: chép theo danh sách cho phép vào `dist/`
- [x] A2. `wrangler.jsonc` ở gốc repo (Worker `biacung-site`, chưa gắn tên miền)
- [x] A3. `_headers` (không cần `_redirects`: `auto-trailing-slash` đã chuyển URL `.html` cũ)
- [x] A4. Trang 404 tạm
- [x] A5. `script/check-site-urls.js`: kiểm URL sitemap, URL cũ, file nội bộ
- [x] A6. Lệnh npm, test
- [x] A7. Chạy thử bằng `wrangler dev`, kiểm đủ URL
- [x] A8. Ghi cách deploy và chuyển tên miền vào `worker/README.md`
- [x] A9. Commit, push, mở PR

### B. Giao diện mới (nhánh `feature/site-upgrade`)

- [x] B1. Diện mạo: `DESIGN.md`, `tokens.css` (màu hợp logo và `/kim-dung/`)
- [x] B2. Header, menu, tìm nhanh, footer dùng chung; script chèn vào mọi trang
- [x] B3. `story.js`, `story.css`: cơ chế kể chuyện theo luật của `/kim-dung/`
- [x] B4. Trang chủ: hero tự chọn lúc build, khúc cuộn 4 khối
- [x] B5. Trang Ôn truyện `/on-truyen/`, trang 404
- [x] B6. Chi tiết sách: danh sách phiên bản thành khúc cuộn
- [x] B7. Series: danh sách, một bộ (kệ sáng dần)
- [x] B8. Tìm kiếm
- [x] B9. Vinh danh, 126 trang năm, Giới thiệu
- [x] B10. Bình chọn: trang danh sách `/vote/`, trang từng cuộc
- [x] B11. Chauchaubook (giữ xanh rêu)
- [x] B12. Kim Dung: chỉ nối menu
- [x] B13. Kiểm toàn site theo DoD mục 5, sửa theo loại lỗi
- [x] B14. Commit, push, mở PR

## Nhật ký

- 01:55 · Lập kế hoạch, đặt cron.
- 02:05 · Xong A1 đến A9. `npm test` 126 pass; `release:check` exit 0; `site:check` qua `wrangler dev`: 575 URL sitemap, 11 URL cũ, 20 file nội bộ đều đạt. Mở PR #132. Test bình chọn hỏng vì poll Andersen đóng lúc 00:00 26/12: ghim đồng hồ trong test (commit riêng).
- 02:06 · Merge `feature/cloudflare-workers` vào `feature/site-upgrade` để giao diện mới chạy được trên Worker. Bắt đầu B1.
- 02:30 · Xong B1 đến B5 và B10: `DESIGN.md` (thế giới “bìa vải và ép nhũ”), header/menu/tìm nhanh/footer dùng chung qua `partials/` và `script/build-partials.js` (139 trang), `story.js` theo luật `/kim-dung/`, trang chủ 4 khối với hero tự chọn (hôm nay: Hoàng Tử Bé, Thái Hà, 25/12), `/on-truyen/`, `/vote/`, `404.html`. Trang từng cuộc bình chọn đã mang khung mới, phần thân rà ở B13.
- 02:35 · `npm test` 138 pass; `release:check` exit 0. Commit theo nhóm, push. Bắt đầu B6.
- 02:42 · Xong B6: “N Phiên Bản Bìa” gom theo năm, sân khấu bìa dính bên cạnh (điện thoại: ở trên), dòng phiên bản thêm giá trị hình thức; khối “Phiên bản đang xem” giữ vị trí cũ, trên máy tính trượt đè sân khấu. Kiểm 390, 1366, 1440; đổi phiên bản vẫn cập nhật `&edition=`. `npm test` 138 pass.
- 02:45 → 03:20 · Ngắt quãng (nhiều khả năng do giới hạn phiên, reset 03:00); cron gọi lại lúc 03:07, làm tiếp từ 03:24.
- 03:24 · Bắt đầu B7 (series).
- 03:28 · Xong B7: trang một series có khúc “lên kệ” theo năm (tối đa 6 nhịp, thêm nhịp “Sắp phát hành”), số viết `(N tác phẩm)`, gáy cắt từ bìa và bấm được; bộ dưới 4 tác phẩm (Dune) vào lưới ngay. CSS kệ tách ra `shelf.css` dùng chung với trang chủ. Thẻ ở `/series` giữ ảnh series tuyển sẵn: xếp chồng 3 bìa cần tải thêm khoảng 60 file JSON, chưa làm.
- 03:30 · Xong B8: ô tìm lớn ở đầu trang tìm kiếm (chữ “Tìm kiếm” cũ thành nút), lưới 5 cột trên màn rộng, mỗi lần 20 kết quả cho đủ hàng.
- 03:34 · Xong B9: trục thập niên dính ở `/award/` và 126 trang năm (máy tính cột trái, điện thoại dải ngang), mũi tên năm trước/sau trong mỗi năm; trang Giới thiệu: tranh ép nhũ trên nền vải dính bên trái, 4 đoạn thành các nhịp, 3 con số như hàng bảng. `npm test` 138 pass.
- 03:35 · Bắt đầu B11 (Chauchaubook).
- 03:38 · Xong B11: “02 · Quy trình” thành khúc cuộn trên nền xanh rêu, ảnh từng bước lấy lại từ ảnh có sẵn trên trang (cần bạn duyệt cặp bước–ảnh). Trang giữ xanh rêu. `.chauchaubook-main` đổi `overflow: hidden` sang `clip` (cùng loại lỗi với `/award/`).
- 03:41 · B12: thanh trên của `/kim-dung/` thêm “Bìa Cứng / Ôn truyện”; chạy `qa_page.mjs` trong nền.
- 03:50 · B13: script QA toàn site (21 trang × 390, 375, 768, 1366, 1440): không tràn ngang, không lỗi console, không ảnh hỏng, không phần dính bị chặn. Sửa: `page-loader.js` không tải GIF ẩn nữa (trang trong thư mục báo 404). Trang từng cuộc bình chọn: nút “Gửi bình chọn” dính đáy kèm tên bìa đã chọn. `release:check` qua. Rà chữ so với `main`: chữ mới chỉ có “Nhà sách”, “Không tìm thấy trang” và mô tả meta của `/vote/` (chờ duyệt). `impeccable detect`: cảnh báo còn lại là của trang cũ (nút cam Andersen 3.0:1, eyebrow ở hero bình chọn) hoặc báo nhầm (chấm menu, ảnh chờ JS).
- 03:51 · Đo nhịp khúc cuộn ở trang chủ, chi tiết sách, series, Chauchaubook (cuộn nhanh xuống rồi lên): hai lần đổi cảnh cách nhau ít nhất 1,95 s, dừng đúng cảnh cuối; giảm chuyển động thì đổi ngay.
- 03:55 · Xong B12: `qa_page.mjs` (375, 390, 1366, 1440) không báo lỗi; thêm 320 px: hai link cao 44 px, một dòng, không tràn. Commit, push.
- 04:46 · Rà lại DoD mục 5 rồi commit `e8a0a753`:
  - tắt JS: mọi khúc cuộn đọc đủ, mỗi nhịp có ảnh riêng; trang năm Vinh danh và lựa chọn bình chọn vốn do JS vẽ, như `main`;
  - bàn phím: menu mở bằng Enter, Escape đóng và trả focus. Lỗi tìm ra: khi Tab, nhất là Shift+Tab, phần tử được focus có thể nằm dưới header, sân khấu, trục thập niên hoặc nút gửi bình chọn. `nav.js` nay đẩy trang cho lộ ra; đo lại 13 trang × 390, 1440, hai chiều: 0 phần tử bị che;
  - mô tả meta của `/vote/` đổi sang câu mô tả site có sẵn, không còn chữ mới cần duyệt;
  - form và API nhập sách không đổi so với `main`;
  - hiệu năng điện thoại (Slow 4G, CPU ×4): trang chủ tải 37 ảnh, 5,5 MB ngay lần đầu. Ảnh sân khấu và gáy kệ nay tải theo cảnh (`data-src`, `data-cover` trong `story.js`), sau sự kiện `load`, qua bản 480 px của Cloudflare trên biacung.com; hero có preload sinh lúc build. Lần đầu còn 4 ảnh; LCP 3,3 s → 2,2 s (server local có gzip), CLS 0,001.
- 04:47 · B14: mở PR [#133](https://github.com/hungkhanh0709/biacung.com/pull/133). So với `main` cùng điều kiện, còn 4 chỗ kém: `/series` LCP 11,5 s (`main` 0,69 s), `/chauchaubook` LCP 4,1 s (0,64 s), `/about` CLS 0,198 (0,001), `/award/` CLS 0,32 (0,15). Làm tiếp trên PR này.
- 05:11 · Commit `12286f6e`, sửa 4 chỗ kém `main` (đo kiểu điện thoại, ảnh JS qua bản thu nhỏ giả lập Cloudflare, `main` đo cùng cách):
  - `/about` CLS 0,198 → 0: chữ chạy dòng lại khi font Google về; `tokens.css` thêm font dự phòng khớp số đo (đo trong Chrome trên chữ Việt), dùng cho mọi trang;
  - `/award/` CLS 0,32 → 0,015, trang năm 0,31 → 0,003: footer hiện trước rồi bị đẩy đi; giữ sẵn một màn cho phần JS vẽ;
  - `/chauchaubook`: LCP 0,65 s, ngang `main` (lần đo 4,1 s trước là do font dự phòng lệch số đo làm ảnh thành LCP);
  - `/series` (danh sách) và `/search`: 4 bìa đầu tải ngay, 2 bìa đầu ưu tiên cao. `/series` vẫn 3,9 s vì chuỗi JSON trước khi vẽ thẻ, giống `main`; ghi đề xuất dựng sẵn lúc build vào PR.
  - QA toàn site chạy lại: không tràn, không lỗi console, không ảnh hỏng. `npm test` 138 pass, `release:check` qua. Cập nhật mô tả PR #133.

## Vòng 2 (26/12/2026, sáng): sửa theo phản hồi

Phản hồi lúc 10:15 (ảnh trong `feedback/`):

1. Ảnh lấy từ internet có nền không như ý, đặt lên khung vải tím trông lạc lõng.
2. Nhiều lỗi giao diện:
   - sân khấu tím trống hoặc ảnh lệch ở chi tiết sách, danh sách series;
   - khối "Phiên bản đang xem" đè lên sân khấu.
3. Hero trống: đưa lại câu cũ "Mỗi bìa sách là một tác phẩm nghệ thuật." và dòng "Nơi tụ lại của những cuốn sách không chỉ để đọc, mà còn để giữ." (bạn chọn lúc 10:40).
4. Khối Sách Bộ ở trang chủ cố định một bộ (Đông A Classic hoa văn). Bạn muốn khối này đổi bộ, hoặc dùng cách trình bày khác.
5. Bình Chọn và Vinh Danh chưa đúng wireframe đã chốt. Cần rà mọi trang với wireframe.

Rà lại thì thấy đêm qua có trang mới đổi khung chung, phần thân vẫn bố cục cũ: Vinh danh, trang năm, trang từng cuộc bình chọn, Chauchaubook. Có trang lệch wireframe ở từng phần, ghi ở các bước dưới.

### Các bước

- [ ] R1. Cách đặt ảnh dùng chung, cho ảnh nền nào cũng hợp trang. Bìa là tác phẩm, luôn hiện đúng như file gốc:
  - không hoà màu (`mix-blend-mode`), không lọc màu, không làm mờ, không cắt;
  - bỏ khung vải và khung trắng có bóng sau ảnh;
  - mỗi ảnh giữ đúng hình dạng của nó trong một ô cố định, có đường viền mảnh (`--picture-edge`) để nền trắng vẫn có mép gọn trên giấy;
  - riêng tranh thuỷ mạc của site (Ôn truyện, Kim Dung) vẫn hoà vào giấy như trang `/kim-dung/` đã duyệt.
- [x] R2. Trang chủ:
  - hero nền giấy, có câu cũ;
  - sân khấu không khung;
  - khối Sách Bộ: mỗi nhịp một bộ, bộ nào vừa có sách mới thì đứng trước (tự đổi khi build);
  - nhịp Bình Chọn đủ chữ như wireframe;
  - hàng 12 bìa không bị cắt.
- [x] R3. Chi tiết sách (wireframe 02):
  - phần đầu không khung hộp;
  - phiên bản xếp 2 cột trên máy tính;
  - "Phiên bản đang xem" mở ngay dưới dòng đang chọn, không đè sân khấu.
- [x] R4. Danh sách series (wireframe 03):
  - bỏ sân khấu trống;
  - thẻ 3 bìa xếp chồng, bìa lấy từ file sinh lúc build;
  - giữ câu giới thiệu.
- [x] R5. Một series (wireframe 04):
  - kệ có trục năm;
  - mỗi nhịp hiện bìa các cuốn mới của năm đó;
  - lưới 6 cột.
- [x] R6. Tìm kiếm (wireframe 05): tiêu đề và ô tìm cùng hàng, lưới 6 cột.
- [x] R7. Vinh danh `/award/` (wireframe 06):
  - mỗi năm một hàng 5 thẻ;
  - trục thập niên dính bên trái, điện thoại là dải ngang;
  - giữ chữ.
- [x] R8. 126 trang năm `/award/<năm>/` (wireframe 07):
  - tiêu đề "Giải thưởng sách và văn học <năm>", nút năm trước và sau;
  - mục lục giải dính bên trái;
  - Nobel một khối lớn, các giải khác thành ô.
- [x] R9. Trang từng cuộc bình chọn (wireframe 08):
  - lưới 4 cột, nút "Chọn bìa này" / "Đã chọn bìa này" trong thẻ;
  - "Bảng xếp hạng" bên phải;
  - điện thoại có thanh gửi dính đáy.
- [x] R10. `/vote/` (wireframe 08b):
  - cuộc đang mở thành khối lớn, có dòng nhỏ, số bìa, số phiếu, hạn chót;
  - cuộc đã đóng thành ô, có "Dẫn đầu".
- [x] R11. Chauchaubook (wireframe 09): "02 · Quy trình" nền sáng xanh rêu, ảnh dính bên trái, các bước thành thẻ bên phải.
- [x] R12. Giới thiệu, Ôn truyện, Tác phẩm, 404: so lại với wireframe từng chi tiết.
- [x] R13. Rà toàn site bằng ảnh chụp từng nhịp cuộn (390, 375, 1366, 1440), so từng trang với wireframe; `npm test`, `release:check`.

### Nhật ký vòng 2

- 10:15 · Nhận phản hồi. Chụp từng nhịp cuộn của 16 trang ở 390 và 1440, chụp wireframe từng mục để so.
- 10:50 · R2 xong. Hero nền giấy có lại câu cũ, ảnh bìa lớn bên phải (cách đặt ảnh sửa lại ở dòng 11:19). Sách Bộ: ba kệ của ba bộ vừa có sách mới (lúc này 50 Năm Fahasa, Dấu Ấn 10 Năm Omega+, Văn Mới Đông A), gáy mang màu chính của bìa, cuốn mới nhất quay mặt ra, có dải ruy băng; nhịp cuối là tủ ghép ba kệ, bên cạnh là 4 bộ chọn sẵn dạng 3 bìa xếp chồng. Bình Chọn có hạn chót ngay cả khi API không trả lời; dòng nhỏ "15 bộ · Xuân Thu → Càn Long" lên trên tựa; "Bình chọn ngay", "Xem thêm" thành nút viền như wireframe.
- 11:05 · R3 xong. Chi tiết sách: phần đầu bỏ khung hộp, bìa 3 phần, chữ 7 phần. Mỗi năm là một nhịp, sân khấu hiện bìa mới nhất của năm. Dòng phiên bản xếp 2 cột, khối "Phiên bản đang xem" mở dưới cặp dòng đang chọn, nằm trong cột danh sách nên không đè sân khấu. Ảnh trong dòng và ảnh phụ bỏ khung trắng. Danh sách chỉ vẽ lại khi đổi giữa bố cục điện thoại và máy tính, không vẽ lại mỗi lần thanh địa chỉ điện thoại ẩn hiện.
- 11:10 · Bạn báo bìa bị tối và nhoè (ảnh Bố Già). Nguyên nhân: cách đặt ảnh ở R1 dùng `multiply` để nền trắng hoà vào giấy, lại thêm một bản sao ảnh làm mờ phía sau, nên bìa bị nhân với chính bản mờ của nó. Lỗi của cách làm, không phải của skill. Lúc kiểm chỉ xem bố cục, không so màu với ảnh gốc.
- 11:19 · Sửa toàn site. Bỏ `multiply` và bản sao làm mờ khỏi mọi bìa và ảnh chụp. Lưới Tìm kiếm và Series thôi cắt bìa (`object-fit: cover`) và bỏ khung có bóng; hàng 12 bìa bỏ dải mờ ở mép phải. Kiểm bằng script: trang chủ, Chi tiết, Tìm kiếm, Series, Vinh danh, Tác phẩm không còn ảnh bìa nào bị hoà màu, lọc, làm mờ hay cắt. Còn các trang Bình chọn cắt bìa, sẽ sửa ở R9 và R10. So điểm ảnh chụp trên trang với file gốc: chênh trung bình 1 đến 3 trên 255, chỉ là sai số khi thu nhỏ; ảnh có hồ sơ màu Display P3 cũng hiện đúng.
- 11:39 · R4 và R5 xong.
  - Danh sách series: sân khấu tím trống là do `.js .story { display: grid }` đè thuộc tính `hidden`, đã sửa cho mọi trang dùng story. Câu giới thiệu đứng riêng, dòng "Hiển thị tất cả 20 series" nhạt hơn ngay trên lưới. Thẻ bộ là 3 bìa xếp chồng của 3 tác phẩm đầu bộ, lấy từ `data/book-catalog.json` như trang chủ. Lưới 5 cột trên máy tính, 2 cột trên điện thoại. Hiện đủ 20 bộ, bỏ nút "Xem thêm" vì câu đã nói "tất cả".
  - Một series: mô tả bộ (dữ liệu) dưới tên bộ; mô tả nhiều đoạn (Trăm năm Nobel) hiện đoạn đầu, còn lại mở bằng "Xem thêm". Kệ 6 phần, các nhịp 4 phần như wireframe; gáy mang màu bìa như trang chủ; dưới kệ là trục năm, năm đang chiếu in đậm. Mỗi nhịp là một thẻ: năm, "(N tác phẩm)", bìa các cuốn mới của năm đó (tối đa 4, điện thoại 3); thẻ ở vạch đọc có vạch tím bên trái. Lưới phiên bản 6 cột trên máy tính, 3 cột trên điện thoại.
  - Bộ 0 tác phẩm chỉ còn câu "Series này hiện chưa có tác phẩm nào.", bỏ hộp lộ chữ kỹ thuật `work_ids`.
  - Thẻ sách trên điện thoại (Tìm kiếm, Series, Tác phẩm) thôi là tấm nền trắng có bóng, thành lưới bìa đứng trên giấy như máy tính. Nhãn "Sắp phát hành" canh giữa theo chữ.
  - Kiểm bằng script: /series và các trang một series không có bìa nào bị hoà màu, lọc, làm mờ hay cắt, ở cả 1440 và 390.
- 12:29 · R6 đến R10 xong.
  - Tìm kiếm: tiêu đề và ô tìm cùng hàng; chưa nhập gì thì hiện câu gợi ý cũ; lưới 5 cột (6 cột từ 1200px), điện thoại 2 cột. Nhãn "Sắp phát hành" thôi đè lên góc bìa, nằm dưới chữ.
  - Vinh danh `/award/`: phần đầu theo wireframe, bỏ biểu tượng lớn và kiểu bấm mở từng năm. Mỗi năm một hàng, mỗi giải một thẻ nhỏ (ảnh, tên giải, người hoặc sách đoạt giải); các năm xưa chỉ có Nobel thì xếp cạnh nhau theo thứ tự, không còn hàng trống. Trục thập niên dính bên trái, điện thoại là dải ngang; bấm thập niên thì cuộn tới. Link cũ `/award/#year-2025` tự mở `/award/2025/`.
  - 126 trang năm: tiêu đề "Giải thưởng sách và văn học <năm>", nút "‹ 2024" "2026 ›", mục lục giải dính bên trái. Nobel một khối lớn (chân dung 3 phần, chữ 7 phần); Pulitzer, Booker, Goncourt thành ô cạnh nhau; Goodreads Choice Awards đủ các hạng mục ở dưới. Điện thoại: mỗi giải một chương như cũ. Giữ đủ nhãn và câu.
  - Từng cuộc bình chọn: lưới 4 cột cạnh "Bảng xếp hạng" (điện thoại 2 cột). Cả thẻ là vùng chạm; trong thẻ có nút "Chọn bìa này", chọn rồi thành "Đã chọn bìa này". Kính lúp và "Xem chi tiết ↗" chuyển xuống dưới tên, không đè lên ảnh. Chọn xong thì thanh "Gửi bình chọn" dính đáy kèm tên bìa; gửi xong thanh giữ câu "Cảm ơn bạn!..." và trên điện thoại có nút "Xem kết quả". Thẻ đã bầu hiện "Phiếu của bạn" ở chỗ nút. Ảnh đầu trang thôi viền trắng, thôi xoay; cuộc đã đóng không còn làm mờ các bìa. Số liệu đầu trang theo wireframe: số trên, tên dưới, có thêm số phiếu. Cuộc Chauchaubook giữ màu xanh rêu.
  - `/vote/`: cuộc đang mở thành khối lớn với chính ảnh đầu trang của cuộc (3 bìa xếp chồng), dòng nhỏ "Bình chọn cộng đồng · ...", số bìa, số phiếu, "đến hết 20/01", nút "Bình chọn ngay". Cuộc đã đóng thành ô: ảnh nhỏ, "Dẫn đầu" và tên lựa chọn thắng, số phiếu, "Xem kết quả". API lỗi thì vẫn hiện danh sách, chỉ ẩn số. Thêm test cho phần sinh trang này (6 test).
  - Sửa chung: khung ảnh `.pic-box` bị ảnh dọc kéo cao quá tỉ lệ; đã khoá đúng tỉ lệ. Đo 231 khung trên trang chủ, Vinh danh, Series, hai trang bình chọn: đều đúng tỉ lệ, ảnh nằm trọn, giữ dạng file.
  - Kiểm bằng script: Vinh danh (183 ảnh), Tìm kiếm, Tác phẩm không có ảnh nào bị hoà màu, lọc, làm mờ hay cắt; không tràn ngang, không lỗi console ở 1440 và 390.
- 13:22 · R11, R12 xong.
  - `/chauchaubook`:
    - hero: ảnh Không Gia Đình hiện trọn hình như file, bỏ khung polaroid, bỏ xoay, bỏ băng dính; chữ 4 phần, ảnh 6 phần;
    - ảnh chân dung, 3 ảnh xưởng, ảnh nguyên phụ liệu thôi bị phóng to và cắt;
    - "02 · Quy trình" chuyển sang nền xanh rêu nhạt. Ảnh bước đang đọc dính bên trái, 5 bước thành thẻ bên phải, thẻ đang đọc có vạch rêu đậm bên trái. Ảnh sân khấu tải sau trang (`data-src`);
    - "04 · Tuyển chọn": lưới 6 bìa (điện thoại 3 cột), chữ dưới ảnh, không chữ đè lên ảnh. Giữ Babel, Namiya, Giết con chim nhại, thêm Anna Karenina, My Cousin Rachel, Khu Vườn Ngôn Từ (3 bìa ở đầu trang bình chọn). Ảnh là ảnh chính của từng edition. "Xem toàn bộ tác phẩm →" đặt dưới lưới;
    - lệch wireframe một chỗ: trên điện thoại hai nút vẫn ở ngay dưới chữ, ảnh ở sau. Nếu ảnh đứng trước như wireframe thì nút rơi xuống dưới màn đầu, và ảnh (256 KB, còn đang tải) thành LCP: 4,1 s so với 0,74 s.
  - `/chauchaubook/works/`:
    - nền xanh rêu;
    - bấm ảnh thì xem ảnh lớn ngay trên trang, gồm mọi ảnh của edition. Nút ‹ › ✕ có nhãn "Ảnh trước", "Ảnh sau", "Đóng" như trang bình chọn, kèm link "Xem chi tiết ↗". Dùng được bằng bàn phím: Enter mở, mũi tên chuyển ảnh, Esc đóng và trả focus về ảnh;
    - tên sách vẫn là link sang trang chi tiết;
    - bỏ màn loader, chỉ còn khung xương.
  - `/about`:
    - câu chào "Xin chào, (chúng) tôi là biacung.com – sách bìa cứng." thành tiêu đề lớn, bỏ tiêu đề "Bìa Cứng" (wireframe 11 không có);
    - 3 đoạn thành 3 thẻ, thẻ đang đọc có vạch tím;
    - tranh vuông, dính bên trái.
  - `/on-truyen/`: dòng "15 bộ · Xuân Thu → Càn Long" lên trên tên truyện.
  - 404: nút "Mở trang tìm kiếm" xuống dưới ô tìm.
  - Trang năm Vinh danh:
    - CLS 0,195 → 0, vì ảnh chân dung không còn để khung cao 0 trước khi tải;
    - chân dung dùng bản 480 px của Cloudflare (trên biacung.com) và được preload từ lúc mở trang. LCP 3,2–4,5 s → 2,0–2,6 s (đo kiểu điện thoại, giả lập Cloudflare);
    - `main` cùng cách đo: LCP 0,7 s (ảnh tải lười nên chưa được tính), CLS 0,11–0,17.
  - Sửa `detail.js` cho Safari cũ: dùng `addListener` khi không có `addEventListener` (test `publication-date` bắt được).
  - Thêm test: tác phẩm đã phát hành nhưng không rõ ngày đứng đầu kệ.
- 13:41 · R13 xong.
  - Trang series: CLS 0,73 → 0–0,046. Trước đây kệ hiện lên ở trên đẩy lưới khung xương xuống. Nay trong lúc tải ẩn dòng tóm tắt, thông báo trống và lưới; `main` giữ cao tối thiểu một màn nên series ngắn không làm footer nhảy.
  - `/chauchaubook/works/`: 4 bìa đầu tải ngay, 2 bìa đầu ưu tiên cao.
  - Kiểm tra:
    - `npm test`: 145/145;
    - `release:check`: qua, chỉ còn 16 cảnh báo "missing publisher" có từ trước, không đổi file dữ liệu;
    - chụp từng nhịp cuộn 16 trang ở 390, 375, 1366, 1440: không tràn ngang, không lỗi console (trừ trang 404 trả mã 404 như mong đợi);
    - ảnh bìa và ảnh chụp trên cả 16 trang: không blend, filter, mờ, cắt hay đè chữ. Chỉ hình gấu nét vẽ ở `/about` giữ `invert` như `main` vì đó là tranh của site;
    - tắt JS (390 và 1440, 10 trang): đọc được hết nội dung;
    - LCP / CLS (điện thoại, Slow 4G, CPU ×4, giả lập Cloudflare):

      | Trang | LCP | CLS |
      |---|---|---|
      | `/` | 1,76 s | 0 |
      | `/award/` | 0,72 s | 0,008 |
      | `/award/2026/` | 2,27 s | 0 |
      | `/about` | 0,74 s | 0,001 |
      | `/chauchaubook` | 0,76 s | 0,002 |
      | `/vote/` | 2,28 s | 0,04 |
      | `/vote/chauchaubook/` | 0,72 s | — |
      | `/on-truyen/` | 1,3 s | 0 |
      | `/detail` (Bố Già) | 5,85 s (`main` 5,99 s) | 0,035 |
      | `/search?q=kim` | 3,95 s (`main` 4,02 s) | 0,019 |
      | `/chauchaubook/works/` | 3,9 s (`main` 0,73 s vì tiêu đề là LCP) | 0 |

    - còn trên 2,5 s: `/detail` và `/search` (bằng `main`, do chuỗi tải JSON), `/chauchaubook/works/` (bìa chỉ có sau 16 file JSON), `/award/1904/` 2,59 s.

## Vòng 3 (26/12/2026, chiều): sửa theo phản hồi

Phản hồi lúc 13:45 (ảnh trong `feedback/`):

1. Menu "Nhà Sách" đổi thành `"Nhà" Sách`, chữ "Nhà" nằm trong ngoặc kép.
2. Trang `/search` có hai ô tìm kiếm. Chỉ giữ ô trên menu.
3. Trang chi tiết: ảnh của phiên bản đang chọn quá nhỏ, chưa xứng với "nơi trưng bày tác phẩm nghệ thuật".
4. Mỗi lần tìm ra 16 kết quả, 6 cột nên dòng cuối trống 2 ô. Trang khác (`/search?q=NXB Trẻ`) lại ra 20. Cần số kết quả mỗi lượt chia hết cho số cột: 5 cột × 3 dòng = 15, hoặc 5 × 4 = 20. Áp dụng cho mọi lưới sách.
5. Ảnh trong danh sách cao thấp không đều, ở nhiều trang và nhiều danh sách. Nguồn ảnh lấy từ internet nên không kiểm soát được, nhưng cần cách hiển thị để giảm tối đa sự lệch này.

### Các bước

- [x] S1. Menu `"Nhà" Sách` ở mọi trang.
- [x] S2. `/search` bỏ ô tìm trong trang, dùng ô trên menu (điền sẵn từ khoá đang tìm).
- [x] S3. Chi tiết: ảnh phiên bản đang chọn lớn hơn hẳn.
- [x] S4. Lưới sách: số cột 5 / 4 / 2, mỗi lượt 20 kết quả, dòng nào cũng đầy (trừ lượt cuối).
- [x] S5. Cách hiển thị ảnh danh sách cho đều, không hoà màu, không lọc màu.
- [x] S6. Rà toàn site, `npm test`, `release:check`, báo lại.

### Nhật ký vòng 3

- 13:50 · Nhận phản hồi, ghi các bước. Có thể chạm giới hạn token; đặt lịch tự quay lại sau 15:10.
- 14:08 · Bạn tạm commit (`feat: tmp commit`) và chuyển sang nhánh nhập sách; phiên làm việc dừng giữa S5.
- 20:16 · Về lại nhánh `feature/site-upgrade`, làm tiếp. S1–S6 xong.
  - S1: menu `"Nhà" sách` (chữ in hoa trên menu: `"NHÀ" SÁCH`), sửa ở `partials/header.html`, có ở cả 139 trang.
  - S2: `/search` chỉ còn ô tìm trên menu. Ô đó điền sẵn từ khoá đang tìm; mở ra thì chữ được chọn sẵn để gõ đè. Dòng kết quả ghi rõ từ khoá: "Tìm thấy 39 phiên bản sách phù hợp “NXB Trẻ”".
  - S3: thẻ "Phiên bản đang xem" chia 11/9, ảnh bên trái cao tới 68% màn hình (34rem), chữ một cột bên phải. Ảnh trên máy tính từ 208 × 278 px lên 380 × 507 px. Trên điện thoại ảnh rộng hết thẻ (336 × 448 px, trước là 204 × 271 px). Khung ảnh cao cố định nên đổi ảnh phụ không làm trang giật.
  - S4: mọi lưới sách (Tìm kiếm, Series, Tác phẩm) có 5 cột trên máy tính, 4 cột trên máy tính bảng, 2 cột trên điện thoại; mỗi lượt 20 kết quả. Trang Tác phẩm có đúng 16 bìa nên dùng 4 cột, dòng nào cũng đầy.
  - S5, ảnh danh sách cho đều, bằng ba cách. Bìa không bị hoà màu, lọc màu hay làm mờ:
    - `assets/js/picture-trim.js` (mọi trang): ảnh sách vuông hoặc ngang có lề nền một màu (trắng, xám, đen) được bỏ phần lề, chỉ giữ cuốn sách và một đường viền mỏng của nền. Ảnh dọc để nguyên, vì bìa scan thẳng có thể có lề của chính nó. Chỉ áp dụng trong khung cố định, nên không làm trang giật. Trên dữ liệu hiện có, 363/706 ảnh đại diện có lề một màu. Ví dụ: bộ "Khái lược những tư tưởng lớn" 35/35 ảnh, "Đông A Classic (hoa văn)" 37/41.
    - Khung ảnh trong lưới đổi từ 4:5 (hoặc 3:4) sang 6:7. Đo trên 706 ảnh, tỉ lệ ảnh bị thấp hẳn giảm từ 36% xuống 23%, ảnh bị hẹp chỉ 7%.
    - Series đa số là ảnh chụp ngang (Việt Nam Danh Tác – Thơ, Đông A Classics bìa vải) dùng khung 4:3 cho cả lưới, nên mọi ảnh cùng chiều cao. Danh sách series này do `script/generate-picture-shapes.js` tính sẵn lúc `npm run build`, từ kích thước ghi ở phần đầu file ảnh (khớp với PIL trên 1972/1972 ảnh), ghi vào `data/picture-shapes.json`; audit báo nếu file cũ. Thêm 2 test.
  - Series: CLS 0,29 khi mạng chậm (footer hiện dưới tiêu đề rồi bị đẩy xuống) → 0,01, nhờ đặt chiều cao tối thiểu bằng CSS ngay từ đầu.
  - Kiểm tra:
    - `npm test` 147/147; `release:check` qua, không đổi file dữ liệu;
    - chụp 16 trang ở 1440 và 390: không tràn ngang, không lỗi console (trừ API bình chọn chưa chạy và trang 404);
    - tắt và bật `picture-trim.js` cho kết quả CLS, LCP như nhau.
- 20:45 · Bạn thấy khó hiểu vì sân khấu bên trái trang chi tiết hiện bìa mới nhất của năm (Bố Già bìa mềm) trong khi đang chọn S500: hai ảnh lớn của hai phiên bản khác nhau đứng cạnh nhau. Bạn chọn: sân khấu hiện đúng phiên bản đang chọn, chưa chọn thì hiện bản đầu tiên.
  - Máy tính: cột trái (9 phần, danh sách 11 phần) thành tủ kính dính trên màn hình: ảnh lớn của phiên bản đang chọn, dải ảnh phụ, dòng tên lấy từ dữ liệu ("Bố Già · S500"). Bấm phiên bản khác hoặc ảnh phụ thì tủ kính đổi theo; ảnh đứng sát đáy, ngay trên dải ảnh phụ. Thẻ "Phiên bản đang xem" chỉ còn thông tin, hai cột (máy tính bảng một cột).
  - Điện thoại: bỏ sân khấu; ảnh lớn và ảnh phụ nằm trong thẻ ở đầu danh sách. Đổi khổ màn hình thì ảnh chuyển chỗ, không tải lại.
  - Không còn đổi ảnh theo năm khi cuộn: lệch wireframe 02 (bạn đã chọn). Trang chi tiết thôi tải `story.js`, `story.css`.
  - Kiểm tra: `npm test` 147/147; Bố Già chọn bản đầu, S500, ảnh phụ, cuộn xuống, đổi sang điện thoại rồi về: tủ kính luôn đúng phiên bản trên URL, không lỗi console; CLS 0 (điện thoại có giới hạn mạng, máy tính khi cuộn).
- 27/12 · Gom các trang truyện về `/story/` để sau này thêm `/story/tam-quoc/`, `/story/54-dan-toc/`...
  - "Ôn truyện" `/on-truyen/` → `/story/`. Trang này chưa phát hành nên không cần chuyển hướng.
  - Kim Dung `/kim-dung/` → `/story/kim-dung/`. Link cũ đã chia sẻ nhiều nơi nên vẫn dùng được:
    - GitHub Pages: `kim-dung/index.html` chỉ còn là trang chuyển hướng (meta refresh, `location.replace` giữ `?` và `#chương`, canonical sang URL mới, `noindex`, giữ thẻ og cho ảnh xem trước);
    - Worker: `cloudflare/_redirects` trả 301.
  - Đã đổi canonical, og, JSON-LD, menu, footer, trang chủ, `data/on-truyen.json`, sitemap, các script build, audit, QA, cùng README, DESIGN, PRODUCT, `worker/README.md` và skill `story-scroll-page` (trang mới đặt ở `story/<slug>/`). Ảnh, CSS, JS, `data/kim-dung/` giữ đường cũ.
  - Kiểm tra: `npm test` 147/147; `release:check` qua; Worker trên máy: `site:check` qua (577 URL sitemap, 15 URL cũ), `/kim-dung`, `/kim-dung/`, `/kim-dung/index.html` → 301 `/story/kim-dung/` (giữ query); Chrome qua `npm start`: `/kim-dung/#a-thanh` tới đúng chương, `?utm=fb#viet-nu` giữ nguyên, tắt JS vẫn chuyển, không lỗi console.
- 27/12 · Bạn thấy tranh mục Ôn Truyện trên trang chủ xấu. Lý do: tranh ngang 1200×773 bị cắt vào cột dọc của máy tính, chỉ còn khúc giữa (cành tùng, đá), mất người, mặt trời, núi.
  - Máy tính dùng bản dọc của cùng cảnh: màn đầu trang Kim Dung, ghép ba lớp `hero-{bg,mid,fg}-p` thành `assets/img/story/kim-dung-p-{600,900}.webp`, canh để thấy mặt trời, cây tùng, người. Điện thoại có khung gần ngang nên giữ tranh ngang.
  - Đổi tên cho khớp `/story/`: `assets/img/on-truyen/` → `assets/img/story/`, `data/on-truyen.json` → `data/stories.json`, `assets/css/on-truyen.css` → `assets/css/story-index.css` (`story.css` đã là file chung của cuộn kể chuyện), mốc `on-truyen-list` → `story-list`, mục trang chủ `#on-truyen` → `#story`.
  - Kiểm tra: `npm test` 147/147, `release:check` qua; chụp trang chủ ở 1218, 1440, 1024, 390 và `/story/` ở 1440, 390: thấy đủ người, mặt trời, núi; không tràn ngang; không lỗi ngoài API bình chọn chưa chạy.
- 27/12 · Bạn thấy tranh dọc vẫn cao quá, và đoán đúng là mình chưa kiểm lại tổng thể sau khi đổi tranh.
  - Lỗi: tranh lấp kín sân khấu (552×933 ở 1218×1093), cao gấp rưỡi bìa ở mục Bình Chọn (463×618). Máy tính bảng (700–899 px) lấp kín bề ngang nên mất mặt trời. Lần trước mình chỉ chụp vài khổ, không so với các mục khác.
  - Sửa:
    - bản dọc cắt về 3:4 (đỉnh núi, mặt trời tới ghềnh đá);
    - tranh nằm trong cùng khung với bìa (lề 8%, giữa sân khấu, giữ hình của tranh) trên máy tính và màn hình nhỏ mà ngang; điện thoại dọc vẫn để tranh ngang lấp kín, vì hai hình khớp nhau;
    - ghim ảnh vào ô lưới: thẻ `<source>` chiếm ô đầu nên ảnh từng rơi xuống hàng ngầm, tràn khỏi sân khấu.
  - Cùng loại lỗi: điện thoại xoay ngang, lề 8% bề ngang ăn hết chiều cao sân khấu, mọi ảnh trên sân khấu chỉ còn khoảng 29 px (trang chủ, Chauchaubook). Đổi thành lề 0,75rem khi màn hình thấp → 140 px.
  - Kiểm tra:
    - mọi mục của sân khấu trang chủ ở 390, 412, 768, 844×390, 899, 900, 1024, 1218, 1440, 1920: tranh cùng cỡ bìa của mục Bình Chọn;
    - cuộn xuống rồi lên đủ 9 cảnh, đổi đúng thứ tự;
    - Chauchaubook, Series ở 390, 844×390, 1440;
    - tắt JS; `npm test` 147/147; `release:check` qua.
  - Dọn: xoá thư mục `feedback/` (ảnh phản hồi đã xử lý xong). Ghi quy tắc "kiểm tổng thể trước khi báo xong" vào CLAUDE.md.
- 27/12 tối · Chuyển `biacung.com` sang Cloudflare (bạn yêu cầu):
  - commit `c1aeb1b8` vào PR #133; deploy `biacung-site` từ nhánh `feature/cloudflare-workers` lên `workers.dev`, `site:check` qua;
  - merge PR #132 vào `main` (`ac5f5e69`); bạn xoá 8 bản ghi A/AAAA trỏ về GitHub Pages, mình gắn Custom Domain bằng `wrangler deploy` (`19f4166c`: `routes` + `workers_dev: true` trong `wrangler.jsonc`, thiếu dòng sau thì deploy có tên miền sẽ tắt link `workers.dev`);
  - kiểm trên `biacung.com`: 575 URL sitemap, 11 URL cũ, 20 file nội bộ; `og:image` của `/detail`, `/series` (giả crawler Facebook); API bình chọn; Image Transformations; 404; `www` 301; 9 trang ở 390 và 1440, đã xem ảnh;
  - merge `main` vào nhánh này (`935bfd26`); giao diện mới lên link xem trước `https://site-upgrade-biacung-site.biacung-com.workers.dev` (`wrangler versions upload`, chưa đụng `biacung.com`): 577 URL, 15 URL cũ, 20 file nội bộ; `/kim-dung*` 301 sang `/story/kim-dung/`; 15 trang ở 390, 844×390, 768, 1440, cuộn xuống rồi lên, không lỗi JS, không ảnh hỏng, không tràn ngang. API bình chọn 404 ở link xem trước là bình thường.
  - Cập nhật tài liệu cho đúng hiện trạng (CLAUDE.md, README, PRODUCT.md, `worker/README.md`, skill `story-scroll-page`, chú thích `og.js`); plan mục 6.5 thêm phần gộp `biacung-og` (làm sau, cùng lượt gom trang năm), giữ riêng `biacung-vote`.

- 27/12 khuya · Sau khi lên `biacung.com` (bạn báo): ở trang chủ, sách bước "Bìa Mới" 2 và 3 nhỏ hơn bản xem trước (266×413 so với 415×652 ở 1440). Lý do: trên `biacung.com` ảnh sân khấu là bản 480 px của Cloudflare, `picture-trim.js` cắt nền trơn còn 266 px, mà `.art > img` không phóng ảnh quá cỡ thật. Bản xem trước dùng ảnh gốc nên không lộ. Sửa: ảnh trong `.story-cover` lấy bản 1200 (`story.js`, `nav.js` nhận thêm cỡ 1200; vẫn chỉ hai cỡ 480/1200). Kiểm bằng trang `biacung.com` chạy code local, ảnh thu nhỏ lấy từ Cloudflare thật: 7 khổ (1440, 1218, 1024, 900, 768, 390, 844×390) sách cùng cỡ bản xem trước; so từng ảnh của 11 trang ở 1440 và 390 với bản xem trước, không ảnh nào lệch quá 3 px; cuộn xuống rồi lên. Thêm 4 ảnh bìa nặng thêm khoảng 680 KB, tải sau `load` và theo cảnh. `npm test` 148/148.
  - Bài học: kiểm trên link xem trước chưa đủ khi tên miền thật có thêm bước biến đổi (ở đây là Image Transformations); phải đo lại trên tên miền thật, so với bản xem trước.
