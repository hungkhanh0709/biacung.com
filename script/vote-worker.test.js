const { test, mock, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DEVICE_A = '0f8c2a52-1b7e-4d1a-9c3e-2f6a7b8c9d01';
const DEVICE_B = '5a1d3c4e-7f80-4b2a-8c9d-0e1f2a3b4c5d';

// Pin the clock inside the Andersen poll's open window, so the tests keep
// passing after the real poll has closed (it closed on 26/12/2026).
before(() => mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-10T12:00:00+07:00') }));
after(() => mock.timers.reset());

async function loadWorker() {
    const { handleRequest, cleanOtherText } = await import('../worker/src/index.js');
    const { createSqliteD1 } = await import('../worker/dev/d1-sqlite.js');
    return { handleRequest, cleanOtherText, createSqliteD1 };
}

function voteRequest(body, { ip = '203.0.113.7', origin = 'https://biacung.com', contentType = 'application/json' } = {}) {
    const headers = { 'Content-Type': contentType, 'CF-Connecting-IP': ip };
    if (origin) headers.Origin = origin;
    return new Request('https://biacung.com/api/vote/andersen-s500', {
        method: 'POST',
        headers,
        body: typeof body === 'string' ? body : JSON.stringify(body)
    });
}

async function setup(extraEnv = {}) {
    const worker = await loadWorker();
    const env = { DB: worker.createSqliteD1(), IP_SALT: 'test-salt', ...extraEnv };
    const call = async (request) => {
        const response = await worker.handleRequest(request, env);
        return { status: response.status, body: await response.json(), headers: response.headers };
    };
    return { ...worker, env, call };
}

test('vote API: GET trả đủ 6 lựa chọn với số phiếu 0 khi chưa ai bình chọn', async () => {
    const { call } = await setup();
    const { status, body } = await call(new Request('https://biacung.com/api/vote/andersen-s500'));
    assert.equal(status, 200);
    assert.equal(body.total, 0);
    assert.deepEqual(Object.keys(body.counts), ['goat-leather', 'cow-leather', 'cloth', 'buckram', 'bonded-leather', 'other']);
    assert.ok(Object.values(body.counts).every((count) => count === 0));
});

test('vote API: mỗi thiết bị chỉ được 1 phiếu, phiếu thứ hai bị từ chối và không cộng dồn', async () => {
    const { call } = await setup();
    const first = await call(voteRequest({ device_id: DEVICE_A, option_id: 'cloth' }));
    assert.equal(first.status, 201);
    assert.equal(first.body.your_choice, 'cloth');
    assert.equal(first.body.results.counts.cloth, 1);

    const second = await call(voteRequest({ device_id: DEVICE_A, option_id: 'buckram' }));
    assert.equal(second.status, 409);
    assert.equal(second.body.error, 'already_voted');
    assert.equal(second.body.your_choice, 'cloth');
    assert.equal(second.body.results.total, 1);
    assert.equal(second.body.results.counts.buckram, 0);
});

test('vote API: thiết bị khác vẫn bình chọn được và kết quả cộng đúng', async () => {
    const { call } = await setup();
    await call(voteRequest({ device_id: DEVICE_A, option_id: 'goat-leather' }));
    const { body } = await call(voteRequest({ device_id: DEVICE_B, option_id: 'goat-leather' }));
    assert.equal(body.results.counts['goat-leather'], 2);
    assert.equal(body.results.total, 2);
});

test('vote API: chặn lựa chọn lạ, mã thiết bị sai, sai Content-Type và origin lạ', async () => {
    const { call } = await setup();
    assert.equal((await call(voteRequest({ device_id: DEVICE_A, option_id: 'gold' }))).status, 400);
    assert.equal((await call(voteRequest({ device_id: 'abc', option_id: 'cloth' }))).status, 400);
    assert.equal((await call(voteRequest('not json'))).status, 400);
    assert.equal((await call(voteRequest({ device_id: DEVICE_A, option_id: 'cloth' }, { contentType: 'text/plain' }))).status, 415);
    assert.equal((await call(voteRequest({ device_id: DEVICE_A, option_id: 'cloth' }, { origin: 'https://evil.example' }))).status, 403);
    assert.equal((await call(voteRequest({ device_id: DEVICE_A, option_id: 'cloth', pad: 'x'.repeat(5000) }))).status, 413);
});

test('vote API: "Khác" lưu ghi chú đã làm sạch, lựa chọn thường bỏ ghi chú', async () => {
    const { call, cleanOtherText } = await setup();
    assert.equal(cleanOtherText('  Bìa \n nhung\u0000 đỏ  ', 80), 'Bìa nhung đỏ');
    assert.equal(cleanOtherText('x'.repeat(200), 80).length, 80);
    const { status } = await call(voteRequest({ device_id: DEVICE_A, option_id: 'other', other_text: ' Bìa nhung ' }));
    assert.equal(status, 201);
});

test('vote API: giới hạn số phiếu từ cùng một IP', async () => {
    const { call } = await setup({ MAX_VOTES_PER_IP: '1' });
    assert.equal((await call(voteRequest({ device_id: DEVICE_A, option_id: 'cloth' }))).status, 201);
    const blocked = await call(voteRequest({ device_id: DEVICE_B, option_id: 'cloth' }));
    assert.equal(blocked.status, 429);
    const otherNetwork = await call(voteRequest({ device_id: DEVICE_B, option_id: 'cloth' }, { ip: '198.51.100.9' }));
    assert.equal(otherNetwork.status, 201);
});

test('vote API: bật Turnstile thì thiếu token bị từ chối, site key trả về cho trang', async () => {
    const { call } = await setup({ TURNSTILE_SECRET: 'secret', TURNSTILE_SITE_KEY: 'site-key' });
    const vote = await call(voteRequest({ device_id: DEVICE_A, option_id: 'cloth' }));
    assert.equal(vote.status, 403);
    assert.equal(vote.body.error, 'captcha_failed');
    const results = await call(new Request('https://biacung.com/api/vote/andersen-s500'));
    assert.equal(results.body.turnstile_site_key, 'site-key');
});

test('vote API: poll lạ trả 404, CORS chỉ mở cho localhost và biacung.com', async () => {
    const { call } = await setup();
    assert.equal((await call(new Request('https://biacung.com/api/vote/unknown'))).status, 404);
    const local = await call(new Request('https://biacung.com/api/vote/andersen-s500', { headers: { Origin: 'http://localhost:8000' } }));
    assert.equal(local.headers.get('access-control-allow-origin'), 'http://localhost:8000');
    const foreign = await call(new Request('https://biacung.com/api/vote/andersen-s500', { headers: { Origin: 'https://evil.example' } }));
    assert.equal(foreign.headers.get('access-control-allow-origin'), null);
});

test('vote API: lỗi database trả 503 để trang báo thử lại sau', async () => {
    const { handleRequest } = await loadWorker();
    const brokenDb = { prepare() { throw new Error('D1_ERROR: daily limit exceeded'); } };
    const originalError = console.error;
    console.error = () => {};
    try {
        const response = await handleRequest(new Request('https://biacung.com/api/vote/andersen-s500'), { DB: brokenDb });
        assert.equal(response.status, 503);
    } finally {
        console.error = originalError;
    }
});

test('poll Andersen S500: ảnh ví dụ và edition tham chiếu đều tồn tại trong dữ liệu', () => {
    const poll = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vote/andersen-s500.json'), 'utf8'));
    const ids = new Set(poll.options.map((option) => option.id));
    assert.equal(ids.size, poll.options.length);
    const refs = [poll.book, ...poll.options.map((option) => option.example).filter(Boolean)];
    refs.forEach((ref) => {
        assert.ok(fs.existsSync(path.join(ROOT, ref.image)), `missing image ${ref.image}`);
        const book = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/book', `${ref.book_id || ref.id}.json`), 'utf8'));
        assert.ok(book.editions.some((edition) => edition.id === ref.edition_id), `missing edition ${ref.edition_id}`);
    });
});

test('poll Chauchaubook: đủ 16 bìa vẽ tay 2026, ảnh và edition Chauchaubook đều tồn tại', () => {
    const poll = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vote/chauchaubook.json'), 'utf8'));
    const series = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/series/chauchaubook.json'), 'utf8'));
    assert.equal(poll.id, 'chauchaubook');
    assert.equal(poll.option_layout, 'cover');
    assert.equal(new Set(poll.options.map((option) => option.id)).size, poll.options.length);

    // Every Chauchaubook edition in the series is a choice, and nothing else.
    const expected = series.work_ids.flatMap((bookId) => {
        const book = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/book', `${bookId}.json`), 'utf8'));
        return book.editions.filter((edition) => (edition.series_ids || []).includes('chauchaubook')).map((edition) => edition.id);
    });
    assert.equal(poll.options.length, 16);
    assert.deepEqual(poll.options.map((option) => option.edition_id).sort(), expected.sort());

    poll.options.forEach((option) => {
        assert.ok(!option.allows_text, `${option.id} must not take free text`);
        assert.ok(fs.existsSync(path.join(ROOT, option.image)), `missing image ${option.image}`);
        const book = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/book', `${option.book_id}.json`), 'utf8'));
        const edition = book.editions.find((item) => item.id === option.edition_id);
        assert.ok(edition, `missing edition ${option.edition_id}`);
        assert.equal(edition.thumbnail, option.image, `${option.id} should use the edition thumbnail`);
    });
});

test('poll Chauchaubook: mở bình chọn đến hết 20/01/2027 (giờ Việt Nam)', async () => {
    const { getPoll, getPollStatus } = await import('../worker/src/polls.js');
    const poll = getPoll('chauchaubook');
    assert.ok(poll);
    assert.equal(getPollStatus(poll, new Date('2027-01-20T23:59:59+07:00')), 'open');
    assert.equal(getPollStatus(poll, new Date('2027-01-21T00:00:00+07:00')), 'closed');
});

test('vote API: poll Chauchaubook nhận phiếu, không lưu ghi chú và tách khỏi poll Andersen', async () => {
    const { call } = await setup();
    const request = (body) => new Request('https://biacung.com/api/vote/chauchaubook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.7', Origin: 'https://biacung.com' },
        body: JSON.stringify(body)
    });
    const vote = await call(request({ device_id: DEVICE_A, option_id: 'anna-karenina', other_text: 'x' }));
    assert.equal(vote.status, 201);
    assert.equal(vote.body.results.counts['anna-karenina'], 1);
    assert.equal(Object.keys(vote.body.results.counts).length, 16);
    assert.equal((await call(request({ device_id: DEVICE_B, option_id: 'goat-leather' }))).status, 400);

    // The same device can still vote in the other poll.
    assert.equal((await call(voteRequest({ device_id: DEVICE_A, option_id: 'cloth' }))).status, 201);
});
