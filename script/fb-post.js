#!/usr/bin/env node
// Draft and publish Facebook fanpage posts for new book releases.
// Usage: node script/fb-post.js setup | check | pending [n] | draft <bookId> [--edition id,id|all]
//        | preview <bookId> | publish <bookId> [--at "YYYY-MM-DD HH:mm"] [--dry-run] [--force] | comments
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITE_URL = 'https://biacung.com';
const DRAFT_DIR = 'data/_fb-post';
const LOG_FILE = 'data/fb-post-log.json';
const ENV_FILE = '.env';
const MEMO_PLACEHOLDER = '[MEMO]';
const RECENT_DAYS = 45;
const MAX_IMAGES = 10;
const TZ_OFFSET = '+07:00';
const DEFAULT_GRAPH_VERSION = 'v24.0';
// Posting needs pages_manage_posts; the link comment needs pages_manage_engagement.
const REQUIRED_SCOPES = ['pages_manage_posts', 'pages_manage_engagement'];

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
    if (edition.print_run) run.push(`${edition.print_run} bản`);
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

function buildMessage(book, editions, today = todayVN()) {
    const title = text(book.title);
    const parts = [];
    // Title and original title share one line: "📚 TITLE - Original".
    const original = text(book.title_original);
    const showOriginal = original && original.toLowerCase() !== title.toLowerCase();
    const head = [`📚 ${title.toLocaleUpperCase('vi-VN')}${showOriginal ? ` - ${original}` : ''}`];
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
    parts.push('=====\nℹ️ Bìa Cứng chỉ tổng hợp thông tin phát hành, không có sách để pass.');
    return parts.join('\n\n');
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

function draftPath(bookId) {
    return path.join(DRAFT_DIR, `${bookId}.md`);
}

function serializeDraft(draft) {
    return [
        '---',
        `book: ${draft.book}`,
        `editions: ${draft.editions.join(', ')}`,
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
    const draft = { book: '', editions: [], images: [], comment: '', message: match[2].trim() };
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
        if (key === 'book') draft.book = pair[2].trim();
        if (key === 'editions') draft.editions = pair[2].split(',').map(text).filter(Boolean);
        if (key === 'comment') draft.comment = pair[2].trim();
    });
    return draft;
}

function readDraft(bookId) {
    const file = draftPath(bookId);
    if (!fs.existsSync(abs(file))) throw new Error(`Chưa có nháp ${file}. Chạy: node script/fb-post.js draft ${bookId}`);
    const draft = parseDraft(fs.readFileSync(abs(file), 'utf8'));
    if (draft.book !== bookId) throw new Error(`Nháp ${file} ghi book: ${draft.book}, không khớp ${bookId}`);
    return draft;
}

function validateDraft(draft) {
    const problems = [];
    if (!draft.message) problems.push('Nội dung bài trống.');
    if (draft.message.includes(MEMO_PLACEHOLDER)) problems.push(`Chưa viết memo (còn ${MEMO_PLACEHOLDER}).`);
    if (!draft.images.length) problems.push('Không có ảnh nào.');
    if (draft.images.length > MAX_IMAGES) problems.push(`Quá ${MAX_IMAGES} ảnh.`);
    draft.images.forEach((img) => {
        if (!fs.existsSync(abs(img))) problems.push(`Không thấy file ảnh: ${img}`);
    });
    return problems;
}

// ---------- post log ----------

function readLog() {
    return readJson(LOG_FILE, []);
}

function postedEditionIds(log) {
    return new Set(log.flatMap((entry) => entry.editions || []));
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
    const missing = ['FB_APP_ID', 'FB_APP_SECRET', 'FB_USER_TOKEN'].filter((key) => !env[key]);
    if (missing.length) throw new Error(`Thiếu ${missing.join(', ')} trong .env (xem references/setup.md).`);
    const graph = graphClient(env, fetchImpl);
    const longLived = await graph.call('GET', 'oauth/access_token', {
        grant_type: 'fb_exchange_token',
        client_id: env.FB_APP_ID,
        client_secret: env.FB_APP_SECRET,
        fb_exchange_token: env.FB_USER_TOKEN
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

async function publish(bookId, flags, env, fetchImpl, now = new Date()) {
    const draft = readDraft(bookId);
    const problems = validateDraft(draft);
    if (problems.length) throw new Error(`Nháp chưa sẵn sàng:\n- ${problems.join('\n- ')}`);
    const log = readLog();
    const posted = postedEditionIds(log);
    const already = draft.editions.filter((id) => posted.has(id));
    if (already.length && !flags.force) {
        throw new Error(`Đã đăng trước đó: ${already.join(', ')}. Thêm --force nếu muốn đăng lại.`);
    }
    // Edition ids include price/year and may change after a book is updated, so also guard per book.
    const previous = log.filter((entry) => entry.book_id === bookId);
    if (previous.length && !flags.force) {
        const when = previous.map((entry) => `${entry.created_at.slice(0, 10)} ${entry.permalink || entry.post_id}`).join('; ');
        throw new Error(`Tựa này đã đăng: ${when}. Nếu đây là edition/tin mới, xác nhận với người dùng rồi thêm --force.`);
    }
    const scheduled = flags.at ? parseSchedule(flags.at, now) : null;
    if (flags.dryRun) {
        return { dry_run: true, book: bookId, scheduled_for: scheduled ? new Date(scheduled * 1000).toISOString() : null, images: draft.images, comment: draft.comment, message: draft.message };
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
        book_id: bookId,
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
    fs.writeFileSync(abs(LOG_FILE), `${JSON.stringify(log, null, 2)}\n`);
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
            still.push({ book_id: entry.book_id, reason: `hẹn đăng lúc ${entry.scheduled_for}` });
            continue;
        }
        const info = await graph.call('GET', entry.post_id, { fields: 'is_published,permalink_url', access_token: token }).catch((error) => ({ error }));
        if (info.error || info.is_published === false) {
            still.push({ book_id: entry.book_id, reason: info.error ? info.error.message : 'bài chưa lên' });
            continue;
        }
        if (info.permalink_url) entry.permalink = info.permalink_url;
        const result = await addComment(graph, token, entry.post_id, entry.comment_pending);
        if (result.comment_id) {
            delete entry.comment_pending;
            delete entry.comment_error;
            entry.comment_id = result.comment_id;
            done.push({ book_id: entry.book_id, comment_id: result.comment_id, permalink: entry.permalink });
        } else {
            entry.comment_error = result.comment_error;
            still.push({ book_id: entry.book_id, reason: result.comment_error });
        }
    }
    fs.writeFileSync(abs(LOG_FILE), `${JSON.stringify(log, null, 2)}\n`);
    return { done, waiting: still };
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

function createDraft(bookId, flags) {
    const book = loadBook(bookId);
    const editions = pickEditions(book, flags.edition);
    const file = draftPath(bookId);
    if (fs.existsSync(abs(file)) && !flags.force) {
        throw new Error(`Đã có nháp ${file}. Sửa trực tiếp, hoặc thêm --force để tạo lại.`);
    }
    const draft = {
        book: bookId,
        editions: editions.map((e) => e.id),
        images: pickImages(editions),
        comment: linkComment(bookId),
        message: buildMessage(book, editions)
    };
    fs.mkdirSync(abs(DRAFT_DIR), { recursive: true });
    fs.writeFileSync(abs(file), serializeDraft(draft));
    return { draft: file, absolute_path: abs(file), editions: draft.editions, images: draft.images.map((img) => ({ path: img, absolute_path: abs(img), exists: fs.existsSync(abs(img)) })) };
}

function preview(bookId) {
    const draft = readDraft(bookId);
    return { book: bookId, editions: draft.editions, images: draft.images, comment: draft.comment || '(không bình luận)', characters: draft.message.length, problems: validateDraft(draft), message: draft.message };
}

async function main(argv) {
    const [command, ...rest] = argv;
    const flags = parseFlags(rest);
    const [bookId] = flags.positional;
    const env = readEnv();
    switch (command) {
        case 'setup': return setup(env);
        case 'check': return check(env);
        case 'pending': return pendingBooks(Number(flags.positional[0]) || 10);
        case 'draft': return createDraft(bookId, flags);
        case 'preview': return preview(bookId);
        case 'publish': return publish(bookId, flags, env);
        case 'comments': return postPendingComments(env);
        default:
            throw new Error('Dùng: setup | check | pending [n] | draft <bookId> [--edition id,id|all] [--force] | preview <bookId> | publish <bookId> [--at "YYYY-MM-DD HH:mm"] [--dry-run] [--force] | comments');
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
    formatPrice, formatDate, isFresh, pickEditions, releaseLine, buildMessage, pickImages,
    serializeDraft, parseDraft, validateDraft, parseEnv, parseSchedule, graphClient, publish, setup, postPendingComments,
    MEMO_PLACEHOLDER, DRAFT_DIR, LOG_FILE
};
