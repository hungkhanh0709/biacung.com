const assert = require("node:assert/strict");
const test = require("node:test");
const { pickHeroEdition, priceValue, spread } = require("./generate-home.js");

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

test("chia đều mốc kệ sách, giữ phần tử đầu và cuối", () => {
  assert.deepEqual(spread([1, 2, 3, 4, 5, 6, 7], 4), [1, 3, 5, 7]);
  assert.deepEqual(spread([1, 2], 4), [1, 2]);
});
