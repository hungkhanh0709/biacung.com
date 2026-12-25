# DoD: nâng cấp biacung.com

Tiêu chí hoàn thành của đợt nâng cấp. File này gom mọi việc được giao và mọi góp ý đã chốt, dùng để nghiệm thu từng giai đoạn và cả đợt. Cách làm chi tiết ở [plan.md](plan.md), hình ở [wireframe.html](wireframe.html).

Cập nhật 26/12/2026 · branch `feature/site-upgrade` · `[x]` là đã xong, `[ ]` là chưa.

## 1. Việc được giao

Yêu cầu gốc (nguyên văn):

> dùng 2 skill /ui-ux-pro-max:ui-ux-pro-max và /impeccable:impeccable cho tôi bản phát thảo, upgrade biacung.com, - kể truyện bằng scroll, kết hợp với thông tin như hiện tại - sẵn tiện, kèm kế hoạch migrate sang deploy lên `cloudflare` đây là 1 task lớn, tách git branch, - confirm hiện trạng - chọn phương án tối ưu, kết hợp nghiệp vụ hiện tại + triết lý design từ 2 skills trên - không bỏ sót page nào - nhân tiện, thêm menu (page) "ôn truyện" (ôn trong từ ôn tập) trước tiên cần có 1 kế hoạch và 1 wireframe, chốt xong đi vào chi tiết sau.

Tách thành việc:

1. Nâng cấp biacung.com theo 2 skill `ui-ux-pro-max` và `impeccable`.
2. Kể chuyện bằng cuộn, kết hợp với thông tin như hiện tại.
3. Migrate deploy sang Cloudflare, làm trên git branch riêng.
4. Xác nhận hiện trạng trước khi đề xuất.
5. Chọn phương án tối ưu: nghiệp vụ hiện tại cộng triết lý design của 2 skill.
6. Không bỏ sót trang nào.
7. Thêm mục menu và trang "Ôn truyện" ("ôn" như trong ôn tập).
8. Làm kế hoạch và wireframe trước; chốt xong mới vào chi tiết.

## 2. Góp ý đã chốt

Phải đúng đến khi xong cả đợt; khi làm trang thật, mỗi trang phải giữ đúng các điểm này. Phần chữ, menu, trang chủ, chi tiết sách đã áp vào plan và wireframe ngày 26/12/2026. Phần màu áp từ giai đoạn 2, vì wireframe cố ý để xám.

### Khi có thắc mắc

- **Mọi thắc mắc tham khảo quyết định đã làm ở trang `/kim-dung/`**, trang hoàn thành gần nhất. Quyết định ghi ở:
  - skill `story-scroll-page`: `.claude/skills/story-scroll-page/SKILL.md` và thư mục `references/` (chữ, chuyển động, chân dung, kiểm tra, nhật ký góp ý);
  - `docs/kim-dung/`: `plan.md`, `design-review.md`, `copy-review.md`, `portrait-looks.md`;
  - code của trang: `kim-dung/index.html`, `assets/css/kim-dung.css`, `assets/js/kim-dung.js`.
- Chỉ hỏi lại bạn khi `/kim-dung/` không có tiền lệ cho việc đang làm.

### Chữ và format

- **Rất hạn chế chữ mới.** Ví dụ câu "Có trên Bìa Cứng" ở trang Vinh danh: đưa vào trang thật thì không được duyệt. Chữ mới chỉ dùng khi không tránh được và phải được duyệt trước. Hiện còn 2: "Nhà sách" và "Không tìm thấy trang" (trang 404).
- **Đổi bố cục, không tự ý đổi format.** Giữ cách hiển thị hiện tại. Ví dụ ngày phát hành hiện là `08/2026`, không đổi thành `19/08/2026`. Bảng format ở plan mục 2.5.
- **Dùng "Cty phát hành",** không dùng "Nhà phát hành".
- **Giữ thứ tự khối như hôm nay.** Ví dụ khối "Phiên bản đang xem": Đơn vị phát hành → Những người thực hiện → Thông tin phát hành → Quy cách ấn phẩm.

### Màu

- **Màu do Claude tự chọn** (bạn đã giao), miễn hợp với:
  - logo: tím `#6f4fc8`;
  - trang `/kim-dung/`: giấy `#f3eee3`, mực `#1c1b19`, đỏ son `#b3332b`.
- Cách kể chuyện này sẽ còn dùng nhiều (sau này có Tam Quốc, Tây Du), nên bảng màu phải dùng chung được cho mọi trang kể chuyện.
- **Trang Chauchaubook giữ màu xanh rêu như hiện tại**, vì đó là màu yêu thích của nghệ nhân Chauchaubook:
  - áp dụng cho `/chauchaubook` và `/chauchaubook/works` (`#a1b283`, `#354129` trong `assets/css/chauchaubook-portfolio.css`);
  - trang bình chọn `/vote/chauchaubook/` đang dùng cùng màu này (theme Chauchaubook trong `assets/css/vote.css`), cũng giữ nguyên.

### Menu

- Gộp "Nhà Xuất Bản" và "Cty phát hành" thành một mục `"Nhà" sách` ("Nhà" như trong "Nhà Xuất Bản", "Nhà Đông A").
- Trong mục đó, Nhà Xuất Bản đứng trước, Cty phát hành đứng sau.
- Máy tính: xếp nhiều cột, mỗi cột tối đa 4 tên. Thêm Cty thì thêm cột sang phải, bảng không dài thêm.
- Thêm "Ôn truyện" (trang `/on-truyen/`) và "Bình chọn" (trang danh sách `/vote/`).
- "Giới thiệu" xuống footer để menu đủ chỗ.

### Trang chủ

- Bỏ câu "Mỗi bìa sách là một tác phẩm nghệ thuật.".
- Hero phải trông như hero, không nhồi thông tin: chỉ có bìa lớn, thẻ phiên bản, tên sách, tác giả và nút "Xem chi tiết".
- Hero chọn tự động lúc build:
  1. lấy các phiên bản phát hành trong 5 ngày gần nhất, không tính "Sắp phát hành";
  2. ngày phát hành mới nhất đứng trước;
  3. chỉ khi trùng ngày mới xét giá: phiên bản không có giá đứng trước (thường là tựa bí ẩn), rồi tới giá cao nhất.

  Ví dụ ngày 26/12/2026: ra Hoàng Tử Bé (bản Thái Hà, phát hành 25/12), không phải Nhật Ký Vi Kim Ngọc (phát hành 21/12, không có giá).
- Các khối phải kể chuyện bằng cuộn: một khúc cuộn liền, sân khấu dính đổi hình theo từng nhịp. Không còn là lưới thẻ rời.
- Chỉ 4 khối đang có, theo thứ tự Bình Chọn → Ôn Truyện → Bìa Mới → Sách Bộ. Không hiện Vinh danh, Chauchaubook trên trang chủ.
- Bỏ câu "Ôn lại những bộ truyện lớn bằng tranh thuỷ mạc: đọc gì, nối nhau ra sao, bắt đầu từ đâu. Không kể kết.", cả ở trang `/on-truyen/`.

### Chi tiết sách

- Dòng phiên bản trong "N Phiên Bản Bìa" chỉ ghi giá trị hình thức (`Bìa mềm`), không có nhãn "Hình thức:".
- Chỉ đổi ở dòng phiên bản. Ô "Thông tin phát hành" vẫn ghi `Hình thức: Bìa mềm` như hôm nay.

### Kể chuyện

- Kệ sách (trang Một series, khối Sách Bộ) phải nhìn ra là gáy sách, không bị hiểu thành biểu đồ cột.

## 3. Giai đoạn 0: kế hoạch và wireframe

- [x] Kiểm hiện trạng ngày 26/12/2026: các trang, dữ liệu, code, hosting (plan mục 1).
- [x] Phương án và lý do chọn, đối chiếu 2 skill (plan mục 3).
- [x] Menu, sơ đồ trang, phần dùng chung (plan mục 4).
- [x] Từng trang, không sót: 13 loại trang đang có và 3 trang mới (plan mục 5; wireframe 01 đến 15 và 08b).
- [x] Kế hoạch migrate Cloudflare (plan mục 6).
- [x] Wireframe có khung điện thoại 390 px và máy tính 1440 px; các khúc cuộn thử được ngay trong khung.
- [x] Các góp ý ở mục 2 đã áp vào plan và wireframe (riêng màu áp từ giai đoạn 2).
- [x] Đã kiểm wireframe:
  - so chữ bằng script, chỉ còn "Nhà sách" là chữ mới;
  - thử cuộn và bấm mục lục trên điện thoại, máy tính;
  - không tràn ngang, console không có lỗi.
- [ ] Bạn chốt 7 điểm còn lại ở plan mục 9. Đã chốt: luật chọn hero, màu. Điểm 5 chỉ còn câu hỏi có cần ghim tay một phiên bản không.
- [ ] Commit plan, wireframe và DoD khi bạn yêu cầu.

## 4. Giai đoạn 1: migrate Cloudflare

Làm trước, chưa đổi giao diện.

- [ ] Làm trên nhánh riêng, PR riêng vào `main`.
- [ ] `dist/` build từ danh sách file cho phép. Production không còn mở file nội bộ: `/CLAUDE.md`, `/PRODUCT.md`, `/docs/...`, `/worker/wrangler.toml`, `/script/...`, `/book-input.html` đều trả 404.
- [ ] Worker `biacung-site` (Workers + Static Assets) chạy được trên link xem trước. `biacung-og` và `biacung-vote` giữ route, không đổi logic.
- [ ] `_headers` và `_redirects` đúng. URL cũ (`/about.html`, `/detail.html?id=...`, `/award/2025`) về đúng trang và giữ query.
- [ ] Kiểm đủ 574 URL trong sitemap và các URL cũ:
  - mã trả về;
  - thẻ `og:` của `/detail` và `/series`;
  - ảnh qua Image Transformations;
  - API bình chọn;
  - trang Kim Dung.
- [ ] Chỉ chuyển tên miền khi bạn yêu cầu deploy. Giữ GitHub Pages 1–2 tuần làm đường lui.
- [ ] Dọn sau khi chuyển:
  - tắt GitHub Pages;
  - cập nhật README, CLAUDE.md, `worker/README.md`, chú thích trong `wrangler*.toml`;
  - cập nhật ghi chú về hosting.

## 5. Giai đoạn 2 đến 7: giao diện mới

### Trang phải làm

Không sót trang nào.

| # | Trang | URL |
|---|---|---|
| 1 | Trang chủ | `/` |
| 2 | Chi tiết sách | `/detail?id=&edition=` |
| 3 | Danh sách series | `/series` |
| 4 | Một series | `/series?id=` |
| 5 | Tìm kiếm | `/search?q=` |
| 6 | Giới thiệu | `/about` |
| 7 | Vinh danh | `/award/` |
| 8 | Vinh danh theo năm (126 trang) | `/award/1901/` đến `/award/2026/` |
| 9 | Chauchaubook | `/chauchaubook` |
| 10 | Tác phẩm Chauchaubook | `/chauchaubook/works` |
| 11 | Bình chọn, từng cuộc | `/vote/<poll>/` |
| 12 | Kim Dung (giữ nguyên, nối menu) | `/kim-dung/` |
| 13 | Nhập sách (nội bộ: giữ nguyên giao diện và logic, chỉ không lên production) | `/book-input.html` |
| Mới | Ôn truyện | `/on-truyen/` |
| Mới | Bình chọn, danh sách | `/vote/` |
| Mới | Trang 404 | |

### Mỗi trang chỉ xong khi

- [ ] Đúng mọi góp ý ở mục 2 trên trang thật.
- [ ] Chữ và format đúng: script so chữ với code hiện tại; chữ mới (nếu có) được duyệt trước khi báo.
- [ ] Chụp ở 390×844, 375×667, 1440×900, 1366×650: không tràn ngang, console sạch.
- [ ] Khúc cuộn đạt:
  - mỗi hình rõ ít nhất 1,2 giây ở cả hai chiều cuộn (đo theo thời gian);
  - bật giảm chuyển động thì đổi hình ngay;
  - tắt JS vẫn đọc đủ.
- [ ] Dùng được bằng bàn phím, focus thấy rõ; tương phản chữ tối thiểu 4,5:1; vùng chạm tối thiểu 44 px.
- [ ] Lighthouse trên điện thoại: LCP dưới 2,5 giây, CLS dưới 0,1.
- [ ] `npm test` và `npm run release:check` đạt.
- [ ] `impeccable detect` sạch; đi hết checklist trước khi giao của ui-ux-pro-max.
- [ ] Rà toàn trang trước khi báo: gặp một lỗi thì tìm và sửa cả loại lỗi đó.
- [ ] Giữ mọi URL đang có; chỉ thêm `/on-truyen/`, `/vote/` và trang 404.
- [ ] Không đổi logic form và API nhập sách.

## 6. Xong cả đợt khi

- [ ] Mọi trang ở mục 5 đã xong và qua kiểm tra.
- [ ] Site chạy trên Cloudflare; GitHub Pages đã tắt sau thời gian lui.
- [ ] Bạn duyệt trên link xem trước. Lên production theo cách bạn chốt (cả đợt hay từng trang), và chỉ khi bạn yêu cầu deploy.

## 7. Quy tắc suốt đợt

- Không commit, push, deploy khi chưa được yêu cầu. Bảo commit thì push ngay. Deploy chỉ khi được yêu cầu riêng.
- Mỗi repo chỉ làm trên branch đang checkout, không dùng `git worktree`:
  - giao diện làm trên `feature/site-upgrade`;
  - Cloudflare làm trên nhánh riêng;
  - đổi nhánh bằng `git checkout`; nếu còn thay đổi chưa commit thì hỏi trước.
- Tên file và comment trong code bằng tiếng Anh đơn giản. Tài liệu `.md` bằng tiếng Việt có dấu.
- Báo bằng tiếng Việt, ngắn gọn, đúng kết quả kiểm tra.
