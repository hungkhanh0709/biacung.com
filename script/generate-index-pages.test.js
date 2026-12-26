const assert = require("node:assert/strict");
const test = require("node:test");
const path = require("node:path");
const { renderPolls, readPollPage, formatDeadline } = require("./generate-index-pages.js");

const ROOT = path.join(__dirname, "..");

function poll(id, opensAt, closesAt, extra = {}) {
  return {
    id,
    title: `Tiêu đề ${id}`,
    opens_at: opensAt,
    closes_at: closesAt,
    options: [{ id: "a", label: "A", image: `/assets/img/${id}.jpg` }, { id: "b", label: "B" }],
    page: { eyebrow: `Bình chọn cộng đồng · ${id}`, images: [{ src: `/assets/img/${id}-hero.jpg`, width: "1200", height: "1200", main: true }] },
    ...extra
  };
}

const NOW = new Date("2026-12-26T12:00:00+07:00");

test("danh sách bình chọn: cuộc đang mở trước (gần hạn trước), rồi cuộc đã đóng (mới đóng trước)", () => {
  const html = renderPolls([
    poll("dong-cu", "2026-01-01T00:00:00+07:00", "2026-02-01T00:00:00+07:00"),
    poll("mo-xa", "2026-12-01T00:00:00+07:00", "2027-03-01T00:00:00+07:00"),
    poll("dong-moi", "2026-10-01T00:00:00+07:00", "2026-11-01T00:00:00+07:00"),
    poll("mo-gan", "2026-12-01T00:00:00+07:00", "2027-01-21T00:00:00+07:00")
  ], NOW);
  const order = [...html.matchAll(/data-home-vote="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(order, ["mo-gan", "mo-xa", "dong-moi", "dong-cu"]);
  assert.ok(html.indexOf("Đang mở bình chọn") < html.indexOf("Đã đóng bình chọn"));
});

test("danh sách bình chọn: không có cuộc nào mở thì bỏ hẳn nhóm “Đang mở”, không thêm câu báo", () => {
  const html = renderPolls([poll("dong", "2026-01-01T00:00:00+07:00", "2026-02-01T00:00:00+07:00")], NOW);
  assert.doesNotMatch(html, /Đang mở bình chọn/);
  assert.match(html, /Đã đóng bình chọn/);
});

test("cuộc đang mở: chữ nhỏ của trang cuộc, số bìa (chỉ cuộc chọn bìa), hạn chót, nút Bình chọn ngay", () => {
  const cover = renderPolls([poll("bia", "2026-12-01T00:00:00+07:00", "2027-01-21T00:00:00+07:00", { option_layout: "cover" })], NOW);
  assert.match(cover, /Bình chọn cộng đồng · bia/);
  assert.match(cover, /<dt>Bìa bình chọn<\/dt><dd>2<\/dd>/);
  assert.match(cover, /đến hết 20\/01/);
  assert.match(cover, /Bình chọn ngay/);
  // The live count stays hidden until the API answers.
  assert.match(cover, /data-home-vote-count-box hidden/);

  const other = renderPolls([poll("chat-lieu", "2026-12-01T00:00:00+07:00", "2027-01-21T00:00:00+07:00")], NOW);
  assert.doesNotMatch(other, /Bìa bình chọn/);
});

test("cuộc đã đóng: ô nhỏ có chỗ cho “Dẫn đầu” và số phiếu (ẩn đến khi API trả lời), link Xem kết quả", () => {
  const html = renderPolls([poll("dong", "2026-01-01T00:00:00+07:00", "2026-02-01T00:00:00+07:00")], NOW);
  assert.match(html, /class="vote-tile"/);
  assert.match(html, /data-home-vote-lead-box hidden><span class="vote-tile__chip">Dẫn đầu<\/span>/);
  assert.match(html, /Xem kết quả/);
  assert.match(html, /data-home-vote-src="\/assets\/img\/dong-hero\.jpg" width="1200" height="1200"/);
  // Without JavaScript the picture still shows.
  assert.match(html, /<noscript><img src="\/assets\/img\/dong-hero\.jpg"/);
});

test("đọc trang cuộc Chauchaubook: chữ nhỏ và ba bìa ở đầu trang, bìa chính là Anna Karenina", () => {
  const page = readPollPage(ROOT, "chauchaubook");
  assert.equal(page.eyebrow, "Bình chọn cộng đồng · Chauchaubook 2026");
  assert.equal(page.images.length, 3);
  assert.match(page.images.find((image) => image.main).src, /lev-tolstoy-anna-karenina/);
  const html = renderPolls([{
    id: "chauchaubook",
    title: "T",
    option_layout: "cover",
    opens_at: "2026-12-07T00:00:00+07:00",
    closes_at: "2027-01-21T00:00:00+07:00",
    options: [],
    page
  }], NOW);
  assert.match(html, /<span class="fan fan--peak">/);
  assert.equal((html.match(/class="fan__card"/g) || []).length, 3);
});

test("hạn chót là ngày trước closes_at, theo giờ Việt Nam", () => {
  assert.equal(formatDeadline("2027-01-21T00:00:00+07:00"), "20/01");
  assert.equal(formatDeadline(""), "");
});
