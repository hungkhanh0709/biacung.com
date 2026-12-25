# Tiến độ làm đêm 26/12/2026

Người dùng giao lúc 01:50 ngày 26/12/2026: tự lập kế hoạch và làm từng bước tới khi xong, làm ở local và mở PR; không merge, không deploy. Thắc mắc thì theo [DoD.md](DoD.md), hai skill `impeccable` và `ui-ux-pro-max`, và trang `/kim-dung/`.

Các điểm còn mở ở plan mục 9 làm theo đề xuất trong plan (hướng C, menu, "Nhà sách", Bình chọn kèm `/vote/`, hero gọn và không ghim tay, Cloudflare trước). Người dùng duyệt lại trên PR.

Hết lượt dùng thì có cron mỗi giờ (phút 07) gọi lại phiên này để làm tiếp từ file này.

## Nhánh và PR

| Nhánh | Việc | PR |
|---|---|---|
| `feature/cloudflare-workers` (từ `main`) | Giai đoạn 1: build `dist/`, Worker `biacung-site`, `_headers`, `_redirects`, 404, kiểm URL | chưa mở |
| `feature/site-upgrade` | Giai đoạn 2 đến 7: giao diện mới | chưa mở |

## Các bước

`[x]` xong · `[~]` đang làm · `[ ]` chưa làm

### A. Cloudflare (nhánh `feature/cloudflare-workers`)

- [ ] A1. `script/build-site.js`: chép theo danh sách cho phép vào `dist/`
- [ ] A2. `wrangler.jsonc` ở gốc repo (Worker `biacung-site`, chưa gắn tên miền)
- [ ] A3. `_headers`, `_redirects`
- [ ] A4. Trang 404 tạm
- [ ] A5. `script/check-site-urls.js`: kiểm URL sitemap, URL cũ, file nội bộ
- [ ] A6. Lệnh npm, test
- [ ] A7. Chạy thử bằng `wrangler dev`, kiểm đủ URL
- [ ] A8. Ghi cách deploy và chuyển tên miền vào `worker/README.md`
- [ ] A9. Commit, push, mở PR

### B. Giao diện mới (nhánh `feature/site-upgrade`)

- [ ] B1. Diện mạo: `DESIGN.md`, `tokens.css` (màu hợp logo và `/kim-dung/`)
- [ ] B2. Header, menu, tìm nhanh, footer dùng chung; script chèn vào mọi trang
- [ ] B3. `story.js`, `story.css`: cơ chế kể chuyện theo luật của `/kim-dung/`
- [ ] B4. Trang chủ: hero tự chọn lúc build, khúc cuộn 4 khối
- [ ] B5. Trang Ôn truyện `/on-truyen/`, trang 404
- [ ] B6. Chi tiết sách: danh sách phiên bản thành khúc cuộn
- [ ] B7. Series: danh sách, một bộ (kệ sáng dần)
- [ ] B8. Tìm kiếm
- [ ] B9. Vinh danh, 126 trang năm, Giới thiệu
- [ ] B10. Bình chọn: trang danh sách `/vote/`, trang từng cuộc
- [ ] B11. Chauchaubook (giữ xanh rêu)
- [ ] B12. Kim Dung: chỉ nối menu
- [ ] B13. Kiểm toàn site theo DoD mục 5, sửa theo loại lỗi
- [ ] B14. Commit, push, mở PR

## Nhật ký

- 01:55 · Lập kế hoạch, đặt cron.
