const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { buildPictureShapes, readImageSize } = require("./generate-picture-shapes");

const ROOT = path.resolve(__dirname, "..");

test("picture shapes: đọc đúng kích thước JPEG, WEBP, PNG từ phần đầu file", () => {
  assert.deepEqual(
    readImageSize(path.join(ROOT, "assets/img/books/abhijit-v-banerjee-poor-economics-a-radical-rethinking-of-the-way-to-fight-global-poverty/2015-bia-mem-145k-cover.jpg")),
    { width: 1030, height: 1600 }
  );
  assert.deepEqual(readImageSize(path.join(ROOT, "assets/img/books/adam-zamoyski-napoleon-a-life/dong-a-bia-cung-ao-om-cover.webp")), { width: 1200, height: 1200 });
  assert.deepEqual(readImageSize(path.join(ROOT, "assets/img/books/hector-malot-sans-famille/dong-a-2019-bia-cung-cover.png")), { width: 1200, height: 1200 });
  assert.equal(readImageSize(path.join(ROOT, "khong-co-file.jpg")), null);
});

test("picture shapes: series đa số ảnh ngang (từ 60%, ít nhất 3 phiên bản) mới được khung ngang", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "picture-shapes-"));
  const wide = "assets/img/books/wide.png";
  const tall = "assets/img/books/tall.png";
  fs.mkdirSync(path.join(root, "assets/img/books"), { recursive: true });
  fs.mkdirSync(path.join(root, "data/book"), { recursive: true });
  // A PNG header is enough: the size sits at bytes 16-23.
  const png = (width, height) => {
    const buffer = Buffer.alloc(33);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buffer);
    buffer.writeUInt32BE(width, 16);
    buffer.writeUInt32BE(height, 20);
    return buffer;
  };
  fs.writeFileSync(path.join(root, wide), png(1600, 1200));
  fs.writeFileSync(path.join(root, tall), png(1000, 1500));
  const edition = (series, thumbnail) => ({ series_ids: [series], thumbnail: `/${thumbnail}` });
  fs.writeFileSync(path.join(root, "data/book/a.json"), JSON.stringify({
    editions: [
      edition("ngang", wide), edition("ngang", wide), edition("ngang", tall),
      edition("dung", wide), edition("dung", tall), edition("dung", tall),
      edition("it", wide), edition("it", wide)
    ]
  }));
  fs.writeFileSync(path.join(root, "data/book.json"), JSON.stringify([{ detail: "data/book/a.json" }]));

  assert.deepEqual(buildPictureShapes(root), { wide_series: ["ngang"] });
});
