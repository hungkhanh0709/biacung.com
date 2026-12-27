const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pickHeroEdition, pickShelves, priceValue } = require("./generate-home.js");

function book(id, editions) {
  return { id, title: id, editions };
}

test("giá bìa đổi ra số để so sánh", () => {
  assert.equal(priceValue("250k"), 250);
  assert.equal(priceValue("2tr400k"), 2400);
  assert.equal(priceValue("5tr9"), 5900);
  assert.equal(priceValue("12tr"), 12000);
  assert.equal(priceValue(""), null);
  assert.equal(priceValue(undefined), null);
  assert.equal(priceValue("65USD"), -1);
});

test("hero: ngày mới nhất trong 5 ngày thắng, dù giá thấp hơn", () => {
  const books = [
    book("old-expensive", [{ id: "a", pub_date: "2026-12-22", cover_price: "5tr" }]),
    book("new-cheap", [{ id: "b", pub_date: "2026-12-25", cover_price: "150k" }]),
  ];
  assert.equal(pickHeroEdition(books, "2026-12-26").book.id, "new-cheap");
});

test("hero: cùng ngày thì tựa không giá trước, rồi giá cao nhất", () => {
  const noPrice = [
    book("priced", [{ id: "a", pub_date: "2026-12-25", cover_price: "900k" }]),
    book("no-price", [{ id: "b", pub_date: "2026-12-25" }]),
  ];
  assert.equal(pickHeroEdition(noPrice, "2026-12-26").book.id, "no-price");

  const priced = [
    book("cheap", [{ id: "a", pub_date: "2026-12-25", cover_price: "250k" }]),
    book("dear", [{ id: "b", pub_date: "2026-12-25", cover_price: "1tr2" }]),
  ];
  assert.equal(pickHeroEdition(priced, "2026-12-26").book.id, "dear");
});

test("hero: hoà hết thì lấy tựa thêm vào kho sau (đứng trước trong book.json)", () => {
  const books = [
    book("added-later", [{ id: "a", pub_date: "2026-12-25", cover_price: "300k" }]),
    book("added-earlier", [{ id: "b", pub_date: "2026-12-25", cover_price: "300k" }]),
  ];
  assert.equal(pickHeroEdition(books, "2026-12-26").book.id, "added-later");
});

test("hero: bỏ qua Sắp phát hành và ngày chưa tới", () => {
  const books = [
    book("upcoming", [{ id: "a", pub_date: "2026-12-25", is_upcoming: true }]),
    book("future", [{ id: "b", pub_date: "2026-12-30" }]),
    book("released", [{ id: "c", pub_date: "2026-12-24", cover_price: "200k" }]),
  ];
  assert.equal(pickHeroEdition(books, "2026-12-26").book.id, "released");
});

test("hero: không có gì trong 5 ngày thì lấy bản phát hành gần nhất trước đó", () => {
  const books = [
    book("long-ago", [{ id: "a", pub_date: "2026-10-01" }]),
    book("nearest", [{ id: "b", pub_date: "2026-12-10", cover_price: "200k" }]),
  ];
  const pick = pickHeroEdition(books, "2026-12-26");
  assert.equal(pick.book.id, "nearest");
  assert.equal(pick.edition.id, "b");
  assert.equal(pickHeroEdition([], "2026-12-26"), null);
});

// A small archive on disk: each series has works whose editions carry the series id and a date.
function writeArchive(series) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "home-shelves-"));
  fs.mkdirSync(path.join(root, "data/series"), { recursive: true });
  fs.mkdirSync(path.join(root, "data/book"), { recursive: true });
  fs.writeFileSync(path.join(root, "data/series.json"), JSON.stringify(series.map(({ id }) => ({ id }))));
  series.forEach(({ id, dates }) => {
    const workIds = dates.map((date, index) => `${id}-${index}`);
    fs.writeFileSync(path.join(root, `data/series/${id}.json`), JSON.stringify({ id, name: id, work_ids: workIds }));
    workIds.forEach((workId, index) => {
      const edition = { id: `${workId}-e`, series_ids: [id], thumbnail: "/x.jpg" };
      // "undated": out, but no date known.
      if (dates[index] === "undated") edition.pub_date = "";
      else if (dates[index]) edition.pub_date = dates[index];
      else edition.is_upcoming = true;
      fs.writeFileSync(path.join(root, `data/book/${workId}.json`), JSON.stringify({ id: workId, title: workId, editions: [edition] }));
    });
  });
  return root;
}

test("Sách Bộ: bộ vừa có sách mới đứng trước, bỏ Chauchaubook và bộ dưới 4 tác phẩm", () => {
  const root = writeArchive([
    { id: "old-series", dates: ["2019-01-01", "2020-01-01", "2021-01-01", "2022-05-01"] },
    { id: "fresh-series", dates: ["2024-01-01", "2025-01-01", "2026-03-01", "2026-11-20", null] },
    { id: "chauchaubook", dates: ["2026-01-01", "2026-02-01", "2026-03-01", "2026-12-01"] },
    { id: "short-series", dates: ["2026-12-20", "2026-12-21"] },
    { id: "mid-series", dates: ["2023-01-01", "2023-02-01", "2024-01-01", "2025-06-01"] },
    { id: "fourth-series", dates: ["2010-01-01", "2011-01-01", "2012-01-01", "2013-01-01"] },
  ]);
  const shelves = pickShelves(root, new Map());
  assert.deepEqual(shelves.map((shelf) => shelf.series.id), ["fresh-series", "mid-series", "old-series"]);
  assert.equal(shelves[0].count, 5);
  assert.equal(shelves[0].upcoming.length, 1);
  assert.equal(shelves[0].released.at(-1).first, "2026-11-20");
});

test("Sách Bộ: tác phẩm đã phát hành nhưng không rõ ngày đứng đầu kệ, rồi theo ngày", () => {
  const root = writeArchive([
    { id: "mixed-series", dates: ["2021-01-01", "undated", "2019-06-01", "2020-03-01", null] },
  ]);
  const [shelf] = pickShelves(root, new Map());
  assert.deepEqual(shelf.released.map((work) => work.first), [null, "2019-06-01", "2020-03-01", "2021-01-01"]);
  assert.equal(shelf.released[0].book.id, "mixed-series-1");
  assert.equal(shelf.upcoming.length, 1);
  assert.equal(shelf.last, "2021-01-01");
});
