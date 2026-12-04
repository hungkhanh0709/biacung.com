async function main() {
  const authorCountEl = document.getElementById("author-count");
  const bookCountEl = document.getElementById("book-count");
  const editionCountEl = document.getElementById("edition-count");
  const statValueNodes = document.querySelectorAll("[data-about-stat-value]");

  if (!authorCountEl || !bookCountEl || !editionCountEl) {
    window.BiaCungPageLoader?.hide();
    return;
  }

  window.BiaCungPageLoader?.handoff("Đang tải trang giới thiệu...");

  const applyStatValue = (node, value) => {
    if (!node) {
      return;
    }

    node.textContent = value;
    node.classList.remove("skeleton-block", "skeleton-inline");
  };

  try {
    // Counts are computed at release time (npm run build → data/site-stats.json).
    const response = await fetch("data/site-stats.json", { cache: "no-cache" });
    if (!response.ok) {
      throw new Error("Failed to fetch about stats");
    }

    const stats = await response.json();
    const formatCount = (value) => (Number.isFinite(value) ? String(value) : "—");

    applyStatValue(authorCountEl, formatCount(stats?.authors));
    applyStatValue(bookCountEl, formatCount(stats?.books));
    applyStatValue(editionCountEl, formatCount(stats?.editions));
  } catch (error) {
    statValueNodes.forEach((node) => {
      applyStatValue(node, "—");
    });
  } finally {
    window.BiaCungPageLoader?.hide();
  }
}

main();
