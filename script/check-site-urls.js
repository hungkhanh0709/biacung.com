#!/usr/bin/env node
// Check a running copy of the site (local `wrangler dev` or a preview URL):
// every sitemap URL answers 200, old URL forms land on the right page,
// internal files answer 404, and the main response headers are set.
// Usage: node script/check-site-urls.js [baseUrl]   (default http://127.0.0.1:8787)
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SITE = "https://biacung.com";
const base = (process.argv[2] || "http://127.0.0.1:8787").replace(/\/$/, "");

// Old URL forms that links or search engines may still use: [from, final path + query].
const OLD_URLS = [
  ["/index.html", "/"],
  ["/about.html", "/about"],
  ["/detail.html?id=mario-puzo-the-godfather", "/detail?id=mario-puzo-the-godfather"],
  ["/series.html?id=dong-a-classic-hoa-van", "/series?id=dong-a-classic-hoa-van"],
  ["/search.html?q=Kim%20Dung", "/search?q=Kim%20Dung"],
  ["/chauchaubook.html", "/chauchaubook"],
  ["/award", "/award/"],
  ["/award/2025", "/award/2025/"],
  ["/award/index.html", "/award/"],
  ["/story", "/story/"],
  ["/story/kim-dung", "/story/kim-dung/"],
  // Moved under /story/; links to the old place were shared widely (cloudflare/_redirects).
  ["/kim-dung", "/story/kim-dung/"],
  ["/kim-dung/", "/story/kim-dung/"],
  ["/kim-dung/index.html", "/story/kim-dung/"],
  ["/vote/chauchaubook", "/vote/chauchaubook/"]
];

// Files that must never be served.
const INTERNAL = [
  "/CLAUDE.md", "/PRODUCT.md", "/README.md", "/LICENSE", "/CNAME", "/package.json",
  "/requirements.txt", "/.env", "/.mcp.json", "/.claude/settings.json",
  "/book-input.html", "/book-input", "/docs/kim-dung/plan.md", "/docs/kim-dung/plan",
  "/worker/wrangler.toml", "/script/book-input.js", "/data/_raw/.gitkeep",
  "/data/template/book-detail.json", "/wrangler.jsonc", "/cloudflare/_headers"
];

function sitemapPaths() {
  const xml = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].replace(SITE, "") || "/");
}

async function get(pathname, redirect = "manual") {
  const response = await fetch(base + pathname, { redirect });
  await response.arrayBuffer();
  return response;
}

// Follow up to 3 redirects by hand so the final path can be compared.
async function finalOf(pathname) {
  let current = pathname;
  for (let hop = 0; hop < 4; hop += 1) {
    const response = await get(current);
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || !location) return { status: response.status, path: current };
    const next = new URL(location, base + current);
    current = next.pathname + next.search;
  }
  return { status: 0, path: current };
}

async function pool(items, size, task) {
  const results = [];
  let index = 0;
  const workers = Array.from({ length: size }, async () => {
    while (index < items.length) {
      const item = items[index++];
      results.push(await task(item));
    }
  });
  await Promise.all(workers);
  return results;
}

async function main() {
  const failures = [];
  const pages = sitemapPaths();

  await pool(pages, 12, async (pathname) => {
    const response = await get(pathname);
    if (response.status !== 200) failures.push(`sitemap ${pathname} → ${response.status}`);
  });

  for (const [from, expected] of OLD_URLS) {
    const result = await finalOf(from);
    if (result.status !== 200 || decodeURI(result.path) !== decodeURI(expected)) {
      failures.push(`old URL ${from} → ${result.status} ${result.path} (expected 200 ${expected})`);
    }
  }

  for (const pathname of INTERNAL) {
    const result = await finalOf(pathname);
    if (result.status !== 404) failures.push(`internal ${pathname} → ${result.status} ${result.path}`);
  }

  const missing = await fetch(`${base}/khong-co-trang-nay`);
  const missingBody = await missing.text();
  if (missing.status !== 404 || !missingBody.includes("Không tìm thấy trang")) {
    failures.push(`missing page → ${missing.status}, 404 page text ${missingBody.includes("Không tìm thấy trang") ? "found" : "not found"}`);
  }

  const checks = [
    ["/", "x-content-type-options", /nosniff/],
    ["/assets/img/core/logo.png", "cache-control", /max-age=604800/],
    ["/assets/js/nav.js", "cache-control", /max-age=3600/],
    ["/data/book.json", "content-type", /application\/json/],
    ["/site.webmanifest", "content-type", /manifest\+json|application\/json/]
  ];
  for (const [pathname, header, pattern] of checks) {
    const response = await get(pathname);
    const value = response.headers.get(header) || "";
    if (response.status !== 200 || !pattern.test(value)) failures.push(`header ${pathname} ${header}: ${response.status} "${value}"`);
  }

  console.log(`${pages.length} sitemap URLs, ${OLD_URLS.length} old URLs, ${INTERNAL.length} internal paths checked on ${base}`);
  if (failures.length) {
    console.log(`${failures.length} problem(s):\n- ${failures.join("\n- ")}`);
    process.exitCode = 1;
  } else {
    console.log("All checks passed.");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
