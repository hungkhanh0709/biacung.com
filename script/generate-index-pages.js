#!/usr/bin/env node
// Builds the lists of two hub pages from data, between marker comments:
// - /on-truyen/ from data/on-truyen.json (one entry per finished story page);
// - /vote/ from data/vote/*.json (wireframe 08b): open polls first (closing soonest first), each with
//   the poll page's own picture, then closed ones (newest first) as small tiles.
// Words and pictures come from each poll's file and page; live totals and the leading choice come
// from the vote API at view time (home-vote.js), and stay hidden when the API cannot be reached.

"use strict";

const fs = require("node:fs");
const path = require("node:path");

const ROOT_DIR = path.join(__dirname, "..");

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function replaceBetween(html, name, content, file) {
  const pattern = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!pattern.test(html)) throw new Error(`${file}: missing <!-- ${name}:start --> marker`);
  return html.replace(pattern, (match, start, end) => `${start}\n${content}\n      ${end}`);
}

function renderStories(stories) {
  return stories.map((story) => {
    const image = story.image || {};
    return [
      `      <article class="ot-story" id="${escapeHtml(story.id)}">`,
      `        <a class="ot-story__painting" href="${escapeHtml(story.href)}" tabindex="-1" aria-hidden="true">`,
      `          <img src="${escapeHtml(image.src)}"${image.srcset ? ` srcset="${escapeHtml(image.srcset)}" sizes="(max-width: 72rem) 100vw, 72rem"` : ""} width="${image.width}" height="${image.height}" alt="${escapeHtml(image.alt)}" fetchpriority="high" decoding="async" />`,
      "        </a>",
      '        <div class="ot-story__body">',
      // The small line ("15 bộ · ...") sits above the title, as a kicker (wireframe 12).
      `          <p class="ot-story__meta">${escapeHtml(story.meta)}</p>`,
      `          <h2 class="ot-story__title"><a href="${escapeHtml(story.href)}">${escapeHtml(story.title)}</a></h2>`,
      `          <p class="ot-story__text">${escapeHtml(story.text)}</p>`,
      `          <a class="button button-primary" href="${escapeHtml(story.href)}">${escapeHtml(story.cta)}</a>`,
      "        </div>",
      "      </article>"
    ].join("\n");
  }).join("\n");
}

// closes_at is the first moment the poll is closed, so the last day shown is the day before.
function formatDeadline(closesAt) {
  const time = Date.parse(closesAt || "");
  if (Number.isNaN(time)) return "";
  const parts = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" })
    .formatToParts(new Date(time - 1));
  const pick = (type) => parts.find((part) => part.type === type)?.value || "";
  return `${pick("day")}/${pick("month")}`;
}

// The poll page is the source of its small heading ("Bình chọn cộng đồng · ...") and its picture.
function readPollPage(rootDir, pollId) {
  const html = fs.readFileSync(path.join(rootDir, "vote", pollId, "index.html"), "utf8");
  const decode = (text) => text.replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  const eyebrow = decode((html.match(/class="vote-eyebrow"[^>]*>([^<]+)</) || [])[1] || "");
  const media = (html.match(/<figure class="vote-hero-media[\s\S]*?<\/figure>/) || [])[0] || "";
  const images = [...media.matchAll(/<img\b[^>]*>/g)].map(([tag]) => {
    const attr = (name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1] || "";
    return {
      src: attr("data-vote-src") || attr("src"),
      width: attr("width"),
      height: attr("height"),
      main: /fetchpriority="high"/.test(tag)
    };
  }).filter((image) => image.src);
  return { eyebrow, images };
}

function loadPolls(rootDir) {
  const voteDir = path.join(rootDir, "data", "vote");
  return fs.readdirSync(voteDir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => readJson(path.join(voteDir, name)))
    .filter((poll) => poll && poll.id && fs.existsSync(path.join(rootDir, "vote", poll.id, "index.html")))
    .map((poll) => ({ ...poll, page: readPollPage(rootDir, poll.id) }));
}

// Pictures load from home-vote.js (a resized copy on biacung.com); <noscript> keeps them without JS.
function renderImage(image, indent, eager) {
  const size = image.width && image.height ? ` width="${escapeHtml(image.width)}" height="${escapeHtml(image.height)}"` : "";
  return [
    `${indent}<img data-home-vote-src="${escapeHtml(image.src)}"${size} alt=""${eager ? ' data-home-vote-eager=""' : ""} />`,
    `${indent}<noscript><img src="${escapeHtml(image.src)}"${size} alt="" /></noscript>`
  ].join("\n");
}

function mainImage(poll) {
  const images = poll.page?.images || [];
  return images.find((image) => image.main) || images[0] || (poll.options?.[0]?.image ? { src: poll.options[0].image } : null);
}

// An open poll: its picture (three covers laid over one another when the poll page has three), then
// the heading, the title, how many covers are in the vote, the live vote count, the last day, a button.
function renderPollFeature(poll) {
  const href = `/vote/${encodeURIComponent(poll.id)}/`;
  const images = poll.page?.images || [];
  const deadline = formatDeadline(poll.closes_at);
  const picture = images.length > 1
    ? [
      '            <span class="fan fan--peak">',
      images.slice(0, 3).map((image) => [
        '              <span class="fan__card">',
        renderImage(image, "                ", true),
        "              </span>"
      ].join("\n")).join("\n"),
      "            </span>"
    ].join("\n")
    : (mainImage(poll) ? renderImage(mainImage(poll), "            ", true) : "");
  const facts = [
    poll.option_layout === "cover" ? `              <div><dt>Bìa bình chọn</dt><dd>${poll.options?.length || 0}</dd></div>` : "",
    '              <div data-home-vote-count-box hidden><dt>phiếu</dt><dd data-home-vote-count></dd></div>'
  ].filter(Boolean).join("\n");
  return [
    `        <article class="vote-feature" data-home-vote="${escapeHtml(poll.id)}">`,
    `          <a class="vote-feature__media${images.length > 1 ? " vote-feature__media--fan" : ""}" href="${href}" tabindex="-1" aria-hidden="true">`,
    picture,
    "          </a>",
    '          <div class="vote-feature__body">',
    poll.page?.eyebrow ? `            <p class="vote-kicker">${escapeHtml(poll.page.eyebrow)}</p>` : "",
    `            <h3 class="vote-feature__title"><a href="${href}">${escapeHtml(poll.title)}</a></h3>`,
    '            <dl class="vote-feature__facts">',
    facts,
    "            </dl>",
    deadline ? `            <p class="vote-feature__deadline">đến hết ${escapeHtml(deadline)}</p>` : "",
    `            <a class="button button-primary vote-feature__cta" href="${href}" data-home-vote-cta>Bình chọn ngay</a>`,
    "          </div>",
    "        </article>"
  ].filter(Boolean).join("\n");
}

// A closed poll: a small picture, the heading and title, then the winner and the vote count from the API.
function renderPollTile(poll) {
  const href = `/vote/${encodeURIComponent(poll.id)}/`;
  const image = mainImage(poll);
  return [
    `          <article class="vote-tile" data-home-vote="${escapeHtml(poll.id)}">`,
    image ? [
      `            <a class="vote-tile__media" href="${href}" tabindex="-1" aria-hidden="true">`,
      renderImage(image, "              ", false),
      "            </a>"
    ].join("\n") : "",
    '            <div class="vote-tile__body">',
    poll.page?.eyebrow ? `              <p class="vote-kicker">${escapeHtml(poll.page.eyebrow)}</p>` : "",
    `              <h3 class="vote-tile__title"><a href="${href}">${escapeHtml(poll.title)}</a></h3>`,
    '              <p class="vote-tile__lead" data-home-vote-lead-box hidden><span class="vote-tile__chip">Dẫn đầu</span> <span data-home-vote-lead></span></p>',
    '              <p class="vote-tile__count" data-home-vote-count-box hidden><span data-home-vote-count></span> phiếu</p>',
    `              <a class="vote-tile__link" href="${href}">Xem kết quả</a>`,
    "            </div>",
    "          </article>"
  ].filter(Boolean).join("\n");
}

function renderPolls(polls, now) {
  const time = now.getTime();
  const open = polls
    .filter((poll) => Date.parse(poll.opens_at) <= time && time < Date.parse(poll.closes_at))
    .sort((a, b) => Date.parse(a.closes_at) - Date.parse(b.closes_at));
  const closed = polls
    .filter((poll) => Date.parse(poll.closes_at) <= time)
    .sort((a, b) => Date.parse(b.closes_at) - Date.parse(a.closes_at));
  const openGroup = open.length ? [
    '      <section class="vote-group" aria-labelledby="vote-open">',
    '        <h2 class="vote-group__title" id="vote-open">Đang mở bình chọn</h2>',
    open.map(renderPollFeature).join("\n"),
    "      </section>"
  ].join("\n") : "";
  const closedGroup = closed.length ? [
    '      <section class="vote-group" aria-labelledby="vote-closed">',
    '        <h2 class="vote-group__title" id="vote-closed">Đã đóng bình chọn</h2>',
    '        <div class="vote-tiles">',
    closed.map(renderPollTile).join("\n"),
    "        </div>",
    "      </section>"
  ].join("\n") : "";
  // No open poll: the open group is simply left out, no extra message.
  return [openGroup, closedGroup].filter(Boolean).join("\n");
}

function generateIndexPages({ rootDir = ROOT_DIR, now = new Date(), log = console.log } = {}) {
  const storyFile = path.join(rootDir, "on-truyen", "index.html");
  const stories = readJson(path.join(rootDir, "data", "on-truyen.json"));
  fs.writeFileSync(storyFile, replaceBetween(fs.readFileSync(storyFile, "utf8"), "on-truyen-list", renderStories(stories), storyFile));

  const voteFile = path.join(rootDir, "vote", "index.html");
  const polls = loadPolls(rootDir);
  fs.writeFileSync(voteFile, replaceBetween(fs.readFileSync(voteFile, "utf8"), "vote-list", renderPolls(polls, now), voteFile));
  log(`Hub pages: ${stories.length} stories, ${polls.length} polls.`);
}

if (require.main === module) {
  generateIndexPages();
}

module.exports = { generateIndexPages, renderPolls, renderStories, formatDeadline, readPollPage };
