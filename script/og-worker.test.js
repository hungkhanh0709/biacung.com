const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DETAIL_HTML = fs.readFileSync(path.join(ROOT, 'detail.html'), 'utf8');
const SERIES_HTML = fs.readFileSync(path.join(ROOT, 'series.html'), 'utf8');
const LOGO = 'https://biacung.com/assets/img/favicon/android-chrome-512x512.png';

function readBook(id) {
    return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/book', `${id}.json`), 'utf8'));
}

function readSeries(id) {
    return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/series', `${id}.json`), 'utf8'));
}

// Fake origin: serves detail.html, series.html and their JSON data, records every request.
function fakeOrigin({ books = {}, series = {}, pageStatus = 200, failJson = false } = {}) {
    const calls = [];
    const fetchImpl = async (input) => {
        const url = new URL(typeof input === 'string' ? input : input.url);
        calls.push(url.pathname + url.search);
        const bookMatch = url.pathname.match(/^\/data\/book\/([a-z0-9-]+)\.json$/);
        if (bookMatch) {
            if (failJson) throw new Error('network down');
            const book = books[bookMatch[1]];
            return book
                ? new Response(JSON.stringify(book), { headers: { 'Content-Type': 'application/json' } })
                : new Response('not found', { status: 404 });
        }
        const seriesMatch = url.pathname.match(/^\/data\/series\/([a-z0-9-]+)\.json$/);
        if (seriesMatch) {
            const entry = series[seriesMatch[1]];
            return entry
                ? new Response(JSON.stringify(entry), { headers: { 'Content-Type': 'application/json' } })
                : new Response('not found', { status: 404 });
        }
        if (/^\/(detail|series)(\.html)?$/.test(url.pathname)) {
            return new Response(url.pathname.startsWith('/series') ? SERIES_HTML : DETAIL_HTML, {
                status: pageStatus,
                headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': '1' }
            });
        }
        return new Response('other', { headers: { 'Content-Type': 'text/plain' } });
    };
    return { fetchImpl, calls };
}

async function loadWorker() {
    return import('../worker/src/og.js');
}

function metaContent(html, attribute, key) {
    const match = html.match(new RegExp(`<meta\\s+${attribute}="${key}"\\s+content="([^"]*)"`));
    return match ? match[1] : null;
}

async function render(url, origin) {
    const { handleRequest } = await loadWorker();
    const response = await handleRequest(new Request(url), { fetchImpl: origin.fetchImpl });
    return { response, html: await response.text() };
}

test('og worker: trang chi tiết có tiêu đề, mô tả và ảnh bìa đúng sách thay cho logo', async () => {
    const book = readBook('gustave-flaubert-madame-bovary');
    const edition = book.editions[0];
    const origin = fakeOrigin({ books: { [book.id]: book } });
    const { response, html } = await render(`https://biacung.com/detail?id=${book.id}`, origin);

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Content-Length'), null);
    assert.ok(!html.includes(LOGO), 'logo chung không còn trong meta');
    assert.equal(metaContent(html, 'property', 'og:image'), `https://biacung.com${edition.thumbnail}`);
    assert.equal(metaContent(html, 'name', 'twitter:image'), `https://biacung.com${edition.thumbnail}`);
    assert.equal(metaContent(html, 'property', 'og:title'), `${book.title} | Bìa Cứng`);
    assert.match(html, new RegExp(`<title>${book.title} \\| Bìa Cứng</title>`));
    assert.equal(metaContent(html, 'name', 'twitter:card'), 'summary_large_image');
    assert.ok(metaContent(html, 'property', 'og:description').startsWith(`${book.title} - ${book.authors[0]}.`));
    assert.ok(metaContent(html, 'name', 'description').length <= 220);

    const pageUrl = `https://biacung.com/detail?id=${book.id}&amp;edition=${edition.id}`;
    assert.equal(metaContent(html, 'property', 'og:url'), pageUrl);
    assert.match(html, new RegExp(`<link rel="canonical" href="${pageUrl.replace(/[?.]/g, '\\$&')}" />`));
    assert.equal(html.match(/<meta\s+property="og:image"/g).length, 1, 'không lặp thẻ og:image');
});

test('og worker: tham số edition chọn đúng phiên bản, edition lạ thì về phiên bản mặc định', async () => {
    const book = readBook('gustave-flaubert-madame-bovary');
    // Drop the real dates so pub_year alone decides the default (newest) edition.
    const { pub_date, pub_year, is_upcoming, ...base } = book.editions[0];
    const custom = {
        ...book,
        editions: [
            { ...base, id: 'madame-bovary-cu', thumbnail: '/assets/img/old.jpg', pub_year: 2001 },
            { ...base, id: 'madame-bovary-moi', thumbnail: '/assets/img/new.jpg', pub_year: 2026 }
        ]
    };
    const origin = fakeOrigin({ books: { [book.id]: custom } });

    const picked = await render(`https://biacung.com/detail?id=${book.id}&edition=madame-bovary-cu`, origin);
    assert.equal(metaContent(picked.html, 'property', 'og:image'), 'https://biacung.com/assets/img/old.jpg');

    const fallback = await render(`https://biacung.com/detail?id=${book.id}&edition=khong-co`, origin);
    assert.equal(metaContent(fallback.html, 'property', 'og:image'), 'https://biacung.com/assets/img/new.jpg');
    assert.match(metaContent(fallback.html, 'property', 'og:url'), /edition=madame-bovary-moi$/);
});

test('og worker: escape ký tự HTML trong tên sách', async () => {
    const { buildBookMeta, rewriteDetailHtml } = await loadWorker();
    const meta = buildBookMeta({
        id: 'sach-thu',
        title: 'Tom & "Jerry" <b>',
        authors: ['A'],
        editions: [{ id: 'sach-thu-1', thumbnail: '/assets/img/a.jpg' }]
    });
    const html = rewriteDetailHtml(DETAIL_HTML, meta);
    assert.equal(metaContent(html, 'property', 'og:title'), 'Tom &amp; &quot;Jerry&quot; &lt;b&gt; | Bìa Cứng');
    assert.match(html, /<title>Tom &amp; &quot;Jerry&quot; &lt;b&gt; \| Bìa Cứng<\/title>/);
    assert.ok(!html.includes('<b>'));
});

test('og worker: sách không tồn tại, id sai hoặc lỗi mạng thì trả nguyên trang gốc', async () => {
    const missing = await render('https://biacung.com/detail?id=khong-co-sach', fakeOrigin());
    assert.equal(missing.html, DETAIL_HTML);

    const badId = fakeOrigin();
    const invalid = await render('https://biacung.com/detail?id=../../secret', badId);
    assert.equal(invalid.html, DETAIL_HTML);
    assert.deepEqual(badId.calls, ['/detail?id=../../secret'], 'không gọi JSON khi id không hợp lệ');

    const book = readBook('gustave-flaubert-madame-bovary');
    const down = await render(`https://biacung.com/detail?id=${book.id}`, fakeOrigin({ books: { [book.id]: book }, failJson: true }));
    assert.equal(down.html, DETAIL_HTML);

    const notFound = await render(`https://biacung.com/detail?id=${book.id}`, fakeOrigin({ books: { [book.id]: book }, pageStatus: 404 }));
    assert.equal(notFound.response.status, 404);
    assert.equal(notFound.html, DETAIL_HTML);
});

test('og worker: đường dẫn khác /detail đi thẳng về origin', async () => {
    const origin = fakeOrigin();
    const { html } = await render('https://biacung.com/details?id=abc', origin);
    assert.equal(html, 'other');
    assert.deepEqual(origin.calls, ['/details?id=abc']);
});

test('og worker: mọi sách trong data/book đều tạo được ảnh xem trước tồn tại trong repo', async () => {
    const { buildBookMeta } = await loadWorker();
    const files = fs.readdirSync(path.join(ROOT, 'data/book')).filter((name) => name.endsWith('.json'));
    const problems = [];
    for (const file of files) {
        const book = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/book', file), 'utf8'));
        const meta = buildBookMeta(book);
        if (!meta) {
            problems.push(`${file}: không tạo được meta`);
            continue;
        }
        const imagePath = decodeURIComponent(new URL(meta.image).pathname);
        if (meta.image === LOGO || !fs.existsSync(path.join(ROOT, imagePath))) {
            problems.push(`${file}: ${meta.image}`);
        }
    }
    assert.deepEqual(problems, []);
});

test('og worker: trang series có tên, mô tả và ảnh đại diện của series', async () => {
    // Short description, so the work count sentence is not cut by the 220-character limit.
    const series = readSeries('50-nam-fahasa');
    const origin = fakeOrigin({ series: { [series.id]: series } });
    const { response, html } = await render(`https://biacung.com/series?id=${series.id}`, origin);

    assert.equal(response.status, 200);
    assert.ok(!html.includes(LOGO), 'logo chung không còn trong meta');
    assert.equal(metaContent(html, 'property', 'og:image'), `https://biacung.com${series.thumbnail}`);
    assert.equal(metaContent(html, 'property', 'og:title'), `${series.name} | Bìa Cứng`);
    assert.match(html, new RegExp(`<title>${series.name} \\| Bìa Cứng</title>`));
    assert.equal(metaContent(html, 'property', 'og:url'), `https://biacung.com/series?id=${series.id}`);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://biacung\\.com/series\\?id=${series.id}" />`));
    assert.equal(html.match(/<link\s+rel="canonical"/g).length, 1, 'không lặp canonical');
    assert.equal(html.match(/<meta\s+property="og:url"/g).length, 1, 'không lặp og:url');
    assert.ok(metaContent(html, 'property', 'og:description').includes(`Series gồm ${series.work_ids.length} tác phẩm`));

    const nobel = readSeries('tram-nam-nobel');
    const long = await render(`https://biacung.com/series?id=${nobel.id}`, fakeOrigin({ series: { [nobel.id]: nobel } }));
    const longDescription = metaContent(long.html, 'property', 'og:description');
    assert.ok(longDescription.length <= 220 && longDescription.endsWith('…'), 'mô tả dài bị cắt còn 220 ký tự');
});

test('og worker: trang danh sách series (không có id) và series không tồn tại giữ nguyên', async () => {
    const index = fakeOrigin();
    const list = await render('https://biacung.com/series', index);
    assert.equal(list.html, SERIES_HTML);
    assert.deepEqual(index.calls, ['/series'], 'không gọi JSON khi không có id');

    const missing = await render('https://biacung.com/series?id=khong-co-series', fakeOrigin());
    assert.equal(missing.html, SERIES_HTML);
});

test('og worker: mọi series trong data/series.json đều có ảnh xem trước tồn tại trong repo', async () => {
    const { buildSeriesMeta } = await loadWorker();
    const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/series.json'), 'utf8'));
    const problems = [];
    for (const entry of index) {
        const meta = buildSeriesMeta(JSON.parse(fs.readFileSync(path.join(ROOT, entry.detail), 'utf8')));
        const imagePath = meta && decodeURIComponent(new URL(meta.image).pathname);
        if (!meta || meta.image === LOGO || !fs.existsSync(path.join(ROOT, imagePath))) {
            problems.push(`${entry.id}: ${meta ? meta.image : 'không tạo được meta'}`);
        }
    }
    assert.deepEqual(problems, []);
});
