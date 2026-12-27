# Nâng cấp biacung.com: kế hoạch và wireframe

Bản phác thảo để chốt · 26/12/2026 · branch `feature/site-upgrade`

Wireframe: [`wireframe.html`](wireframe.html). Mở khi đang chạy `npm start`: `http://127.0.0.1:3000/docs/site-upgrade/wireframe.html`.

Làm theo hai skill: `impeccable` (lệnh `shape`: lập brief trước khi viết code) và `ui-ux-pro-max` (mẫu trang, luật UX). Chỗ hai skill khác nhau ghi ở mục 3.4.

## Tóm tắt một phút

- **Hướng chọn: "chuyện mở màn, thông tin làm nền".** Mỗi trang có một khúc chuyện ngắn dựng từ chính dữ liệu của trang (năm ra từng phiên bản, số tác phẩm trong bộ, năm đoạt giải), rồi tới phần tra cứu như hiện nay. Trang để tra (tìm kiếm, danh sách) không kể chuyện.
- **Đổi bố cục, giữ chữ và format.** Mọi nhãn, nút, câu dùng lại chữ đang có trên site. Ngày, giá, số giữ đúng format hiện tại (`Phát hành: 08/2026`, `Giá bìa: 5tr500k`). Thứ tự các khối giữ như hôm nay. Cả đợt chỉ còn 2 chữ mới cần duyệt (mục 9).
- **Trang chủ:** bỏ câu "Mỗi bìa sách là một tác phẩm nghệ thuật.". Màn đầu gọn, ảnh bìa làm chủ: phiên bản phát hành mới nhất trong 5 ngày, chọn tự động (trùng ngày thì ưu tiên tựa không có giá bìa, rồi giá cao), chỉ có thẻ phiên bản, tên sách, tác giả, nút "Xem chi tiết". Hôm nay ra Hoàng Tử Bé, bản Thái Hà. Sau đó là một khúc chuyện cuộn liền qua 4 khu đang có, thứ tự Bình Chọn → Ôn Truyện → Bìa Mới → Sách Bộ, thay cho các khu thẻ rời.
- **Menu mới:** Nhà sách ▾ (Nhà Xuất Bản trước, Cty phát hành sau; máy tính xếp cột, mỗi cột 4 tên, thêm Cty thì thêm cột) · Sách bộ · Vinh danh · Ôn truyện · Bình chọn · Chauchaubook ▾, và nút "Tìm kiếm". Giới thiệu xuống footer. Đã đo: vừa một hàng từ khoảng 1.100 px.
- **Một cơ chế kể chuyện dùng chung**, lấy luật đã kiểm ở `/kim-dung/`: chữ trôi theo tay, cuộn chỉ chọn nhịp, hình đổi theo thời gian, hình nào cũng rõ ít nhất 1,2 giây.
- **Không sót trang nào:** 13 loại trang đang có (138 file HTML, gồm 126 trang năm của Vinh danh và form nhập sách nội bộ) và 3 trang mới (Ôn truyện, danh sách Bình chọn `/vote/`, 404).
- **Cloudflare:** chuyển từ GitHub Pages sang Cloudflare Workers (static assets). Làm trước, chưa đổi giao diện. Hai Worker đang chạy (ảnh chia sẻ, bình chọn) giữ nguyên.
- **Màu:** Claude tự chọn ở bước chi tiết, miễn hợp với logo và trang `/kim-dung/`; Chauchaubook giữ xanh rêu. Wireframe cố ý để xám.
- **Gặp thắc mắc:** theo quyết định đã làm ở `/kim-dung/`, trang hoàn thành gần nhất (xem [DoD.md](DoD.md) mục 2).

## 1. Hiện trạng (đã kiểm ngày 26/12/2026)

### 1.1 Mọi trang đang có

| # | Trang | URL | File | Dữ liệu | Ghi nhận |
|---|---|---|---|---|---|
| 1 | Trang chủ | `/` | `index.html` | `data/home.json`, `data/book.json` | Màn đầu là câu "Mỗi bìa sách là một tác phẩm nghệ thuật." và một ảnh sách cố định; rồi Bình Chọn, Ôn Truyện, Sách Bộ (4 bộ), Bìa Mới (12 cuốn) |
| 2 | Chi tiết sách | `/detail?id=<sách>&edition=<phiên bản>` | `detail.html` | `data/book/<id>.json`: 421 tựa, 706 phiên bản | Vẽ bằng JS: phần đầu của tựa sách, rồi "N Phiên Bản Bìa" có khối "Phiên bản đang xem". 296 tựa chỉ có 1 phiên bản; nhiều nhất 16 (Bố Già) |
| 3 | Danh sách series | `/series` | `series.html` | `data/series.json`: 20 bộ | Lưới bìa bộ. Không có trong menu |
| 4 | Một series | `/series?id=<bộ>` | `series.html` | `data/series/<id>.json` | Lưới các cuốn. Bộ lớn nhất 35 cuốn; có bộ 0 cuốn |
| 5 | Tìm kiếm | `/search?q=` | `search.html` | `data/book.json` | Chỉ có tham số `q`. Menu NXB, Cty phát hành và nút "Xem thêm" của Bìa Mới đều trỏ vào đây. Không có bộ lọc, sắp xếp |
| 6 | Giới thiệu | `/about` | `about.html` | `data/site-stats.json` | Tranh minh hoạ, 3 đoạn chữ, 3 con số |
| 7 | Vinh danh | `/award/` | `award/index.html` | `data/awards/*.json`: 5 giải | Chia theo thập niên (`2020s`), chân dung, lý do trao giải |
| 8 | Vinh danh theo năm | `/award/1901/` đến `/award/2026/` | 126 file, sinh bằng `script/generate-award-pages.js` | như trên | Sửa giao diện là sửa template rồi sinh lại |
| 9 | Chauchaubook | `/chauchaubook` | `chauchaubook.html` | viết tay | Portfolio 6 phần, phong cách riêng (xanh rêu, nền tối) |
| 10 | Tác phẩm Chauchaubook | `/chauchaubook/works` | `chauchaubook/works/index.html` | `data/book.json` | Lưới bìa. Ảnh loader bị 404 vì đường dẫn tương đối |
| 11 | Bình chọn | `/vote/andersen-s500/` (đóng 26/12/2026), `/vote/chauchaubook/` (mở đến hết 20/01/2027) | `vote/<poll>/index.html` | `data/vote/*.json`, API `biacung-vote` (D1) | Hero, lưới lựa chọn, kết quả trực tiếp. `/vote/` chưa có (đang 404) |
| 12 | Kim Dung | `/kim-dung/` | `kim-dung/index.html` | `script/kim-dung-data.js` | Trang kể chuyện thuỷ mạc, thế giới riêng, không dùng header chung |
| 13 | Nhập sách (nội bộ) | `/book-input.html` | `book-input.html` | API của `npm start` | Chỉ dùng được trên máy, nhưng production vẫn mở công khai |
| – | 404 | | chưa có | | Đang là trang 404 mặc định của GitHub |

### 1.2 Giao diện và code

- Màu tím `#6f4fc8` (trùng màu logo), hồng `#ff6675`; chữ Literata và Be Vietnam Pro (Google Fonts); thẻ trắng bo góc, đổ bóng.
- Site đang có 4 phong cách khác nhau: phần chính (tím trắng), Kim Dung (thuỷ mạc), Chauchaubook (xanh rêu, nền tối), Bình chọn Andersen (xanh đậm).
- Header và menu chép tay vào từng file (11 file và template trang năm). Sửa menu phải sửa ít nhất 12 chỗ. Tham số `?v=` của cùng một file CSS lệch nhau giữa các trang (`tokens.css` có 3 bản khác nhau).
- Menu: Vinh danh · Nhà Xuất Bản ▾ (4 mục) · Cty phát hành ▾ (8 mục) · Chauchaubook ▾ · Giới thiệu, và ô tìm kiếm. Sách bộ, Bình chọn, Ôn truyện không có trong menu. Thêm mục thứ sáu thì ô tìm chỉ còn khoảng 50 px (đã đo ngày 25/12).
- Chữ và format đang dùng, giữ nguyên khi nâng cấp: site gọi là "phiên bản" (không dùng "ấn bản"); ngày phát hành hiện `MM/YYYY`; giá bìa là đúng chuỗi trong dữ liệu (`250k`, `2tr400k`, `5tr9`); hạn bình chọn hiện `dd/mm`. Bảng đủ ở mục 2.5.
- Footer chỉ một dòng `@BIACUNG.COM 2026` (năm do script điền).
- Màn chờ tải là ảnh GIF che màn hình (`page-loader.js`), không phải khung xương.
- Trang sách, bộ, tìm kiếm vẽ bằng JS từ JSON. Link chia sẻ có ảnh đúng nhờ Worker `biacung-og`; còn máy tìm kiếm không chạy JS thì thấy trang gần như trống.
- Ảnh: 2.325 file, khoảng 400 MB (bìa sách 362 MB). Image Transformations chỉ dùng 2 bề ngang (480 và 1200), hạn mức 5.000 lượt mỗi tháng.

### 1.3 Hosting

- GitHub Pages (bản build cũ, chạy Jekyll), nhánh `main`, thư mục gốc. Tên miền `biacung.com` đi qua Cloudflare (DNS, HTTPS, Web Analytics, Image Transformations).
- Worker `biacung-og` trên route `/detail*`, `/series*`. Worker `biacung-vote` trên `/api/vote*`, dùng D1 `biacung`.
- Repo phải để public vì GitHub Pages bản miễn phí đòi vậy.
- **Production đang mở cả file nội bộ.** Đã thử, đều trả 200: `/CLAUDE.md`, `/PRODUCT.md`, `/docs/kim-dung/plan.md` (Jekyll còn dựng thành trang `/docs/kim-dung/plan`), `/worker/wrangler.toml`, `/script/book-input.js`, `/book-input.html`.
- Cache do GitHub đặt (HTML 10 phút, CSS và JS 4 giờ), không tự chỉnh được. Không có redirect, không có 404 riêng.

## 2. Bài toán (brief theo `impeccable shape`)

### 2.1 Ai tới, trong tình huống nào

- **Người sưu tầm:** quay lại thường xuyên, xem bìa mới, tra phiên bản (khổ, giá bìa, số lượng in, đánh số), so các bìa của cùng một tác phẩm, theo dõi một bộ tới khi đủ.
- **Người mới:** bấm link chia sẻ từ fanpage, TikTok, phần lớn trên điện thoại, mạng di động; chưa biết site là gì.

(Hai nhóm này đã có trong `PRODUCT.md`.)

### 2.2 Thế nào là thành công

- Người mới thấy ngay một cuốn đáng xem ở màn đầu, và một lối đi tiếp rõ (bìa mới, một bộ, một truyện).
- Người sưu tầm tra thông số nhanh bằng hoặc hơn hôm nay, đọc đúng chữ và format quen thuộc. Chuyện kể không chắn thông tin.
- Link nào cũng mở đúng chỗ: phiên bản, chương, bộ.
- Nhẹ trên điện thoại tầm trung, mạng 4G: LCP dưới 2,5 giây, CLS dưới 0,1.

### 2.3 Chuyện chỉ site này có

- **Một tác phẩm, nhiều bìa.** Bố Già có 16 phiên bản từ 2019 đến 2026: bìa mềm, bìa vải, buckram, da dê Pháp, da dê Anh, bonded leather...
- **Một bộ đầy dần theo năm.** Đông A Classic (hoa văn): 2 tác phẩm năm 2018, 26 tác phẩm năm 2025, 27 tác phẩm tính cả cuốn sắp ra.
- **Vinh danh 1901 → 2026**, nối tới sách có trên site.
- **Tranh thuỷ mạc vẽ riêng** (Kim Dung).

Mọi khúc chuyện dựng từ dữ liệu thật trong `data/`. Không bịa lời khen, lượt xem hay số liệu.

### 2.4 Phạm vi

- **Làm:** mọi trang ở bảng 1.1; header, menu, tìm nhanh, footer dùng chung; trang Ôn truyện; trang danh sách Bình chọn `/vote/`; trang 404; migrate Cloudflare.
- **Không làm đợt này:**
  - đổi dữ liệu, quy trình nhập sách và form `book-input` (chỉ không đưa lên production);
  - viết lại trang Kim Dung; làm Tam Quốc, Tây Du (đợt riêng, theo skill `story-scroll-page`);
  - đổi URL đang có;
  - tính năng cần chữ mới: bộ lọc và sắp xếp ở trang tìm kiếm, "cùng tác giả" ở trang sách, nhãn đánh dấu sách có trên site ở Vinh danh. Muốn làm thì duyệt chữ riêng.
- **Không được:** giành quyền cuộn của người xem (scroll-jacking), ghim chữ, kéo hình theo ngón tay; hiệu ứng kiểu trailer; thêm framework; bịa dữ liệu; tự đặt nhãn, câu mới hay đổi format hiển thị.

### 2.5 Nguyên tắc chữ: đổi bố cục, giữ chữ và format

- **Chữ:** nhãn, nút, câu dùng lại đúng chữ đang có trong HTML và JS hiện tại. Wireframe đã đối chiếu từng chữ bằng script so chuỗi với code hiện tại.
- **Format:** giữ như code hiện tại.

| Thông tin | Hiển thị hôm nay (giữ) | Ở đâu trong code |
|---|---|---|
| Ngày phát hành | `Phát hành: 08/2026`; sắp ra thì "Sắp phát hành" | `formatPublicationDate` |
| Giá bìa | Đúng chuỗi trong dữ liệu: `250k`, `2tr400k`, `5tr9`, `12tr`, `65USD` | `detail.js` |
| Số trang, số lượng in, đánh số | `Số trang: 652 trang`, `Số lượng in: 24 bản`, `Đánh số: 01–24` | `detail.js` |
| Thẻ phiên bản | `S500 • Đông A` và `2026 • 2tr400k` | `detail.js` |
| Tên trang sách | `Bố Già - Mario Puzo` | `detail.js` |
| Số phiên bản, tác phẩm | `16 Phiên Bản Bìa`, `(16 phiên bản)`; `27 tác phẩm` ở trang chủ, `(27 tác phẩm)` ở trang series | `detail.js`, `home.js`, `series.js` |
| Hạn bình chọn | `đến hết 20/01` | `home-vote.js`, `vote.js` |
| Thập niên, năm sinh | `2020s`; `Sinh: 1954 · Gyula, Hungary` | `award.js` |

- **Thứ tự khối:** giữ như hôm nay. Ví dụ khối "Phiên bản đang xem": Đơn vị phát hành, Những người thực hiện, Thông tin phát hành, Quy cách ấn phẩm.
- **Chữ mới:** chỉ khi không tránh được, liệt kê ở mục 9 để duyệt. Hiện còn 2: "Nhà sách" (tên bạn đặt cho mục menu) và "Không tìm thấy trang" (trang 404).

## 3. Phương án

### 3.1 Ba hướng đã cân

| | Hướng | Được | Mất | Kết luận |
|---|---|---|---|---|
| A | Giữ các trang, thêm một trang chuyện lớn | Ít việc | Chuyện và thông tin vẫn tách rời như hôm nay | Loại |
| B | Biến mọi trang thành cuộn chuyện | Ấn tượng | Tra cứu chậm (tìm kiếm, 126 trang năm), nặng trên điện thoại, việc rất lớn | Loại |
| C | Chuyện mở màn, thông tin làm nền | Chuyện ở đúng chỗ có chuyện; tra cứu vẫn nhanh | Phải làm một cơ chế chuyện dùng chung | **Chọn** |

### 3.2 Liều lượng chuyện theo từng trang

Theo 4 chế độ của impeccable. Chế độ do từng trang quyết, không do cả site.

| Chế độ | Trang | Chuyện chiếm bao nhiêu |
|---|---|---|
| Experience (người xem ở trong tác phẩm) | Kim Dung, Ôn truyện, Chauchaubook | Cả trang |
| Persuade (người xem quyết định đi tiếp) | Trang chủ | Dẫn đường; mỗi khu mục kết bằng nút đang có |
| Read (người xem cần hiểu) | Chi tiết sách, Một series, Vinh danh, Vinh danh theo năm, Giới thiệu | Một khúc ngắn, rồi tới thông tin |
| Operate (người xem làm một việc) | Tìm kiếm, Danh sách series, Tác phẩm Chauchaubook, Bình chọn (danh sách và từng cuộc), 404 | Không kể chuyện; nhanh và rõ |

### 3.3 Cơ chế kể chuyện dùng chung

- Mỗi khúc chuyện gồm một **sân khấu** dính trên màn hình và 2 đến 7 **nhịp**. Máy tính: sân khấu bên trái, nhịp bên phải. Điện thoại: sân khấu phía trên, nhịp trôi phía dưới.
- Luật mang từ `/kim-dung/` (skill `story-scroll-page`, luật 8):
  - chữ trôi theo tay, không ghim;
  - nhịp nào chạm vạch đọc (55% chiều cao màn hình) thì sân khấu đổi sang hình của nhịp đó, đổi bằng mờ chồng 0,75 giây;
  - hình nào hiện cũng rõ ít nhất 1,2 giây, ở cả hai chiều cuộn;
  - dừng ở đâu cũng là một trạng thái rõ.
- Ba kiểu sân khấu dùng lại khắp site:
  - **Bìa:** một bìa lớn đổi theo nhịp (phiên bản, bìa mới);
  - **Kệ:** gáy sách sáng dần (bộ sách);
  - **Trục năm:** năm, thập niên (Vinh danh).
- Khúc chuyện là bố cục mới cho dữ liệu đang hiện, không thêm chữ. Ví dụ "16 Phiên Bản Bìa" vẫn là cùng danh sách, cùng thứ tự, chỉ gom theo năm.
- Từ ui-ux-pro-max (mẫu "Scroll-Triggered Storytelling" và các luật UX):
  - có mục lục, có chỉ báo đang ở khu nào;
  - điện thoại giản lược chuyển động;
  - giữ thứ tự đọc trong HTML;
  - người dùng bật giảm chuyển động thì đổi hình ngay, không mờ chồng;
  - không có JS vẫn đọc đủ, vì mỗi nhịp có ảnh của nó;
  - có link bỏ qua tới nội dung chính;
  - vùng chạm tối thiểu 44 px, tương phản chữ tối thiểu 4,5:1;
  - ảnh dưới màn đầu tải lười, ảnh nào cũng giữ chỗ trước.
- Kỹ thuật: một file `story.js` nhỏ (IntersectionObserver, không thư viện) và `story.css`. HTML dạng `<section data-story>` chứa các `data-step`. Dùng cho mọi trang có chuyện; Kim Dung giữ cơ chế riêng của nó.
- Mỗi nhịp có `id` để chia sẻ link đúng chỗ.

### 3.4 Diện mạo: chốt ở bước chi tiết

- Wireframe cố ý để xám, chỉ để chốt bố cục, thứ tự, luồng; chưa nói màu, kiểu chữ.
- Giữ chắc: logo, tên Bìa Cứng, giọng văn và chữ đang có. Kim Dung giữ thuỷ mạc. Chauchaubook giữ xanh rêu (màu yêu thích của nghệ nhân).
- Bước đầu của phần chi tiết là vòng chọn diện mạo của impeccable (`concept-seed`): 3 thẻ hướng đi, trong đó có một thẻ "kiểu quen thuộc", rồi chọn một. Theo impeccable, không tự đặt màu, kiểu chữ trước vòng này. Bạn đã giao việc chọn cho Claude, trong khung màu dưới đây.
- Gợi ý của ui-ux-pro-max **không dùng** ở ba điểm:
  - bảng màu (nền kem, nâu, hổ phách) và cặp chữ Cormorant Garamond + Libre Baskerville: đúng lối mòn "giấy kem + chữ có chân" cho chủ đề sách mà impeccable cảnh báo, và Cormorant nằm trong danh sách phông mặc định cần tránh;
  - mẫu trang "Hero + lời khen + nút": site không có lời nhận xét thật của người đọc, mà `PRODUCT.md` cấm bịa;
  - phần còn lại của ui-ux-pro-max (luật UX, mẫu kể chuyện, kiểm trước khi giao) vẫn dùng như mục 3.3 và mục 8.
- **Màu, đã chốt (26/12/2026):** Claude tự chọn, miễn hợp với logo (tím `#6f4fc8`) và trang `/kim-dung/` (giấy `#f3eee3`, mực `#1c1b19`, đỏ son `#b3332b`). Cách kể chuyện này sẽ còn dùng nhiều, nên bảng màu phải dùng chung được cho mọi trang kể chuyện. Chauchaubook (`/chauchaubook`, `/chauchaubook/works`, theme bình chọn Chauchaubook) giữ xanh rêu như hiện tại.

## 4. Menu và sơ đồ trang

### 4.1 Menu

Máy tính:

```text
[Logo]  Nhà sách ▾  Sách bộ  Vinh danh  Ôn truyện  Bình chọn •  Chauchaubook ▾      [⌕ Tìm kiếm  /]
```

- **Nhà sách ▾** ("Nhà" như "nhà xuất bản", "nhà Đông A") mở bảng hai nhóm, Nhà Xuất Bản trước, Cty phát hành sau:
  - Nhà Xuất Bản: NXB Trẻ, NXB Kim Đồng, NXB Dân Trí, NXB Hội Nhà Văn;
  - Cty phát hành: Đông A, Đông Tây, Nhã Nam, Huy Hoàng, Bách Việt, Tao Đàn, Alpha Books, Omega Plus.

  Máy tính: mỗi nhóm xếp theo cột, mỗi cột tối đa 4 tên (bằng cột Nhà Xuất Bản). Cty phát hành hôm nay 8 tên là 2 cột; thêm Cty thì thêm cột sang phải, bảng không dài thêm. Ở 1.100 px bảng chứa được 5 cột Cty (20 tên); quá số đó thì mỗi cột thêm 1 tên. Điện thoại: tên xếp thành hàng nút, tự xuống dòng. Tên, thứ tự và link (`/search?q=Đông A`) giữ như hôm nay.
- **Sách bộ** → `/series`; **Vinh danh** → `/award/`; **Ôn truyện** → `/on-truyen/` (mới); **Chauchaubook ▾** giữ "Câu chuyện & Quy trình", "Tác phẩm".
- **Bình chọn** → `/vote/` (mới, mục 08b). Có cuộc đang mở thì hiện chấm nhỏ, không thêm chữ.
- **Tìm kiếm:** ô tìm thành nút (dùng chữ "Tìm kiếm", đang là nhãn của ô), phím tắt `/`, mở bảng tìm nhanh. Ô nhập giữ chữ gợi ý "Tìm theo tên sách, tác giả, NXB"; cuối bảng là nút "Xem thêm" mở trang tìm kiếm. Chỉ mục sách (`data/book.json`, khoảng 130 KB) chỉ tải khi mở bảng lần đầu.
- **Giới thiệu** xuống footer; điện thoại có link nhỏ cuối ngăn kéo.
- **Điện thoại:** `[Logo] ... [⌕] [☰]`. Menu là ngăn kéo, mục con mở tại chỗ.
- Mục đang xem có gạch chân và `aria-current`.
- **Đã đo** (chèn menu mới vào header hiện tại, giữ kiểu chữ in hoa, giãn chữ; ngày 26/12):

  | Bề ngang | 6 mục và nút tìm (Giới thiệu xuống footer) | 7 mục (giữ Giới thiệu) |
  |---|---|---|
  | 1.000 px | tràn | tràn |
  | 1.100 px | vừa, dư 47 px | tràn |
  | 1.200 px | vừa, dư 80 px | tràn |
  | 1.280 px | vừa, dư 65 px | tràn |
  | 1.366 px | vừa, dư 60 px | tràn |
  | 1.440 px | vừa, dư 56 px | tràn |

  Kết luận: đưa Giới thiệu xuống footer là đủ chỗ cho Bình chọn, từ khoảng 1.100 px. Hẹp hơn thì dùng menu điện thoại (hôm nay đổi ở 992 px, sẽ nâng lên khoảng 1.100 px). Chọn xong kiểu chữ mới thì đo lại.
- **Bình chọn nên có trên menu**, kèm trang danh sách `/vote/`:
  - đây là tính năng cộng đồng dùng lại được (một Worker, một D1 cho mọi cuộc); tháng 12 đã chạy 2 cuộc;
  - cuộc đã đóng (Andersen S500 đóng 26/12) có chỗ xem lại kết quả, không thành trang lẻ;
  - mục cố định dễ đoán hơn mục lúc hiện lúc ẩn. Lúc không có cuộc nào mở, trang chỉ còn kết quả cũ và chấm trên menu tắt.
- **Lưu ý tên "Nhà sách":** nhiều người đọc thành "hiệu sách" (nơi bán sách), trong khi site không bán. Bảng mở ra ghi rõ "Nhà Xuất Bản", "Cty phát hành" nên đỡ nhầm. Phương án khác là "Nhà làm sách": cũng vừa một hàng nhưng chỉ dư 10 đến 44 px.

### 4.2 Sơ đồ trang

```text
/                          Trang chủ
├── /search?q=             Tìm kiếm                     menu: các nhà trong "Nhà sách", nút Tìm kiếm
├── /series                Danh sách series             menu: Sách bộ
│   └── /series?id=        Một series
├── /detail?id=&edition=   Chi tiết sách, phiên bản
├── /award/                Vinh danh                    menu: Vinh danh
│   └── /award/<năm>/      126 trang năm (1901 → 2026)
├── /on-truyen/            Ôn truyện (MỚI)              menu: Ôn truyện
│   └── /kim-dung/         (sau này /tam-quoc/, /tay-du/)
├── /vote/                 Bình chọn, danh sách (MỚI)   menu: Bình chọn
│   └── /vote/<poll>/      Một cuộc bình chọn
├── /chauchaubook          Chauchaubook                 menu: Chauchaubook
│   └── /chauchaubook/works
├── /about                 Giới thiệu                   footer
└── 404 (MỚI)
Nội bộ, không lên production: /book-input.html
```

- Giữ mọi URL đang có, vì link đã chia sẻ và SEO. Chỉ thêm `/on-truyen/`, `/vote/` và trang 404.

### 4.3 Phần dùng chung

- Header, menu, footer viết một lần trong `partials/`. Script build chèn vào cả 138 file, kể cả template trang năm, nên sửa menu chỉ một chỗ.
- Footer: logo; Sách bộ, Vinh danh, Ôn truyện, Bình chọn, Chauchaubook, Giới thiệu; dòng `@BIACUNG.COM 2026` (năm tự cập nhật) như hôm nay.
- Bỏ màn chờ GIF, thay bằng khung xương đúng kích thước nội dung.
- Một bảng phiên bản `?v=` chung cho mọi trang, do build ghi.

## 5. Từng trang

Mỗi mục ghi: chế độ, bố cục, chữ giữ lại, trạng thái. Hình vẽ ở wireframe, cùng số thứ tự.

### 01 Trang chủ `/` · Persuade

- **Bỏ** câu "Mỗi bìa sách là một tác phẩm nghệ thuật." và đoạn dưới nó ("Nơi tụ lại của những cuốn sách không chỉ để đọc, mà còn để giữ.").
- **Màn đầu: phiên bản phát hành mới nhất**, chọn tự động lúc build (luật bạn đã chốt):
  1. lấy các phiên bản có `pub_date` trong 5 ngày gần nhất (từ hôm nay lùi 5 ngày), bỏ phiên bản "Sắp phát hành";
  2. ngày phát hành mới nhất lên trước;
  3. trùng ngày thì phiên bản không có giá bìa lên trước (thường là tựa bí ẩn, nên được lên trang chủ trước);
  4. rồi giá bìa cao nhất. Giá chỉ quy ra số để so (`5tr500k` = 5.500k, `5tr9` = 5.900k, `12tr` = 12.000k; `65USD` xếp cuối); trên trang vẫn hiện đúng chuỗi trong dữ liệu;
  5. còn trùng nữa thì lấy tựa mới vào kho hơn (thứ tự của Bìa Mới);
  6. 5 ngày qua không có phiên bản nào thì lấy phiên bản phát hành gần nhất trước đó, xếp cùng luật.

  Đã chốt (26/12/2026): ngày phát hành trước; chỉ khi trùng ngày mới xét giá (không giá trước, rồi giá cao).
- Hôm nay (26/12/2026, xét từ 21/12) luật trên ra **Hoàng Tử Bé** (Antoine De Saint-Exupéry), bản Thái Hà phát hành 25/12/2026, thẻ phiên bản `Thái Hà`. Ví dụ trùng ngày: ngày 15/12 có Ghi chép từ Nhà chết bìa da bò Ý (5tr500k) đứng trước bản 650k và Bằng lửa và gươm (390k).
- Màn đầu chỉ có, toàn bằng chữ và format đang có:
  - bìa lớn, chiếm phần lớn màn hình;
  - thẻ phiên bản như thẻ hôm nay (`Thái Hà`; phiên bản có Caption thì như `Ấn Bản Giới Hạn • Đông Tây`);
  - tên sách, tác giả;
  - nút "Xem chi tiết".

  Thông số (phát hành, giá bìa, số lượng in, đánh số) để ở trang sách, màn đầu không lặp lại.
- Làm lúc build nên ảnh màn đầu nằm sẵn trong HTML (tốt cho LCP). Có thể thêm khoá ghim tay trong `data/home.json` để chọn phiên bản khác khi cần (mục 9).
- **Sau màn đầu là một khúc chuyện cuộn liền**, thay cho các khu thẻ rời. Một sân khấu dính đi suốt trang (máy tính: cột trái; điện thoại: phía trên), chữ trôi bên cạnh hoặc bên dưới. Mỗi khu vài nhịp, hình đổi theo cơ chế chung (mục 3.3). Giữ đúng 4 khu đang có, không thêm khu (không có Vinh danh, Chauchaubook trên trang chủ). Thứ tự theo góp ý: Bìa Mới lên trước Sách Bộ:
  1. **Bình Chọn:** bìa bình chọn; chữ của thẻ hôm nay: "Đang mở bình chọn đến hết 20/01", câu hỏi, đoạn giới thiệu, "Bình chọn ngay", "N người đã bình chọn". Đã đóng thì "Đã đóng bình chọn", "Xem kết quả".
  2. **Ôn Truyện:** tranh thuỷ mạc; chữ của khu hiện có, bỏ câu giới thiệu "Ôn lại những bộ truyện lớn..." (theo góp ý): "15 bộ · Xuân Thu → Càn Long", "Kiếm hiệp Kim Dung", "Mười lăm bộ truyện..."), nút "Mở cuộn tranh".
  3. **Bìa Mới:** sân khấu Bìa, 3 nhịp, mỗi nhịp một cuốn mới với thẻ như hôm nay: tên, tác giả, "Sắp phát hành", `(1 phiên bản)`. Nhịp cuối có hàng 12 bìa (trượt ngang) và "Xem thêm" (tới `/search`).
  4. **Sách Bộ:** sân khấu Kệ, Đông A Classic (hoa văn) sáng dần theo năm: `2 tác phẩm` (2018), `9 tác phẩm` (2021), `18 tác phẩm` (2023), `26 tác phẩm` (2025). Nhịp cuối là 4 bộ trong `data/home.json` (`14 tác phẩm`, `24 tác phẩm`, `27 tác phẩm`, `18 tác phẩm`) và "Xem thêm" (tới `/series`).

  Phần thêm so với hôm nay chỉ là các nhịp dựng từ dữ liệu (kệ sáng dần theo năm, 3 bìa mới nhất); chữ và nút đều là chữ đang có.
- **Dải mục lục** gồm 4 tên khu, xuất hiện từ lúc khúc chuyện bắt đầu, dính dưới header, sáng theo khu đang đọc, bấm để nhảy tới khu đó.
- **Giảm chuyển động, không có JS:** như mục 3.3. Bật giảm chuyển động thì đổi hình ngay; không có JS thì mỗi nhịp hiện kèm ảnh của nó, vẫn đọc đủ.

### 02 Chi tiết sách `/detail?id=&edition=` · Read

- **Giữ cấu trúc:**
  - phần đầu của tựa sách: bìa, tên trang `Bố Già - Mario Puzo`, tên gốc, các thẻ;
  - rồi mục "16 Phiên Bản Bìa".
- **Khối "Phiên bản đang xem"** giữ thứ tự 4 ô: Đơn vị phát hành, Những người thực hiện, Thông tin phát hành ("Thông tin tác phẩm" với bìa Chauchaubook), Quy cách ấn phẩm. Ảnh phụ nằm dưới bìa. Vị trí như hôm nay: điện thoại ở đầu danh sách, máy tính mở ngay dưới hàng của phiên bản đang chọn.
- **"16 Phiên Bản Bìa" thành khúc chuyện:** cùng danh sách, cùng thứ tự (mới trước), gom theo năm, có sân khấu bìa dính bên cạnh. Mỗi dòng là thẻ phiên bản hôm nay (`S500 • Đông A`, `2026 • 2tr400k`), thêm một dòng hình thức chỉ ghi giá trị, không nhãn (`Bìa mềm`, `Bìa da PU · Bìa buckram`). Ô "Thông tin phát hành" vẫn ghi `Hình thức: Bìa mềm` như hôm nay. Bấm một dòng là chọn phiên bản đó (`&edition=`) như hôm nay.
- **Trạng thái:**
  - 1 phiên bản (296 trên 421 tựa): không có khúc chuyện;
  - đang tải: "Đang tải chi tiết sách...", khung xương;
  - sai id: "Không tìm thấy dữ liệu sách" kèm "Mở trang tìm kiếm";
  - ảnh lỗi: bìa thay thế như hôm nay.

### 03 Danh sách series `/series` · Operate

- Giữ chữ: "Series", "Danh sách series", câu giới thiệu, "Hiển thị tất cả 20 series", `(35 tác phẩm)`.
- Thẻ bộ: 3 bìa đầu bộ xếp chồng. Bộ chưa có cuốn nào (Mỗi Nhà Văn Một Tác Phẩm) vẫn hiện `(0 tác phẩm)`.
- Không thêm bộ lọc. Hai bộ còn dùng ảnh ở trang ngoài (nxbtre, hstatic): đưa ảnh về repo để đi qua Image Transformations.

### 04 Một series `/series?id=` · Read

- **Màn đầu:** "Series", tên bộ, mô tả bộ (dữ liệu).
- **Khúc chuyện lên kệ:**
  - sân khấu Kệ; mỗi nhịp là một năm có sách mới, số là tổng tác phẩm tới năm đó, viết như thẻ series `(9 tác phẩm)`;
  - cuốn chưa có năm thì vào nhịp "Sắp phát hành";
  - gáy dựng bằng chính ảnh bìa (cắt bằng CSS), không sinh ảnh mới; bấm một gáy mở cuốn đó.
- **Lưới:** "Hiển thị 27 phiên bản sách thuộc series “...”", `(N phiên bản)`, "Xem thêm". Không thêm sắp xếp, lọc.
- **Trạng thái:** bộ dưới 4 tác phẩm (Dune: 2) bỏ khúc chuyện, hiện lưới ngay; bộ 0 tác phẩm hiện "Series này hiện chưa có tác phẩm nào."

### 05 Tìm kiếm `/search?q=` · Operate

- Giữ cách tìm (`q`) và chữ:
  - tiêu đề "Kết quả tìm kiếm", câu hướng dẫn khi chưa nhập;
  - "Tìm thấy N phiên bản sách phù hợp điều kiện tìm kiếm";
  - câu khi không có kết quả, "Xem thêm";
  - tiêu đề tab giữ "Kết quả tìm kiếm “...”", "Tất cả kết quả".
- Đổi bố cục: ô tìm lớn trên đầu, lưới bìa rộng hơn.
- Bộ lọc, sắp xếp: không làm đợt này vì cần nhãn mới. Muốn có thì duyệt chữ riêng.

### 06 Vinh danh `/award/` · Read

- Giữ chữ: "Sách · Tác giả · Giải thưởng", tiêu đề "Giải thưởng sách và văn học 2026", câu giới thiệu, "Người đoạt giải", "Tác phẩm đoạt giải", "Chưa công bố", "Không trao giải", thập niên `2020s`, ghi nguồn ảnh "Ảnh: ...".
- Thập niên thành trục dính (máy tính: cột trái; điện thoại: dải ngang dưới header). Cuộn tới đâu, trục sáng tới đó; bấm để nhảy.
- Tác phẩm có sách trên site: tên là link về trang sách như hôm nay, thêm bìa nhỏ của site. Không thêm nhãn đánh dấu.

### 07 Vinh danh theo năm `/award/<năm>/` (126 trang) · Read

- Giữ khối và chữ: "Người đoạt giải", "Quốc tịch", "Sinh" (`1954 · Gyula, Hungary`), "— Lý do trao giải", "Tác phẩm đoạt giải", "Nhà xuất bản", "Xuất bản", "— Nhận định của hội đồng", "Không trao giải".
- Mục lục các giải dính trên màn; năm trước, năm sau bằng mũi tên và số năm, không thêm chữ.
- Làm bằng template trong `script/generate-award-pages.js`, sinh lại cả 126 trang.

### 08 Một cuộc bình chọn `/vote/<poll>/` · Operate

- Giữ toàn bộ chữ của từng cuộc: câu hỏi, đoạn giới thiệu, "Bìa bình chọn", "phiếu", "đến hết 20/01", "Chọn một chiếc bìa", "Chọn bìa này" / "Đã chọn bìa này", "Gửi bình chọn", "Bảng xếp hạng" / "Kết quả trực tiếp", "Rủ bạn cùng bình chọn", khối "Lưu ý". Ô "Bạn muốn chất liệu gì?" của Andersen S500 giữ nguyên.
- Đổi bố cục: trên điện thoại, chọn xong thì nút "Gửi bình chọn" dính ở đáy, kèm tên bìa đã chọn; cả thẻ là vùng chạm.
- Thông báo giữ chữ cũ ("Cảm ơn bạn! Đã ghi nhận phiếu cho “...”.", "Bình chọn đã đóng. Đây là kết quả cuối cùng.", "Chưa kết nối được máy chủ bình chọn. Trang sẽ tự thử lại."...).
- Giữ nguyên API và D1.
- Cuộc Chauchaubook giữ theme xanh rêu như hiện tại (lấy từ trang Chauchaubook).

### 08b Bình chọn, danh sách `/vote/` · Operate · MỚI

- Đích của mục "Bình chọn" trên menu.
- Chỉ dùng chữ có sẵn: "Bình Chọn", "Đang mở bình chọn", "Đã đóng bình chọn", "Bình chọn cộng đồng · ...", "Bìa bình chọn", "phiếu", "đến hết 20/01", "Dẫn đầu", "Bình chọn ngay", "Xem kết quả".
- Sinh lúc build từ `data/vote/*.json` theo `opens_at`, `closes_at`: đang mở (gần hạn trước), rồi đã đóng (mới nhất trước). Mỗi thẻ dẫn tới `/vote/<poll>/`.
- Số phiếu và bìa dẫn đầu lấy từ `GET /api/vote/:pollId`; API lỗi thì vẫn hiện danh sách, chỉ ẩn số.
- Không có cuộc nào mở: ẩn nhóm "Đang mở bình chọn", tắt chấm trên menu; không thêm câu báo.

### 09 Chauchaubook `/chauchaubook` · Experience

- Giữ 6 phần và toàn bộ chữ: 01 · Câu chuyện, 02 · Quy trình, 03 · Nguyên phụ liệu và Bảo quản, 04 · Tuyển chọn ("Xem toàn bộ tác phẩm →"), 05 · Báo chí, 06 · Liên hệ.
- "02 · Quy trình" (5 bước: Trao đổi và thấu hiểu, Hiểu cuốn sách, Ý tưởng và thiết kế demo, Gia công và hoàn thiện, Kiểm tra và trao trả) thành khúc chuyện cuộn: ảnh từng bước đổi theo nhịp.
- **Giữ màu xanh rêu như hiện tại**, màu yêu thích của nghệ nhân Chauchaubook. Khung trang (header, footer) và cách kể chuyện theo diện mạo chung; ảnh của họa sĩ làm chủ.

### 10 Tác phẩm Chauchaubook `/chauchaubook/works` · Operate

- Giữ chữ: "Tuyển tập Chauchaubook", tiêu đề, câu giới thiệu, "Xem thêm".
- Xem ảnh lớn ngay trên trang:
  - nút ‹ › ✕ là biểu tượng; nhãn cho trình đọc màn hình dùng chữ đang có ở trang bình chọn ("Ảnh trước", "Ảnh sau", "Đóng");
  - link "Xem chi tiết ↗";
  - dùng được bằng bàn phím.
- Sửa lỗi ảnh loader 404, thay bằng khung xương.
- Giữ màu xanh rêu như trang 09.

### 11 Giới thiệu `/about` · Read

- Giữ chữ, chia thành 3 nhịp theo 3 đoạn đang có, không thêm tiêu đề; giữ giọng "(chúng) tôi", "ổng".
- 3 con số tự sinh: "Tác giả", "Tựa sách", "Bản bìa".
- Vào trang từ footer (và link nhỏ cuối ngăn kéo trên điện thoại).

### 12 Ôn truyện `/on-truyen/` · Experience · MỚI

- Dùng lại chữ của khu Ôn Truyện trên trang chủ:
  - tiêu đề "Ôn Truyện" (không dùng câu giới thiệu "Ôn lại những bộ truyện lớn...", theo góp ý);
  - thẻ Kim Dung: "15 bộ · Xuân Thu → Càn Long", "Kiếm hiệp Kim Dung", câu mô tả, nút "Mở cuộn tranh".
- Danh sách truyện lấy từ một file dữ liệu (`data/on-truyen.json`). Thêm truyện là thêm một mục; chữ của mục đó duyệt cùng trang truyện.
- Không hiện "Sắp có": Tam Quốc diễn nghĩa, Tây Du ký chỉ lên khi trang đã xong.
- Khu Ôn Truyện trên trang chủ vẫn giữ. Thêm trang vào sitemap, có ảnh chia sẻ riêng.

### 13 Kim Dung `/kim-dung/` · Experience · giữ nguyên

- Không đổi lời, tranh, chuyển động.
- Thanh trên thêm link "Ôn truyện" cạnh "Bìa Cứng".
- Mọi sửa làm theo skill `story-scroll-page`, chạy lại `qa_page.mjs` và `qa_motion.mjs`.

### 14 404 · MỚI

- Một dòng chữ mới, cần duyệt: "Không tìm thấy trang".
- Còn lại dùng chữ có sẵn: ô tìm với chữ gợi ý cũ, nút "Mở trang tìm kiếm" (đang có ở trang sách); header, footer chung.
- Cloudflare trả trang này với mã 404.

### 15 Nhập sách `/book-input.html` · nội bộ

- Giữ nguyên giao diện và logic (CLAUDE.md không cho đổi form, API nhập liệu). Chỉ không đưa lên production sau khi migrate; vẫn chạy bằng `npm start`.

## 6. Migrate sang Cloudflare

### 6.1 Chọn gì

- **Cloudflare Workers + Static Assets**, không chọn Pages:
  - Cloudflare đang hướng dự án mới sang Workers;
  - Workers đọc được `_headers`, `_redirects`, có trang 404, chạy được code trước file tĩnh (`run_worker_first`), về sau gộp được Worker ảnh chia sẻ vào cùng chỗ;
  - request tới file tĩnh không tính phí, không giới hạn.
- Giới hạn bản Free: 20.000 file mỗi phiên bản, 25 MiB mỗi file. Site cần khoảng 2.960 file, file lớn nhất 1,8 MB, nên còn dư nhiều.
- Pages cũng dùng được (cùng giới hạn file) nhưng không có lợi gì thêm.

### 6.2 Sau khi chuyển

```text
Người xem → Cloudflare: DNS, HTTPS, Web Analytics, Image Transformations (giữ)
  ├── /detail*, /series*  → Worker biacung-og    (giữ, route)
  ├── /api/vote*          → Worker biacung-vote  (giữ, route) → D1 biacung
  └── còn lại             → Worker biacung-site  (MỚI, Custom Domain): dist/ + _headers + _redirects + 404

Build: push lên GitHub → Workers Builds → npm run build + build-site → deploy
       nhánh main lên production; nhánh khác có link xem trước
```

- Trên cùng một tên miền, route được ưu tiên hơn Custom Domain, và `fetch()` từ Worker route đi tới Worker site như đi tới origin. Vì vậy hai Worker cũ chạy tiếp, không phải sửa logic (chỉ sửa chú thích còn nhắc GitHub Pages).
- Về sau có thể gộp `biacung-og` vào `biacung-site` bằng `run_worker_first: ["/detail*", "/series*"]` để còn một chỗ deploy.

### 6.3 Các bước

> Trạng thái 27/12/2026: bước 1–4, 6, 7 đã xong; `biacung.com` chạy trên `biacung-site` (giao diện cũ, từ `main`). Còn bước 5 (Workers Builds), bước 8 (chuyển `www` sang Redirect Rule, tắt GitHub Pages sau 1–2 tuần). Chi tiết ở `worker/README.md`.

1. **Build sạch** (`script/build-site.js`):
   - chép theo danh sách cho phép vào `dist/`: các file HTML của trang, `assets/`, `data/` (trừ `_raw` và `template`), `sitemap.xml`, `robots.txt`, `site.webmanifest`;
   - không chép `docs/`, `script/`, `worker/`, `.claude/`, các file `.md`, `book-input.html`;
   - bước này cũng chèn header, footer chung, màn đầu trang chủ (mục 5, trang 01) và bảng `?v=` (mục 4.3).
2. **Cấu hình** `wrangler.jsonc` ở gốc repo: `assets.directory = "./dist"`, `not_found_handling = "404-page"`, `html_handling = "auto-trailing-slash"`.
3. **`_headers`:**
   - CSS, JS (đã có `?v=`): cache dài;
   - ảnh: cache vài tuần;
   - HTML, JSON: cache ngắn;
   - thêm vài header bảo mật cơ bản (`X-Content-Type-Options`, `Referrer-Policy`).
4. **`_redirects`:** `/index.html` về `/`, và các dạng URL cũ. Kiểm `/about.html`, `/detail.html?id=...`, `/award/2025` (thiếu dấu `/` cuối) đều về đúng trang và giữ query.
5. **Deploy:** Workers Builds nối với repo GitHub. Push `main` là tự lên, giống GitHub Pages hôm nay; nhánh khác có link xem trước, dùng ngay để duyệt đợt nâng cấp này. Cách khác: GitHub Actions với `wrangler-action`, hoặc deploy tay bằng `wrangler deploy`.
6. **Chạy song song để so:** deploy lên link `workers.dev` hoặc link xem trước. Script kiểm mọi URL trong sitemap (574 URL) và các URL cũ: mã trả về, thẻ `og:` của `/detail` và `/series`, ảnh qua Image Transformations, API bình chọn, trang Kim Dung.
7. **Chuyển tên miền:** gắn Custom Domain `biacung.com` cho `biacung-site` vào giờ ít người xem, rồi kiểm lại bước 6 trên tên miền thật. Giữ GitHub Pages bật 1–2 tuần để có đường lui: gỡ Custom Domain, trả bản ghi DNS về GitHub.
8. **Dọn:**
   - tắt GitHub Pages;
   - cập nhật README, CLAUDE.md, `worker/README.md`, chú thích trong `wrangler*.toml`, ghi chú bộ nhớ về hosting;
   - có thể chuyển repo sang private, vì không còn bị GitHub Pages buộc public.

### 6.4 Rủi ro và cách đỡ

| Rủi ro | Cách đỡ |
|---|---|
| Gián đoạn lúc đổi tên miền | Làm vào giờ vắng; đã kiểm trên link xem trước; lui được trong vài phút |
| Khác cách xử lý URL (dấu `/` cuối, `.html`, query) | Kiểm cả 574 URL trong sitemap và các URL cũ trước khi đổi |
| Worker ảnh chia sẻ lấy trang từ origin mới | Kiểm `og:image` của vài trang `/detail`, `/series` bằng curl, giả làm crawler Facebook |
| Lần tải đầu khoảng 400 MB ảnh | Chỉ lâu lần đầu; các lần sau chỉ tải file thay đổi |
| Web Analytics tự chèn, Image Transformations | Cùng zone nên vẫn chạy; vẫn kiểm sau khi đổi |
| Workers Builds cần quyền đọc repo | Cài GitHub App của Cloudflare cho riêng repo này |

### 6.5 Làm sau khi chuyển: 126 trang năm giải thưởng thành 1 khuôn, gộp Worker `biacung-og`

Ghi ngày 27/12/2026, bạn đã đồng ý. Chỉ làm khi `biacung.com` đã chạy trên Worker `biacung-site`, vì GitHub Pages không chạy được code ở server; làm sớm thì trang năm trên GitHub Pages sẽ hỏng.

- **Hiện trạng:**
  - `/award/` và `/award/<năm>/` đều đọc `data/awards/*.json` rồi mới vẽ nội dung bằng JS; `/award/#decade-2010` đã chạy.
  - 126 file `award/<năm>/index.html` chỉ là khung, khoảng 11 KB mỗi file, do `script/generate-award-pages.js` sinh. Giữa các năm chỉ khác `title`, `description`, `canonical`, `og:*`, `twitter:*` (cả ảnh chân dung người đoạt giải), JSON-LD, tiêu đề h1, nút ‹ năm trước / năm sau › và ảnh preload.
  - Mỗi lần sửa header, footer hay `?v=`, cả 126 file đổi theo. Ví dụ: commit dời `/kim-dung/` có 166 file.
- **Không làm:** gộp về một trang `/award/#2010`. Google không lập chỉ mục phần sau `#`, nên 126 URL năm sẽ rơi khỏi kết quả tìm kiếm, và link chia sẻ mất ảnh xem trước riêng.
- **Cách làm:**
  - Một khuôn `award/year.html`: header, footer chung, chỗ trống cho các thẻ riêng từng năm.
  - `wrangler.jsonc` thêm `main` và `assets.run_worker_first: ["/award/*"]`. Worker đọc dữ liệu năm đó qua `env.ASSETS`, rồi dùng `HTMLRewriter` điền các thẻ khác nhau kể trên, giống cách `biacung-og` làm cho `/detail`.
  - Năm không có dữ liệu thì trả trang 404, mã 404. `/award/` và `/award/<năm>` (thiếu `/` cuối) giữ cách xử lý hiện nay.
  - Cách chọn chữ mô tả và ảnh chân dung chuyển từ `generate-award-pages.js` sang một module dùng chung cho cả Worker và test, để không viết hai lần.
- **Sửa theo:** `build-partials.js` (bỏ `award/<năm>/`), `build-site.js`, `generate-sitemap.js` (vẫn đủ 126 URL), `release-audit.js`, `check-site-urls.js`, test, `worker/README.md`, README.
- **Kiểm trước khi báo xong:**
  - so thẻ `<head>` và h1 của cả 126 năm do Worker trả với file đang có: phải giống hệt;
  - `site:check` qua mọi URL trong sitemap;
  - curl giả làm crawler Facebook với vài năm, phải thấy đúng `og:image`;
  - chụp vài năm ở 390 và 1440;
  - số lượt Worker dự kiến nằm trong gói miễn phí (100.000 lượt/ngày).
- **Kết quả mong đợi:** repo bớt 125 file HTML. Mỗi lần sửa menu hay footer chỉ còn khoảng 40 file đổi.

#### Cùng lượt: gộp Worker `biacung-og` vào `biacung-site`

Ghi ngày 27/12/2026, bạn đã đồng ý, làm sau. Làm cùng lượt với việc gom trang năm ở trên, vì cả hai cần thêm `main` (code Worker) cho `biacung-site`, dựng một lần dùng chung; chỉ bắt đầu sau khi giao diện mới đã lên `biacung.com` và chạy ổn 1–2 tuần.

- **Ba Worker hiện có:** `biacung-site` (trang và ảnh), `biacung-og` (thẻ `og:*` cho `/detail`, `/series` khi chia sẻ link), `biacung-vote` (API bình chọn, D1, khoá Turnstile).
- **Gộp `biacung-og`:** `run_worker_first` thêm `/detail*`, `/series*`; đọc trang và JSON qua `env.ASSETS` thay vì `fetch()` tới origin; giữ nguyên cách thay thẻ trong `worker/src/og.js` (chuyển sang module dùng chung, giữ test). Xong thì gỡ route và xoá Worker `biacung-og`, bỏ `wrangler.og.toml`, `deploy:og`.
- **Giữ riêng `biacung-vote`:** site deploy theo từng lần thêm sách, còn Worker bình chọn có database, khoá bí mật và hạn đóng đóng gói lúc deploy; để riêng thì deploy site không đụng tới phiếu bầu.
- **Kiểm:** curl giả làm crawler Facebook với vài `/detail?id=&edition=`, `/series?id=`: `og:image`, `og:title`, `canonical` phải giống hệt bản `biacung-og` đang trả; `site:check`; số lượt Worker không đổi so với hiện nay (mỗi lượt `/detail`, `/series` vốn đã chạy `biacung-og`).

## 7. Lộ trình

| Giai đoạn | Việc | Kết quả |
|---|---|---|
| 0 | Kế hoạch và wireframe (bản này) | Chốt hướng |
| 1 | Migrate Cloudflare, chưa đổi giao diện: build sạch, 404 tạm, kiểm URL | Site chạy trên Cloudflare, có link xem trước |
| 2 | Chọn diện mạo (vòng `concept-seed` của impeccable), DESIGN.md, tokens; header, menu, tìm nhanh, footer dùng chung; `story.js` | Hệ thống dùng chung |
| 3 | Trang chủ (cả màn đầu tự chọn), Ôn truyện, 404 | |
| 4 | Chi tiết sách, Danh sách series, Một series, Tìm kiếm | |
| 5 | Vinh danh, template 126 trang năm, Giới thiệu | |
| 6 | Bình chọn (danh sách `/vote/` và trang từng cuộc), Chauchaubook (2 trang) | |
| 7 | Nối Kim Dung; rà toàn site (impeccable `audit`, `polish`; checklist của ui-ux-pro-max); phát hành | |

- Giai đoạn 1 làm trên một nhánh riêng, PR riêng vào `main`, vì không dính giao diện.
- Giai đoạn 2–7 làm trên `feature/site-upgrade`, mỗi giai đoạn một lượt commit, duyệt trên link xem trước. Lên `main` một lần khi xong cả đợt, hoặc từng trang (mục 9).

## 8. Kiểm tra trước khi báo xong (mỗi giai đoạn)

- **Chữ và format:** script so mọi chữ trên trang mới với chữ đang có trong code hiện tại; chữ nào mới thì liệt kê để duyệt trước khi báo. Ngày, giá, số đúng format ở mục 2.5; thứ tự khối như hôm nay.
- Chụp mọi trang ở 390×844, 375×667, 1440×900, 1366×650; không tràn ngang; console sạch.
- Khúc chuyện: đo theo thời gian như `qa_motion.mjs` (hình rõ ít nhất 1,2 giây ở cả hai chiều cuộn); thử chế độ giảm chuyển động; thử tắt JS.
- Bàn phím đi được hết trang, vòng focus thấy rõ; tương phản 4,5:1; vùng chạm 44 px.
- Lighthouse trên điện thoại: LCP dưới 2,5 giây, CLS dưới 0,1.
- `npm test`, `npm run release:check`; sau khi migrate: kiểm 574 URL.
- Chạy `impeccable detect` sau khi sửa giao diện; đi hết checklist trước khi giao của ui-ux-pro-max.
- Rà toàn trang và sửa theo loại lỗi trước khi báo, như đã làm ở Kim Dung.

## 9. Cần chốt

1. Hướng C "chuyện mở màn, thông tin làm nền", với liều lượng chuyện như bảng 3.2.
2. Menu: Nhà sách ▾ (Nhà Xuất Bản trước, Cty phát hành sau; máy tính xếp cột, mỗi cột 4 tên) · Sách bộ · Vinh danh · Ôn truyện · Bình chọn · Chauchaubook ▾, nút "Tìm kiếm"; Giới thiệu xuống footer.
3. Hai chữ mới: "Nhà sách" (giữ, hay đổi "Nhà làm sách") và "Không tìm thấy trang" ở trang 404.
4. Bình chọn lên menu, kèm trang danh sách `/vote/` (đề xuất: có).
5. Màn đầu trang chủ: gọn (bìa, thẻ phiên bản, tên sách, tác giả, "Xem chi tiết"), luật chọn đã chốt ở mục 5 (ngày trước, trùng ngày mới xét giá); còn lại: có cần khoá ghim tay không.
6. Làm migrate Cloudflare trước, deploy bằng Workers Builds (push `main` là lên, nhánh khác có link xem trước).
7. Giao diện mới lên production cả đợt một lần, hay từng trang.

## Tài liệu tham khảo

- [Giới hạn của Workers (static assets: số file, cỡ file)](https://developers.cloudflare.com/workers/platform/limits/)
- [Chuyển từ Pages sang Workers](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)
- [Cấu hình static assets, `run_worker_first`](https://developers.cloudflare.com/workers/static-assets/binding/)
- [Routes của Workers](https://developers.cloudflare.com/workers/configuration/routing/routes/)
- [Custom Domains của Workers](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
