const test = require('node:test');
const assert = require('node:assert/strict');
const news = require('./book-news');

const FANPAGES_MD = `
| Tên | URL | Tự động |
| --- | --- | --- |
| Đông A | https://www.facebook.com/dongabook | có |
| Nhã Nam | https://www.facebook.com/nhanampublishing | có |
| NXB Trẻ | https://www.facebook.com/trepublishinghouse | không |
| Rubik Book | https://www.facebook.com/Rubikbooks | |
`;
const pages = news.parseFanpages(FANPAGES_MD);
const NOW = Date.parse('2026-12-16T11:40:00Z'); // 18:40 VN

test('đọc fanpages.md: cột Tự động trống tính là có', () => {
    assert.deepEqual(pages.map((p) => [p.name, p.key, p.auto]), [
        ['Đông A', 'facebook.com/dongabook', true],
        ['Nhã Nam', 'facebook.com/nhanampublishing', true],
        ['NXB Trẻ', 'facebook.com/trepublishinghouse', false],
        ['Rubik Book', 'facebook.com/rubikbooks', true]
    ]);
});

test('chọn trang: mặc định trang tự động, gọi tên lấy cả trang không, all lấy hết', () => {
    assert.deepEqual(news.selectPages(pages, []).map((p) => p.name), ['Đông A', 'Nhã Nam', 'Rubik Book']);
    assert.deepEqual(news.selectPages(pages, ['nxb tre,', 'nha nam']).map((p) => p.name), ['NXB Trẻ', 'Nhã Nam']);
    assert.equal(news.selectPages(pages, ['all']).length, 4);
    assert.throws(() => news.selectPages(pages, ['Không Có']));
});

test('plan: lấy từ mốc lần trước (lùi 10 phút), không cứng 00:00; trang mới bắt đầu từ đầu ngày', () => {
    const state = { pages: { 'facebook.com/rubikbooks': { checked_until: '2026-12-15T12:00:00Z' } } };
    const plan = news.planBatches(news.selectPages(pages, []), state, NOW);
    assert.equal(plan.skip, false);
    // Rubik (mốc 19:00 VN hôm qua) và hai trang mới (00:00 VN) cách nhau > 30 phút: tách hai lô để không trả tiền bài thừa.
    assert.equal(plan.batches.length, 2);
    assert.equal(plan.batches[0].input.onlyPostsNewerThan, '2026-12-15T11:50:00');
    assert.deepEqual(plan.batches[0].pages.map((p) => p.name), ['Rubik Book']);
    assert.equal(plan.batches[1].input.onlyPostsNewerThan, '2026-12-15T17:00:00');
    assert.equal(plan.batches[1].input.startUrls.length, 2);
    assert.ok(plan.batches[0].input.resultsLimit >= 8 && plan.batches[0].input.resultsLimit <= 45);
});

test('plan: bỏ qua khi mọi trang vừa kiểm tra dưới 60 phút, --force thì vẫn chạy', () => {
    const recent = { checked_until: '2026-12-16T11:10:00Z' };
    const state = { pages: { 'facebook.com/dongabook': recent, 'facebook.com/nhanampublishing': recent, 'facebook.com/rubikbooks': recent } };
    const sel = news.selectPages(pages, []);
    assert.equal(news.planBatches(sel, state, NOW).skip, true);
    const forced = news.planBatches(sel, state, NOW, { force: true });
    assert.equal(forced.batches.length, 1);
    assert.equal(forced.batches[0].input.resultsLimit, 8);
});

test('plan: hoãn trang ít bài khi dự kiến chưa tới 1 bài mới, tối đa 24 giờ; gọi tên/--force/--since thì không hoãn', () => {
    const quiet = { posts: 7, days: 14 }; // 0.5 bài/ngày
    const busy = { posts: 140, days: 14 }; // 10 bài/ngày
    const state = { pages: {
        'facebook.com/dongabook': { checked_until: '2026-12-16T07:40:00Z', rate: quiet }, // 4 giờ trước: 0,08 bài
        'facebook.com/nhanampublishing': { checked_until: '2026-12-16T07:40:00Z', rate: busy },
        'facebook.com/rubikbooks': { checked_until: '2026-12-15T09:40:00Z', rate: { posts: 1, days: 14 } } // 26 giờ trước
    } };
    const sel = news.selectPages(pages, []);
    const plan = news.planBatches(sel, state, NOW, { defer: true });
    assert.deepEqual(plan.deferred.map((p) => p.name), ['Đông A']);
    assert.deepEqual(plan.batches.flatMap((b) => b.pages.map((p) => p.name)).sort(), ['Nhã Nam', 'Rubik Book']);
    assert.equal(news.planBatches(sel, state, NOW).deferred.length, 0);
    assert.equal(news.planBatches(sel, state, NOW, { defer: true, force: true }).deferred.length, 0);
    assert.equal(news.planBatches(sel, state, NOW, { defer: true, since: '2026-12-15' }).deferred.length, 0);
    // Trang chưa có số liệu tốc độ đăng thì luôn chạy.
    assert.equal(news.isDeferred({ checked_until: '2026-12-16T11:00:00Z' }, NOW), false);
    assert.equal(news.isDeferred({ checked_until: '2026-12-16T11:00:00Z', rate: { posts: 0, days: 0.5 } }, NOW), false);
});

test('plan: mọi trang đều hoãn thì bỏ qua lượt chạy', () => {
    const st = { checked_until: '2026-12-16T09:40:00Z', rate: { posts: 1, days: 14 } };
    const state = { pages: { 'facebook.com/dongabook': st, 'facebook.com/nhanampublishing': st, 'facebook.com/rubikbooks': st } };
    const plan = news.planBatches(news.selectPages(pages, []), state, NOW, { defer: true });
    assert.equal(plan.skip, true);
    assert.equal(plan.deferred.length, 3);
});

test('tốc độ đăng bài: cộng dồn rồi giữ khoảng 14 ngày gần nhất', () => {
    assert.deepEqual(news.updateRate(null, 3, 0.5), { posts: 3, days: 0.5 });
    assert.deepEqual(news.updateRate({ posts: 28, days: 14 }, 7, 1), { posts: 32.667, days: 14 });
    assert.deepEqual(news.updateRate({ posts: 1, days: 1 }, 2, 0), { posts: 1, days: 1 });
});

function batchFor(names, from, limit) {
    const sel = pages.filter((p) => names.includes(p.name));
    return {
        id: 'b1',
        pages: sel.map((p) => ({ name: p.name, key: p.key, from })),
        input: { startUrls: sel.map((p) => ({ url: p.url })), onlyPostsNewerThan: from.slice(0, 19), resultsLimit: limit }
    };
}

function ctx(extra = {}) {
    let r = 0; let f = 0;
    return { nextRef: () => `p${++r}`, nextFollowId: () => `f${++f}`, ...extra };
}

test('ingest: no_items là không có bài mới; bỏ bài trước mốc và bài đã thấy; chạm giới hạn thì tạo lô bổ sung', () => {
    const batch = batchFor(['Đông A', 'Nhã Nam', 'Rubik Book'], '2026-12-15T17:00:00.000Z', 2);
    const items = [
        { inputUrl: 'https://www.facebook.com/Rubikbooks', error: 'no_items', errorDescription: 'Empty or private data' },
        { inputUrl: 'https://www.facebook.com/dongabook', postId: '1', time: '2026-12-16T01:37:10.000Z', url: 'u1', text: 'THIÊN LONG BÁT BỘ đặt trước' },
        { inputUrl: 'https://www.facebook.com/nhanampublishing', postId: '2', time: '2026-12-16T11:00:00.000Z', url: 'u2', text: 'A' },
        { inputUrl: 'https://www.facebook.com/nhanampublishing', postId: '3', time: '2026-12-16T10:00:00.000Z', url: 'u3', text: 'B', media: [{ photo_image: { uri: 'img' } }] }
    ];
    const out = news.digestBatch(batch, items, ctx({ recentIds: { 'facebook.com/nhanampublishing': ['2'] } }));
    assert.equal(out.statuses['Rubik Book'].status, 'empty');
    assert.equal(out.statuses['Đông A'].status, 'ok');
    assert.equal(out.statuses['Nhã Nam'].status, 'capped');
    // Apify bills every row, including the no_items row of an empty page.
    assert.equal(out.charged, 4);
    assert.equal(out.statuses['Rubik Book'].seen, 0);
    assert.equal(out.statuses['Nhã Nam'].seen, 2);
    assert.deepEqual(out.posts.map((p) => [p.ref, p.id]), [['p1', '1'], ['p2', '3']]);
    assert.equal(out.posts[1].image, 'img');
    assert.equal(out.followups.length, 1);
    assert.deepEqual(out.followups[0].input, {
        startUrls: [{ url: 'https://www.facebook.com/nhanampublishing' }],
        onlyPostsNewerThan: '2026-12-15T17:00:00',
        onlyPostsOlderThan: '2026-12-16T10:00:00',
        resultsLimit: 2
    });
});

test('ingest: trang không có dữ liệu trả về là lỗi, không phải không có bài', () => {
    const out = news.digestBatch(batchFor(['Đông A'], '2026-12-15T17:00:00.000Z', 10), [], ctx());
    assert.equal(out.statuses['Đông A'].status, 'error');
});

const LOG_1512 = {
    month: '2026-12',
    days: {
        '2026-12-15': {
            runs: [{ at: '2026-12-15T12:04:00Z', source: 'chrome' }],
            pages: { 'Đông A': { status: 'ok', covered: true }, 'Rubik Book': { status: 'ok', covered: true } },
            items: [
                { page: 'Đông A', title: 'Thiên Long Bát Bộ', edition: '', tag: 'đặt trước', url: 'a1' },
                { page: 'Rubik Book', title: 'Shōgun', edition: '', tag: 'bản đặc biệt', url: 'r1' }
            ]
        }
    }
};

test('liên kết lịch sử: tựa đã ghi nhận hôm trước thành tin tiếp theo, không tính sách mới', () => {
    const reg = news.buildRegistry([LOG_1512]);
    const day = {};
    const added = news.applyRecord(day, reg, '2026-12-16', {
        run: { at: '2026-12-16T11:37:00Z', source: 'apify', posts: 30, usd: 0.21, batches: 1 },
        pages: { 'Đông A': { status: 'ok' }, 'Nhã Nam': { status: 'error', note: 'lỗi mạng' } },
        items: [
            { page: 'Đông A', title: 'Thiên long bát bộ', tag: 'đặt trước', url: 'a2' },
            { page: 'Đông A', title: 'THIÊN LONG BÁT BỘ', url: 'a3' },
            { page: 'Rubik Book', title: 'Shogun', url: 'r2', posted_at: '2026-12-15T14:00:24Z' },
            { page: 'Nhã Nam', title: '22/11/63', edition: 'trọn bộ 2 tập', url: 'n1' }
        ]
    });
    assert.equal(added.length, 3); // duplicate Đông A item in the same day is merged
    assert.equal(added[0].followup_of, '2026-12-15');
    assert.equal(added[1].followup_of, '2026-12-15'); // "Shōgun" and "Shogun" share one key
    assert.equal(added[2].followup_of, undefined);
    assert.equal(day.pages['Nhã Nam'].covered, false);

    const md = news.renderDay('2026-12-16', day, pages, { runs: 1, posts: 30, usd: 0.21 });
    assert.match(md, /\| Đông A \| ↻ \[Thiên long bát bộ\]\(a2\) \(đặt trước\) \|/);
    assert.match(md, /↻ \[Shogun\]\(r2\) \(đăng 15\/12 21:00\)/);
    assert.match(md, /\| Nhã Nam \| \[22\/11\/63\]\(n1\) \(trọn bộ 2 tập\)<br>Chưa kiểm tra — lỗi mạng \|/);
    assert.match(md, /ghi nhận lần đầu \[15\/12\]\(2026-12-15\.md\)/);
    assert.match(md, /Không duyệt \(tự theo dõi\): NXB Trẻ/);
});

test('lỗi ở lượt sau không xóa kết quả lượt trước trong ngày', () => {
    const day = {};
    news.applyRecord(day, new Map(), '2026-12-16', { run: { at: '2026-12-16T05:00:00Z' }, pages: { 'Đông A': { status: 'ok' } }, items: [] });
    news.applyRecord(day, new Map(), '2026-12-16', { run: { at: '2026-12-16T11:00:00Z' }, pages: { 'Đông A': { status: 'error', note: 'x' } }, items: [] });
    const md = news.renderDay('2026-12-16', day, pages, null);
    assert.match(md, /\| Đông A \| Kiểm tra chưa đủ — x \|/);
});

test('gợi ý tựa đã biết trong nội dung bài', () => {
    const reg = news.buildRegistry([LOG_1512]);
    assert.deepEqual(news.knownTitlesIn('Link đặt trước Thiên Long Bát Bộ!', 'Đông A', reg), ['Thiên Long Bát Bộ (ghi nhận 15/12)']);
    assert.deepEqual(news.knownTitlesIn('Shogun boxset', 'Nhã Nam', reg), ['Shōgun [Rubik Book] (ghi nhận 15/12)']);
    assert.deepEqual(news.knownTitlesIn('Không liên quan', 'Đông A', reg), []);
});

test('trang tháng liệt kê tựa theo ngày ghi nhận đầu tiên kèm các ngày có tin tiếp theo', () => {
    const log1612 = { month: '2026-12', days: { '2026-12-16': { items: [{ page: 'Đông A', title: 'Thiên Long Bát Bộ', url: 'a2' }] } } };
    const md = news.renderMonth('2026-12', news.buildRegistry([LOG_1512, log1612]), { runs: 2, posts: 40, usd: 0.3 });
    assert.match(md, /\| \[15\/12\]\(2026-12-15\.md\) \| Đông A \| \[Thiên Long Bát Bộ\]\(a1\) \(đặt trước\) \| \[16\/12\]\(2026-12-16\.md\) \|/);
    assert.match(md, /2 lượt, 40 bài/);
});

test('ước tính chi phí Apify theo bài + bộ lọc ngày + lượt chạy', () => {
    assert.equal(news.cost(36, 3), 0.255);
});
