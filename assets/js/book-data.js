// Loads book data for list pages. Uses data/book-catalog.json first (one request),
// and falls back to the book's own JSON when the catalog lacks it or is older than data/book.json.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(root);
  else root.BiaCungBookData = factory(root);
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  const CATALOG_URL = "/data/book-catalog.json";

  function normalizeText(value) {
    return value == null ? "" : String(value).trim();
  }

  function normalizeDetailPath(value) {
    return normalizeText(value).replace(/^\/+/, "");
  }

  function createBookData({ fetchImpl, catalogUrl = CATALOG_URL } = {}) {
    let catalogPromise = null;

    // no-cache: always check with the server, but get a cheap 304 when the file has not changed.
    async function fetchJson(url) {
      const doFetch = fetchImpl || root.fetch;
      const response = await doFetch(url, { cache: "no-cache" });
      if (!response.ok) {
        throw new Error(`Failed to fetch ${url}`);
      }

      return response.json();
    }

    function loadCatalog() {
      if (!catalogPromise) {
        catalogPromise = fetchJson(catalogUrl)
          .then((catalog) => {
            const items = Array.isArray(catalog?.books) ? catalog.books : [];
            return new Map(items
              .filter((item) => item && item.book && normalizeDetailPath(item.detail))
              .map((item) => [normalizeDetailPath(item.detail), item]));
          })
          .catch(() => new Map());
      }

      return catalogPromise;
    }

    async function loadBook(entry) {
      const detailPath = normalizeText(entry?.detail);
      if (!detailPath) {
        return null;
      }

      const catalog = await loadCatalog();
      const cached = catalog.get(normalizeDetailPath(detailPath));
      if (cached && normalizeText(cached.updated_at) === normalizeText(entry.updated_at)) {
        return cached.book;
      }

      try {
        return await fetchJson(detailPath);
      } catch (error) {
        return null;
      }
    }

    return { fetchJson, loadCatalog, loadBook };
  }

  const shared = createBookData();
  return { ...shared, createBookData };
});
