#!/usr/bin/env node
// Builds the lists of two hub pages from data, between marker comments:
// - /on-truyen/ from data/on-truyen.json (one entry per finished story page);
// - /vote/ from data/vote/*.json: open polls first (closing soonest first), then closed ones (newest first).
// Live totals on /vote/ come from the vote API at view time (home-vote.js).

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
      `          <h2 class="ot-story__title"><a href="${escapeHtml(story.href)}">${escapeHtml(story.title)}</a></h2>`,
      `          <p class="ot-story__meta">${escapeHtml(story.meta)}</p>`,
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

function loadPolls(rootDir) {
  const voteDir = path.join(rootDir, "data", "vote");
  return fs.readdirSync(voteDir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => readJson(path.join(voteDir, name)))
    .filter((poll) => poll && poll.id && fs.existsSync(path.join(rootDir, "vote", poll.id, "index.html")));
}

function renderPollCard(poll, isOpen) {
  const image = poll.book?.image || poll.options?.[0]?.image || "";
  const href = `/vote/${encodeURIComponent(poll.id)}/`;
  const deadline = formatDeadline(poll.closes_at);
  const state = isOpen ? (deadline ? `Đang mở bình chọn đến hết ${deadline}` : "Đang mở bình chọn") : "Đã đóng bình chọn";
  return [
    `        <article class="vote-card" data-home-vote="${escapeHtml(poll.id)}">`,
    `          <a class="vote-card__media" href="${href}" tabindex="-1" aria-hidden="true">`,
    image ? `            <img src="${escapeHtml(image)}" alt="" loading="lazy" decoding="async" />` : "",
    "          </a>",
    '          <div class="home-vote vote-card__body">',
    `            <p class="home-vote__badge${isOpen ? "" : " is-closed"}" data-home-vote-badge>`,
    '              <span class="home-vote__dot" aria-hidden="true"></span>',
    `              <span data-home-vote-state>${escapeHtml(state)}</span>`,
    "            </p>",
    `            <h3 class="vote-card__title"><a href="${href}">${escapeHtml(poll.title)}</a></h3>`,
    '            <div class="home-vote__top" data-home-vote-top hidden></div>',
    '            <p class="home-vote__footer">',
    `              <a class="button button-primary" href="${href}" data-home-vote-cta>${isOpen ? "Bình chọn ngay" : "Xem kết quả"}</a>`,
    '              <span class="home-vote__total" data-home-vote-total hidden></span>',
    "            </p>",
    "          </div>",
    "        </article>"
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
  const group = (title, id, items, isOpen) => items.length ? [
    `      <section class="vote-group" aria-labelledby="${id}">`,
    `        <h2 class="vote-group__title" id="${id}">${title}</h2>`,
    items.map((poll) => renderPollCard(poll, isOpen)).join("\n"),
    "      </section>"
  ].join("\n") : "";
  // No open poll: the open group is simply left out, no extra message.
  return [group("Đang mở bình chọn", "vote-open", open, true), group("Đã đóng bình chọn", "vote-closed", closed, false)]
    .filter(Boolean).join("\n");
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

module.exports = { generateIndexPages, renderPolls, renderStories, formatDeadline };
