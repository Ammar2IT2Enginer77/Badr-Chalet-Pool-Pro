/* ==========================================================================
   ملف الإعدادات المركزي — شاليه ومسبح البدر
   ========================================================================== */

window.RESORT_CONFIG = {
  brandName: "شاليه ومسبح البدر",
  brandEmoji: "🏊",
  locationText: "متاح للحجز اليومي والسهرات العائلية",
  heroTag: "✨ خصوصية تامة • مسبح مفلتر • جلسات داخلية وخارجية",
  heroTitle: "استمتع بأجواء هادئة في شاليه ومسبح البدر",
  heroSubtitle: "شاهد الصور الحقيقية للمسبح والصالة والخيمة، اختر يومك المتاح من التقويم المباشر، وأكّد حجزك عبر واتساب.",
  features: [
    "🏊 مسبح خاص بإضاءة ليلية",
    "🛋️ صالة داخلية فسيحة ومكيّفة",
    "⛺ خيمة جلسات عربية دافئة",
    "🌿 جلسة خارجية وأرجوحة ومساحات خضراء"
  ],
  whatsappNumber: "967772457941",
  currency: "ريال",
  depositPercent: 30, // نسبة العربون المطلوب (%)
  developerCredit: "Ammar Mofleh",
  adminPassword: "1234", // غيّر كلمة المرور قبل التسليم

  storageKeys: {
    packages: "badr_chalet_packages_v1",
    calendar: "badr_chalet_calendar_v1",
    banks: "badr_chalet_banks_v1",
    bookings: "badr_chalet_bookings_v1"
  },

  supabaseUrl: "",
  supabaseAnonKey: "",
  receiptsBucket: "receipts",

  // الصور الحقيقية المختارة للشاليه
  imageLibrary: [
    { label: "الإطلالة المسائية والمسبح", path: "images/hero-resort.jpg" },
    { label: "المسبح المضيء والنخيل", path: "images/pool-area.jpg" },
    { label: "الصالة الداخلية بإطلالة المسبح", path: "images/living-hall.jpg" },
    { label: "الجلسة الخارجية والأرجوحة", path: "images/lounge-terrace.jpg" },
    { label: "الخيمة والجلسة العربية", path: "images/tent-seating.jpg" },
    { label: "الفناء والمسطحات الخضراء", path: "images/garden-yard.jpg" }
  ],

  defaultPackages: [
    {
      id: 1,
      name: "الفترة الصباحية (عائلات)",
      hours: "9:00 صباحاً – 4:00 عصراً",
      price: 40000,
      badge: "اقتصادية",
      desc: "دخول كامل للمسبح، الصالة الداخلية، والجلسة الخارجية."
    },
    {
      id: 2,
      name: "الفترة المسائية (سهرة وأجواء ليلية)",
      hours: "5:00 مساءً – 12:00 ليلاً",
      price: 55000,
      badge: "الأكثر طلباً",
      desc: "الاستمتاع بإضاءة المسبح الليلية، الخيمة العربية، والصالة."
    },
    {
      id: 3,
      name: "اليوم الكامل مع المبيت",
      hours: "10:00 صباحاً – 8:00 صباح اليوم التالي",
      price: 85000,
      badge: "شامل",
      desc: "حجز كامل للشاليه والمسبح والمرافق طوال اليوم والليلة."
    }
  ],

  addons: [
    { label: "تجهيز فحم وشواء", price: 4000 },
    { label: "سماعات وليزر", price: 8000 },
    { label: "تجهيز مناسبة خاصة", price: 12000 },
    { label: "ضيافة شاي وقهوة", price: 5000 }
  ],

  defaultBanks: [
    { id: 1, bankName: "بنك الكريمي", accountNumber: "3001234567", accountHolder: "شاليه ومسبح البدر" },
    { id: 2, bankName: "محفظة جوالي / ون كاش", accountNumber: "772457941", accountHolder: "إدارة شاليه البدر" }
  ]
};
