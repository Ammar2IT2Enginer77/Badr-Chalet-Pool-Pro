/* ==========================================================================
   Client Booking Flow: Interactive Calendar, Packages, Deposit & WhatsApp
   ========================================================================== */

document.addEventListener("DOMContentLoaded", async () => {
  const CFG = window.RESORT_CONFIG || {};
  const currency = CFG.currency || "ريال";
  const depositPct = Number(CFG.depositPercent || 30);

  let packages = [];
  let bookedDates = {};
  let banks = [];

  let selectedPackage = null;
  let selectedAddons = [];
  let selectedDateStr = "";

  const now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth();

  // 1. مدخل سري للإدارة (3 نقرات على الشعار)
  const brandTrigger = document.getElementById("brandLogoTrigger");
  if (brandTrigger) {
    let taps = 0;
    let timer = null;
    brandTrigger.addEventListener("click", () => {
      taps += 1;
      clearTimeout(timer);
      if (taps >= 3) {
        taps = 0;
        window.location.href = "admin.html";
        return;
      }
      timer = setTimeout(() => { taps = 0; }, 1400);
    });
  }

  // 2. تطبيق الهوية
  function applyBrand() {
    document.title = `${CFG.brandName} | الحجز المباشر`;
    document.getElementById("brandEmoji").textContent = CFG.brandEmoji || "🌴";
    document.getElementById("brandNameTitle").textContent = CFG.brandName;
    document.getElementById("brandLocationText").textContent = `📍 ${CFG.locationText}`;
    document.getElementById("heroTag").textContent = CFG.heroTag;
    document.getElementById("heroTitle").textContent = CFG.heroTitle;
    document.getElementById("heroSubtitle").textContent = CFG.heroSubtitle;
    document.getElementById("footerBrand").textContent = CFG.brandName;
    document.getElementById("footerDev").textContent = CFG.developerCredit;

    const strip = document.getElementById("featuresStrip");
    if (strip && CFG.features) {
      strip.innerHTML = CFG.features.map(f => `<span class="feature-chip">${f}</span>`).join("");
    }

    const gallery = document.getElementById("galleryGrid");
    if (gallery && CFG.imageLibrary) {
      const descMap = [
        "إطلالة مسائية متكاملة على المسبح والخيمة والصالة",
        "مسبح مفلتر بإضاءة زرقاء ساحرة وأشجار نخيل",
        "صالة داخلية واسعة ومكيفة تطل مباشرة على المسبح",
        "تراس خارجي مريح مع أرجوحة وإضاءة هادئة",
        "خيمة جلسات عربية مريحة للسهرات والمجموعات",
        "فناء واسع ومساحات خضراء آمنة للعائلات"
      ];
      gallery.innerHTML = CFG.imageLibrary.map((img, i) => `
        <article class="gallery-card">
          <img src="${img.path}" alt="${img.label}" loading="lazy">
          <div class="gallery-card-body">
            <h4>${img.label}</h4>
            <p>${descMap[i] || "مرافق مجهزة بأعلى مستوى"}</p>
          </div>
        </article>
      `).join("");
    }
  }

  // 3. عرض الباقات
  function renderPackages() {
    const grid = document.getElementById("packagesGrid");
    if (!grid) return;
    if (!selectedPackage && packages.length) selectedPackage = packages[0];

    grid.innerHTML = packages.map(pkg => {
      const isSelected = selectedPackage && selectedPackage.id === pkg.id;
      return `
        <article class="package-card ${isSelected ? "selected" : ""}">
          <div>
            ${pkg.badge ? `<span class="pkg-badge">${pkg.badge}</span>` : ""}
            <h4>${pkg.name}</h4>
            <div class="pkg-hours">🕒 ${pkg.hours}</div>
            <p class="pkg-desc">${pkg.desc}</p>
          </div>
          <div class="pkg-footer">
            <span class="pkg-price">${Number(pkg.price).toLocaleString()} ${currency}</span>
            <button type="button" class="pkg-select-btn" data-id="${pkg.id}">
              ${isSelected ? "✓ مختارة" : "اختر الباقة"}
            </button>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll(".pkg-select-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.id);
        selectedPackage = packages.find(p => p.id === id) || packages[0];
        renderPackages();
        updateSummary();
        document.getElementById("bookingSection").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  // 4. الإضافات الاختيارية
  function renderAddons() {
    const box = document.getElementById("addonsContainer");
    if (!box || !CFG.addons) return;
    box.innerHTML = CFG.addons.map((a, idx) => `
      <button type="button" class="addon-chip" data-idx="${idx}">
        ${a.label} (+${Number(a.price).toLocaleString()})
      </button>
    `).join("");

    box.querySelectorAll(".addon-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        const addon = CFG.addons[Number(btn.dataset.idx)];
        const exists = selectedAddons.findIndex(x => x.label === addon.label);
        if (exists !== -1) {
          selectedAddons.splice(exists, 1);
          btn.classList.remove("active");
        } else {
          selectedAddons.push(addon);
          btn.classList.add("active");
        }
        updateSummary();
      });
    });
  }

  // 5. التقويم التفاعلي
  const MONTH_NAMES = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  function formatDateKey(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  function renderCalendar() {
    const titleEl = document.getElementById("calMonthTitle");
    const daysEl = document.getElementById("calDaysGrid");
    if (!titleEl || !daysEl) return;

    titleEl.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
    const firstDay = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
    // نجعل الأسبوع يبدأ بالسبت (6)
    const offset = (firstDay + 1) % 7;
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();

    const todayStr = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
    let html = "";
    for (let i = 0; i < offset; i++) {
      html += `<div></div>`;
    }

    for (let d = 1; d <= totalDays; d++) {
      const dateStr = formatDateKey(viewYear, viewMonth, d);
      const isPast = dateStr < todayStr;
      const entry = bookedDates[dateStr];
      const status = entry ? entry.status : "available";
      const isBooked = status === "booked";
      const isPartial = status === "partial";
      const isSel = selectedDateStr === dateStr;

      let cls = "cal-day ";
      if (isPast) cls += "is-past ";
      else if (isBooked) cls += "is-booked ";
      else if (isPartial) cls += "is-partial ";
      else cls += "is-available ";
      if (isSel) cls += "is-selected ";

      html += `
        <button type="button" class="${cls}" data-date="${dateStr}" ${(isPast || isBooked) ? "disabled" : ""}>
          <span>${d}</span>
          ${!isPast ? `<span class="cal-dot"></span>` : ""}
        </button>
      `;
    }

    daysEl.innerHTML = html;
    daysEl.querySelectorAll(".cal-day:not(:disabled)").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedDateStr = btn.dataset.date;
        document.getElementById("selectedDateInput").value = selectedDateStr;
        renderCalendar();
      });
    });
  }

  document.getElementById("prevMonthBtn").addEventListener("click", () => {
    viewMonth -= 1;
    if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    renderCalendar();
  });
  document.getElementById("nextMonthBtn").addEventListener("click", () => {
    viewMonth += 1;
    if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    renderCalendar();
  });

  // 6. الحسابات البنكية
  function renderBanks() {
    const listEl = document.getElementById("bankAccountsBox");
    const selectEl = document.getElementById("selectedBankSelect");
    if (!listEl || !selectEl) return;

    listEl.innerHTML = banks.map(b => `
      <div class="bank-card">
        <div>
          <strong style="color:var(--gold); font-size:13px; display:block;">${b.bankName}</strong>
          <span style="font-size:13px; color:var(--cream); direction:ltr; display:inline-block;">${b.accountNumber}</span>
          <small style="color:var(--muted); display:block; font-size:11px;">${b.accountHolder || ""}</small>
        </div>
        <button type="button" class="copy-btn" data-acc="${b.accountNumber}">📋 نسخ</button>
      </div>
    `).join("");

    listEl.querySelectorAll(".copy-btn").forEach(btn => {
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.acc);
          btn.textContent = "✓ نُسخ";
          setTimeout(() => { btn.textContent = "📋 نسخ"; }, 1500);
        } catch {
          alert(`رقم الحساب: ${btn.dataset.acc}`);
        }
      });
    });

    selectEl.innerHTML = banks.map(b => `<option value="${b.bankName}">${b.bankName}</option>`).join("");
  }

  // 7. حاسبة العربون والإجمالي
  function updateSummary() {
    const base = selectedPackage ? Number(selectedPackage.price) : 0;
    const addonsSum = selectedAddons.reduce((s, a) => s + Number(a.price), 0);
    const total = base + addonsSum;
    const deposit = Math.round((total * depositPct) / 100);

    document.getElementById("sumPackageName").textContent = selectedPackage ? selectedPackage.name : "—";
    document.getElementById("sumTotalPrice").textContent = `${total.toLocaleString()} ${currency}`;
    document.getElementById("sumDepositAmount").textContent = `${deposit.toLocaleString()} ${currency} (${depositPct}%)`;
    return { total, deposit };
  }

  // معاينة سند العربون
  const receiptInput = document.getElementById("depositReceiptInput");
  const receiptPreview = document.getElementById("depositReceiptPreview");
  const receiptStatus = document.getElementById("depositReceiptStatus");
  if (receiptInput) {
    receiptInput.addEventListener("change", () => {
      const file = receiptInput.files && receiptInput.files[0];
      if (!file) { receiptPreview.innerHTML = ""; return; }
      const reader = new FileReader();
      reader.onload = (e) => {
        receiptPreview.innerHTML = `<img src="${e.target.result}" style="max-height:110px; border-radius:10px; border:1px solid var(--border); margin-top:6px;">`;
        receiptStatus.textContent = window.ResortCloud && window.ResortCloud.isCloudEnabled
          ? "✓ جاهز للرفع مع الحجز"
          : "✓ تم اختيار السند للمعاينة";
      };
      reader.readAsDataURL(file);
    });
  }

  // 8. إرسال طلب الحجز عبر واتساب وحفظه سحابياً
  const submitBtn = document.getElementById("submitBookingBtn");
  submitBtn.addEventListener("click", async () => {
    if (!selectedDateStr) {
      alert("يرجى اختيار اليوم المطلوب من تقويم التوفر أولاً.");
      return;
    }
    const customerName = document.getElementById("customerName").value.trim();
    const customerPhone = document.getElementById("customerPhone").value.trim();
    const guestsCount = document.getElementById("guestsCount").value.trim() || "غير محدد";
    const notes = document.getElementById("bookingNotes").value.trim();
    const bankName = document.getElementById("selectedBankSelect").value;

    if (!customerName || !customerPhone) {
      alert("يرجى كتابة الاسم ورقم الجوال لتأكيد طلب الحجز.");
      return;
    }

    const { total, deposit } = updateSummary();
    const bookingCode = `#BK-${Math.floor(1000 + Math.random() * 9000)}`;
    const addonsText = selectedAddons.length ? selectedAddons.map(a => a.label).join(" + ") : "بدون إضافات";

    let receiptUrl = "";
    const file = receiptInput && receiptInput.files && receiptInput.files[0];
    if (file && window.ResortCloud) {
      submitBtn.disabled = true;
      const orig = submitBtn.innerHTML;
      submitBtn.innerHTML = "<span>⏳ جاري رفع سند العربون...</span>";
      const up = await window.ResortCloud.uploadReceiptImage(file);
      submitBtn.disabled = false;
      submitBtn.innerHTML = orig;
      if (up.ok && up.url) receiptUrl = up.url;
    }

    if (window.ResortCloud) {
      await window.ResortCloud.saveBooking({
        id: Date.now(),
        bookingCode,
        bookingDate: selectedDateStr,
        packageName: selectedPackage ? selectedPackage.name : "",
        addonsText,
        customerName,
        customerPhone,
        guestsCount,
        totalPrice: total,
        depositAmount: deposit,
        bankName,
        receiptUrl,
        notes,
        status: "بانتظار التأكيد",
        createdAt: new Date().toISOString()
      });
    }

    let msg = `*🌴 طلب حجز (${bookingCode}) — ${CFG.brandName}*
`;
    msg += `━━━━━━━━━━━━━━━━━━━━
`;
    msg += `*📅 التاريخ المطلوب:* ${selectedDateStr}
`;
    msg += `*🏷️ الباقة:* ${selectedPackage ? selectedPackage.name : ""}
`;
    msg += `*✨ الإضافات:* ${addonsText}
`;
    msg += `*👤 الاسم:* ${customerName}
`;
    msg += `*📱 الجوال:* ${customerPhone}
`;
    msg += `*👥 عدد الضيوف التقريبي:* ${guestsCount}
`;
    msg += `━━━━━━━━━━━━━━━━━━━━
`;
    msg += `*💰 الإجمالي:* ${total.toLocaleString()} ${currency}
`;
    msg += `*💳 العربون المطلوب (${depositPct}%):* ${deposit.toLocaleString()} ${currency}
`;
    msg += `*🏦 التحويل عبر:* ${bankName}
`;
    if (receiptUrl) {
      msg += `*🧾 رابط سند العربون:* ${receiptUrl}
`;
    } else if (file) {
      msg += `*📎 ملاحظة:* مرفق صورة سند العربون أدناه
`;
    }
    if (notes) msg += `*📝 ملاحظات:* ${notes}
`;

    window.open(`https://wa.me/${CFG.whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank");
  });

  // تحميل البيانات
  applyBrand();
  if (window.ResortCloud) {
    packages = await window.ResortCloud.fetchPackages();
    bookedDates = await window.ResortCloud.fetchBookedDates();
    banks = await window.ResortCloud.fetchBankAccounts();
  }
  renderPackages();
  renderAddons();
  renderCalendar();
  renderBanks();
  updateSummary();
});
