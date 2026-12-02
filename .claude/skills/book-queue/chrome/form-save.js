// Chạy trong trang /book-input.html (script/book-queue-browser.js): bấm nút "Lưu tất cả" của form và chờ trạng thái.
async () => {
  const status = () => document.getElementById('form-status')?.textContent || '';
  const before = status();
  document.getElementById('save-all').click();
  for (let i = 0; i < 60; i += 1) {
    await new Promise((r) => setTimeout(r, 250));
    const s = status();
    if (s !== before && !/^Đang/i.test(s)) return s;
  }
  return `timeout: ${status()}`;
}
