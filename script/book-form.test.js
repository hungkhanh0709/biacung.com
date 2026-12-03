const { test } = require('node:test');
const assert = require('node:assert');
const { diffValues, parseKeys, BUTTONS } = require('./book-form');

test('diffValues: bỏ qua thứ tự khóa, chỉ ra đúng trường lệch theo edition id', () => {
    const draft = { id: 'x', editions: [{ id: 'a', cover_price: '100k', format: ['Bìa cứng'] }] };
    assert.deepStrictEqual(diffValues(draft, { editions: [{ format: ['Bìa cứng'], cover_price: '100k', id: 'a' }], id: 'x' }), {});
    assert.deepStrictEqual(diffValues(draft, { id: 'x', editions: [{ id: 'a', cover_price: '90k', format: ['Bìa cứng'] }] }, 'saved'),
        { 'editions[a].cover_price': { draft: '100k', saved: '90k' } });
});

test('parseKeys: nhận danh sách nút lưu và chặn tên lạ', () => {
    assert.deepStrictEqual(parseKeys('detail, index', BUTTONS), ['detail', 'index']);
    assert.deepStrictEqual(parseKeys(undefined, BUTTONS), []);
    assert.throws(() => parseKeys('all', BUTTONS), /Không hỗ trợ "all"/);
});
