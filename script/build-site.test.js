const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const { listPublicFiles, buildFallbackNotFoundPage, buildSite } = require("./build-site");

const ROOT = path.resolve(__dirname, "..");

test("build-site: chỉ chép trang, ảnh và dữ liệu công khai", () => {
  const files = new Set(listPublicFiles(ROOT));
  for (const file of ["index.html", "detail.html", "series.html", "search.html", "about.html", "chauchaubook.html",
    "award/index.html", "award/2025/index.html", "story/index.html", "story/kim-dung/index.html", "kim-dung/index.html",
    "vote/chauchaubook/index.html",
    "data/book.json", "assets/css/tokens.css", "sitemap.xml", "robots.txt", "site.webmanifest"]) {
    assert.ok(files.has(file), `thiếu ${file}`);
  }
  for (const file of files) {
    assert.ok(!file.startsWith("docs/") && !file.startsWith("script/") && !file.startsWith("worker/"), `lộ ${file}`);
    assert.ok(!file.startsWith("data/_raw/") && !file.startsWith("data/template/"), `lộ ${file}`);
    assert.ok(!file.endsWith(".md") && !file.endsWith(".DS_Store"), `lộ ${file}`);
  }
  for (const file of ["book-input.html", "CLAUDE.md", "PRODUCT.md", "README.md", "CNAME", "package.json", "wrangler.jsonc"]) {
    assert.ok(!files.has(file), `không được chép ${file}`);
  }
});

test("build-site: trang 404 tạm dùng header của site, đường dẫn tuyệt đối, không cho index", () => {
  const html = buildFallbackNotFoundPage(ROOT);
  assert.match(html, /Không tìm thấy trang/);
  assert.match(html, /<meta name="robots" content="noindex" \/>/);
  assert.match(html, /data-site-header/);
  assert.match(html, /class="bc-footer"/);
  assert.match(html, /href="\/search"/);
  assert.doesNotMatch(html, /(href|src)="(\.\/)?assets\//);
});

test("build-site: dựng dist mới, xoá file cũ không còn trong danh sách", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "build-site-"));
  const out = path.join(root, "dist");
  fs.writeFileSync(path.join(root, "index.html"), "<p>home</p>");
  fs.writeFileSync(path.join(root, "book-input.html"), "<p>internal</p>");
  fs.writeFileSync(path.join(root, "404.html"), "<p>404</p>");
  fs.writeFileSync(path.join(root, "CLAUDE.md"), "notes");
  fs.mkdirSync(path.join(root, "data", "_raw"), { recursive: true });
  fs.writeFileSync(path.join(root, "data", "_raw", "draft.json"), "{}");
  fs.writeFileSync(path.join(root, "data", "book.json"), "[]");
  fs.mkdirSync(path.join(root, "cloudflare"));
  fs.writeFileSync(path.join(root, "cloudflare", "_headers"), "/*\n  X-Test: 1\n");
  fs.mkdirSync(path.join(out, "old"), { recursive: true });
  fs.writeFileSync(path.join(out, "old", "stale.html"), "old");

  const { count } = buildSite({ root, out });
  const built = fs.readdirSync(out).sort();
  assert.deepEqual(built, ["404.html", "_headers", "data", "index.html"]);
  assert.equal(count, 4);
  assert.ok(fs.existsSync(path.join(out, "data", "book.json")));
  assert.ok(!fs.existsSync(path.join(out, "data", "_raw")));
});
