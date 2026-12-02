// Checklist queue helper: checklist .md → queue .json, compact web facts, local match and raw draft prep.
// It never writes data/book/* or indexes: saving still goes through the book-input form (book-queue-browser.js).
const fs = require('fs');
const path = require('path');
const publication = require('../assets/js/publication-date');
const bookFormat = require('../assets/js/book-format');
const intake = require('./book-intake');

const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'data/_raw');
const SKILL_DIR = path.join(ROOT, '.claude/skills/book-intake');
const CAPTION_FORMAT = path.join(SKILL_DIR, 'references/caption-format.md');
const STATUSES = ['TODO', 'IN_PROGRESS', 'DONE', 'SKIP', 'ERROR'];
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const empty = (v) => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
const slug = (value) => String(value || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');

// ---------- parsing helpers (pure, tested) ----------
const MARKS = { acute: '́', grave: '̀', tilde: '̃', circ: '̂', uml: '̈' };
const NAMED = { nbsp: ' ', amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', ndash: '–', mdash: '—', hellip: '…',
    rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', times: '×' };
function decodeEntities(text) {
    return String(text || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, name) => {
        if (name[0] === '#') return String.fromCodePoint(name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1)));
        if (NAMED[name]) return NAMED[name];
        const m = /^([a-zA-Z])(acute|grave|tilde|circ|uml)$/.exec(name);
        return m ? (m[1] + MARKS[m[2]]).normalize('NFC') : all;
    });
}
function htmlLines(html) {
    return decodeEntities(String(html || '')
        .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
        .replace(/<br\s*\/?>|<\/(li|p|div|h\d|tr)>/gi, '\n')
        .replace(/<[^>]+>/g, ''))
        .split('\n').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
// "Tác giả: A. Minh họa: B" gộp một dòng: tách trước nhãn vai trò đi kèm dấu ":".
const EMBEDDED_LABEL = /[.;,]\s+(?=(?:minh họa|minh hoạ|họa sĩ|hoạ sĩ|người dịch|dịch giả|hiệu đính)\s*:)/i;
const SPEC_KEYS = [
    ['authors', /^tác giả$/i], ['translators', /^(dịch giả|người dịch|biên dịch)$/i],
    ['proofreaders', /^(người )?hiệu đính$/i], ['illustrators', /^(minh họa|minh hoạ|họa sĩ|hoạ sĩ)$/i], ['size', /^(kích thước|khổ sách|khổ)$/i],
    ['pages', /^số trang$/i], ['format', /^(hình thức( bìa)?|loại bìa)$/i], ['price', /^giá bìa$/i],
    ['weight', /^(trọng lượng|khối lượng)$/i], ['isbn', /^(mã )?isbn$/i], ['sku', /^mã sản phẩm$/i],
    ['publisher', /^(nhà xuất bản|nxb)$/i], ['year', /^năm (xuất bản|phát hành)$/i]
];
// Một số trang ghi khổ không có dấu hai chấm: "Kích thước 15.5 x 22 cm".
const SIZE_NO_COLON = /^(?:kích thước|khổ sách|khổ)\s+(\d+(?:[.,]\d+)?\s*(?:cm)?\s*[x×*]\s*\d.*)$/i;
function parseSpecs(lines) {
    const specs = {};
    for (const raw of lines.flatMap((l) => l.normalize('NFC').split(EMBEDDED_LABEL))) {
        const line = raw.replace(/^[•·*+–-]\s*/, '');
        const m = /^([^:]{2,30}):\s*(.+)$/.exec(line);
        if (m) {
            const entry = SPEC_KEYS.find(([, re]) => re.test(m[1].trim()));
            if (entry && !specs[entry[0]]) specs[entry[0]] = m[2].trim();
        } else if (!specs.size && SIZE_NO_COLON.test(line)) {
            specs.size = SIZE_NO_COLON.exec(line)[1];
        } else if (!specs.imprint && /^(sách do .+|công ty .+ và (nxb|nhà xuất bản) .+) (liên kết )?(ấn hành|phát hành|xuất bản)/i.test(line)) {
            specs.imprint = line;
        }
    }
    // "Nguyễn Du. Nguyễn Thạch Giang khảo đính và chú giải": tách tác giả và người hiệu đính.
    const edited = /^(.*\p{L}{2,})\.\s+(\p{Lu}[^.,;]+?)\s+(?:khảo đính|hiệu đính)(?:\s+và\s+chú\s+(?:giải|thích))?\.?$/u.exec(specs.authors || '');
    if (edited) {
        specs.authors = edited[1];
        specs.proofreaders ||= edited[2];
    }
    return specs;
}
function formatPrice(vnd) {
    const n = Math.round(Number(vnd) / 1000);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n < 1000) return `${n}k`;
    const tr = Math.floor(n / 1000), k = n % 1000;
    return k ? `${tr}tr${k}k` : `${tr}tr`;
}
// Chỉ lấy số tiền đầu tiên: "1.200.000đ/ trọn bộ 2 tập" không được nối số tập vào giá.
const vnd = (text) => { const m = /\d+(?:[.,\s]\d{3}(?!\d))*/.exec(String(text || '')); return m ? Number(m[0].replace(/\D/g, '')) : null; };
const intOf = (text) => { const m = /\d[\d.,]*/.exec(String(text || '')); return m ? Number(m[0].replace(/[.,]/g, '')) : null; };
// Bộ nhiều tập ghi "tập 1 - 596, tập 2 - 600": cộng số trang; "2040 trang (bộ 5 tập)" lấy số đầu.
function pageCount(text) {
    const volumes = [...String(text || '').matchAll(/(?:tập|quyển)\s*\d+\s*[-–:]\s*([\d.]+)/giu)];
    return volumes.length > 1 ? volumes.reduce((sum, m) => sum + Number(m[1].replace(/\./g, '')), 0) : intOf(text);
}
// Web hay ghi kèm vai trò ("Nguyễn Minh dịch, giới thiệu"): bỏ cụm vai trò viết thường, giữ tên.
const ROLE = '(?:biên dịch|chuyển ngữ|dịch(?: từ [^,;]+)?|giới thiệu|chú giải|chú thích|hiệu đính|khảo đính|tuyển chọn|biên soạn|minh họa|minh hoạ)';
const ROLE_ONLY = new RegExp(`^${ROLE}(?: ${ROLE})*\\.?$`);
const ROLE_TAIL = new RegExp(`(?: ${ROLE})+\\.?$`);
// Dữ liệu hiện có ghi tên người không kèm học hàm/học vị ("TS. Vũ Văn Liên" → "Vũ Văn Liên").
const HONORIFIC = /^(?:(?:GS|PGS|TSKH|TS|ThS)\.\s*)+/;
// Quy ước tên người theo vai trò: viết cách các chữ tắt ("H. J. Hord").
const spaceInitials = (name) => name.replace(/(\p{Lu})\.(?=\p{Lu})/gu, '$1. ');
// Web hay ghi liền "H.G.Wells": tách họ để form viết hoa đúng ("H.G. Wells").
const spaceSurname = (name) => name.replace(/\.(?=\p{Lu}\p{Ll})/gu, '. ');
const names = (text) => String(text || '').normalize('NFC').replace(/\s+/g, ' ').split(/\s*(?:,|;|\s&\s|\svà\s|\s[-–]\s)\s*/)
    .map((s) => s.trim().replace(HONORIFIC, '')).filter((s) => !ROLE_ONLY.test(s)).map((s) => s.replace(ROLE_TAIL, '').trim().replace(/(?<![JS]r)(?<=\p{L}{2})\.$/u, ''))
    .filter((s) => s && !/^(một số|nhiều|các)(\s|$)/i.test(s));
function normalizeSize(text) {
    const nums = String(text || '').replace(/cm/gi, '').split(/\s*[x×*]\s*/i).map((s) => s.trim()).filter(Boolean);
    return nums.length >= 2 && nums.every((n) => /^\d+([.,]\d+)?$/.test(n)) ? nums.join(' x ') : '';
}
function formatLabels() {
    const text = fs.readFileSync(CAPTION_FORMAT, 'utf8');
    const section = text.slice(text.indexOf('## Format'));
    return [...section.matchAll(/^\| ([^|]+?) \| \d+ \|/gm)].map((m) => m[1].trim());
}
function matchFormat(raw, labels) {
    const text = String(raw || '').normalize('NFC').trim().toLocaleLowerCase('vi');
    // Người dùng chốt: "Bìa cứng/mềm, có (bìa) áo" trên web là Format `Bìa cứng áo ôm` / `Bìa mềm áo ôm`.
    const boxed = /^bìa (cứng|mềm),?\s*(\d+\s+(tập|quyển|cuốn),?\s*)?(có\s+|kèm\s+)?hộp(?![\p{L}])/u.exec(text);
    const jacket = /^bìa (cứng|mềm)(?:,?\s*(?:có\s+)?(?:bìa\s+)?áo|(?![\p{L}]).*,\s*(?:có|kèm)\s+(?:bìa\s+)?áo)(?![\p{L}])/u.exec(text);
    const wanted = jacket ? `bìa ${jacket[1]} áo ôm`
        : boxed ? `boxset, bìa ${boxed[1]}` : text.replace(/[,.]\s*(?:ruột in|in (?:màu|hai màu|2 màu|bốn màu|4 màu))(?![\p{L}]).*$/u, '');
    const hit = labels.find((label) => label.toLocaleLowerCase('vi') === wanted);
    return hit ? [hit] : [];
}
// Loại bìa của sản phẩm đang xét: tên sản phẩm trước, rồi dòng hình thức.
function bindingOf(...texts) {
    for (const text of texts) {
        const m = /bìa (cứng|mềm)/i.exec(String(text || '').normalize('NFC'));
        if (m) return `bìa ${m[1].toLocaleLowerCase('vi')}`;
    }
    return '';
}
// Một dòng ghi nhiều loại bìa ("195.000đ/bìa mềm, 268.000đ/bìa cứng"): lấy đúng phần của loại đang xét.
function byBinding(text, binding) {
    if (!text || !binding) return text;
    const parts = String(text).normalize('NFC').split(/\s*;\s*|,\s+/);
    return parts.find((part) => part.toLocaleLowerCase('vi').includes(binding)) || text;
}
function publisherFrom(specs) {
    const raw = specs.publisher || (/(NXB|Nhà xuất bản)\s+(.+?)\s*(liên kết|ấn hành|phát hành|xuất bản)/i.exec(specs.imprint || '') || [])[2];
    if (!raw) return '';
    const name = raw.replace(/^(NXB|Nhà xuất bản)\s+/i, '').trim();
    return 'NXB ' + name.split(/\s+/).map((w) => w[0].toLocaleUpperCase('vi') + w.slice(1)).join(' ');
}
// Bộ nhiều tập liệt kê ISBN từng tập: không ghi vào trường isbn của edition.
function singleIsbn(text) {
    const value = String(text || '').trim();
    if (!value || /tập/i.test(value.normalize('NFC')) || (value.match(/97[89][- ]?\d/g) || []).length > 1) return null;
    return value;
}
function vnDate(iso) {
    if (!iso) return null;
    const d = new Date(Date.parse(iso) + 7 * 3600 * 1000);
    return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}
function buildEditionId(bookId, edition) {
    const year = String(publication.getEditionYear(edition) ?? '');
    const issuers = Array.isArray(edition.issuers) ? edition.issuers.join(' ') : (edition.issuers || '');
    const format = bookFormat.list(edition.format).sort((a, b) => a.localeCompare(b, 'vi')).join(' ');
    return slug([bookId, year, issuers, format, edition.cover_price || ''].filter(Boolean).join(' '));
}
function cleanTitle(title) {
    // Khoảng năm trong tựa ("Văn mới 2009 - 2010") không phải hậu tố giá/phụ đề: giữ lại.
    return String(title || '').normalize('NFC').replace(/\[.*?\]|\(.*?\)/g, ' ')
        .replace(/\b((?:19|20)\d{2})\s+-\s+(?=(?:19|20)\d{2}\b)/g, '$1\u0000')
        .replace(/\s+-\s+\d+\s*$/, '').replace(/^văn mới\s*-\s*/i, '')
        .replace(/^\s*sách trinh thám cổ điển\s*:\s*/i, '')
        .replace(/\s+-\s+.*$/, '').replace(/\u0000/g, ' - ').replace(/\s+/g, ' ').trim();
}

// ---------- checklist ↔ queue ----------
// Hai file mỗi list: checklist-<list>-raw.md (đầu vào thô, xóa dần dòng đã nhập) + queue -raw.json,
// và checklist-<list>.md (bản sạch, đã đối chiếu hồ sơ, giữ lâu dài).
function listPaths(name = 'dong-a-pho-thong') {
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error('Tên list không hợp lệ.');
    return { md: path.join(SKILL_DIR, `checklist-${name}-raw.md`), json: path.join(SKILL_DIR, `checklist-${name}-raw.json`),
        clean: path.join(SKILL_DIR, `checklist-${name}.md`) };
}
function splitRow(line) { return line.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim()); }
function parseChecklist(markdown) {
    const items = [];
    let header = null;
    for (const line of markdown.split('\n')) {
        if (!line.trim().startsWith('|')) { header = null; continue; }
        const cells = splitRow(line);
        if (!header) { header = cells; continue; }
        if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
        const row = Object.fromEntries(header.map((h, i) => [h, cells[i] ?? '']));
        const link = /^\[(.+)\]\((https?:\/\/[^)]+)\)$/.exec(row['Sách'] || '');
        if (!link) continue;
        const handle = (/\/products\/([^/?#]+)/.exec(link[2]) || [])[1] || '';
        const { STT, 'Sách': _, ...checklist } = row;
        items.push({ stt: Number(STT), title: link[1], url: link[2], handle, checklist });
    }
    return items;
}
function importQueue(list) {
    const p = listPaths(list);
    const previous = fs.existsSync(p.json) ? read(p.json) : { items: [] };
    const keep = new Map(previous.items.map((item) => [item.url, item]));
    const items = parseChecklist(fs.readFileSync(p.md, 'utf8')).map((item) => {
        const old = keep.get(item.url) || {};
        return { ...item, status: old.status || 'TODO', ...pick(old, ['book_id', 'edition_id', 'action', 'note', 'done_at']) };
    });
    write(p.json, { source: path.relative(ROOT, p.md), updated_at: new Date().toISOString(), items });
    return { queue: path.relative(ROOT, p.json), total: items.length, counts: counts(items) };
}
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const counts = (items) => Object.fromEntries(STATUSES.map((s) => [s, items.filter((i) => i.status === s).length]).filter(([, n]) => n));
function loadQueue(list) {
    const p = listPaths(list);
    if (!fs.existsSync(p.json)) importQueue(list);
    return { p, queue: read(p.json) };
}
// Bộ chọn: STT "12", khoảng "3-7", handle "ba-bovary", hoặc từ khóa tựa (không phân biệt dấu/hoa thường).
function selectItems(queue, selector) {
    const s = String(selector).trim();
    const range = /^(\d+)\s*-\s*(\d+)$/.exec(s);
    if (range) return queue.items.filter((i) => i.stt >= Number(range[1]) && i.stt <= Number(range[2]));
    if (/^\d+$/.test(s)) return queue.items.filter((i) => i.stt === Number(s));
    const byHandle = queue.items.filter((i) => i.handle === s);
    if (byHandle.length) return byHandle;
    const words = slug(s).split('-').filter(Boolean);
    const exact = queue.items.filter((i) => slug(i.title) === slug(s));
    return exact.length ? exact : queue.items.filter((i) => { const t = `-${slug(i.title)}-`; return words.every((w) => t.includes(`-${w}-`)); });
}
function findItem(queue, key) {
    const items = selectItems(queue, key);
    if (!items.length) throw new Error(`Không thấy item "${key}" trong queue.`);
    if (items.length > 1) {
        throw new Error(`"${key}" khớp ${items.length} item, chỉ định STT: ${items.slice(0, 10).map((i) => `${i.stt} ${i.title} (${i.url})`).join('; ')}`);
    }
    return items[0];
}
function releaseText(edition) {
    if (edition.is_upcoming) return 'Sắp phát hành';
    const date = publication.normalizePubDate(edition.pub_date);
    return date ? date.split('-').reverse().join('/') : edition.pub_year ? String(edition.pub_year) : '-';
}
// Quy ước sort: `Sắp phát hành` trên cùng → có ngày (mới → cũ) → `-`; cùng khóa giữ thứ tự.
function releaseKey(text) {
    const t = String(text || '').trim();
    let m;
    if (/^sắp phát hành$/i.test(t)) return [0, 0, 0, 0];
    if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t))) return [1, +m[3], +m[2], +m[1]];
    if ((m = /^(\d{1,2})\/(\d{4})$/.exec(t))) return [1, +m[2], +m[1], 0];
    if ((m = /^(\d{4})$/.exec(t))) return [1, +m[1], 0, 0];
    return [2, 0, 0, 0];
}
function compareRelease(a, b) {
    const x = releaseKey(a), y = releaseKey(b);
    if (x[0] !== y[0]) return x[0] - y[0];
    for (let i = 1; i < 4; i += 1) if (x[i] !== y[i]) return y[i] - x[i];
    return 0;
}
// Bảng đầu tiên sau "## Danh sách đối chiếu" của checklist sạch: sửa dòng qua mutate, sort, đánh lại STT.
function rewriteCleanTable(file, mutate = () => {}) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    const section = lines.findIndex((l) => /^## Danh sách đối chiếu/.test(l));
    const head = lines.findIndex((l, i) => i > section && /^\|\s*STT\s*\|/.test(l));
    if (section < 0 || head < 0) throw new Error(`${path.relative(ROOT, file)} thiếu bảng "Danh sách đối chiếu".`);
    const header = splitRow(lines[head]);
    let end = head + 2;
    while (end < lines.length && lines[end].trim().startsWith('|')) end += 1;
    const rows = lines.slice(head + 2, end).map((l) => Object.fromEntries(header.map((h, i) => [h, splitRow(l)[i] ?? ''])));
    mutate(rows, header);
    const sorted = rows.map((r, i) => [r, i]).sort((a, b) => compareRelease(a[0]['Phát hành'], b[0]['Phát hành']) || a[1] - b[1]).map(([r]) => r);
    sorted.forEach((r, i) => { r.STT = String(i + 1); });
    lines.splice(head + 2, end - head - 2, ...sorted.map((r) => `| ${header.map((h) => r[h]).join(' | ')} |`));
    fs.writeFileSync(file, lines.join('\n'));
    return { total: sorted.length };
}
// Thêm/cập nhật một dòng theo bookId + giá.
function upsertCleanRow(file, book, edition, { memo, previousPrice } = {}) {
    let row, inserted;
    const { total } = rewriteCleanTable(file, (rows, header) => {
        const link = `../../../data/book/${book.id}.json`;
        const values = { 'Sách': `[${edition.title || book.title}](${link})`, 'Phát hành': releaseText(edition),
            'Giá': edition.cover_price || '-', 'Hình': (edition.gellery_imgs || []).length ? '' : '-' };
        const prices = new Set([edition.cover_price, previousPrice].filter(Boolean));
        const sameBook = rows.filter((r) => r['Sách'].includes(`(${link})`));
        // Dòng khớp giá nhưng mang đúng ngày của một edition khác cùng giá là dòng của edition đó, không ghi đè.
        const others = book.editions.filter((e) => e.id !== edition.id && prices.has(e.cover_price)).map(releaseText);
        const own = (r) => r['Phát hành'] === releaseText(edition) || !others.includes(r['Phát hành']);
        row = sameBook.find((r) => prices.has(r['Giá']) && own(r)) || (sameBook.length === 1 && book.editions.length === 1 ? sameBook[0] : null);
        inserted = !row;
        if (!row) { row = Object.fromEntries(header.map((h) => [h, ''])); rows.push(row); }
        Object.assign(row, Object.fromEntries(Object.entries(values).filter(([k]) => header.includes(k))));
        if (memo !== undefined && header.includes('Memo')) row.Memo = memo;
    });
    return { inserted, stt: Number(row.STT), total };
}
function removeRawRow(file, item) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    const i = lines.findIndex((l) => l.startsWith(`| ${item.stt} |`) && l.includes(`(${item.url})`));
    if (i < 0) return false;
    lines.splice(i, 1);
    fs.writeFileSync(file, lines.join('\n'));
    return true;
}

// ---------- web ----------
async function getText(url) {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (book-queue)' }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res.text();
}
async function fetchWeb(item) {
    const origin = new URL(item.url).origin;
    const [productText, html] = await Promise.all([getText(`${origin}/products/${item.handle}.js`), getText(item.url)]);
    const product = JSON.parse(productText);
    const specs = parseSpecs([...htmlLines(product.description), ...htmlLines(html)]);
    const labels = formatLabels();
    const binding = bindingOf(product.title, specs.format);
    const weightText = byBinding(specs.weight, binding);
    const coverVnd = vnd(byBinding(specs.price, binding)) || (product.compare_at_price || product.price || 0) / 100;
    // Trang gộp nhiều ấn bản có thể ghi giá của bản khác lên trước: chỉ báo để đối chiếu.
    const listed = formatPrice(product.compare_at_price / 100);
    const variant = (product.variants || [])[0] || {};
    const preorder = /đặt trước|dự kiến giao/i.test(product.title) || /pre-?order/i.test((product.tags || []).join(' '));
    return {
        url: item.url,
        title: product.title,
        vendor: product.vendor,
        specs,
        ...(listed && listed !== formatPrice(coverVnd) ? { price_needs_review: { specs: formatPrice(coverVnd), listed } } : {}),
        edition: {
            authors: names(specs.authors).map(spaceSurname),
            translators: names(specs.translators).map(spaceInitials),
            illustrators: names(specs.illustrators).map(spaceInitials),
            proofreaders: names(specs.proofreaders).map(spaceInitials),
            publisher: publisherFrom(specs),
            issuers: /đông a/i.test(`${product.vendor} ${specs.imprint || ''}`) ? ['Đông A'] : [],
            format: matchFormat(specs.format, labels),
            format_raw: specs.format || '',
            cover_price: formatPrice(coverVnd),
            isbn: singleIsbn(specs.isbn),
            page_count: pageCount(specs.pages),
            size_cm: normalizeSize(specs.size),
            weight_g: weightText ? intOf(weightText) * (/kg/i.test(weightText) ? 1000 : 1) : null,
            // Theo yêu cầu người dùng: published_at (giờ VN) → pub_date; bản đặt trước không lấy ngày.
            pub_date: preorder ? null : vnDate(product.published_at),
            is_upcoming: preorder
        },
        web: {
            published_at: product.published_at, created_at: product.created_at, available: product.available,
            price: formatPrice(product.price / 100), compare_at_price: formatPrice(product.compare_at_price / 100),
            barcode: variant.barcode || variant.sku || null, image: product.featured_image ? new URL(product.featured_image, item.url).href : null,
            image_count: (product.images || []).length
        }
    };
}

// So giá theo số tiền: hồ sơ cũ có thể ghi `1900k` hoặc `1tr2` thay vì `1tr900k`, `1tr200k`.
function priceKey(text) {
    const value = String(text || '').trim().replace(/^(\d+)tr(\d)$/, '$1tr$200k');
    const m = /^(?:(\d+)tr)?(?:(\d+)k)?$/.exec(value);
    return m && (m[1] || m[2]) ? Number(m[1] || 0) * 1000 + Number(m[2] || 0) : String(text || '');
}
// Người dùng chỉ định ngày phát hành cho đúng tựa đang làm: thay ngày suy từ published_at.
function applyPubDate(web, input) {
    if (input === undefined) return web;
    const text = String(input).trim();
    // "none": không ghi ngày (hồ sơ cũ giữ nguyên); "YYYY": chỉ ghi năm có nguồn.
    if (text === 'none' || /^(19|20)\d{2}$/.test(text)) {
        const pub_year = text === 'none' ? null : Number(text);
        return { ...web, edition: { ...web.edition, pub_date: null, ...(pub_year ? { pub_year } : {}) }, pub_date_source: 'người dùng chỉ định' };
    }
    const date = /^(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}\/\d{4})$/.test(text) && publication.normalizePubDate(text);
    if (!date) throw new Error(`--pub-date cần ngày đầy đủ DD/MM/YYYY hoặc YYYY-MM-DD, nhận "${input}".`);
    if (web.edition.is_upcoming) throw new Error('Web đang ghi ĐẶT TRƯỚC; không đặt --pub-date cho bản chưa phát hành.');
    return { ...web, edition: { ...web.edition, pub_date: date }, pub_date_source: 'người dùng chỉ định' };
}

// ---------- local match ----------
function loadBooks() {
    const dir = path.join(ROOT, 'data/book');
    return fs.readdirSync(dir).filter((n) => n.endsWith('.json')).map((n) => read(path.join(dir, n)));
}
function matchLocal(item, web, books = loadBooks()) {
    // Tựa web có thể kèm tiền tố tủ sách/NXB ("The Usbone - Bách khoa ..."): thử từng đoạn, vẫn cần khớp tác giả.
    const segments = [web.title, item.title].flatMap((t) => String(t || '').replace(/\[.*?\]|\(.*?\)/g, ' ').split(/\s+[-–]\s+/));
    const titles = new Set([web.title, item.title, cleanTitle(web.title), cleanTitle(item.title), ...segments].map(slug).filter(Boolean));
    const authors = new Set(web.edition.authors.map(slug));
    const candidates = books.map((book) => {
        const bookTitles = [book.title, book.title_original, ...(book.editions || []).map((e) => e.title)].map(slug).filter(Boolean);
        const titleHit = bookTitles.some((t) => titles.has(t));
        const authorHit = (book.authors || []).some((a) => authors.has(slug(a)));
        const isbnEdition = web.edition.isbn && (book.editions || []).find((e) => e.isbn === web.edition.isbn);
        return { book, score: (isbnEdition ? 4 : 0) + (titleHit ? 2 : 0) + (authorHit ? 1 : 0), isbnEdition };
    }).filter((c) => c.score >= 3 || c.isbnEdition).sort((a, b) => b.score - a.score);
    if (!candidates.length) return { action: 'new-book', candidates: [] };
    const { book } = candidates[0];
    const e = web.edition;
    // Nhiều ấn bản có thể chung ISBN: ISBN chỉ khớp khi giá cũng khớp (hoặc hồ sơ chưa có giá).
    const samePrice = (ed) => priceKey(ed.cover_price) === priceKey(e.cover_price);
    const byIsbn = e.isbn && (book.editions || []).find((ed) => ed.isbn === e.isbn && (empty(ed.cover_price) || samePrice(ed)));
    const sameBase = (ed) => samePrice(ed) && (!e.issuers.length || e.issuers.some((i) => (ed.issuers || []).includes(i)));
    const sameFormat = (ed) => !e.format.length || bookFormat.list(ed.format).some((f) => e.format.includes(f));
    // Hồ sơ cũ ghi `Bìa cứng` chung cho bản web ghi `Bìa cứng áo ôm`: vẫn là edition đã có, không thêm trùng.
    const looseFormat = (ed) => e.format.includes('Bìa cứng áo ôm') && bookFormat.list(ed.format).includes('Bìa cứng');
    const edition = byIsbn || (book.editions || []).find((ed) => sameBase(ed) && sameFormat(ed))
        || (book.editions || []).find((ed) => sameBase(ed) && looseFormat(ed));
    return {
        action: edition ? 'update-edition' : 'add-edition',
        book_id: book.id, edition_id: edition?.id || null,
        candidates: candidates.slice(0, 3).map((c) => ({ book_id: c.book.id, title: c.book.title, score: c.score })),
        book, edition
    };
}
const EDITION_FIELDS = ['translators', 'illustrators', 'proofreaders', 'publisher', 'issuers', 'format', 'cover_price', 'isbn', 'page_count', 'size_cm', 'weight_g', 'pub_date', 'is_upcoming'];
function compare(web, match) {
    const show = (v) => (Array.isArray(v) ? v.join('; ') : v ?? '∅');
    const line = (a, b, same) => (b === undefined || !match.book ? `web: ${show(a)}`
        : same ? `✓ ${show(a)}` : `✗ web: ${show(a)} | local: ${show(b)}`);
    const webTitle = slug(cleanTitle(web.title)), localTitle = match.book && slug(match.book.title);
    const check = {
        title: line(web.title, match.book?.title, webTitle === localTitle || slug(web.title) === localTitle),
        authors: line(web.edition.authors, match.book?.authors, JSON.stringify(web.edition.authors.map(slug)) === JSON.stringify((match.book?.authors || []).map(slug))),
        cover_price: line(web.edition.cover_price, match.edition?.cover_price, web.edition.cover_price === match.edition?.cover_price),
        format: line(web.edition.format.length ? web.edition.format : `${web.edition.format_raw} (chưa khớp bảng Format)`, match.edition?.format,
            JSON.stringify(web.edition.format) === JSON.stringify(bookFormat.list(match.edition?.format)))
    };
    const diff = {};
    if (match.edition) {
        for (const f of EDITION_FIELDS) {
            const a = web.edition[f], b = match.edition[f];
            if (!empty(a) && JSON.stringify(a) !== JSON.stringify(b)) diff[f] = { web: a, local: b ?? null };
        }
    }
    return { check, diff };
}

// Người dùng xác nhận web là đúng ấn bản đã có dù giá/Format lệch.
function confirmEdition(match, editionId, books) {
    if (!editionId) return match;
    const book = match.book || books.find((b) => b.editions.some((e) => e.id === editionId));
    const edition = book?.editions.find((e) => e.id === editionId);
    if (!edition) throw new Error(`Không thấy edition "${editionId}" trong hồ sơ khớp.`);
    return { ...match, action: 'update-edition', book, book_id: book.id, edition, edition_id: edition.id };
}

// Người dùng xác nhận đây là ấn bản mới của một sách đã có dù helper khớp edition khác hoặc không nhận ra sách.
function forceAdd(match, bookId, books) {
    if (!bookId) return match;
    const book = books.find((b) => b.id === bookId);
    if (!book) throw new Error(`Không thấy sách "${bookId}".`);
    return { action: 'add-edition', candidates: match.candidates, book, book_id: book.id, edition: undefined, edition_id: null };
}

// ---------- raw draft ----------
function rawFiles() { return fs.existsSync(RAW) ? fs.readdirSync(RAW).filter((n) => n !== '.gitkeep') : []; }
function guardRaw(item) {
    const files = rawFiles();
    if (!files.length) return;
    const webFile = path.join(RAW, 'web.json');
    if (fs.existsSync(webFile) && read(webFile).url === item.url) return;
    throw new Error(`data/_raw/ đang chứa lượt khác (${files.join(', ')}); hoàn tất/cleanup lượt đó trước.`);
}
function sourceMd(item, web) {
    return [`# Nguồn: ${item.url}`, '', `Tựa web: ${web.title}`, `Vendor: ${web.vendor}`,
        `published_at (web): ${web.web.published_at} → pub_date ${web.edition.pub_date} (${web.pub_date_source || 'theo published_at, quy ước người dùng'})`,
        `Giá bán: ${web.web.price}; giá bìa: ${web.edition.cover_price}`, '', '## Thông số trên web', '',
        ...Object.entries(web.specs).map(([k, v]) => `- ${k}: ${v}`), ''].join('\n');
}
// Update path: fill only empty fields + pub_date/is_upcoming; non-empty conflicts are reported, never overwritten.
function candidateUpdate(book, editionId, web, take = []) {
    const next = JSON.parse(JSON.stringify(book));
    const edition = next.editions.find((e) => e.id === editionId);
    const changed = [], conflicts = [];
    for (const f of EDITION_FIELDS.filter((x) => !['pub_date', 'is_upcoming'].includes(x))) {
        const value = web.edition[f];
        if (empty(value)) continue;
        // `take`: trường người dùng xác nhận lấy theo web, kể cả khi hồ sơ đã có giá trị khác.
        if (empty(edition[f]) || (take.includes(f) && JSON.stringify(edition[f]) !== JSON.stringify(value))) { edition[f] = value; changed.push(f); }
        else if (JSON.stringify(edition[f]) !== JSON.stringify(value)) conflicts.push({ field: f, web: value, local: edition[f] });
    }
    if (web.edition.pub_date && !web.edition.is_upcoming) {
        const date = publication.normalizePubDate(edition.pub_date);
        if (!date || date !== web.edition.pub_date) {
            if (date && date !== web.edition.pub_date) conflicts.push({ field: 'pub_date', web: web.edition.pub_date, local: date, note: `đã ghi đè theo ${web.pub_date_source || 'published_at'}` });
            const ordered = {};
            for (const [k, v] of Object.entries(edition)) {
                if (k === 'pub_date') continue;
                if (k === 'pub_year') { ordered.pub_year = Number(web.edition.pub_date.slice(0, 4)); ordered.pub_date = web.edition.pub_date; }
                else ordered[k] = v;
            }
            if (!('pub_year' in ordered)) Object.assign(ordered, { pub_year: Number(web.edition.pub_date.slice(0, 4)), pub_date: web.edition.pub_date });
            // Giữ `is_upcoming: true` đã có trong hồ sơ (người dùng xác nhận sắp phát hành dù web không ghi ĐẶT TRƯỚC);
            // chỉ bỏ key false/thừa vì form không lưu false.
            if (ordered.is_upcoming !== true) delete ordered.is_upcoming;
            Object.keys(edition).forEach((k) => delete edition[k]);
            Object.assign(edition, ordered);
            changed.push('pub_year', 'pub_date');
        }
    }
    const newId = buildEditionId(next.id, edition);
    const idMap = newId !== edition.id ? { [edition.id]: newId } : {};
    edition.id = newId;
    next.editions = publication.sortEditions(next.editions);
    return { book: next, editionId: newId, changed, conflicts, idMap };
}
async function downloadImage(url, handle) {
    const ext = (/\.(jpe?g|png|webp)(?:$|\?)/i.exec(url) || [, 'jpg'])[1].toLowerCase();
    const file = path.join(RAW, `${handle}-web.${ext}`);
    // Prepare lại cùng tựa: giữ ảnh đã tải. CDN có thể trả bytes khác, làm source-inventory lệch với bản đã xem.
    if (fs.existsSync(file)) return path.relative(ROOT, file);
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (book-queue)' }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    return path.relative(ROOT, file);
}
async function prepare(list, key, { image = false, pubDate, editionId, addTo, take = [] } = {}) {
    if (editionId && addTo) throw new Error('Chỉ dùng một trong --edition hoặc --add.');
    const unknown = take.filter((f) => !EDITION_FIELDS.includes(f) || ['pub_date', 'is_upcoming'].includes(f));
    if (unknown.length) throw new Error(`--take không hỗ trợ: ${unknown.join(', ')}.`);
    const { p, queue } = loadQueue(list);
    const item = findItem(queue, key);
    guardRaw(item);
    const web = applyPubDate(await fetchWeb(item), pubDate);
    const match = forceAdd(confirmEdition(matchLocal(item, web), editionId, loadBooks()), addTo, loadBooks());
    const { check, diff } = compare(web, match);
    fs.mkdirSync(RAW, { recursive: true });
    fs.writeFileSync(path.join(RAW, 'source.md'), sourceMd(item, web));
    write(path.join(RAW, 'web.json'), { stt: item.stt, ...web });
    const report = { stt: item.stt, action: match.action, book_id: match.book_id || null, edition_id: match.edition_id, candidates: match.candidates, check, diff };
    if (match.action === 'update-edition') {
        const draft = candidateUpdate(match.book, match.edition_id, web, take);
        write(path.join(RAW, 'baseline-book.json'), match.book);
        write(path.join(RAW, 'book.json'), draft.book);
        write(path.join(RAW, 'evidence.json'), {
            scope: { baseline: 'data/_raw/baseline-book.json', ...(Object.keys(draft.idMap).length ? { edition_id_map: draft.idMap } : {}) },
            fields: { pub_date: web.pub_date_source
                ? `${web.edition.pub_date} do người dùng chỉ định (published_at web: ${web.web.published_at})`
                : `published_at ${web.web.published_at} trên ${item.url} (giờ VN), theo yêu cầu người dùng` },
            searches: [item.url], conflicts: [], image_reviews: [], images: [],
            ...(editionId || take.length ? { user_decision: { edition: editionId || null, take } } : {})
        });
        Object.assign(report, { edition_id: draft.editionId, edition_id_map: draft.idMap, changed: draft.changed, conflicts: draft.conflicts });
        if (!draft.changed.length) report.note = 'Không có gì để cập nhật: có thể mark DONE/SKIP luôn.';
    } else {
        const result = intake.init(ROOT);
        const book = read(path.join(RAW, 'book.json'));
        Object.assign(book, { id: '', title: cleanTitle(web.title) || web.title, authors: web.edition.authors });
        const { format_raw, ...edition } = web.edition;
        if (edition.is_upcoming) edition.pub_date = null;
        // Cùng quy ước form: bỏ `is_upcoming: false`, suy pub_year từ pub_date.
        book.editions[0] = publication.normalizeEdition(
            { ...book.editions[0], ...Object.fromEntries(Object.entries(edition).filter(([k]) => k !== 'authors')) });
        if (match.action === 'add-edition') {
            write(path.join(RAW, 'baseline-book.json'), match.book);
            // Cần scope.baseline để cleanup giữ nguyên giá/URL cũ không thuộc phạm vi lượt này.
            const evidence = read(path.join(RAW, 'evidence.json'));
            write(path.join(RAW, 'evidence.json'), { ...evidence, scope: { baseline: 'data/_raw/baseline-book.json' } });
            report.note = 'Sách đã có, chưa có edition khớp: thêm edition vào baseline theo book-intake (giữ Book ID).';
        } else {
            report.todo = ['id (tác giả + tựa gốc)', 'title_original'];
        }
        write(path.join(RAW, 'book.json'), book);
        if (image && web.web.image) report.image = await downloadImage(web.web.image, item.handle);
        report.raw_created = result.created;
    }
    const detailNeedsReview = detailIssues(match.book);
    if (detailNeedsReview.length) report.detail_needs_review = detailNeedsReview;
    if (!web.edition.format.length) report.format_needs_review = web.edition.format_raw || '(trống)';
    if (web.price_needs_review) report.price_needs_review = web.price_needs_review;
    Object.assign(item, { status: 'IN_PROGRESS', action: match.action, book_id: match.book_id || item.book_id, edition_id: report.edition_id || item.edition_id });
    write(p.json, queue);
    return report;
}
// Quy ước detail: danh sách phẳng, mỗi dòng không rỗng bắt đầu "- ". Chỉ báo, không tự sửa.
const flatDetail = (detail) => String(detail || '').split('\n').every((line) => !line.trim() || line.startsWith('- '));
const detailIssues = (book) => (book?.editions || []).filter((e) => !flatDetail(e.detail)).map((e) => e.id);
function compareSaved() {
    const draft = read(path.join(RAW, 'book.json'));
    const saved = read(path.join(ROOT, `data/book/${draft.id}.json`));
    const out = {};
    const walk = (a, b, at) => {
        if (JSON.stringify(a) === JSON.stringify(b)) return;
        if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) {
            for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], `${at}.${k}`);
        } else if (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x) => x && typeof x === 'object')) {
            a.forEach((x, i) => walk(x, b[i], `${at}[${x.id || i}]`));
        } else out[at.slice(1)] = { draft: a ?? null, saved: b ?? null };
    };
    walk(draft, saved, '');
    return { book_id: draft.id, equal: !Object.keys(out).length, diff: out };
}
function done(list, key, { memo } = {}) {
    const { p, queue } = loadQueue(list);
    const item = findItem(queue, key);
    if (!item.book_id) throw new Error('Item chưa có book_id; chạy prepare hoặc thêm --book.');
    const book = read(path.join(ROOT, `data/book/${item.book_id}.json`));
    const edition = book.editions.find((e) => e.id === item.edition_id)
        || book.editions.find((e) => e.cover_price === item.checklist?.['Giá']);
    if (!edition) throw new Error(`Không xác định được edition của ${item.book_id}; truyền --edition.`);
    if (!fs.existsSync(p.clean)) throw new Error(`Chưa có checklist sạch ${path.relative(ROOT, p.clean)}.`);
    // Ghi checklist sạch trước; chỉ khi thành công mới gỡ khỏi raw + queue.
    const clean = upsertCleanRow(p.clean, book, edition, { memo });
    const rawRemoved = removeRawRow(p.md, item);
    queue.items = queue.items.filter((i) => i !== item);
    queue.updated_at = new Date().toISOString();
    write(p.json, queue);
    return { stt: item.stt, status: 'DONE', book_id: book.id, edition_id: edition.id,
        clean_row: clean, raw_row_removed: rawRemoved, remaining: queue.items.length, counts: counts(queue.items) };
}

function linkItem(list, key, ids) {
    const { p, queue } = loadQueue(list);
    Object.assign(findItem(queue, key), pick(ids, ['book_id', 'edition_id']));
    write(p.json, queue);
}

async function main(args) {
    const [command, ...rest] = args;
    const opt = (name) => { const i = rest.indexOf(name); return i < 0 ? undefined : rest[i + 1]; };
    const list = opt('--list');
    const key = rest.find((a, i) => !a.startsWith('--') && !(rest[i - 1] || '').startsWith('--'));
    if (command === 'import') return importQueue(list);
    if (command === 'next') {
        const { queue } = loadQueue(list);
        const fields = (i) => pick(i, ['stt', 'title', 'url', 'status', 'book_id']);
        // Chọn cụ thể: next "3,5-7,ba-bovary,Jane Eyre" (phân tách bằng dấu phẩy); mặc định theo thứ tự queue.
        const pickArg = opt('--pick') || (key && !/^\d+$/.test(key) ? key : null) || (key && rest.includes('--pick') ? key : null);
        if (pickArg) {
            const seen = new Set(), selected = [], missing = [];
            for (const sel of pickArg.split(',').map((x) => x.trim()).filter(Boolean)) {
                const found = selectItems(queue, sel);
                if (!found.length) missing.push(sel);
                for (const i of found) if (!seen.has(i.stt)) { seen.add(i.stt); selected.push(i); }
            }
            return { counts: counts(queue.items), selected: selected.map(fields), missing,
                ...(selected.some((i) => i.status === 'DONE') ? { note: 'Có item đã DONE: bỏ qua trừ khi người dùng yêu cầu làm lại.' } : {}) };
        }
        const limit = Number(opt('--limit') || key || 5);
        const items = queue.items.filter((i) => i.status === 'IN_PROGRESS').concat(queue.items.filter((i) => i.status === 'TODO')).slice(0, limit);
        return { counts: counts(queue.items), next: items.map(fields) };
    }
    if (command === 'fetch' || command === 'prepare') {
        if (!key) throw new Error('Cần STT hoặc handle.');
        if (command === 'prepare') {
            if (rest.includes('--add') && !opt('--add')) throw new Error('--add thiếu Book ID.');
            if (rest.includes('--pub-date') && !opt('--pub-date')) throw new Error('--pub-date thiếu giá trị.');
            return prepare(list, key, { image: rest.includes('--image'), pubDate: opt('--pub-date'),
                editionId: opt('--edition'), addTo: opt('--add'), take: (opt('--take') || '').split(',').filter(Boolean) });
        }
        const { queue } = loadQueue(list);
        const item = findItem(queue, key);
        const web = await fetchWeb(item);
        const match = matchLocal(item, web);
        return { stt: item.stt, action: match.action, book_id: match.book_id || null, edition_id: match.edition_id, ...compare(web, match), detail_needs_review: detailIssues(match.book), price_needs_review: web.price_needs_review, edition: web.edition, web: web.web };
    }
    if (command === 'compare') return compareSaved();
    if (command === 'sort') return rewriteCleanTable(listPaths(list).clean);
    if (command === 'done') {
        if (opt('--book') || opt('--edition')) linkItem(list, key, { book_id: opt('--book'), edition_id: opt('--edition') });
        return done(list, key, { memo: opt('--memo') });
    }
    if (command === 'mark') {
        const status = rest.find((a) => STATUSES.includes(a));
        if (!status) throw new Error(`Trạng thái: ${STATUSES.join(' | ')}`);
        const { p, queue } = loadQueue(list);
        const item = findItem(queue, key);
        Object.assign(item, { status }, opt('--note') ? { note: opt('--note') } : {});
        write(p.json, queue);
        return { stt: item.stt, status, counts: counts(queue.items) };
    }
    throw new Error('Dùng: import | next [n | "3,5-7,handle,từ khóa tựa"] | fetch <stt> | prepare <stt> [--image] [--pub-date DD/MM/YYYY] [--edition id | --add bookId] [--take cover_price,..] | compare | sort | done <stt> [--book id --edition id --memo ..] | mark <stt> <STATUS> [--note ..]  (thêm --list <tên>, mặc định dong-a-pho-thong)');
}
if (require.main === module) {
    main(process.argv.slice(2)).then((r) => console.log(JSON.stringify(r, null, 2)))
        .catch((error) => { console.error(error.message); process.exitCode = 1; });
}
module.exports = { singleIsbn, spaceInitials, spaceSurname, pageCount, vnd, detailIssues, selectItems, upsertCleanRow, compareRelease, releaseText, decodeEntities, htmlLines, parseSpecs, formatPrice, normalizeSize, publisherFrom, vnDate, parseChecklist, cleanTitle, buildEditionId, candidateUpdate, matchFormat, names, applyPubDate, matchLocal, bindingOf, byBinding, forceAdd, loadQueue, findItem, linkItem, compareSaved, done };
