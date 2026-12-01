/* =====================================================================
   Neer Nambikkai: all demo data lives here.
   ---------------------------------------------------------------------
   Every number is wrapped with S() or A():
     S(value, note)  -> "source": a published fact; note says where from.
     A(value, note)  -> "assumption": illustrative, editable, not a fact.
   The UI shows a small chip next to each number using this tag.
   Edit freely: the app recomputes status, charts and totals on load.
   ===================================================================== */
(function () {
  const S = (v, note) => ({ v, tag: "source", note });
  const A = (v, note) => ({ v, tag: "assumption", note });

  window.NEER_DATA = {
    /* ---------- The person this is for (illustrative) ---------- */
    persona: {
      name: { en: "Muthulakshmi", ta: "முத்துலட்சுமி" },
      age: A(42, "Illustrative persona"),
      villageId: "thiruppalaikudi",
      ward: { en: "Ward 3, Amman Kovil Street tap", ta: "வார்டு 3, அம்மன் கோவில் தெரு குழாய்" },
      salineDaysPerWeek: A(3, "Days per week her tap turns saline (persona)"),
      cansPerSalineDay: A(2, "20-litre cans bought on each saline day (persona)"),
      canPrice: A(15, "Local price of one 20-litre RO can, in Rs"),
      monthlySpend: A(400, "About 3 days/week x 2 cans x Rs 15 x 4.3 weeks"),
      phone: { en: "Basic Android phone with WhatsApp", ta: "வாட்ஸ்அப் உள்ள சாதாரண ஆண்ட்ராய்டு போன்" }
    },

    /* ---------- Safe limits (BIS drinking water standard) ---------- */
    limits: {
      tds: {
        acceptable: S(500, "BIS IS 10500:2012, acceptable limit for total dissolved solids (mg/L)"),
        permissible: S(2000, "BIS IS 10500:2012, permissible limit when no other source (mg/L)"),
        unit: "mg/L", scaleMax: 3200
      },
      chlorine: {
        min: S(0.2, "BIS IS 10500:2012, minimum residual free chlorine (mg/L)"),
        max: A(1.0, "Upper comfort bound used by this app (mg/L)"),
        unit: "mg/L", scaleMax: 1.5
      },
      ph: {
        min: S(6.5, "BIS IS 10500:2012, pH lower limit"),
        max: S(8.5, "BIS IS 10500:2012, pH upper limit"),
        unit: "", scaleMin: 5, scaleMax: 10
      },
      fluoride: {
        acceptable: S(1.0, "BIS IS 10500:2012, acceptable limit for fluoride (mg/L)"),
        permissible: S(1.5, "BIS IS 10500:2012, permissible limit for fluoride (mg/L)"),
        unit: "mg/L", scaleMax: 2.2
      },
      bacteria: { rule: S("absent", "BIS IS 10500:2012: E. coli / coliform must not be detectable in 100 mL") }
    },

    /* ---------- Villages (schematic map positions, not to scale) ---------- */
    // x, y are positions on a 600 x 420 schematic map. lp = label side: l(eft), a(bove), b(elow).
    // reading: today's latest result. testedDaysAgo: 0 = today.
    villages: [
      { id: "thiruppalaikudi", name: { en: "Thiruppalaikudi", ta: "திருப்பாலைக்குடி" }, x: 318, y: 112, lp: "l", households: A(412, "Households on the village scheme"),
        reading: { tds: 2340, chlorine: 0.1, ph: 7.9, fluoride: 0.8, bacteria: false }, testedDaysAgo: 0, testedTime: "6:40", testedBy: "volunteer", testedThisMonth: true },
      { id: "thondi", name: { en: "Thondi", ta: "தொண்டி" }, x: 352, y: 38, lp: "l", households: A(960, "Households"),
        reading: { tds: 380, chlorine: 0.4, ph: 7.3, fluoride: 0.6, bacteria: false }, testedDaysAgo: 3, testedBy: "lab", testedThisMonth: true },
      { id: "devipattinam", name: { en: "Devipattinam", ta: "தேவிபட்டினம்" }, x: 292, y: 168, lp: "l", households: A(1480, "Households"),
        reading: { tds: 1450, chlorine: 0.3, ph: 7.6, fluoride: 0.9, bacteria: false }, testedDaysAgo: 2, testedBy: "lab", testedThisMonth: true },
      { id: "athankarai", name: { en: "Athankarai", ta: "ஆற்றங்கரை" }, x: 312, y: 218, lp: "l", households: A(530, "Households"),
        reading: { tds: 2620, chlorine: 0.2, ph: 8.0, fluoride: 0.7, bacteria: false }, testedDaysAgo: 1, testedBy: "volunteer", testedThisMonth: true },
      { id: "panaikulam", name: { en: "Panaikulam", ta: "பனைக்குளம்" }, x: 372, y: 244, lp: "a", households: A(870, "Households"),
        reading: { tds: 820, chlorine: 0.1, ph: 7.5, fluoride: 0.6, bacteria: false }, testedDaysAgo: 4, testedBy: "volunteer", testedThisMonth: true },
      { id: "pudhumadam", name: { en: "Pudhumadam", ta: "புதுமடம்" }, x: 430, y: 252, lp: "a", households: A(640, "Households"),
        reading: { tds: 460, chlorine: 0.3, ph: 7.2, fluoride: 0.5, bacteria: false }, testedDaysAgo: 5, testedBy: "volunteer", testedThisMonth: true },
      { id: "uchipuli", name: { en: "Uchipuli", ta: "உச்சிப்புளி" }, x: 472, y: 262, lp: "b", households: A(720, "Households"),
        reading: { tds: 390, chlorine: 0.5, ph: 7.4, fluoride: 0.4, bacteria: false }, testedDaysAgo: 6, testedBy: "lab", testedThisMonth: true },
      { id: "mandapam", name: { en: "Mandapam", ta: "மண்டபம்" }, x: 522, y: 266, lp: "a", households: A(2100, "Households"),
        reading: { tds: 1180, chlorine: 0.3, ph: 7.7, fluoride: 0.8, bacteria: false }, testedDaysAgo: 2, testedBy: "lab", testedThisMonth: true },
      { id: "periyapattinam", name: { en: "Periyapattinam", ta: "பெரியபட்டினம்" }, x: 402, y: 286, lp: "b", households: A(1350, "Households"),
        reading: { tds: 540, chlorine: 0.2, ph: 7.6, fluoride: 1.1, bacteria: false }, testedDaysAgo: 8, testedBy: "volunteer", testedThisMonth: true },
      { id: "ervadi", name: { en: "Ervadi", ta: "ஏர்வாடி" }, x: 322, y: 312, lp: "b", households: A(1100, "Households"),
        reading: { tds: 700, chlorine: 0.3, ph: 7.4, fluoride: 0.9, bacteria: false }, testedDaysAgo: 34, testedBy: "lab", testedThisMonth: false },
      { id: "valinokkam", name: { en: "Valinokkam", ta: "வாலிநோக்கம்" }, x: 248, y: 334, lp: "b", households: A(690, "Households"),
        reading: { tds: 3100, chlorine: 0.2, ph: 8.1, fluoride: 1.0, bacteria: false }, testedDaysAgo: 1, testedBy: "volunteer", testedThisMonth: true },
      { id: "sayalgudi", name: { en: "Sayalgudi", ta: "சாயல்குடி" }, x: 178, y: 350, lp: "b", households: A(1650, "Households"),
        reading: { tds: 900, chlorine: 0.3, ph: 7.5, fluoride: 1.2, bacteria: false }, testedDaysAgo: 41, testedBy: "lab", testedThisMonth: false },
      { id: "mookaiyur", name: { en: "Mookaiyur", ta: "மூக்கையூர்" }, x: 112, y: 366, lp: "b", households: A(580, "Households"),
        reading: { tds: 1720, chlorine: 0.0, ph: 7.8, fluoride: 0.9, bacteria: true }, testedDaysAgo: 3, testedBy: "volunteer", testedThisMonth: true }
    ],

    /* ---------- Home village history (TDS, mg/L), oldest first, ends today ---------- */
    history: {
      tds: A([610, 1240, 2180, 2260, 940, 1690, 2340], "Daily field-kit salinity readings, last 7 days (illustrative)"),
      forecast: {
        weights: A([0.5, 0.3, 0.2], "Weights on today, yesterday, day before"),
        tideFactor: A(1.15, "Spring-tide multiplier for tomorrow. A simple trend, not a validated model")
      }
    },

    /* ---------- People ---------- */
    tester: {
      name: { en: "Selvi R.", ta: "செல்வி ரா." },
      role: { en: "village volunteer, field kit", ta: "கிராம தன்னார்வலர், கள சோதனைக் கருவி" },
      trained: { en: "Trained 12 Oct 2026, kit FTK-RMD-118", ta: "பயிற்சி 12 அக் 2026, கருவி FTK-RMD-118" }
    },

    /* ---------- What a volunteer logs next morning (pre-filled, editable in the app) ---------- */
    volunteerDefaults: { tds: 420, chlorine: 0.4, ph: 7.4, fluoride: 0.7, bacteria: false },
    samplePoints: [
      { en: "Amman Kovil St tap", ta: "அம்மன் கோவில் தெரு குழாய்" },
      { en: "School tap", ta: "பள்ளிக் குழாய்" },
      { en: "Overhead tank", ta: "மேல்நிலைத் தொட்டி" }
    ],

    /* ---------- Water you can book ---------- */
    products: {
      can: { size: 20, price: A(15, "Rs per 20-litre can from the local RO plant"), max: 10, default: 2 },
      tanker: { size: 1000, price: A(150, "Rs per 1,000-litre panchayat tanker slot, delivered to the street"), max: 3, default: 1 }
    },
    vendor: {
      name: { en: "Amman RO Water Plant", ta: "அம்மன் RO குடிநீர் நிலையம்" },
      place: { en: "Devipattinam Road", ta: "தேவிபட்டினம் சாலை" },
      upi: "ammanro@upi (simulated)",
      tds: A(64, "Vendor's last tested TDS, mg/L")
    },

    /* ---------- Complaints ---------- */
    complaintCategories: ["salty", "nowater", "dirty", "leak", "smell"],
    pastTickets: [
      { id: "TKT-RMD-0142", category: "nowater", filedDaysAgo: 38, resolvedInDays: A(4, "Days from filing to confirmed fix"), status: "resolved" }
    ],
    officerComplaints: [
      { id: "TKT-RMD-0179", villageId: "valinokkam", category: "salty", ageDays: 6, stage: 3 },
      { id: "TKT-RMD-0181", villageId: "athankarai", category: "nowater", ageDays: 4, stage: 2 },
      { id: "TKT-RMD-0183", villageId: "mandapam", category: "dirty", ageDays: 3, stage: 1 },
      { id: "TKT-RMD-0184", villageId: "mookaiyur", category: "smell", ageDays: 2, stage: 2 },
      { id: "TKT-RMD-0186", villageId: "devipattinam", category: "leak", ageDays: 1, stage: 1 }
    ],
    responseTimes: [
      { stage: "ack", median: A(0.3, "Median days to acknowledge"), target: A(1, "Target days") },
      { stage: "visit", median: A(2.6, "Median days to field visit"), target: A(3, "Target days") },
      { stage: "resolve", median: A(7.4, "Median days to confirmed fix"), target: A(7, "Target days") }
    ],

    /* ---------- Lab samples waiting for results ---------- */
    labName: { en: "TWAD District Water Testing Lab, Ramanathapuram", ta: "TWAD மாவட்ட நீர் பரிசோதனை ஆய்வகம், ராமநாதபுரம்" },
    labSla: A(7, "Days a lab result should take"),
    labSamples: [
      { id: "RMD-L-1129", villageId: "sayalgudi", test: "full", waitingDays: 16 },
      { id: "RMD-L-1135", villageId: "athankarai", test: "full", waitingDays: 12 },
      { id: "RMD-L-1138", villageId: "valinokkam", test: "full", waitingDays: 9 },
      { id: "RMD-L-1141", villageId: "mookaiyur", test: "bact", waitingDays: 3 },
      { id: "RMD-L-1144", villageId: "devipattinam", test: "fluoride", waitingDays: 2 },
      { id: "RMD-L-1146", villageId: "panaikulam", test: "bact", waitingDays: 1 }
    ],

    /* ---------- Impact: before vs after (all assumptions) ---------- */
    impact: {
      before: {
        spend: A(400, "Persona: 2 cans x Rs 15 on about 13 saline days a month"),
        unknowingDays: A(13, "Days a month unsafe water reached the kitchen before she tasted it"),
        warnedDays: A(0, "Days a month she was warned in advance"),
        complaintDays: A(null, "Complaints were not tracked; resolution time unknown")
      },
      after: {
        spend: A(192, "8 saline days x 2 cans x Rs 12 pooled rate (assumes complaint fixes cut saline days and pooled orders cut price)"),
        unknowingDays: A(1, "Days the forecast or tests miss"),
        warnedDays: A(12, "Days a month with an alert the evening before"),
        complaintDays: A(7, "Median days to a confirmed fix")
      },
      salineDaysAfter: A(8, "Saline days a month after panchayat switches to the combined-scheme line on alert days"),
      pooledCanPrice: A(12, "Rs per can when the village orders together")
    },

    /* ---------- Real, published context ---------- */
    facts: [
      { id: "taps", value: S(1.05, "CAG performance audit of Jal Jeevan Mission in Tamil Nadu, 2024"), pct: S(83.94, "CAG audit of JJM, Tamil Nadu, 2024") },
      { id: "ftk", value: S(0, "CAG audit of JJM, Tamil Nadu, 2024: field test kits not used in any selected district") },
      { id: "lpcd", value: S(55, "CAG audit of JJM, Tamil Nadu, 2024: 55 litres per person per day not met in test-checked districts") },
      { id: "overexploited", value: S(17, "Central Ground Water Board assessment: about 17% of Tamil Nadu groundwater blocks overexploited") }
    ],

    /* ---------- Data sources for the real system ---------- */
    dataSources: [
      { id: "wqmis", access: "dashboard" },
      { id: "jjm", access: "csv" },
      { id: "twad", access: "official" },
      { id: "cgwb", access: "csv" },
      { id: "datagov", access: "csv" },
      { id: "tides", access: "dashboard" },
      { id: "volunteer", access: "own" }
    ],

    /* ---------- Scale simulator defaults and capacity assumptions ---------- */
    scale: {
      users: A(10000, "Households using the app"),
      messagesPerUser: A(12, "WhatsApp/SMS messages per household per month"),
      bookingsPerUser: A(4, "Paid bookings per household per month"),
      costPerMessage: A(0.14, "Blended Rs per message: WhatsApp utility template with SMS fallback"),
      costPerTxn: A(0.3, "Rs per UPI transaction charged by the payment aggregator"),
      hostingBase: A(8000, "Rs per month: base cloud hosting, monitoring, backups"),
      hostingPer1000: A(40, "Rs per month for every 1,000 extra users"),
      appOpensPerUser: A(25, "App opens per household per month"),
      requestsPerOpen: A(4, "Server requests per app open"),
      requestsPerBooking: A(8, "Server requests per booking incl. payment callbacks"),
      peakFactor: A(10, "Peak-hour load vs average (6 to 8 am water time + alert broadcasts)"),
      serverCapacity: A(2000, "Requests per second a small autoscaling cluster handles"),
      whatsappThroughput: A(80, "Messages per second on a default WhatsApp Business API tier"),
      householdsPerVillage: A(400, "Households per village"),
      testsPerVillage: A(4, "Field-kit tests per village per month (weekly)"),
      volunteers: A(120, "Trained volunteers in the district today"),
      testsPerVolunteer: A(25, "Tests one volunteer can run in a month"),
      dataEntryShare: A(0.6, "Share of volunteers confident entering data on a phone"),
      labCapacity: A(600, "Confirmatory lab samples the district labs can run per month"),
      labSamplesPerVillage: A(1, "Lab samples per village per month"),
      complaintRate: A(0.03, "Share of households filing a complaint each month"),
      fieldStaff: A(30, "Panchayat + TWAD field staff handling complaints"),
      resolutionsPerStaff: A(45, "Complaints one staff member can close per month")
    }
  };
})();
