# Bình chọn: Cloudflare Worker + D1

Trang vẫn nằm trên GitHub Pages. Worker `biacung-vote` chỉ xử lý `biacung.com/api/vote*`.
Worker `biacung-og` (ảnh xem trước khi chia sẻ link sách/series) có mục riêng ở cuối file.

## Thông tin hệ thống

| Mục | Giá trị |
|---|---|
| D1 database | `biacung` (database chung của site, region APAC) |
| `database_id` | `19a75998-07e1-4f81-bca1-ca6f3274df8b` |
| Binding trong code | `env.DB` |
| Worker | `biacung-vote` |
| Route | `biacung.com/api/vote*` |
| Vars (`wrangler.toml`) | `TURNSTILE_SITE_KEY` (đang trống = tắt), `MAX_VOTES_PER_IP` = `30` |
| Secrets (không commit) | `IP_SALT` (đã đặt); `TURNSTILE_SECRET` chỉ cần khi bật Turnstile |

`database_id` không phải mật khẩu: muốn truy cập vẫn phải đăng nhập tài khoản Cloudflare.

## Bảng trong database

| Bảng | Nội dung |
|---|---|
| `votes` | Mỗi phiếu một dòng: `poll_id`, `device_id`, `option_id`, `other_text`, `ip_hash`, `created_at`. Khóa chính `(poll_id, device_id)` |
| `vote_tallies` | Tổng theo lựa chọn: `poll_id`, `option_id`, `count` |

Wrangler tự tạo thêm bảng `d1_migrations` để nhớ migration nào đã chạy.

## Lệnh thường dùng

**Luôn `cd worker` trước.** Chạy `npx wrangler deploy` ở thư mục gốc, wrangler sẽ tưởng đây là site tĩnh mới và tạo nhầm một Worker khác.

```bash
cd worker
npx wrangler login        # khi chưa đăng nhập
npx wrangler d1 list
```

Kết quả hiện tại (hoặc mở `https://biacung.com/api/vote/andersen-s500`):

```bash
npx wrangler d1 execute biacung --remote --command \
  "SELECT option_id, count FROM vote_tallies WHERE poll_id='andersen-s500' ORDER BY count DESC"
```

Câu trả lời "Khác":

```bash
npx wrangler d1 execute biacung --remote --command \
  "SELECT other_text, COUNT(*) AS n FROM votes WHERE poll_id='andersen-s500' AND option_id='other' GROUP BY other_text ORDER BY n DESC"
```

Phiếu theo ngày (`created_at` là giờ UTC, giờ Việt Nam = UTC+7):

```bash
npx wrangler d1 execute biacung --remote --command \
  "SELECT substr(datetime(created_at,'+7 hours'),1,10) AS day, option_id, COUNT(*) AS n FROM votes WHERE poll_id='andersen-s500' GROUP BY day, option_id"
```

Sao lưu toàn bộ database (file có `device_id`, `ip_hash`: lưu ngoài repo, vì repo public):

```bash
npx wrangler d1 export biacung --remote --output ~/biacung-backup.sql
```

## Chạy thử local (không đụng dữ liệu thật)

```bash
npm start          # site: http://127.0.0.1:3000
npm run vote:dev   # API: http://localhost:8787, dữ liệu ở worker/dev/local-votes.sqlite
```

Reset: xóa `worker/dev/local-votes.sqlite` rồi chạy lại `vote:dev`, và xóa các key `biacung.vote.*` trong `localStorage` của trình duyệt. Test: `npm test`.

## API

| Request | Kết quả |
|---|---|
| `GET /api/vote/<poll>` | `{ poll_id, status, total, counts, updated_at, turnstile_site_key }` |
| `POST /api/vote/<poll>` | Body `{ device_id, option_id, other_text?, turnstile_token? }` → `201`, hoặc `409` nếu thiết bị đã vote |

## Đóng hoặc đổi poll

Sửa `closes_at` (hoặc `"status": "closed"`) trong `data/vote/<poll>.json`, push site **và** chạy `npx wrangler deploy`, vì Worker đóng gói JSON lúc deploy. Nếu `closes_at` đã deploy sẵn thì đến hạn poll tự đóng.

Các poll hiện có:

| Poll | Trang | Mở đến hết |
|---|---|---|
| `andersen-s500` | `/vote/andersen-s500/` | 25/12/2026 |
| `chauchaubook` | `/vote/chauchaubook/` | 20/01/2027 |

Trang chủ có một thẻ `<a data-home-vote="<poll>">` cho mỗi poll trong `.home-vote-list` (section `#home-vote`). Poll nào hết hạn thì xóa thẻ của poll đó; khi không còn thẻ nào thì xóa cả section, thẻ `home-vote.js` trong `index.html` và khối "community poll teaser" cuối `assets/css/home.css`.

## Thêm poll mới (dùng chung database và Worker)

Không cần database hay bảng mới: các poll phân biệt bằng `poll_id`.

1. Tạo `data/vote/<poll>.json` (copy từ `andersen-s500.json`).
2. Import file đó vào `worker/src/polls.js` và thêm vào `POLLS`.
3. Tạo `vote/<poll>/index.html`, sửa `data-vote-poll`, nội dung, meta và ảnh. Màu mặc định trong `assets/css/vote.css` theo bản Andersen; poll khác thêm class theme trên `<body>` (ví dụ `vote-page--chauchaubook` đổi lại các biến `--vote-*`).
4. Trang chủ: thêm một thẻ `data-home-vote="<poll>"` vào `.home-vote-list`.
5. Thêm trang vào `script/release-audit.js`. Sitemap tự nhận khi chạy `npm run build`.
6. `npm test`, `npm run release:check`, rồi `cd worker && npx wrangler deploy` **trước** khi push site.

### Trường tùy chọn trong `data/vote/<poll>.json`

| Trường | Tác dụng |
|---|---|
| `choose_message` | Câu nhắc khi bấm gửi mà chưa chọn |
| `share_text` | Nội dung khi chia sẻ qua Zalo/Messenger trên điện thoại |
| `option_layout: "cover"` | Thẻ ảnh dọc 3:4, nút kính lúp mở ảnh lớn kèm gallery của edition (đọc từ `data/book/<book_id>.json`), bảng kết quả có ảnh nhỏ |
| `shuffle_options` | Xáo thứ tự lựa chọn mỗi lần mở trang |
| `results_sort: "count"` | Bảng kết quả xếp theo số phiếu |
| `results_limit` | Chỉ hiện N dòng đầu (cộng lựa chọn của người xem), có nút "Xem toàn bộ" |

Lựa chọn dạng `cover` dùng `image`, `book_id`, `edition_id`, tùy chọn `image_position` (CSS `object-position`, cho ảnh ngang). Lựa chọn dạng cũ dùng `example`, `allows_text` cho "Khác".

## Thêm tính năng khác dùng database `biacung`

1. Tạo `worker/migrations/0002_<ten>.sql`, đặt tên bảng có tiền tố theo tính năng. Không sửa file migration đã chạy.
2. `npx wrangler d1 migrations apply biacung --remote`.
3. API mới: gộp vào Worker này (thêm route) hoặc tạo Worker riêng khai báo cùng `database_id`.

## Dựng lại từ đầu

```bash
cd worker
npm install
npx wrangler login
npx wrangler d1 create biacung               # chép database_id vào wrangler.toml
npx wrangler d1 migrations apply biacung --remote
npx wrangler deploy
openssl rand -hex 32 | npx wrangler secret put IP_SALT
curl https://biacung.com/api/vote/andersen-s500
```

## Turnstile (tùy chọn, khi có phiếu bất thường)

1. Cloudflare dashboard → Turnstile → Add widget, hostname `biacung.com`, mode Managed.
2. Điền site key vào `TURNSTILE_SITE_KEY` trong `wrangler.toml`.
3. `npx wrangler secret put TURNSTILE_SECRET`, rồi `npx wrangler deploy`.

## Hạn mức gói Free

Workers: 100.000 request/ngày. D1: 100.000 dòng ghi và 5 triệu dòng đọc/ngày, 500 MB mỗi database; hạn mức đọc/ghi tính chung cả tài khoản. Một phiếu ghi khoảng 4 dòng. Trang chỉ tự cập nhật 30 giây một lần khi tab đang mở.

## Ảnh xem trước link sách và series: Worker `biacung-og`

Facebook, Zalo, Messenger không chạy JavaScript nên chỉ thấy meta chung trong `detail.html`/`series.html` (logo Bìa Cứng). Worker `biacung-og` lấy trang và JSON tương ứng từ GitHub Pages rồi thay `<title>`, `description`, `og:*`, `twitter:*`, `canonical`, `og:url`:

- `/detail?id=<book>&edition=<edition>`: dữ liệu `data/book/<id>.json`, ảnh là `thumbnail` của edition.
- `/series?id=<series>`: dữ liệu `data/series/<id>.json`, ảnh là `thumbnail` của series. Trang `/series` (danh sách) giữ meta tĩnh.

| Mục | Giá trị |
|---|---|
| Code | `worker/src/og.js` (logic tiêu đề/mô tả/ảnh theo `updateSeoMetadata` trong `assets/js/detail.js` và `updateSeriesDetailSeo` trong `assets/js/series.js`) |
| Cấu hình | `worker/wrangler.og.toml` |
| Route | `biacung.com/detail*`, `biacung.com/series*` |
| Test | `script/og-worker.test.js` (chạy trong `npm test`) |

Sách/series không tồn tại, id sai, lỗi mạng hoặc Worker lỗi: trả nguyên trang gốc như trước. JSON được cache ở edge 10 phút, nên sách/series mới push có thể cần vài phút mới có ảnh xem trước.

Deploy (chỉ cần lại khi sửa `og.js` hoặc route; thêm/sửa sách, series không cần deploy):

```bash
cd worker
npm run deploy:og
curl -s -A facebookexternalhit/1.1 "https://biacung.com/detail?id=gustave-flaubert-madame-bovary" | grep og:image
```

Facebook lưu cache phần xem trước: link đã chia sẻ trước khi có Worker (hoặc trước khi sửa ảnh bìa) cần quét lại ở [Sharing Debugger](https://developers.facebook.com/tools/debug/) → **Scrape Again**. Bình luận/bài đã đăng giữ ảnh chụp khung xem trước lúc đăng: quét lại không đổi được, phải sửa bình luận (xóa rồi dán lại link).

Gỡ: Cloudflare dashboard → Workers & Pages → `biacung-og` → xóa route (hoặc `npx wrangler delete -c wrangler.og.toml`).

## Site tĩnh trên Cloudflare: Worker `biacung-site`

Thay GitHub Pages. Cấu hình ở `wrangler.jsonc` (gốc repo), file tĩnh lấy từ `dist/`.

- **Build:** `npm run build && npm run build:site`. `script/build-site.js` chỉ chép file công khai vào `dist/`: các trang `.html` (trừ `book-input.html`), `assets/`, `award/`, `chauchaubook/`, `data/` (trừ `_raw`, `template`), `kim-dung/` (chỉ còn trang chuyển hướng), `story/`, `vote/`, `sitemap.xml`, `robots.txt`, `site.webmanifest`. Thêm thư mục trang mới thì thêm vào `PUBLIC_DIRS` trong script.
- **Header:** `cloudflare/_headers` (cache ảnh 7 ngày, CSS và JS 1 giờ, dữ liệu 5 phút; `nosniff`, `Referrer-Policy`).
- **URL cũ:** `html_handling: "auto-trailing-slash"` đã chuyển `/about.html` về `/about`, `/detail.html?id=...` về `/detail?id=...` (giữ query), `/award/2025` về `/award/2025/`. `cloudflare/_redirects` (script tự chép) trả 301 từ `/kim-dung`, `/kim-dung/` sang `/story/kim-dung/`; trên GitHub Pages việc này do trang nhỏ `kim-dung/index.html` làm (meta refresh, giữ `?` và `#`).
- **Trang 404:** chưa có `404.html` ở gốc repo thì script tạo trang tạm từ header, footer của `about.html`.
- **Chạy thử local:** `npm run site:dev` (cần `cd worker && npm install` một lần), rồi `npm run site:check` để kiểm mọi URL trong sitemap, URL cũ, file nội bộ (phải 404) và header.

### Deploy và chuyển tên miền (chỉ làm khi được yêu cầu)

1. `npm run site:deploy`: build rồi deploy lên `biacung-site.<tài khoản>.workers.dev`. Chưa đụng tên miền.
2. Kiểm trên link đó: `npm run site:check -- https://biacung-site.<tài khoản>.workers.dev`.
3. Gắn tên miền: Workers & Pages → `biacung-site` → Settings → Domains & Routes → Add Custom Domain `biacung.com` (hoặc thêm `"routes": [{ "pattern": "biacung.com", "custom_domain": true }]` vào `wrangler.jsonc` rồi deploy lại). Bản ghi DNS đang trỏ về GitHub Pages phải gỡ trước, Cloudflare sẽ báo nếu còn.
4. Kiểm lại trên tên miền thật: `npm run site:check -- https://biacung.com`; xem thêm `og:image` của `/detail`, `/series` và API bình chọn. Hai Worker `biacung-og`, `biacung-vote` giữ route, route được ưu tiên hơn Custom Domain nên không phải sửa.
5. Đường lui: gỡ Custom Domain, trả bản ghi DNS về GitHub Pages (giữ GitHub Pages bật 1–2 tuần).
6. Tự deploy khi push: nối repo ở Workers Builds, lệnh build `npm run build && npm run build:site`, lệnh deploy `npx wrangler deploy`.
