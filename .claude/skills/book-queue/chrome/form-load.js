// Chạy trong trang /book-input.html (script/book-queue-browser.js): nạp data/_raw/book.json bằng hàm sẵn có của form,
// bỏ card edition trống, trả về khác biệt draft ↔ preview và entry index. Chỉ GET, không ghi.
async () => {
  const draft = await (await fetch('/data/_raw/book.json', { cache: 'no-store' })).json();
  populateFormFromBookDetail(draft);
  for (const card of document.querySelectorAll('.is-new-edition')) {
    const filled = [...card.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea')].some((el) => el.value.trim());
    const upcoming = [...card.querySelectorAll('input[type=checkbox],input[type=radio][value=upcoming]')].some((el) => el.checked);
    if (!filled && !upcoming) card.querySelector('.remove-edition')?.click();
  }
  await renderOutputs();
  await new Promise((r) => setTimeout(r, 500));
  const preview = JSON.parse(document.getElementById('book-detail-output').textContent);
  const index = JSON.parse(document.getElementById('book-index-output').textContent);
  const entry = (Array.isArray(index) ? index : [index]).find((e) => String(e.detail).endsWith(`/${draft.id}.json`));
  const diff = {};
  const walk = (a, b, at) => {
    if (JSON.stringify(a) === JSON.stringify(b)) return;
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) {
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], `${at}.${k}`);
    } else if (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x) => x && typeof x === 'object')) {
      a.forEach((x, i) => walk(x, b[i], `${at}[${i}]`));
    } else diff[at] = { draft: a ?? null, preview: b ?? null };
  };
  walk(draft, preview, '');
  return { book_id: draft.id, editions: preview.editions.length, ids: preview.editions.map((e) => e.id), diff, index_entry: entry };
}
