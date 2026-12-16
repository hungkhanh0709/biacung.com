#!/usr/bin/env node
// Draft and publish Facebook fanpage posts for the Bìa Cứng page.
// Post kinds: "book" (one title), "roundup" (month/week release list), "note" (free text: tips, comparisons, awards, polls).
// Usage: node script/fb-post.js setup | check | pending [n] | draft <bookId> [--edition id,id|all] [--force]
//        | roundup <YYYY-MM|week> [--force] | note <slug> [--force] | preview <id> [--at "YYYY-MM-DD HH:mm"]
//        | publish <id> [--at "YYYY-MM-DD HH:mm"] [--dry-run] [--force] | comments | stats
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITE_URL = 'https://biacung.com';
const DRAFT_DIR = 'data/_fb-post';
const LOG_FILE = 'data/fb-post-log.json';
const STATS_FILE = 'data/fb-post-stats.json';
const ENV_FILE = '.env';
const MEMO_PLACEHOLDER = '[MEMO]';
const BODY_PLACEHOLDER = '[NỘI DUNG]';
const FOOTER_TEXT = 'ℹ️ Bìa Cứng chỉ tổng hợp thông tin phát hành, không có sách để pass.';
const RECENT_DAYS = 45;
const MAX_IMAGES = 10;
const MAX_MESSAGE_CHARS = 2500;
// Two posts closer than this compete with each other in followers' feeds.
const MIN_GAP_HOURS = 3;
const TZ_OFFSET = '+07:00';
const DEFAULT_GRAPH_VERSION = 'v24.0';
// Posting needs pages_manage_posts; the link comment needs pages_manage_engagement.
const REQUIRED_SCOPES = ['pages_manage_posts', 'pages_manage_engagement'];
// Post view metrics need read_insights. Meta renames these from time to time, so each one is tried on its own.
// Checked 2026-12-16: views, unique viewers (reach) and clicks; post_impressions_unique is no longer valid.
const POST_INSIGHT_METRICS = ['post_media_view', 'post_total_media_view_unique', 'post_clicks'];

// Voice rules (see .claude/skills/fb-post/references/voice.md).
// Problems block publishing: selling, holding books, or asking for interactions (Meta demotes engagement bait).
// \b does not work with Vietnamese letters, so whole words are matched with Unicode letter boundaries.
const words = (alternatives, flags = 'iu') => new RegExp(`(?<![\\p{L}\\d])(?:${alternatives.join('|')})(?![\\p{L}\\d])`, flags);
const BLOCKED_PATTERNS = [
    [words(['inbox', 'ib', 'chốt đơn', 'nhận giữ', 'giữ sách', 'còn hàng', 'giá sỉ', 'freeship', 'ship cod']), 'Từ ngữ mua bán: Bìa Cứng không tham gia giao dịch.'],
    [words(['pass']), 'Nhắc tới pass sách ngoài dòng cuối bài.'],
    [words(['nhanh tay', 'kẻo lỡ', 'kẻo hết', 'mua ngay', 'đặt ngay']), 'Hối thúc mua.'],
    [words(['comment', 'cmt', 'tag (?:bạn|người|ngay)', 'share ngay', 'chia sẻ ngay', 'thả (?:tim|like|haha|cảm xúc)', 'bấm (?:like|theo dõi)', 'like (?:nếu|để)']), 'Xin tương tác kiểu mồi (Meta hạ phân phối).'],
    [/https?:\/\//i, 'Có link trong thân bài: để link ở bình luận đầu.']
];
// Warnings: empty hype that does not fit an honest, plain voice.
const HYPE_PATTERNS = words(['siêu phẩm', 'không thể bỏ lỡ', 'cực hot', 'hot hit', 'đỉnh cao', 'bom tấn', 'tuyệt phẩm', 'hãy cùng', 'kỷ nguyên số', 'đừng bỏ lỡ', 'cháy hàng'], 'giu');

// ---------- small helpers ----------

const text = (value) => (value == null ? '' : String(value).trim());
const list = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);
const abs = (rel) => path.join(ROOT, rel.replace(/^\//, ''));

function readJson(rel, fallback) {
    try {
        return JSON.parse(fs.readFileSync(abs(rel), 'utf8'));
    } catch (error) {
        if (fallback !== undefined && error.code === 'ENOENT') return fallback;
        throw error;
    }
}

function loadBook(bookId) {
    if (!/^[a-z0-9-]+$/.test(bookId || '')) throw new Error(`Book id không hợp lệ: ${bookId}`);
    const rel = `data/book/${bookId}.json`;
    if (!fs.existsSync(abs(rel))) throw new Error(`Không tìm thấy ${rel}`);
    return readJson(rel);
}

// Today as YYYY-MM-DD in Vietnam time.
function todayVN(now = new Date()) {
    return new Date(now.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

function daysBetween(a, b) {
    return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

// Price in thousands with the whale emoji: "530k" -> "530 🐳", "1tr200k" -> "1.200 🐳".
function formatPrice(raw) {
    const value = text(raw).toLowerCase();
    if (!value) return '';
    const match = value.match(/^(?:(\d+)tr)?(?:(\d+)k)?$/);
    if (!match || (!match[1] && !match[2])) return text(raw);
    const thousands = Number(match[1] || 0) * 1000 + Number(match[2] || 0);
    return `${thousands.toLocaleString('de-DE')} 🐳`;
}

function formatDate(iso) {
    const [y, m, d] = text(iso).split('-');
    return y && m && d ? `${d}/${m}/${y}` : text(iso);
}

// ---------- edition selection ----------

// A "fresh" edition is upcoming or released within the last RECENT_DAYS days.
function isFresh(edition, today = todayVN()) {
    if (edition.is_upcoming) return true;
    const date = text(edition.pub_date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    return daysBetween(date, today) <= RECENT_DAYS;
}

function editionSortKey(edition) {
    return text(edition.pub_date) || (edition.pub_year ? `${edition.pub_year}-00-00` : '');
}

function pickEditions(book, option, today = todayVN()) {
    const editions = Array.isArray(book.editions) ? book.editions : [];
    if (!editions.length) throw new Error(`Sách ${book.id} chưa có edition.`);
    if (option === 'all') return editions;
    if (option) {
        const ids = option.split(',').map(text).filter(Boolean);
        return ids.map((id) => {
            const found = editions.find((e) => e.id === id);
            if (!found) throw new Error(`Không có edition ${id} trong ${book.id}`);
            return found;
        });
    }
    const fresh = editions.filter((e) => isFresh(e, today));
    if (fresh.length) return fresh;
    // Nothing fresh: fall back to the newest edition.
    const newest = [...editions].sort((a, b) => editionSortKey(b).localeCompare(editionSortKey(a)))[0];
    return [newest];
}

function releaseLine(edition, today = todayVN()) {
    const date = text(edition.pub_date);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return date > today ? `Dự kiến phát hành: ${formatDate(date)}` : `Phát hành: ${formatDate(date)}`;
    }
    if (edition.is_upcoming) return 'Sắp phát hành';
    return edition.pub_year ? `Phát hành: ${edition.pub_year}` : '';
}

// ---------- message building ----------

function sameList(a, b) {
    return a.length === b.length && a.every((value, index) => value === b[index]);
}

function editionBlock(edition, options) {
    const lines = [];
    const formats = list(edition.format).join(', ');
    const caption = text(edition.caption);
    const heading = [caption, formats].filter(Boolean).join(' – ') || 'Phiên bản';
    lines.push(`🔹 ${heading}`);
    if (text(edition.title) && text(edition.title) !== text(options.bookTitle)) {
        lines.push(`📕 Tựa bản này: ${text(edition.title)}`);
    }
    const makers = [list(edition.issuers).join(', '), text(edition.publisher)].filter(Boolean).join(' × ');
    if (makers) lines.push(`🏢 ${makers}`);
    if (options.showTranslators && list(edition.translators).length) {
        lines.push(`🖋 ${list(edition.translators).join(', ')} dịch`);
    }
    if (list(edition.illustrators).length) lines.push(`🎨 Minh họa: ${list(edition.illustrators).join(', ')}`);
    const specs = [];
    if (edition.page_count) specs.push(`${edition.page_count} trang`);
    if (text(edition.size_cm)) specs.push(`${text(edition.size_cm)} cm`);
    if (specs.length) lines.push(`📏 ${specs.join(' · ')}`);
    const run = [];
    if (edition.print_run) run.push(`${formatCount(edition.print_run)} bản`);
    if (text(edition.copy_numbering)) run.push(`đánh số ${text(edition.copy_numbering)}`);
    if (run.length) lines.push(`🔢 ${run.join(', ')}`);
    const price = formatPrice(edition.cover_price);
    if (price) lines.push(`💰 Bìa: ${price}`);
    const release = releaseLine(edition, options.today);
    if (release) lines.push(`🗓 ${release}`);
    text(edition.detail).split('\n').map(text).filter(Boolean).forEach((line) => {
        lines.push(line.startsWith('-') ? `• ${line.replace(/^-\s*/, '')}` : `• ${line}`);
    });
    return lines.join('\n');
}

// A print run above this is an ordinary release, not a collector's edition.
const RARE_PRINT_RUN = 1000;

const formatCount = (value) => Number(value).toLocaleString('de-DE');

// Facts that make an edition stand out to collectors: caption, print run, numbering.
function rarityParts(edition) {
    const parts = [];
    if (text(edition.caption)) parts.push(text(edition.caption));
    if (edition.print_run) parts.push(`${formatCount(edition.print_run)} bản`);
    if (text(edition.copy_numbering)) parts.push('đánh số');
    return parts;
}

function isRare(edition) {
    return Boolean(text(edition.caption) || text(edition.copy_numbering)
        || (edition.print_run && edition.print_run <= RARE_PRINT_RUN));
}

// Optional first line, shown before "See more": only facts from the data, never adjectives.
function hookLine(editions) {
    const rare = editions.filter(isRare);
    if (!rare.length) return '';
    // Prefer the smallest known print run.
    const best = [...rare].sort((a, b) => (a.print_run || Infinity) - (b.print_run || Infinity))[0];
    const others = editions.length - 1;
    return `🔔 ${rarityParts(best).join(' · ')}${others > 0 ? ` (+${others} ấn bản khác)` : ''}`;
}

// Image credit from the issuers of the editions shown; the photos come from their release announcements.
function creditLine(editions) {
    const names = [];
    editions.forEach((e) => {
        const makers = list(e.issuers).length ? list(e.issuers) : [text(e.publisher)].filter(Boolean);
        makers.forEach((name) => { if (!names.includes(name)) names.push(name); });
    });
    return names.length ? `📷 Ảnh: ${names.join(', ')}` : '';
}

function footer(credit) {
    return ['=====', FOOTER_TEXT, credit].filter(Boolean).join('\n');
}

function buildMessage(book, editions, today = todayVN()) {
    const title = text(book.title);
    const parts = [];
    // Title and original title share one line: "📚 TITLE - Original".
    const original = text(book.title_original);
    const showOriginal = original && original.toLowerCase() !== title.toLowerCase();
    const hook = hookLine(editions);
    const head = [
        ...(hook ? [hook] : []),
        `📚 ${title.toLocaleUpperCase('vi-VN')}${showOriginal ? ` - ${original}` : ''}`
    ];
    if (list(book.authors).length) head.push(`✍️ Tác giả: ${list(book.authors).join(', ')}`);

    // Translators go to the header when every selected edition has the same list.
    const translatorSets = editions.map((e) => list(e.translators));
    const sharedTranslators = translatorSets.every((set) => sameList(set, translatorSets[0])) ? translatorSets[0] : null;
    if (sharedTranslators && sharedTranslators.length) head.push(`🖋 ${sharedTranslators.join(', ')} dịch`);
    if (list(book.awards).length) head.push(`🏆 ${list(book.awards).join(' · ')}`);
    if (list(book.series).length) head.push(`🗂 Tủ sách: ${list(book.series).join(', ')}`);
    parts.push(head.join('\n'));

    const options = { today, bookTitle: title, showTranslators: !sharedTranslators };
    parts.push(editions.map((edition) => editionBlock(edition, options)).join('\n\n'));
    parts.push(`💬 ${MEMO_PLACEHOLDER}`);
    parts.push(footer(creditLine(editions)));
    return parts.join('\n\n');
}

// ---------- roundup (month / week release list) ----------

function addDays(iso, days) {
    return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}

function roundupWindow(arg, today = todayVN()) {
    const value = text(arg).toLowerCase();
    if (/^\d{4}-\d{2}$/.test(value)) {
        const [y, m] = value.split('-').map(Number);
        const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
        return {
            id: `roundup-${value}`,
            title: `LỊCH PHÁT HÀNH THÁNG ${m}/${y}`,
            start: `${value}-01`,
            end: `${value}-${String(last).padStart(2, '0')}`,
            // Undated upcoming editions only belong to the current month's list.
            undatedSince: value === today.slice(0, 7) ? '0000-00-00' : null,
            today
        };
    }
    if (value === 'week' || value === 'tuan' || value === 'tuần') {
        const start = addDays(today, -6);
        const end = addDays(today, 7);
        return {
            id: `roundup-week-${today}`,
            title: `ĐIỂM TIN SÁCH TUẦN ${formatDate(start).slice(0, 5)}–${formatDate(today)}`,
            start,
            end,
            // Undated upcoming editions count as news when the book was added/updated this week.
            undatedSince: start,
            today
        };
    }
    throw new Error('roundup cần tháng dạng YYYY-MM hoặc "week".');
}

function roundupItems(window, index, readBook) {
    const items = [];
    index.forEach((entry) => {
        const bookId = text(entry.detail).replace(/^data\/book\//, '').replace(/\.json$/, '');
        const book = bookId ? readBook(bookId) : null;
        if (!book) return;
        (book.editions || []).forEach((edition) => {
            const date = text(edition.pub_date);
            const dated = /^\d{4}-\d{2}-\d{2}$/.test(date);
            const inWindow = dated && date >= window.start && date <= window.end;
            const undatedNews = !dated && edition.is_upcoming && window.undatedSince !== null
                && text(entry.updated_at).slice(0, 10) >= window.undatedSince;
            if (inWindow || undatedNews) items.push({ book, edition, date: dated ? date : '' });
        });
    });
    return items.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || text(a.book.title).localeCompare(text(b.book.title), 'vi'));
}

function roundupFacts(edition, withMakers) {
    const kind = [...rarityParts(edition), ...list(edition.format)].join(', ');
    const makers = list(edition.issuers).join(', ') || text(edition.publisher);
    const date = text(edition.pub_date);
    return [kind, withMakers ? makers : '', formatPrice(edition.cover_price), date ? formatDate(date).slice(0, 5) : ''].filter(Boolean).join(' · ');
}

function roundupName(book, edition) {
    const authors = list(book.authors).join(', ');
    return `${text(edition.title) || text(book.title)}${authors ? ` (${authors})` : ''}`;
}

// One line per edition; several editions of the same book share a heading line.
function roundupLines(items) {
    const groups = [];
    items.forEach((item) => {
        const last = groups.find((group) => group.book.id === item.book.id);
        if (last) last.items.push(item);
        else groups.push({ book: item.book, items: [item] });
    });
    return groups.flatMap(({ book, items: group }) => {
        if (group.length === 1) {
            const facts = roundupFacts(group[0].edition, true);
            return [`▫️ ${roundupName(book, group[0].edition)}${facts ? `: ${facts}` : ''}`];
        }
        const makers = [...new Set(group.flatMap(({ edition }) => list(edition.issuers)))].join(', ');
        return [
            `▫️ ${roundupName(book, group[0].edition)}${makers ? ` – ${makers}` : ''}:`,
            ...group.map(({ edition }) => `   ↳ ${roundupFacts(edition, false) || 'Chưa có thông tin ấn bản'}`)
        ];
    });
}

function buildRoundup(window, items) {
    const released = items.filter((item) => item.date && item.date <= window.today);
    const upcoming = items.filter((item) => !item.date || item.date > window.today);
    const parts = [`📚 ${window.title}`, `💬 ${MEMO_PLACEHOLDER}`];
    if (released.length) parts.push(['🗓 Đã phát hành', ...roundupLines(released)].join('\n'));
    if (upcoming.length) parts.push(['⏳ Sắp phát hành', ...roundupLines(upcoming)].join('\n'));
    parts.push(footer('📷 Ảnh: các đơn vị phát hành'));
    return parts.join('\n\n');
}

// Cover images for a roundup: rare editions first, one per book, files that exist.
function roundupImages(items) {
    const ranked = [...items].sort((a, b) => Number(isRare(b.edition)) - Number(isRare(a.edition)));
    const images = [];
    const seenBooks = new Set();
    ranked.forEach(({ book, edition }) => {
        const img = text(edition.thumbnail);
        if (!img || seenBooks.has(book.id) || images.includes(img) || !fs.existsSync(abs(img))) return;
        seenBooks.add(book.id);
        images.push(img);
    });
    return images.slice(0, MAX_IMAGES);
}

// ---------- voice checks ----------

// Problems block publishing; warnings are shown to the user at review time.
function lintMessage(message) {
    const problems = [];
    const warnings = [];
    if (!message.includes(FOOTER_TEXT)) problems.push(`Thiếu dòng cuối: "${FOOTER_TEXT}"`);
    const body = message.replace(FOOTER_TEXT, '');
    BLOCKED_PATTERNS.forEach(([pattern, reason]) => {
        const found = body.match(pattern);
        if (found) problems.push(`${reason} ("${found[0]}")`);
    });
    const hype = [...new Set((body.match(HYPE_PATTERNS) || []).map((word) => word.toLowerCase()))];
    if (hype.length) warnings.push(`Từ sáo rỗng/cường điệu: ${hype.join(', ')}`);
    if (/(^|\s)#[\p{L}\d_]+/u.test(body)) warnings.push('Có hashtag: mẫu bài không dùng hashtag.');
    if (message.length > MAX_MESSAGE_CHARS) warnings.push(`Bài dài ${message.length} ký tự (nên dưới ${MAX_MESSAGE_CHARS}): lược bớt dòng trùng ý.`);
    return { problems, warnings };
}

// Posts already live or scheduled within MIN_GAP_HOURS of the planned time.
function nearbyPosts(log, when) {
    const target = when.getTime();
    return log
        .map((entry) => ({ entry, at: Date.parse(entry.scheduled_for || entry.created_at) }))
        .filter(({ at }) => !Number.isNaN(at) && Math.abs(at - target) < MIN_GAP_HOURS * 3600000)
        .map(({ entry, at }) => `${entry.book_id || entry.draft_id} lúc ${new Date(at + 7 * 3600000).toISOString().slice(0, 16).replace('T', ' ')}`);
}

function pickImages(editions) {
    const images = [];
    editions.forEach((edition) => {
        [text(edition.thumbnail), ...list(edition.gellery_imgs)].forEach((img) => {
            if (img && !images.includes(img)) images.push(img);
        });
    });
    return images.slice(0, MAX_IMAGES);
}

// ---------- draft file ----------

function linkComment(bookId) {
    return `🔗 Xem chi tiết: ${SITE_URL}/detail?id=${encodeURIComponent(bookId)}`;
}

function draftPath(id) {
    return path.join(DRAFT_DIR, `${id}.md`);
}

// The draft id is the book id for "book" drafts, and "roundup-..." / "note-..." for the other kinds.
function draftId(draft) {
    return draft.kind === 'book' ? draft.book : draft.id;
}

function serializeDraft(draft) {
    const kind = draft.kind || 'book';
    return [
        '---',
        ...(kind === 'book' ? [`book: ${draft.book}`] : [`kind: ${kind}`, `id: ${draft.id}`]),
        `editions: ${(draft.editions || []).join(', ')}`,
        `comment: ${text(draft.comment)}`,
        'images:',
        ...draft.images.map((img) => `- ${img}`),
        '---',
        draft.message.trim(),
        ''
    ].join('\n');
}

function parseDraft(content) {
    const match = content.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!match) throw new Error('Nháp thiếu phần đầu --- ... ---');
    const draft = { kind: 'book', id: '', book: '', editions: [], images: [], comment: '', message: match[2].trim() };
    let key = '';
    match[1].split('\n').forEach((line) => {
        const item = line.match(/^\s*-\s+(.+)$/);
        if (item && key === 'images') {
            draft.images.push(item[1].trim());
            return;
        }
        const pair = line.match(/^(\w+):\s*(.*)$/);
        if (!pair) return;
        key = pair[1];
        if (key === 'kind') draft.kind = pair[2].trim();
        if (key === 'id') draft.id = pair[2].trim();
        if (key === 'book') draft.book = pair[2].trim();
        if (key === 'editions') draft.editions = pair[2].split(',').map(text).filter(Boolean);
        if (key === 'comment') draft.comment = pair[2].trim();
    });
    if (draft.kind === 'book') draft.id = draft.book;
    return draft;
}

function readDraft(id) {
    if (!/^[a-z0-9-]+$/.test(id || '')) throw new Error(`Id nháp không hợp lệ: ${id}`);
    const file = draftPath(id);
    if (!fs.existsSync(abs(file))) throw new Error(`Chưa có nháp ${file}. Tạo bằng: draft <bookId> | roundup <YYYY-MM|week> | note <slug>`);
    const draft = parseDraft(fs.readFileSync(abs(file), 'utf8'));
    if (draftId(draft) !== id) throw new Error(`Nháp ${file} ghi id ${draftId(draft)}, không khớp ${id}`);
    return draft;
}

function validateDraft(draft) {
    const problems = [];
    if (!draft.message) problems.push('Nội dung bài trống.');
    [MEMO_PLACEHOLDER, BODY_PLACEHOLDER].forEach((placeholder) => {
        if (draft.message.includes(placeholder)) problems.push(`Chưa viết nội dung (còn ${placeholder}).`);
    });
    // A note may be text only; book and roundup posts always show covers.
    if (!draft.images.length && draft.kind !== 'note') problems.push('Không có ảnh nào.');
    if (draft.images.length > MAX_IMAGES) problems.push(`Quá ${MAX_IMAGES} ảnh.`);
    draft.images.forEach((img) => {
        if (!fs.existsSync(abs(img))) problems.push(`Không thấy file ảnh: ${img}`);
    });
    if (draft.message) problems.push(...lintMessage(draft.message).problems);
    return problems;
}

// ---------- post log ----------

function readLog() {
    return readJson(LOG_FILE, []);
}

// Only single-book posts count: a roundup mention does not replace a proper post.
function postedEditionIds(log) {
    return new Set(log.filter((entry) => (entry.kind || 'book') === 'book').flatMap((entry) => entry.editions || []));
}

function writeLog(log) {
    fs.writeFileSync(abs(LOG_FILE), `${JSON.stringify(log, null, 2)}\n`);
}

// Books with at least one fresh edition that has not been posted, newest updates first.
function pendingBooks(limit = 10, today = todayVN()) {
    const index = readJson('data/book.json', []);
    const log = readLog();
    const posted = postedEditionIds(log);
    const rows = [];
    [...index]
        .sort((a, b) => text(b.updated_at).localeCompare(text(a.updated_at)))
        .forEach((entry) => {
            const bookId = text(entry.detail).replace(/^data\/book\//, '').replace(/\.json$/, '');
            if (!bookId) return;
            const book = readJson(`data/book/${bookId}.json`, null);
            if (!book) return;
            const fresh = (book.editions || []).filter((e) => isFresh(e, today) && !posted.has(e.id));
            if (!fresh.length) return;
            const previous = log.filter((item) => item.book_id === bookId);
            rows.push({
                book: bookId,
                title: text(book.title),
                updated_at: text(entry.updated_at),
                editions: fresh.map((e) => e.id),
                draft: fs.existsSync(abs(draftPath(bookId))),
                // Already posted under other edition ids (e.g. the id changed after a price update).
                ...(previous.length ? { posted_before: previous.map((item) => item.created_at.slice(0, 10)) } : {})
            });
        });
    return rows.slice(0, limit);
}

// ---------- env & Graph API ----------

function parseEnv(content) {
    const env = {};
    content.split('\n').forEach((line) => {
        const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
        if (match) env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    });
    return env;
}

function readEnv() {
    const file = abs(ENV_FILE);
    const fromFile = fs.existsSync(file) ? parseEnv(fs.readFileSync(file, 'utf8')) : {};
    return { ...fromFile, ...pickEnv(process.env) };
}

function pickEnv(source) {
    const out = {};
    Object.keys(source).filter((key) => key.startsWith('FB_')).forEach((key) => { out[key] = source[key]; });
    return out;
}

// Update or add keys in .env without touching other lines. A null value removes the key.
function writeEnv(updates) {
    const file = abs(ENV_FILE);
    const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n') : [];
    const done = new Set();
    const out = [];
    lines.forEach((line) => {
        const match = line.match(/^\s*([A-Z0-9_]+)\s*=/);
        if (match && match[1] in updates) {
            if (updates[match[1]] !== null) out.push(`${match[1]}=${updates[match[1]]}`);
            done.add(match[1]);
        } else {
            out.push(line);
        }
    });
    Object.entries(updates).forEach(([key, value]) => {
        if (!done.has(key) && value !== null) out.push(`${key}=${value}`);
    });
    fs.writeFileSync(file, `${out.join('\n').replace(/\n+$/, '')}\n`, { mode: 0o600 });
}

function graphClient(env, fetchImpl = globalThis.fetch) {
    const version = env.FB_GRAPH_VERSION || DEFAULT_GRAPH_VERSION;
    const base = `https://graph.facebook.com/${version}`;
    async function call(method, endpoint, params = {}, body) {
        const url = new URL(`${base}/${endpoint.replace(/^\//, '')}`);
        Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
        const response = await fetchImpl(url, { method, body });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || data.error) {
            const err = data.error || {};
            throw new Error(`Graph API ${method} ${endpoint}: ${err.message || response.status} (code ${err.code || '-'}${err.error_subcode ? `/${err.error_subcode}` : ''})`);
        }
        return data;
    }
    return { call };
}

function requirePageEnv(env) {
    if (!env.FB_PAGE_ID || !env.FB_PAGE_TOKEN) {
        throw new Error('Thiếu FB_PAGE_ID/FB_PAGE_TOKEN trong .env. Làm theo .claude/skills/fb-post/references/setup.md rồi chạy: node script/fb-post.js setup');
    }
}

// Exchange a short-lived user token for a non-expiring page token and save it to .env.
// Diagnostics only print permission names and page ids, never tokens.
async function setup(env, fetchImpl) {
    const missing = ['FB_APP_ID', 'FB_APP_SECRET'].filter((key) => !env[key]);
    if (missing.length) throw new Error(`Thiếu ${missing.join(', ')} trong .env (xem references/setup.md).`);
    const graph = graphClient(env, fetchImpl);
    const appToken = `${env.FB_APP_ID}|${env.FB_APP_SECRET}`;
    // The new user token may be pasted into FB_USER_TOKEN or straight into FB_PAGE_TOKEN: accept both.
    let inputToken = env.FB_USER_TOKEN;
    if (!inputToken && env.FB_PAGE_TOKEN) {
        const current = await graph.call('GET', 'debug_token', { input_token: env.FB_PAGE_TOKEN, access_token: appToken })
            .then((res) => res.data || {}).catch(() => ({}));
        if (current.type === 'PAGE' && current.expires_at === 0 && current.is_valid !== false) {
            return { saved: false, note: 'FB_PAGE_TOKEN đã là Page token không hết hạn, không cần setup lại.' };
        }
        inputToken = env.FB_PAGE_TOKEN;
    }
    if (!inputToken) throw new Error('Chưa có token: dán user token từ Graph API Explorer vào FB_USER_TOKEN hoặc FB_PAGE_TOKEN trong .env.');
    const longLived = await graph.call('GET', 'oauth/access_token', {
        grant_type: 'fb_exchange_token',
        client_id: env.FB_APP_ID,
        client_secret: env.FB_APP_SECRET,
        fb_exchange_token: inputToken
    });
    const userToken = longLived.access_token;

    const perms = await graph.call('GET', 'me/permissions', { access_token: userToken }).catch(() => ({ data: [] }));
    const granted = (perms.data || []).filter((p) => p.status === 'granted').map((p) => p.permission);
    const debug = await graph.call('GET', 'debug_token', {
        input_token: userToken,
        access_token: `${env.FB_APP_ID}|${env.FB_APP_SECRET}`
    }).then((res) => res.data || {}).catch(() => ({}));
    const scopes = debug.granular_scopes || [];
    const diagnostics = [
        `Quyền đã cấp: ${granted.join(', ') || '(không có)'}`,
        scopes.length ? `Phạm vi: ${scopes.map((s) => `${s.scope} → ${s.target_ids ? `page ${s.target_ids.join(', ')}` : 'mọi page'}`).join('; ')}` : ''
    ].filter(Boolean);
    const missingScopes = REQUIRED_SCOPES.filter((scope) => !granted.includes(scope));
    if (missingScopes.length) {
        throw new Error([`Token thiếu quyền ${missingScopes.join(', ')} (pages_manage_posts để đăng bài, pages_manage_engagement để bình luận link). Thêm quyền vào use case của app rồi tạo lại token.`, ...diagnostics].join('\n'));
    }

    // 1) Pages listed for the user. 2) Fallback: pages the token is scoped to (e.g. pages owned by a business portfolio).
    const accounts = await graph.call('GET', 'me/accounts', { fields: 'id,name,access_token', access_token: userToken }).catch(() => ({ data: [] }));
    let pages = accounts.data || [];
    if (!pages.length) {
        const ids = new Set(env.FB_PAGE_ID ? [env.FB_PAGE_ID] : []);
        scopes.filter((s) => s.scope.startsWith('pages_')).forEach((s) => (s.target_ids || []).forEach((id) => ids.add(id)));
        const errors = [];
        for (const id of ids) {
            try {
                pages.push(await graph.call('GET', id, { fields: 'id,name,access_token', access_token: userToken }));
            } catch (error) {
                errors.push(`page ${id}: ${error.message}`);
            }
        }
        pages = pages.filter((p) => p.access_token);
        if (!pages.length) {
            throw new Error(['Không lấy được Page token. Kiểm tra đã chọn fanpage khi cấp quyền; page thuộc business portfolio thì thêm quyền business_management.', ...diagnostics, ...errors].join('\n'));
        }
    }
    const page = env.FB_PAGE_ID ? pages.find((p) => p.id === env.FB_PAGE_ID) : (pages.length === 1 ? pages[0] : null);
    if (!page) {
        return { saved: false, pages: pages.map((p) => ({ id: p.id, name: p.name })), next: 'Ghi FB_PAGE_ID=<id page cần đăng> vào .env rồi chạy lại setup.' };
    }
    writeEnv({ FB_PAGE_ID: page.id, FB_PAGE_TOKEN: page.access_token, FB_USER_TOKEN: null });
    return { saved: true, page: { id: page.id, name: page.name }, note: 'Đã lưu FB_PAGE_ID và FB_PAGE_TOKEN (không hết hạn) vào .env, xóa FB_USER_TOKEN.' };
}

async function check(env, fetchImpl) {
    requirePageEnv(env);
    const graph = graphClient(env, fetchImpl);
    const page = await graph.call('GET', env.FB_PAGE_ID, { fields: 'id,name,link', access_token: env.FB_PAGE_TOKEN });
    const debug = await graph.call('GET', 'debug_token', {
        input_token: env.FB_PAGE_TOKEN,
        access_token: env.FB_APP_ID && env.FB_APP_SECRET ? `${env.FB_APP_ID}|${env.FB_APP_SECRET}` : env.FB_PAGE_TOKEN
    }).then((res) => res.data || {}).catch(() => ({}));
    const scopes = debug.scopes || [];
    const missing = REQUIRED_SCOPES.filter((scope) => !scopes.includes(scope));
    return {
        ...page,
        token_type: debug.type || '?',
        token_expires: debug.expires_at === 0 ? 'không hết hạn' : (debug.expires_at ? new Date(debug.expires_at * 1000).toISOString() : '?'),
        scopes,
        missing_scopes: missing,
        // Optional: without read_insights, "stats" still reports reactions/comments/shares but not views.
        insights: scopes.includes('read_insights') ? 'có lượt xem' : 'thiếu read_insights: stats không có lượt xem',
        ok: missing.length === 0
    };
}

// "2026-12-11 20:00" or "20:00" (today, Vietnam time) -> unix seconds.
function parseSchedule(value, now = new Date()) {
    const raw = text(value);
    let iso;
    if (/^\d{1,2}:\d{2}$/.test(raw)) {
        iso = `${todayVN(now)}T${raw.padStart(5, '0')}:00${TZ_OFFSET}`;
    } else if (/^\d{4}-\d{2}-\d{2}[ T]\d{1,2}:\d{2}$/.test(raw)) {
        const [date, time] = raw.split(/[ T]/);
        iso = `${date}T${time.padStart(5, '0')}:00${TZ_OFFSET}`;
    } else {
        throw new Error('Giờ hẹn dùng dạng "YYYY-MM-DD HH:mm" hoặc "HH:mm" (giờ Việt Nam).');
    }
    const seconds = Math.floor(Date.parse(iso) / 1000);
    const diff = seconds - Math.floor(now.getTime() / 1000);
    if (Number.isNaN(seconds)) throw new Error(`Giờ hẹn không hợp lệ: ${raw}`);
    if (diff < 10 * 60) throw new Error('Facebook yêu cầu giờ hẹn cách hiện tại ít nhất 10 phút.');
    if (diff > 30 * 86400) throw new Error('Giờ hẹn quá 30 ngày.');
    return seconds;
}

function mimeType(file) {
    const ext = path.extname(file).toLowerCase();
    return { '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }[ext] || 'image/jpeg';
}

function previousPosts(log, draft) {
    if (draft.kind === 'book') return log.filter((entry) => entry.book_id === draft.book);
    return log.filter((entry) => entry.draft_id === draft.id);
}

async function publish(id, flags, env, fetchImpl, now = new Date()) {
    const draft = readDraft(id);
    const problems = validateDraft(draft);
    if (problems.length) throw new Error(`Nháp chưa sẵn sàng:\n- ${problems.join('\n- ')}`);
    const log = readLog();
    if (draft.kind === 'book') {
        const posted = postedEditionIds(log);
        const already = draft.editions.filter((editionId) => posted.has(editionId));
        if (already.length && !flags.force) {
            throw new Error(`Đã đăng trước đó: ${already.join(', ')}. Thêm --force nếu muốn đăng lại.`);
        }
    }
    // Edition ids include price/year and may change after a book is updated, so also guard per book / per draft id.
    const previous = previousPosts(log, draft);
    if (previous.length && !flags.force) {
        const when = previous.map((entry) => `${entry.created_at.slice(0, 10)} ${entry.permalink || entry.post_id}`).join('; ');
        throw new Error(`Bài này đã đăng: ${when}. Nếu đây là edition/tin mới, xác nhận với người dùng rồi thêm --force.`);
    }
    const scheduled = flags.at ? parseSchedule(flags.at, now) : null;
    if (flags.dryRun) {
        return { dry_run: true, id, kind: draft.kind, scheduled_for: scheduled ? new Date(scheduled * 1000).toISOString() : null, images: draft.images, comment: draft.comment, message: draft.message };
    }
    requirePageEnv(env);
    const graph = graphClient(env, fetchImpl);
    const token = env.FB_PAGE_TOKEN;

    // 1) Upload each photo unpublished, 2) attach them all to one feed post.
    const mediaIds = [];
    for (const img of draft.images) {
        const form = new FormData();
        form.append('published', 'false');
        if (scheduled) form.append('temporary', 'true');
        form.append('source', new Blob([fs.readFileSync(abs(img))], { type: mimeType(img) }), path.basename(img));
        const photo = await graph.call('POST', `${env.FB_PAGE_ID}/photos`, { access_token: token }, form);
        mediaIds.push(photo.id);
    }
    const body = new URLSearchParams();
    body.set('message', draft.message);
    mediaIds.forEach((id, index) => body.set(`attached_media[${index}]`, JSON.stringify({ media_fbid: id })));
    if (scheduled) {
        body.set('published', 'false');
        body.set('scheduled_publish_time', String(scheduled));
    }
    const post = await graph.call('POST', `${env.FB_PAGE_ID}/feed`, { access_token: token }, body);

    let permalink = '';
    try {
        permalink = (await graph.call('GET', post.id, { fields: 'permalink_url', access_token: token })).permalink_url || '';
    } catch {
        permalink = '';
    }
    const entry = {
        ...(draft.kind === 'book' ? { book_id: draft.book } : { kind: draft.kind, draft_id: draft.id }),
        editions: draft.editions,
        post_id: post.id,
        permalink,
        scheduled_for: scheduled ? new Date(scheduled * 1000).toISOString() : null,
        created_at: now.toISOString()
    };
    if (draft.comment) {
        // A scheduled post cannot be commented on yet: keep the comment for the "comments" command.
        if (scheduled) entry.comment_pending = draft.comment;
        else Object.assign(entry, await addComment(graph, token, post.id, draft.comment));
    }
    log.push(entry);
    writeLog(log);
    return entry;
}

// Comment on a post as the page. Never throws: the post itself already exists.
async function addComment(graph, token, postId, message) {
    try {
        const body = new URLSearchParams();
        body.set('message', message);
        const comment = await graph.call('POST', `${postId}/comments`, { access_token: token }, body);
        return { comment_id: comment.id };
    } catch (error) {
        return { comment_pending: message, comment_error: error.message };
    }
}

// Add pending link comments to scheduled posts that have gone live.
async function postPendingComments(env, fetchImpl, now = new Date()) {
    const log = readLog();
    const waiting = log.filter((entry) => entry.comment_pending);
    if (!waiting.length) return { done: [], waiting: [] };
    requirePageEnv(env);
    const graph = graphClient(env, fetchImpl);
    const token = env.FB_PAGE_TOKEN;
    const done = [];
    const still = [];
    for (const entry of waiting) {
        if (entry.scheduled_for && Date.parse(entry.scheduled_for) > now.getTime()) {
            still.push({ id: entry.book_id || entry.draft_id, reason: `hẹn đăng lúc ${entry.scheduled_for}` });
            continue;
        }
        const info = await graph.call('GET', entry.post_id, { fields: 'is_published,permalink_url', access_token: token }).catch((error) => ({ error }));
        if (info.error || info.is_published === false) {
            still.push({ id: entry.book_id || entry.draft_id, reason: info.error ? info.error.message : 'bài chưa lên' });
            continue;
        }
        if (info.permalink_url) entry.permalink = info.permalink_url;
        const result = await addComment(graph, token, entry.post_id, entry.comment_pending);
        if (result.comment_id) {
            delete entry.comment_pending;
            delete entry.comment_error;
            entry.comment_id = result.comment_id;
            done.push({ id: entry.book_id || entry.draft_id, comment_id: result.comment_id, permalink: entry.permalink });
        } else {
            entry.comment_error = result.comment_error;
            still.push({ id: entry.book_id || entry.draft_id, reason: result.comment_error });
        }
    }
    writeLog(log);
    return { done, waiting: still };
}

// ---------- stats ----------

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

// ISO time -> "YYYY-MM-DD HH:mm" in Vietnam time.
function vnTime(iso) {
    return new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
}

function postTitle(entry) {
    if (!entry.book_id) return entry.draft_id;
    const book = readJson(`data/book/${entry.book_id}.json`, null);
    return book ? text(book.title) : entry.book_id;
}

// View/click metrics need read_insights; any metric Meta has renamed or removed is skipped.
async function postInsights(graph, token, postId) {
    const insights = {};
    const errors = [];
    for (const metric of POST_INSIGHT_METRICS) {
        try {
            const res = await graph.call('GET', `${postId}/insights`, { metric, access_token: token });
            const value = res.data && res.data[0] && res.data[0].values && res.data[0].values[0] && res.data[0].values[0].value;
            if (typeof value === 'number') insights[metric] = value;
            // Never print the raw response: its paging links contain the access token.
            else errors.push(`${metric}: API không trả số liệu (data rỗng)`);
        } catch (error) {
            errors.push(`${metric}: ${error.message.replace(/^Graph API GET \S+: /, '')}`);
        }
    }
    return { insights, errors };
}

function averageBy(rows, key) {
    const groups = {};
    rows.forEach((row) => { (groups[row[key]] = groups[row[key]] || []).push(row.interactions); });
    return Object.fromEntries(Object.entries(groups).map(([name, values]) => [
        name,
        { posts: values.length, avg_interactions: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 }
    ]));
}

function followerChange(snapshots, today) {
    const latest = snapshots[snapshots.length - 1];
    const weekAgo = [...snapshots].reverse().find((s) => s.date <= addDays(today, -7));
    const first = snapshots[0];
    const diff = (from) => (from && latest && latest.followers != null && from.followers != null ? latest.followers - from.followers : null);
    return {
        followers: latest ? latest.followers : null,
        likes: latest ? latest.likes : null,
        change_7d: weekAgo ? diff(weekAgo) : null,
        since_first: first && first !== latest ? { from: first.date, change: diff(first) } : null
    };
}

// Fetch real numbers for every live post in the log and keep a follower history in STATS_FILE.
async function collectStats(env, fetchImpl, now = new Date()) {
    requirePageEnv(env);
    const graph = graphClient(env, fetchImpl);
    const token = env.FB_PAGE_TOKEN;
    const today = todayVN(now);
    const stats = readJson(STATS_FILE, { page: [], posts: {} });
    stats.page = (stats.page || []).filter((snapshot) => snapshot.date !== today);
    stats.posts = stats.posts || {};

    const page = await graph.call('GET', env.FB_PAGE_ID, { fields: 'followers_count,fan_count', access_token: token });
    stats.page.push({ date: today, followers: page.followers_count ?? null, likes: page.fan_count ?? null });
    stats.page.sort((a, b) => a.date.localeCompare(b.date));

    const rows = [];
    const failed = [];
    let insightErrors = [];
    for (const entry of readLog()) {
        const planned = entry.scheduled_for || entry.created_at;
        if (Date.parse(planned) > now.getTime()) continue;
        const id = entry.book_id || entry.draft_id;
        let data;
        try {
            data = await graph.call('GET', entry.post_id, {
                fields: 'created_time,reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0),shares',
                access_token: token
            });
        } catch (error) {
            failed.push({ id, error: error.message });
            continue;
        }
        const { insights, errors } = await postInsights(graph, token, entry.post_id);
        if (errors.length && !insightErrors.length) insightErrors = errors;
        const at = data.created_time ? new Date(String(data.created_time).replace(/\+0000$/, 'Z')).toISOString() : planned;
        const local = vnTime(at);
        // The page's own link comment is not reader interaction.
        const ownComments = entry.comment_id ? 1 : 0;
        const row = {
            id,
            kind: entry.kind || 'book',
            title: postTitle(entry),
            published: local,
            weekday: WEEKDAYS[new Date(Date.parse(at) + 7 * 3600000).getUTCDay()],
            hour: Number(local.slice(11, 13)),
            age_days: Math.floor((now.getTime() - Date.parse(at)) / 86400000),
            reactions: (data.reactions && data.reactions.summary && data.reactions.summary.total_count) || 0,
            comments: Math.max(0, ((data.comments && data.comments.summary && data.comments.summary.total_count) || 0) - ownComments),
            shares: (data.shares && data.shares.count) || 0,
            ...insights,
            permalink: entry.permalink || ''
        };
        row.interactions = row.reactions + row.comments + row.shares;
        rows.push(row);
        stats.posts[entry.post_id] = { ...row, fetched_at: now.toISOString() };
    }
    fs.writeFileSync(abs(STATS_FILE), `${JSON.stringify(stats, null, 2)}\n`);
    rows.sort((a, b) => b.interactions - a.interactions);
    return {
        page: followerChange(stats.page, today),
        posts: rows,
        by_kind: averageBy(rows, 'kind'),
        by_hour: averageBy(rows, 'hour'),
        by_weekday: averageBy(rows, 'weekday'),
        views: insightErrors.length
            ? { note: 'Chưa lấy đủ lượt xem: cần quyền read_insights (references/setup.md); chỉ số Meta đã đổi tên thì sửa POST_INSIGHT_METRICS.', errors: insightErrors }
            : 'ok',
        ...(failed.length ? { failed } : {}),
        saved: STATS_FILE
    };
}

// ---------- CLI ----------

function parseFlags(args) {
    const flags = { positional: [] };
    for (let i = 0; i < args.length; i += 1) {
        const arg = args[i];
        if (arg === '--dry-run') flags.dryRun = true;
        else if (arg === '--force') flags.force = true;
        else if (arg === '--at') flags.at = args[++i];
        else if (arg === '--edition') flags.edition = args[++i];
        else flags.positional.push(arg);
    }
    return flags;
}

function writeDraft(draft, flags) {
    const file = draftPath(draftId(draft));
    if (fs.existsSync(abs(file)) && !flags.force) {
        throw new Error(`Đã có nháp ${file}. Sửa trực tiếp, hoặc thêm --force để tạo lại.`);
    }
    fs.mkdirSync(abs(DRAFT_DIR), { recursive: true });
    fs.writeFileSync(abs(file), serializeDraft(draft));
    return {
        id: draftId(draft),
        kind: draft.kind,
        draft: file,
        absolute_path: abs(file),
        editions: draft.editions,
        images: draft.images.map((img) => ({ path: img, absolute_path: abs(img), exists: fs.existsSync(abs(img)) }))
    };
}

function createDraft(bookId, flags) {
    const book = loadBook(bookId);
    const editions = pickEditions(book, flags.edition);
    return writeDraft({
        kind: 'book',
        book: bookId,
        id: bookId,
        editions: editions.map((e) => e.id),
        images: pickImages(editions),
        comment: linkComment(bookId),
        message: buildMessage(book, editions)
    }, flags);
}

function createRoundup(arg, flags, today = todayVN()) {
    const window = roundupWindow(arg, today);
    const items = roundupItems(window, readJson('data/book.json', []), (bookId) => readJson(`data/book/${bookId}.json`, null));
    if (!items.length) throw new Error(`Không có ấn bản nào trong ${window.start} → ${window.end}.`);
    const result = writeDraft({
        kind: 'roundup',
        id: window.id,
        editions: items.map((item) => item.edition.id),
        images: roundupImages(items),
        comment: `🔗 Tra cứu đầy đủ từng ấn bản: ${SITE_URL}`,
        message: buildRoundup(window, items)
    }, flags);
    return { ...result, window: `${window.start} → ${window.end}`, items: items.length };
}

function createNote(slug, flags) {
    if (!/^[a-z0-9-]+$/.test(slug || '')) throw new Error('note cần slug dạng chữ thường-không-dấu, ví dụ: note thuat-ngu-s100');
    const id = slug.startsWith('note-') ? slug : `note-${slug}`;
    return writeDraft({ kind: 'note', id, editions: [], images: [], comment: '', message: `${BODY_PLACEHOLDER}\n\n${footer('')}` }, flags);
}

function preview(id, flags = {}, now = new Date()) {
    const draft = readDraft(id);
    const when = flags.at ? new Date(parseSchedule(flags.at, now) * 1000) : now;
    const nearby = nearbyPosts(readLog(), when);
    const warnings = lintMessage(draft.message).warnings;
    if (nearby.length) warnings.push(`Gần bài khác dưới ${MIN_GAP_HOURS} giờ: ${nearby.join('; ')}. Nên hẹn giờ cách ra.`);
    return {
        id,
        kind: draft.kind,
        editions: draft.editions.length > 5 ? `${draft.editions.length} ấn bản` : draft.editions,
        images: draft.images,
        comment: draft.comment || '(không bình luận)',
        characters: draft.message.length,
        problems: validateDraft(draft),
        warnings,
        message: draft.message
    };
}

const USAGE = 'Dùng: setup | check | pending [n] | draft <bookId> [--edition id,id|all] [--force] | roundup <YYYY-MM|week> [--force] | note <slug> [--force] | preview <id> [--at "YYYY-MM-DD HH:mm"] | publish <id> [--at "YYYY-MM-DD HH:mm"] [--dry-run] [--force] | comments | stats';

async function main(argv) {
    const [command, ...rest] = argv;
    const flags = parseFlags(rest);
    const [first] = flags.positional;
    const env = readEnv();
    switch (command) {
        case 'setup': return setup(env);
        case 'check': return check(env);
        case 'pending': return pendingBooks(Number(first) || 10);
        case 'draft': return createDraft(first, flags);
        case 'roundup': return createRoundup(first, flags);
        case 'note': return createNote(first, flags);
        case 'preview': return preview(first, flags);
        case 'publish': return publish(first, flags, env);
        case 'comments': return postPendingComments(env);
        case 'stats': return collectStats(env);
        default:
            throw new Error(USAGE);
    }
}

if (require.main === module) {
    main(process.argv.slice(2))
        .then((result) => {
            if (result && typeof result.message === 'string' && result.characters !== undefined) {
                const { message, ...meta } = result;
                console.log(JSON.stringify(meta, null, 2));
                console.log(`\n----- BÀI ĐĂNG -----\n${message}\n--------------------`);
            } else {
                console.log(JSON.stringify(result, null, 2));
            }
        })
        .catch((error) => {
            console.error(error.message);
            process.exit(1);
        });
}

module.exports = {
    formatPrice, formatDate, isFresh, pickEditions, releaseLine, buildMessage, pickImages, hookLine, creditLine,
    roundupWindow, roundupItems, buildRoundup, lintMessage, nearbyPosts, followerChange,
    serializeDraft, parseDraft, validateDraft, parseEnv, parseSchedule, graphClient, publish, setup, postPendingComments, collectStats,
    MEMO_PLACEHOLDER, BODY_PLACEHOLDER, FOOTER_TEXT, DRAFT_DIR, LOG_FILE, STATS_FILE
};
