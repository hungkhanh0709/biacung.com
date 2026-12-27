const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const { createBookData } = require('../assets/js/book-data');
const { buildBookCatalog, serializeBookCatalog } = require('./generate-book-catalog');

function loadPageLoader(href) {
    const url = new URL(href);
    const page = vm.createContext({
        URL,
        document: { readyState: 'complete', body: null, querySelector: () => null },
        setTimeout: () => 0,
        clearTimeout: () => {}
    });
    page.window = Object.assign(page, {
        location: { href: url.href, hostname: url.hostname, origin: url.origin },
        requestAnimationFrame: (callback) => callback()
    });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js/page-loader.js'), 'utf8'), page);
    return page;
}

function createImageNode() {
    const node = {
        sources: [],
        complete: false,
        naturalWidth: 0,
        dataset: {},
        classList: { add() {}, remove() {} },
        removeAttribute() {},
        parentElement: { dataset: {} }
    };
    Object.defineProperty(node, 'src', {
        get: () => node.sources.at(-1) || '',
        set: (value) => node.sources.push(value)
    });
    return node;
}

test('ảnh local trên production đi qua Cloudflare Image Transformations', () => {
    const page = loadPageLoader('https://biacung.com/detail?id=x');
    const getUrl = page.BiaCungImageLoader.getOptimizedUrl;
    assert.equal(
        getUrl('/assets/img/books/a b/cover.JPG', 'card'),
        '/cdn-cgi/image/width=480,fit=scale-down,format=auto,onerror=redirect/assets/img/books/a%20b/cover.JPG'
    );
    assert.equal(
        getUrl('assets/img/books/x/cover.webp', 'cover'),
        '/cdn-cgi/image/width=1200,fit=scale-down,format=auto,onerror=redirect/assets/img/books/x/cover.webp'
    );
    for (const [src, size] of [
        ['/assets/img/books/x/cover.jpg', ''],
        ['/assets/img/books/x/cover.jpg', 'huge'],
        ['https://cdn.example.com/assets/img/x.jpg', 'card'],
        ['https://cdn1.fahasa.com/media/catalog/product/x.jpg', 'card'],
        ['/assets/img/core/book-cover.png.avif', 'card'],
        ['/assets/img/core/loader.gif', 'card'],
        ['/assets/img/books/x/cover.jpg?v=1', 'card'],
        ['/data/book.json', 'card'],
        ['', 'card']
    ]) {
        assert.equal(getUrl(src, size), '', `${src} (${size})`);
    }
});

test('local và domain khác luôn dùng ảnh gốc', () => {
    for (const href of ['http://localhost:8080/', 'https://www.biacung.com/', 'https://preview.example.com/']) {
        const page = loadPageLoader(href);
        assert.equal(page.BiaCungImageLoader.getOptimizedUrl('/assets/img/books/x/cover.jpg', 'card'), '', href);
    }
});

test('ảnh lỗi lần lượt quay về ảnh gốc rồi ảnh mặc định', () => {
    const page = loadPageLoader('https://biacung.com/');
    const imageNode = createImageNode();
    page.BiaCungImageLoader.mount({
        imageNode,
        src: '/assets/img/books/x/cover.jpg',
        fallbackSrc: '/assets/img/core/book-cover.png.avif',
        size: 'card',
        defer: false
    });
    assert.deepEqual(imageNode.sources, [
        '/cdn-cgi/image/width=480,fit=scale-down,format=auto,onerror=redirect/assets/img/books/x/cover.jpg'
    ]);
    imageNode.onerror();
    imageNode.onerror();
    assert.deepEqual(imageNode.sources.slice(1), ['/assets/img/books/x/cover.jpg', '/assets/img/core/book-cover.png.avif']);
    imageNode.onerror();
    assert.equal(imageNode.sources.length, 3);
    assert.equal(imageNode.dataset.imageState, 'error');
});

test('mount không có size giữ nguyên hành vi cũ', () => {
    const page = loadPageLoader('https://biacung.com/');
    const imageNode = createImageNode();
    page.BiaCungImageLoader.mount({ imageNode, src: '/assets/img/books/x/cover.jpg', fallbackSrc: '/fallback.png', defer: false });
    imageNode.onerror();
    assert.deepEqual(imageNode.sources, ['/assets/img/books/x/cover.jpg', '/fallback.png']);
});

test('book data dùng catalog khi updated_at khớp, ngược lại tải JSON chi tiết', async () => {
    const requests = [];
    const responses = {
        '/data/book-catalog.json': { books: [
            { detail: 'data/book/a.json', updated_at: '2026-12-01 10:00', book: { id: 'a', source: 'catalog' } },
            { detail: 'data/book/b.json', updated_at: '2026-11-01 10:00', book: { id: 'b', source: 'catalog' } }
        ] },
        'data/book/b.json': { id: 'b', source: 'detail' },
        'data/book/c.json': { id: 'c', source: 'detail' }
    };
    const bookData = createBookData({
        fetchImpl: async (url, options) => {
            requests.push([url, options.cache]);
            return responses[url] ? { ok: true, json: async () => responses[url] } : { ok: false };
        }
    });

    const books = await Promise.all([
        bookData.loadBook({ detail: 'data/book/a.json', updated_at: '2026-12-01 10:00' }),
        bookData.loadBook({ detail: 'data/book/b.json', updated_at: '2026-12-02 08:00' }),
        bookData.loadBook({ detail: 'data/book/c.json', updated_at: '2026-12-02 08:00' }),
        bookData.loadBook({ detail: 'data/book/missing.json' })
    ]);
    assert.deepEqual(books.map((book) => book && book.source), ['catalog', 'detail', 'detail', null]);
    assert.equal(requests.filter(([url]) => url === '/data/book-catalog.json').length, 1);
    assert.ok(requests.every(([, cache]) => cache === 'no-cache'));
});

test('catalog lỗi thì vẫn tải JSON chi tiết như trước', async () => {
    const bookData = createBookData({
        fetchImpl: async (url) => url === 'data/book/a.json'
            ? { ok: true, json: async () => ({ id: 'a' }) }
            : { ok: false }
    });
    assert.deepEqual(await bookData.loadBook({ detail: 'data/book/a.json' }), { id: 'a' });
});

test('search dùng catalog, không tải từng JSON chi tiết', async () => {
    const index = [{ detail: 'data/book/a.json', search_text: 'tua sach a', updated_at: '2026-12-01 10:00' }];
    const book = { id: 'a', title: 'Tựa sách A', editions: [{ id: 'a-1', pub_year: 2026 }] };
    const requests = [];
    const fetchImpl = async (url) => {
        requests.push(url);
        if (url === 'data/book.json') return { ok: true, json: async () => index };
        if (url === '/data/book-catalog.json') {
            return { ok: true, json: async () => ({ books: [{ detail: 'data/book/a.json', updated_at: '2026-12-01 10:00', book }] }) };
        }
        return { ok: false };
    };
    const page = vm.createContext({
        URLSearchParams,
        window: {
            BiaCungPublication: require('../assets/js/publication-date'),
            BiaCungBookFormat: require('../assets/js/book-format'),
            BiaCungBookData: createBookData({ fetchImpl }),
            location: { search: '' }
        },
        document: { querySelector: () => null },
        fetch: fetchImpl
    });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js/search.js'), 'utf8'), page);
    const matches = await page.loadBookMatches(page.getSearchNeedles('Tựa sách'));
    assert.deepEqual(Array.from(matches, ({ href }) => href), ['/detail?id=a&edition=a-1']);
    assert.ok(!requests.includes('data/book/a.json'));
});

test('generate-book-catalog bỏ trường nặng và giữ thứ tự book.json', () => {
    const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'book-catalog-'));
    fs.mkdirSync(path.join(rootDir, 'data', 'book'), { recursive: true });
    fs.writeFileSync(path.join(rootDir, 'data', 'book.json'), JSON.stringify([
        { detail: 'data/book/b.json', updated_at: '2026-12-02 08:00' },
        { detail: 'data/book/missing.json', updated_at: '2026-12-02 08:00' },
        { detail: '../secret.json' },
        { detail: 'data/book/a.json' }
    ]));
    fs.writeFileSync(path.join(rootDir, 'data', 'book', 'a.json'), JSON.stringify({ id: 'a', editions: [] }));
    fs.writeFileSync(path.join(rootDir, 'data', 'book', 'b.json'), JSON.stringify({
        id: 'b',
        authors: ['X'],
        editions: [{ id: 'b-1', title: 'B', thumbnail: '/assets/img/books/b/cover.jpg', detail: '<p>dài</p>', gellery_imgs: ['/x.jpg'] }]
    }));

    const catalog = buildBookCatalog(rootDir);
    assert.deepEqual(catalog.books.map((item) => item.detail), ['data/book/b.json', 'data/book/a.json']);
    assert.deepEqual(catalog.books[0], {
        detail: 'data/book/b.json',
        updated_at: '2026-12-02 08:00',
        book: { id: 'b', authors: ['X'], editions: [{ id: 'b-1', title: 'B', thumbnail: '/assets/img/books/b/cover.jpg' }] }
    });
    assert.equal(catalog.books[1].updated_at, '');
    assert.deepEqual(JSON.parse(serializeBookCatalog(catalog)), catalog);
    fs.rmSync(rootDir, { recursive: true, force: true });
});

test('generate-site-stats đếm tác giả, sách và edition như trang about', () => {
    const { buildSiteStats, serializeSiteStats } = require('./generate-site-stats');
    const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-stats-'));
    fs.mkdirSync(path.join(rootDir, 'data/book'), { recursive: true });
    fs.writeFileSync(path.join(rootDir, 'data/author.json'), JSON.stringify([{ id: 'x' }, { id: 'y' }]));
    fs.writeFileSync(path.join(rootDir, 'data/book.json'), JSON.stringify([
        { detail: 'data/book/a.json' }, { detail: 'data/book/b.json' }, { detail: 'data/book/missing.json' }
    ]));
    fs.writeFileSync(path.join(rootDir, 'data/book/a.json'), JSON.stringify({ id: 'a', editions: [{}, {}] }));
    fs.writeFileSync(path.join(rootDir, 'data/book/b.json'), JSON.stringify({ id: 'b', editions: [{}] }));
    const stats = buildSiteStats(rootDir);
    assert.deepEqual(stats, { authors: 2, books: 2, editions: 3 });
    assert.deepEqual(JSON.parse(serializeSiteStats(stats)), stats);
});

// nav.js (shared header) gives story.js its stage picture URLs. Read only that function, without a page.
function loadNavImageUrl(hostname) {
    const source = fs.readFileSync(path.join(__dirname, '../assets/js/nav.js'), 'utf8');
    const host = source.match(/const IMAGE_CDN_HOSTNAME = [^;]+;/)[0];
    const fn = source.match(/function getOptimizedImageUrl\(src, width\) \{[\s\S]*?\n  \}\n/)[0];
    const page = vm.createContext({ window: { location: { hostname } } });
    vm.runInContext(`${host}\n${fn}\nthis.getUrl = getOptimizedImageUrl;`, page);
    return page.getUrl;
}

test('ảnh bìa lấp sân khấu lấy bản 1200, ảnh khác giữ 480, chỉ hai cỡ trong hạn mức', () => {
    const getUrl = loadNavImageUrl('biacung.com');
    const src = '/assets/img/books/x/cover.jpg';
    assert.equal(getUrl(src), `/cdn-cgi/image/width=480,fit=scale-down,format=auto,onerror=redirect${src}`);
    assert.equal(getUrl(src, 1200), `/cdn-cgi/image/width=1200,fit=scale-down,format=auto,onerror=redirect${src}`);
    assert.equal(getUrl(src, 800), `/cdn-cgi/image/width=480,fit=scale-down,format=auto,onerror=redirect${src}`);
    assert.equal(loadNavImageUrl('site-upgrade-biacung-site.biacung-com.workers.dev')(src, 1200), src);

    // story.js asks for 1200 for every picture inside .story-cover, and the home stage covers are .story-cover.
    const story = fs.readFileSync(path.join(__dirname, '../assets/js/story.js'), 'utf8');
    assert.match(story, /const STAGE_COVER = "\.story-cover";/);
    assert.match(story, /imageUrl\(original, img\.closest\(STAGE_COVER\) \? 1200 : undefined\)/);
    const home = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    assert.ok((home.match(/<figure class="art story-cover">\s*<img data-src=/g) || []).length >= 4);
});
