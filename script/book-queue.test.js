const test = require('node:test');
const assert = require('node:assert/strict');
const q = require('./book-queue');

test('decode entity và trích thông số từ HTML Haravan', () => {
    const html = '<ul><li><span>T&aacute;c giả: Gustave Flaubert</span></li><li>Dịch giả: Mai Vũ Minh Khoa</li>'
        + '<li>K&iacute;ch thước: 16 x 24 cm</li><li>H&igrave;nh thức: B&igrave;a mềm</li><li>Gi&aacute; b&igrave;a: 180.000 VNĐ</li>'
        + '<li>M&atilde; ISBN: 978-632-635-334-1</li>'
        + '<li>S&aacute;ch do C&ocirc;ng ty Cổ phần Văn h&oacute;a Đ&ocirc;ng A v&agrave; NXB Văn học li&ecirc;n kết ấn h&agrave;nh</li></ul>';
    const specs = q.parseSpecs(q.htmlLines(html));
    assert.equal(specs.authors, 'Gustave Flaubert');
    assert.equal(specs.format, 'Bìa mềm');
    assert.equal(specs.isbn, '978-632-635-334-1');
    assert.equal(q.publisherFrom(specs), 'NXB Văn Học');
    assert.equal(q.normalizeSize(specs.size), '16 x 24');
    assert.equal(q.normalizeSize('18,5 x 26,5 cm'), '18,5 x 26,5');
});

test('giá bìa theo quy cách k/tr', () => {
    assert.equal(q.formatPrice(180000), '180k');
    assert.equal(q.formatPrice(1250000), '1tr250k');
    assert.equal(q.formatPrice(3000000), '3tr');
});

test('tên người bỏ cụm chung chung, tựa bỏ nhãn đặt trước/hậu tố', () => {
    assert.deepEqual(q.names('A. Havers, T. H. Robinson và một số họa sĩ khác'), ['A. Havers', 'T. H. Robinson']);
    assert.equal(q.cleanTitle('[ĐẶT TRƯỚC] Truyện cổ Andersen - Ấn bản đầy đủ (tặng postcard)'), 'Truyện cổ Andersen');
    assert.equal(q.cleanTitle('Bố già (bìa mềm) - 250'), 'Bố già');
});

test('published_at quy về ngày giờ VN', () => {
    assert.equal(q.vnDate('2026-11-23T07:33:12.419Z'), '2026-11-23');
    assert.equal(q.vnDate('2026-11-23T18:00:00Z'), '2026-11-24');
});

test('đọc bảng checklist thành item queue', () => {
    const md = '| STT | Sách | Giá |\n| --- | --- | ---: |\n| 1 | [Bà Bovary](https://sachdonga.vn/products/ba-bovary) | 180k |\n';
    assert.deepEqual(q.parseChecklist(md), [{ stt: 1, title: 'Bà Bovary', url: 'https://sachdonga.vn/products/ba-bovary', handle: 'ba-bovary', checklist: { 'Giá': '180k' } }]);
});

test('candidate chỉ điền trường trống, thêm ngày, giữ is_upcoming true của hồ sơ và đổi ID như form', () => {
    const book = { id: 'a-b', editions: [{ id: 'a-b-dong-a-bia-mem-180k', is_upcoming: true, pub_year: null, pub_date: null,
        issuers: ['Đông A'], format: ['Bìa mềm'], cover_price: '180k', page_count: null, translators: ['X'] }] };
    const web = { edition: { pub_date: '2026-11-23', is_upcoming: false, page_count: 460, translators: ['Y'], issuers: ['Đông A'],
        format: ['Bìa mềm'], cover_price: '180k' } };
    const r = q.candidateUpdate(book, 'a-b-dong-a-bia-mem-180k', web);
    const e = r.book.editions[0];
    assert.equal(e.id, 'a-b-2026-dong-a-bia-mem-180k');
    assert.deepEqual(r.idMap, { 'a-b-dong-a-bia-mem-180k': 'a-b-2026-dong-a-bia-mem-180k' });
    assert.equal(e.page_count, 460);
    assert.deepEqual(e.translators, ['X']);
    assert.equal(e.is_upcoming, true);
    assert.deepEqual(Object.keys(e).slice(1, 4), ['is_upcoming', 'pub_year', 'pub_date']);
    const plain = q.candidateUpdate({ id: 'c', editions: [{ id: 'c-x', is_upcoming: false, pub_year: null, cover_price: '90k' }] }, 'c-x', web);
    assert.equal('is_upcoming' in plain.book.editions[0], false);
    assert.deepEqual(r.conflicts.map((c) => c.field), ['translators']);
    assert.equal(book.editions[0].page_count, null);
});

test('bộ chọn item theo STT, khoảng, handle, từ khóa tựa không dấu', () => {
    const queue = { items: [
        { stt: 1, title: 'Bà Bovary', handle: 'ba-bovary' },
        { stt: 2, title: 'Đỉnh Gió Hú', handle: 'dinh-gio-hu' },
        { stt: 3, title: 'Đỉnh Gió Hú', handle: 'dinh-gio-hu-2026' },
        { stt: 4, title: 'Jane Eyre', handle: 'jane-eyre' }
    ] };
    const stts = (sel) => q.selectItems(queue, sel).map((i) => i.stt);
    assert.deepEqual(stts('4'), [4]);
    assert.deepEqual(stts('1-2'), [1, 2]);
    assert.deepEqual(stts('dinh-gio-hu-2026'), [3]);
    assert.deepEqual(stts('dinh gio hu'), [2, 3]);
    assert.deepEqual(stts('BÀ BOVARY'), [1]);
    assert.deepEqual(stts('eyre'), [4]);
    assert.deepEqual(stts('bo'), []);
});

test('checklist sạch: sort Sắp phát hành → mới → cũ → -, cập nhật theo bookId + giá, đánh lại STT', () => {
    const fs = require('fs');
    const os = require('os');
    const path = require('path');
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bq-')), 'clean.md');
    fs.writeFileSync(file, '# X\n\n## Danh sách đối chiếu\n\n| STT | Sách | Phát hành | Giá | Hình | Memo |\n| --- | --- | --- | ---: | :---: | --- |\n'
        + '| 1 | [A](../../../data/book/a.json) | Sắp phát hành | 100k | - | giữ memo |\n| 2 | [B](../../../data/book/b.json) | 2020 | 90k | - |  |\n\nCuối file\n');
    const book = { id: 'a', title: 'A', editions: [{ id: 'a-1' }] };
    const r1 = q.upsertCleanRow(file, book, { pub_year: 2019, pub_date: '2019-06-01', cover_price: '100k', gellery_imgs: ['x.jpg'] });
    assert.deepEqual(r1, { inserted: false, stt: 2, total: 2 }); // A có ngày 2019 đứng sau B 2020
    q.upsertCleanRow(file, { id: 'c', title: 'C', editions: [{}] }, { pub_year: null, cover_price: '' });
    q.upsertCleanRow(file, { id: 'd', title: 'D', editions: [{}] }, { is_upcoming: true, cover_price: '50k' });
    const rows = fs.readFileSync(file, 'utf8').split('\n').filter((l) => /^\| \d/.test(l));
    assert.deepEqual(rows, [
        '| 1 | [D](../../../data/book/d.json) | Sắp phát hành | 50k | - |  |',
        '| 2 | [B](../../../data/book/b.json) | 2020 | 90k | - |  |',
        '| 3 | [A](../../../data/book/a.json) | 01/06/2019 | 100k |  | giữ memo |',
        '| 4 | [C](../../../data/book/c.json) | - | - | - |  |'
    ]);
    assert.ok(fs.readFileSync(file, 'utf8').endsWith('\nCuối file\n'));
    assert.ok(q.compareRelease('Sắp phát hành', '2030') < 0 && q.compareRelease('2021', '12/2020') < 0
        && q.compareRelease('01/05/2020', '05/2020') < 0 && q.compareRelease('2018', '-') < 0);
});

test('--pub-date thay ngày suy từ published_at, chỉ nhận ngày đầy đủ và bản đã phát hành', () => {
    const web = { edition: { pub_date: '2026-11-06', is_upcoming: false } };
    assert.equal(q.applyPubDate(web, undefined), web);
    assert.equal(q.applyPubDate(web, '10/07/2024').edition.pub_date, '2024-07-10');
    assert.equal(web.edition.pub_date, '2026-11-06');
    assert.throws(() => q.applyPubDate(web, '07/2024'));
    assert.throws(() => q.applyPubDate(web, '31/02/2024'));
    assert.throws(() => q.applyPubDate({ edition: { is_upcoming: true } }, '10/07/2024'));
});

test('chung ISBN: chọn ấn bản đúng giá, không khớp ấn bản khác giá', () => {
    const base = { isbn: 'X', issuers: ['Đông A'] };
    const book = { id: 'b', title: 'Tựa', authors: ['A'], editions: [
        { ...base, id: 'buckram', cover_price: '3tr900k', format: ['Bìa buckram'] },
        { ...base, id: 'ao-om', cover_price: '1900k', format: ['Bìa cứng áo ôm'] }] };
    const web = (price) => ({ title: 'Tựa', edition: { ...base, authors: ['A'], cover_price: price, format: ['Bìa cứng'] } });
    assert.equal(q.matchLocal({ title: 'Tựa' }, web('1tr900k'), [book]).edition_id, 'ao-om');
    assert.equal(q.matchLocal({ title: 'Tựa' }, web('990k'), [book]).action, 'add-edition');
    book.editions[1].cover_price = '1tr2';
    assert.equal(q.matchLocal({ title: 'Tựa' }, web('1tr200k'), [book]).edition_id, 'ao-om');
});

test('--take lấy giá web cho đúng trường được chỉ định và đổi edition ID', () => {
    const book = { id: 'b', editions: [{ id: 'b-2026-bia-cung-1tr', pub_year: 2026, format: ['Bìa cứng'], cover_price: '1tr', size_cm: '24 x 16' }] };
    const web = { edition: { cover_price: '990k', size_cm: '16 x 24', pub_date: '2026-09-30', is_upcoming: false } };
    const kept = q.candidateUpdate(book, 'b-2026-bia-cung-1tr', web);
    assert.equal(kept.book.editions[0].cover_price, '1tr');
    const taken = q.candidateUpdate(book, 'b-2026-bia-cung-1tr', web, ['cover_price']);
    assert.equal(taken.book.editions[0].cover_price, '990k');
    assert.equal(taken.book.editions[0].size_cm, '24 x 16');
    assert.equal(taken.editionId, 'b-2026-bia-cung-990k');
});

test('tên người bỏ cụm vai trò đi kèm, không tách thành tên giả', () => {
    assert.deepEqual(q.names('Nguyễn Minh dịch, giới thiệu'), ['Nguyễn Minh']);
    assert.deepEqual(q.names('Hoa Bằng, Phạm Trọng Điềm, Trần Văn Giáp biên dịch và chú giải'), ['Hoa Bằng', 'Phạm Trọng Điềm', 'Trần Văn Giáp']);
    assert.deepEqual(q.names('Mai Anh dịch từ nguyên tác tiếng Pháp'), ['Mai Anh']);
    assert.deepEqual(q.names('Lê Dịch, Trần Giới'), ['Lê Dịch', 'Trần Giới']);
});

test('thông số dạng gạch đầu dòng vẫn đọc được', () => {
    const specs = q.parseSpecs(['• Tác giả: DK', '- Người dịch: Nguyễn Minh', '• Số trang: 352']);
    assert.deepEqual([specs.authors, specs.translators, specs.pages], ['DK', 'Nguyễn Minh', '352']);
});

test('giá bìa chỉ lấy số tiền đầu tiên, không nối số tập phía sau', () => {
    assert.equal(q.vnd('1.200.000đ/ trọn bộ 2 tập'), 1200000);
    assert.equal(q.vnd('690.000 đ'), 690000);
    assert.equal(q.vnd('150000'), 150000);
    assert.equal(q.vnd(''), null);
});

test('báo edition có detail không phải danh sách phẳng', () => {
    const book = { editions: [
        { id: 'ok', detail: '- Một.\n\n- Hai.' }, { id: 'rong', detail: '' },
        { id: 'cau-dan', detail: 'Có các điểm sau:\n- Một.' }, { id: 'thut-dong', detail: '- Hộp:\n - Cuốn một.' }
    ] };
    assert.deepEqual(q.detailIssues(book), ['cau-dan', 'thut-dong']);
    assert.deepEqual(q.detailIssues(undefined), []);
});

test('tách "Minh họa:" gộp chung dòng tác giả', () => {
    const specs = q.parseSpecs(['Tác giả: Johanna Spyri. Minh họa: Elena Selivanova']);
    assert.deepEqual(q.names(specs.authors), ['Johanna Spyri']);
    assert.deepEqual(q.names(specs.illustrators), ['Elena Selivanova']);
});

test('lấy giá và khối lượng đúng loại bìa của sản phẩm', () => {
    const hard = q.bindingOf('Khát vọng sống (Bìa cứng)');
    assert.equal(q.vnd(q.byBinding('195.000đ/bìa mềm, 268.000đ/bìa cứng', hard)), 268000);
    assert.equal(q.vnd(q.byBinding('Bìa cứng: 260.000đ; Bìa mềm: 190.000đ', hard)), 260000);
    assert.equal(q.byBinding('800gr/bìa mềm, 1000gr/bìa cứng', hard), '1000gr/bìa cứng');
    assert.equal(q.byBinding('1,5 kg', hard), '1,5 kg');
    assert.equal(q.byBinding('280.000đ', hard), '280.000đ');
});

test('"Bìa cứng, có áo" là Bìa cứng áo ôm và khớp hồ sơ ghi Bìa cứng', () => {
    const labels = ['Bìa cứng', 'Bìa cứng áo ôm'];
    assert.deepEqual(q.matchFormat('Bìa cứng, có áo. In màu toàn bộ', labels), ['Bìa cứng áo ôm']);
    assert.deepEqual(q.matchFormat('Bìa cứng, có bìa áo in metalize', labels), ['Bìa cứng áo ôm']);
    assert.deepEqual(q.matchFormat('Bìa cứng', labels), ['Bìa cứng']);
    const book = { id: 'b', title: 'Tựa', authors: ['A'], editions: [{ id: 'cung', cover_price: '280k', issuers: ['Đông A'], format: ['Bìa cứng'] }] };
    const web = { title: 'Tựa', edition: { authors: ['A'], issuers: ['Đông A'], format: ['Bìa cứng áo ôm'], cover_price: '280k', isbn: null } };
    assert.equal(q.matchLocal({ title: 'Tựa' }, web, [book]).edition_id, 'cung');
});

test('--add ép thêm edition vào sách chỉ định', () => {
    const books = [{ id: 'b', editions: [] }];
    const forced = q.forceAdd({ action: 'update-edition', edition_id: 'x', candidates: [] }, 'b', books);
    assert.equal(forced.action, 'add-edition');
    assert.equal(forced.edition_id, null);
    assert.equal(forced.book_id, 'b');
    assert.throws(() => q.forceAdd({}, 'khong-co', books), /Không thấy sách/);
});

test('đọc nhãn "Hình thức bìa"', () => {
    assert.equal(q.parseSpecs(['Hình thức bìa: Bìa cứng, có áo']).format, 'Bìa cứng, có áo');
});
