#!/usr/bin/env node
// Track new-book announcements on publisher fanpages, fetched with the Apify actor
// apify/facebook-posts-scraper. Claude runs the actor; this script plans the input,
// digests the dataset, keeps per-page checkpoints and writes the history in booknew/.
//
// Usage: node script/book-news.js plan [all | name, name...] [--since YYYY-MM-DD] [--force]
//        (default page list defers quiet pages; naming pages, --since or --force checks all of them)
//        | ingest <batchId> <signed dataset url>
//        | show <p1> [p2...]
//        | record [--date YYYY-MM-DD] < decisions.json
//        | render [YYYY-MM]
//        | status
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIR = process.env.BOOKNEW_DIR || path.join(ROOT, 'booknew');
const FANPAGES = path.join(ROOT, '.claude/skills/check-book-new/fanpages.md');
const STATE_FILE = path.join(DIR, 'state.json');
const PENDING_FILE = path.join(DIR, '.cache/pending.json');

const HOUR = 3600e3;
const DAY = 24 * HOUR;
const TZ_MS = 7 * HOUR; // Asia/Ho_Chi_Minh, no DST
const OVERLAP_MS = 10 * 60e3; // re-read a small window before the checkpoint
const MIN_INTERVAL_MS = 60 * 60e3; // skip a run when every page was checked this recently
// Pages whose checkpoints are this close share one actor run. Keep it small: a run start
// costs $0.001 while every extra post fetched for a page costs $0.007.
const GROUP_GAP_MS = 30 * 60e3;
const MAX_WINDOW_MS = 7 * DAY;
const POSTS_PER_DAY = 15; // busiest page (Nhã Nam) posts ~14 a day
const LIMIT_MIN = 8;
const LIMIT_MAX = 45;
const RECENT_IDS = 40;
// Every page in a run is billed at least one row: an empty page returns a "no_items" row
// charged like a post. So a quiet page is deferred while fewer than one new post is
// expected since its checkpoint, but never longer than QUIET_MAX_MS.
const QUIET_MAX_MS = 24 * HOUR;
const RATE_WINDOW_DAYS = 14; // posting rate is measured over about this many recent days
const RATE_MIN_DAYS = 1; // trust a rate only after this much observed time
const DIGEST_CHARS = 220;
// Apify pay-per-event prices for the FREE tier, USD. Every dataset row is billed as a
// post plus the date filter, including the "no_items" row of an empty page.
const PRICE = { post: 0.005, dateFilter: 0.002, start: 0.001 };
const MONTHLY_BUDGET_USD = 5;
const DATASET_FIELDS = 'postId,inputUrl,time,url,text,media,error,errorDescription';

// ---------- small helpers ----------

const pad = (n) => String(n).padStart(2, '0');
const vnShift = (ms) => new Date(ms + TZ_MS);
const vnDate = (ms) => vnShift(ms).toISOString().slice(0, 10);
const vnTime = (ms) => vnShift(ms).toISOString().slice(11, 16);
const vnStamp = (ms) => { const d = vnShift(ms); return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)} ${vnTime(ms)}`; };
const dayLabel = (date) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;
const startOfVnDay = (date) => Date.parse(`${date}T00:00:00+07:00`);
const apifyDate = (ms) => new Date(ms).toISOString().slice(0, 19); // UTC, accepted by the actor
const round = (n) => Math.round(n * 1000) / 1000;
const usd = (n) => `$${n.toFixed(3)}`;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const slug = (value) => String(value || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
const normUrl = (url) => String(url || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^(www|m|web)\./, '')
    .replace(/[?#].*$/, '').replace(/\/+$/, '');
const oneLine = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const cost = (posts, runs = 1) => round(posts * (PRICE.post + PRICE.dateFilter) + runs * PRICE.start);

function readJson(file, fallback) {
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (error) {
        if (fallback !== undefined && error.code === 'ENOENT') return fallback;
        throw error;
    }
}

function writeJson(file, value) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

// ---------- fanpage list ----------

function parseFanpages(md) {
    const pages = [];
    for (const line of String(md).split('\n')) {
        if (!line.trim().startsWith('|')) continue;
        const cells = line.split('|').slice(1, -1).map((c) => c.trim());
        if (cells.length < 2 || !/facebook\.com/i.test(cells[1])) continue;
        pages.push({ name: cells[0], url: cells[1], key: normUrl(cells[1]), auto: slug(cells[2] || 'co') !== 'khong' });
    }
    return pages;
}

function selectPages(pages, args) {
    const words = args.join(' ').split(',').map((s) => s.trim()).filter(Boolean);
    if (!words.length) return pages.filter((p) => p.auto);
    if (words.length === 1 && slug(words[0]) === 'all') return pages;
    return words.map((word) => {
        const w = slug(word);
        const hit = pages.find((p) => slug(p.name) === w) || pages.find((p) => slug(p.name).includes(w) || p.key.includes(w));
        if (!hit) throw new Error(`Không có trang "${word}" trong fanpages.md`);
        return hit;
    });
}

// ---------- plan ----------

// Posts a page is expected to have published since its checkpoint, or null when unknown.
function expectedPosts(st, now) {
    if (!st || !st.checked_until || !st.rate || !(st.rate.days >= RATE_MIN_DAYS)) return null;
    return (st.rate.posts / st.rate.days) * ((now - Date.parse(st.checked_until)) / DAY);
}

// Quiet pages that can wait for a later run without losing posts (the checkpoint keeps them).
function isDeferred(st, now) {
    const expected = expectedPosts(st, now);
    return expected !== null && expected < 1 && now - Date.parse(st.checked_until) < QUIET_MAX_MS;
}

// Build actor inputs: one batch per group of pages with close checkpoints.
// opts.defer: leave out quiet pages (only for the default automatic page list).
function planBatches(pages, state, now, opts = {}) {
    const deferred = [];
    if (opts.defer && !opts.force && !opts.since) {
        pages = pages.filter((page) => {
            if (!isDeferred(state.pages[page.key], now)) return true;
            deferred.push(page);
            return false;
        });
    }
    const rows = pages.map((page) => {
        const st = state.pages[page.key];
        let from = opts.since ? startOfVnDay(opts.since)
            : st && st.checked_until ? Date.parse(st.checked_until) - OVERLAP_MS
                : startOfVnDay(vnDate(now));
        const clamped = from < now - MAX_WINDOW_MS;
        if (clamped) from = now - MAX_WINDOW_MS;
        const recent = !opts.since && st && st.checked_until && now - Date.parse(st.checked_until) < MIN_INTERVAL_MS;
        return { page, from, clamped, recent: Boolean(recent) };
    });
    if (!opts.force && rows.every((r) => r.recent)) {
        return { skip: true, rows, deferred, batches: [] };
    }
    rows.sort((a, b) => a.from - b.from);
    const batches = [];
    for (const row of rows) {
        const last = batches[batches.length - 1];
        if (last && row.from - last.from <= GROUP_GAP_MS) last.rows.push(row);
        else batches.push({ from: row.from, rows: [row] });
    }
    return {
        skip: false,
        rows,
        deferred,
        batches: batches.map((b, i) => {
            const limit = clamp(Math.ceil(((now - b.from) / DAY) * POSTS_PER_DAY), LIMIT_MIN, LIMIT_MAX);
            return {
                id: `b${i + 1}`,
                status: 'todo',
                pages: b.rows.map((r) => ({ name: r.page.name, key: r.page.key, from: new Date(r.from).toISOString() })),
                input: {
                    startUrls: b.rows.map((r) => ({ url: r.page.url })),
                    onlyPostsNewerThan: apifyDate(b.from),
                    resultsLimit: limit
                }
            };
        })
    };
}

// ---------- ingest ----------

function firstImage(media) {
    for (const m of Array.isArray(media) ? media : []) {
        const uri = (m.photo_image && m.photo_image.uri) || m.thumbnail;
        if (uri) return uri;
    }
    return '';
}

// Turn one dataset into page statuses, new posts and follow-up batches (pure).
function digestBatch(batch, items, ctx) {
    const { recentIds = {}, seenIds = new Set(), nextRef, nextFollowId } = ctx;
    const byPage = new Map(batch.pages.map((p) => [p.key, []]));
    for (const item of items) {
        const list = byPage.get(normUrl(item.inputUrl));
        if (list) list.push(item);
    }
    const statuses = {};
    const posts = [];
    const followups = [];
    let charged = 0;
    for (const page of batch.pages) {
        const list = byPage.get(page.key);
        const real = list.filter((i) => i.time && !i.error);
        const errors = list.filter((i) => i.error);
        charged += list.length; // no_items rows are billed too
        const counted = real.filter((i) => Date.parse(i.time) >= Date.parse(page.from)).length;
        if (!real.length) {
            if (errors.some((e) => e.error === 'no_items')) statuses[page.name] = { status: 'empty', seen: 0 };
            else statuses[page.name] = { status: 'error', note: errors.length ? oneLine(errors[0].errorDescription || errors[0].error) : 'Apify không trả dữ liệu' };
            continue;
        }
        const since = Date.parse(page.from);
        const recent = new Set(recentIds[page.key] || []);
        let fresh = 0;
        for (const item of real.sort((a, b) => Date.parse(a.time) - Date.parse(b.time))) {
            const id = String(item.postId || item.url);
            if (Date.parse(item.time) < since || recent.has(id) || seenIds.has(id)) continue;
            seenIds.add(id);
            fresh++;
            posts.push({ ref: nextRef(), page: page.name, key: page.key, id, time: item.time, url: item.url, text: String(item.text || ''), image: firstImage(item.media) });
        }
        if (real.length >= batch.input.resultsLimit) {
            const oldest = Math.min(...real.map((i) => Date.parse(i.time)));
            const id = nextFollowId();
            followups.push({
                id,
                status: 'todo',
                parent: batch.id,
                pages: [page],
                input: {
                    startUrls: [{ url: batch.input.startUrls.find((u) => normUrl(u.url) === page.key).url }],
                    onlyPostsNewerThan: batch.input.onlyPostsNewerThan,
                    onlyPostsOlderThan: apifyDate(oldest),
                    resultsLimit: batch.input.resultsLimit
                }
            });
            statuses[page.name] = { status: 'capped', note: `chạm giới hạn ${batch.input.resultsLimit} bài, cần chạy lô ${id}`, posts: fresh, seen: counted };
        } else {
            statuses[page.name] = { status: 'ok', posts: fresh, seen: counted };
        }
    }
    return { statuses, posts, followups, charged };
}

// ---------- history (booknew/YYYY-MM/log.json) ----------

const monthOf = (date) => date.slice(0, 7);
const logFile = (month) => path.join(DIR, month, 'log.json');
const titleKey = (item) => [slug(item.page), slug(item.title), slug(item.edition)].join('|');

function listMonths() {
    if (!fs.existsSync(DIR)) return [];
    return fs.readdirSync(DIR).filter((n) => /^\d{4}-\d{2}$/.test(n) && fs.existsSync(logFile(n))).sort();
}

function loadLog(month) {
    return readJson(logFile(month), { month, days: {} });
}

// Title registry built from every log: key -> { first, title, page, events: [{date, item}] }.
function buildRegistry(logs) {
    const reg = new Map();
    for (const log of logs) {
        for (const date of Object.keys(log.days).sort()) {
            for (const item of log.days[date].items || []) {
                const key = titleKey(item);
                if (!reg.has(key)) reg.set(key, { first: date, title: item.title, page: item.page, edition: item.edition || '', events: [] });
                reg.get(key).events.push({ date, item });
            }
        }
    }
    return reg;
}

function loadRegistry() {
    return buildRegistry(listMonths().map(loadLog));
}

// Registry titles mentioned in a post text, for the digest hint.
function knownTitlesIn(text, page, reg) {
    const hay = ` ${slug(text)} `;
    const hits = [];
    for (const entry of reg.values()) {
        const t = slug(entry.title);
        if (t.length < 4 || !hay.includes(` ${t} `)) continue;
        hits.push(`${entry.title}${entry.page === page ? '' : ` [${entry.page}]`} (ghi nhận ${dayLabel(entry.first)})`);
    }
    return hits;
}

// Merge one record into the day log; returns the items actually added (pure on its inputs).
function applyRecord(day, reg, date, record) {
    day.runs = day.runs || [];
    day.pages = day.pages || {};
    day.items = day.items || [];
    day.notes = day.notes || [];
    if (record.run) day.runs.push(record.run);
    for (const [name, st] of Object.entries(record.pages || {})) {
        const prev = day.pages[name];
        const good = st.status === 'ok' || st.status === 'empty';
        day.pages[name] = { ...st, at: record.run ? record.run.at : st.at, covered: good || Boolean(prev && prev.covered) };
    }
    const added = [];
    for (const raw of record.items || []) {
        const item = { page: raw.page, title: raw.title, edition: raw.edition || '', tag: raw.tag || '', url: raw.url || '', posted_at: raw.posted_at || '', note: raw.note || '' };
        if (!item.page || !item.title) throw new Error(`Thiếu page/title: ${JSON.stringify(raw)}`);
        const key = titleKey(item);
        if (day.items.some((i) => titleKey(i) === key)) continue; // same title already noted today
        const entry = reg.get(key);
        if (entry && entry.first < date) item.followup_of = entry.first;
        day.items.push(item);
        added.push(item);
    }
    for (const note of record.notes || []) if (!day.notes.includes(note)) day.notes.push(note);
    return added;
}

// ---------- rendering ----------

function dayLink(fromDate, toDate) {
    const file = `${toDate}.md`;
    return monthOf(fromDate) === monthOf(toDate) ? file : `../${monthOf(toDate)}/${file}`;
}

function itemLabel(item, date) {
    const title = item.url ? `[${item.title}](${item.url})` : `${item.title} (chưa có link)`;
    const extra = [item.edition, item.tag].filter(Boolean);
    if (item.posted_at && vnDate(Date.parse(item.posted_at)) !== date) extra.push(`đăng ${vnStamp(Date.parse(item.posted_at))}`);
    return `${item.followup_of ? '↻ ' : ''}${title}${extra.length ? ` (${extra.join(', ')})` : ''}`;
}

function statusText(st) {
    if (!st) return '';
    if (st.status === 'ok' || st.status === 'empty') return '';
    const note = st.note ? ` — ${st.note}` : '';
    return st.covered || st.status === 'capped' || st.status === 'partial' ? `Kiểm tra chưa đủ${note}` : `Chưa kiểm tra${note}`;
}

function renderDay(date, day, fanpages, usage) {
    const order = fanpages.map((p) => p.name);
    const items = day.items || [];
    const names = [...new Set([...Object.keys(day.pages || {}), ...items.map((i) => i.page)])].sort((a, b) => {
        const ia = order.indexOf(a); const ib = order.indexOf(b);
        return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
    });
    const skipped = fanpages.filter((p) => !p.auto && !names.includes(p.name)).map((p) => p.name);
    const runs = (day.runs || []).map((r) => `${vnTime(Date.parse(r.at))} (${r.source === 'chrome' ? 'Chrome' : 'Apify'})`);
    const lines = [`# Sách mới ${dayLabel(date)}/${date.slice(0, 4)}`, ''];
    lines.push(`- Lượt kiểm tra (giờ Việt Nam): ${runs.join(', ') || 'chưa có'}.`);
    lines.push('- Phạm vi: bài đăng từ mốc kiểm tra trước của từng trang đến lúc kiểm tra; không bảo đảm bao quát mọi bài.');
    if (skipped.length) lines.push(`- Không duyệt (tự theo dõi): ${skipped.join(', ')}.`);
    for (const r of day.runs || []) if (r.note) lines.push(`- Lượt ${vnTime(Date.parse(r.at))}: ${r.note}`);
    const apify = (day.runs || []).filter((r) => r.source !== 'chrome');
    if (apify.length) {
        const posts = apify.reduce((s, r) => s + (r.posts || 0), 0);
        const spent = apify.reduce((s, r) => s + (r.usd || 0), 0);
        lines.push(`- Apify trong ngày: ${posts} bài, ước tính ${usd(spent)}${usage ? ` (tháng: ${usd(usage.usd)}/${usd(MONTHLY_BUDGET_USD)})` : ''}.`);
    }
    lines.push('', '| Cty sách | Sách mới |', '| --- | --- |');
    for (const name of names) {
        const own = items.filter((i) => i.page === name).sort((a, b) => Boolean(a.followup_of) - Boolean(b.followup_of));
        const parts = own.map((i) => itemLabel(i, date));
        const st = statusText((day.pages || {})[name]);
        if (st) parts.push(st);
        lines.push(`| ${name} | ${parts.join('<br>') || '-'} |`);
    }
    const notes = [];
    for (const i of items) {
        const bits = [];
        if (i.followup_of) bits.push(`↻ ghi nhận lần đầu [${dayLabel(i.followup_of)}](${dayLink(date, i.followup_of)})`);
        if (i.note) bits.push(i.note);
        if (bits.length) notes.push(`- ${i.page} — ${i.title}: ${bits.join('. ')}`);
    }
    for (const n of day.notes || []) notes.push(`- ${n}`);
    if (notes.length) lines.push('', 'Ghi chú (↻ = tựa đã ghi nhận trước đó, không tính là sách mới):', '', ...notes);
    return lines.join('\n') + '\n';
}

function renderMonth(month, reg, usage) {
    const rows = [];
    for (const entry of reg.values()) {
        const inMonth = entry.events.filter((e) => monthOf(e.date) === month);
        if (!inMonth.length) continue;
        const firstItem = entry.events[0].item;
        const later = entry.events.slice(1).map((e) => `[${dayLabel(e.date)}](${dayLink(`${month}-01`, e.date)})`);
        rows.push({
            first: entry.first,
            line: `| [${dayLabel(entry.first)}](${dayLink(`${month}-01`, entry.first)}) | ${entry.page} | ${itemLabel({ ...firstItem, followup_of: null, posted_at: '' }, entry.first)} | ${later.join(', ') || '-'} |`
        });
    }
    rows.sort((a, b) => a.first.localeCompare(b.first));
    const lines = [`# Sách mới ${month.slice(5)}/${month.slice(0, 4)}`, ''];
    if (usage) lines.push(`Apify tháng này: ${usage.runs} lượt, ${usage.posts} bài, ước tính ${usd(usage.usd)}/${usd(MONTHLY_BUDGET_USD)}.`, '');
    lines.push('| Ghi nhận | Cty sách | Sách | Tin tiếp theo |', '| --- | --- | --- | --- |', ...rows.map((r) => r.line));
    return lines.join('\n') + '\n';
}

function renderFiles(month) {
    const fanpages = parseFanpages(fs.readFileSync(FANPAGES, 'utf8'));
    const reg = loadRegistry();
    const usage = loadState().usage[month];
    const log = loadLog(month);
    for (const date of Object.keys(log.days)) {
        fs.writeFileSync(path.join(DIR, month, `${date}.md`), renderDay(date, log.days[date], fanpages, usage));
    }
    fs.writeFileSync(path.join(DIR, month, 'README.md'), renderMonth(month, reg, usage));
}

// ---------- state ----------

// Window start of a page in this run (its first, non follow-up batch).
function pendingFrom(pending, key) {
    const batch = pending.batches.find((b) => !b.parent && b.pages.some((p) => p.key === key));
    return batch ? batch.pages.find((p) => p.key === key).from : null;
}

// Add one observation to a page's posting rate, keeping roughly the last RATE_WINDOW_DAYS.
function updateRate(prev, posts, days) {
    if (!(days > 0)) return prev;
    let sum = { posts: (prev ? prev.posts : 0) + posts, days: (prev ? prev.days : 0) + days };
    if (sum.days > RATE_WINDOW_DAYS) {
        const k = RATE_WINDOW_DAYS / sum.days;
        sum = { posts: sum.posts * k, days: RATE_WINDOW_DAYS };
    }
    return { posts: round(sum.posts), days: round(sum.days) };
}

function loadState() {
    const state = readJson(STATE_FILE, {});
    return { pages: state.pages || {}, usage: state.usage || {} };
}

// ---------- commands ----------

function cmdPlan(args, now = Date.now()) {
    const force = args.includes('--force');
    const sinceIdx = args.indexOf('--since');
    const since = sinceIdx >= 0 ? args[sinceIdx + 1] : null;
    const names = args.filter((a, i) => !a.startsWith('--') && !(sinceIdx >= 0 && i === sinceIdx + 1));
    const pending = readJson(PENDING_FILE, null);
    if (pending && pending.posts.length && !force) {
        throw new Error('Còn kết quả ingest chưa record. Chạy record trước (hoặc plan --force để bỏ).');
    }
    const fanpages = parseFanpages(fs.readFileSync(FANPAGES, 'utf8'));
    const pages = selectPages(fanpages, names);
    const state = loadState();
    const plan = planBatches(pages, state, now, { force, since, defer: !names.length });
    const deferNote = plan.deferred.length
        ? `Hoãn (trang ít bài, chưa tới 1 bài mới dự kiến; kiểm tra chậm nhất ${QUIET_MAX_MS / HOUR}h sau mốc): ${plan.deferred.map((p) => p.name).join(', ')}`
        : '';
    if (plan.skip) {
        const last = plan.rows.length ? Math.max(...plan.rows.map((r) => Date.parse(state.pages[r.page.key].checked_until))) : 0;
        console.log([
            last ? `Bỏ qua: mọi trang đã kiểm tra lúc ${vnTime(last)} (dưới ${MIN_INTERVAL_MS / 60e3} phút). Dùng --force nếu vẫn muốn chạy.`
                : 'Bỏ qua: mọi trang đều đang hoãn. Dùng --force nếu vẫn muốn chạy.',
            deferNote
        ].filter(Boolean).join('\n'));
        return;
    }
    writeJson(PENDING_FILE, { created_at: new Date(now).toISOString(), batches: plan.batches, posts: [], statuses: {}, runs: [], refSeq: 0, followSeq: 0 });
    const month = vnDate(now).slice(0, 7);
    const spent = (state.usage[month] || { usd: 0 }).usd;
    const maxPosts = plan.batches.reduce((s, b) => s + b.input.startUrls.length * b.input.resultsLimit, 0);
    // One compact line per batch: the input JSON is passed to the actor as is.
    const lines = plan.batches.map((b) => `${b.id} (${b.pages.map((p) => p.name).join(', ')})\n${JSON.stringify(b.input)}`);
    const clamped = plan.rows.filter((r) => r.clamped).map((r) => r.page.name);
    if (clamped.length) lines.push(`Chỉ lùi tối đa ${MAX_WINDOW_MS / DAY} ngày cho: ${clamped.join(', ')}`);
    if (deferNote) lines.push(deferNote);
    lines.push(`Trần chi phí ≈${usd(cost(maxPosts, plan.batches.length))} (thực tế tính bài mới, trang trống vẫn tính 1 dòng); tháng ${month}: ${usd(spent)}/${usd(MONTHLY_BUDGET_USD)}`);
    console.log(lines.join('\n'));
    if (spent > MONTHLY_BUDGET_USD * 0.8) console.log(`Cảnh báo: đã dùng ${usd(spent)}/${usd(MONTHLY_BUDGET_USD)} tháng ${month}.`);
}

async function cmdIngest(batchId, url) {
    const pending = readJson(PENDING_FILE, null);
    if (!pending) throw new Error('Chưa có plan. Chạy plan trước.');
    const batch = pending.batches.find((b) => b.id === batchId);
    if (!batch) throw new Error(`Không có lô ${batchId}. Các lô: ${pending.batches.map((b) => b.id).join(', ')}`);
    if (!/^https:\/\/api\.apify\.com\/v2\/datasets\/[^/]+\/items\?/.test(url || '')) throw new Error('Cần URL output.dataset (có signature) của lượt chạy.');
    const res = await fetch(`${url}&fields=${DATASET_FIELDS}&limit=2000`);
    if (!res.ok) throw new Error(`Tải dataset lỗi HTTP ${res.status}`);
    const items = await res.json();
    const state = loadState();
    const recentIds = Object.fromEntries(Object.entries(state.pages).map(([k, v]) => [k, v.recent_ids || []]));
    const seenIds = new Set(pending.posts.map((p) => p.id));
    const result = digestBatch(batch, items, {
        recentIds,
        seenIds,
        nextRef: () => `p${++pending.refSeq}`,
        nextFollowId: () => `f${++pending.followSeq}`
    });
    batch.status = 'done';
    for (const f of result.followups) pending.batches.push(f);
    for (const [name, st] of Object.entries(result.statuses)) {
        // A follow-up batch completes a capped page instead of replacing its earlier count.
        const prev = pending.statuses[name];
        if (batch.parent && prev && st.status !== 'error') {
            st.posts = (prev.posts || 0) + (st.posts || 0);
            st.seen = (prev.seen || 0) + (st.seen || 0);
        }
        pending.statuses[name] = st;
    }
    pending.posts.push(...result.posts);
    pending.runs.push({ batch: batch.id, posts: result.charged, usd: cost(result.charged) });
    writeJson(PENDING_FILE, pending);
    printDigest(batch, result, pending);
}

function printDigest(batch, result, pending) {
    const reg = loadRegistry();
    const fanpages = parseFanpages(fs.readFileSync(FANPAGES, 'utf8')).map((p) => p.name);
    const out = [`Lô ${batch.id}: ${result.charged} bài Apify (≈${usd(cost(result.charged))}), ${result.posts.length} bài mới.`];
    const names = Object.keys(result.statuses).sort((a, b) => fanpages.indexOf(a) - fanpages.indexOf(b));
    for (const name of names) {
        const st = result.statuses[name];
        const posts = result.posts.filter((p) => p.page === name);
        const head = st.status === 'empty' ? 'không có bài mới' : st.status === 'error' ? `LỖI: ${st.note}` : `${posts.length} bài`;
        out.push(`## ${name} — ${head}${st.status === 'capped' ? ` (${st.note})` : ''}`);
        for (const p of posts) {
            const body = oneLine(p.text);
            const snippet = body ? body.slice(0, DIGEST_CHARS) + (body.length > DIGEST_CHARS ? '…' : '') : `[chỉ có ảnh, xem: show ${p.ref}]`;
            out.push(`${p.ref} ${vnStamp(Date.parse(p.time))} ${snippet}`);
            const known = knownTitlesIn(p.text, p.page, reg);
            if (known.length) out.push(`   ↻ ${known.join('; ')}`);
        }
    }
    const todo = pending.batches.filter((b) => b.status === 'todo');
    if (todo.length) {
        out.push('', 'Còn lô chưa chạy:');
        for (const b of todo) out.push(`${b.id} ${JSON.stringify(b.input)}`);
    }
    console.log(out.join('\n'));
}

function cmdShow(refs) {
    const pending = readJson(PENDING_FILE, null);
    if (!pending) throw new Error('Không có kết quả ingest.');
    for (const ref of refs) {
        const p = pending.posts.find((x) => x.ref === ref);
        if (!p) { console.log(`${ref}: không có`); continue; }
        console.log(`### ${ref} ${p.page} ${vnStamp(Date.parse(p.time))}\n${p.url}\n${p.text || '(không có chữ)'}${p.image ? `\nẢnh: ${p.image}` : ''}\n`);
    }
}

function cmdRecord(input, opts = {}, now = Date.now()) {
    const pending = readJson(PENDING_FILE, null);
    if (!pending && !input.pages) throw new Error('Không có kết quả ingest; cần truyền "pages" trong input.');
    const date = opts.date || vnDate(now);
    const month = monthOf(date);
    const state = loadState();

    const pages = { ...(input.pages || {}) };
    let run = input.run || null;
    if (pending) {
        for (const [name, st] of Object.entries(pending.statuses)) if (!pages[name]) pages[name] = st;
        for (const b of pending.batches.filter((x) => x.status === 'todo')) {
            for (const p of b.pages) pages[p.name] = { status: b.parent ? 'capped' : 'unchecked', note: `chưa chạy lô ${b.id}` };
        }
        const posts = pending.runs.reduce((s, r) => s + r.posts, 0);
        run = run || { at: pending.created_at, source: 'apify', posts, usd: cost(posts, pending.runs.length), batches: pending.runs.length };
    }
    const items = (input.items || []).map((it) => {
        if (!it.post) return it;
        const p = pending && pending.posts.find((x) => x.ref === it.post);
        if (!p) throw new Error(`Không có bài ${it.post}`);
        return { ...it, page: it.page || p.page, url: it.url || p.url, posted_at: it.posted_at || p.time };
    });

    const log = loadLog(month);
    const reg = loadRegistry();
    log.days[date] = log.days[date] || {};
    const added = applyRecord(log.days[date], reg, date, { run, pages, items, notes: input.notes });
    writeJson(logFile(month), log);

    // Advance checkpoints only for pages read completely in this run.
    if (pending) {
        const fanpages = parseFanpages(fs.readFileSync(FANPAGES, 'utf8'));
        for (const [name, st] of Object.entries(pending.statuses)) {
            const page = fanpages.find((p) => p.name === name);
            if (!page) continue;
            const prev = state.pages[page.key] || {};
            const ids = pending.posts.filter((p) => p.key === page.key).map((p) => p.id);
            const done = pages[name].status === 'ok' || pages[name].status === 'empty';
            // A capped page keeps its old checkpoint but remembers the posts already read.
            const until = done && (!prev.checked_until || pending.created_at > prev.checked_until) ? pending.created_at : prev.checked_until;
            if (!until && !ids.length) continue;
            const from = pendingFrom(pending, page.key);
            const rate = done && from ? updateRate(prev.rate, st.seen || 0, (Date.parse(pending.created_at) - Date.parse(from)) / DAY) : prev.rate;
            state.pages[page.key] = { name, checked_until: until || null, recent_ids: [...new Set([...(prev.recent_ids || []), ...ids])].slice(-RECENT_IDS) };
            if (rate) state.pages[page.key].rate = rate;
        }
    }
    if (run && run.source === 'apify' && run.posts != null) {
        const u = state.usage[month] || { runs: 0, posts: 0, usd: 0 };
        state.usage[month] = { runs: u.runs + (run.batches || 1), posts: u.posts + run.posts, usd: round(u.usd + (run.usd || 0)) };
    }
    writeJson(STATE_FILE, state);
    if (pending) fs.rmSync(PENDING_FILE);
    renderFiles(month);

    const fresh = added.filter((i) => !i.followup_of);
    const follow = added.filter((i) => i.followup_of);
    const bad = Object.entries(pages).filter(([, st]) => !['ok', 'empty'].includes(st.status)).map(([n, st]) => `${n} (${st.status}${st.note ? `: ${st.note}` : ''})`);
    console.log([
        `Đã ghi booknew/${month}/${date}.md`,
        `Sách mới: ${fresh.length}${fresh.length ? ` — ${fresh.map((i) => i.title).join('; ')}` : ''}`,
        `Tin tiếp theo (↻): ${follow.length}${follow.length ? ` — ${follow.map((i) => `${i.title} (${dayLabel(i.followup_of)})`).join('; ')}` : ''}`,
        bad.length ? `Chưa kiểm tra/chưa đủ: ${bad.join('; ')}` : 'Mọi trang trong lượt đã kiểm tra.',
        run && run.source !== 'chrome' ? `Apify lượt này: ${run.posts} bài ≈${usd(run.usd)}; tháng ${month}: ${usd((state.usage[month] || { usd: 0 }).usd)}/${usd(MONTHLY_BUDGET_USD)}` : ''
    ].filter(Boolean).join('\n'));
}

function cmdStatus(now = Date.now()) {
    const state = loadState();
    const fanpages = parseFanpages(fs.readFileSync(FANPAGES, 'utf8'));
    const rows = fanpages.map((p) => {
        const st = state.pages[p.key];
        const rate = st && st.rate && st.rate.days >= RATE_MIN_DAYS ? `, ~${(st.rate.posts / st.rate.days).toFixed(1)} bài/ngày${isDeferred(st, now) ? ', đang hoãn' : ''}` : '';
        return `${p.auto ? ' ' : '-'} ${p.name}: ${st && st.checked_until ? `${vnStamp(Date.parse(st.checked_until))} (${Math.round((now - Date.parse(st.checked_until)) / HOUR)}h trước${rate})` : 'chưa có mốc'}`;
    });
    const month = vnDate(now).slice(0, 7);
    const u = state.usage[month];
    console.log([...rows, `Apify ${month}: ${u ? `${u.runs} lượt, ${u.posts} bài, ${usd(u.usd)}` : '0'}/${usd(MONTHLY_BUDGET_USD)}`].join('\n'));
}

async function main(argv) {
    const [cmd, ...args] = argv;
    if (cmd === 'plan') return cmdPlan(args);
    if (cmd === 'ingest') return cmdIngest(args[0], args[1]);
    if (cmd === 'show') return cmdShow(args);
    if (cmd === 'record') {
        const dateIdx = args.indexOf('--date');
        const raw = fs.readFileSync(0, 'utf8').trim();
        return cmdRecord(raw ? JSON.parse(raw) : {}, { date: dateIdx >= 0 ? args[dateIdx + 1] : null });
    }
    if (cmd === 'render') return renderFiles(args[0] || vnDate(Date.now()).slice(0, 7));
    if (cmd === 'status') return cmdStatus();
    console.log('Usage: node script/book-news.js plan|ingest|show|record|render|status (xem đầu file)');
}

if (require.main === module) {
    main(process.argv.slice(2)).catch((error) => {
        console.error(error.message);
        process.exit(1);
    });
}

module.exports = {
    parseFanpages, selectPages, planBatches, digestBatch, buildRegistry, knownTitlesIn, applyRecord,
    renderDay, renderMonth, slug, normUrl, vnDate, apifyDate, cost, updateRate, isDeferred, OVERLAP_MS
};
