(function (global) {
  'use strict';

  const STORAGE_KEY = 'inspecto_lang';

  const DICT = {
    en: {
      // Header & Nav
      appSubtitle: 'Foam Injection QC & Traceability',
      foamLine: 'Foam Line',
      tabWorkstation: 'Print & Scan',
      tabLookup: 'Piece Traceability',
      tabReport: 'End-of-Day Report',
      tabModels: 'Models DB',
      tabMaterials: 'Materials & Batches',
      tabBoxes: 'Box Packing',
      tabControlSheet: 'Control Sheet',
      beepOn: 'Beep On',
      beepMuted: 'Muted',
      themeDark: 'Dark',
      themeLight: 'Light',

      // KPIs
      kpiScannedToday: 'Scanned Today',
      kpiFirstGrade: 'First Grade (G1)',
      kpiSecondGrade: 'Second Grade (G2)',
      kpiScrap: 'Scrap (SC)',
      kpiPending: 'Printed / Pending',

      // Active Batch Bar
      activeProdNum: 'Active Production Number',
      activeBatchSub: 'Stamped on generated & scanned pieces (hidden on barcode)',
      noBatchSelected: 'No Production Batch Selected',
      configureMaterials: 'Configure Materials',
      newProdNum: 'New Production #',

      // Generator Card
      genTitle: '1. Generate & Print Piece Barcodes',
      materialLabel: 'Material:',
      matAll: 'All',
      matFoam: 'Foam',
      matMemoryFoam: 'Memory Foam',
      matMicroFiber: 'Micro Fiber',
      matBoth: 'Both',
      filterModel: 'Filter Model',
      filterModelPh: 'Search HT101L, Pillow, مخدة...',
      selectModel: 'Select Product Model',
      qcCategoryLabel: 'QC Category (Encoded Inside Piece Barcode)',
      gradeG1: 'First Grade',
      gradeG2: 'Second Grade',
      gradeSC: 'Scrap',
      prodDate: 'Production Date',
      numPieces: 'Number of Pieces',
      labelSize: 'Thermal Label Size',
      defectReason: 'Defect Reason',
      inspectorNoteOpt: 'Inspector Note (Optional)',
      btnGenerate: 'Generate Unique Barcodes',
      btnPrintBatch: 'Print Batch',
      btnScanAll: 'Scan All',
      labelQueue: 'Generated Label Queue',
      clearPreview: 'Clear preview',

      // Scanner Card
      scanTitle: '2. Scan Piece Barcode (USB HID Ready)',
      modeRecord: 'Record QC Scan',
      modeLookup: 'Lookup Only',
      kioskMode: 'Screen-Free Kiosk Mode',
      autoPrintCmd: 'Auto-Print on 1-Scan Command',
      voiceReadout: 'Voice Readout',
      scannerPh: 'Focus here & scan barcode (e.g. HT101L-122622-G1-0001) + Enter',
      btnSubmitScan: 'Submit Scan',
      keepFocused: 'Keep scanner box focused after each scan',
      scannerSupport: 'Supports any 1D USB scanner (Code 128 + Enter)',

      // Recent Scans
      recentScans: 'Recent QC Scans',
      loadSample: 'Load Sample Shift',
      viewFullReport: 'View Full Report →',
      thBarcode: 'Barcode',
      thModel: 'Model',
      thGrade: 'Grade',
      thProdQcDate: 'Prod / QC Date',
      thAction: 'Action',
      thActions: 'Actions',

      // Bulk Actions
      selected: 'selected',
      setDefectReason: 'Set Defect Reason',
      printSelected: 'Print Selected',
      scanSelected: 'Scan Selected',
      setMaterial: 'Set Material',
      setCategory: 'Set Category',
      clear: 'Clear',
      deleteSelected: 'Delete Selected',
      removeSelected: 'Remove Selected',

      // Traceability Tab
      lookupTitle: 'Piece Barcode Traceability Lookup',
      lookupSub: 'Scan or paste any piece barcode to inspect Production Date, QC Inspect Date, Model Number, Material, and Grade.',
      lookupPh: 'Scan or enter piece barcode (e.g. HT101L-122622-G1-0001)',
      btnTrace: 'Trace Piece',
      registryTitle: 'All Recorded & Printed Pieces',
      filterBarcodePh: 'Filter barcode or model...',
      allGrades: 'All Grades',
      allStatuses: 'All Statuses',
      statusScanned: 'Scanned (QC Recorded)',
      statusPrinted: 'Printed (Not Yet Scanned)',
      thPieceBarcode: 'Piece Barcode',
      thModelProduct: 'Model & Product',
      thProdNum: 'Prod #',
      thMaterial: 'Material',
      thProdDate: 'Production Date',
      thQcDate: 'QC Inspect Date',
      thStatus: 'Status',

      // Report Tab
      groupByDate: 'Group By Date',
      qcInspectDateOpt: 'QC Inspection Date',
      prodDateOpt: 'Production Date',
      reportDate: 'Report Date',
      materialCol: 'Material',
      allMaterials: 'All Materials',
      allDates: 'All Dates',
      exportExcel: 'Export Excel (.xlsx)',
      printReport: 'Print Report',
      totalScanned: 'Total Scanned',
      activeModels: 'Active Models',
      chartByModel: 'Scanned Pieces by Model (First Grade / Second Grade / Scrap)',
      chartByGrade: 'Grade Distribution',
      eodTableTitle: 'End-of-Day Model Summary Table',
      thModelCode: 'Model Code',
      thProductName: 'Product Name (EN / AR)',
      thTotalScanned: 'Total Scanned',
      thG1Yield: 'G1 Yield %',

      // Models DB Tab
      modelsTitle: 'Product Models START Database',
      modelsSub: 'Pre-loaded with all 56 models across Foam, Memory Foam, and Micro Fiber. Add new molds anytime.',
      btnAddModel: 'Add New Model',
      searchModelsPh: 'Search code, English, or Arabic...',
      thEnglishName: 'English Name',
      thArabicName: 'Arabic Name',

      // Materials & Batches Tab
      batchesTitle: 'Production Batches & Material Configuration',
      batchesSub: 'Define production numbers and configure which raw materials are used in each batch. Material data is never printed on barcodes — it is revealed when a piece is scanned.',
      btnAddBatch: 'Add Production Batch',
      thProdNumber: 'Production Number',
      thLineCat: 'Line / Category',
      thConfigMats: 'Configured Raw Materials',
      thNotes: 'Notes',
      rawMatsTitle: 'Raw Materials Library (Foam & Memory Foam)',
      rawMatsSub: 'Add, edit, or remove raw materials (polyols, isocyanates, catalysts, additives) used in Foam and Memory Foam production.',
      btnAddMaterial: 'Add Material',
      searchMatsPh: 'Search material code, name, supplier...',
      thCode: 'Code',
      thMatName: 'Material Name',
      thCategory: 'Category',
      thSupplier: 'Supplier',
      thUnit: 'Unit',

      // Control Sheet Tab
      csTitle: 'Printable 1-Scan Command Control Sheet (A4)',
      csSub: 'Select your daily active models below, then print & laminate the A4 sheet. Scanning any barcode immediately records the piece and prints its thermal label.',
      btnPrintCs: 'Print Laminated Control Sheet (A4)',
      csSearchPh: 'Search model code or name...',
      csTop12: 'Select Top 12',
      csSelectAll: 'Select All',
      csPickLabel: 'Pick Top Daily Models',
      csTip: 'Tip: 10–14 models fit cleanly on 1–2 A4 pages',
      csSheetTitle: 'Inspecto — Shop-Floor 1-Scan QC Command Sheet',

      // Modals
      cancel: 'Cancel',
      save: 'Save',
      confirm: 'Confirm',
      saveModel: 'Save Model',
      saveMaterial: 'Save Material',
      saveBatch: 'Save Batch',
      saveReason: 'Save Reason',
      inspectorSettings: 'Inspector & Database Settings',
      activeInspectorLabel: 'Active QC Inspector Name / ID',
      backupTransfer: 'Backup & Transfer Database (JSON)',
      exportJson: 'Export JSON Backup',
      importJson: 'Import JSON',
      clearScanHistory: 'Clear Scan History',
      clearScanHistorySub: 'Keeps all product models; resets piece logs.',
      clearPieces: 'Clear Pieces',
      defectModalTitle: 'Set Defect Reason (G2 / Scrap)',
      selectReasonLabel: 'Select Reason (Why G2 / Scrap?)',
      typeCustomReasonLabel: 'Or Type Custom Reason',
      typeCustomReasonPh: 'Type why this piece is G2 or Scrap...',
      langSwitched: 'Language switched to English'
    },

    ar: {
      // Header & Nav
      appSubtitle: 'نظام فحص الجودة وتتبع حقن الفوم',
      foamLine: 'خط الفوم',
      tabWorkstation: 'الطباعة والمسح',
      tabLookup: 'تتبع القطع',
      tabReport: 'التقرير اليومي',
      tabModels: 'قاعدة الموديلات',
      tabMaterials: 'الخامات والتشغيلات',
      tabBoxes: 'تعبئة الكراتين',
      tabControlSheet: 'ورقة الأوامر',
      beepOn: 'الصوت مفعل',
      beepMuted: 'صامت',
      themeDark: 'داكن',
      themeLight: 'فاتح',

      // KPIs
      kpiScannedToday: 'الممسوح اليوم',
      kpiFirstGrade: 'درجة أولى (G1)',
      kpiSecondGrade: 'درجة ثانية (G2)',
      kpiScrap: 'هالك (SC)',
      kpiPending: 'مطبوع / بالانتظار',

      // Active Batch Bar
      activeProdNum: 'رقم التشغيلة النشط',
      activeBatchSub: 'يُسجل تلقائياً على القطع المطبوعة والممسوحة (لا يظهر على الباركود)',
      noBatchSelected: 'لم يتم اختيار رقم تشغيلة',
      configureMaterials: 'تحديد الخامات',
      newProdNum: 'تشغيلة جديدة +',

      // Generator Card
      genTitle: '1. إنشاء وطباعة باركود القطع',
      materialLabel: 'النوع:',
      matAll: 'الكل',
      matFoam: 'فوم',
      matMemoryFoam: 'ميموري فوم',
      matMicroFiber: 'مايكرو فايبر',
      matBoth: 'كلاهما',
      filterModel: 'بحث الموديل',
      filterModelPh: 'ابحث بكود HT101L أو الاسم...',
      selectModel: 'اختر الموديل',
      qcCategoryLabel: 'تصنيف الجودة (يُرمّز داخل الباركود)',
      gradeG1: 'درجة أولى',
      gradeG2: 'درجة ثانية',
      gradeSC: 'هالك',
      prodDate: 'تاريخ الإنتاج',
      numPieces: 'عدد القطع',
      labelSize: 'مقاس الملصق الحراري',
      defectReason: 'سبب العيب',
      inspectorNoteOpt: 'ملاحظة الفاحص (اختياري)',
      btnGenerate: 'إنشاء باركود فريد',
      btnPrintBatch: 'طباعة الدفعة',
      btnScanAll: 'مسح الكل',
      labelQueue: 'الملصقات المُنشأة',
      clearPreview: 'مسح المعاينة',

      // Scanner Card
      scanTitle: '2. مسح باركود القطعة (جاهز للماسح)',
      modeRecord: 'تسجيل فحص جودة',
      modeLookup: 'استعلام فقط',
      kioskMode: 'وضع العمل بدون شاشة',
      autoPrintCmd: 'طباعة تلقائية عند أمر المسح',
      voiceReadout: 'نطق صوتي',
      scannerPh: 'اضغط هنا وامسح الباركود (مثال: HT101L-122622-G1-0001) + Enter',
      btnSubmitScan: 'تأكيد المسح',
      keepFocused: 'إبقاء المؤشر في خانة المسح بعد كل قراءة',
      scannerSupport: 'يدعم أي ماسح باركود USB (Code 128 + Enter)',

      // Recent Scans
      recentScans: 'أحدث عمليات المسح',
      loadSample: 'تحميل بيانات تجريبية',
      viewFullReport: 'عرض التقرير الكامل ←',
      thBarcode: 'الباركود',
      thModel: 'الموديل',
      thGrade: 'التصنيف',
      thProdQcDate: 'الإنتاج / الفحص',
      thAction: 'إجراء',
      thActions: 'إجراءات',

      // Bulk Actions
      selected: 'محدد',
      setDefectReason: 'تحديد سبب العيب',
      printSelected: 'طباعة المحدد',
      scanSelected: 'مسح المحدد',
      setMaterial: 'تغيير النوع',
      setCategory: 'تغيير التصنيف',
      clear: 'إلغاء التحديد',
      deleteSelected: 'حذف المحدد',
      removeSelected: 'إزالة المحدد',

      // Traceability Tab
      lookupTitle: 'تتبع وفحص بيانات القطعة',
      lookupSub: 'امسح أو الصق باركود أي قطعة لعرض تاريخ الإنتاج، تاريخ الفحص، رقم التشغيلة، الخامات المستخدمة، والتصنيف.',
      lookupPh: 'امسح أو أدخل باركود القطعة (مثال: HT101L-122622-G1-0001)',
      btnTrace: 'بحث عن القطعة',
      registryTitle: 'جميع القطع المسجلة والمطبوعة',
      filterBarcodePh: 'بحث بالباركود أو الموديل...',
      allGrades: 'كل التصنيفات',
      allStatuses: 'كل الحالات',
      statusScanned: 'تم المسح (مسجلة)',
      statusPrinted: 'مطبوعة (لم تُمسح بعد)',
      thPieceBarcode: 'باركود القطعة',
      thModelProduct: 'الموديل والمنتج',
      thProdNum: 'رقم التشغيلة',
      thMaterial: 'النوع',
      thProdDate: 'تاريخ الإنتاج',
      thQcDate: 'تاريخ الفحص',
      thStatus: 'الحالة',

      // Report Tab
      groupByDate: 'تجميع حسب التاريخ',
      qcInspectDateOpt: 'تاريخ فحص الجودة',
      prodDateOpt: 'تاريخ الإنتاج',
      reportDate: 'تاريخ التقرير',
      materialCol: 'النوع',
      allMaterials: 'كل الأنواع',
      allDates: 'كل التواريخ',
      exportExcel: 'تصدير إكسل (.xlsx)',
      printReport: 'طباعة التقرير',
      totalScanned: 'إجمالي الممسوح',
      activeModels: 'الموديلات النشطة',
      chartByModel: 'القطع الممسوحة حسب الموديل (درجة أولى / درجة ثانية / هالك)',
      chartByGrade: 'توزيع التصنيفات',
      eodTableTitle: 'ملخص التقرير اليومي حسب الموديل',
      thModelCode: 'كود الموديل',
      thProductName: 'اسم المنتج',
      thTotalScanned: 'إجمالي الممسوح',
      thG1Yield: 'نسبة الدرجة الأولى %',

      // Models DB Tab
      modelsTitle: 'قاعدة بيانات الموديلات',
      modelsSub: 'تحتوي على جميع الـ 56 موديلاً (فوم، ميموري فوم، مايكرو فايبر). يمكنك إضافة أو تعديل الموديلات في أي وقت.',
      btnAddModel: 'إضافة موديل جديد',
      searchModelsPh: 'بحث بالكود أو الاسم...',
      thEnglishName: 'الاسم بالإنجليزية',
      thArabicName: 'الاسم بالعربية',

      // Materials & Batches Tab
      batchesTitle: 'تشغيلات الإنتاج وتكوين الخامات',
      batchesSub: 'أضف أرقام التشغيلات وحدد الخامات المستخدمة في كل تشغيلة. لا تظهر بيانات الخامات على الباركود وتُعرض فقط عند مسح القطعة.',
      btnAddBatch: 'إضافة تشغيلة إنتاج',
      thProdNumber: 'رقم التشغيلة',
      thLineCat: 'الخط / التصنيف',
      thConfigMats: 'الخامات المحددة للتشغيلة',
      thNotes: 'ملاحظات',
      rawMatsTitle: 'مكتبة الخامات (فوم وميموري فوم)',
      rawMatsSub: 'إضافة وتعديل وحذف الخامات (بوليول، أيزوسيانات، محفزات، إضافات) المستخدمة في إنتاج الفوم والميموري فوم.',
      btnAddMaterial: 'إضافة خامة',
      searchMatsPh: 'بحث بكود الخامة أو الاسم أو المورد...',
      thCode: 'الكود',
      thMatName: 'اسم الخامة',
      thCategory: 'التصنيف',
      thSupplier: 'المورد',
      thUnit: 'الوحدة',

      // Control Sheet Tab
      csTitle: 'ورقة أوامر المسح السريع للطباعة (A4)',
      csSub: 'اختر الموديلات اليومية النشطة ثم اطبع الورقة. مسح أي باركود منها يسجل القطعة فوراً ويطبع ملصقها الحراري.',
      btnPrintCs: 'طباعة ورقة الأوامر (A4)',
      csSearchPh: 'بحث بكود أو اسم الموديل...',
      csTop12: 'اختيار أول 12',
      csSelectAll: 'تحديد الكل',
      csPickLabel: 'اختر موديلات اليوم',
      csTip: 'ملاحظة: 10–14 موديلاً تناسب ورقة إلى ورقتين A4',
      csSheetTitle: 'إنسبكتو — ورقة أوامر الفحص السريع',

      // Modals
      cancel: 'إلغاء',
      save: 'حفظ',
      confirm: 'تأكيد',
      saveModel: 'حفظ الموديل',
      saveMaterial: 'حفظ الخامة',
      saveBatch: 'حفظ التشغيلة',
      saveReason: 'حفظ السبب',
      inspectorSettings: 'إعدادات الفاحص وقاعدة البيانات',
      activeInspectorLabel: 'اسم / رقم فاحص الجودة النشط',
      backupTransfer: 'نسخ احتياطي ونقل البيانات (JSON)',
      exportJson: 'تصدير نسخة JSON',
      importJson: 'استيراد JSON',
      clearScanHistory: 'مسح سجل الفحص',
      clearScanHistorySub: 'يحتفظ بجميع الموديلات ويحذف سجل القطع فقط.',
      clearPieces: 'حذف القطع',
      defectModalTitle: 'تحديد سبب العيب (درجة ثانية / هالك)',
      selectReasonLabel: 'اختر السبب (لماذا درجة ثانية أو هالك؟)',
      typeCustomReasonLabel: 'أو اكتب سبباً مخصصاً',
      typeCustomReasonPh: 'اكتب سبب تصنيف القطعة درجة ثانية أو هالك...',
      langSwitched: 'تم تغيير اللغة إلى العربية'
    }
  };

  function getLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'ar' || saved === 'en') return saved;
    } catch (_) {}
    return 'en';
  }

  function t(key) {
    const lang = getLang();
    const table = DICT[lang] || DICT.en;
    return (table && table[key]) || DICT.en[key] || key;
  }

  function applyDocumentDirection(lang) {
    const isAr = lang === 'ar';
    document.documentElement.lang = isAr ? 'ar' : 'en';
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
  }

  function applyTranslations(root) {
    const scope = root || document;
    const lang = getLang();
    applyDocumentDirection(lang);

    scope.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });
    const sel = document.getElementById('lang-select');
    if (sel && sel.value !== lang) sel.value = lang;
  }

  function setLang(lang) {
    const clean = lang === 'ar' ? 'ar' : 'en';
    try {
      localStorage.setItem(STORAGE_KEY, clean);
    } catch (_) {}
    applyTranslations(document);
    return clean;
  }

  global.InspectoI18n = {
    getLang,
    setLang,
    t,
    applyTranslations
  };
})(window);
