// Vote page: renders the options from data/vote/<poll>.json, sends one vote per device to the
// vote API (Cloudflare Worker on /api/vote/<poll>) and keeps the results live by polling.
(function () {
  const mainNode = document.querySelector("[data-vote-poll]");
  if (!mainNode) {
    return;
  }

  const pollId = mainNode.dataset.votePoll;
  const isLocalHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  // On localhost the API runs separately (npm run vote:dev); on biacung.com it shares the origin.
  const API_URL = `${isLocalHost ? `http://${window.location.hostname}:8787` : ""}/api/vote/${encodeURIComponent(pollId)}`;
  const POLL_URL = `/data/vote/${encodeURIComponent(pollId)}.json`;
  const REFRESH_MS = 30000;
  const MAX_BACKOFF_MS = 60000;
  const DEVICE_KEY = "biacung.vote.device";
  const CHOICE_KEY = `biacung.vote.${pollId}`;
  const IMAGE_CDN_HOSTNAME = "biacung.com";
  const IMAGE_WIDTHS = { card: 480, cover: 1200 };
  const TURNSTILE_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  const CHECK_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const formNode = document.querySelector("[data-vote-options]")?.closest("form");
  const optionsNode = document.querySelector("[data-vote-options]");
  const otherNode = document.querySelector("[data-vote-other]");
  const otherInput = document.querySelector("[data-vote-other-input]");
  const submitButton = document.querySelector("[data-vote-submit]");
  const statusNode = document.querySelector("[data-vote-status]");
  const resultsNode = document.querySelector("[data-vote-results]");
  const resultsFootNode = document.querySelector("[data-vote-results-foot]");
  const totalNodes = document.querySelectorAll("[data-vote-total]");
  const updatedNode = document.querySelector("[data-vote-updated]");
  const deadlineNode = document.querySelector("[data-vote-deadline]");
  const ctaNode = document.querySelector("[data-vote-cta]");
  const deadlineSepNode = document.querySelector("[data-vote-deadline-sep]");
  const liveNode = document.querySelector(".vote-live");
  const turnstileNode = document.querySelector("[data-vote-turnstile]");
  const shareButton = document.querySelector("[data-vote-share]");
  const copyButton = document.querySelector("[data-vote-copy]");
  const copyLabel = document.querySelector("[data-vote-copy-label]");

  const state = {
    poll: null,
    results: null,
    myChoice: null,
    selected: "",
    submitting: false,
    refreshTimer: 0,
    failures: 0,
    turnstileSiteKey: "",
    turnstileToken: "",
    turnstileWidgetId: null,
    turnstileLoading: null,
    resultRows: new Map()
  };

  // ---------- Small helpers ----------

  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      // Private mode or storage disabled: the vote still counts, the page just forgets it on reload.
    }
  }

  function createUuid() {
    if (window.crypto?.randomUUID) {
      return window.crypto.randomUUID();
    }
    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function getDeviceId() {
    let deviceId = readStorage(DEVICE_KEY);
    if (!deviceId || !/^[0-9a-f-]{36}$/i.test(deviceId)) {
      deviceId = createUuid();
      writeStorage(DEVICE_KEY, deviceId);
    }
    return deviceId;
  }

  function readSavedChoice() {
    try {
      const saved = JSON.parse(readStorage(CHOICE_KEY) || "null");
      return saved && typeof saved.option_id === "string" ? saved.option_id : null;
    } catch (error) {
      return null;
    }
  }

  function saveChoice(optionId) {
    writeStorage(CHOICE_KEY, JSON.stringify({ option_id: optionId, voted_at: new Date().toISOString() }));
  }

  function formatNumber(value) {
    return Number(value || 0).toLocaleString("vi-VN");
  }

  // closes_at is the first moment the poll is closed, so show the day before it ("đến hết 25/12").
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

  function formatTime(date) {
    return date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  // Same rule as page-loader.js: only on biacung.com, only the 2 widths covered by the free quota.
  function getImageUrl(src, size) {
    const width = IMAGE_WIDTHS[size];
    if (!width || window.location.hostname !== IMAGE_CDN_HOSTNAME || !/^\/assets\/img\/.+\.(?:jpe?g|png|webp)$/i.test(src)) {
      return src;
    }
    return `/cdn-cgi/image/width=${width},fit=scale-down,format=auto,onerror=redirect${src}`;
  }

  function setImage(imageNode, src, size) {
    const optimized = getImageUrl(src, size);
    imageNode.addEventListener(
      "error",
      () => {
        if (imageNode.src !== new URL(src, window.location.href).href) {
          imageNode.src = src;
        }
      },
      { once: true }
    );
    imageNode.src = optimized;
  }

  function getDetailUrl(example) {
    const query = new URLSearchParams({ id: example.book_id });
    if (example.edition_id) {
      query.set("edition", example.edition_id);
    }
    return `/detail?${query.toString()}`;
  }

  function getOption(optionId) {
    return state.poll?.options.find((option) => option.id === optionId) || null;
  }

  function setStatus(message, tone = "") {
    statusNode.textContent = message;
    statusNode.classList.toggle("is-success", tone === "success");
    statusNode.classList.toggle("is-error", tone === "error");
  }

  // ---------- Options ----------

  function buildOptionCard(option) {
    const card = document.createElement("label");
    card.className = "vote-option";
    card.dataset.optionId = option.id;

    const input = document.createElement("input");
    input.type = "radio";
    input.name = "vote-option";
    input.value = option.id;

    const media = document.createElement("span");
    media.className = "vote-option-media";
    if (option.example?.image) {
      const image = document.createElement("img");
      // The example title is already in the card text, so the picture is decorative for screen readers.
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      setImage(image, option.example.image, "card");
      media.appendChild(image);
    } else {
      media.classList.add("vote-option-media--other");
      media.setAttribute("aria-hidden", "true");
      media.append("?");
    }

    const check = document.createElement("span");
    check.className = "vote-option-check";
    check.innerHTML = CHECK_ICON;
    media.appendChild(check);

    const body = document.createElement("span");
    body.className = "vote-option-body";

    const label = document.createElement("span");
    label.className = "vote-option-label";
    label.textContent = option.label;

    const summary = document.createElement("span");
    summary.className = "vote-option-summary";
    summary.textContent = option.summary || "";

    body.append(label, summary);

    if (option.example?.book_id) {
      const example = document.createElement("span");
      example.className = "vote-option-example";
      const link = document.createElement("a");
      link.href = getDetailUrl(option.example);
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = option.example.label;
      example.append("Ví dụ: ", link);
      body.appendChild(example);
    }

    card.append(input, media, body);
    return card;
  }

  function renderOptions() {
    optionsNode.replaceChildren(...state.poll.options.map(buildOptionCard));
    otherInput.maxLength = state.poll.other_max_length || 80;
  }

  function onOptionChange(event) {
    if (event.target.name !== "vote-option" || formNode.classList.contains("is-locked")) {
      return;
    }
    state.selected = event.target.value;
    const option = getOption(state.selected);
    otherNode.hidden = !option?.allows_text;
    if (option?.allows_text) {
      otherInput.focus({ preventScroll: true });
    }
    submitButton.disabled = state.submitting;
    setStatus("");
  }

  // After voting (or when the poll is closed) the form shows the choice and cannot be changed.
  // Hero button: "Bình chọn ngay" while this device can still vote, otherwise jump to the results.
  function updateCta() {
    if (!ctaNode) {
      return;
    }
    const canVote = state.results?.status !== "closed" && !state.myChoice;
    ctaNode.textContent = canVote ? "Bình chọn ngay" : "Xem kết quả";
    ctaNode.setAttribute("href", canVote ? "#vote-form" : "#vote-results");
  }

  function isClosed() {
    return state.results?.status === "closed";
  }

  function lockForm(choiceId, message, tone) {
    state.myChoice = choiceId;
    formNode.classList.add("is-locked");
    submitButton.disabled = true;
    otherNode.hidden = true;
    turnstileNode.hidden = true;

    optionsNode.querySelectorAll("input[name='vote-option']").forEach((input) => {
      input.checked = input.value === choiceId;
      input.disabled = true;
    });
    optionsNode.querySelectorAll(".vote-option-mine").forEach((node) => node.remove());
    const chosenMedia = optionsNode.querySelector(`[data-option-id="${choiceId}"] .vote-option-media`);
    if (chosenMedia) {
      const badge = document.createElement("span");
      badge.className = "vote-option-mine";
      badge.textContent = "Phiếu của bạn";
      chosenMedia.appendChild(badge);
    }

    if (message) {
      setStatus(message, tone);
    }
    updateCta();
    if (state.results) {
      renderResults(state.results);
    }
  }

  // ---------- Results ----------

  function buildResultRow(option) {
    const item = document.createElement("li");
    item.className = "vote-result";
    item.innerHTML =
      '<div class="vote-result-row"><span class="vote-result-name"></span>' +
      '<span class="vote-result-value"><strong>0</strong> · <span>0%</span></span></div>' +
      '<div class="vote-result-track"><div class="vote-result-fill"></div></div>';
    item.querySelector(".vote-result-name").textContent = option.label;
    const row = {
      item,
      name: item.querySelector(".vote-result-name"),
      count: item.querySelector(".vote-result-value strong"),
      percent: item.querySelector(".vote-result-value span"),
      fill: item.querySelector(".vote-result-fill"),
      track: item.querySelector(".vote-result-track"),
      last: null
    };
    row.track.setAttribute("role", "presentation");
    return row;
  }

  function setTag(row, className, text, visible) {
    let tag = row.name.querySelector(`.${className}`);
    if (visible && !tag) {
      tag = document.createElement("span");
      tag.className = `vote-result-tag ${className}`;
      tag.textContent = text;
      row.name.appendChild(tag);
    } else if (!visible && tag) {
      tag.remove();
    }
  }

  function renderResults(results) {
    if (!state.poll) {
      return;
    }
    const total = Number(results.total) || 0;
    const counts = results.counts || {};
    const maxCount = Math.max(0, ...state.poll.options.map((option) => Number(counts[option.id]) || 0));

    if (!state.resultRows.size) {
      state.poll.options.forEach((option) => state.resultRows.set(option.id, buildResultRow(option)));
      resultsNode.replaceChildren(...Array.from(state.resultRows.values(), (row) => row.item));
    }

    state.poll.options.forEach((option) => {
      const row = state.resultRows.get(option.id);
      const count = Number(counts[option.id]) || 0;
      const percent = total ? Math.round((count * 1000) / total) / 10 : 0;
      row.count.textContent = formatNumber(count);
      row.percent.textContent = `${percent.toLocaleString("vi-VN")}%`;
      row.fill.style.inlineSize = `${percent}%`;
      row.item.setAttribute("aria-label", `${option.label}: ${formatNumber(count)} phiếu, ${percent}%`);

      const isLead = maxCount > 0 && count === maxCount;
      row.item.classList.toggle("is-lead", isLead);
      setTag(row, "vote-result-tag--lead", "Dẫn đầu", isLead);
      setTag(row, "vote-result-tag--mine", "Bạn chọn", state.myChoice === option.id);

      // Small pulse when a count goes up while the page is open.
      if (row.last !== null && count > row.last) {
        row.item.classList.remove("is-bumped");
        void row.item.offsetWidth;
        row.item.classList.add("is-bumped");
      }
      row.last = count;
    });

    totalNodes.forEach((node) => {
      node.textContent = formatNumber(total);
    });
    const closed = results.status === "closed";
    updatedNode.textContent = closed ? "đã đóng bình chọn" : `cập nhật ${formatTime(new Date())}`;
    liveNode?.classList.remove("is-offline");
    liveNode?.classList.toggle("is-closed", closed);

    const deadline = formatDeadline(state.poll.closes_at);
    const showDeadline = results.status === "open" && Boolean(deadline);
    deadlineNode.textContent = showDeadline ? `đến hết ${deadline}` : "";
    deadlineNode.hidden = !showDeadline;
    deadlineSepNode.hidden = !showDeadline;

    if (results.status === "closed") {
      resultsFootNode.textContent = "Bình chọn đã đóng. Đây là kết quả cuối cùng.";
    } else if (results.status === "upcoming") {
      resultsFootNode.textContent = "Bình chọn chưa mở.";
    } else {
      resultsFootNode.textContent = `Tự động cập nhật kết quả sau mỗi ${REFRESH_MS / 1000} giây.`;
    }
  }

  function applyPollStatus(status) {
    if (formNode.classList.contains("is-locked") || status === "open") {
      return;
    }
    formNode.classList.add("is-locked");
    submitButton.disabled = true;
    optionsNode.querySelectorAll("input").forEach((input) => {
      input.disabled = true;
    });
    setStatus(status === "upcoming" ? "Bình chọn chưa mở, hẹn bạn quay lại sau." : "Bình chọn đã đóng. Cảm ơn bạn đã quan tâm!");
  }

  async function fetchResults() {
    const response = await fetch(API_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return response.json();
  }

  function scheduleRefresh() {
    window.clearTimeout(state.refreshTimer);
    const delay = state.failures ? Math.min(REFRESH_MS * 2 ** state.failures, MAX_BACKOFF_MS) : REFRESH_MS;
    state.refreshTimer = window.setTimeout(refresh, delay);
  }

  async function refresh() {
    if (document.hidden) {
      return;
    }
    try {
      const results = await fetchResults();
      state.failures = 0;
      state.results = results;
      renderResults(results);
      applyPollStatus(results.status);
      updateCta();
      // Results are final once the poll is closed, so stop asking the server.
      if (isClosed()) {
        window.clearTimeout(state.refreshTimer);
        return;
      }
      setupTurnstile(results.turnstile_site_key);
    } catch (error) {
      state.failures += 1;
      liveNode?.classList.add("is-offline");
      updatedNode.textContent = "đang thử kết nối lại…";
      if (!state.results) {
        resultsFootNode.textContent = "Chưa kết nối được máy chủ bình chọn. Trang sẽ tự thử lại.";
      }
    }
    scheduleRefresh();
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !isClosed()) {
      window.clearTimeout(state.refreshTimer);
      refresh();
    }
  });

  // ---------- Turnstile (bot check), only when the Worker provides a site key ----------

  function loadTurnstileScript() {
    if (!state.turnstileLoading) {
      state.turnstileLoading = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = TURNSTILE_SCRIPT;
        script.async = true;
        script.onload = () => resolve(window.turnstile);
        script.onerror = reject;
        document.head.appendChild(script);
      });
    }
    return state.turnstileLoading;
  }

  async function setupTurnstile(siteKey) {
    if (!siteKey || state.turnstileSiteKey || formNode.classList.contains("is-locked")) {
      return;
    }
    state.turnstileSiteKey = siteKey;
    try {
      const turnstile = await loadTurnstileScript();
      turnstileNode.hidden = false;
      state.turnstileWidgetId = turnstile.render(turnstileNode, {
        sitekey: siteKey,
        appearance: "interaction-only",
        language: "vi",
        callback: (token) => {
          state.turnstileToken = token;
        },
        "expired-callback": () => {
          state.turnstileToken = "";
        },
        "error-callback": () => {
          state.turnstileToken = "";
        }
      });
    } catch (error) {
      setStatus("Không tải được bước xác minh chống spam. Hãy tải lại trang.", "error");
    }
  }

  function resetTurnstile() {
    state.turnstileToken = "";
    if (state.turnstileWidgetId !== null && window.turnstile) {
      window.turnstile.reset(state.turnstileWidgetId);
    }
  }

  // Wait a little for the invisible check to finish before sending the vote.
  async function waitForTurnstileToken(timeoutMs = 15000) {
    const startedAt = Date.now();
    while (!state.turnstileToken && Date.now() - startedAt < timeoutMs) {
      await new Promise((resolve) => window.setTimeout(resolve, 250));
    }
    return state.turnstileToken;
  }

  // ---------- Submit ----------

  const ERROR_MESSAGES = {
    too_many_votes: "Mạng bạn đang dùng đã gửi quá nhiều phiếu. Bạn thử lại bằng mạng khác nhé.",
    captcha_failed: "Bước xác minh chống spam chưa thành công. Bạn thử bấm gửi lại nhé.",
    poll_closed: "Bình chọn đã đóng. Cảm ơn bạn đã quan tâm!",
    poll_not_open: "Bình chọn chưa mở, hẹn bạn quay lại sau.",
    invalid_option: "Lựa chọn không hợp lệ. Bạn tải lại trang rồi chọn lại nhé.",
    unavailable: "Máy chủ bình chọn đang bận. Bạn thử lại sau ít phút nhé."
  };

  async function onSubmit(event) {
    event.preventDefault();
    if (state.submitting || formNode.classList.contains("is-locked")) {
      return;
    }
    if (!state.selected) {
      setStatus("Bạn chọn một chất liệu trước đã nhé.", "error");
      return;
    }

    state.submitting = true;
    submitButton.disabled = true;
    setStatus("Đang gửi phiếu…");

    try {
      let token = "";
      if (state.turnstileSiteKey) {
        setStatus("Đang xác minh chống spam…");
        token = await waitForTurnstileToken();
        if (!token) {
          throw Object.assign(new Error("captcha"), { code: "captcha_failed" });
        }
      }

      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          device_id: getDeviceId(),
          option_id: state.selected,
          other_text: getOption(state.selected)?.allows_text ? otherInput.value : "",
          turnstile_token: token
        })
      });
      const payload = await response.json().catch(() => ({}));

      if (payload.results) {
        state.results = payload.results;
      }

      if (response.status === 201) {
        saveChoice(payload.your_choice);
        lockForm(payload.your_choice, `Cảm ơn bạn! Đã ghi nhận phiếu cho “${getOption(payload.your_choice)?.label}”.`, "success");
        return;
      }
      if (response.status === 409 && payload.your_choice) {
        saveChoice(payload.your_choice);
        lockForm(payload.your_choice, `Thiết bị này đã bình chọn “${getOption(payload.your_choice)?.label}” trước đó.`, "success");
        return;
      }
      throw Object.assign(new Error(payload.error || `HTTP ${response.status}`), { code: payload.error });
    } catch (error) {
      if (error.code === "poll_closed" || error.code === "poll_not_open") {
        applyPollStatus(error.code === "poll_closed" ? "closed" : "upcoming");
        return;
      }
      resetTurnstile();
      setStatus(ERROR_MESSAGES[error.code] || ERROR_MESSAGES.unavailable, "error");
      submitButton.disabled = false;
    } finally {
      state.submitting = false;
    }
  }

  // ---------- Share ----------

  // Share the canonical URL (with the trailing slash), not whatever address the visitor typed.
  function getShareUrl() {
    return document.querySelector('link[rel="canonical"]')?.href || window.location.href.split("#")[0];
  }

  // Phone share sheet: lists Zalo, Messenger and other installed apps.
  async function onShare() {
    try {
      await navigator.share({
        title: document.title,
        text: "Bình chọn chất liệu bìa cho S500 Truyện cổ Andersen",
        url: getShareUrl()
      });
    } catch (error) {
      // User closed the share sheet: nothing to do.
    }
  }

  async function onCopy() {
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      copyLabel.textContent = "Đã chép!";
    } catch (error) {
      window.prompt("Chép liên kết này:", url);
      return;
    }
    window.setTimeout(() => {
      copyLabel.textContent = "Chép liên kết";
    }, 2500);
  }

  function setupShare() {
    // Desktop share menus rarely include Zalo, so the share sheet button is for touch devices only.
    if (shareButton && navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      shareButton.hidden = false;
      shareButton.addEventListener("click", onShare);
    }
    copyButton?.addEventListener("click", onCopy);
  }

  // ---------- Start ----------

  async function init() {
    document.querySelectorAll("[data-vote-src]").forEach((imageNode) => {
      setImage(imageNode, imageNode.dataset.voteSrc, imageNode.dataset.voteSize);
    });

    formNode.addEventListener("change", onOptionChange);
    formNode.addEventListener("submit", onSubmit);
    setupShare();

    try {
      const response = await fetch(POLL_URL, { cache: "no-cache" });
      state.poll = await response.json();
    } catch (error) {
      optionsNode.replaceChildren();
      setStatus("Không tải được danh sách lựa chọn. Bạn tải lại trang nhé.", "error");
      return;
    }

    renderOptions();
    const savedChoice = readSavedChoice();
    if (savedChoice && getOption(savedChoice)) {
      lockForm(savedChoice, `Bạn đã bình chọn “${getOption(savedChoice).label}”. Cảm ơn bạn!`, "success");
    }
    refresh();
  }

  init();
})();
