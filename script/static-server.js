// URL rules shared by the local server (book-input-server.js) and the release audit:
// "/detail" serves detail.html and "/award/" serves award/index.html, like GitHub Pages.
const fs = require("fs");
const path = require("path");

const MIME_TYPES = {
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".webp": "image/webp",
  ".xml": "application/xml; charset=utf-8"
};


function isFile(filePath) {
  try {
    return fs.statSync(filePath).isFile();
  } catch (error) {
    return false;
  }
}

function isDirectory(filePath) {
  try {
    return fs.statSync(filePath).isDirectory();
  } catch (error) {
    return false;
  }
}

function resolveRequestPath(rootDir, pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch (error) {
    return null;
  }

  if (decodedPath.includes("\0")) {
    return null;
  }

  const root = path.resolve(rootDir);
  const requested = path.resolve(root, `.${decodedPath}`);
  if (requested !== root && !requested.startsWith(`${root}${path.sep}`)) {
    return null;
  }

  const candidates = [];
  if (decodedPath === "/" || decodedPath.endsWith("/")) {
    candidates.push(path.join(requested, "index.html"));
  } else {
    candidates.push(requested);
    if (!path.extname(requested)) {
      candidates.push(`${requested}.html`);
      if (isDirectory(requested)) {
        candidates.push(path.join(requested, "index.html"));
      }
    }
  }

  return candidates.find(isFile) || null;
}

function getContentType(filePath) {
  return MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";
}

module.exports = { resolveRequestPath, getContentType };
