// Shared header behaviour: dropdown menus, phone drawer, current page marks,
// the open-poll dot and the quick search panel ("/" opens it).
(function () {
  "use strict";

  const DESKTOP_QUERY = window.matchMedia("(min-width: 68.75rem)");
  const BOOK_INDEX_URL = "/data/book.json";
  const BOOK_CATALOG_URL = "/data/book-catalog.json";
  const QUICK_RESULT_LIMIT = 6;
  const IMAGE_CDN_HOSTNAME = "biacung.com";

  function normalizeSearchText(value) {
    return String(value == null ? "" : value)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  }

  function normalizePathname(pathname) {
    const value = String(pathname || "").trim();
    if (!value || value === "/") return "/";
    return value.replace(/\/+$/, "").replace(/\.html$/, "").replace(/\/index$/, "") || "/";
  }

  function isCurrentLink(link, currentUrl) {
    let linkUrl;
    try {
      linkUrl = new URL(link.getAttribute("href"), currentUrl.origin);
    } catch (error) {
      return false;
    }
    if (normalizePathname(linkUrl.pathname) !== normalizePathname(currentUrl.pathname)) return false;
    if (normalizePathname(currentUrl.pathname) === "/search") {
      const linkQuery = normalizeSearchText(linkUrl.searchParams.get("q"));
      return Boolean(linkQuery) && linkQuery === normalizeSearchText(currentUrl.searchParams.get("q"));
    }
    return true;
  }

  function markCurrentLinks(root) {
    const currentUrl = new URL(window.location.href);
    root.querySelectorAll("a[href]").forEach((link) => {
      if (link.classList.contains("bc-brand") || link.classList.contains("bc-footer__brand")) return;
      if (isCurrentLink(link, currentUrl)) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    root.querySelectorAll("[data-nav-menu]").forEach((item) => {
      item.classList.toggle("has-current", Boolean(item.querySelector('.bc-menu a[aria-current="page"]')));
    });
  }

  function syncFooterYear() {
    const year = String(new Date().getFullYear());
    document.querySelectorAll("[data-current-year]").forEach((node) => {
      node.textContent = year;
    });
  }

  function syncVoteDot() {
    document.querySelectorAll("[data-vote-dot]").forEach((dot) => {
      const closesAt = Date.parse(dot.dataset.closesAt || "");
      dot.hidden = !(Number.isFinite(closesAt) && Date.now() < closesAt);
    });
  }

  function getOptimizedImageUrl(src) {
    const value = String(src || "").trim();
    if (!value || window.location.hostname !== IMAGE_CDN_HOSTNAME) return value;
    if (!/^\/assets\/img\/.+\.(?:jpe?g|png|webp)$/i.test(value)) return value;
    return `/cdn-cgi/image/width=480,fit=scale-down,format=auto,onerror=redirect${value}`;
  }

  function setupMenus(header) {
    const toggles = Array.from(header.querySelectorAll(".bc-nav__toggle"));
    const menuButton = header.querySelector("[data-menu-button]");

    function closeMenus(except) {
      toggles.forEach((toggle) => {
        if (toggle !== except) toggle.setAttribute("aria-expanded", "false");
      });
    }

    function setDrawer(open) {
      header.classList.toggle("is-nav-open", open);
      document.body.classList.toggle("is-nav-open", open);
      menuButton?.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open) closeMenus();
    }

    toggles.forEach((toggle) => {
      toggle.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") !== "true";
        closeMenus(toggle);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });

    menuButton?.addEventListener("click", () => {
      setDrawer(!header.classList.contains("is-nav-open"));
    });

    document.addEventListener("click", (event) => {
      if (!DESKTOP_QUERY.matches || event.target.closest("[data-nav-menu]")) return;
      closeMenus();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const openToggle = toggles.find((toggle) => toggle.getAttribute("aria-expanded") === "true");
      if (openToggle && DESKTOP_QUERY.matches) {
        closeMenus();
        openToggle.focus();
      } else if (header.classList.contains("is-nav-open")) {
        setDrawer(false);
        menuButton?.focus();
      }
    });

    DESKTOP_QUERY.addEventListener("change", () => setDrawer(false));
    return { setDrawer, closeMenus };
  }

  function setupQuickSearch(header, menus) {
    const panel = header.querySelector("[data-quick-search]");
    const openButton = header.querySelector("[data-quick-search-open]");
    const closeButton = header.querySelector("[data-quick-search-close]");
    const input = header.querySelector("[data-quick-search-input]");
    const list = header.querySelector("[data-quick-search-results]");
    const more = header.querySelector("[data-quick-search-more]");
    if (!panel || !openButton || !input || !list || !more) return;

    let dataPromise = null;
    let activeIndex = -1;
    let timer = 0;

    function loadData() {
      if (!dataPromise) {
        const getJson = (url) => fetch(url, { cache: "no-cache" }).then((response) => {
          if (!response.ok) throw new Error(url);
          return response.json();
        });
        dataPromise = Promise.all([getJson(BOOK_INDEX_URL), getJson(BOOK_CATALOG_URL).catch(() => ({ books: [] }))])
          .then(([index, catalog]) => {
            const books = new Map((catalog.books || []).map((item) => [String(item.detail || "").replace(/^\/+/, ""), item.book]));
            return (Array.isArray(index) ? index : []).map((entry) => ({
              text: normalizeSearchText(entry.search_text),
              book: books.get(String(entry.detail || "").replace(/^\/+/, "")) || null
            })).filter((entry) => entry.book);
          })
          .catch(() => {
            dataPromise = null;
            return [];
          });
      }
      return dataPromise;
    }

    function setActive(index) {
      const items = Array.from(list.querySelectorAll(".bc-quick__result"));
      activeIndex = items.length ? (index + items.length) % items.length : -1;
      items.forEach((item, itemIndex) => item.classList.toggle("is-active", itemIndex === activeIndex));
    }

    function renderResults(query, entries) {
      const needle = normalizeSearchText(query);
      list.replaceChildren();
      activeIndex = -1;
      more.href = needle ? `/search?q=${encodeURIComponent(query.trim())}` : "/search";
      more.hidden = !needle;
      if (!needle) return;
      entries.filter((entry) => entry.text.includes(needle)).slice(0, QUICK_RESULT_LIMIT).forEach(({ book }) => {
        const edition = (book.editions || []).find((item) => item.thumbnail) || {};
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.className = "bc-quick__result";
        link.href = `/detail?id=${encodeURIComponent(book.id)}`;
        const thumb = document.createElement("img");
        thumb.className = "bc-quick__thumb";
        thumb.alt = "";
        thumb.width = 40;
        thumb.height = 56;
        thumb.loading = "lazy";
        thumb.decoding = "async";
        if (edition.thumbnail) thumb.src = getOptimizedImageUrl(edition.thumbnail);
        thumb.addEventListener("error", () => {
          if (edition.thumbnail && thumb.src !== new URL(edition.thumbnail, window.location.href).href) thumb.src = edition.thumbnail;
        }, { once: true });
        const text = document.createElement("span");
        const title = document.createElement("span");
        title.className = "bc-quick__title";
        title.textContent = book.title || "";
        const author = document.createElement("span");
        author.className = "bc-quick__author";
        author.textContent = (book.authors || []).join(", ");
        text.append(title, author);
        link.append(thumb, text);
        item.append(link);
        list.append(item);
      });
    }

    function update() {
      const query = input.value;
      loadData().then((entries) => {
        if (input.value === query) renderResults(query, entries);
      });
    }

    function open() {
      menus.setDrawer(false);
      menus.closeMenus();
      panel.hidden = false;
      openButton.setAttribute("aria-expanded", "true");
      input.focus();
      loadData();
      if (input.value) update();
    }

    function close(returnFocus) {
      panel.hidden = true;
      openButton.setAttribute("aria-expanded", "false");
      if (returnFocus) openButton.focus();
    }

    openButton.addEventListener("click", () => (panel.hidden ? open() : close(false)));
    closeButton?.addEventListener("click", () => close(true));
    input.addEventListener("input", () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(update, 120);
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setActive(activeIndex + (event.key === "ArrowDown" ? 1 : -1));
      } else if (event.key === "Enter" && activeIndex >= 0) {
        const active = list.querySelectorAll(".bc-quick__result")[activeIndex];
        if (active) {
          event.preventDefault();
          window.location.href = active.href;
        }
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !panel.hidden) {
        close(true);
        return;
      }
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target.closest("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      open();
    });

    document.addEventListener("click", (event) => {
      if (panel.hidden || event.target.closest("[data-quick-search], [data-quick-search-open]")) return;
      close(false);
    });
  }

  function main() {
    syncFooterYear();
    syncVoteDot();
    const header = document.querySelector("[data-site-header]");
    const footer = document.querySelector(".bc-footer");
    if (footer) markCurrentLinks(footer);
    if (!header) return;
    markCurrentLinks(header);
    const menus = setupMenus(header);
    setupQuickSearch(header, menus);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", main);
  else main();
})();
