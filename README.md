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
- `/story/`: "Ôn truyện", the list of story pages (`story/index.html`, from `data/stories.json`)
- `/story/kim-dung/`: scroll story of the Kim Dung universe (`story/kim-dung/index.html`; the old `/kim-dung/` sends visitors here; ink wash art painted by a local image model in the shared repo `../paint.biacung.com`, see its README; cards from `script/kim-dung-data.js`)
- `/vote/<poll>`: community poll page, such as `/vote/andersen-s500` or `/vote/chauchaubook` (votes go to the Cloudflare Worker in `worker/`, see `worker/README.md`)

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

One server runs the whole site, the book input form and its save API, with the same extensionless URLs as GitHub Pages:

```bash
npm start
```

Then open the URL printed in the log (`http://127.0.0.1:3000`, or 3001+ if 3000 is busy; set `PORT=5500 npm start` for a fixed port). Physical `.html` files remain in place so previously shared legacy URLs continue to work.

### Nhập dữ liệu sách

Mở `/book-input.html` trên URL trong log của `npm start`. Form và API lưu file phải cùng origin. Kiểm tra `/api/index-state` trả JSON trước khi nhập; việc trang HTML mở được chưa đủ để xác nhận có thể lưu. Luồng chính là tải sách theo slug, nhập hoặc chỉnh dữ liệu, xem trước JSON và lưu vào workspace.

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

Generated files (sorted `data/book.json`, award year pages, `sitemap.xml`, `data/book-catalog.json`, `data/site-stats.json`) are rebuilt with:

```bash
npm run build
```

Before publishing updates, run `npm run release:check` (`build` + audit). The audit confirms that:

- Important pages still contain required SEO metadata
- Sitemap content is up to date
- Core files exist
- JSON references are valid

## Deployment

Since 2026-12-27 the live site is served by the Cloudflare Worker `biacung-site` (static assets from `dist/`, config in `wrangler.jsonc`, custom domain `biacung.com`). Deploy from the `main` branch with `npm run site:deploy` (it stops before publishing when the audit or any test fails); a push alone does not publish yet. Details, preview links and rollback: `worker/README.md`.

Cloudflare also provides:

- DNS management
- HTTPS enforcement
- proxy and edge protection
- Cloudflare Web Analytics
- Image Transformations (widths 480 and 1200)

GitHub Pages is still enabled for a short while as a fallback and still serves `www.biacung.com`, which redirects to `biacung.com`.

Cloudflare Web Analytics is expected to use Cloudflare automatic setup.

## Notes

- `sitemap.xml` should be regenerated when content changes
- `robots.txt` should continue to point to the production sitemap

## License

See [LICENSE](LICENSE).
