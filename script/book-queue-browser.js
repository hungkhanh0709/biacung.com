// Browser step of /book-queue: preview/save the prepared draft through the form, verify, cleanup and mark done.
// The form handling lives in book-form.js; this file adds only the queue bookkeeping.
const fs = require('fs');
const path = require('path');
const queue = require('./book-queue');
const intake = require('./book-intake');
const form = require('./book-form');

const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'data/_raw');
const USAGE = 'Dùng: preview | save <stt> [--memo ".."] [--list tên]  (thêm --origin <url>, --headed)';
const { changedEditionIds } = form;
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

// Edition ghi vào checklist sạch: giữ edition prepare đã chọn nếu nó thuộc lượt này.
const checklistEditionId = (queued, changed) => (changed.includes(queued) ? queued : changed[0]);

async function save({ page, problems, allowWrites }, { origin, list, item, draft, memo }) {
    const preview = await form.openForm(page, origin, draft);
    if (Object.keys(preview.diff).length) return { ok: false, stage: 'preview', saved: false, ...preview };
    if (problems.length) return { ok: false, stage: 'preview', saved: false, problems };

    const before = form.dataSnapshot();
    allowWrites();
    const clicked = await form.clickSave(page);
    const after = form.dataSnapshot();
    const written = [...after.keys()].filter((file) => after.get(file) !== before.get(file));
    const report = { book_id: draft.id, status: clicked.status, written };
    if (!clicked.ok) return { ok: false, stage: 'save', ...report, problems };

    const compared = queue.compareSaved();
    if (!compared.equal) return { ok: false, stage: 'compare', ...report, diff: compared.diff };

    const verified = await form.verifyDetail(page, problems, origin, draft.id);
    const { edition_ids: editionIds, checks } = verified;
    if (!verified.ok) return { ok: false, stage: 'detail', ...report, checks, problems };
    intake.cleanup(ROOT);

    const editionId = checklistEditionId(item.edition_id, editionIds);
    queue.linkItem(list, item.stt, { book_id: draft.id, edition_id: editionId });
    const finished = queue.done(list, item.stt, { memo });
    return {
        ok: true, ...report, equal: true, edition_ids: editionIds, release_shown: checks.map((c) => c.release_shown),
        detail_url: checks[0].url, index_entry: preview.index_entry, cleaned: true,
        stt: finished.stt, clean_row: finished.clean_row, remaining: finished.remaining
    };
}

async function main(args) {
    const [command, ...rest] = args;
    const opt = (name) => { const i = rest.indexOf(name); return i < 0 ? undefined : rest[i + 1]; };
    if (!['preview', 'save'].includes(command)) throw new Error(USAGE);
    const origin = (opt('--origin') || form.DEFAULT_ORIGIN).replace(/\/$/, '');
    const draft = form.readDraft();

    let item;
    const list = opt('--list');
    if (command === 'save') {
        if (!/^\d+$/.test(rest[0] || '')) throw new Error(USAGE);
        item = queue.findItem(queue.loadQueue(list).queue, rest[0]);
        // STT phải đúng là tựa đang nằm trong data/_raw/, nếu không `done` sẽ gỡ nhầm dòng.
        const webFile = path.join(RAW, 'web.json');
        if (!fs.existsSync(webFile) || read(webFile).url !== item.url) {
            throw new Error(`data/_raw/ không phải lượt của STT ${item.stt} (web.json không khớp).`);
        }
    }
    await form.checkServer(origin, draft);
    return form.withPage({ headed: rest.includes('--headed') }, async (session) => {
        if (command === 'save') return save(session, { origin, list, item, draft, memo: opt('--memo') });
        const preview = await form.openForm(session.page, origin, draft);
        const { problems } = session;
        return { ok: !Object.keys(preview.diff).length && !problems.length, ...preview, ...(problems.length ? { problems } : {}) };
    });
}

if (require.main === module) {
    main(process.argv.slice(2))
        .then((result) => { console.log(JSON.stringify(result, null, 2)); if (!result.ok) process.exitCode = 1; })
        .catch((error) => { console.error(error.message); process.exitCode = 1; });
}
module.exports = { changedEditionIds, checklistEditionId };
