const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'book-input.js'), 'utf8');
const names = [
    'normalizeText', 'parseCommaSeparatedLines', 'toTitleCase', 'authorIdentityName',
    'normalizeAuthorDisplayName', 'normalizeBookTitle', 'slugify',
    'getBookSlugFromFormData', 'getPrimaryAuthorName', 'getAuthorSlugFromFormData',
    'buildAuthorReviewPayload'
];
const context = vm.createContext({});
vm.runInContext(names.map((name) => {
    const match = source.match(new RegExp(`function ${name}\\([^]*?\\n}`));
    assert.ok(match, `Missing function ${name}`);
    return match[0];
}).join('\n'), context);
const formData = (values) => ({ get: (key) => values[key] || '' });

test('author roles stay lowercase and normalization is idempotent', () => {
    const display = context.normalizeAuthorDisplayName('  HỒ ANH THÁI (TUYỂN CHỌN)  ');
    assert.equal(display, 'Hồ Anh Thái (tuyển chọn)');
    assert.equal(context.normalizeAuthorDisplayName(display), display);
    assert.equal(context.normalizeAuthorDisplayName('NGUYỄN DU'), 'Nguyễn Du');
    for (const role of ['biên soạn', 'chủ biên', 'sưu tầm']) {
        assert.equal(context.normalizeAuthorDisplayName(`HỒ ANH THÁI (${role})`), `Hồ Anh Thái (${role})`);
    }
});

test('role display reuses the canonical author and preserves existing work links', () => {
    const existing = [{ id: 'ho-anh-thai', name: 'Hồ Anh Thái', work_ids: ['old-work'], note: 'keep' }];
    const data = formData({ authors: 'Hồ Anh Thái (tuyển chọn)', bookId: 'new-work' });
    const result = JSON.parse(JSON.stringify(context.buildAuthorReviewPayload(data, existing)));
    assert.deepEqual(result, { id: 'ho-anh-thai', name: 'Hồ Anh Thái', work_ids: ['old-work', 'new-work'], note: 'keep' });
    assert.deepEqual(existing[0].work_ids, ['old-work']);
});

test('author lookup and suggested book slug exclude the role suffix', () => {
    const data = formData({ authors: 'Hồ Anh Thái (tuyển chọn)', title: 'Văn Mới' });
    assert.equal(context.getAuthorSlugFromFormData(data), 'ho-anh-thai');
    assert.equal(context.getBookSlugFromFormData(data), 'ho-anh-thai-van-moi');
    assert.equal(context.getBookSlugFromFormData(formData({ bookId: 'existing-book', authors: 'Hồ Anh Thái (tuyển chọn)' })), 'existing-book');
});

test('DK keeps its acronym casing; other names are still title-cased', () => {
    for (const value of ['DK', 'dk', ' Dk ']) assert.equal(context.normalizeAuthorDisplayName(value), 'DK');
    assert.equal(context.normalizeAuthorDisplayName('dk (biên soạn)'), 'DK (biên soạn)');
    assert.equal(context.normalizeAuthorDisplayName('DKNY SMITH'), 'Dkny Smith');
});

test('inner capitals are kept while ordinary names are still normalized', () => {
    for (const name of ['MinaLima', 'Cormac McCarthy', 'John MacDonald']) {
        assert.equal(context.normalizeAuthorDisplayName(name), name);
    }
    assert.equal(context.normalizeAuthorDisplayName('NGUYỄN du'), 'Nguyễn Du');
    assert.equal(context.slugify('MinaLima'), 'minalima');
});

test('initials keep every letter capitalized without changing the author id', () => {
    for (const name of ['J.K. Rowling', 'J.R.R. Tolkien', 'George R.R Martin', 'A. B. Frost', 'J.M.G. Le Clézio']) {
        assert.equal(context.normalizeAuthorDisplayName(name), name);
    }
    assert.equal(context.normalizeAuthorDisplayName('J.k. Rowling'), 'J.K. Rowling');
    assert.equal(context.slugify('J.K. Rowling'), 'jk-rowling');
});

test('chữ viết tắt ngắn (AZ, VN) giữ nguyên khi gõ chữ thường lẫn hoa; chuỗi viết hoa toàn bộ vẫn chuẩn hóa', () => {
    assert.equal(context.toTitleCase('AZ Việt Nam'), 'AZ Việt Nam');
    assert.equal(context.toTitleCase('cty sách VN'), 'Cty Sách VN');
    assert.equal(context.toTitleCase('NHÃ NAM'), 'Nhã Nam');
    assert.equal(context.toTitleCase('AZ VIỆT NAM'), 'Az Việt Nam');
    assert.equal(context.toTitleCase('Az Việt Nam'), 'Az Việt Nam');
    assert.equal(context.toTitleCase(context.toTitleCase('AZ Việt Nam')), 'AZ Việt Nam');
});
