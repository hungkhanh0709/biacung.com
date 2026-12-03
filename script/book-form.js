// Drive the existing /book-input.html form with Playwright (installed Google Chrome) for the draft in data/_raw/.
// Saving happens only by clicking the form's own save buttons; every non-GET request is blocked until that click.
// Used by /book-intake, /book-batch-input and (through book-queue-browser.js) /book-queue.
const fs = require('fs');
const path = require('path');
const { isDeepStrictEqual } = require('util');
const intake = require('./book-intake');

const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'data/_raw');
const STEPS = path.join(ROOT, '.claude/skills/book-queue/chrome');
const DEFAULT_ORIGIN = 'http://127.0.0.1:3000';
const OUTPUTS = { detail: 'book-detail-output', index: 'book-index-output', authors: 'authors-output', series: 'series-output' };
// Nút lưu riêng của form và endpoint chính nút đó gọi.
const BUTTONS = {
    detail: ['download-book-detail', 'book-detail-review'],
    index: ['download-book-index', 'book-index-review'],
    authors: ['download-authors', 'author-review'],
    series: ['download-series', 'series-review']
};
const USAGE = 'Dùng: preview [--fill file.js] [--show index,detail,authors,series] | save [--fill file.js] [--only detail,index,authors,series]'
    + ' | verify [--edition id,..] [--cleanup]  (thêm --origin <url>, --headed)';

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
// Mỗi file là một biểu thức hàm: phải tự gọi, Playwright không gọi hộ khi truyền chuỗi.
const callable = (file) => `(${fs.readFileSync(file, 'utf8').trim().replace(/;$/, '')}\n)()`;
const step = (name) => callable(path.join(STEPS, `${name}.js`));
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function diffValues(draft, other, label = 'preview') {
    const out = {};
    const walk = (a, b, at) => {
        if (isDeepStrictEqual(a, b)) return;
        if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) {
            for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[key], b[key], `${at}.${key}`);
        } else if (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x) => x && typeof x === 'object')) {
            a.forEach((x, i) => walk(x, b[i], `${at}[${x.id || i}]`));
        } else out[at.slice(1)] = { draft: a ?? null, [label]: b ?? null };
    };
    walk(draft, other, '');
    return out;
}

// Cùng quy tắc với `book-intake cleanup`: edition mới hoặc khác baseline là edition phải xác minh.
function changedEditionIds(baseline, saved) {
    const changed = saved.editions.filter((edition) => {
        const previous = baseline?.editions.find((entry) => entry.id === edition.id);
        return !previous || !isDeepStrictEqual(previous, edition);
    });
    return (changed.length ? changed : saved.editions.slice(0, 1)).map((edition) => edition.id);
}

function parseKeys(value, allowed) {
    const keys = String(value || '').split(',').map((key) => key.trim()).filter(Boolean);
    const unknown = keys.filter((key) => !allowed[key]);
    if (unknown.length) throw new Error(`Không hỗ trợ "${unknown.join(', ')}"; chọn trong ${Object.keys(allowed).join(', ')}.`);
    return keys;
}

function dataSnapshot(dir = path.join(ROOT, 'data'), out = new Map()) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (file === RAW) continue;
        if (entry.isDirectory()) dataSnapshot(file, out);
        else out.set(path.relative(ROOT, file), fs.readFileSync(file, 'utf8'));
    }
    return out;
}

function readDraft() {
    const file = path.join(RAW, 'book.json');
    if (!fs.existsSync(file)) throw new Error('Chưa có data/_raw/book.json; lập nháp trước.');
    return read(file);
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

// task nhận { page, problems, allowWrites }: request ghi bị chặn cho tới khi gọi allowWrites().
async function withPage({ headed }, task) {
    let chromium;
    try { ({ chromium } = require('playwright-core')); }
    catch { throw new Error('Thiếu playwright-core; chạy `npm install`.'); }
    const browser = await chromium.launch({ channel: 'chrome', headless: !headed });
    try {
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
        const problems = [];
        let writable = false;
        page.on('pageerror', (error) => problems.push(error.message));
        page.on('dialog', (dialog) => { problems.push(`dialog: ${dialog.message()}`); dialog.dismiss(); });
        await page.route('**/*', (route) => {
            const request = route.request();
            if (writable || ['GET', 'HEAD', 'OPTIONS'].includes(request.method())) return route.continue();
            problems.push(`Đã chặn ${request.method()} ${request.url()} trước bước lưu.`);
            return route.abort();
        });
        return await task({ page, problems, allowWrites: () => { writable = true; } });
    } finally { await browser.close(); }
}

// Lookup sách đã có chạy trễ có thể nạp đè form; chờ lắng rồi mới tin preview.
async function settle(page) {
    const output = () => page.locator(`#${OUTPUTS.detail}`).textContent();
    const before = await output();
    await pause(1000);
    await page.waitForLoadState('networkidle');
    if (await output() !== before) throw new Error('Preview của form đổi sau khi nạp; chạy lại với --headed để xem.');
}

const readOutput = async (page, key) => JSON.parse(await page.locator(`#${OUTPUTS[key]}`).textContent());

// Nạp data/_raw/book.json vào form; `fill` là file chứa một hàm chạy trong trang để chỉnh thêm control.
async function openForm(page, origin, draft, { fill } = {}) {
    await page.goto(`${origin}/book-input.html`, { waitUntil: 'networkidle' });
    await page.evaluate(step('form-load'));
    await settle(page);
    let filled;
    if (fill) {
        filled = await page.evaluate(callable(path.resolve(fill)));
        await page.evaluate(() => renderOutputs());
        await settle(page);
    }
    const preview = await readOutput(page, 'detail');
    const index = await readOutput(page, 'index');
    const entry = [index].flat().find((e) => String(e.detail).endsWith(`/${preview.id}.json`));
    return {
        book_id: preview.id, editions: preview.editions.length, ids: preview.editions.map((e) => e.id),
        diff: diffValues(draft, preview), index_entry: entry, ...(filled === undefined ? {} : { filled })
    };
}

// Bấm nút lưu của form; `only` rỗng nghĩa là "Lưu tất cả".
async function clickSave(page, only = []) {
    if (!only.length) {
        const status = await page.evaluate(step('form-save'));
        return { ok: status.startsWith('Đã cập nhật file cho '), status };
    }
    const results = [];
    for (const key of only) {
        const [id, endpoint] = BUTTONS[key];
        const button = page.locator(`#${id}`);
        const [response] = await Promise.all([
            page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith(`/api/books/save/${endpoint}`), { timeout: 15000 }),
            // Nút nằm trong phần xem trước có thể đang gập: gọi click trên chính phần tử.
            button.evaluate((el) => el.click())
        ]);
        results.push(`${key}: HTTP ${response.status()}`);
        if (!response.ok()) return { ok: false, status: results.join('; ') };
        // Chờ form đọc lại index và mở khóa nút trước khi bấm nút kế tiếp.
        await page.waitForFunction((buttonId) => !document.getElementById(buttonId).disabled, id);
    }
    return { ok: true, status: results.join('; ') };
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

// Kiểm detail các edition mới/thay đổi và chỉ ghi verification.json khi tất cả đạt.
async function verifyDetail(page, problems, origin, bookId, extraIds = []) {
    const evidenceFile = path.join(RAW, 'evidence.json');
    const evidence = fs.existsSync(evidenceFile) ? read(evidenceFile) : {};
    const baseline = evidence.scope?.baseline ? read(path.join(ROOT, evidence.scope.baseline)) : null;
    const saved = read(path.join(ROOT, `data/book/${bookId}.json`));
    const editionIds = [...new Set([...changedEditionIds(baseline, saved), ...extraIds])];
    const checks = [];
    for (const id of editionIds) checks.push(await checkDetail(page, origin, bookId, id));
    if (checks.some((c) => c.missing.length || !c.images_ok) || problems.length) return { ok: false, edition_ids: editionIds, checks };
    fs.writeFileSync(path.join(RAW, 'verification.json'), JSON.stringify({
        checked_at: checks.at(-1).checked_at,
        detail: {
            url: checks[0].url, metadata_matches: true, images_load: true, edition_ids: editionIds,
            note: 'Kiểm tự động bằng Playwright trên trang detail: đủ metadata, ảnh tải được.'
        }
    }, null, 2) + '\n');
    return { ok: true, edition_ids: editionIds, checks };
}

async function main(args) {
    const [command, ...rest] = args;
    const opt = (name) => { const i = rest.indexOf(name); return i < 0 ? undefined : rest[i + 1]; };
    if (!['preview', 'save', 'verify'].includes(command)) throw new Error(USAGE);
    for (const name of ['--fill', '--show', '--only', '--edition', '--origin']) {
        if (rest.includes(name) && !opt(name)) throw new Error(`${name} thiếu giá trị.`);
    }
    const show = parseKeys(opt('--show'), OUTPUTS);
    const only = parseKeys(opt('--only'), BUTTONS);
    const origin = (opt('--origin') || DEFAULT_ORIGIN).replace(/\/$/, '');
    const fill = opt('--fill');
    const draft = readDraft();
    await checkServer(origin, draft);

    return withPage({ headed: rest.includes('--headed') }, async ({ page, problems, allowWrites }) => {
        const withProblems = (result) => (problems.length ? { ...result, ok: false, problems } : result);
        if (command === 'verify') {
            const extra = (opt('--edition') || '').split(',').filter(Boolean);
            const result = await verifyDetail(page, problems, origin, draft.id, extra);
            if (result.ok && rest.includes('--cleanup')) {
                intake.cleanup(ROOT);
                result.cleaned = true;
            }
            return withProblems(result);
        }

        const preview = await openForm(page, origin, draft, { fill });
        const outputs = {};
        for (const key of show) outputs[key] = await readOutput(page, key);
        const matches = !Object.keys(preview.diff).length;
        if (command === 'preview') return withProblems({ ok: matches, ...preview, ...outputs });
        if (!matches || problems.length) return withProblems({ ok: false, stage: 'preview', saved: false, ...preview });

        const before = dataSnapshot();
        allowWrites();
        const clicked = await clickSave(page, only);
        const after = dataSnapshot();
        const written = [...after.keys()].filter((file) => after.get(file) !== before.get(file));
        const report = { book_id: draft.id, status: clicked.status, written, ...outputs };
        if (!clicked.ok) return withProblems({ ok: false, stage: 'save', ...report });
        // Lưu riêng index/author/series không đụng file sách nên không đối chiếu detail.
        if (only.length && !only.includes('detail')) return withProblems({ ok: true, ...report });
        const diff = diffValues(draft, read(path.join(ROOT, `data/book/${draft.id}.json`)), 'saved');
        return withProblems(Object.keys(diff).length ? { ok: false, stage: 'compare', ...report, diff } : { ok: true, ...report, equal: true });
    });
}

if (require.main === module) {
    main(process.argv.slice(2))
        .then((result) => { console.log(JSON.stringify(result, null, 2)); if (!result.ok) process.exitCode = 1; })
        .catch((error) => { console.error(error.message); process.exitCode = 1; });
}
module.exports = {
    changedEditionIds, diffValues, parseKeys, callable, dataSnapshot, readDraft, checkServer, withPage, openForm, clickSave, verifyDetail,
    OUTPUTS, BUTTONS, DEFAULT_ORIGIN
};
