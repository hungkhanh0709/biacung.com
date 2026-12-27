#!/usr/bin/env node
// Writes the shared head, header and footer (partials/) into every public page,
// between marker comments, and stamps every /assets/ CSS and JS link with a
// content hash (?v=) so all pages share one version per file.
// Run after generate-award-pages.js (it copies award/index.html into each year page).

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT_DIR = path.join(__dirname, "..");
const PARTS = ["head", "header", "footer"];
// Pages with their own chrome or kept as they are.
// story/kim-dung has its own chrome; kim-dung/ only sends old links to it.
const SKIPPED_FILES = new Set(["book-input.html", "story/kim-dung/index.html"]);
const PAGE_DIRS = ["award", "chauchaubook", "story", "vote"];

function readPartials(rootDir) {
  return Object.fromEntries(PARTS.map((name) => [
    name,
    fs.readFileSync(path.join(rootDir, "partials", `${name}.html`), "utf8").trim()
  ]));
}

function listPages(rootDir) {
  const pages = fs.readdirSync(rootDir)
    .filter((name) => name.endsWith(".html") && !SKIPPED_FILES.has(name));
  const walk = (relativeDir) => {
    const absoluteDir = path.join(rootDir, relativeDir);
    if (!fs.existsSync(absoluteDir)) return;
    for (const entry of fs.readdirSync(absoluteDir, { withFileTypes: true })) {
      const relativePath = path.posix.join(relativeDir, entry.name);
      if (entry.isDirectory()) walk(relativePath);
      else if (entry.name === "index.html" && !SKIPPED_FILES.has(relativePath)) pages.push(relativePath);
    }
  };
  PAGE_DIRS.forEach(walk);
  return pages.sort();
}

// The soonest closing time among polls open at `now`, or "" when none is open.
function findOpenPollClose(rootDir, now = new Date()) {
  const voteDir = path.join(rootDir, "data", "vote");
  if (!fs.existsSync(voteDir)) return "";
  const closes = fs.readdirSync(voteDir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(fs.readFileSync(path.join(voteDir, name), "utf8")))
    .filter((poll) => new Date(poll.opens_at) <= now && now < new Date(poll.closes_at))
    .map((poll) => poll.closes_at)
    .sort((a, b) => new Date(a) - new Date(b));
  return closes[0] || "";
}

function replaceBetweenMarkers(html, name, content, file) {
  const pattern = new RegExp(`(<!-- site-${name}:start -->)[\\s\\S]*?(<!-- site-${name}:end -->)`);
  if (!pattern.test(html)) {
    throw new Error(`${file}: missing <!-- site-${name}:start --> marker`);
  }
  return html.replace(pattern, (match, start, end) => `${start}\n  ${content}\n  ${end}`);
}

function createHasher(rootDir) {
  const cache = new Map();
  return (assetPath) => {
    if (!cache.has(assetPath)) {
      const file = path.join(rootDir, assetPath);
      cache.set(assetPath, fs.existsSync(file)
        ? crypto.createHash("sha1").update(fs.readFileSync(file)).digest("hex").slice(0, 8)
        : "");
    }
    return cache.get(assetPath);
  };
}

// href="/assets/css/x.css?v=old" → href="/assets/css/x.css?v=<hash>"
function stampAssetVersions(html, hashOf) {
  return html.replace(/(href|src)="(\/assets\/(?:css|js)\/[^"?#]+\.(?:css|js))(?:\?v=[^"]*)?"/g,
    (match, attr, assetPath) => {
      const hash = hashOf(assetPath.slice(1));
      return hash ? `${attr}="${assetPath}?v=${hash}"` : match;
    });
}

function buildPage(html, file, partials, options) {
  let output = html;
  for (const name of PARTS) {
    output = replaceBetweenMarkers(output, name, partials[name], file);
  }
  output = output.replace(/data-vote-dot data-closes-at="[^"]*"/, `data-vote-dot data-closes-at="${options.pollCloses}"`);
  return stampAssetVersions(output, options.hashOf);
}

function buildPartials({ rootDir = ROOT_DIR, now = new Date(), log = console.log } = {}) {
  const partials = readPartials(rootDir);
  const options = { pollCloses: findOpenPollClose(rootDir, now), hashOf: createHasher(rootDir) };
  const pages = listPages(rootDir);
  let changed = 0;
  for (const file of pages) {
    const absolutePath = path.join(rootDir, file);
    const html = fs.readFileSync(absolutePath, "utf8");
    const output = buildPage(html, file, partials, options);
    if (output !== html) {
      fs.writeFileSync(absolutePath, output);
      changed += 1;
    }
  }
  log(`Shared parts written to ${pages.length} pages (${changed} changed).`);
  return { pages, changed };
}

if (require.main === module) {
  try {
    buildPartials();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = { buildPartials, buildPage, findOpenPollClose, listPages, stampAssetVersions };
