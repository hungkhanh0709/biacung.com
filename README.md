# biacung.com

`biacung.com` is a public static website about beautiful book editions, curated book pages, and selected book series.

## What this repo contains

- Static HTML pages for the public site
- CSS and JavaScript assets
- JSON data for books, series, authors, and awards
- Small maintenance scripts for sitemap generation and release checks

## Main pages

- `/`: homepage (`index.html`)
- `/detail`: book detail page (`detail.html`)
- `/series`: series listing and series detail page (`series.html`)
- `/search`: search page (`search.html`)
- `/about`: about page (`about.html`)
- `/chauchaubook`: Chauchaubook portfolio (`chauchaubook.html`)
- `/chauchaubook/works`: Chauchaubook works collection (`chauchaubook/works/index.html`)
- `/award/`: awards page (`award/index.html`)
- `/award/<year>/`: generated award archive for a specific year, such as `/award/2025/`

## Project structure

```text
.
├── assets/
│   ├── css/
│   ├── img/
│   └── js/
├── data/
│   ├── book/
│   ├── series/
│   ├── awards/
│   ├── template/
│   └── *.json
├── script/
├── index.html
├── detail.html
├── series.html
├── search.html
├── about.html
├── chauchaubook.html
├── chauchaubook/
│   └── works/
│       └── index.html
└── award*
```

## Local development

Image helpers (`script/book-images.py`) need Pillow in the project virtualenv:

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

Use the project server so local development resolves the same extensionless URLs as GitHub Pages:

Example:

```bash
npm run static-server
```

Then open:

```text
http://localhost:3000
```

The port can be changed with `PORT=5500 npm run static-server`. Physical `.html` files remain in place so previously shared legacy URLs continue to work.

### Nhập dữ liệu sách

Chạy server nhập liệu (server này cung cấp cả trang và API lưu file):

```bash
npm run book-input-server
```

Mở URL được in trong log rồi thêm `/book-input.html` (ví dụ `http://127.0.0.1:3001/book-input.html` nếu cổng 3000 đã được static-server dùng). Form và API lưu file phải cùng origin. Kiểm tra `/api/index-state` trả JSON trước khi nhập; việc trang HTML mở được chưa đủ để xác nhận có thể lưu. Luồng chính là tải sách theo slug, nhập hoặc chỉnh dữ liệu, xem trước JSON và lưu vào workspace.

Quy trình nhập trọn từ nội dung tự nhiên và ảnh: dùng `/book-intake`, xem
[hướng dẫn](.claude/skills/book-intake/references/book-intake-workflow.md). Nháp nằm ở
`data/_raw/`, một tựa sách mỗi lượt; có thể đặt ảnh trực tiếp vào đây.
Agent tra `title_original` theo [quy trình tra tên nguyên tác](.claude/skills/book-intake/references/book-intake-workflow.md#tra-tên-nguyên-tác),
ưu tiên trang bản quyền và nguồn tác giả/NXB/thư viện; Goodreads chỉ là nguồn bổ sung nếu truy cập được.
Agent tự bổ sung phần thiếu, điền form hiện có, chuẩn hóa ảnh, kiểm tra liên kết/UI rồi dọn nội dung
`data/_raw/` sau khi hoàn tất để dùng lại cho sách tiếp theo.

Agent bắt đầu bằng `node script/book-intake.js sources` để thấy cả ảnh bị gitignore,
xem từng ảnh và ghi review trước khi lưu; không kết luận raw trống từ git status.

## Release workflow

Before publishing updates, it is recommended to run:

```bash
npm run release:check
```

This helps confirm that:

- Important pages still contain required SEO metadata
- Sitemap content is up to date
- Core files exist
- JSON references are valid

## Deployment

The live site is published on GitHub Pages.

Cloudflare is used in front of GitHub Pages for:

- DNS management
- HTTPS enforcement
- proxy and edge protection
- Cloudflare Web Analytics

Cloudflare Web Analytics is expected to use Cloudflare automatic setup.

## Notes

- `sitemap.xml` should be regenerated when content changes
- `robots.txt` should continue to point to the production sitemap

## License

See [LICENSE](LICENSE).
