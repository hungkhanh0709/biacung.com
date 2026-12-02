// Browser step of /book-queue: drive the existing /book-input.html form with Playwright (installed Google Chrome).
// Saving still happens only through the form's "Lưu tất cả" button; this file never writes data/book/* or indexes.
// The page-side code is shared with ../.claude/skills/book-queue/chrome/*.js.
const fs = require('fs');
const path = require('path');
const { isDeepStrictEqual } = require('util');
const queue = require('./book-queue');
const intake = require('./book-intake');

const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'data/_raw');
const STEPS = path.join(ROOT, '.claude/skills/book-queue/chrome');
const DEFAULT_ORIGIN = 'http://127.0.0.1:3000';
const USAGE = 'Dùng: preview | save <stt> [--memo ".."] [--list tên]  (thêm --origin <url>, --headed)';

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
// Mỗi file là một biểu thức hàm: phải tự gọi, Playwright không gọi hộ khi truyền chuỗi.
const step = (name) => `(${fs.readFileSync(path.join(STEPS, `${name}.js`), 'utf8')}\n)()`;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Cùng quy tắc với `book-intake cleanup`: edition mới hoặc khác baseline là edition phải xác minh.
function changedEditionIds(baseline, saved) {
    const changed = saved.editions.filter((edition) => {
        const previous = baseline?.editions.find((entry) => entry.id === edition.id);
        return !previous || !isDeepStrictEqual(previous, edition);
    });
    return (changed.length ? changed : saved.editions.slice(0, 1)).map((edition) => edition.id);
}

// Edition ghi vào checklist sạch: giữ edition prepare đã chọn nếu nó thuộc lượt này.
const checklistEditionId = (queued, changed) => (changed.includes(queued) ? queued : changed[0]);

function dataSnapshot(dir = path.join(ROOT, 'data'), out = new Map()) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (file === RAW) continue;
        if (entry.isDirectory()) dataSnapshot(file, out);
        else out.set(path.relative(ROOT, file), fs.readFileSync(file, 'utf8'));
    }
    return out;
}

async function checkServer(origin, draft) {
    const get = async (url) => {
        const response = await fetch(`${origin}${url}`, { cache: 'no-store' }).catch(() => null);
        if (!response?.ok) throw new Error(`Không gọi được ${origin}${url}; chạy \`npm run book-input-server\` và dùng --origin đúng log.`);
        return response.json();
    };
    await get('/api/index-state');
    // Chặn trường hợp server đang phục vụ một bản repo khác.
    if (!isDeepStrictEqual(await get('/data/_raw/book.json'), draft)) {
        throw new Error(`${origin} không phục vụ data/_raw/book.json của repo này.`);
    }
}

async function withPage({ headed }, task) {
    let chromium;
    try { ({ chromium } = require('playwright-core')); }
    catch { throw new Error('Thiếu playwright-core; chạy `npm install`.'); }
    const browser = await chromium.launch({ channel: 'chrome', headless: !headed });
    try {
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
        const problems = [];
        page.on('pageerror', (error) => problems.push(error.message));
        page.on('dialog', (dialog) => { problems.push(`dialog: ${dialog.message()}`); dialog.dismiss(); });
        return await task(page, problems);
    } finally { await browser.close(); }
}

async function loadForm(page, origin) {
    await page.goto(`${origin}/book-input.html`, { waitUntil: 'networkidle' });
    const preview = await page.evaluate(step('form-load'));
    // Lookup sách đã có chạy trễ có thể nạp đè form; chờ lắng rồi mới tin kết quả.
    const output = () => page.locator('#book-detail-output').textContent();
    const before = await output();
    await pause(1000);
    await page.waitForLoadState('networkidle');
    if (await output() !== before) throw new Error('Preview của form đổi sau khi nạp; chạy lại với --headed để xem.');
    return preview;
}

async function checkDetail(page, origin, bookId, editionId) {
    await page.goto(`${origin}/detail?id=${bookId}&edition=${editionId}`, { waitUntil: 'networkidle' });
    let result;
    for (let attempt = 0; attempt < 10; attempt += 1) {
        result = await page.evaluate(step('detail-check'));
        if (!result.missing.length && result.images_ok) break;
        await pause(500);
    }
    return result;
}

async function save(page, problems, { origin, list, item, draft, memo }) {
    const preview = await loadForm(page, origin);
    if (Object.keys(preview.diff).length) return { ok: false, stage: 'preview', saved: false, ...preview };
    if (problems.length) return { ok: false, stage: 'preview', saved: false, problems };

    const before = dataSnapshot();
    const status = await page.evaluate(step('form-save'));
    const after = dataSnapshot();
    const written = [...after.keys()].filter((file) => after.get(file) !== before.get(file));
    const report = { book_id: draft.id, status, written };
    if (!status.startsWith('Đã cập nhật file cho ')) return { ok: false, stage: 'save', ...report, problems };

    const compared = queue.compareSaved();
    if (!compared.equal) return { ok: false, stage: 'compare', ...report, diff: compared.diff };

    const evidence = read(path.join(RAW, 'evidence.json'));
    const baseline = evidence.scope?.baseline ? read(path.join(ROOT, evidence.scope.baseline)) : null;
    const editionIds = changedEditionIds(baseline, read(path.join(ROOT, `data/book/${draft.id}.json`)));
    const checks = [];
    for (const id of editionIds) checks.push(await checkDetail(page, origin, draft.id, id));
    const failed = checks.filter((c) => c.missing.length || !c.images_ok);
    if (failed.length || problems.length) return { ok: false, stage: 'detail', ...report, checks, problems };

    fs.writeFileSync(path.join(RAW, 'verification.json'), JSON.stringify({
        checked_at: checks.at(-1).checked_at,
        detail: {
            url: checks[0].url, metadata_matches: true, images_load: true, edition_ids: editionIds,
            note: 'Kiểm tự động bằng Playwright trên trang detail: đủ metadata, ảnh tải được.'
        }
    }, null, 2) + '\n');
    intake.cleanup(ROOT);

    const editionId = checklistEditionId(item.edition_id, editionIds);
    queue.linkItem(list, item.stt, { book_id: draft.id, edition_id: editionId });
    const finished = queue.done(list, item.stt, { memo });
    return {
        ok: true, ...report, equal: true, edition_ids: editionIds, release_shown: checks.map((c) => c.release_shown),
        detail_url: checks[0].url, index_entry: preview.index_entry, cleaned: true,
        stt: finished.stt, clean_row: finished.clean_row, remaining: finished.remaining
    };
}

async function main(args) {
    const [command, ...rest] = args;
    const opt = (name) => { const i = rest.indexOf(name); return i < 0 ? undefined : rest[i + 1]; };
    if (!['preview', 'save'].includes(command)) throw new Error(USAGE);
    const origin = (opt('--origin') || DEFAULT_ORIGIN).replace(/\/$/, '');
    const draftFile = path.join(RAW, 'book.json');
    if (!fs.existsSync(draftFile)) throw new Error('Chưa có data/_raw/book.json; chạy prepare trước.');
    const draft = read(draftFile);

    let item;
    const list = opt('--list');
    if (command === 'save') {
        if (!/^\d+$/.test(rest[0] || '')) throw new Error(USAGE);
        item = queue.findItem(queue.loadQueue(list).queue, rest[0]);
        // STT phải đúng là tựa đang nằm trong data/_raw/, nếu không `done` sẽ gỡ nhầm dòng.
        const webFile = path.join(RAW, 'web.json');
        if (!fs.existsSync(webFile) || read(webFile).url !== item.url) {
            throw new Error(`data/_raw/ không phải lượt của STT ${item.stt} (web.json không khớp).`);
        }
    }
    await checkServer(origin, draft);
    return withPage({ headed: rest.includes('--headed') }, async (page, problems) => {
        if (command === 'save') return save(page, problems, { origin, list, item, draft, memo: opt('--memo') });
        const preview = await loadForm(page, origin);
        return { ok: !Object.keys(preview.diff).length && !problems.length, ...preview, ...(problems.length ? { problems } : {}) };
    });
}

if (require.main === module) {
    main(process.argv.slice(2))
        .then((result) => { console.log(JSON.stringify(result, null, 2)); if (!result.ok) process.exitCode = 1; })
        .catch((error) => { console.error(error.message); process.exitCode = 1; });
}
module.exports = { changedEditionIds, checklistEditionId };
