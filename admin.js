(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const TOKEN_STORAGE = "undangan_admin_token_v1";

  let adminToken = sessionStorage.getItem(TOKEN_STORAGE) || "";
  let allGuests = [];
  let mediaStream = null;
  let scanRaf = null;
  let lastScanValue = "";
  let lastScanAt = 0;

  function showToast(msg) {
    const el = $("admin-toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function playBeep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.17);
    } catch {
      // ignore audio restrictions
    }
  }

  function formatTime(isoStr) {
    if (!isoStr) return "-";
    try {
      return new Date(isoStr).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoStr;
    }
  }

  function waHref(rawWa) {
    const digits = String(rawWa || "").replace(/[^0-9]/g, "");
    if (!digits) return "#";
    const normalized = digits.startsWith("0") ? "62" + digits.slice(1) : digits;
    return `https://wa.me/${normalized}`;
  }

  async function apiFetch(url, options = {}) {
    const baseHeaders = adminToken ? { "X-Admin-Token": adminToken } : {};
    const headers = Object.assign(baseHeaders, options.headers || {});
    const res = await fetch(url, Object.assign({}, options, { headers }));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || "Permintaan gagal");
      err.status = res.status;
      throw err;
    }
    return data;
  }

  // LOGIN
  function openDashboard() {
    $("admin-login-screen").classList.add("hidden");
    $("admin-app").classList.remove("hidden");
    return loadGuests();
  }

  $("admin-login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = $("admin-username-input").value.trim();
    const password = $("admin-password-input").value;
    const errEl = $("login-error");
    errEl.classList.add("hidden");
    try {
      const data = await apiFetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!data.token) {
        throw new Error("Token login tidak diterima dari server.");
      }
      adminToken = data.token;
      sessionStorage.setItem(TOKEN_STORAGE, adminToken);
      await openDashboard();
    } catch (err) {
      adminToken = "";
      errEl.textContent = err.message || "ID atau password salah.";
      errEl.classList.remove("hidden");
    }
  });

  $("btn-logout").addEventListener("click", () => {
    stopCamera();
    sessionStorage.removeItem(TOKEN_STORAGE);
    adminToken = "";
    $("admin-app").classList.add("hidden");
    $("admin-login-screen").classList.remove("hidden");
    $("admin-password-input").value = "";
  });

  if (adminToken) {
    apiFetch("/api/admin/rsvp", { cache: "no-store" })
      .then((data) => {
        allGuests = Array.isArray(data.guests) ? data.guests : [];
        $("admin-login-screen").classList.add("hidden");
        $("admin-app").classList.remove("hidden");
        updateStats();
        renderGuestList();
      })
      .catch(() => {
        sessionStorage.removeItem(TOKEN_STORAGE);
        adminToken = "";
      });
  }

  // GUEST LIST & STATS
  async function loadGuests() {
    try {
      const data = await apiFetch("/api/admin/rsvp", { cache: "no-store" });
      allGuests = Array.isArray(data.guests) ? data.guests : [];
      updateStats();
      renderGuestList();
    } catch (err) {
      showToast(err.message);
    }
  }

  function updateStats() {
    const total = allGuests.length;
    const hadir = allGuests.filter((g) => g.status === "hadir").length;
    const tidak = allGuests.filter((g) => g.status !== "hadir").length;
    const checkin = allGuests.filter((g) => g.checkedIn).length;

    $("stat-total").textContent = String(total);
    $("stat-hadir").textContent = String(hadir);
    $("stat-tidak").textContent = String(tidak);
    $("stat-checkin").textContent = String(checkin);
  }

  function renderGuestList() {
    const wrap = $("guest-list-wrap");
    const q = $("guest-search").value.trim().toLowerCase();
    const filter = $("guest-filter").value;

    const filtered = allGuests.filter((g) => {
      if (filter === "checkedin" && !g.checkedIn) return false;
      if (filter === "notcheckedin" && g.checkedIn) return false;
      if (filter === "hadir" && g.status !== "hadir") return false;
      if (filter === "tidak" && g.status === "hadir") return false;
      if (q) {
        const hay = `${g.name} ${g.whatsapp} ${g.ticketCode} ${g.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    wrap.innerHTML = "";
    if (filtered.length === 0) {
      const p = document.createElement("p");
      p.style.color = "rgba(255,255,255,0.6)";
      p.style.fontSize = "0.86rem";
      p.textContent = "Belum ada data tamu yang cocok.";
      wrap.appendChild(p);
      return;
    }

    filtered.forEach((g) => {
      const row = document.createElement("div");
      row.className = "guest-row";
      row.innerHTML = `
        <div>
          <p class="guest-name"></p>
          <p class="guest-code"></p>
        </div>
        <div class="guest-wa">
          <a target="_blank" rel="noopener noreferrer"></a>
        </div>
        <div class="guest-msg"></div>
        <div class="guest-meta-col">
          <span class="pill-badge ${g.status === "hadir" ? "pill-hadir" : "pill-tidak"}">
            ${g.status === "hadir" ? "Hadir" : "Tidak Hadir"}
          </span>
        </div>
      `;
      row.querySelector(".guest-name").textContent = g.name;
      row.querySelector(".guest-code").textContent = g.ticketCode;
      const waEl = row.querySelector(".guest-wa a");
      waEl.textContent = g.whatsapp;
      waEl.href = waHref(g.whatsapp);
      row.querySelector(".guest-msg").textContent = g.message;

      const metaCol = row.querySelector(".guest-meta-col");
      if (g.checkedIn) {
        const chk = document.createElement("span");
        chk.className = "pill-badge pill-checked";
        chk.textContent = `Check-in: ${formatTime(g.checkedInAt)}`;
        metaCol.appendChild(chk);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-mini-checkin";
        btn.textContent = "Check-in Manual";
        btn.addEventListener("click", () => performCheckin({ ticketCode: g.ticketCode }));
        metaCol.appendChild(btn);
      }
      wrap.appendChild(row);
    });
  }

  $("guest-search").addEventListener("input", renderGuestList);
  $("guest-filter").addEventListener("change", renderGuestList);
  $("btn-refresh-guests").addEventListener("click", () => {
    loadGuests();
    showToast("Data tamu diperbarui.");
  });

  // CHECK-IN HANDLER
  function showScanResult(data) {
    const g = data.guest;
    $("scan-result-empty").classList.add("hidden");
    $("scan-result-content").classList.remove("hidden");

    const pill = $("scan-status-pill");
    if (data.alreadyCheckedIn) {
      pill.textContent = "Sudah Check-in Sebelumnya";
      pill.classList.add("is-repeat");
    } else {
      pill.textContent = "Check-in Berhasil ✓";
      pill.classList.remove("is-repeat");
    }

    $("scan-guest-name").textContent = g.name;
    $("scan-ticket-code").textContent = g.ticketCode;
    $("scan-guest-wa").textContent = g.whatsapp;
    $("scan-guest-rsvp").textContent = g.status === "hadir" ? "Hadir" : "Tidak Hadir";
    $("scan-checkin-time").textContent = formatTime(g.checkedInAt);
    $("scan-guest-message").textContent = g.message;
  }

  async function performCheckin(payload) {
    try {
      const data = await apiFetch("/api/admin/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      playBeep();
      showScanResult(data);
      if (Array.isArray(data.guests)) {
        allGuests = data.guests;
        updateStats();
        renderGuestList();
      }
      showToast(
        data.alreadyCheckedIn
          ? `${data.guest.name} sudah check-in sebelumnya.`
          : `Selamat datang, ${data.guest.name}!`
      );
    } catch (err) {
      showToast(err.message || "QR tidak dikenali.");
    }
  }

  $("manual-checkin-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const code = $("manual-code-input").value.trim();
    if (!code) return;
    performCheckin({ ticketCode: code });
    $("manual-code-input").value = "";
  });

  // CAMERA QR SCANNER (jsQR)
  const video = $("scanner-video");
  const canvas = $("scanner-canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  function scanFrame() {
    if (!mediaStream) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA && typeof window.jsQR === "function") {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = window.jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "dontInvert",
      });
      if (code && code.data) {
        const now = Date.now();
        if (code.data !== lastScanValue || now - lastScanAt > 3000) {
          lastScanValue = code.data;
          lastScanAt = now;
          performCheckin({ qrData: code.data });
        }
      }
    }
    scanRaf = requestAnimationFrame(scanFrame);
  }

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Browser tidak mendukung akses kamera. Gunakan Scan Gambar QR.");
      return;
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      video.srcObject = mediaStream;
      await video.play();
      video.classList.remove("hidden");
      $("scanner-placeholder").classList.add("hidden");
      $("scanner-reticle").classList.remove("hidden");
      $("btn-start-camera").classList.add("hidden");
      $("btn-stop-camera").classList.remove("hidden");
      $("camera-status-badge").textContent = "Kamera Aktif";
      $("camera-status-badge").classList.add("is-on");
      scanRaf = requestAnimationFrame(scanFrame);
    } catch {
      showToast("Izin kamera ditolak atau kamera tidak tersedia.");
    }
  }

  function stopCamera() {
    if (scanRaf) {
      cancelAnimationFrame(scanRaf);
      scanRaf = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    video.srcObject = null;
    video.classList.add("hidden");
    $("scanner-placeholder").classList.remove("hidden");
    $("scanner-reticle").classList.add("hidden");
    $("btn-start-camera").classList.remove("hidden");
    $("btn-stop-camera").classList.add("hidden");
    $("camera-status-badge").textContent = "Kamera Mati";
    $("camera-status-badge").classList.remove("is-on");
  }

  $("btn-start-camera").addEventListener("click", startCamera);
  $("btn-stop-camera").addEventListener("click", stopCamera);

  // UPLOAD IMAGE QR SCANNER
  $("qr-file-input").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        if (typeof window.jsQR !== "function") return;
        const off = document.createElement("canvas");
        off.width = img.width;
        off.height = img.height;
        const offCtx = off.getContext("2d");
        offCtx.drawImage(img, 0, 0);
        const imgData = offCtx.getImageData(0, 0, off.width, off.height);
        const code = window.jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: "attemptBoth",
        });
        if (code && code.data) {
          performCheckin({ qrData: code.data });
        } else {
          showToast("QR Code tidak terbaca pada gambar tersebut.");
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  });

  // EXPORT CSV
  $("btn-export-csv").addEventListener("click", () => {
    if (!allGuests.length) {
      showToast("Belum ada data tamu untuk diexport.");
      return;
    }
    const headers = ["Kode Tiket", "Nama", "WhatsApp", "Status RSVP", "Ucapan", "Check-in", "Waktu Check-in", "Waktu Kirim"];
    const escapeCsv = (val) => `"${String(val || "").replace(/"/g, '""')}"`;
    const rows = allGuests.map((g) =>
      [
        g.ticketCode,
        g.name,
        g.whatsapp,
        g.status === "hadir" ? "Hadir" : "Tidak Hadir",
        g.message,
        g.checkedIn ? "Sudah" : "Belum",
        g.checkedInAt || "",
        g.createdAt || "",
      ]
        .map(escapeCsv)
        .join(",")
    );
    const csv = "\uFEFF" + [headers.map(escapeCsv).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Data-Tamu-RSVP-Caca-Iqbal.csv";
    a.click();
    URL.revokeObjectURL(url);
  });
})();
