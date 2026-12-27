// Chạy trong trang /detail?id=<bookId>&edition=<id> (script/book-queue-browser.js): đối chiếu edition đang xem với data/_raw/book.json.
// Trả về dữ liệu gọn để ghi verification.json.
async () => {
  const draft = await (await fetch('/data/_raw/book.json', { cache: 'no-store' })).json();
  const editionId = new URL(location.href).searchParams.get('edition');
  const edition = draft.editions.find((e) => e.id === editionId) || draft.editions[0];
  const main = document.querySelector('main') || document.body;
  const text = main.innerText.replace(/\s+/g, ' ');
  const expect = [draft.title, ...draft.authors, ...(edition.translators || []), edition.cover_price, ...(edition.format || []),
    edition.page_count && String(edition.page_count)].filter(Boolean);
  const missing = expect.filter((w) => !text.includes(w));
  const folder = `/assets/img/books/${draft.id}/`;
  // picture-trim.js swaps a picture with a plain border for a trimmed blob: copy; its own URL stays in data-trimmed-from.
  const imageSrc = (i) => i.dataset.trimmedFrom || i.src;
  const images = [...main.querySelectorAll('img')].filter((i) => imageSrc(i).includes(folder) || imageSrc(i) === edition.thumbnail);
  // Ảnh lazy ngoài khung nhìn chưa tải: ép tải và chờ tối đa 8 giây trước khi kết luận.
  images.forEach((i) => { i.loading = 'eager'; });
  await Promise.race([Promise.all(images.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 8000))]);
  const m = /Phát hành:\s*([^\s]+)/.exec(text);
  return {
    url: location.href, edition_id: editionId, missing, release_shown: m ? m[1] : null,
    images: images.length, images_ok: images.length > 0 && images.every((i) => i.complete && i.naturalWidth > 0),
    checked_at: new Date().toISOString()
  };
}
