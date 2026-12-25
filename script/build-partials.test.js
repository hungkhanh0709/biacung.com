const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { buildPartials, buildPage, findOpenPollClose, listPages, stampAssetVersions } = require('./build-partials');

const ROOT_DIR = path.join(__dirname, '..');

function makeRoot() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-partials-'));
    fs.mkdirSync(path.join(root, 'partials'));
    fs.writeFileSync(path.join(root, 'partials/head.html'), '<link rel="stylesheet" href="/assets/css/site.css" />');
    fs.writeFileSync(path.join(root, 'partials/header.html'), '<header data-site-header><span data-vote-dot data-closes-at="" hidden></span></header>');
    fs.writeFileSync(path.join(root, 'partials/footer.html'), '<footer class="bc-footer"></footer>');
    fs.mkdirSync(path.join(root, 'assets/css'), { recursive: true });
    fs.writeFileSync(path.join(root, 'assets/css/site.css'), 'body{}');
    fs.mkdirSync(path.join(root, 'data/vote'), { recursive: true });
    return root;
}

const PAGE = [
    '<head><!-- site-head:start --><!-- site-head:end --></head>',
    '<body><!-- site-header:start --><!-- site-header:end -->',
    '<main></main><!-- site-footer:start --><!-- site-footer:end --></body>'
].join('\n');

test('buildPartials chèn head, header, footer và đóng dấu phiên bản file', () => {
    const root = makeRoot();
    fs.writeFileSync(path.join(root, 'index.html'), PAGE);
    fs.writeFileSync(path.join(root, 'book-input.html'), 'internal page without markers');
    fs.writeFileSync(path.join(root, 'data/vote/open.json'), JSON.stringify({
        opens_at: '2026-12-01T00:00:00+07:00', closes_at: '2027-01-21T00:00:00+07:00'
    }));

    const first = buildPartials({ rootDir: root, now: new Date('2026-12-26T12:00:00+07:00'), log: () => {} });
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    assert.deepEqual(first.pages, ['index.html']);
    assert.match(html, /<header data-site-header>/);
    assert.match(html, /<footer class="bc-footer">/);
    assert.match(html, /href="\/assets\/css\/site\.css\?v=[0-9a-f]{8}"/);
    assert.match(html, /data-closes-at="2027-01-21T00:00:00\+07:00"/);

    // Running again changes nothing.
    const second = buildPartials({ rootDir: root, now: new Date('2026-12-26T12:00:00+07:00'), log: () => {} });
    assert.equal(second.changed, 0);
});

test('buildPage báo lỗi khi trang thiếu marker', () => {
    assert.throws(
        () => buildPage('<html></html>', 'x.html', { head: '', header: '', footer: '' }, { pollCloses: '', hashOf: () => '' }),
        /missing <!-- site-head:start -->/
    );
});

test('stampAssetVersions chỉ đóng dấu file có thật trong /assets/', () => {
    const html = '<link href="/assets/css/a.css?v=old"><script src="/assets/js/b.js"></script><img src="/assets/img/c.css">';
    const output = stampAssetVersions(html, (file) => (file === 'assets/css/a.css' ? '1234abcd' : ''));
    assert.equal(output, '<link href="/assets/css/a.css?v=1234abcd"><script src="/assets/js/b.js"></script><img src="/assets/img/c.css">');
});

test('findOpenPollClose lấy hạn gần nhất của các cuộc đang mở', () => {
    const root = makeRoot();
    const write = (name, opens, closes) => fs.writeFileSync(path.join(root, 'data/vote', name), JSON.stringify({ opens_at: opens, closes_at: closes }));
    write('a.json', '2026-12-01T00:00:00+07:00', '2027-02-01T00:00:00+07:00');
    write('b.json', '2026-12-01T00:00:00+07:00', '2027-01-21T00:00:00+07:00');
    write('closed.json', '2026-11-01T00:00:00+07:00', '2026-12-20T00:00:00+07:00');
    assert.equal(findOpenPollClose(root, new Date('2026-12-26T00:00:00+07:00')), '2027-01-21T00:00:00+07:00');
    assert.equal(findOpenPollClose(root, new Date('2027-03-01T00:00:00+07:00')), '');
});

test('mọi trang công khai dùng chung một header và footer', () => {
    const header = fs.readFileSync(path.join(ROOT_DIR, 'partials/header.html'), 'utf8').trim()
        .replace(/data-closes-at="[^"]*"/, '');
    for (const file of listPages(ROOT_DIR)) {
        const html = fs.readFileSync(path.join(ROOT_DIR, file), 'utf8').replace(/data-closes-at="[^"]*"/, '');
        assert.ok(html.includes(header), `${file}: header khác partials/header.html (chạy npm run build)`);
        assert.equal((html.match(/class="bc-footer"/g) || []).length, 1, `${file}: footer`);
        assert.ok(!html.includes('class="site-header"'), `${file}: còn header cũ`);
    }
});
