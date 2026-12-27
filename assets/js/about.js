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

// The beat being read: the card whose middle is nearest 45% of the screen (wireframe 11).
function setupBeats() {
  const beats = Array.from(document.querySelectorAll("[data-about-beat]"));
  if (!beats.length) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    const line = window.innerHeight * 0.45;
    let best = beats[0];
    let bestDistance = Infinity;
    beats.forEach((beat) => {
      const box = beat.getBoundingClientRect();
      const distance = Math.abs(box.top + box.height / 2 - line);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = beat;
      }
    });
    beats.forEach((beat) => beat.classList.toggle("is-current", beat === best));
  };
  const request = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  update();
}

setupBeats();
