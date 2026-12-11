const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const fb = require('./fb-post');

const ROOT = path.resolve(__dirname, '..');

const book = {
    id: 'demo-book',
    title: 'Sói thảo nguyên',
    title_original: 'Der Steppenwolf',
    authors: ['Hermann Hesse'],
    awards: ['Nobel Văn Chương'],
    series: [],
    editions: [
        { id: 'old', is_upcoming: false, pub_date: '2020-01-01', format: ['Bìa mềm'], issuers: ['Nhã Nam'], translators: ['Lê Chu Cầu'], thumbnail: '/a/old.jpg', gellery_imgs: [] },
        { id: 'new', caption: 'Ấn Bản Giới Hạn', is_upcoming: true, pub_date: null, format: ['Bìa cứng áo ôm'], issuers: ['Nhã Nam'], publisher: 'NXB Văn Học', translators: ['Lê Chu Cầu'], cover_price: '1tr200k', print_run: 333, page_count: 400, size_cm: '16 x 24', thumbnail: '/a/new.jpg', gellery_imgs: ['/a/new-2.jpg', '/a/new.jpg'], detail: '- Ấn bản giới hạn in 333 bản.' }
    ]
};

test('giá bìa k/tr ghi theo nghìn kèm 🐳', () => {
    assert.equal(fb.formatPrice('530k'), '530 🐳');
    assert.equal(fb.formatPrice('1tr200k'), '1.200 🐳');
    assert.equal(fb.formatPrice('11tr'), '11.000 🐳');
    assert.equal(fb.formatPrice(''), '');
    assert.equal(fb.formatPrice('liên hệ'), 'liên hệ');
});

test('chọn edition sắp/mới phát hành, không có thì lấy bản mới nhất', () => {
    assert.deepEqual(fb.pickEditions(book, undefined, '2026-12-11').map((e) => e.id), ['new']);
    assert.deepEqual(fb.pickEditions(book, 'old', '2026-12-11').map((e) => e.id), ['old']);
    assert.equal(fb.pickEditions(book, 'all').length, 2);
    const oldOnly = { ...book, editions: [book.editions[0], { ...book.editions[0], id: 'mid', pub_date: '2022-05-01' }] };
    assert.deepEqual(fb.pickEditions(oldOnly, undefined, '2026-12-11').map((e) => e.id), ['mid']);
    assert.ok(fb.isFresh({ pub_date: '2026-11-20' }, '2026-12-11'));
    assert.ok(!fb.isFresh({ pub_date: '2026-07-22' }, '2026-12-11'));
});

test('bài đăng có thông tin chính, memo chờ viết và câu không có sách để pass', () => {
    const message = fb.buildMessage(book, [book.editions[1]], '2026-12-11');
    assert.match(message, /^📚 SÓI THẢO NGUYÊN - Der Steppenwolf\n✍️ Tác giả: Hermann Hesse\n🖋 Lê Chu Cầu dịch/);
    assert.match(message, /🏆 Nobel Văn Chương/);
    assert.match(message, /🔹 Ấn Bản Giới Hạn – Bìa cứng áo ôm\n🏢 Nhã Nam × NXB Văn Học/);
    assert.match(message, /💰 Bìa: 1\.200 🐳/);
    assert.match(message, /🗓 Sắp phát hành/);
    assert.match(message, /• Ấn bản giới hạn in 333 bản\./);
    assert.ok(message.includes(`💬 ${fb.MEMO_PLACEHOLDER}`));
    assert.match(message, /=====\nℹ️ Bìa Cứng chỉ tổng hợp thông tin phát hành, không có sách để pass\.$/);
    assert.doesNotMatch(message, /https?:\/\/|#biacung/);
});

test('ngày phát hành tương lai ghi dự kiến', () => {
    assert.equal(fb.releaseLine({ pub_date: '2026-12-25' }, '2026-12-11'), 'Dự kiến phát hành: 25/12/2026');
    assert.equal(fb.releaseLine({ pub_date: '2026-12-01' }, '2026-12-11'), 'Phát hành: 01/12/2026');
});

test('ảnh không trùng, nháp ghi rồi đọc lại giữ nguyên', () => {
    const images = fb.pickImages([book.editions[1]]);
    assert.deepEqual(images, ['/a/new.jpg', '/a/new-2.jpg']);
    const draft = { book: 'demo-book', editions: ['new'], images, comment: '🔗 Xem chi tiết: https://biacung.com/detail?id=demo-book', message: 'Dòng 1\n\nDòng 2: có dấu hai chấm' };
    assert.deepEqual(fb.parseDraft(fb.serializeDraft(draft)), draft);
});

test('nháp còn [MEMO] hoặc thiếu ảnh thì chưa được đăng', () => {
    const problems = fb.validateDraft({ message: `Memo: ${fb.MEMO_PLACEHOLDER}`, images: ['/a/khong-co.jpg'] });
    assert.ok(problems.some((p) => p.includes('memo')));
    assert.ok(problems.some((p) => p.includes('khong-co.jpg')));
});

test('giờ hẹn theo giờ Việt Nam, tối thiểu 10 phút', () => {
    const now = new Date('2026-12-11T05:00:00Z'); // 12:00 Vietnam time
    assert.equal(fb.parseSchedule('2026-12-11 20:00', now), Date.parse('2026-12-11T13:00:00Z') / 1000);
    assert.equal(fb.parseSchedule('20:00', now), Date.parse('2026-12-11T13:00:00Z') / 1000);
    assert.throws(() => fb.parseSchedule('12:05', now), /10 phút/);
    assert.throws(() => fb.parseSchedule('mai', now), /YYYY-MM-DD/);
});

test('đọc .env bỏ dấu nháy', () => {
    assert.deepEqual(fb.parseEnv('FB_PAGE_ID=123\nFB_PAGE_TOKEN="abc"\n# note\n'), { FB_PAGE_ID: '123', FB_PAGE_TOKEN: 'abc' });
});

test('publish: tải ảnh chưa công khai, gắn vào một bài, ghi log', async (t) => {
    const bookId = 'zz-test-fb-post';
    const draftFile = path.join(ROOT, fb.DRAFT_DIR, `${bookId}.md`);
    const logFile = path.join(ROOT, fb.LOG_FILE);
    const logBefore = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8') : null;
    const image = '/assets/img/favicon/android-chrome-512x512.png';
    fs.mkdirSync(path.dirname(draftFile), { recursive: true });
    fs.writeFileSync(draftFile, fb.serializeDraft({ book: bookId, editions: ['zz-ed'], images: [image], comment: '🔗 link', message: 'Xin chào\nMemo: ok' }));
    t.after(() => {
        fs.rmSync(draftFile, { force: true });
        if (logBefore === null) fs.rmSync(logFile, { force: true });
        else fs.writeFileSync(logFile, logBefore);
    });

    const calls = [];
    const fakeFetch = async (url, options) => {
        calls.push({ url: String(url), method: options.method, body: options.body });
        const pathname = new URL(url).pathname;
        let data = {};
        if (pathname.endsWith('/photos')) data = { id: 'photo1' };
        else if (pathname.endsWith('/feed')) data = { id: 'page_post1' };
        else if (pathname.endsWith('/comments')) data = { id: 'comment1' };
        else data = { permalink_url: 'https://facebook.com/p/1', is_published: true };
        return { ok: true, json: async () => data };
    };
    const env = { FB_PAGE_ID: 'page', FB_PAGE_TOKEN: 'tok' };
    const now = new Date('2026-12-11T05:00:00Z');

    const dry = await fb.publish(bookId, { dryRun: true, at: '20:00' }, env, fakeFetch, now);
    assert.equal(dry.dry_run, true);
    assert.equal(calls.length, 0);

    const entry = await fb.publish(bookId, { at: '20:00' }, env, fakeFetch, now);
    assert.equal(entry.post_id, 'page_post1');
    assert.equal(entry.permalink, 'https://facebook.com/p/1');
    assert.equal(entry.scheduled_for, '2026-12-11T13:00:00.000Z');

    const photo = calls[0];
    assert.match(photo.url, /\/page\/photos\?access_token=tok$/);
    assert.equal(photo.body.get('published'), 'false');
    assert.equal(photo.body.get('temporary'), 'true');
    const feed = calls[1];
    assert.match(feed.url, /\/page\/feed\?/);
    assert.equal(feed.body.get('message'), 'Xin chào\nMemo: ok');
    assert.equal(feed.body.get('attached_media[0]'), '{"media_fbid":"photo1"}');
    assert.equal(feed.body.get('published'), 'false');
    assert.equal(feed.body.get('scheduled_publish_time'), String(Date.parse('2026-12-11T13:00:00Z') / 1000));

    // Scheduled post: no comment yet, kept as pending.
    assert.equal(entry.comment_pending, '🔗 link');
    assert.ok(!calls.some((c) => c.url.includes('/comments')));

    await assert.rejects(fb.publish(bookId, {}, env, fakeFetch, now), /Đã đăng trước đó/);

    // Same book under a changed edition id is still blocked without --force.
    fs.writeFileSync(draftFile, fb.serializeDraft({ book: bookId, editions: ['zz-ed-moi-gia'], images: [image], comment: '🔗 link', message: 'Xin chào\nMemo: ok' }));
    await assert.rejects(fb.publish(bookId, {}, env, fakeFetch, now), /Tựa này đã đăng/);

    // Before the scheduled time the comment waits; after it, the comment is posted.
    const early = await fb.postPendingComments(env, fakeFetch, now);
    assert.equal(early.done.length, 0);
    assert.equal(early.waiting.length, 1);
    const later = await fb.postPendingComments(env, fakeFetch, new Date('2026-12-11T14:00:00Z'));
    assert.deepEqual(later.done.map((d) => d.comment_id), ['comment1']);
    const commentCall = calls.find((c) => c.url.includes('/page_post1/comments'));
    assert.equal(commentCall.body.get('message'), '🔗 link');
    const saved = JSON.parse(fs.readFileSync(logFile, 'utf8')).find((e) => e.book_id === bookId);
    assert.equal(saved.comment_id, 'comment1');
    assert.equal(saved.comment_pending, undefined);

    // Post now: the link comment is added right away.
    const immediate = await fb.publish(bookId, { force: true }, env, fakeFetch, now);
    assert.equal(immediate.comment_id, 'comment1');
    assert.equal(immediate.scheduled_for, null);
});

test('lỗi Graph API báo rõ thông điệp và mã lỗi', async () => {
    const graph = fb.graphClient({}, async () => ({ ok: false, status: 400, json: async () => ({ error: { message: 'Invalid token', code: 190 } }) }));
    await assert.rejects(graph.call('GET', 'me'), /Invalid token \(code 190\)/);
});
