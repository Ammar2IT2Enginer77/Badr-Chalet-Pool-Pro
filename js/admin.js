/* ==========================================================================
   Owner Admin Dashboard: Calendar Lock/Unlock, Bookings Ledger, Packages, QR
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const CFG = window.RESORT_CONFIG || {};
  const currency = CFG.currency || "ريال";

  document.title = `لوحة إدارة الحجوزات | ${CFG.brandName}`;
  document.getElementById("adminBrandTitle").textContent = `إدارة ${CFG.brandName}`;

  const cloudBadge = document.getElementById("cloudStatusBadge");
  if (cloudBadge) {
    if (window.ResortCloud && window.ResortCloud.isCloudEnabled) {
      cloudBadge.textContent = "🟢 متصل بقاعدة البيانات السحابية (التعديل يظهر للزبائن فوراً)";
      cloudBadge.style.color = "#4ade80";
    } else {
      cloudBadge.textContent = "🟡 وضع التجربة المحلي (أضف مفاتيح Supabase في config.js للنشر السحابي)";
      cloudBadge.style.color = "#fbbf24";
    }
  }

  const loginSection = document.getElementById("loginSection");
  const adminDashboard = document.getElementById("adminDashboard");
  const loginBtn = document.getElementById("loginBtn");
  const logoutBtn = document.getElementById("logoutBtn");
  const passInput = document.getElementById("adminPassInput");

  let packages = [];
  let bookedDates = {};
  let banks = [];
  let bookings = [];

  const now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth();
  let activeCalDate = "";

  async function loadAllData() {
    if (window.ResortCloud) {
      packages = await window.ResortCloud.fetchPackages();
      bookedDates = await window.ResortCloud.fetchBookedDates();
      banks = await window.ResortCloud.fetchBankAccounts();
      bookings = await window.ResortCloud.fetchBookings();
    }
    renderAdminCalendar();
    renderBookings();
    renderPackagesList();
    renderBanksList();
    generateQR();
  }

  function handleLogin() {
    if (passInput.value === CFG.adminPassword) {
      loginSection.style.display = "none";
      adminDashboard.style.display = "block";
      logoutBtn.style.display = "inline-flex";
      passInput.value = "";
      loadAllData();
    } else {
      alert("رمز المرور غير صحيح!");
    }
  }

  loginBtn.addEventListener("click", handleLogin);
  passInput.addEventListener("keydown", (e) => { if (e.key === "Enter") handleLogin(); });
  logoutBtn.addEventListener("click", () => {
    adminDashboard.style.display = "none";
    loginSection.style.display = "block";
    logoutBtn.style.display = "none";
  });

  // 1. إدارة تقويم الأيام
  const MONTH_NAMES = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function formatDateKey(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  function renderAdminCalendar() {
    document.getElementById("adminCalTitle").textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
    const daysEl = document.getElementById("adminCalDays");
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const offset = (firstDay + 1) % 7;
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();

    let html = "";
    for (let i = 0; i < offset; i++) html += `<div></div>`;
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = formatDateKey(viewYear, viewMonth, d);
      const entry = bookedDates[dateStr];
      const status = entry ? entry.status : "available";
      let cls = "cal-day ";
      if (status === "booked") cls += "is-booked ";
      else if (status === "partial") cls += "is-partial ";
      else cls += "is-available ";
      if (activeCalDate === dateStr) cls += "is-selected ";

      html += `
        <button type="button" class="${cls}" data-date="${dateStr}">
          <span>${d}</span>
          <span class="cal-dot"></span>
        </button>
      `;
    }
    daysEl.innerHTML = html;

    daysEl.querySelectorAll(".cal-day").forEach(btn => {
      btn.addEventListener("click", () => {
        activeCalDate = btn.dataset.date;
        const entry = bookedDates[activeCalDate] || { status: "available", note: "" };
        document.getElementById("selectedAdminDateLabel").textContent = activeCalDate;
        document.getElementById("adminDateStatus").value = entry.status;
        document.getElementById("adminDateNote").value = entry.note || "";
        document.getElementById("dateEditorBox").style.display = "block";
        renderAdminCalendar();
      });
    });
  }

  document.getElementById("adminPrevMonth").addEventListener("click", () => {
    viewMonth -= 1; if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    renderAdminCalendar();
  });
  document.getElementById("adminNextMonth").addEventListener("click", () => {
    viewMonth += 1; if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    renderAdminCalendar();
  });

  document.getElementById("saveDateStatusBtn").addEventListener("click", async () => {
    if (!activeCalDate) return;
    const status = document.getElementById("adminDateStatus").value;
    const note = document.getElementById("adminDateNote").value.trim();
    if (status === "available") {
      delete bookedDates[activeCalDate];
    } else {
      bookedDates[activeCalDate] = { status, note };
    }
    renderAdminCalendar();
    if (window.ResortCloud) {
      const res = await window.ResortCloud.setDateStatus(activeCalDate, status, note, bookedDates);
      if (!res.ok) alert("تعذر الحفظ السحابي: " + res.error);
    }
    alert(`✓ تم تحديث حالة يوم ${activeCalDate}`);
  });

  // 2. سجل طلبات الحجز وسندات العربون
  function renderBookings() {
    const el = document.getElementById("adminBookingsList");
    document.getElementById("kpiTotalBookings").textContent = bookings.length;
    document.getElementById("kpiConfirmedBookings").textContent = bookings.filter(b => b.status === "مؤكد").length;
    const depositsSum = bookings.filter(b => b.status === "مؤكد").reduce((s, b) => s + Number(b.depositAmount || 0), 0);
    document.getElementById("kpiDepositsSum").textContent = `${depositsSum.toLocaleString()} ${currency}`;

    if (!bookings.length) {
      el.innerHTML = `<p style="color:var(--muted); font-size:13px;">لا توجد طلبات حجز مسجلة بعد.</p>`;
      return;
    }

    el.innerHTML = bookings.map(b => `
      <div class="admin-row-card">
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
          <div>
            <strong style="color:var(--gold);">${b.bookingCode} • 📅 ${b.bookingDate}</strong>
            <div style="color:var(--cream); font-weight:800;">${b.customerName} (${b.customerPhone})</div>
            <small style="color:var(--muted);">${b.packageName} • ${b.addonsText}</small>
          </div>
          <div style="text-align:left;">
            <strong style="color:#4ade80; display:block;">الإجمالي: ${Number(b.totalPrice).toLocaleString()} ${currency}</strong>
            <small style="color:var(--gold);">العربون: ${Number(b.depositAmount).toLocaleString()} ${currency} (${b.bankName})</small>
          </div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-top:10px;">
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${b.receiptUrl ? `<a href="${b.receiptUrl}" target="_blank" class="copy-btn" style="text-decoration:none;">🧾 عرض سند العربون</a>` : ""}
            <button type="button" class="copy-btn" onclick="lockBookingDate('${b.bookingDate}', '${b.customerName}')">🔒 قفل هذا اليوم في التقويم</button>
          </div>
          <select class="form-input" style="width:auto; margin:0; padding:6px 10px; font-size:12.5px;" onchange="changeBookingStatus(${b.id}, this.value)">
            <option value="بانتظار التأكيد" ${b.status === "بانتظار التأكيد" ? "selected" : ""}>🟡 بانتظار التأكيد</option>
            <option value="مؤكد" ${b.status === "مؤكد" ? "selected" : ""}>🟢 مؤكد</option>
            <option value="ملغي" ${b.status === "ملغي" ? "selected" : ""}>🔴 ملغي</option>
          </select>
        </div>
      </div>
    `).join("");
  }

  window.changeBookingStatus = async function (id, status) {
    const b = bookings.find(x => x.id === id);
    if (b) b.status = status;
    renderBookings();
    if (window.ResortCloud) await window.ResortCloud.updateBookingStatus(id, status);
  };

  window.lockBookingDate = async function (dateStr, customerName) {
    bookedDates[dateStr] = { status: "booked", note: `حجز: ${customerName}` };
    renderAdminCalendar();
    if (window.ResortCloud) {
      await window.ResortCloud.setDateStatus(dateStr, "booked", `حجز: ${customerName}`, bookedDates);
    }
    alert(`✓ تم قفل يوم ${dateStr} في تقويم الزبائن.`);
  };

  document.getElementById("refreshBookingsBtn").addEventListener("click", async () => {
    if (window.ResortCloud) {
      bookings = await window.ResortCloud.fetchBookings();
      renderBookings();
    }
  });

  // 3. إدارة الباقات
  function renderPackagesList() {
    const el = document.getElementById("adminPackagesList");
    el.innerHTML = packages.map(p => `
      <div class="admin-row-card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div>
          <strong style="color:var(--cream);">${p.name}</strong>
          <small style="color:var(--gold); display:block;">${p.hours} — ${Number(p.price).toLocaleString()} ${currency}</small>
        </div>
        <button type="button" class="btn-del-sm" onclick="deletePkg(${p.id})">🗑️ حذف</button>
      </div>
    `).join("");
  }

  document.getElementById("packageForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pkg = {
      id: Date.now(),
      name: document.getElementById("pkgName").value.trim(),
      hours: document.getElementById("pkgHours").value.trim(),
      price: Number(document.getElementById("pkgPrice").value),
      badge: document.getElementById("pkgBadge").value.trim(),
      desc: document.getElementById("pkgDesc").value.trim()
    };
    packages.push(pkg);
    e.target.reset();
    renderPackagesList();
    if (window.ResortCloud) await window.ResortCloud.upsertPackage(pkg, packages);
  });

  window.deletePkg = async function (id) {
    if (!confirm("حذف هذه الباقة؟")) return;
    packages = packages.filter(p => p.id !== id);
    renderPackagesList();
    if (window.ResortCloud) await window.ResortCloud.deletePackage(id, packages);
  };

  // 4. الحسابات البنكية
  function renderBanksList() {
    const el = document.getElementById("adminBanksList");
    el.innerHTML = banks.map(b => `
      <div class="admin-row-card" style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
        <div>
          <strong style="color:var(--gold);">${b.bankName}</strong>
          <small style="color:var(--cream); display:block; direction:ltr; text-align:right;">${b.accountNumber}</small>
        </div>
        <button type="button" class="btn-del-sm" onclick="deleteBank(${b.id})">🗑️ حذف</button>
      </div>
    `).join("");
  }

  document.getElementById("bankForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const bank = {
      id: Date.now(),
      bankName: document.getElementById("bankNameInput").value.trim(),
      accountNumber: document.getElementById("bankAccountInput").value.trim(),
      accountHolder: document.getElementById("bankHolderInput").value.trim()
    };
    banks.push(bank);
    e.target.reset();
    renderBanksList();
    if (window.ResortCloud) await window.ResortCloud.upsertBankAccount(bank, banks);
  });

  window.deleteBank = async function (id) {
    if (!confirm("حذف هذا الحساب؟")) return;
    banks = banks.filter(b => b.id !== id);
    renderBanksList();
    if (window.ResortCloud) await window.ResortCloud.deleteBankAccount(id, banks);
  };

  // 5. مولّد QR
  const qrUrlInput = document.getElementById("qrBaseUrl");
  qrUrlInput.value = window.location.href.replace(/\/[^\/]*(\?.*)?$/, "/index.html");

  function generateQR() {
    const box = document.getElementById("qrPreviewBox");
    const url = qrUrlInput.value.trim() || "https://example.com";
    document.getElementById("qrCardTitle").textContent = CFG.brandName;
    box.innerHTML = "";
    if (typeof QRCode !== "undefined") {
      new QRCode(box, { text: url, width: 160, height: 160, colorDark: "#0b110f", colorLight: "#ffffff" });
    }
  }
  document.getElementById("generateQrBtn").addEventListener("click", generateQR);
  document.getElementById("printQrBtn").addEventListener("click", () => window.print());
});
