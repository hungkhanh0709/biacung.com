#!/usr/bin/env node
// Build the public site into dist/ for Cloudflare Workers static assets.
// Only allowlisted paths are copied, so internal files (notes, docs, scripts,
// worker code, the book input form) are never published.
// Run `npm run build` first so generated data and pages are fresh.
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

// Root level: every page (*.html) except internal ones, plus these files.
const ROOT_FILES = ["sitemap.xml", "robots.txt", "site.webmanifest"];
const INTERNAL_PAGES = new Set(["book-input.html"]);
// Folders with public pages or assets. A new page folder must be added here.
const PUBLIC_DIRS = ["assets", "award", "chauchaubook", "data", "kim-dung", "on-truyen", "vote"];
// Never published, even inside a public folder.
const SKIP_DIRS = new Set(["data/_raw", "data/template"]);
const SKIP_NAMES = new Set([".DS_Store", ".gitkeep", "Thumbs.db"]);
const SKIP_EXTENSIONS = new Set([".md"]);
// Cloudflare files (_headers, _redirects) live here and go to the root of dist/.
const CLOUDFLARE_DIR = "cloudflare";

function toPosix(relativePath) {
  return relativePath.split(path.sep).join("/");
}

function isSkipped(relativePath, name) {
  return SKIP_NAMES.has(name) || SKIP_EXTENSIONS.has(path.extname(name).toLowerCase()) || SKIP_DIRS.has(relativePath);
}

function walk(root, relativeDir, files) {
  const absoluteDir = path.join(root, relativeDir);
  for (const entry of fs.readdirSync(absoluteDir, { withFileTypes: true })) {
    const relativePath = toPosix(path.join(relativeDir, entry.name));
    if (isSkipped(relativePath, entry.name)) continue;
    if (entry.isDirectory()) walk(root, relativePath, files);
    else if (entry.isFile()) files.push(relativePath);
  }
}

// List the files to publish, as posix paths relative to the repo root.
function listPublicFiles(root = ROOT) {
  const files = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const isPage = entry.name.endsWith(".html") && !INTERNAL_PAGES.has(entry.name);
    if (isPage || ROOT_FILES.includes(entry.name)) files.push(entry.name);
  }
  for (const dir of PUBLIC_DIRS) {
    if (fs.existsSync(path.join(root, dir))) walk(root, dir, files);
  }
  return files.sort();
}

function sliceBlock(html, startMarker, endMarker) {
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker, start);
  if (start < 0 || end < 0) throw new Error(`Missing ${startMarker} in about.html`);
  return html.slice(start, end + endMarker.length);
}

// Asset paths in about.html are relative; a 404 page is served at any depth.
function absolutize(html) {
  return html.replace(/(href|src)="(?:\.\/)?assets\//g, '$1="/assets/');
}

// Temporary 404 page, used until the repo has its own 404.html.
// It reuses the header, footer and styles of about.html.
function buildFallbackNotFoundPage(root = ROOT) {
  const about = fs.readFileSync(path.join(root, "about.html"), "utf8");
  const header = absolutize(sliceBlock(about, '<header class="site-header">', "</header>"));
  const footer = sliceBlock(about, '<footer class="footer">', "</footer>");
  const styles = (about.match(/<link rel="stylesheet" href="[^"]*(?:tokens|home)\.css[^"]*" \/>/g) || []).map(absolutize);
  const nav = (about.match(/<script src="[^"]*nav\.js[^"]*" defer><\/script>/) || [""])[0];
  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Không tìm thấy trang | Bìa Cứng</title>
  <meta name="robots" content="noindex" />
  <link rel="icon" href="/assets/img/favicon/favicon.ico" sizes="any" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=Literata:opsz,wght@7..72,500;7..72,600;7..72,700&display=swap" rel="stylesheet" />
  ${styles.join("\n  ")}
  ${absolutize(nav)}
</head>
<body class="not-found-page">
  ${header}
  <main class="about-main">
    <section class="section">
      <div class="container">
        <h1 class="section-heading">Không tìm thấy trang</h1>
        <p><a class="button button-primary" href="/search">Mở trang tìm kiếm</a></p>
      </div>
    </section>
  </main>
  ${footer}
</body>
</html>
`;
}

function copyFile(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

function listExisting(dir, relativeDir = "", files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(path.join(dir, relativeDir), { withFileTypes: true })) {
    const relativePath = toPosix(path.join(relativeDir, entry.name));
    if (entry.isDirectory()) listExisting(dir, relativePath, files);
    else files.push(relativePath);
  }
  return files;
}

// Remove files left from an earlier build one by one, then empty folders.
function removeStale(out, keep) {
  for (const file of listExisting(out)) {
    if (!keep.has(file)) fs.unlinkSync(path.join(out, file));
  }
  const dirs = [];
  (function collect(relativeDir) {
    for (const entry of fs.readdirSync(path.join(out, relativeDir), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const relativePath = path.join(relativeDir, entry.name);
      collect(relativePath);
      dirs.push(relativePath);
    }
  })("");
  for (const dir of dirs) {
    const absoluteDir = path.join(out, dir);
    if (!fs.readdirSync(absoluteDir).length) fs.rmdirSync(absoluteDir);
  }
}

function buildSite({ root = ROOT, out = path.join(ROOT, "dist") } = {}) {
  if (path.basename(out) !== "dist") throw new Error(`Refusing to write outside a dist folder: ${out}`);
  const files = listPublicFiles(root);
  const written = new Set(files);
  for (const file of files) copyFile(path.join(root, file), path.join(out, file));

  for (const name of ["_headers", "_redirects"]) {
    const source = path.join(root, CLOUDFLARE_DIR, name);
    if (!fs.existsSync(source)) continue;
    copyFile(source, path.join(out, name));
    written.add(name);
  }

  if (!written.has("404.html")) {
    fs.writeFileSync(path.join(out, "404.html"), buildFallbackNotFoundPage(root));
    written.add("404.html");
  }

  removeStale(out, written);
  return { out, count: written.size };
}

if (require.main === module) {
  const { out, count } = buildSite();
  console.log(`Built ${count} files into ${path.relative(ROOT, out)}/`);
}

module.exports = { listPublicFiles, buildFallbackNotFoundPage, buildSite };
