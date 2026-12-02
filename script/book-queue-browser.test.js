const { test } = require('node:test');
const assert = require('node:assert');
const { changedEditionIds, checklistEditionId } = require('./book-queue-browser');

const saved = { editions: [{ id: 'a', cover_price: '100k' }, { id: 'b', cover_price: '200k' }] };

test('changedEditionIds: sách mới xác minh mọi edition', () => {
    assert.deepStrictEqual(changedEditionIds(null, saved), ['a', 'b']);
});

test('changedEditionIds: chỉ edition mới hoặc khác baseline, bỏ qua thứ tự khóa', () => {
    const baseline = { editions: [{ cover_price: '100k', id: 'a' }] };
    assert.deepStrictEqual(changedEditionIds(baseline, saved), ['b']);
    assert.deepStrictEqual(changedEditionIds({ editions: [{ id: 'a', cover_price: '90k' }, saved.editions[1]] }, saved), ['a']);
});

test('changedEditionIds: không đổi gì thì vẫn xác minh edition đầu', () => {
    assert.deepStrictEqual(changedEditionIds(saved, saved), ['a']);
});

test('checklistEditionId: giữ edition đã chọn nếu thuộc lượt này', () => {
    assert.strictEqual(checklistEditionId('b', ['a', 'b']), 'b');
    assert.strictEqual(checklistEditionId('c', ['a', 'b']), 'a');
    assert.strictEqual(checklistEditionId(undefined, ['b']), 'b');
});
