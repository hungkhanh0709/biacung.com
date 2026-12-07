// Home page poll teasers: each [data-home-vote] card shows the live total and the top 3 options
// and links to /vote/<poll>. Results are fetched once per page view (no polling) to keep API usage low.
(function () {
  const cardNodes = document.querySelectorAll("[data-home-vote]");
  if (!cardNodes.length) {
    return;
  }

  const isLocalHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  const API_BASE = `${isLocalHost ? `http://${window.location.hostname}:8787` : ""}/api/vote/`;
  const TOP_COUNT = 3;

  function formatNumber(value) {
    return Number(value || 0).toLocaleString("vi-VN");
  }

  // closes_at is the first moment the poll is closed, so show the day before it.
  function formatDeadline(closesAt) {
    const time = Date.parse(closesAt || "");
    if (Number.isNaN(time)) {
      return "";
    }
    // Build "dd/mm" by hand: some browsers format vi-VN dates as "dd-mm".
    const parts = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" })
      .formatToParts(new Date(time - 1));
    const pick = (type) => parts.find((part) => part.type === type)?.value || "";
    return `${pick("day")}/${pick("month")}`;
  }

  function readSavedChoice(pollId) {
    try {
      return JSON.parse(window.localStorage.getItem(`biacung.vote.${pollId}`) || "null")?.option_id || null;
    } catch (error) {
      return null;
    }
  }

  function mountImage(imageNode) {
    if (!imageNode) {
      return;
    }
    const src = imageNode.dataset.homeVoteSrc;
    const loader = window.BiaCungImageLoader;
    if (loader?.mount) {
      loader.mount({ imageNode, frameNode: imageNode.parentElement, src, alt: imageNode.alt, size: "cover" });
      return;
    }
    imageNode.addEventListener("load", () => imageNode.classList.add("is-loaded"), { once: true });
    imageNode.loading = "lazy";
    imageNode.src = src;
  }

  function buildRow(option, count, total) {
    const percent = total ? Math.round((count * 1000) / total) / 10 : 0;
    const row = document.createElement("span");
    row.className = "home-vote-row";
    row.innerHTML =
      '<span class="home-vote-row-head"><span class="home-vote-row-name"></span><span class="home-vote-row-value"></span></span>' +
      '<span class="home-vote-track"><span class="home-vote-fill" style="inline-size:0"></span></span>';
    row.querySelector(".home-vote-row-name").textContent = option.label;
    row.querySelector(".home-vote-row-value").textContent = `${percent.toLocaleString("vi-VN")}%`;
    // Set the width on the next frame so the bar animates from 0.
    window.requestAnimationFrame(() => {
      row.querySelector(".home-vote-fill").style.inlineSize = `${percent}%`;
    });
    return row;
  }

  function render(cardNode, poll, results) {
    const badgeNode = cardNode.querySelector("[data-home-vote-badge]");
    const stateNode = cardNode.querySelector("[data-home-vote-state]");
    const topNode = cardNode.querySelector("[data-home-vote-top]");
    const ctaNode = cardNode.querySelector("[data-home-vote-cta]");
    const totalNode = cardNode.querySelector("[data-home-vote-total]");

    const total = Number(results.total) || 0;
    const counts = results.counts || {};
    const savedChoice = readSavedChoice(poll.id);
    const savedOption = poll.options.find((option) => option.id === savedChoice);

    if (results.status === "closed") {
      badgeNode.classList.add("is-closed");
      stateNode.textContent = "Đã đóng bình chọn";
      ctaNode.textContent = "Xem kết quả";
    } else if (savedOption) {
      stateNode.textContent = `Bạn đã chọn: ${savedOption.label}`;
      ctaNode.textContent = "Xem kết quả";
    } else if (results.status === "open" && formatDeadline(poll.closes_at)) {
      stateNode.textContent = `Đang mở bình chọn đến hết ${formatDeadline(poll.closes_at)}`;
    }

    if (total > 0) {
      totalNode.innerHTML = `<strong>${formatNumber(total)}</strong> người đã bình chọn`;
      totalNode.hidden = false;

      const top = poll.options
        .map((option) => ({ option, count: Number(counts[option.id]) || 0 }))
        .filter((item) => item.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, TOP_COUNT);
      topNode.replaceChildren(...top.map((item) => buildRow(item.option, item.count, total)));
      topNode.hidden = top.length === 0;
    }
  }

  async function load(cardNode) {
    const pollId = encodeURIComponent(cardNode.dataset.homeVote);
    try {
      const [poll, results] = await Promise.all([
        fetch(`/data/vote/${pollId}.json`, { cache: "no-cache" }).then((response) => response.json()),
        fetch(`${API_BASE}${pollId}`, { cache: "no-store" }).then((response) => {
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          return response.json();
        })
      ]);
      render(cardNode, poll, results);
    } catch (error) {
      // API not reachable: keep the static teaser, it still links to the poll page.
    }
  }

  cardNodes.forEach((cardNode) => {
    mountImage(cardNode.querySelector("[data-home-vote-src]"));
    load(cardNode);
  });
})();
