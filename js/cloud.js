/* ==========================================================================
   Cloud Layer: Supabase Sync for Calendar Dates, Packages, Banks & Bookings
   ========================================================================== */

(function () {
  const CFG = window.RESORT_CONFIG || {};
  const cleanUrl = (CFG.supabaseUrl || "").trim().replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
  const cleanKey = (CFG.supabaseAnonKey || "").trim();
  const hasCloud = Boolean(cleanUrl && cleanKey && typeof window.supabase !== "undefined");
  const sb = hasCloud ? window.supabase.createClient(cleanUrl, cleanKey) : null;

  const KEYS = CFG.storageKeys || {
    packages: "nakheel_packages_v1",
    calendar: "nakheel_calendar_v1",
    banks: "nakheel_banks_v1",
    bookings: "nakheel_bookings_v1"
  };

  function getSafeExt(file) {
    const raw = (file && file.name ? file.name.split(".").pop() : "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
    if (["jpg", "jpeg", "png", "webp", "gif"].includes(raw)) return raw;
    if (file && file.type && file.type.includes("/")) {
      const fromType = file.type.split("/")[1].replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
      if (["jpg", "jpeg", "png", "webp", "gif"].includes(fromType)) return fromType;
    }
    return "jpg";
  }

  function readLocal(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val ? JSON.parse(val) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeLocal(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  window.ResortCloud = {
    isCloudEnabled: hasCloud,

    // 1. الباقات
    async fetchPackages() {
      const fallback = [...(CFG.defaultPackages || [])];
      if (!sb) return readLocal(KEYS.packages, fallback);
      try {
        const { data, error } = await sb.from("packages").select("*").order("price", { ascending: true });
        if (error) throw error;
        if (!data || !data.length) return readLocal(KEYS.packages, fallback);
        return data.map(p => ({
          id: p.id,
          name: p.name,
          hours: p.hours || "",
          price: Number(p.price),
          badge: p.badge || "",
          desc: p.description || ""
        }));
      } catch (err) {
        console.warn("fetchPackages fallback:", err.message);
        return readLocal(KEYS.packages, fallback);
      }
    },

    async upsertPackage(pkg, allPackages) {
      writeLocal(KEYS.packages, allPackages);
      if (!sb) return { ok: true, mode: "local" };
      try {
        const { error } = await sb.from("packages").upsert({
          id: pkg.id,
          name: pkg.name,
          hours: pkg.hours,
          price: pkg.price,
          badge: pkg.badge || "",
          description: pkg.desc || ""
        });
        if (error) throw error;
        return { ok: true, mode: "cloud" };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },

    async deletePackage(id, remaining) {
      writeLocal(KEYS.packages, remaining);
      if (!sb) return { ok: true, mode: "local" };
      try {
        const { error } = await sb.from("packages").delete().eq("id", id);
        if (error) throw error;
        return { ok: true, mode: "cloud" };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },

    // 2. التقويم (التواريخ المحجوزة أو الجزئية)
    async fetchBookedDates() {
      if (!sb) return readLocal(KEYS.calendar, {});
      try {
        const { data, error } = await sb.from("booked_dates").select("*");
        if (error) throw error;
        const map = {};
        (data || []).forEach(row => {
          map[row.date_str] = { status: row.status, note: row.note || "" };
        });
        return map;
      } catch (err) {
        console.warn("fetchBookedDates fallback:", err.message);
        return readLocal(KEYS.calendar, {});
      }
    },

    async setDateStatus(dateStr, status, note, fullMap) {
      writeLocal(KEYS.calendar, fullMap);
      if (!sb) return { ok: true, mode: "local" };
      try {
        if (status === "available") {
          const { error } = await sb.from("booked_dates").delete().eq("date_str", dateStr);
          if (error) throw error;
        } else {
          const { error } = await sb.from("booked_dates").upsert({
            date_str: dateStr,
            status,
            note: note || ""
          });
          if (error) throw error;
        }
        return { ok: true, mode: "cloud" };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },

    // 3. الحسابات البنكية
    async fetchBankAccounts() {
      const fallback = [...(CFG.defaultBanks || [])];
      if (!sb) return readLocal(KEYS.banks, fallback);
      try {
        const { data, error } = await sb.from("bank_accounts").select("*").order("id", { ascending: true });
        if (error) throw error;
        if (!data || !data.length) return readLocal(KEYS.banks, fallback);
        return data.map(b => ({
          id: b.id,
          bankName: b.bank_name,
          accountNumber: b.account_number,
          accountHolder: b.account_holder
        }));
      } catch (err) {
        console.warn("fetchBankAccounts fallback:", err.message);
        return readLocal(KEYS.banks, fallback);
      }
    },

    async upsertBankAccount(bank, allBanks) {
      writeLocal(KEYS.banks, allBanks);
      if (!sb) return { ok: true, mode: "local" };
      try {
        const { error } = await sb.from("bank_accounts").upsert({
          id: bank.id,
          bank_name: bank.bankName,
          account_number: bank.accountNumber,
          account_holder: bank.accountHolder
        });
        if (error) throw error;
        return { ok: true, mode: "cloud" };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },

    async deleteBankAccount(id, remaining) {
      writeLocal(KEYS.banks, remaining);
      if (!sb) return { ok: true, mode: "local" };
      try {
        const { error } = await sb.from("bank_accounts").delete().eq("id", id);
        if (error) throw error;
        return { ok: true, mode: "cloud" };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },

    // 4. سجل طلبات الحجز وسندات العربون
    async saveBooking(booking) {
      const list = readLocal(KEYS.bookings, []);
      list.unshift(booking);
      writeLocal(KEYS.bookings, list.slice(0, 120));
      if (!sb) return { ok: true, mode: "local" };
      try {
        const { error } = await sb.from("bookings").insert({
          id: booking.id,
          booking_code: booking.bookingCode,
          booking_date: booking.bookingDate,
          package_name: booking.packageName,
          addons_text: booking.addonsText,
          customer_name: booking.customerName,
          customer_phone: booking.customerPhone,
          guests_count: booking.guestsCount,
          total_price: booking.totalPrice,
          deposit_amount: booking.depositAmount,
          bank_name: booking.bankName || "",
          receipt_url: booking.receiptUrl || "",
          notes: booking.notes || "",
          status: booking.status || "بانتظار التأكيد"
        });
        if (error) throw error;
        return { ok: true, mode: "cloud" };
      } catch (err) {
        console.warn("saveBooking fallback:", err.message);
        return { ok: false, error: err.message };
      }
    },

    async fetchBookings() {
      if (!sb) return readLocal(KEYS.bookings, []);
      try {
        const { data, error } = await sb.from("bookings").select("*").order("created_at", { ascending: false }).limit(100);
        if (error) throw error;
        return (data || []).map(b => ({
          id: b.id,
          bookingCode: b.booking_code,
          bookingDate: b.booking_date,
          packageName: b.package_name,
          addonsText: b.addons_text || "",
          customerName: b.customer_name,
          customerPhone: b.customer_phone || "",
          guestsCount: b.guests_count || "",
          totalPrice: Number(b.total_price || 0),
          depositAmount: Number(b.deposit_amount || 0),
          bankName: b.bank_name || "",
          receiptUrl: b.receipt_url || "",
          notes: b.notes || "",
          status: b.status || "بانتظار التأكيد",
          createdAt: b.created_at
        }));
      } catch (err) {
        console.warn("fetchBookings fallback:", err.message);
        return readLocal(KEYS.bookings, []);
      }
    },

    async updateBookingStatus(id, status) {
      const list = readLocal(KEYS.bookings, []);
      const target = list.find(b => b.id === id);
      if (target) {
        target.status = status;
        writeLocal(KEYS.bookings, list);
      }
      if (!sb) return { ok: true, mode: "local" };
      try {
        const { error } = await sb.from("bookings").update({ status }).eq("id", id);
        if (error) throw error;
        return { ok: true, mode: "cloud" };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },

    async uploadReceiptImage(file) {
      if (!file) return { ok: false, mode: "none" };
      if (!sb) return { ok: true, mode: "local", url: "" };
      try {
        const ext = getSafeExt(file);
        const filePath = `resort_deposit_${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;
        const bucket = (CFG.receiptsBucket || "receipts").trim();
        const { error: uploadError } = await sb.storage.from(bucket).upload(filePath, file, {
          cacheControl: "3600",
          contentType: file.type || "image/jpeg",
          upsert: false
        });
        if (uploadError) throw uploadError;
        const { data } = sb.storage.from(bucket).getPublicUrl(filePath);
        return { ok: true, mode: "cloud", url: data.publicUrl };
      } catch (err) {
        return { ok: false, mode: "cloud", error: err.message };
      }
    }
  };
})();
