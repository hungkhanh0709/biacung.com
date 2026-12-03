// Prepares a draft that moves one book's external (legacy) images to local assets.
// Writes only to data/_raw/; images are imported by book-images.py, book data is saved through the form (book-form.js).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const RAW = 'data/_raw';
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:jpg|png|webp|avif)$/;
const MAX_BYTES = 20 * 1024 * 1024;
const EXTENSIONS = { JPEG: 'jpg', PNG: 'png', WEBP: 'webp', AVIF: 'avif' };

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
const isExternal = (value) => typeof value === 'string' && /^https?:\/\//i.test(value.trim());

function detectCodec(buffer) {
    if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'JPEG';
    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'PNG';
    if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') return 'WEBP';
    if (buffer.toString('latin1', 4, 8) === 'ftyp' && /^avi[fs]$/.test(buffer.toString('latin1', 8, 12))) return 'AVIF';
    return '';
}

// Same as the form's normalizeSizeValue (script/book-input.js): the form always normalizes size_cm
// when loading and saving, so the draft must follow the same rule or the preview will not match.
function formSize(value) {
    const normalized = (value == null ? '' : String(value)).trim();
    return normalized ? normalized.replace(/\s*[x×]\s*/gi, ' x ').replace(/\s+/g, ' ').trim() : '';
}

function applyFormConventions(book) {
    return {
        ...book,
        editions: book.editions.map((edition) => (typeof edition.size_cm === 'string' && edition.size_cm
            ? { ...edition, size_cm: formSize(edition.size_cm) } : edition))
    };
}

// Each external URL in order of appearance: per edition, thumbnail first, then gallery.
function collectExternalImages(book) {
    const byUrl = new Map();
    (book.editions || []).forEach((edition) => {
        const slots = [
            { role: 'thumbnail', url: edition.thumbnail, index: -1 },
            ...(Array.isArray(edition.gellery_imgs) ? edition.gellery_imgs : []).map((url, index) => ({ role: 'gallery', url, index }))
        ];
        for (const slot of slots) {
            if (!isExternal(slot.url)) continue;
            const entry = byUrl.get(slot.url) || { url: slot.url, first: { edition_id: edition.id, role: slot.role, index: slot.index }, edition_ids: [] };
            if (!entry.edition_ids.includes(edition.id)) entry.edition_ids.push(edition.id);
            byUrl.set(slot.url, entry);
        }
    });
    return [...byUrl.values()];
}

function editionSuffix(bookId, editionId) {
    const suffix = editionId.startsWith(`${bookId}-`) ? editionId.slice(bookId.length + 1) : editionId;
    return SLUG.test(suffix) ? suffix : 'edition';
}

function defaultName(bookId, item, codec) {
    const suffix = editionSuffix(bookId, item.first.edition_id);
    const role = item.first.role === 'thumbnail' ? 'cover' : `anh-${item.first.index + 1}`;
    return `${suffix}-${role}.${EXTENSIONS[codec]}`;
}

function uniqueName(name, taken, assetDir) {
    const ext = path.extname(name);
    const stem = name.slice(0, -ext.length);
    let candidate = name;
    for (let n = 2; taken.has(candidate) || fs.existsSync(path.join(assetDir, candidate)); n += 1) candidate = `${stem}-${n}${ext}`;
    taken.add(candidate);
    return candidate;
}

function replaceUrls(book, replacements) {
    const swap = (value) => (replacements.has(value) ? replacements.get(value) : value);
    return {
        ...book,
        editions: (book.editions || []).map((edition) => ({
            ...edition,
            thumbnail: swap(edition.thumbnail),
            ...(Array.isArray(edition.gellery_imgs) ? { gellery_imgs: edition.gellery_imgs.map(swap) } : {})
        }))
    };
}

// After merging byte-identical URLs, one edition may list the same local URL twice in its gallery.
function dedupeGalleries(book, urls) {
    return {
        ...book,
        editions: book.editions.map((edition) => {
            if (!Array.isArray(edition.gellery_imgs)) return edition;
            const seen = new Set();
            return {
                ...edition,
                gellery_imgs: edition.gellery_imgs.filter((url) => {
                    if (!urls.has(url)) return true;
                    if (seen.has(url)) return false;
                    seen.add(url);
                    return true;
                })
            };
        })
    };
}

function listBooks(root = ROOT) {
    const dir = path.join(root, 'data/book');
    const books = fs.readdirSync(dir).filter((name) => name.endsWith('.json')).sort().map((name) => {
        const book = read(path.join(dir, name));
        return { book_id: book.id, images: collectExternalImages(book).length };
    }).filter((entry) => entry.images);
    return { books: books.length, images: books.reduce((sum, entry) => sum + entry.images, 0), items: books };
}

async function download(url, cacheDir) {
    const cacheFile = cacheDir && path.join(cacheDir, crypto.createHash('sha1').update(url).digest('hex'));
    if (cacheFile && fs.existsSync(cacheFile)) return fs.readFileSync(cacheFile);
    const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`Tải ảnh lỗi ${response.status}: ${url}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    if (!buffer.length || buffer.length > MAX_BYTES) throw new Error(`Dung lượng ảnh không hợp lệ (${buffer.length} bytes): ${url}`);
    if (cacheFile) {
        fs.mkdirSync(cacheDir, { recursive: true });
        fs.writeFileSync(cacheFile, buffer);
    }
    return buffer;
}

async function prepare(root, bookId, { cacheDir, mergeIdentical = false } = {}) {
    if (!SLUG.test(bookId || '')) throw new Error('Book ID không hợp lệ.');
    const raw = path.join(root, RAW);
    const leftovers = fs.readdirSync(raw).filter((name) => name !== '.gitkeep');
    if (leftovers.length) throw new Error(`data/_raw/ đang có nháp khác: ${leftovers.join(', ')}`);
    const book = read(path.join(root, 'data/book', `${bookId}.json`));
    if (book.id !== bookId) throw new Error('ID trong file sách không khớp.');
    const items = collectExternalImages(book);
    if (!items.length) throw new Error(`${bookId} không còn ảnh ngoài.`);

    const assetDir = path.join(root, 'assets/img/books', bookId);
    const taken = new Set();
    const prepared = [];
    for (const item of items) {
        const buffer = await download(item.url, cacheDir);
        const codec = detectCodec(buffer);
        if (!codec) throw new Error(`Không phải ảnh JPEG/PNG/WebP/AVIF: ${item.url}`);
        const name = uniqueName(defaultName(bookId, item, codec), taken, assetDir);
        const source = `source-${prepared.length + 1}.${EXTENSIONS[codec]}`;
        prepared.push({ ...item, buffer, codec, name, source, sha256: sha256(buffer) });
    }
    // Two URLs with byte-identical images are an old input error: merge them only when asked (--merge-identical).
    const byHash = new Map();
    const merged = [];
    for (const item of prepared) {
        const first = byHash.get(item.sha256);
        if (!first) { byHash.set(item.sha256, item); continue; }
        if (!mergeIdentical) throw new Error(`Hai URL cùng một ảnh, cần người dùng quyết định: ${first.url} | ${item.url}`);
        first.edition_ids = [...new Set([...first.edition_ids, ...item.edition_ids])];
        merged.push({ url: item.url, same_as: first.url });
    }
    const unique = prepared.filter((item) => byHash.get(item.sha256) === item);
    unique.forEach((item, index) => { item.source = `source-${index + 1}.${EXTENSIONS[item.codec]}`; });
    const localUrl = (item) => `/assets/img/books/${bookId}/${item.name}`;
    const replacements = new Map(prepared.map((item) => [item.url, localUrl(byHash.get(item.sha256))]));

    for (const item of unique) fs.writeFileSync(path.join(raw, item.source), item.buffer);
    write(path.join(raw, 'baseline-book.json'), book);
    const mergedLocal = new Set(merged.map((entry) => replacements.get(entry.url)));
    write(path.join(raw, 'book.json'), applyFormConventions(dedupeGalleries(replaceUrls(book, replacements), mergedLocal)));
    write(path.join(raw, 'image-plan.json'), {
        book_id: bookId,
        images: unique.map((item) => ({
            source: item.source, name: item.name, edition_id: item.first.edition_id, role: item.first.role,
            reason: `Chuyển ảnh ngoài về local (cùng ảnh đang hiển thị): ${item.url}`
        }))
    });
    write(path.join(raw, 'evidence.json'), {
        fields: {}, searches: [], conflicts: [], image_reviews: [], images: [],
        scope: { baseline: `${RAW}/baseline-book.json`, task: 'localize-external-images' },
        localize: unique.map((item) => ({
            url: item.url, source: item.source, sha256: item.sha256, codec: item.codec, name: item.name,
            role: item.first.role, edition_ids: item.edition_ids
        })),
        ...(merged.length ? { merged_identical: merged } : {})
    });
    return {
        book_id: bookId,
        title: book.title,
        merged_identical: merged,
        images: unique.map((item) => ({
            source: item.source, absolute_path: path.join(raw, item.source), name: item.name,
            role: item.first.role, edition_ids: item.edition_ids, bytes: item.buffer.length, url: item.url
        }))
    };
}

// reviews: { "<source>": { observations, name? } } — write this only after opening and checking each source image.
function review(root, reviews, { now = new Date() } = {}) {
    const raw = path.join(root, RAW);
    const evidence = read(path.join(raw, 'evidence.json'));
    const plan = read(path.join(raw, 'image-plan.json'));
    let book = read(path.join(raw, 'book.json'));
    if (evidence.scope?.task !== 'localize-external-images' || !Array.isArray(evidence.localize)) {
        throw new Error('Nháp hiện tại không phải lượt chuyển ảnh ngoài.');
    }
    const missing = evidence.localize.filter((item) => !String(reviews?.[item.source]?.observations || '').trim());
    if (missing.length) throw new Error(`Chưa có observations cho: ${missing.map((item) => item.source).join(', ')}`);

    const renames = new Map();
    const taken = new Set(plan.images.map((entry) => entry.name));
    for (const item of evidence.localize) {
        const wanted = reviews[item.source].name;
        if (!wanted || wanted === item.name) continue;
        if (!NAME.test(wanted) || path.extname(wanted) !== path.extname(item.name)) {
            throw new Error(`Tên mới phải kebab-case và giữ đuôi ${path.extname(item.name)}: ${wanted}`);
        }
        taken.delete(item.name);
        if (taken.has(wanted) || fs.existsSync(path.join(root, 'assets/img/books', book.id, wanted))) throw new Error(`Tên đã được dùng: ${wanted}`);
        taken.add(wanted);
        renames.set(`/assets/img/books/${book.id}/${item.name}`, `/assets/img/books/${book.id}/${wanted}`);
        plan.images.find((entry) => entry.source === item.source).name = wanted;
        item.name = wanted;
    }
    if (renames.size) book = replaceUrls(book, renames);

    const reviewedAt = now.toISOString();
    evidence.image_reviews = evidence.localize.map((item) => ({
        source: item.source,
        sha256: item.sha256,
        reviewed_at: reviewedAt,
        observations: String(reviews[item.source].observations).trim(),
        extracted_fields: [],
        reason: `Chuyển ảnh ngoài về local, giữ đúng ảnh đang dùng: ${item.url}`,
        decision: 'website',
        edition_ids: item.edition_ids
    }));
    write(path.join(raw, 'book.json'), book);
    write(path.join(raw, 'image-plan.json'), plan);
    write(path.join(raw, 'evidence.json'), evidence);
    return { book_id: book.id, reviewed: evidence.image_reviews.length, renamed: [...renames.values()] };
}

async function main(args) {
    const [command, ...rest] = args;
    const opt = (name) => { const i = rest.indexOf(name); return i < 0 ? undefined : rest[i + 1]; };
    if (command === 'list') return listBooks();
    if (command === 'prepare') return prepare(ROOT, rest[0], { cacheDir: opt('--cache'), mergeIdentical: rest.includes('--merge-identical') });
    if (command === 'review') return review(ROOT, read(path.resolve(rest[0])));
    throw new Error('Dùng: list | prepare <bookId> [--cache <dir>] [--merge-identical] | review <reviews.json>');
}

if (require.main === module) {
    main(process.argv.slice(2))
        .then((result) => console.log(JSON.stringify(result, null, 2)))
        .catch((error) => { console.error(error.message); process.exitCode = 1; });
}

module.exports = { applyFormConventions, collectExternalImages, dedupeGalleries, formSize, defaultName, detectCodec, replaceUrls, listBooks, prepare, review };
