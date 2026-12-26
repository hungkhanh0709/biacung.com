const fs = require("fs");
const path = require("path");

// Which series are shown mostly as wide photos (a book on a table, in a garden). The series page
// gives such a grid wide places, so the photos stand whole and even. Read from the size written at
// the start of each picture file (no image library needed), at release time, so the page knows the
// shape before it draws the grid. Generated file: do not edit by hand.
const SHAPES_PATH = path.join("data", "picture-shapes.json");
const WIDE_RATIO = 1.15;
const WIDE_SHARE = 0.6;
const MIN_EDITIONS = 3;

function loadJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    return fallback;
  }
}

// EXIF orientation 5-8 means the camera was turned: the browser shows the picture turned too.
function readJpegOrientation(buffer, start, length) {
  if (buffer.toString("ascii", start, start + 4) !== "Exif") return 1;
  const tiff = start + 6;
  const little = buffer.toString("ascii", tiff, tiff + 2) === "II";
  const read16 = (offset) => (little ? buffer.readUInt16LE(offset) : buffer.readUInt16BE(offset));
  const read32 = (offset) => (little ? buffer.readUInt32LE(offset) : buffer.readUInt32BE(offset));
  const ifd = tiff + read32(tiff + 4);
  if (ifd + 2 > start + length) return 1;
  const count = read16(ifd);
  for (let index = 0; index < count; index += 1) {
    const entry = ifd + 2 + index * 12;
    if (entry + 12 > start + length) break;
    if (read16(entry) === 0x0112) return read16(entry + 8);
  }
  return 1;
}

function readJpegSize(buffer) {
  let offset = 2;
  let orientation = 1;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = buffer.readUInt16BE(offset + 2);
    if (marker === 0xe1) orientation = readJpegOrientation(buffer, offset + 4, length - 2);
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) {
      const height = buffer.readUInt16BE(offset + 5);
      const width = buffer.readUInt16BE(offset + 7);
      return orientation >= 5 ? { width: height, height: width } : { width, height };
    }
    offset += 2 + length;
  }
  return null;
}

function readWebpSize(buffer) {
  const chunk = buffer.toString("ascii", 12, 16);
  if (chunk === "VP8 ") {
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === "VP8L") {
    const b0 = buffer[21];
    const b1 = buffer[22];
    const b2 = buffer[23];
    const b3 = buffer[24];
    return { width: 1 + (((b1 & 0x3f) << 8) | b0), height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)) };
  }
  if (chunk === "VP8X") {
    return { width: 1 + buffer.readUIntLE(24, 3), height: 1 + buffer.readUIntLE(27, 3) };
  }
  return null;
}

// The picture's size as the browser shows it, or null when the file cannot be read.
function readImageSize(filePath) {
  let buffer;
  try {
    buffer = fs.readFileSync(filePath);
  } catch (error) {
    return null;
  }
  if (buffer.length < 30) return null;
  if (buffer[0] === 0x89 && buffer.toString("ascii", 1, 4) === "PNG") {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8) return readJpegSize(buffer);
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return readWebpSize(buffer);
  return null;
}

function buildPictureShapes(rootDir) {
  const bookIndex = loadJson(path.join(rootDir, "data", "book.json"), []);
  const ratiosBySeries = new Map();

  (Array.isArray(bookIndex) ? bookIndex : []).forEach((entry) => {
    const detail = entry?.detail == null ? "" : String(entry.detail).trim();
    if (!/^data\/book\/[a-z0-9-]+\.json$/.test(detail)) return;
    const book = loadJson(path.join(rootDir, detail), null);
    (Array.isArray(book?.editions) ? book.editions : []).forEach((edition) => {
      const seriesIds = Array.isArray(edition?.series_ids) ? edition.series_ids : [];
      const thumbnail = typeof edition?.thumbnail === "string" ? edition.thumbnail.trim() : "";
      if (!seriesIds.length || !thumbnail.startsWith("/assets/img/")) return;
      const size = readImageSize(path.join(rootDir, thumbnail.slice(1)));
      if (!size || !size.width || !size.height) return;
      seriesIds.forEach((seriesId) => {
        if (!ratiosBySeries.has(seriesId)) ratiosBySeries.set(seriesId, []);
        ratiosBySeries.get(seriesId).push(size.width / size.height);
      });
    });
  });

  const wide = [...ratiosBySeries.entries()]
    .filter(([, ratios]) => ratios.length >= MIN_EDITIONS
      && ratios.filter((ratio) => ratio >= WIDE_RATIO).length / ratios.length >= WIDE_SHARE)
    .map(([seriesId]) => seriesId)
    .sort();

  return { wide_series: wide };
}

function serializePictureShapes(shapes) {
  return `${JSON.stringify(shapes, null, 2)}\n`;
}

function writePictureShapes(rootDir = path.resolve(__dirname, "..")) {
  const shapes = buildPictureShapes(rootDir);
  const outputPath = path.join(rootDir, SHAPES_PATH);
  fs.writeFileSync(outputPath, serializePictureShapes(shapes));
  return { outputPath, shapes };
}

if (require.main === module) {
  const { outputPath, shapes } = writePictureShapes();
  console.log(`Generated ${path.relative(process.cwd(), outputPath)} (${shapes.wide_series.length} wide series)`);
}

module.exports = { buildPictureShapes, readImageSize, serializePictureShapes, writePictureShapes, SHAPES_PATH };
