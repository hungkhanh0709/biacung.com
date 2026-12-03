const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const localize = require('./book-image-localize');

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const JPEG_2 = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 9, 9, 9]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);

function fixture(book, images) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'localize-'));
    const cache = path.join(root, 'cache');
    fs.mkdirSync(path.join(root, 'data', '_raw'), { recursive: true });
    fs.mkdirSync(path.join(root, 'data', 'book'), { recursive: true });
    fs.mkdirSync(cache);
    fs.writeFileSync(path.join(root, 'data', '_raw', '.gitkeep'), '');
    fs.writeFileSync(path.join(root, 'data', 'book', `${book.id}.json`), JSON.stringify(book));
    for (const [url, buffer] of Object.entries(images)) {
        fs.writeFileSync(path.join(cache, crypto.createHash('sha1').update(url).digest('hex')), buffer);
    }
    const readRaw = (name) => JSON.parse(fs.readFileSync(path.join(root, 'data', '_raw', name), 'utf8'));
    return { root, cache, readRaw, cleanup: () => fs.rmSync(root, { recursive: true, force: true }) };
}

const BOOK = {
    id: 'tac-gia-tua-sach',
    title: 'Tựa sách',
    editions: [
        {
            id: 'tac-gia-tua-sach-2024-dong-a-bia-cung-300k',
            size_cm: '20x13x1',
            thumbnail: 'https://cdn.example.com/a.jpg',
            gellery_imgs: ['/assets/img/books/tac-gia-tua-sach/local.jpg', 'https://cdn.example.com/b.png']
        },
        { id: 'tac-gia-tua-sach-2020-nxb-tre-bia-mem-100k', thumbnail: 'https://cdn.example.com/a.jpg', gellery_imgs: [] }
    ]
};

test('nhận diện codec theo magic bytes', () => {
    assert.equal(localize.detectCodec(JPEG), 'JPEG');
    assert.equal(localize.detectCodec(PNG), 'PNG');
    assert.equal(localize.detectCodec(Buffer.from('RIFF0000WEBPVP8 ')), 'WEBP');
    assert.equal(localize.detectCodec(Buffer.from('0000ftypavif')), 'AVIF');
    assert.equal(localize.detectCodec(Buffer.from('<html>')), '');
});

test('size_cm theo đúng quy ước của form', () => {
    assert.equal(localize.formSize('20x13x1'), '20 x 13 x 1');
    assert.equal(localize.formSize(' 13,5  ×20,5 cm '), '13,5 x 20,5 cm');
    assert.equal(localize.formSize(''), '');
});

test('prepare thay URL ngoài tại chỗ, URL dùng chung chỉ tạo một asset', async () => {
    const env = fixture(BOOK, { 'https://cdn.example.com/a.jpg': JPEG, 'https://cdn.example.com/b.png': PNG });
    try {
        const result = await localize.prepare(env.root, BOOK.id, { cacheDir: env.cache });
        assert.deepEqual(result.images.map((image) => image.name), ['2024-dong-a-bia-cung-300k-cover.jpg', '2024-dong-a-bia-cung-300k-anh-2.png']);
        const draft = env.readRaw('book.json');
        const base = '/assets/img/books/tac-gia-tua-sach';
        assert.equal(draft.editions[0].thumbnail, `${base}/2024-dong-a-bia-cung-300k-cover.jpg`);
        assert.deepEqual(draft.editions[0].gellery_imgs, [`${base}/local.jpg`, `${base}/2024-dong-a-bia-cung-300k-anh-2.png`]);
        assert.equal(draft.editions[1].thumbnail, `${base}/2024-dong-a-bia-cung-300k-cover.jpg`);
        assert.equal(draft.editions[0].size_cm, '20 x 13 x 1');
        assert.deepEqual(env.readRaw('baseline-book.json'), BOOK);
        const plan = env.readRaw('image-plan.json');
        assert.deepEqual(plan.images.map((entry) => [entry.source, entry.role, entry.edition_id]), [
            ['source-1.jpg', 'thumbnail', BOOK.editions[0].id],
            ['source-2.png', 'gallery', BOOK.editions[0].id]
        ]);
        const evidence = env.readRaw('evidence.json');
        assert.equal(evidence.scope.baseline, 'data/_raw/baseline-book.json');
        assert.deepEqual(evidence.localize[0].edition_ids, BOOK.editions.map((edition) => edition.id));
        await assert.rejects(localize.prepare(env.root, BOOK.id, { cacheDir: env.cache }), /nháp khác/);
    } finally {
        env.cleanup();
    }
});

test('URL trùng từng byte: dừng mặc định, gộp khi có --merge-identical', async () => {
    const book = {
        id: 'sach-trung',
        editions: [{ id: 'sach-trung-2021-dong-a', thumbnail: 'https://x.test/t.jpg', gellery_imgs: ['https://x.test/1.jpg', 'https://x.test/2.jpg', 'https://x.test/3.jpg'] }]
    };
    const images = { 'https://x.test/t.jpg': JPEG, 'https://x.test/1.jpg': JPEG_2, 'https://x.test/2.jpg': JPEG_2, 'https://x.test/3.jpg': PNG };
    const env = fixture(book, images);
    try {
        await assert.rejects(localize.prepare(env.root, book.id, { cacheDir: env.cache }), /cùng một ảnh/);
        const result = await localize.prepare(env.root, book.id, { cacheDir: env.cache, mergeIdentical: true });
        assert.deepEqual(result.merged_identical, [{ url: 'https://x.test/2.jpg', same_as: 'https://x.test/1.jpg' }]);
        assert.deepEqual(env.readRaw('book.json').editions[0].gellery_imgs, [
            '/assets/img/books/sach-trung/2021-dong-a-anh-1.jpg',
            '/assets/img/books/sach-trung/2021-dong-a-anh-3.png'
        ]);
        assert.deepEqual(env.readRaw('image-plan.json').images.map((entry) => entry.source), ['source-1.jpg', 'source-2.jpg', 'source-3.png']);
    } finally {
        env.cleanup();
    }
});

test('review ghi image_reviews khớp hash và đổi tên gallery cả ở nháp lẫn plan', async () => {
    const env = fixture(BOOK, { 'https://cdn.example.com/a.jpg': JPEG, 'https://cdn.example.com/b.png': PNG });
    try {
        await localize.prepare(env.root, BOOK.id, { cacheDir: env.cache });
        assert.throws(() => localize.review(env.root, { 'source-1.jpg': { observations: 'Bìa trước' } }), /source-2\.png/);
        assert.throws(() => localize.review(env.root, {
            'source-1.jpg': { observations: 'Bìa trước' },
            'source-2.png': { observations: 'Gáy', name: 'gay-sach.jpg' }
        }), /giữ đuôi/);
        const now = new Date('2026-12-03T10:00:00Z');
        localize.review(env.root, {
            'source-1.jpg': { observations: 'Bìa trước' },
            'source-2.png': { observations: 'Gáy sách', name: '2024-dong-a-bia-cung-300k-gay-sach.png' }
        }, { now });
        const evidence = env.readRaw('evidence.json');
        assert.deepEqual(evidence.image_reviews.map((entry) => [entry.source, entry.sha256, entry.decision, entry.reviewed_at]), [
            ['source-1.jpg', crypto.createHash('sha256').update(JPEG).digest('hex'), 'website', now.toISOString()],
            ['source-2.png', crypto.createHash('sha256').update(PNG).digest('hex'), 'website', now.toISOString()]
        ]);
        assert.equal(env.readRaw('image-plan.json').images[1].name, '2024-dong-a-bia-cung-300k-gay-sach.png');
        assert.equal(env.readRaw('book.json').editions[0].gellery_imgs[1], '/assets/img/books/tac-gia-tua-sach/2024-dong-a-bia-cung-300k-gay-sach.png');
    } finally {
        env.cleanup();
    }
});

test('list chỉ gồm sách còn ảnh ngoài', () => {
    const env = fixture(BOOK, {});
    try {
        fs.writeFileSync(path.join(env.root, 'data', 'book', 'sach-local.json'), JSON.stringify({ id: 'sach-local', editions: [{ id: 'x', thumbnail: '/assets/img/books/sach-local/a.jpg' }] }));
        assert.deepEqual(localize.listBooks(env.root), { books: 1, images: 2, items: [{ book_id: BOOK.id, images: 2 }] });
    } finally {
        env.cleanup();
    }
});
