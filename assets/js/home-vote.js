// Poll cards on the home page and on /vote/: each [data-home-vote] card links to /vote/<poll> and,
// when the vote API answers, shows the live count (total, top 3, or "N phiếu" and the leading choice,
// whichever hooks the card has). Results are fetched once per page view (no polling) to keep API usage low.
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

  // Same rule as page-loader.js: a resized copy only on biacung.com, at a width the free quota covers.
  function getImageUrl(src) {
    if (window.location.hostname !== "biacung.com" || !/^\/assets\/img\/.+\.(?:jpe?g|png|webp)$/i.test(src)) {
      return src;
    }
    return `/cdn-cgi/image/width=480,fit=scale-down,format=auto,onerror=redirect${src}`;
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
    imageNode.addEventListener("error", () => {
      if (imageNode.getAttribute("src") !== src) {
        imageNode.src = src;
      }
    }, { once: true });
    imageNode.loading = imageNode.hasAttribute("data-home-vote-eager") ? "eager" : "lazy";
    imageNode.decoding = "async";
    imageNode.src = getImageUrl(src);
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
    const countNode = cardNode.querySelector("[data-home-vote-count]");
    const countBox = cardNode.querySelector("[data-home-vote-count-box]");
    const leadNode = cardNode.querySelector("[data-home-vote-lead]");
    const leadBox = cardNode.querySelector("[data-home-vote-lead-box]");

    const total = Number(results.total) || 0;
    const counts = results.counts || {};
    const savedChoice = readSavedChoice(poll.id);
    const savedOption = poll.options.find((option) => option.id === savedChoice);
    const setState = (text) => {
      if (stateNode) {
        stateNode.textContent = text;
      }
    };

    if (results.status === "closed") {
      badgeNode?.classList.add("is-closed");
      setState("Đã đóng bình chọn");
      if (ctaNode) {
        ctaNode.textContent = "Xem kết quả";
      }
    } else if (savedOption) {
      setState(`Bạn đã chọn: ${savedOption.label}`);
      if (ctaNode) {
        ctaNode.textContent = "Xem kết quả";
      }
    } else if (results.status === "open" && formatDeadline(poll.closes_at)) {
      setState(`Đang mở bình chọn đến hết ${formatDeadline(poll.closes_at)}`);
    }

    // "N phiếu" (shown even at 0, since the API answered).
    if (countNode && countBox) {
      countNode.textContent = formatNumber(total);
      countBox.hidden = false;
    }

    const ranked = poll.options
      .map((option) => ({ option, count: Number(counts[option.id]) || 0 }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);

    // "Dẫn đầu": the choice with the most votes (the first one in the poll's order on a tie).
    if (leadNode && leadBox && ranked.length) {
      leadNode.textContent = ranked[0].option.label;
      leadBox.hidden = false;
    }

    if (total > 0 && totalNode && topNode) {
      totalNode.innerHTML = `<strong>${formatNumber(total)}</strong> người đã bình chọn`;
      totalNode.hidden = false;
      const top = ranked.slice(0, TOP_COUNT);
      topNode.replaceChildren(...top.map((item) => buildRow(item.option, item.count, total)));
      topNode.hidden = top.length === 0;
    }
  }

  async function load(cardNode) {
    const pollId = encodeURIComponent(cardNode.dataset.homeVote);
    const [poll, results] = await Promise.all([
      fetch(`/data/vote/${pollId}.json`, { cache: "no-cache" }).then((response) => response.json()).catch(() => null),
      fetch(`${API_BASE}${pollId}`, { cache: "no-store" }).then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.json();
      }).catch(() => null)
    ]);
    if (!poll) {
      return;
    }
    if (results) {
      render(cardNode, poll, results);
      return;
    }
    // API not reachable: keep the static teaser (it still links to the poll page), and still say
    // until when the poll is open, from the poll's own file.
    const deadline = formatDeadline(poll.closes_at);
    const stateNode = cardNode.querySelector("[data-home-vote-state]");
    if (deadline && stateNode && Date.parse(poll.closes_at) > Date.now()) {
      stateNode.textContent = `Đang mở bình chọn đến hết ${deadline}`;
    }
  }

  cardNodes.forEach((cardNode) => {
    cardNode.querySelectorAll("[data-home-vote-src]").forEach(mountImage);
    load(cardNode);
  });
})();
