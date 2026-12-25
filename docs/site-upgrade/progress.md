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
