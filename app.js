(function () {
  "use strict";

  const cfg = window.INVITATION_CONFIG;
  if (!cfg) return;

  const $ = (id) => document.getElementById(id);

  function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2600);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => showToast(successMsg));
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } finally {
      document.body.removeChild(ta);
    }
  }

  // 1. Hydrate Couple & Guest Info
  const coupleDisplay =
    cfg.couple.displayOrder === "groom-first"
      ? `${cfg.couple.groomShort} & ${cfg.couple.brideShort}`
      : `${cfg.couple.brideShort} & ${cfg.couple.groomShort}`;

  document.title = `The Wedding Of ${coupleDisplay}`;
  const coverEl = $("cover-couple-names");
  if (coverEl && !coverEl.querySelector("img")) {
    coverEl.textContent = coupleDisplay;
  }
  $("hero-couple-names").textContent = coupleDisplay;
  $("hero-date").textContent = cfg.couple.heroSubtitleHidden || "The Wedding Invitation";
  $("gallery-couple").textContent = coupleDisplay;
  $("closing-couple-names").textContent = coupleDisplay;

  const params = new URLSearchParams(window.location.search);
  const guestParam = params.get("to") || params.get("guest");
  if (guestParam && guestParam.trim()) {
    $("guest-name").textContent = guestParam.trim();
  }

  // 2. Hydrate Bride & Groom Profiles
  function hydrateProfile(prefix, data) {
    $(`${prefix}-photo`).src = data.photo;
    $(`${prefix}-name`).textContent = data.fullName;
    $(`${prefix}-order`).textContent = data.childOrder;
    $(`${prefix}-parents`).textContent = data.parents;

    const waBtn = $(`${prefix}-wa-link`);
    if (waBtn) waBtn.classList.add("hidden");

    const igBtn = $(`${prefix}-ig-link`);
    if (data.instagram && data.instagramUrl) {
      igBtn.href = data.instagramUrl;
      $(`${prefix}-ig-handle`).textContent = data.instagram;
      igBtn.classList.remove("hidden");
    } else if (waBtn && data.whatsapp && data.whatsappLink) {
      waBtn.href = data.whatsappLink;
      $(`${prefix}-wa-handle`).textContent = data.whatsapp;
      waBtn.classList.remove("hidden");
    }
  }
  hydrateProfile("bride", cfg.bride);
  hydrateProfile("groom", cfg.groom);

  // 3. Hydrate Quote
  $("quote-text").textContent = cfg.quote.text;
  $("quote-source").textContent = cfg.quote.source;

  // 4. Interactive Event Reveal (Pengganti Countdown) & Events
  if (cfg.eventReveal) {
    $("reveal-prompt-title").textContent = cfg.eventReveal.promptTitle;
    $("reveal-prompt-text").textContent = cfg.eventReveal.promptText;
    $("btn-unlock-events-text").textContent = cfg.eventReveal.buttonText;
    $("events-locked-notice").textContent = cfg.eventReveal.lockedNotice;
  }

  function hydrateEvent(prefix, data) {
    $(`${prefix}-title`).textContent = data.title;
    $(`${prefix}-dayname`).textContent = data.dayName || "";
    $(`${prefix}-day`).textContent = data.dayNumber;
    $(`${prefix}-month`).textContent = data.monthYear;
    $(`${prefix}-time`).textContent = data.time;
    $(`${prefix}-venue`).textContent = data.venue;
    $(`${prefix}-address`).textContent = data.address;
    $(`${prefix}-maps`).href = data.mapsUrl;
  }
  hydrateEvent("akad", cfg.events.akad);
  hydrateEvent("resepsi", cfg.events.resepsi);

  let eventsUnlocked = false;
  const btnUnlockEvents = $("btn-unlock-events");
  const eventsLockedState = $("events-locked-state");
  const eventsUnlockedContent = $("events-unlocked-content");
  const revealBadge = $("reveal-unlocked-badge");
  const revealCard = $("reveal-trigger-card");

  btnUnlockEvents.addEventListener("click", () => {
    if (!eventsUnlocked) {
      eventsUnlocked = true;
      $("hero-date").textContent = cfg.couple.weddingDateDisplay;
      eventsLockedState.classList.add("hidden");
      eventsUnlockedContent.classList.remove("hidden");
      btnUnlockEvents.classList.add("is-unlocked");
      $("btn-unlock-events-text").textContent = "Waktu Acara Terbuka";
      revealBadge.classList.remove("hidden");
      showToast(cfg.eventReveal.unlockedText);
    }
    $("events").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("btn-scroll-to-unlock").addEventListener("click", () => {
    $("event-reveal-trigger").scrollIntoView({ behavior: "smooth", block: "center" });
    revealCard.classList.add("is-highlighted");
    setTimeout(() => revealCard.classList.remove("is-highlighted"), 1600);
  });

  // 5. Hydrate Dresscode
  $("dresscode-title").textContent = cfg.dresscode.title;
  $("dresscode-label").textContent = cfg.dresscode.label;
  $("dresscode-desc").textContent = cfg.dresscode.description;
  const swatchesEl = $("dresscode-swatches");
  cfg.dresscode.colors.forEach((c) => {
    const dot = document.createElement("span");
    dot.className = "dresscode-circle";
    dot.style.backgroundColor = c.hex;
    dot.title = c.name;
    swatchesEl.appendChild(dot);
  });

  // 6. Hydrate Live Streaming
  if (!cfg.liveStreaming || !cfg.liveStreaming.enabled) {
    $("livestream").classList.add("hidden");
  } else {
    $("livestream-title").textContent = cfg.liveStreaming.title;
    $("livestream-desc").textContent = cfg.liveStreaming.description;
    $("livestream-btn-text").textContent = cfg.liveStreaming.buttonText;
    $("livestream-btn").href = cfg.liveStreaming.url;
  }

  // 7. Hydrate Love Story
  const loveStoryItems = Array.isArray(cfg.loveStory)
    ? cfg.loveStory
    : cfg.loveStory && cfg.loveStory.enabled
      ? cfg.loveStory.items
      : [];

  if (!loveStoryItems || loveStoryItems.length === 0) {
    $("lovestory").classList.add("hidden");
  } else {
    const storyList = $("lovestory-list");
    loveStoryItems.forEach((item) => {
      const article = document.createElement("article");
      article.className = "lovestory-item";
      article.innerHTML = `
        <h3 class="lovestory-item-title"></h3>
        <div class="lovestory-item-body">
          <span class="lovestory-bullet" aria-hidden="true"></span>
          <p></p>
        </div>
      `;
      article.querySelector(".lovestory-item-title").textContent = item.title;
      article.querySelector("p").textContent = item.text;
      storyList.appendChild(article);
    });
  }

  // 8. Hydrate Gallery & Lightbox
  const galleryGrid = $("gallery-grid");
  if (cfg.gallery.length === 2) {
    galleryGrid.classList.add("gallery-two");
  }
  const lightbox = $("lightbox");
  const lightboxImg = $("lightbox-img");
  const lightboxCaption = $("lightbox-caption");

  cfg.gallery.forEach((photo) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gallery-item";
    btn.setAttribute("aria-label", photo.caption || "Lihat foto");
    const img = document.createElement("img");
    img.src = photo.src;
    img.alt = photo.caption || "Foto Prewedding";
    img.loading = "lazy";
    btn.appendChild(img);

    btn.addEventListener("click", () => {
      lightboxImg.src = photo.src;
      lightboxCaption.textContent = photo.caption || "";
      lightbox.classList.remove("hidden");
    });
    galleryGrid.appendChild(btn);
  });

  function closeLightbox() {
    lightbox.classList.add("hidden");
    lightboxImg.src = "";
  }
  $("lightbox-close").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!lightbox.classList.contains("hidden")) closeLightbox();
      const qrModal = $("qr-modal");
      if (qrModal && !qrModal.classList.contains("hidden")) {
        qrModal.classList.add("hidden");
      }
    }
  });

  // 9. Hydrate Wedding Gift & WhatsApp Contact
  $("gift-intro").textContent = cfg.gift.intro;
  const accountsWrap = $("gift-accounts");
  cfg.gift.accounts.forEach((acc) => {
    const card = document.createElement("div");
    card.className = "gift-card";
    card.innerHTML = `
      <div>
        <p class="gift-bank"></p>
        <p class="gift-label">No. Rekening / Akun</p>
        <p class="gift-number"></p>
        <p class="gift-holder"></p>
      </div>
      <button type="button" class="btn-copy-icon" aria-label="Salin Nomor Rekening">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
      </button>
    `;
    card.querySelector(".gift-bank").textContent = acc.bank;
    card.querySelector(".gift-number").textContent = acc.number;
    card.querySelector(".gift-holder").textContent = `a.n ${acc.holder}`;
    card.querySelector(".btn-copy-icon").addEventListener("click", () => {
      copyText(acc.copyValue || acc.number, `Nomor ${acc.bank} tersalin!`);
    });
    accountsWrap.appendChild(card);
  });

  if (cfg.gift.shippingAddress) {
    $("gift-address").textContent = cfg.gift.shippingAddress;
    $("copy-address-btn").addEventListener("click", () => {
      copyText(cfg.gift.shippingAddress, "Alamat pengiriman kado tersalin!");
    });
  } else {
    $("gift-address-box").classList.add("hidden");
  }

  if (cfg.bride.whatsappLink) {
    $("wa-contact-bride").href = cfg.bride.whatsappLink;
  } else {
    $("wa-contact-bride").classList.add("hidden");
  }
  if (cfg.groom.whatsappLink) {
    $("wa-contact-groom").href = cfg.groom.whatsappLink;
  } else {
    $("wa-contact-groom").classList.add("hidden");
  }

  // 10. Hydrate Closing
  $("closing-photo").src = cfg.media.closingPhoto;
  $("closing-message").textContent = cfg.closing.message;
  $("closing-signature").textContent = cfg.closing.signature;
  $("closing-credit").textContent = cfg.closing.credit;

  // 11. Background Video / Fallback
  const bgVideo = $("bg-video");
  const bgFallback = $("bg-fallback");
  if (cfg.media.backgroundFallbackImage) {
    bgFallback.style.backgroundImage = `
      radial-gradient(circle at 30% 25%, rgba(135, 22, 42, 0.62), transparent 62%),
      radial-gradient(circle at 75% 75%, rgba(105, 16, 32, 0.52), transparent 62%),
      linear-gradient(180deg, rgba(22, 5, 9, 0.48), rgba(14, 4, 7, 0.72)),
      url("${cfg.media.backgroundFallbackImage}")
    `;
  }
  if (cfg.media.backgroundVideo) {
    const activateBgVideo = () => {
      bgVideo.classList.add("is-ready");
      bgFallback.style.opacity = "0";
      bgVideo.play().catch(() => {});
    };
    bgVideo.muted = true;
    bgVideo.playsInline = true;
    bgVideo.src = cfg.media.backgroundVideo;
    bgVideo.addEventListener("loadeddata", activateBgVideo);
    bgVideo.addEventListener("canplay", activateBgVideo);
    bgVideo.addEventListener("playing", activateBgVideo);
    bgVideo.load();
    if (bgVideo.readyState >= 2) {
      activateBgVideo();
    }
  }

  // 12. Music & Auto-Scroll Controls
  const audio = $("bg-music");
  const btnMusic = $("btn-music");
  const iconMusicOn = $("icon-music-on");
  const iconMusicOff = $("icon-music-off");
  let isPlaying = false;

  if (cfg.media.backgroundMusic) {
    audio.src = cfg.media.backgroundMusic;
  }

  function updateMusicUI(playing) {
    isPlaying = playing;
    iconMusicOn.classList.toggle("hidden", !playing);
    iconMusicOff.classList.toggle("hidden", playing);
    btnMusic.classList.toggle("is-playing", playing);
  }

  function tryPlayMusic() {
    if (!cfg.media.backgroundMusic) {
      updateMusicUI(false);
      return;
    }
    audio
      .play()
      .then(() => updateMusicUI(true))
      .catch(() => updateMusicUI(false));
  }

  btnMusic.addEventListener("click", () => {
    if (!cfg.media.backgroundMusic) {
      const hint = cfg.media.musicTitleHint
        ? ` (${cfg.media.musicTitleHint})`
        : "";
      showToast(`Tambahkan file MP3${hint} di config.js`);
      return;
    }
    if (isPlaying) {
      audio.pause();
      updateMusicUI(false);
    } else {
      tryPlayMusic();
    }
  });

  // Auto-scroll
  const btnAutoScroll = $("btn-autoscroll");
  let autoScrollRaf = null;
  let isAutoScrolling = false;

  function stopAutoScroll() {
    isAutoScrolling = false;
    btnAutoScroll.classList.remove("is-active");
    if (autoScrollRaf) cancelAnimationFrame(autoScrollRaf);
    autoScrollRaf = null;
  }

  function stepAutoScroll() {
    if (!isAutoScrolling) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (window.scrollY >= maxScroll - 2) {
      stopAutoScroll();
      return;
    }
    window.scrollBy(0, 0.8);
    autoScrollRaf = requestAnimationFrame(stepAutoScroll);
  }

  btnAutoScroll.addEventListener("click", () => {
    if (isAutoScrolling) {
      stopAutoScroll();
    } else {
      isAutoScrolling = true;
      btnAutoScroll.classList.add("is-active");
      autoScrollRaf = requestAnimationFrame(stepAutoScroll);
    }
  });

  ["wheel", "touchstart", "keydown"].forEach((evt) => {
    window.addEventListener(
      evt,
      () => {
        if (isAutoScrolling) stopAutoScroll();
      },
      { passive: true }
    );
  });

  // 13. Open Invitation Button
  $("open-invitation-btn").addEventListener("click", () => {
    $("cover-screen").classList.add("is-opening");
    document.body.classList.remove("locked");
    $("floating-controls").classList.remove("hidden");
    if (cfg.media.backgroundVideo) {
      bgVideo.play().catch(() => {});
    }
    tryPlayMusic();
    window.scrollTo({ top: 0, behavior: "instant" });
  });

  // 14. RSVP & Ucapan (Public API + localStorage fallback)
  if (cfg.rsvp && cfg.rsvp.deadlineText) {
    $("rsvp-deadline").textContent = cfg.rsvp.deadlineText;
  }

  const STORAGE_KEY = "undangan_caca_iqbal_rsvp_v1";
  const TICKET_STORAGE_KEY = "undangan_caca_iqbal_my_ticket_v1";
  const rsvpApi = cfg.rsvp && cfg.rsvp.apiEndpoint ? cfg.rsvp.apiEndpoint : "";
  const rsvpStatusInput = $("rsvp-status");
  const counterButtons = document.querySelectorAll(".rsvp-counter-box");
  let activeTicket = null;

  function buildQrPayload(ticket) {
    return JSON.stringify({
      code: ticket.ticketCode,
      name: ticket.name,
      wa: ticket.whatsapp,
      status: ticket.status,
    });
  }

  function renderQrToCanvas(canvas, text, sizePx) {
    if (!canvas || typeof window.qrcode !== "function") return;
    const qr = window.qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    const quiet = 2;
    const totalModules = count + quiet * 2;
    const scale = Math.max(2, Math.floor(sizePx / totalModules));
    const finalSize = totalModules * scale;

    canvas.width = finalSize;
    canvas.height = finalSize;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, finalSize, finalSize);
    ctx.fillStyle = "#090305";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  function downloadTicketPng(ticket) {
    if (!ticket || typeof window.qrcode !== "function") return;
    const w = 780;
    const h = 1040;
    const pad = 32;
    const cardX = pad;
    const cardY = pad;
    const cardW = w - pad * 2;
    const cardH = h - pad * 2;
    const cardRadius = 32;

    const passCanvas = document.createElement("canvas");
    passCanvas.width = w;
    passCanvas.height = h;
    const ctx = passCanvas.getContext("2d");

    // Dark outer backdrop matching modal overlay
    ctx.fillStyle = "#050203";
    ctx.fillRect(0, 0, w, h);

    // Rounded card background matching .qr-modal-card
    ctx.save();
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
    ctx.clip();

    const grad = ctx.createRadialGradient(w / 2, cardY + 40, 20, w / 2, h * 0.55, cardH * 0.85);
    grad.addColorStop(0, "#3d0913");
    grad.addColorStop(0.68, "#100407");
    grad.addColorStop(1, "#090305");
    ctx.fillStyle = grad;
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.restore();

    // Rounded thin border matching .qr-modal-card
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
    ctx.stroke();

    // Header text
    ctx.textAlign = "center";
    ctx.fillStyle = "#f2b8c6";
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    if ("letterSpacing" in ctx) ctx.letterSpacing = "3px";
    ctx.fillText("QR REGISTRASI KEHADIRAN", w / 2, cardY + 86);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";

    ctx.fillStyle = "#ffffff";
    ctx.font = '500 58px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(coupleDisplay, w / 2, cardY + 154);

    // White rounded QR container
    const qrCanvas = document.createElement("canvas");
    renderQrToCanvas(qrCanvas, buildQrPayload(ticket), 420);
    const boxSize = 472;
    const boxX = (w - boxSize) / 2;
    const boxY = cardY + 198;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#ffffff";
    drawRoundedRectPath(ctx, boxX, boxY, boxSize, boxSize, 20);
    ctx.fill();
    ctx.restore();

    const qrDrawX = boxX + (boxSize - qrCanvas.width) / 2;
    const qrDrawY = boxY + (boxSize - qrCanvas.height) / 2;
    ctx.drawImage(qrCanvas, qrDrawX, qrDrawY);

    // Guest name (auto-shrink slightly if very long)
    ctx.fillStyle = "#ffffff";
    let nameFontSize = 48;
    ctx.font = `600 ${nameFontSize}px "Cormorant Garamond", Georgia, serif`;
    while (ctx.measureText(ticket.name).width > cardW - 80 && nameFontSize > 28) {
      nameFontSize -= 2;
      ctx.font = `600 ${nameFontSize}px "Cormorant Garamond", Georgia, serif`;
    }
    ctx.fillText(ticket.name, w / 2, boxY + boxSize + 72);

    // Metadata line: code • status • whatsapp
    const statusLabel = ticket.status === "hadir" ? "Hadir" : "Tidak Hadir";
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    if ("letterSpacing" in ctx) ctx.letterSpacing = "1px";
    ctx.fillText(`${ticket.ticketCode} • ${statusLabel} • ${ticket.whatsapp}`, w / 2, boxY + boxSize + 116);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";

    // Hint text
    ctx.fillStyle = "rgba(255, 255, 255, 0.56)";
    ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("Tunjukkan QR Code ini kepada panitia", w / 2, boxY + boxSize + 178);
    ctx.fillText("saat registrasi kehadiran di lokasi acara.", w / 2, boxY + boxSize + 210);

    const safeName = ticket.name.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-|-$/g, "") || "Tamu";
    const link = document.createElement("a");
    link.download = `QR-Registrasi-${safeName}.png`;
    link.href = passCanvas.toDataURL("image/png");
    link.click();
    showToast("QR Code berhasil didownload!");
  }

  function showTicketUI(ticket, openModal) {
    if (!ticket) return;
    activeTicket = ticket;
    try {
      localStorage.setItem(TICKET_STORAGE_KEY, JSON.stringify(ticket));
    } catch {
      // ignore storage quota errors
    }

    const qrText = buildQrPayload(ticket);
    const statusLabel = ticket.status === "hadir" ? "Hadir" : "Tidak Hadir";

    renderQrToCanvas($("inline-qr-canvas"), qrText, 200);
    $("inline-ticket-name").textContent = ticket.name;
    $("inline-ticket-code").textContent = `${ticket.ticketCode} • ${statusLabel}`;
    $("rsvp-ticket-box").classList.remove("hidden");

    renderQrToCanvas($("modal-qr-canvas"), qrText, 240);
    $("modal-ticket-name").textContent = ticket.name;
    $("modal-ticket-meta").textContent = `${ticket.ticketCode} • ${statusLabel} • ${ticket.whatsapp}`;

    if (openModal) {
      $("qr-modal").classList.remove("hidden");
    }
  }

  $("btn-inline-download-qr").addEventListener("click", () => downloadTicketPng(activeTicket));
  $("btn-modal-download-qr").addEventListener("click", () => downloadTicketPng(activeTicket));
  $("btn-open-qr-modal").addEventListener("click", () => {
    if (activeTicket) $("qr-modal").classList.remove("hidden");
  });
  $("qr-modal-close").addEventListener("click", () => {
    $("qr-modal").classList.add("hidden");
  });
  $("qr-modal").addEventListener("click", (e) => {
    if (e.target === $("qr-modal")) {
      $("qr-modal").classList.add("hidden");
    }
  });

  try {
    const savedTicket = JSON.parse(localStorage.getItem(TICKET_STORAGE_KEY) || "null");
    if (savedTicket && savedTicket.ticketCode && savedTicket.name) {
      showTicketUI(savedTicket, false);
    }
  } catch {
    // ignore
  }

  counterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      counterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      rsvpStatusInput.value = btn.dataset.status;
    });
  });

  function loadLocalWishes() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveLocalWishes(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function renderWishes(wishes) {
    let hadirCount = 0;
    let tidakCount = 0;

    const listEl = $("rsvp-wishes-list");
    listEl.innerHTML = "";

    if (!wishes || wishes.length === 0) {
      const empty = document.createElement("p");
      empty.className = "wish-text";
      empty.textContent = "Belum ada ucapan. Jadilah yang pertama mengirimkan doa untuk Caca & Iqbal.";
      listEl.appendChild(empty);
    } else {
      wishes.forEach((w) => {
        if (w.status === "hadir") hadirCount++;
        else tidakCount++;

        const item = document.createElement("div");
        item.className = "wish-item";
        item.innerHTML = `
          <div class="wish-header">
            <span class="wish-name"></span>
            <span class="wish-badge ${w.status === "hadir" ? "hadir" : "tidak"}">
              ${w.status === "hadir" ? "Hadir" : "Tidak Hadir"}
            </span>
          </div>
          <p class="wish-text"></p>
        `;
        item.querySelector(".wish-name").textContent = w.name;
        item.querySelector(".wish-text").textContent = w.message;
        listEl.appendChild(item);
      });
    }

    $("count-hadir").textContent = String(hadirCount);
    $("count-tidak").textContent = String(tidakCount);
  }

  async function fetchWishes() {
    if (rsvpApi && window.location.protocol.startsWith("http")) {
      try {
        const res = await fetch(rsvpApi, { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (res.ok && Array.isArray(data.wishes)) {
          saveLocalWishes(data.wishes);
          renderWishes(data.wishes);
          return;
        }
        const local = loadLocalWishes();
        renderWishes(local);
        if (!local.length && data && data.error) {
          const listEl = $("rsvp-wishes-list");
          const warn = document.createElement("p");
          warn.className = "wish-text";
          warn.style.color = "#f2b8c6";
          warn.textContent = `Gagal memuat ucapan dari server: ${data.error}`;
          listEl.appendChild(warn);
        }
        return;
      } catch {
        // Fallback ke localStorage jika offline
      }
    }
    renderWishes(loadLocalWishes());
  }

  $("rsvp-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("rsvp-name").value.trim();
    const whatsapp = $("rsvp-wa").value.trim();
    const message = $("rsvp-message").value.trim();
    const status = rsvpStatusInput.value;

    if (!name || !whatsapp || !message) return;

    const payload = {
      name,
      whatsapp,
      message,
      status,
      createdAt: new Date().toISOString(),
    };

    let savedOnServer = false;
    let ticketResult = null;
    if (rsvpApi && window.location.protocol.startsWith("http")) {
      const submitBtn = $("rsvp-form").querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await fetch(rsvpApi, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(data.error || "Gagal menyimpan RSVP ke server. Coba lagi.");
          return;
        }
        if (Array.isArray(data.wishes)) {
          saveLocalWishes(data.wishes);
          renderWishes(data.wishes);
          savedOnServer = true;
        }
        if (data.ticket) {
          ticketResult = data.ticket;
        }
      } catch {
        showToast("Koneksi ke server terputus. Pastikan internet aktif dan coba lagi.");
        return;
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    }

    if (!savedOnServer) {
      const wishes = loadLocalWishes();
      wishes.unshift({
        name: payload.name,
        message: payload.message,
        status: payload.status,
        createdAt: payload.createdAt,
      });
      saveLocalWishes(wishes);
      renderWishes(wishes);
    }

    if (!ticketResult) {
      ticketResult = {
        ticketCode: "CI-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
        name: payload.name,
        whatsapp: payload.whatsapp,
        status: payload.status,
        message: payload.message,
        createdAt: payload.createdAt,
      };
    }

    $("rsvp-form").reset();
    showTicketUI(ticketResult, true);
    showToast("RSVP berhasil dikirim! Silakan simpan/download QR Code Anda.");
  });

  fetchWishes();

  // 15. Scroll Reveal Observer
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );

  document.querySelectorAll(".reveal-on-scroll").forEach((el) => {
    observer.observe(el);
  });

  // Scroll-linked reversible slide animation for Bride & Groom profile sections
  const profileSections = Array.from(document.querySelectorAll(".section-profile"));
  let profileRaf = null;

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function updateProfileScrollAnimations() {
    profileRaf = null;
    const vh = window.innerHeight || 800;

    profileSections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      // Entering from bottom: 0 at 88% vh -> 1 at 2% vh
      const enterProgress = clamp01((vh * 0.88 - rect.top) / (vh * 0.86));
      // Exiting upward: 1 when bottom >= 92% vh -> 0 when bottom <= 12% vh
      const exitProgress = clamp01((rect.bottom - vh * 0.12) / (vh * 0.80));
      const p = easeInOutCubic(Math.min(enterProgress, exitProgress));

      section.style.setProperty("--p", p.toFixed(4));
      const info = section.querySelector(".profile-info");
      if (info && p > 0.02) {
        info.classList.add("visible");
      }
    });
  }

  function requestProfileAnimUpdate() {
    if (!profileRaf) {
      profileRaf = requestAnimationFrame(updateProfileScrollAnimations);
    }
  }

  window.addEventListener("scroll", requestProfileAnimUpdate, { passive: true });
  window.addEventListener("resize", requestProfileAnimUpdate, { passive: true });
  updateProfileScrollAnimations();
})();
