const INITIAL_BALANCE = 350000;
const TX_STORAGE_KEY = "r1zzzFinanceTransactions";
const SETTINGS_STORAGE_KEY = "mercedes22Settings";
const NOTIF_STORAGE_KEY = "mercedes22Notifications";
const AUTH_SESSION_KEY = "mercedes22AuthUser";

const AUTHORIZED_USERS = {
  syafrizal: "301029",
  bambang: "301029",
  dewi: "301029",
  shanggitta: "301029",
  yusuf: "301029"
};

const MILESTONES = [
  1000000,
  5000000,
  10000000,
  25000000,
  50000000,
  100000000,
  250000000,
  500000000
];

const MOTIVATIONS = [
  "Konsistensi kecil hari ini adalah kunci mobil Mercedes-Benz C300 di masa depan.",
  "Jangan bandingkan langkahmu dengan orang lain—fokus pada kenaikan tabunganmu minggu ini.",
  "Setiap proyek coding, desain, atau tabungan rutin membawa satu bata menuju garasi impian.",
  "Disiplin menabung lebih kuat daripada sekadar niat sesaat.",
  "Kendalikan pengeluaran impulsif hari ini agar kebebasan finansialmu datang lebih cepat."
];

const DEFAULT_SETTINGS = {
  userName: "SYAFRIZAL",
  userRole: "Owner R1zzz Web Development",
  carModel: "Mercedes-Benz C300",
  targetPrice: 500000000,
  targetDate: "2031-10-30",
  accent: "cyan"
};

const rupiah = value =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number.isFinite(value) ? value : 0);

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

let transactions = loadJSON(TX_STORAGE_KEY, []);
let settings = { ...DEFAULT_SETTINGS, ...loadJSON(SETTINGS_STORAGE_KEY, {}) };
let notifications = loadJSON(NOTIF_STORAGE_KEY, [
  "Selamat datang di MERCEDES 22 — Proyek Mobil Pertama!"
]);
let activeChartType = "cashflow";
let activeTabName = "overview";
let calDate = new Date();

function saveAll() {
  localStorage.setItem(TX_STORAGE_KEY, JSON.stringify(transactions));
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(notifications));
}

function syncLoginVisibility() {
  const loginScreen = document.getElementById("loginScreen");
  if (!loginScreen) return;
  const loggedInUser = sessionStorage.getItem(AUTH_SESSION_KEY);
  if (loggedInUser && Object.prototype.hasOwnProperty.call(AUTHORIZED_USERS, loggedInUser)) {
    loginScreen.classList.add("hidden");
    requestAnimationFrame(() => {
      renderActiveCharts();
    });
  } else {
    loginScreen.classList.remove("hidden");
  }
}

document.getElementById("loginForm").addEventListener("submit", event => {
  event.preventDefault();
  const inputUser = document.getElementById("loginUsername").value.trim().toLowerCase();
  const inputPass = document.getElementById("loginPassword").value;
  const errorEl = document.getElementById("loginError");

  if (
    Object.prototype.hasOwnProperty.call(AUTHORIZED_USERS, inputUser) &&
    AUTHORIZED_USERS[inputUser] === inputPass
  ) {
    sessionStorage.setItem(AUTH_SESSION_KEY, inputUser);
    errorEl.classList.add("hidden");
    document.getElementById("loginForm").reset();
    syncLoginVisibility();
    showToast(`Selamat datang, ${inputUser}!`);
  } else {
    errorEl.classList.remove("hidden");
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem(AUTH_SESSION_KEY);
  document.getElementById("notifDrawer").classList.add("hidden");
  syncLoginVisibility();
  showToast("Anda telah keluar dari sesi.");
});

function showToast(msg) {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function pushNotif(msg) {
  if (!notifications.includes(msg)) {
    notifications.unshift(msg);
    notifications = notifications.slice(0, 20);
    saveAll();
  }
}

function getTotals() {
  const income = transactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const expense = transactions
    .filter(t => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const balance = Math.max(0, INITIAL_BALANCE + income - expense);
  const target = Math.max(100000, Number(settings.targetPrice) || 500000000);
  const remaining = Math.max(0, target - balance);
  const progress = Math.min(100, (balance / target) * 100);
  return { income, expense, balance, target, remaining, progress };
}

function calculateStreak() {
  const days = new Set(
    transactions
      .filter(t => t.type === "income")
      .map(t => (t.date || "").slice(0, 10))
      .filter(Boolean)
  );
  if (!days.size) return 0;
  let streak = 0;
  const cursor = new Date();
  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if (days.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (streak === 0) {
      cursor.setDate(cursor.getDate() - 1);
      const prevKey = cursor.toISOString().slice(0, 10);
      if (days.has(prevKey)) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    } else {
      break;
    }
  }
  return streak;
}

function calculateETA(balance, target) {
  if (balance >= target) return "Target tercapai!";
  const incomeTxs = transactions.filter(t => t.type === "income");
  if (!incomeTxs.length) return "Belum ada riwayat pemasukan";
  const totalSaved = incomeTxs.reduce((s, t) => s + t.amount, 0);
  const dates = incomeTxs.map(t => new Date(t.date).getTime()).filter(Boolean);
  const minD = Math.min(...dates);
  const maxD = Math.max(...dates);
  const spanDays = Math.max(7, (maxD - minD) / (1000 * 60 * 60 * 24) + 1);
  const perDay = totalSaved / spanDays;
  if (perDay <= 0) return "Estimasi belum tersedia";
  const daysNeeded = Math.ceil((target - balance) / perDay);
  const etaDate = new Date(Date.now() + daysNeeded * 86400000);
  return etaDate.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function getMonthsRemaining(deadlineStr) {
  const now = new Date();
  const end = new Date(deadlineStr);
  if (Number.isNaN(end.getTime())) return 12;
  const diffMonths =
    (end.getFullYear() - now.getFullYear()) * 12 +
    (end.getMonth() - now.getMonth());
  return Math.max(1, diffMonths);
}

function renderHeaderAndGoal() {
  document.documentElement.setAttribute("data-accent", settings.accent || "cyan");
  document.getElementById("headerUserName").textContent = settings.userName;
  document.getElementById("headerUserRole").textContent = settings.userRole;
  document.getElementById("profileAvatar").alt = `Foto ${settings.userName}`;

  const parts = settings.carModel.trim().split(/\s+/);
  const shortCode = parts.slice(0, 2).join(" ") || "C 300";
  document.getElementById("heroCarTitle").innerHTML =
    `${escapeHTML(shortCode)} <span>MERCEDES</span>`;
  document.getElementById("heroCarBrand").textContent = settings.carModel;
  document.getElementById("heroCarImage").alt = `Foto Mobil ${settings.carModel}`;
  document.getElementById("c300ShowcaseTitle").textContent = settings.carModel;
  document.getElementById("targetCarNote").textContent = `Estimasi harga ${settings.carModel}`;

  const dObj = new Date(settings.targetDate);
  const formattedDate = Number.isNaN(dObj.getTime())
    ? settings.targetDate
    : dObj.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
  const shortMonthYear = Number.isNaN(dObj.getTime())
    ? settings.targetDate
    : dObj.toLocaleDateString("id-ID", { month: "short", year: "numeric" });

  document.getElementById("heroTargetDateLabel").textContent = `Target: ${formattedDate}`;
  document.getElementById("progressPill").textContent = `Target · ${shortMonthYear}`;

  const dayOfYear = Math.floor(
    (new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000
  );
  document.getElementById("dailyMotivation").textContent =
    MOTIVATIONS[dayOfYear % MOTIVATIONS.length];
}

function renderStatsAndMilestones(totals) {
  const { income, expense, balance, target, remaining, progress } = totals;
  const eta = calculateETA(balance, target);
  const monthsLeft = getMonthsRemaining(settings.targetDate);
  const monthlyNeed = Math.ceil(remaining / monthsLeft);

  document.getElementById("totalBalance").textContent = rupiah(balance);
  document.getElementById("targetDisplay").textContent = rupiah(target);
  document.getElementById("remaining").textContent = rupiah(remaining);
  document.getElementById("etaText").textContent = `Perkiraan tercapai: ${eta}`;
  document.getElementById("progressText").textContent =
    progress.toLocaleString("id-ID", { maximumFractionDigits: 2 }) + "%";
  document.getElementById("txCountNote").textContent = `${transactions.length} transaksi tercatat`;

  document.getElementById("progressAmount").textContent = rupiah(balance);
  document.getElementById("progressTargetSub").textContent = `dari ${rupiah(target)}`;
  document.getElementById("progressFill").style.width = `${progress}%`;
  document.getElementById("progressPercent").textContent =
    progress.toLocaleString("id-ID", { maximumFractionDigits: 2 }) + "% terkumpul";
  document.getElementById("remainingShort").textContent =
    remaining >= 1000000
      ? "Kurang " +
        (remaining / 1000000).toLocaleString("id-ID", { maximumFractionDigits: 2 }) +
        " jt"
      : "Kurang " + rupiah(remaining);

  document.getElementById("totalIncome").textContent = rupiah(income);
  document.getElementById("totalExpense").textContent = rupiah(expense);
  document.getElementById("netFlow").textContent = rupiah(income - expense);
  document.getElementById("monthlyNeedOverview").textContent = rupiah(monthlyNeed);

  const streak = calculateStreak();
  document.getElementById("streakBadge").textContent = `🔥 Runtutan: ${streak} hari`;

  const mGrid = document.getElementById("milestonesGrid");
  mGrid.innerHTML = MILESTONES.map(m => {
    const reached = balance >= m;
    if (reached) {
      pushNotif(`Milestone tercapai: Tabungan menyentuh ${rupiah(m)}!`);
    }
    return `
      <div class="milestone-chip ${reached ? "reached" : ""}">
        <b>${reached ? "✓ " : ""}${rupiah(m)}</b>
        <small>${reached ? "Tercapai" : "Belum tercapai"}</small>
      </div>
    `;
  }).join("");

  document.getElementById("c300TargetPrice").textContent = rupiah(target);
  document.getElementById("c300Saved").textContent = rupiah(balance);
  document.getElementById("c300Remaining").textContent = rupiah(remaining);
  document.getElementById("c300Eta").textContent = eta;
  document.getElementById("c300StatusBadge").textContent =
    balance >= target ? "Target Tercapai" : `${progress.toFixed(1)}% Menuju Target`;

  document.getElementById("monthsLeftText").textContent = `${monthsLeft} bulan`;
  document.getElementById("requiredMonthlyText").textContent = rupiah(monthlyNeed);
  document.getElementById("requiredDailyText").textContent =
    rupiah(Math.ceil(remaining / Math.max(1, monthsLeft * 30)));

  const badges = [
    { label: "Setoran Pertama", ok: transactions.some(t => t.type === "income") },
    { label: "5 Transaksi", ok: transactions.length >= 5 },
    { label: "Runtutan 3 Hari", ok: streak >= 3 },
    { label: "Klub Rp10 Juta", ok: balance >= 10000000 },
    { label: "Klub Rp100 Juta", ok: balance >= 100000000 },
    { label: "C300 Siap", ok: balance >= target }
  ];
  document.getElementById("achievementBadges").innerHTML = badges
    .map(b => `<span class="ach-badge ${b.ok ? "unlocked" : ""}">${b.ok ? "🏆 " : "🔒 "}${b.label}</span>`)
    .join("");

  const insightEl = document.getElementById("insightSummary");
  if (income === 0 && expense === 0) {
    insightEl.textContent = "Tambahkan transaksi pertama untuk melihat wawasan arus kas.";
  } else {
    const ratio = income > 0 ? Math.round((expense / income) * 100) : 100;
    insightEl.textContent = `Rasio pengeluaran: ${ratio}% · Kebutuhan ${rupiah(monthlyNeed)}/bln.`;
  }

  renderNotifications();
}

function renderNotifications() {
  document.getElementById("notifBadge").textContent = String(notifications.length);
  const nList = document.getElementById("notifList");
  if (!notifications.length) {
    nList.innerHTML = `<div class="empty-state">Tidak ada notifikasi.</div>`;
    return;
  }
  nList.innerHTML = notifications
    .map(item => `<div class="notif-item">${escapeHTML(item)}</div>`)
    .join("");
}

function renderTransactions() {
  const q = (document.getElementById("searchTx").value || "").trim().toLowerCase();
  const typeFilter = document.getElementById("filterType").value;
  const dateFilter = document.getElementById("filterDate").value;

  const filtered = transactions.filter(t => {
    const matchQ =
      !q ||
      t.description.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q);
    const matchType = typeFilter === "all" || t.type === typeFilter;
    const matchDate = !dateFilter || (t.date || "").slice(0, 10) === dateFilter;
    return matchQ && matchType && matchDate;
  });

  const list = document.getElementById("transactionList");
  if (!filtered.length) {
    list.innerHTML = `<div class="empty-state">Tidak ada transaksi yang cocok dengan saringan.</div>`;
    return;
  }

  list.innerHTML = [...filtered]
    .sort((a, b) => new Date(b.date) - new Date(a.date) || b.id - a.id)
    .map(t => {
      const dLabel = new Date(t.date).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
      return `
        <div class="transaction-item">
          <div>
            <div class="tx-title">${escapeHTML(t.description)}</div>
            <div class="tx-meta">${escapeHTML(t.category)} · ${dLabel}</div>
          </div>
          <div class="tx-right">
            <div class="tx-amount ${t.type}">${t.type === "income" ? "+" : "−"}${rupiah(t.amount)}</div>
            <button class="tx-action" type="button" onclick="startEditTransaction(${t.id})">Ubah</button>
            <button class="tx-action del" type="button" onclick="deleteTransaction(${t.id})">Hapus</button>
          </div>
        </div>
      `;
    })
    .join("");
}

window.startEditTransaction = function(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;
  activateTab("overview", false);
  document.getElementById("editId").value = tx.id;
  document.getElementById("description").value = tx.description;
  document.getElementById("amount").value = tx.amount;
  document.getElementById("type").value = tx.type;
  document.getElementById("category").value = tx.category;
  document.getElementById("txDate").value = (tx.date || "").slice(0, 10) || new Date().toISOString().slice(0, 10);
  document.getElementById("formEyebrow").textContent = "UBAH TRANSAKSI";
  document.getElementById("formTitle").textContent = "Ubah transaksi";
  document.getElementById("submitTxBtn").textContent = "Perbarui transaksi";
  document.getElementById("cancelEditBtn").classList.remove("hidden");
  document.getElementById("formCard").scrollIntoView({ behavior: "smooth", block: "nearest" });
};

window.deleteTransaction = function(id) {
  if (!confirm("Hapus transaksi ini?")) return;
  transactions = transactions.filter(t => t.id !== id);
  saveAll();
  showToast("Transaksi dihapus.");
  fullRender();
};

function resetFormState() {
  document.getElementById("editId").value = "";
  document.getElementById("transactionForm").reset();
  document.getElementById("txDate").value = new Date().toISOString().slice(0, 10);
  document.getElementById("formEyebrow").textContent = "CATAT ARUS KAS";
  document.getElementById("formTitle").textContent = "Tambah transaksi";
  document.getElementById("submitTxBtn").textContent = "+ Simpan transaksi";
  document.getElementById("cancelEditBtn").classList.add("hidden");
}

function drawBarOrLineChart(canvasId, type, totals) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || canvas.offsetParent === null) return;
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(240, Math.floor(rect.width || canvas.parentElement.clientWidth || 480));
  const height = Number(canvas.getAttribute("height")) || 180;

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  if (type === "growth") {
    const sorted = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
    let running = INITIAL_BALANCE;
    const points = [{ label: "Awal", val: running }];
    sorted.forEach((t, idx) => {
      running = Math.max(0, running + (t.type === "income" ? t.amount : -t.amount));
      points.push({ label: `#${idx + 1}`, val: running });
    });
    const maxVal = Math.max(...points.map(p => p.val), 1);
    const padX = 36;
    const padY = 24;
    const plotW = width - padX * 2;
    const plotH = height - padY * 2;

    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.moveTo(padX, padY);
    ctx.lineTo(padX, height - padY);
    ctx.lineTo(width - padX, height - padY);
    ctx.stroke();

    ctx.strokeStyle = "#62d8d0";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    points.forEach((pt, i) => {
      const x = padX + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
      const y = height - padY - (pt.val / maxVal) * plotH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    points.forEach((pt, i) => {
      const x = padX + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
      const y = height - padY - (pt.val / maxVal) * plotH;
      ctx.fillStyle = "#79aaff";
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#91a4b9";
      ctx.font = "10px DM Sans";
      ctx.fillText(pt.label, x - 10, height - 8);
    });
    return;
  }

  if (type === "achievement") {
    const pct = Math.min(100, totals.progress);
    ctx.fillStyle = "#eef5fc";
    ctx.font = "600 14px Space Grotesk";
    ctx.fillText(`Pencapaian Target: ${pct.toFixed(2)}%`, 20, 36);
    ctx.fillStyle = "#91a4b9";
    ctx.font = "11px DM Sans";
    ctx.fillText(`Terkumpul ${rupiah(totals.balance)} dari ${rupiah(totals.target)}`, 20, 56);

    ctx.fillStyle = "#223449";
    ctx.fillRect(20, 76, width - 40, 22);
    ctx.fillStyle = "#62d8d0";
    ctx.fillRect(20, 76, ((width - 40) * pct) / 100, 22);
    return;
  }

  const items = [
    { label: "Saldo Awal", val: INITIAL_BALANCE, color: "#79aaff" },
    { label: "Pemasukan", val: totals.income, color: "#5de0ad" },
    { label: "Pengeluaran", val: totals.expense, color: "#ff8f9b" },
    { label: "Total Tabungan", val: totals.balance, color: "#62d8d0" }
  ];
  const maxVal = Math.max(...items.map(i => i.val), 1);
  const padX = 24;
  const padY = 26;
  const slotW = (width - padX * 2) / items.length;
  const barW = Math.min(54, slotW * 0.45);
  const maxBarH = height - padY * 2 - 14;

  items.forEach((it, idx) => {
    const barH = Math.max(4, (it.val / maxVal) * maxBarH);
    const x = padX + idx * slotW + (slotW - barW) / 2;
    const y = height - padY - barH;
    ctx.fillStyle = it.color;
    ctx.fillRect(x, y, barW, barH);

    ctx.fillStyle = "#cfe0ef";
    ctx.font = "10px DM Sans";
    ctx.fillText(it.label, x - 2, height - 8);
  });
}

function renderActiveCharts() {
  const totals = getTotals();
  if (activeTabName === "overview") {
    drawBarOrLineChart("overviewGrowthChart", "growth", totals);
  } else if (activeTabName === "analytics") {
    drawBarOrLineChart("mainFinanceChart", activeChartType, totals);
  }
}

function activateTab(targetTab, shouldScroll = false) {
  if (!targetTab) return;
  activeTabName = targetTab;

  document.querySelectorAll(".nav-btn").forEach(btn => {
    const isActive = btn.dataset.tab === targetTab;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });

  document.querySelectorAll(".m-chip").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === targetTab);
  });

  document.querySelectorAll(".m-nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === targetTab);
  });

  let activePanel = null;
  document.querySelectorAll(".tab-panel").forEach(panel => {
    const isMatch = panel.id === `tab-${targetTab}`;
    panel.classList.toggle("active", isMatch);
    if (isMatch) activePanel = panel;
  });

  if (shouldScroll && activePanel) {
    requestAnimationFrame(() => {
      const y = activePanel.getBoundingClientRect().top + window.scrollY - 16;
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      renderActiveCharts();
    });
  } else {
    requestAnimationFrame(() => {
      renderActiveCharts();
    });
  }
}

function renderReport() {
  const period = document.getElementById("reportPeriod").value;
  const now = new Date();
  const filtered = transactions.filter(t => {
    const d = new Date(t.date);
    if (Number.isNaN(d.getTime())) return false;
    if (period === "daily") return d.toDateString() === now.toDateString();
    if (period === "weekly") return (now - d) / 86400000 <= 7;
    if (period === "monthly")
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    if (period === "yearly") return d.getFullYear() === now.getFullYear();
    return true;
  });

  const inc = filtered.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const exp = filtered.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);

  document.getElementById("repIncome").textContent = rupiah(inc);
  document.getElementById("repExpense").textContent = rupiah(exp);
  document.getElementById("repNet").textContent = rupiah(inc - exp);
  document.getElementById("repCount").textContent = String(filtered.length);

  const wrap = document.getElementById("reportTableWrap");
  if (!filtered.length) {
    wrap.innerHTML = `<div class="empty-state">Tidak ada transaksi pada periode laporan ini.</div>`;
    return;
  }

  wrap.innerHTML = `
    <table class="report-table">
      <thead>
        <tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th>Jenis</th><th>Nominal</th></tr>
      </thead>
      <tbody>
        ${filtered
          .map(
            t => `
          <tr>
            <td>${escapeHTML((t.date || "").slice(0, 10))}</td>
            <td>${escapeHTML(t.description)}</td>
            <td>${escapeHTML(t.category)}</td>
            <td>${t.type === "income" ? "Pemasukan" : "Pengeluaran"}</td>
            <td>${t.type === "income" ? "+" : "−"}${rupiah(t.amount)}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function renderCalendar() {
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  document.getElementById("calMonthLabel").textContent = calDate.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric"
  });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = new Date().toISOString().slice(0, 10);

  const dows = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  let html = dows.map(d => `<div class="cal-dow">${d}</div>`).join("");

  for (let i = 0; i < firstDay; i++) {
    html += `<div class="cal-day empty"></div>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const mm = String(month + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    const dateKey = `${year}-${mm}-${dd}`;
    const dayTxs = transactions.filter(t => (t.date || "").slice(0, 10) === dateKey);
    const hasIn = dayTxs.some(t => t.type === "income");
    const hasOut = dayTxs.some(t => t.type === "expense");

    html += `
      <div class="cal-day ${dateKey === todayStr ? "today" : ""}" title="${dayTxs.length} transaksi">
        <span>${day}</span>
        <div class="cal-dots">
          ${hasIn ? `<span class="dot-in"></span>` : ""}
          ${hasOut ? `<span class="dot-out"></span>` : ""}
        </div>
      </div>
    `;
  }

  document.getElementById("calendarGrid").innerHTML = html;
}

function syncFormsFromSettings(totals) {
  document.getElementById("goalName").value = settings.carModel;
  document.getElementById("goalAmount").value = settings.targetPrice;
  document.getElementById("goalDeadline").value = settings.targetDate;

  document.getElementById("setUserName").value = settings.userName;
  document.getElementById("setUserRole").value = settings.userRole;
  document.getElementById("setCarModel").value = settings.carModel;
  document.getElementById("setTargetPrice").value = settings.targetPrice;
  document.getElementById("setTargetDate").value = settings.targetDate;
  document.getElementById("setThemeAccent").value = settings.accent || "cyan";

  if (!document.getElementById("calcTarget").value) {
    document.getElementById("calcTarget").value = totals.target;
  }
  document.getElementById("calcCurrent").value = totals.balance;
}

function runSmartCalculator(e) {
  if (e) e.preventDefault();
  const targetVal = Number(document.getElementById("calcTarget").value) || settings.targetPrice;
  const currentVal = Number(document.getElementById("calcCurrent").value) || 0;
  const monthlyVal = Math.max(1000, Number(document.getElementById("calcMonthly").value) || 1000000);
  const annualRate = Math.max(0, Number(document.getElementById("calcReturn").value) || 0) / 100;
  const r = annualRate / 12;

  if (currentVal >= targetVal) {
    document.getElementById("calcDurationText").textContent = "0 bulan (Sudah tercapai)";
    document.getElementById("calcDateText").textContent = "Sekarang";
    document.getElementById("calcInsightText").textContent = "Target danamu sudah terpenuhi!";
    return;
  }

  let bal = currentVal;
  let months = 0;
  while (bal < targetVal && months < 600) {
    bal = bal * (1 + r) + monthlyVal;
    months++;
  }

  const eta = new Date();
  eta.setMonth(eta.getMonth() + months);
  document.getElementById("calcDurationText").textContent = `${months} bulan (${(months / 12).toFixed(1)} thn)`;
  document.getElementById("calcDateText").textContent = eta.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
  document.getElementById("calcInsightText").textContent =
    months <= 60
      ? "Rencana realistis jika konsisten setiap bulan."
      : "Pertimbangkan menaikkan tabungan bulanan atau menambah sumber pemasukan.";
}

function fullRender() {
  const totals = getTotals();
  renderHeaderAndGoal();
  renderStatsAndMilestones(totals);
  renderTransactions();
  renderReport();
  renderCalendar();
  syncFormsFromSettings(totals);
  runSmartCalculator();
  renderActiveCharts();
}

// Navigation listeners
document.querySelectorAll(".main-nav .nav-btn[data-tab], .mobile-quick-tabs .m-chip[data-tab], .mobile-bottom-nav .m-nav-btn[data-tab]").forEach(btn => {
  btn.addEventListener("click", () => {
    activateTab(btn.dataset.tab, true);
  });
});

document.querySelector(".brand[data-tab]").addEventListener("click", e => {
  e.preventDefault();
  activateTab("overview", false);
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Preset nominal chips
document.querySelectorAll(".preset-btn[data-preset]").forEach(btn => {
  btn.addEventListener("click", () => {
    const val = Number(btn.dataset.preset) || 0;
    const current = Number(document.getElementById("amount").value) || 0;
    document.getElementById("amount").value = String(current + val);
    if (!document.getElementById("description").value.trim()) {
      document.getElementById("description").value = "Tabungan rutin Mercedes 22";
    }
    document.getElementById("amount").focus();
  });
});

// Transaction Form
document.getElementById("transactionForm").addEventListener("submit", event => {
  event.preventDefault();
  const editIdRaw = document.getElementById("editId").value;
  const description = document.getElementById("description").value.trim();
  const amount = Number(document.getElementById("amount").value);
  const type = document.getElementById("type").value;
  const category = document.getElementById("category").value;
  const dateInput = document.getElementById("txDate").value;

  if (!description || !Number.isSafeInteger(amount) || amount <= 0) {
    showToast("Isi keterangan dan nominal valid (> 0).");
    return;
  }

  const currentTotals = getTotals();
  const existingTx = editIdRaw ? transactions.find(t => t.id === Number(editIdRaw)) : null;
  const adjustedBalance = existingTx
    ? currentTotals.balance -
      (existingTx.type === "income" ? existingTx.amount : -existingTx.amount)
    : currentTotals.balance;

  if (type === "expense" && amount > adjustedBalance) {
    showToast("Pengeluaran melebihi saldo tabungan tersedia.");
    return;
  }

  const isoDate = dateInput ? `${dateInput}T12:00:00.000Z` : new Date().toISOString();

  if (existingTx) {
    existingTx.description = description;
    existingTx.amount = amount;
    existingTx.type = type;
    existingTx.category = category;
    existingTx.date = isoDate;
    pushNotif(`Transaksi diperbarui: ${description} (${rupiah(amount)})`);
    showToast("Transaksi berhasil diperbarui.");
  } else {
    transactions.push({
      id: Date.now(),
      description,
      amount,
      type,
      category,
      date: isoDate
    });
    pushNotif(
      `${type === "income" ? "Pemasukan" : "Pengeluaran"}: ${description} (${rupiah(amount)})`
    );
    showToast("Transaksi berhasil disimpan.");
  }

  saveAll();
  resetFormState();
  fullRender();
});

document.getElementById("cancelEditBtn").addEventListener("click", resetFormState);

document.getElementById("quickIncomeBtn").addEventListener("click", () => {
  activateTab("overview", false);
  document.getElementById("type").value = "income";
  document.getElementById("category").value = "Tabungan Mobil";
  document.getElementById("description").focus();
  document.getElementById("formCard").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("quickExpenseBtn").addEventListener("click", () => {
  activateTab("overview", false);
  document.getElementById("type").value = "expense";
  document.getElementById("category").value = "Pribadi";
  document.getElementById("description").focus();
  document.getElementById("formCard").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("quickPlanBtn").addEventListener("click", () => {
  activateTab("c300", true);
});

["searchTx", "filterType", "filterDate"].forEach(id => {
  document.getElementById(id).addEventListener("input", renderTransactions);
  document.getElementById(id).addEventListener("change", renderTransactions);
});

document.getElementById("clearFilterBtn").addEventListener("click", () => {
  document.getElementById("searchTx").value = "";
  document.getElementById("filterType").value = "all";
  document.getElementById("filterDate").value = "";
  renderTransactions();
});

document.getElementById("resetBtn").addEventListener("click", () => {
  if (confirm("Hapus semua riwayat transaksi? Saldo awal Rp350.000 akan tetap ada.")) {
    transactions = [];
    saveAll();
    showToast("Riwayat transaksi direset.");
    fullRender();
  }
});

document.getElementById("goalPlannerForm").addEventListener("submit", e => {
  e.preventDefault();
  settings.carModel = document.getElementById("goalName").value.trim() || settings.carModel;
  settings.targetPrice = Math.max(100000, Number(document.getElementById("goalAmount").value) || 500000000);
  settings.targetDate = document.getElementById("goalDeadline").value || settings.targetDate;
  saveAll();
  showToast("Target tabungan diperbarui.");
  fullRender();
});

document.getElementById("settingsForm").addEventListener("submit", e => {
  e.preventDefault();
  settings.userName = document.getElementById("setUserName").value.trim() || settings.userName;
  settings.userRole = document.getElementById("setUserRole").value.trim() || settings.userRole;
  settings.carModel = document.getElementById("setCarModel").value.trim() || settings.carModel;
  settings.targetPrice = Math.max(100000, Number(document.getElementById("setTargetPrice").value) || 500000000);
  settings.targetDate = document.getElementById("setTargetDate").value || settings.targetDate;
  settings.accent = document.getElementById("setThemeAccent").value || "cyan";
  saveAll();
  showToast("Pengaturan tersimpan.");
  fullRender();
});

document.getElementById("smartCalcForm").addEventListener("submit", runSmartCalculator);
document.getElementById("reportPeriod").addEventListener("change", renderReport);

document.querySelectorAll(".chip-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".chip-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    activeChartType = btn.dataset.chart;
    drawBarOrLineChart("mainFinanceChart", activeChartType, getTotals());
  });
});

document.getElementById("prevMonthBtn").addEventListener("click", () => {
  calDate.setMonth(calDate.getMonth() - 1);
  renderCalendar();
});

document.getElementById("nextMonthBtn").addEventListener("click", () => {
  calDate.setMonth(calDate.getMonth() + 1);
  renderCalendar();
});

// Notifications
document.getElementById("notifToggleBtn").addEventListener("click", () => {
  document.getElementById("notifDrawer").classList.toggle("hidden");
});

document.getElementById("clearNotifBtn").addEventListener("click", () => {
  notifications = [];
  saveAll();
  renderNotifications();
});

// Export CSV & Print/PDF
document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const rows = [
    ["ID", "Tanggal", "Jenis", "Kategori", "Keterangan", "Nominal_IDR"],
    ...transactions.map(t => [
      t.id,
      (t.date || "").slice(0, 10),
      t.type,
      t.category,
      `"${String(t.description).replace(/"/g, '""')}"`,
      t.amount
    ])
  ];
  const csv = rows.map(r => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mercedes22-laporan-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Laporan CSV diunduh.");
});

document.getElementById("printReportBtn").addEventListener("click", () => {
  window.print();
});

// Backup / Import / Reset
document.getElementById("backupJsonBtn").addEventListener("click", () => {
  const payload = JSON.stringify({ transactions, settings, notifications }, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mercedes22-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Backup JSON berhasil diunduh.");
});

document.getElementById("importJsonInput").addEventListener("change", e => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (Array.isArray(parsed.transactions)) transactions = parsed.transactions;
      if (parsed.settings && typeof parsed.settings === "object") {
        settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
      }
      if (Array.isArray(parsed.notifications)) notifications = parsed.notifications;
      saveAll();
      showToast("Data berhasil diimpor.");
      fullRender();
    } catch {
      showToast("File JSON tidak valid.");
    }
  };
  reader.readAsText(file);
});

document.getElementById("fullResetBtn").addEventListener("click", () => {
  if (confirm("Reset seluruh transaksi, pengaturan, dan notifikasi ke awal?")) {
    transactions = [];
    settings = { ...DEFAULT_SETTINGS };
    notifications = ["Data direset ke pengaturan awal MERCEDES 22."];
    saveAll();
    showToast("Semua data telah direset.");
    fullRender();
  }
});

window.addEventListener("resize", () => {
  renderActiveCharts();
});

// Init
document.getElementById("txDate").value = new Date().toISOString().slice(0, 10);
fullRender();
syncLoginVisibility();
window.addEventListener("load", () => {
  setTimeout(() => {
    const loader = document.getElementById("pageLoader");
    if (loader) loader.classList.add("done");
  }, 220);
});
