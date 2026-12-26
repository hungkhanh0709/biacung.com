// Plain margins around a book. Many shop pictures put the book on a square of flat white (or grey,
// or black). On the paper page that square looks like a stray card, and in a row of covers it makes
// the book look smaller than its neighbours. For a square or wide picture with a flat border, show
// only the part that holds the book (plus a thin edge of its own background). The book itself is
// never cut, recoloured or faded. Tall pictures are left alone: a flat cover scan can have a plain
// margin of its own, and a book is never square, so a square picture is always a book on a background.
(function () {
  "use strict";

  const BOOK_PATH = "/assets/img/books/";
  // Only boxes whose size does not follow the picture, so the swap never moves the page.
  const SCOPE = ".pic-box, .art, .book-media, .fan__card, .detail-edition-media, .detail-thumb, .shelf__face, .vote-tile__media";
  const SAMPLE_SIZE = 160;
  const TOLERANCE = 22;
  const EDGE = 0.015;
  const blobUrls = new WeakMap();

  function isCandidate(img) {
    if (!(img instanceof HTMLImageElement) || !img.naturalWidth || !img.naturalHeight) return false;
    const src = img.currentSrc || img.src || "";
    if (src.startsWith("blob:") || !src.includes(BOOK_PATH)) return false;
    if (img.naturalWidth / img.naturalHeight < 0.9) return false;
    return Boolean(img.closest(SCOPE));
  }

  function differs(data, index, base) {
    return Math.abs(data[index] - base[0]) > TOLERANCE
      || Math.abs(data[index + 1] - base[1]) > TOLERANCE
      || Math.abs(data[index + 2] - base[2]) > TOLERANCE;
  }

  // The box (in the picture's own pixels) that holds everything not of the border colour, or null.
  function findContentBox(img) {
    const width = img.naturalWidth;
    const height = img.naturalHeight;
    const scale = SAMPLE_SIZE / Math.max(width, height);
    const sw = Math.max(8, Math.round(width * scale));
    const sh = Math.max(8, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;
    let data;
    try {
      context.drawImage(img, 0, 0, sw, sh);
      data = context.getImageData(0, 0, sw, sh).data;
    } catch (error) {
      return null; // a picture from another site cannot be read
    }

    const at = (x, y) => (y * sw + x) * 4;
    const corners = [at(1, 1), at(sw - 2, 1), at(1, sh - 2), at(sw - 2, sh - 2)];
    const base = [data[corners[0]], data[corners[0] + 1], data[corners[0] + 2]];
    if (corners.some((index) => differs(data, index, base))) return null; // no flat border

    // A row or column holds content when at least two of its pixels differ from the border.
    const rowHits = new Uint16Array(sh);
    const colHits = new Uint16Array(sw);
    for (let y = 0; y < sh; y += 1) {
      for (let x = 0; x < sw; x += 1) {
        if (differs(data, at(x, y), base)) {
          rowHits[y] += 1;
          colHits[x] += 1;
        }
      }
    }
    const first = (hits) => hits.findIndex((count) => count >= 2);
    const last = (hits) => hits.length - 1 - [...hits].reverse().findIndex((count) => count >= 2);
    const top = first(rowHits);
    const left = first(colHits);
    if (top < 0 || left < 0) return null;
    const bottom = last(rowHits) + 1;
    const right = last(colHits) + 1;

    const x0 = Math.max(0, left / sw - EDGE);
    const y0 = Math.max(0, top / sh - EDGE);
    const x1 = Math.min(1, right / sw + EDGE);
    const y1 = Math.min(1, bottom / sh + EDGE);
    const area = (x1 - x0) * (y1 - y0);
    // Nothing worth trimming, or so little left that the reading is unsafe.
    if (area > 0.88 || area < 0.2) return null;

    return {
      x: Math.round(x0 * width),
      y: Math.round(y0 * height),
      w: Math.round((x1 - x0) * width),
      h: Math.round((y1 - y0) * height)
    };
  }

  function trim(img) {
    const old = blobUrls.get(img);
    if (old && img.src !== old) {
      URL.revokeObjectURL(old);
      blobUrls.delete(img);
    }
    if (!isCandidate(img)) return;

    const box = findContentBox(img);
    if (!box) return;

    const source = img.src;
    const canvas = document.createElement("canvas");
    canvas.width = box.w;
    canvas.height = box.h;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(img, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);

    // Hidden for the few milliseconds until the trimmed copy is ready, so the wide one never flashes.
    img.style.visibility = "hidden";
    const type = /\.png(?:$|[?#])/i.test(source) ? "image/png" : "image/jpeg";
    canvas.toBlob((blob) => {
      if (!blob || img.src !== source) {
        if (img.src === source) img.style.visibility = "";
        return;
      }
      const url = URL.createObjectURL(blob);
      blobUrls.set(img, url);
      img.dataset.trimmedFrom = source;
      img.src = url;
      img.style.visibility = "";
    }, type, 0.95);
  }

  // A grid marked data-picture-shape takes the shape most of its pictures have. When most are wide
  // photos (a book on a table, in a garden), a wide place shows them whole and even, instead of
  // small strips in tall boxes. Decided once, from the first pictures, and only while the grid is
  // still below the screen, so nothing the reader is looking at moves.
  const WIDE_RATIO = 1.15;
  const WIDE_SHARE = 0.6;
  const SHAPE_SAMPLE = 10;

  function decideShape(grid) {
    if (grid.dataset.shape) return;
    const pictures = Array.from(grid.querySelectorAll(".book-media img")).slice(0, SHAPE_SAMPLE);
    if (pictures.length < 3) return;
    // Wait until each sampled picture is loaded; a trimmed shop picture counts as not wide.
    if (pictures.some((img) => !img.dataset.trimmedFrom && !img.naturalWidth)) return;
    const wide = pictures.filter((img) => !img.dataset.trimmedFrom && img.naturalWidth / img.naturalHeight >= WIDE_RATIO);
    const belowScreen = grid.getBoundingClientRect().top > window.innerHeight;
    grid.dataset.shape = wide.length / pictures.length >= WIDE_SHARE && belowScreen ? "wide" : "auto";
  }

  // Capture runs before each picture's own load handler, so it is hidden before it is shown.
  document.addEventListener("load", (event) => {
    if (!(event.target instanceof HTMLImageElement)) return;
    trim(event.target);
    const grid = event.target.closest("[data-picture-shape]");
    if (grid) decideShape(grid);
  }, true);

  // Pictures that finished loading before this script ran.
  Array.from(document.images).forEach((img) => {
    if (img.complete) trim(img);
  });
})();
