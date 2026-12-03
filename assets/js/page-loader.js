const PAGE_LOADER_SELECTOR = "[data-page-loader]";
const PAGE_LOADER_HIDDEN_CLASS = "is-hidden";
const PAGE_LOADING_CLASS = "is-page-loading";
const PAGE_LOADER_FADE_DURATION = 220;
const PAGE_LOADER_FALLBACK_TIMEOUT = 12000;
let pageLoaderFallbackTimer = 0;

function createPageLoader() {
  const loader = document.createElement("div");
  loader.className = "page-loader";
  loader.dataset.pageLoader = "true";
  loader.setAttribute("role", "status");
  loader.setAttribute("aria-live", "polite");

  const media = document.createElement("div");
  media.className = "page-loader-media";

  const image = document.createElement("img");
  image.className = "page-loader-image";
  image.src = "assets/img/core/loader.gif";
  image.alt = "Đang tải";
  image.width = 96;
  image.height = 96;
  image.decoding = "async";

  const text = document.createElement("p");
  text.className = "page-loader-text";
  text.textContent = "Đang tải dữ liệu...";

  media.appendChild(image);
  loader.append(media, text);
  return loader;
}

function getPageLoader() {
  return document.querySelector(PAGE_LOADER_SELECTOR);
}

function ensurePageLoader() {
  const existingLoader = getPageLoader();
  if (existingLoader) {
    return existingLoader;
  }

  const loader = createPageLoader();
  document.body.appendChild(loader);
  return loader;
}

function showPageLoader(message) {
  if (!document.body) {
    return;
  }

  const loader = ensurePageLoader();
  const textNode = loader.querySelector(".page-loader-text");

  if (textNode && message) {
    textNode.textContent = message;
  }

  loader.hidden = false;
  loader.classList.remove(PAGE_LOADER_HIDDEN_CLASS);
  document.body.classList.add(PAGE_LOADING_CLASS);
  document.body.setAttribute("aria-busy", "true");
}

function hidePageLoader() {
  const loader = getPageLoader();
  window.clearTimeout(pageLoaderFallbackTimer);

  if (!loader) {
    document.body?.classList.remove(PAGE_LOADING_CLASS);
    document.body?.removeAttribute("aria-busy");
    return;
  }

  loader.classList.add(PAGE_LOADER_HIDDEN_CLASS);
  document.body?.classList.remove(PAGE_LOADING_CLASS);
  document.body?.removeAttribute("aria-busy");

  window.setTimeout(() => {
    loader.hidden = true;
  }, PAGE_LOADER_FADE_DURATION);
}

function handoffPageLoader(message) {
  const loader = getPageLoader();
  const textNode = loader?.querySelector(".page-loader-text");

  if (textNode && message) {
    textNode.textContent = message;
  }

  hidePageLoader();
}

// Cloudflare Image Transformations (zone biacung.com, allowed origin: biacung.com).
// Used only on production; local and preview pages always load the original image.
const IMAGE_CDN_HOSTNAME = "biacung.com";
const IMAGE_CDN_SOURCE_PATTERN = /^\/assets\/img\/.+\.(?:jpe?g|png|webp)$/i;
// Only 2 widths, to keep unique transformations low (5,000 per month are free).
const IMAGE_SIZE_WIDTHS = {
  card: 480,
  cover: 1200
};

function getOptimizedImageUrl(src, size, locationLike = window.location) {
  const width = IMAGE_SIZE_WIDTHS[size];
  const value = src == null ? "" : String(src).trim();
  if (!width || !value || locationLike?.hostname !== IMAGE_CDN_HOSTNAME) {
    return "";
  }

  let url;
  try {
    url = new URL(value, locationLike.href);
  } catch (error) {
    return "";
  }

  if (url.origin !== locationLike.origin || url.search || !IMAGE_CDN_SOURCE_PATTERN.test(url.pathname)) {
    return "";
  }

  // onerror=redirect: Cloudflare returns the original image if it cannot resize it; the JS fallback below is a second safety net.
  return `/cdn-cgi/image/width=${width},fit=scale-down,format=auto,onerror=redirect${url.pathname}`;
}

function getImageSourceChain({ src, fallbackSrc, size }) {
  const sources = [getOptimizedImageUrl(src, size), src, fallbackSrc]
    .map((value) => (value == null ? "" : String(value).trim()))
    .filter(Boolean);
  return Array.from(new Set(sources));
}

function markImageState(frameNode, state) {
  if (!frameNode) {
    return;
  }

  frameNode.dataset.imageState = state;
}

function mountManagedImage({
  imageNode,
  frameNode,
  src,
  alt = "",
  fallbackSrc = "",
  size = "",
  loading = "lazy",
  fetchPriority = "",
  decoding = "async",
  defer = true
}) {
  if (!imageNode) {
    return;
  }

  const resolvedFrameNode = frameNode || imageNode.parentElement;
  // Try in order: Cloudflare-resized image → original image → default image.
  const sources = getImageSourceChain({ src, fallbackSrc, size });
  let sourceIndex = 0;
  let settled = false;

  imageNode.alt = alt;
  imageNode.loading = loading;
  imageNode.decoding = decoding;
  if (fetchPriority) {
    imageNode.fetchPriority = fetchPriority;
  } else {
    imageNode.removeAttribute("fetchpriority");
  }
  imageNode.classList.remove("is-loaded");
  imageNode.removeAttribute("data-image-state");
  markImageState(resolvedFrameNode, "loading");

  const markLoaded = () => {
    if (settled) {
      return;
    }

    settled = true;
    imageNode.classList.add("is-loaded");
    imageNode.dataset.imageState = "loaded";
    markImageState(resolvedFrameNode, "loaded");
  };

  const markError = () => {
    settled = true;
    imageNode.classList.add("is-loaded");
    imageNode.dataset.imageState = "error";
    markImageState(resolvedFrameNode, "error");
  };

  imageNode.onload = () => {
    markLoaded();
  };

  imageNode.onerror = () => {
    if (sourceIndex < sources.length - 1) {
      sourceIndex += 1;
      settled = false;
      imageNode.src = sources[sourceIndex];
      return;
    }

    markError();
  };

  const assignSource = () => {
    imageNode.src = sources[0] || "";

    if (imageNode.complete) {
      if (imageNode.naturalWidth > 0) {
        markLoaded();
        return;
      }

      imageNode.onerror?.();
    }
  };

  if (defer) {
    window.requestAnimationFrame(assignSource);
    return;
  }

  assignSource();
}

function createSkeletonLine(className) {
  const line = document.createElement("span");
  line.className = className;
  return line;
}

function createBookCardSkeleton({ showDescription = false, showMeta = true } = {}) {
  const article = document.createElement("article");
  article.className = "book-card book-card--skeleton";

  const surface = document.createElement("div");
  surface.className = "book-card-surface";
  surface.setAttribute("aria-hidden", "true");

  const media = document.createElement("div");
  media.className = "book-media";
  media.dataset.imageState = "loading";

  const content = document.createElement("div");
  content.className = "book-card-content";

  content.appendChild(createSkeletonLine("skeleton-block skeleton-line skeleton-line--title"));
  content.appendChild(createSkeletonLine("skeleton-block skeleton-line skeleton-line--subtitle"));

  if (showDescription) {
    content.appendChild(createSkeletonLine("skeleton-block skeleton-line skeleton-line--description"));
  }

  if (showMeta) {
    content.appendChild(createSkeletonLine("skeleton-block skeleton-line skeleton-line--meta"));
  }

  surface.append(media, content);
  article.appendChild(surface);
  return article;
}

function renderBookCardSkeletons(containerNode, count, options = {}) {
  if (!containerNode) {
    return;
  }

  const itemCount = Math.max(1, Number(count) || 0);
  containerNode.replaceChildren();

  for (let index = 0; index < itemCount; index += 1) {
    containerNode.appendChild(createBookCardSkeleton(options));
  }
}

window.BiaCungPageLoader = {
  show: showPageLoader,
  hide: hidePageLoader,
  handoff: handoffPageLoader
};

window.BiaCungImageLoader = {
  mount: mountManagedImage,
  getOptimizedUrl: getOptimizedImageUrl
};

window.BiaCungSkeleton = {
  createBookCard: createBookCardSkeleton,
  renderBookCardGrid: renderBookCardSkeletons
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    showPageLoader();
  }, { once: true });
} else {
  showPageLoader();
}

pageLoaderFallbackTimer = window.setTimeout(() => {
  hidePageLoader();
}, PAGE_LOADER_FALLBACK_TIMEOUT);
