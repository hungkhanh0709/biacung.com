# Tiến độ làm đêm 26/12/2026

Người dùng giao lúc 01:50 ngày 26/12/2026: tự lập kế hoạch và làm từng bước tới khi xong, làm ở local và mở PR; không merge, không deploy. Thắc mắc thì theo [DoD.md](DoD.md), hai skill `impeccable` và `ui-ux-pro-max`, và trang `/kim-dung/`.

Các điểm còn mở ở plan mục 9 làm theo đề xuất trong plan (hướng C, menu, "Nhà sách", Bình chọn kèm `/vote/`, hero gọn và không ghim tay, Cloudflare trước). Người dùng duyệt lại trên PR.

Hết lượt dùng thì có cron mỗi giờ (phút 07) gọi lại phiên này để làm tiếp từ file này.

## Nhánh và PR

| Nhánh | Việc | PR |
|---|---|---|
| `feature/cloudflare-workers` (từ `main`) | Giai đoạn 1: build `dist/`, Worker `biacung-site`, `_headers`, 404, kiểm URL | [#132](https://github.com/hungkhanh0709/biacung.com/pull/132) |
| `feature/site-upgrade` (đã merge `feature/cloudflare-workers` vào) | Giai đoạn 2 đến 7: giao diện mới | chưa mở |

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
- [ ] B7. Series: danh sách, một bộ (kệ sáng dần)
- [ ] B8. Tìm kiếm
- [ ] B9. Vinh danh, 126 trang năm, Giới thiệu
- [x] B10. Bình chọn: trang danh sách `/vote/`, trang từng cuộc
- [ ] B11. Chauchaubook (giữ xanh rêu)
- [ ] B12. Kim Dung: chỉ nối menu
- [ ] B13. Kiểm toàn site theo DoD mục 5, sửa theo loại lỗi
- [ ] B14. Commit, push, mở PR

## Nhật ký

- 01:55 · Lập kế hoạch, đặt cron.
- 02:05 · Xong A1 đến A9. `npm test` 126 pass; `release:check` exit 0; `site:check` qua `wrangler dev`: 575 URL sitemap, 11 URL cũ, 20 file nội bộ đều đạt. Mở PR #132. Test bình chọn hỏng vì poll Andersen đóng lúc 00:00 26/12: ghim đồng hồ trong test (commit riêng).
- 02:06 · Merge `feature/cloudflare-workers` vào `feature/site-upgrade` để giao diện mới chạy được trên Worker. Bắt đầu B1.
- 02:30 · Xong B1 đến B5 và B10: `DESIGN.md` (thế giới “bìa vải và ép nhũ”), header/menu/tìm nhanh/footer dùng chung qua `partials/` và `script/build-partials.js` (139 trang), `story.js` theo luật `/kim-dung/`, trang chủ 4 khối với hero tự chọn (hôm nay: Hoàng Tử Bé, Thái Hà, 25/12), `/on-truyen/`, `/vote/`, `404.html`. Trang từng cuộc bình chọn đã mang khung mới, phần thân rà ở B13.
- 02:35 · `npm test` 138 pass; `release:check` exit 0. Commit theo nhóm, push. Bắt đầu B6.
- 03:10 · Xong B6: “N Phiên Bản Bìa” gom theo năm, sân khấu bìa dính bên cạnh (điện thoại: ở trên), dòng phiên bản thêm giá trị hình thức; khối “Phiên bản đang xem” giữ vị trí cũ, trên máy tính trượt đè sân khấu. Kiểm 390, 1366, 1440; đổi phiên bản vẫn cập nhật `&edition=`. `npm test` 138 pass.
- 03:25 · Bắt đầu B7 (series).
