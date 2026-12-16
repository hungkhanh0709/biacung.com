const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const fb = require('./fb-post');

const ROOT = path.resolve(__dirname, '..');
const POST_TEXT = `Xin chào\nMemo: ok\n\n=====\n${fb.FOOTER_TEXT}`;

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
    assert.match(message, /^🔔 Ấn Bản Giới Hạn · 333 bản\n📚 SÓI THẢO NGUYÊN - Der Steppenwolf\n✍️ Tác giả: Hermann Hesse\n🖋 Lê Chu Cầu dịch/);
    assert.match(message, /🏆 Nobel Văn Chương/);
    assert.match(message, /🔹 Ấn Bản Giới Hạn – Bìa cứng áo ôm\n🏢 Nhã Nam × NXB Văn Học/);
    assert.match(message, /💰 Bìa: 1\.200 🐳/);
    assert.match(message, /🗓 Sắp phát hành/);
    assert.match(message, /• Ấn bản giới hạn in 333 bản\./);
    assert.ok(message.includes(`💬 ${fb.MEMO_PLACEHOLDER}`));
    assert.match(message, /=====\nℹ️ Bìa Cứng chỉ tổng hợp thông tin phát hành, không có sách để pass\.\n📷 Ảnh: Nhã Nam$/);
    assert.doesNotMatch(message, /https?:\/\/|#biacung/);
});

test('ngày phát hành tương lai ghi dự kiến', () => {
    assert.equal(fb.releaseLine({ pub_date: '2026-12-25' }, '2026-12-11'), 'Dự kiến phát hành: 25/12/2026');
    assert.equal(fb.releaseLine({ pub_date: '2026-12-01' }, '2026-12-11'), 'Phát hành: 01/12/2026');
});

test('ảnh không trùng, nháp ghi rồi đọc lại giữ nguyên', () => {
    const images = fb.pickImages([book.editions[1]]);
    assert.deepEqual(images, ['/a/new.jpg', '/a/new-2.jpg']);
    const draft = { kind: 'book', id: 'demo-book', book: 'demo-book', editions: ['new'], images, comment: '🔗 Xem chi tiết: https://biacung.com/detail?id=demo-book', message: 'Dòng 1\n\nDòng 2: có dấu hai chấm' };
    assert.deepEqual(fb.parseDraft(fb.serializeDraft(draft)), draft);
});

test('nháp còn [MEMO] hoặc thiếu ảnh thì chưa được đăng', () => {
    const problems = fb.validateDraft({ message: `Memo: ${fb.MEMO_PLACEHOLDER}`, images: ['/a/khong-co.jpg'] });
    assert.ok(problems.some((p) => p.includes(fb.MEMO_PLACEHOLDER)));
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
    fs.writeFileSync(draftFile, fb.serializeDraft({ book: bookId, editions: ['zz-ed'], images: [image], comment: '🔗 link', message: POST_TEXT }));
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
    assert.equal(feed.body.get('message'), POST_TEXT);
    assert.equal(feed.body.get('attached_media[0]'), '{"media_fbid":"photo1"}');
    assert.equal(feed.body.get('published'), 'false');
    assert.equal(feed.body.get('scheduled_publish_time'), String(Date.parse('2026-12-11T13:00:00Z') / 1000));

    // Scheduled post: no comment yet, kept as pending.
    assert.equal(entry.comment_pending, '🔗 link');
    assert.ok(!calls.some((c) => c.url.includes('/comments')));

    await assert.rejects(fb.publish(bookId, {}, env, fakeFetch, now), /Đã đăng trước đó/);

    // Same book under a changed edition id is still blocked without --force.
    fs.writeFileSync(draftFile, fb.serializeDraft({ book: bookId, editions: ['zz-ed-moi-gia'], images: [image], comment: '🔗 link', message: POST_TEXT }));
    await assert.rejects(fb.publish(bookId, {}, env, fakeFetch, now), /Bài này đã đăng/);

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

test('dòng hook chỉ lấy dữ kiện hiếm, ưu tiên số bản ít nhất', () => {
    assert.equal(fb.hookLine([book.editions[0]]), '');
    assert.equal(fb.hookLine([book.editions[1]]), '🔔 Ấn Bản Giới Hạn · 333 bản');
    // A large print run alone is an ordinary release.
    assert.equal(fb.hookLine([{ id: 'x', print_run: 1500, format: ['Bìa mềm'] }]), '');
    assert.equal(fb.hookLine([{ id: 'y', print_run: 1000 }]), '🔔 1.000 bản');
    const s100 = { id: 's100', caption: 'S100', print_run: 100, copy_numbering: '1-100' };
    assert.equal(fb.hookLine([book.editions[0], book.editions[1], s100]), '🔔 S100 · 100 bản · đánh số (+2 ấn bản khác)');
});

test('ghi nguồn ảnh theo đơn vị phát hành, không trùng', () => {
    assert.equal(fb.creditLine(book.editions), '📷 Ảnh: Nhã Nam');
    assert.equal(fb.creditLine([{ issuers: [], publisher: 'NXB Trẻ' }, { issuers: ['Đông A'] }]), '📷 Ảnh: NXB Trẻ, Đông A');
    assert.equal(fb.creditLine([{}]), '');
});

test('giọng văn: chặn mua bán và xin tương tác, cho phép tin đặt trước và câu hỏi thật', () => {
    const ok = (body) => fb.lintMessage(`${body}\n\n=====\n${fb.FOOTER_TEXT}`);
    assert.deepEqual(ok('Nhã Nam mở đặt trước từ 20/12. Bạn đã có ấn bản nào của bộ này chưa?').problems, []);
    assert.deepEqual(ok('Bản Chữ A in 1 bản.').warnings, []);
    [
        ['Ai cần inbox page nhé', /mua bán/],
        ['Page nhận giữ sách cho bạn', /mua bán/],
        ['Còn 2 cuốn, ai cần pass lại', /pass/],
        ['Nhanh tay kẻo hết', /Hối thúc/],
        ['Comment "1" để nhận danh sách', /mồi/],
        ['Thả tim nếu bạn thích', /mồi/],
        ['Xem tại https://biacung.com', /link/]
    ].forEach(([body, reason]) => {
        assert.ok(ok(body).problems.some((p) => reason.test(p)), body);
    });
    assert.ok(fb.lintMessage('Thiếu dòng cuối').problems.some((p) => p.includes('Thiếu dòng cuối')));
    const hype = ok('Siêu phẩm không thể bỏ lỡ #sach');
    assert.ok(hype.warnings.some((w) => w.includes('siêu phẩm') && w.includes('không thể bỏ lỡ')));
    assert.ok(hype.warnings.some((w) => w.includes('hashtag')));
    // "passport" or a word containing "ib" must not trigger.
    assert.deepEqual(ok('Passport của Ibsen').problems, []);
});

test('roundup tháng/tuần: chọn ấn bản trong khoảng, sắp phát hành chưa có ngày', () => {
    const month = fb.roundupWindow('2026-12', '2026-12-16');
    assert.equal(month.id, 'roundup-2026-12');
    assert.equal(month.end, '2026-12-31');
    assert.equal(month.title, 'LỊCH PHÁT HÀNH THÁNG 12/2026');
    assert.equal(fb.roundupWindow('2026-11', '2026-12-16').undatedSince, null);
    const week = fb.roundupWindow('week', '2026-12-16');
    assert.deepEqual([week.start, week.end, week.id], ['2026-12-10', '2026-12-23', 'roundup-week-2026-12-16']);
    assert.throws(() => fb.roundupWindow('12/2026'), /YYYY-MM/);

    const books = {
        a: { id: 'a', title: 'Sách A', authors: ['Tác giả A'], editions: [
            { id: 'a1', pub_date: '2026-12-05', caption: 'S100', print_run: 100, issuers: ['Đông A'], cover_price: '530k', format: ['Bìa da'] },
            { id: 'a0', pub_date: '2025-01-01', issuers: ['Đông A'], format: ['Bìa mềm'] }
        ] },
        b: { id: 'b', title: 'Sách B', authors: [], editions: [{ id: 'b1', is_upcoming: true, pub_date: null, issuers: ['Nhã Nam'], format: ['Bìa cứng'] }] },
        c: { id: 'c', title: 'Sách C', authors: [], editions: [{ id: 'c1', is_upcoming: true, pub_date: '2026-12-20', issuers: ['Nhã Nam'], format: ['Bìa cứng'] }] }
    };
    const index = [
        { detail: 'data/book/a.json', updated_at: '2026-11-01 10:00' },
        { detail: 'data/book/b.json', updated_at: '2026-12-15 10:00' },
        { detail: 'data/book/c.json', updated_at: '2026-10-01 10:00' }
    ];
    const items = fb.roundupItems(month, index, (id) => books[id]);
    assert.deepEqual(items.map((i) => i.edition.id), ['a1', 'c1', 'b1']);
    assert.deepEqual(fb.roundupItems(week, index, (id) => books[id]).map((i) => i.edition.id), ['c1', 'b1']);

    const message = fb.buildRoundup(month, items);
    assert.match(message, /^📚 LỊCH PHÁT HÀNH THÁNG 12\/2026\n\n💬 \[MEMO\]/);
    assert.match(message, /🗓 Đã phát hành\n▫️ Sách A \(Tác giả A\): S100, 100 bản, Bìa da · Đông A · 530 🐳 · 05\/12/);
    assert.match(message, /⏳ Sắp phát hành\n▫️ Sách C: Bìa cứng · Nhã Nam · 20\/12\n▫️ Sách B: Bìa cứng · Nhã Nam/);
    assert.deepEqual(fb.lintMessage(message.replace('[MEMO]', 'ok')).problems, []);

    // Several editions of one book share a heading line.
    const twin = { ...books.a, editions: [books.a.editions[0], { id: 'a2', pub_date: '2026-12-06', issuers: ['Đông A'], format: ['Bìa mềm'], cover_price: '250k' }] };
    const grouped = fb.buildRoundup(month, fb.roundupItems(month, [index[0]], () => twin));
    assert.match(grouped, /▫️ Sách A \(Tác giả A\) – Đông A:\n   ↳ S100, 100 bản, Bìa da · 530 🐳 · 05\/12\n   ↳ Bìa mềm · 250 🐳 · 06\/12/);
});

test('bài cách nhau dưới 3 giờ thì cảnh báo', () => {
    const log = [{ book_id: 'x', created_at: '2026-12-11T12:00:00.000Z' }, { draft_id: 'roundup-2026-12', scheduled_for: '2026-12-12T13:00:00.000Z', created_at: '2026-12-11T01:00:00.000Z' }];
    assert.deepEqual(fb.nearbyPosts(log, new Date('2026-12-11T13:30:00Z')), ['x lúc 2026-12-11 19:00']);
    assert.deepEqual(fb.nearbyPosts(log, new Date('2026-12-12T11:00:00Z')), ['roundup-2026-12 lúc 2026-12-12 20:00']);
    assert.deepEqual(fb.nearbyPosts(log, new Date('2026-12-11T18:00:00Z')), []);
});

test('note không ảnh đăng thành bài chữ, log theo draft_id, chặn đăng lại', async (t) => {
    const id = 'note-zz-test';
    const draftFile = path.join(ROOT, fb.DRAFT_DIR, `${id}.md`);
    const logFile = path.join(ROOT, fb.LOG_FILE);
    const logBefore = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8') : null;
    t.after(() => {
        fs.rmSync(draftFile, { force: true });
        if (logBefore === null) fs.rmSync(logFile, { force: true });
        else fs.writeFileSync(logFile, logBefore);
    });
    fs.mkdirSync(path.dirname(draftFile), { recursive: true });
    const draft = { kind: 'note', id, editions: [], images: [], comment: '', message: `${fb.BODY_PLACEHOLDER}\n\n=====\n${fb.FOOTER_TEXT}` };
    fs.writeFileSync(draftFile, fb.serializeDraft(draft));
    assert.deepEqual(fb.parseDraft(fb.serializeDraft(draft)), { ...draft, book: '' });

    const calls = [];
    const fakeFetch = async (url, options) => {
        calls.push({ url: String(url), body: options.body });
        return { ok: true, json: async () => (new URL(url).pathname.endsWith('/feed') ? { id: 'page_note1' } : { permalink_url: 'https://facebook.com/p/2' }) };
    };
    const env = { FB_PAGE_ID: 'page', FB_PAGE_TOKEN: 'tok' };
    await assert.rejects(fb.publish(id, {}, env, fakeFetch), /Chưa viết nội dung/);

    fs.writeFileSync(draftFile, fb.serializeDraft({ ...draft, message: POST_TEXT }));
    const entry = await fb.publish(id, {}, env, fakeFetch);
    assert.equal(entry.kind, 'note');
    assert.equal(entry.draft_id, id);
    assert.equal(entry.book_id, undefined);
    assert.ok(!calls.some((c) => c.url.includes('/photos')));
    assert.equal(calls[0].body.get('attached_media[0]'), null);
    assert.ok(!calls.some((c) => c.url.includes('/comments')));
    await assert.rejects(fb.publish(id, {}, env, fakeFetch), /Bài này đã đăng/);
});

test('stats: lấy tương tác thật, trừ bình luận link của page, lưu lịch sử người theo dõi', async (t) => {
    const logFile = path.join(ROOT, fb.LOG_FILE);
    const statsFile = path.join(ROOT, fb.STATS_FILE);
    const logBefore = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8') : null;
    const statsBefore = fs.existsSync(statsFile) ? fs.readFileSync(statsFile, 'utf8') : null;
    t.after(() => {
        if (logBefore === null) fs.rmSync(logFile, { force: true }); else fs.writeFileSync(logFile, logBefore);
        if (statsBefore === null) fs.rmSync(statsFile, { force: true }); else fs.writeFileSync(statsFile, statsBefore);
    });
    fs.writeFileSync(logFile, JSON.stringify([
        { book_id: 'zz-none', editions: [], post_id: 'p1', permalink: 'https://facebook.com/p/1', scheduled_for: null, created_at: '2026-12-11T13:00:00.000Z', comment_id: 'c1' },
        { kind: 'roundup', draft_id: 'roundup-2026-12', editions: [], post_id: 'p2', permalink: '', scheduled_for: '2026-12-30T13:00:00.000Z', created_at: '2026-12-15T01:00:00.000Z' }
    ]));
    fs.writeFileSync(statsFile, JSON.stringify({ page: [{ date: '2026-12-08', followers: 100, likes: 90 }], posts: {} }));

    const fakeFetch = async (url) => {
        const u = new URL(url);
        if (u.pathname.endsWith('/insights')) {
            return { ok: false, status: 403, json: async () => ({ error: { message: 'missing read_insights', code: 10 } }) };
        }
        if (u.pathname.endsWith('/page')) return { ok: true, json: async () => ({ followers_count: 130, fan_count: 95 }) };
        return { ok: true, json: async () => ({ created_time: '2026-12-11T13:00:00+0000', reactions: { summary: { total_count: 12 } }, comments: { summary: { total_count: 3 } }, shares: { count: 4 } }) };
    };
    const result = await fb.collectStats({ FB_PAGE_ID: 'page', FB_PAGE_TOKEN: 'tok' }, fakeFetch, new Date('2026-12-16T05:00:00Z'));
    assert.equal(result.posts.length, 1);
    const [row] = result.posts;
    assert.deepEqual([row.reactions, row.comments, row.shares, row.interactions], [12, 2, 4, 18]);
    assert.deepEqual([row.published, row.weekday, row.hour, row.age_days], ['2026-12-11 20:00', 'T6', 20, 4]);
    assert.deepEqual(result.page, { followers: 130, likes: 95, change_7d: 30, since_first: { from: '2026-12-08', change: 30 } });
    assert.match(result.views.note, /read_insights/);
    assert.equal(result.views.errors.length, 3);
    assert.deepEqual(result.by_hour, { 20: { posts: 1, avg_interactions: 18 } });
    const saved = JSON.parse(fs.readFileSync(statsFile, 'utf8'));
    assert.deepEqual(saved.page.map((s) => s.date), ['2026-12-08', '2026-12-16']);
    assert.equal(saved.posts.p1.interactions, 18);
});

test('thay đổi người theo dõi 7 ngày', () => {
    const snaps = [{ date: '2026-12-01', followers: 50 }, { date: '2026-12-09', followers: 80 }, { date: '2026-12-16', followers: 100 }];
    assert.deepEqual(fb.followerChange(snaps, '2026-12-16'), { followers: 100, likes: undefined, change_7d: 20, since_first: { from: '2026-12-01', change: 50 } });
});

test('setup nhận token ở FB_PAGE_TOKEN; đã là Page token vĩnh viễn thì không làm gì', async () => {
    const env = { FB_APP_ID: 'app', FB_APP_SECRET: 'secret', FB_PAGE_TOKEN: 'tok' };
    const calls = [];
    const pageToken = async (url) => {
        calls.push(new URL(url).pathname);
        return { ok: true, json: async () => ({ data: { type: 'PAGE', expires_at: 0, is_valid: true } }) };
    };
    const result = await fb.setup(env, pageToken);
    assert.equal(result.saved, false);
    assert.match(result.note, /không cần setup lại/);
    assert.deepEqual(calls.map((p) => p.split('/').pop()), ['debug_token']);
    await assert.rejects(fb.setup({ FB_APP_ID: 'app', FB_APP_SECRET: 'secret' }, pageToken), /Chưa có token/);
    await assert.rejects(fb.setup({ FB_PAGE_TOKEN: 'tok' }, pageToken), /FB_APP_ID, FB_APP_SECRET/);
});
