(function () {
      'use strict';

      // =====================================================================
      // 1. START DATABASE — 56 Unique Models from Attached Production Tables
      // =====================================================================
      const DEFAULT_MODELS = [
        // Image 3 — Pillows & Travel Neck
        { code: 'HT101K',  material: 'Memory Foam', nameEn: 'Baby Pillow',                  nameAr: 'مخدة اطفال' },
        { code: 'HT101KM', material: 'Memory Foam', nameEn: 'Baby Pillow - Mickey',         nameAr: 'مخدة اطفال - ميكي' },
        { code: 'HT101L',  material: 'Memory Foam', nameEn: 'Large Contour Pillow',         nameAr: 'مخدة كونتور كبيرة' },
        { code: 'HT101M',  material: 'Memory Foam', nameEn: 'Med Contour Pillow',           nameAr: 'مخدة كونتور وسط' },
        { code: 'HT101S',  material: 'Memory Foam', nameEn: 'Small Contour Pillow',         nameAr: 'مخدة كونتور صغير' },
        { code: 'HT102',   material: 'Memory Foam', nameEn: 'Classic Pillow',               nameAr: 'مخدة كلاسيك' },
        { code: 'HT103',   material: 'Foam',        nameEn: 'Large Slope Pillow',           nameAr: 'وسادة منحدر كبير' },
        { code: 'HT103D',  material: 'Foam',        nameEn: 'Multi-Usage Slope Pillow',     nameAr: 'منحدر متعدد الاستخدامات' },
        { code: 'HT103K',  material: 'Foam',        nameEn: 'Small Slope Pillow',           nameAr: 'وسادة منحدر صغير' },
        { code: 'HT103KD', material: 'Foam',        nameEn: 'Newborn Slope Pillow',         nameAr: 'وسادة مائلة لحديثى الولادة' },
        { code: 'HT104',   material: 'Memory Foam', nameEn: 'Large Upgraded Pillow',        nameAr: 'المطورة الكبيرة' },
        { code: 'HT105J',  material: 'Micro Fiber', nameEn: 'Pregnancy Pillow J-shape',     nameAr: 'مخدة حوامل (فايبر حبيبات حشو)' },
        { code: 'HT105U',  material: 'Micro Fiber', nameEn: 'Pregnancy Pillow U-shape',     nameAr: 'مخدة حوامل (فايبر حبيبات حشو)' },
        { code: 'HT106',   material: 'Memory Foam', nameEn: 'Anti-Wrinkle Pillow',          nameAr: 'مخدة مضادة للتجاعيد' },
        { code: 'HT401',   material: 'Memory Foam', nameEn: 'Travel Neck',                  nameAr: 'رقبة سفر كلاسيك' },
        { code: 'HT402',   material: 'Memory Foam', nameEn: 'High Travel Neck',             nameAr: 'رقبة سفر' },
        { code: 'HTG101L', material: 'Memory Foam', nameEn: 'Large Contour Pillow Gel',     nameAr: 'مخدة كونتور كبيرة جل' },
        { code: 'HTG101M', material: 'Memory Foam', nameEn: 'Contour Pillow Med Gel',       nameAr: 'مخدة كونتور وسط جل' },
        { code: 'HTG102',  material: 'Memory Foam', nameEn: 'Classic Gel Pillow',           nameAr: 'مخدة كلاسيك جل' },
        { code: 'HTG104',  material: 'Memory Foam', nameEn: 'Large Upgraded Pillow Gel',    nameAr: 'مخدة مطورة كبيرة جل' },

        // Image 2 — Seats & Cushions
        { code: 'HT201L',  material: 'Foam',        nameEn: 'Circular Hemorrhoid Seat',     nameAr: 'مقعد بواسير كبير دائرى' },
        { code: 'HT201S',  material: 'Foam',        nameEn: 'Circular Hemorrhoid Seat',     nameAr: 'مقعد بواسير صغير دائرى' },
        { code: 'HT202',   material: 'Memory Foam', nameEn: 'Advanced Hemorrhoid Seat',     nameAr: 'مقعد بواسير حديث' },
        { code: 'HT203',   material: 'Foam',        nameEn: 'Fistula Seat U-shape',         nameAr: 'مقعد ناسور يو' },
        { code: 'HT203XL', material: 'Foam',        nameEn: 'Fistula Seat U-shape Large',   nameAr: 'ناسور يو كبير' },
        { code: 'HT204',   material: 'Memory Foam', nameEn: 'Coccyx Seat',                  nameAr: 'مقعد عصعص' },
        { code: 'HT205',   material: 'Foam',        nameEn: 'Square Sheet Seat',            nameAr: 'مقعد شيت مربع' },
        { code: 'HT205XL', material: 'Foam',        nameEn: 'Square Sheet Seat XL',         nameAr: 'مقعد شيت مربع XL' },
        { code: 'HT206',   material: 'Foam',        nameEn: 'Comfort Seat and Backrest',    nameAr: 'مقعد ومسند' },
        { code: 'HT207',   material: 'Foam',        nameEn: 'Rotating Pillow',              nameAr: 'وسادة دوارة' },
        { code: 'HT208',   material: 'Memory Foam', nameEn: 'Comfort Seat',                 nameAr: 'مقعد مريح' },
        { code: 'HT209',   material: 'Memory Foam', nameEn: 'Advanced Fistula Seat',        nameAr: 'مقعد ناسور مطور' },
        { code: 'HTG209',  material: 'Memory Foam', nameEn: 'Advanced Fistula Seat Gel',    nameAr: 'ناسور مطور جل' },
        { code: 'HT210',   material: 'Memory Foam', nameEn: 'Alpha Seat',                   nameAr: 'مقعد الفا' },
        { code: 'HT211L',  material: 'Memory Foam', nameEn: 'Circular Hemorrhoid Seat',     nameAr: 'مقعد بواسير كبير دائرى' },
        { code: 'HT213',   material: 'Memory Foam', nameEn: 'Fistula Seat U-shape',         nameAr: 'مقعد ناسور يو' },
        { code: 'HTG213',  material: 'Memory Foam', nameEn: 'Fistula Seat U-shape Gel',     nameAr: 'مقعد ناسور يو جل' },
        { code: 'HT213XL', material: 'Memory Foam', nameEn: 'Fistula Seat U-shape XL',      nameAr: 'مقعد ناسور يو XL' },
        { code: 'HT215',   material: 'Memory Foam', nameEn: 'Square Sheet Seat',            nameAr: 'مقعد شيت مربع' },
        { code: 'HTG215',  material: 'Memory Foam', nameEn: 'Square Sheet Seat Gel',        nameAr: 'مقعد شيت مربع جل' },
        { code: 'HT215XL', material: 'Memory Foam', nameEn: 'Square Sheet Seat XL',         nameAr: 'مقعد شيت مربع XL' },
        { code: 'HT216',   material: 'Memory Foam', nameEn: 'Comfort Seat and Backrest',    nameAr: 'مقعد ومسند ميمورى' },
        { code: 'HT230',   material: 'Foam',        nameEn: 'Wave Seat',                    nameAr: 'مقعد مموج' },
        { code: 'HT231',   material: 'Foam',        nameEn: 'Half Moon Bolster Pillow',     nameAr: 'مسند نصف دائرى' },
        { code: 'RC901',   material: 'Foam',        nameEn: 'Oval Seat Large',              nameAr: 'مقعد بيضاوى كبير' },
        { code: 'RC902',   material: 'Foam',        nameEn: 'Oval Seat Small',              nameAr: 'مقعد بيضاوى صغير' },

        // Image 1 — Backrests, Car & Knee Supports
        { code: 'HT301',   material: 'Foam',        nameEn: 'Small Backrest (Cold)',        nameAr: 'مسند ظهر صغير - كولد' },
        { code: 'HT302',   material: 'Foam',        nameEn: 'Medium Backrest (Cold)',       nameAr: 'مسند ظهر وسط - كولد' },
        { code: 'HT303',   material: 'Memory Foam', nameEn: 'Large Backrest (Memory)',      nameAr: 'مسند ظهر كبير - ميمورى' },
        { code: 'HT304',   material: 'Foam',        nameEn: 'Large Backrest (Cold)',        nameAr: 'مسند ظهر كبير - كولد' },
        { code: 'HT306',   material: 'Memory Foam', nameEn: 'Headrest Pillow',              nameAr: 'مسند رأس للسيارة' },
        { code: 'HT307',   material: 'Memory Foam', nameEn: 'Car Armrest',                  nameAr: 'مسند ذراع سيارة' },
        { code: 'HT312',   material: 'Memory Foam', nameEn: 'Medium Backrest',              nameAr: 'مسند ظهر وسط' },
        { code: 'HT350',   material: 'Memory Foam', nameEn: 'Small Backrest',               nameAr: 'مسند ظهر صغير' },
        { code: 'HT501',   material: 'Foam',        nameEn: 'Knee Support Pillow',          nameAr: 'فاصل بين ركبتين' },
        { code: 'HT502',   material: 'Foam',        nameEn: 'Knee Support Pillow (Heart)',  nameAr: 'فاصل ركبة (شكل قلب)' }
      ];

      // =====================================================================
      // 2. PURE JS CODE 128B BARCODE ENCODER (100% Real Scannable 1D SVG)
      // =====================================================================
      const CODE128_PATTERNS = [
        '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
        '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
        '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
        '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
        '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
        '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
        '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
        '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
        '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
        '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
        '114131','311141','411131','211412','211214','211232','2331112'
      ];

      function generateCode128SVG(text, heightPx) {
        const h = heightPx || 48;
        const clean = String(text || '').replace(/[^\x20-\x7E]/g, '');
        if (!clean) return '';
        const codes = [104]; // Start Code B
        let checksum = 104;
        for (let i = 0; i < clean.length; i++) {
          const val = clean.charCodeAt(i) - 32;
          codes.push(val);
          checksum += val * (i + 1);
        }
        codes.push(checksum % 103);
        codes.push(106); // Stop pattern

        const quiet = 10;
        let x = quiet;
        const rects = [];
        for (let c = 0; c < codes.length; c++) {
          const pat = CODE128_PATTERNS[codes[c]];
          for (let j = 0; j < pat.length; j++) {
            const w = parseInt(pat[j], 10);
            if (j % 2 === 0) {
              rects.push('<rect x="' + x + '" y="0" width="' + w + '" height="' + h + '" fill="#000000"/>');
            }
            x += w;
          }
        }
        const totalW = x + quiet;
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + totalW + ' ' + h + '" class="w-full h-11 block" preserveAspectRatio="none" role="img" aria-label="Barcode ' + escapeHtml(clean) + '">' +
          '<rect width="' + totalW + '" height="' + h + '" fill="#ffffff"/>' +
          rects.join('') +
          '</svg>';
      }

      // =====================================================================
      // 3. STATE & STORAGE
      // =====================================================================
      const STORAGE_KEY = 'inspecto_state_v1';
      const LEGACY_STORAGE_KEY = 'nestor_qc_state_v1';

      function getTodayISO() {
        const d = new Date();
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return yyyy + '-' + mm + '-' + dd;
      }

      function isoToMMYYDD(iso) {
        if (!iso || iso.length < 10) return '122622';
        return iso.slice(5, 7) + iso.slice(2, 4) + iso.slice(8, 10);
      }

      function mmyyddToISO(mmyydd) {
        if (!/^\d{6}$/.test(mmyydd)) return null;
        const mm = parseInt(mmyydd.slice(0, 2), 10);
        const yy = parseInt(mmyydd.slice(2, 4), 10);
        const dd = parseInt(mmyydd.slice(4, 6), 10);
        if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
        return '20' + String(yy).padStart(2, '0') + '-' + String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
      }

      const GRADE_META = {
        G1: { code: 'G1', label: 'First Grade',  ar: 'درجة أولى',  badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200', labelClass: 'label-grade-g1' },
        G2: { code: 'G2', label: 'Second Grade', ar: 'درجة ثانية', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',     labelClass: 'label-grade-g2' },
        SC: { code: 'SC', label: 'Scrap',        ar: 'هالك',       badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',        labelClass: 'label-grade-sc' }
      };

      const MAT_BADGE = {
        'Foam':        'bg-blue-50 text-blue-700 border-blue-200',
        'Memory Foam': 'bg-indigo-50 text-indigo-700 border-indigo-200',
        'Micro Fiber': 'bg-purple-50 text-purple-700 border-purple-200',
        'Both':        'bg-emerald-50 text-emerald-700 border-emerald-200',
        'All':         'bg-slate-100 text-slate-700 border-slate-200'
      };


      // =====================================================================
      // PRODUCTION BACKEND SYNC BRIDGE (FastAPI /api/* with offline fallback)
      // =====================================================================
      let backendOnline = false;

      async function syncFromBackend() {
        if (!window.InspectoAPI) return;
        try {
          await window.InspectoAPI.health();
          backendOnline = true;

          // Hydrate live user profile & permissions on every load
          if (window.InspectoAuth && window.InspectoAuth.isAuthenticated()) {
            const me = await window.InspectoAPI.me();
            window.InspectoAuth.setUser(me);
            state.inspectorName = me.full_name || me.username;
            const roleBadge = document.getElementById('nav-user-role-badge');
            if (roleBadge) roleBadge.textContent = me.role;
            window.InspectoAuth.applyPermissionGates(document);
            ensurePermittedActiveTab();
          }

          const [models, pieces, rawMaterials, batches, boxLabels] = await Promise.all([
            window.InspectoAPI.listModels(),
            window.InspectoAPI.listPieces(2000),
            window.InspectoAPI.listMaterials(),
            window.InspectoAPI.listBatches(),
            window.InspectoAPI.listBoxes(500)
          ]);
          if (Array.isArray(models) && models.length > 0) state.models = models;
          if (Array.isArray(pieces)) state.pieces = pieces;
          if (Array.isArray(rawMaterials)) state.rawMaterials = rawMaterials;
          if (Array.isArray(batches)) {
            state.batches = batches;
            const active = batches.find(b => b.isActive);
            state.activeProductionNumber = active ? active.productionNumber : '';
          }
          if (Array.isArray(boxLabels)) state.boxLabels = boxLabels;
          saveState();
          renderAll();
        } catch (err) {
          if (err && err.status === 401) return;
          backendOnline = false;
        }
      }

      const TAB_PERMISSION_MAP = {
        workstation: 'workstation:view',
        boxes: 'boxes:view',
        lookup: 'lookup:view',
        report: 'reports:view',
        models: 'models:view',
        materials: 'materials:view',
        'control-sheet': 'control_sheet:view',
        'admin-users': '__ADMIN__',
        'admin-audit-logs': '__ADMIN__'
      };

      function can(perm) {
        return !window.InspectoAuth || window.InspectoAuth.hasPermission(perm);
      }

      function requirePerm(perm) {
        if (can(perm)) return true;
        showToast('Permission denied: you do not have "' + perm + '" access.', 'error');
        return false;
      }

      function canAccessTab(tabName) {
        if (!window.InspectoAuth) return true;
        const req = TAB_PERMISSION_MAP[tabName];
        if (!req) return true;
        if (req === '__ADMIN__') return window.InspectoAuth.isAdmin();
        return window.InspectoAuth.hasPermission(req);
      }

      function ensurePermittedActiveTab() {
        if (canAccessTab(ui.activeTab)) return;
        const firstAllowed = Object.keys(TAB_PERMISSION_MAP).find(t => canAccessTab(t));
        if (firstAllowed) switchTab(firstAllowed);
      }

      let state = {
        models: DEFAULT_MODELS.map(m => Object.assign({}, m)),
        pieces: [], // { barcode, modelCode, material, nameEn, nameAr, grade, prodDate, qcDate, qcTime, status, seq, defectReason, notes, inspector, productionNumber, rawMaterials, createdAt }
        sequences: {}, // key: `${modelCode}_${mmyydd}` -> last seq integer
        rawMaterials: [],
        batches: [],
        boxLabels: [],
        activeProductionNumber: '',
        inspectorName: (window.InspectoAuth && window.InspectoAuth.getUser())
          ? (window.InspectoAuth.getUser().full_name || window.InspectoAuth.getUser().username || '')
          : '',
        soundOn: true
      };

      let ui = {
        activeTab: 'workstation',
        genMaterial: 'ALL',
        genGrade: 'G1',
        scanMode: 'record',
        dbMaterial: 'ALL',
        rmCategory: 'ALL',
        batchFilter: 'active',
        boxMaterial: 'ALL',
        boxGrade: 'G1',
        csMaterial: 'ALL',
        csSelectedCodes: new Set(),
        reportAllDates: false,
        reportSubView: 'summary',
        selectedArchiveDay: '',
        archiveModelFilter: '',
        currentBatchBarcodes: [],
        currentBoxQueue: [],
        selections: {
          recentScans: new Set(),
          registry: new Set(),
          models: new Set(),
          batches: new Set(),
          rawMaterials: new Set(),
          boxes: new Set()
        },
        visibleIds: {
          recentScans: [],
          registry: [],
          models: [],
          batches: [],
          rawMaterials: [],
          boxes: []
        }
      };

      function syncSelectionUI(group) {
        const set = ui.selections[group];
        const visible = ui.visibleIds[group] || [];
        if (!set) return;

        const bar = document.getElementById('bulk-bar-' + group);
        if (bar) bar.classList.toggle('hidden', set.size === 0);

        const countEl = document.querySelector('[data-bulk-count="' + group + '"]');
        if (countEl) countEl.textContent = set.size;

        const allChk = document.getElementById('chk-select-all-' + group);
        if (allChk) {
          const visSelected = visible.filter(id => set.has(id)).length;
          allChk.checked = visible.length > 0 && visSelected === visible.length;
          allChk.indeterminate = visSelected > 0 && visSelected < visible.length;
        }
      }

      function createSelectCell(group, id) {
        const td = document.createElement('td');
        td.className = 'w-9 px-3 py-2.5';
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.dataset.selectGroup = group;
        chk.dataset.selectId = String(id);
        chk.checked = ui.selections[group].has(String(id));
        chk.className = 'rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer';
        td.appendChild(chk);
        return td;
      }

      const CMD_PRINT_RE = /^CMD-([A-Z0-9]+)-(G1|G2|SC)$/;

      function createCode128SVGNode(text, heightPx) {
        const svgStr = generateCode128SVG(text, heightPx || 44);
        if (!svgStr) return null;
        const doc = new DOMParser().parseFromString(svgStr, 'image/svg+xml');
        return doc.documentElement;
      }

      function speakFeedback(text) {
        const chk = document.getElementById('chk-voice-readout');
        if (!chk || !chk.checked) return;
        try {
          if (!('speechSynthesis' in window)) return;
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(String(text || ''));
          utter.rate = 1.05;
          utter.pitch = 1.0;
          window.speechSynthesis.speak(utter);
        } catch (_) {}
      }

      let modelChart = null;
      let gradeChart = null;
      let pendingConfirmCallback = null;

      function loadState() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed.models) && parsed.models.length > 0) state.models = parsed.models;
            if (Array.isArray(parsed.pieces)) state.pieces = parsed.pieces;
            if (parsed.sequences && typeof parsed.sequences === 'object') state.sequences = parsed.sequences;
            if (Array.isArray(parsed.rawMaterials)) state.rawMaterials = parsed.rawMaterials;
            if (Array.isArray(parsed.batches)) state.batches = parsed.batches;
            if (Array.isArray(parsed.boxLabels)) state.boxLabels = parsed.boxLabels;
            if (typeof parsed.activeProductionNumber === 'string') state.activeProductionNumber = parsed.activeProductionNumber;
            if (parsed.inspectorName) state.inspectorName = parsed.inspectorName;
            if (typeof parsed.soundOn === 'boolean') state.soundOn = parsed.soundOn;
          }
        } catch (_) {}
      }

      function saveState() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_) {}
      }

      // =====================================================================
      // 4. UTILITIES (HTML Escape, Audio Beep, Toasts, Modal Confirm)
      // =====================================================================
      function escapeHtml(str) {
        return String(str == null ? '' : str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      let audioCtx = null;
      function playBeep(type) {
        if (!state.soundOn) return;
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          if (!audioCtx) audioCtx = new Ctx();
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const now = audioCtx.currentTime;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          gain.gain.setValueAtTime(0.12, now);

          if (type === 'G1') {
            osc.frequency.setValueAtTime(1046, now);
            osc.frequency.setValueAtTime(1318, now + 0.07);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            osc.start(now);
            osc.stop(now + 0.19);
          } else if (type === 'G2') {
            osc.frequency.setValueAtTime(784, now);
            osc.frequency.setValueAtTime(659, now + 0.09);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.start(now);
            osc.stop(now + 0.23);
          } else if (type === 'SC') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(320, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            osc.start(now);
            osc.stop(now + 0.29);
          } else if (type === 'UNDO') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.setValueAtTime(440, now + 0.11);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.26);
          } else {
            osc.type = 'square';
            osc.frequency.setValueAtTime(240, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.start(now);
            osc.stop(now + 0.23);
          }
        } catch (_) {}
      }

      function showToast(msg, tone) {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const colors = {
          success: 'bg-emerald-600 text-white',
          warning: 'bg-amber-600 text-white',
          error:   'bg-rose-600 text-white',
          info:    'bg-slate-900 text-white'
        };
        const el = document.createElement('div');
        el.className = 'pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center justify-between gap-3 transition ' + (colors[tone] || colors.info);
        el.innerHTML = '<span>' + escapeHtml(msg) + '</span>';
        container.appendChild(el);
        setTimeout(() => {
          el.style.opacity = '0';
          setTimeout(() => el.remove(), 250);
        }, 3200);
      }

      function openConfirm(title, msg, onConfirm) {
        document.getElementById('confirm-title').textContent = title;
        document.getElementById('confirm-msg').textContent = msg;
        pendingConfirmCallback = onConfirm;
        document.getElementById('confirm-modal').classList.remove('hidden');
      }

      function closeConfirm() {
        document.getElementById('confirm-modal').classList.add('hidden');
        pendingConfirmCallback = null;
      }

      function findModel(code) {
        const upper = String(code || '').trim().toUpperCase();
        return state.models.find(m => m.code.toUpperCase() === upper) || null;
      }

      function getActiveBatch() {
        const pn = (state.activeProductionNumber || '').trim().toUpperCase();
        if (!pn) return null;
        return state.batches.find(b => b.productionNumber.toUpperCase() === pn) || null;
      }

      function getActiveBatchContext() {
        const active = getActiveBatch();
        if (!active) {
          return { productionNumber: state.activeProductionNumber || '', rawMaterials: [] };
        }
        return {
          productionNumber: active.productionNumber,
          rawMaterials: Array.isArray(active.materials) ? active.materials.map(m => Object.assign({}, m)) : []
        };
      }

      function parseBarcodeString(raw) {
        const code = String(raw || '').trim().toUpperCase();
        // Format: {MODEL}-{MMYYDD}-{GRADE}-{SEQ}
        const m = code.match(/^([A-Z0-9]+)-(\d{6})-(G1|G2|SC)-(\d{3,6})$/);
        if (!m) return null;
        const prodDate = mmyyddToISO(m[2]);
        if (!prodDate) return null;
        return {
          barcode: code,
          modelCode: m[1],
          dateToken: m[2],
          prodDate: prodDate,
          grade: m[3],
          seq: parseInt(m[4], 10)
        };
      }

      // =====================================================================
      // 5. CORE BUSINESS LOGIC: GENERATE, SCAN, PRINT, EXPORT
      // =====================================================================
      function generateBarcodeBatch() {
        if (!requirePerm('scan:create')) return;
        const modelCode = document.getElementById('gen-model-select').value;
        const model = findModel(modelCode);
        if (!model) {
          showToast('Please select a valid product model first.', 'error');
          return;
        }
        const prodDate = document.getElementById('gen-prod-date').value || getTodayISO();
        const mmyydd = isoToMMYYDD(prodDate);
        const qty = Math.max(1, Math.min(100, parseInt(document.getElementById('gen-qty').value, 10) || 1));
        document.getElementById('gen-qty').value = qty;

        const grade = ui.genGrade;
        const defectReason = (grade === 'G1') ? '' : (document.getElementById('gen-defect-reason').value || '');
        const notes = (grade === 'G1') ? '' : (document.getElementById('gen-notes').value || '').trim();
        const seqKey = model.code + '_' + mmyydd;
        let lastSeq = state.sequences[seqKey] || 0;
        const batchCtx = getActiveBatchContext();

        const created = [];
        for (let i = 0; i < qty; i++) {
          lastSeq += 1;
          const seqStr = String(lastSeq).padStart(4, '0');
          const barcode = model.code + '-' + mmyydd + '-' + grade + '-' + seqStr;
          const piece = {
            barcode: barcode,
            modelCode: model.code,
            material: model.material,
            nameEn: model.nameEn,
            nameAr: model.nameAr,
            grade: grade,
            prodDate: prodDate,
            qcDate: null,
            qcTime: null,
            status: 'PRINTED',
            seq: lastSeq,
            defectReason: defectReason,
            notes: notes,
            inspector: state.inspectorName,
            productionNumber: batchCtx.productionNumber,
            rawMaterials: batchCtx.rawMaterials,
            createdAt: new Date().toISOString()
          };
          state.pieces.unshift(piece);
          created.push(barcode);
        }
        state.sequences[seqKey] = lastSeq;
        ui.currentBatchBarcodes = created;
        saveState();
        if (backendOnline && window.InspectoAPI) {
          window.InspectoAPI.generateBatch({
            modelCode: model.code,
            prodDate: prodDate,
            grade: grade,
            quantity: qty,
            defectReason: defectReason,
            notes: notes,
            inspector: state.inspectorName,
            productionNumber: batchCtx.productionNumber || null
          }).then(serverPieces => {
            if (Array.isArray(serverPieces) && serverPieces.length) {
              const serverCodes = serverPieces.map(p => p.barcode);
              state.pieces = state.pieces.filter(p => !created.includes(p.barcode));
              state.pieces = serverPieces.concat(state.pieces);
              ui.currentBatchBarcodes = serverCodes;
              saveState();
              renderAll();
            }
          }).catch(() => {});
        }
        renderAll();
        showToast('Generated ' + qty + ' unique ' + GRADE_META[grade].label + ' barcode(s) for ' + model.code + '.', 'success');
      }

      function handleCommandPrint(cmdCode, modelCode, grade) {
        if (!requirePerm('scan:create')) return;
        const prodDate = document.getElementById('gen-prod-date').value || getTodayISO();
        const autoPrintEl = document.getElementById('chk-autoprint-cmd');
        const autoPrint = autoPrintEl ? autoPrintEl.checked : true;
        const gradeLabel = (GRADE_META[grade] && GRADE_META[grade].label) || grade;
        const batchCtx = getActiveBatchContext();

        const finishSuccess = (piece) => {
          state.pieces = state.pieces.filter(p => p.barcode !== piece.barcode);
          state.pieces.unshift(piece);
          const seqKey = piece.modelCode + '_' + isoToMMYYDD(piece.prodDate);
          state.sequences[seqKey] = Math.max(state.sequences[seqKey] || 0, piece.seq || 0);
          saveState();
          playBeep(piece.grade);
          speakFeedback(piece.modelCode + ' ' + gradeLabel);
          renderLastScanBanner('recorded', piece);
          renderAll();
          showToast('1-Scan Recorded: ' + piece.barcode + ' (' + grade + ')', 'success');
          if (autoPrint) {
            printLabels([piece.barcode]);
          }
        };

        if (backendOnline && window.InspectoAPI) {
          window.InspectoAPI.commandScan(cmdCode, prodDate, state.inspectorName, batchCtx.productionNumber || null)
            .then(res => {
              if (res && res.piece) {
                finishSuccess(res.piece);
              }
            })
            .catch(err => {
              playBeep('error');
              speakFeedback('Error');
              renderLastScanBanner('invalid', { barcode: cmdCode, errorMsg: err && err.message });
              showToast((err && err.message) || 'Command scan failed', 'error');
            });
          return;
        }

        // Offline local fallback: atomic generate + record
        const model = findModel(modelCode);
        if (!model) {
          playBeep('error');
          speakFeedback('Model not found');
          renderLastScanBanner('invalid', { barcode: cmdCode, errorMsg: 'Model ' + modelCode + ' not found' });
          showToast('Model ' + modelCode + ' not found in local DB', 'error');
          return;
        }
        const mmyydd = isoToMMYYDD(prodDate);
        const seqKey = model.code + '_' + mmyydd;
        const nextSeq = (state.sequences[seqKey] || 0) + 1;
        state.sequences[seqKey] = nextSeq;
        const barcode = model.code + '-' + mmyydd + '-' + grade + '-' + String(nextSeq).padStart(4, '0');
        const now = new Date();
        const piece = {
          barcode: barcode,
          modelCode: model.code,
          material: model.material,
          nameEn: model.nameEn,
          nameAr: model.nameAr,
          grade: grade,
          prodDate: prodDate,
          qcDate: getTodayISO(),
          qcTime: now.toTimeString().slice(0, 8),
          status: 'SCANNED',
          seq: nextSeq,
          defectReason: '',
          notes: '1-Scan Command Mode',
          inspector: state.inspectorName,
          productionNumber: batchCtx.productionNumber,
          rawMaterials: batchCtx.rawMaterials,
          createdAt: now.toISOString()
        };
        finishSuccess(piece);
      }

      function handleCommandUndo() {
        if (!requirePerm('scan:delete')) return;
        const finishUndo = (piece) => {
          state.pieces = state.pieces.filter(p => p.barcode !== piece.barcode);
          ui.currentBatchBarcodes = ui.currentBatchBarcodes.filter(bc => bc !== piece.barcode);
          saveState();
          playBeep('UNDO');
          speakFeedback('Undone ' + piece.modelCode);
          renderLastScanBanner('undone', piece);
          renderAll();
          showToast('Undone ' + piece.barcode, 'warning');
        };

        if (backendOnline && window.InspectoAPI) {
          window.InspectoAPI.commandScan('CMD-UNDO', null, state.inspectorName)
            .then(res => {
              if (res && res.piece) {
                finishUndo(res.piece);
              }
            })
            .catch(err => {
              playBeep('error');
              speakFeedback('Nothing to undo');
              showToast((err && err.message) || 'No scanned piece to undo', 'warning');
            });
          return;
        }

        // Offline local fallback: remove latest SCANNED piece
        const scannedPieces = state.pieces.filter(p => p.status === 'SCANNED');
        if (scannedPieces.length === 0) {
          playBeep('error');
          speakFeedback('Nothing to undo');
          showToast('No scanned piece to undo', 'warning');
          return;
        }
        scannedPieces.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
        finishUndo(scannedPieces[0]);
      }

      function processScan(rawCode, forceMode) {
        const code = String(rawCode || '').trim().toUpperCase();
        if (!code) return;

        // 1-Scan Command Barcode Protocol
        if (code === 'CMD-UNDO') {
          handleCommandUndo();
          return;
        }
        const cmdMatch = code.match(CMD_PRINT_RE);
        if (cmdMatch) {
          handleCommandPrint(code, cmdMatch[1], cmdMatch[2]);
          return;
        }

        const mode = forceMode || ui.scanMode;
        let existing = state.pieces.find(p => p.barcode === code);
        const parsed = parseBarcodeString(code);

        if (mode === 'lookup') {
          if (existing) {
            renderLastScanBanner('lookup', existing);
            playBeep('G1');
          } else if (parsed) {
            const m = findModel(parsed.modelCode);
            const synthetic = {
              barcode: parsed.barcode,
              modelCode: parsed.modelCode,
              material: m ? m.material : 'Unknown',
              nameEn: m ? m.nameEn : 'Unregistered Model',
              nameAr: m ? m.nameAr : '',
              grade: parsed.grade,
              prodDate: parsed.prodDate,
              qcDate: null,
              qcTime: null,
              status: 'NOT_IN_DB',
              seq: parsed.seq,
              defectReason: '',
              notes: 'Decoded directly from barcode structure (not yet logged in local DB).',
              inspector: '—'
            };
            renderLastScanBanner('lookup', synthetic);
            playBeep('G2');
          } else {
            renderLastScanBanner('invalid', { barcode: code });
            playBeep('error');
          }
          return;
        }

        // RECORD QC SCAN MODE
        if (!requirePerm('scan:create')) return;
        const now = new Date();
        const today = getTodayISO();
        const timeStr = now.toTimeString().slice(0, 8);

        if (existing) {
          if (existing.status === 'SCANNED') {
            renderLastScanBanner('duplicate', existing);
            playBeep('error');
            showToast('Duplicate scan blocked: ' + code + ' already recorded on ' + existing.qcDate, 'warning');
            return;
          }
          existing.status = 'SCANNED';
          existing.qcDate = today;
          existing.qcTime = timeStr;
          existing.inspector = state.inspectorName;
          saveState();
          if (backendOnline && window.InspectoAPI) {
            window.InspectoAPI.scanPiece(existing.barcode, state.inspectorName, existing.productionNumber || state.activeProductionNumber || null).catch(() => {});
          }
          renderLastScanBanner('recorded', existing);
          playBeep(existing.grade);
          renderAll();
          showToast('Recorded ' + existing.barcode + ' (' + GRADE_META[existing.grade].label + ')', 'success');
          return;
        }

        // Not in local DB yet, but valid Inspecto barcode format -> auto-register & record!
        if (parsed) {
          const m = findModel(parsed.modelCode);
          const seqKey = parsed.modelCode + '_' + parsed.dateToken;
          state.sequences[seqKey] = Math.max(state.sequences[seqKey] || 0, parsed.seq);
          const batchCtx = getActiveBatchContext();
          const newPiece = {
            barcode: parsed.barcode,
            modelCode: parsed.modelCode,
            material: m ? m.material : 'Foam',
            nameEn: m ? m.nameEn : parsed.modelCode,
            nameAr: m ? m.nameAr : '',
            grade: parsed.grade,
            prodDate: parsed.prodDate,
            qcDate: today,
            qcTime: timeStr,
            status: 'SCANNED',
            seq: parsed.seq,
            defectReason: '',
            notes: 'Scanned directly via barcode',
            inspector: state.inspectorName,
            productionNumber: batchCtx.productionNumber,
            rawMaterials: batchCtx.rawMaterials,
            createdAt: now.toISOString()
          };
          state.pieces.unshift(newPiece);
          saveState();
          if (backendOnline && window.InspectoAPI) {
            window.InspectoAPI.scanPiece(newPiece.barcode, state.inspectorName, batchCtx.productionNumber || null).catch(() => {});
          }
          renderLastScanBanner('recorded', newPiece);
          playBeep(newPiece.grade);
          renderAll();
          showToast('Auto-registered & recorded ' + newPiece.barcode, 'success');
          return;
        }

        renderLastScanBanner('invalid', { barcode: code });
        playBeep('error');
        showToast('Invalid barcode format. Expected MODEL-MMYYDD-G1|G2|SC-SEQ', 'error');
      }

      function printLabels(barcodes) {
        if (!barcodes || barcodes.length === 0) {
          showToast('No labels to print.', 'warning');
          return;
        }
        const sizeVal = document.getElementById('gen-label-size').value || '60x30';
        const dims = sizeVal.split('x');
        const sheet = document.getElementById('print-sheet');
        sheet.replaceChildren();

        // Thermal label intentionally omits production date, full grade wording, and material data
        barcodes.forEach(bc => {
          const p = state.pieces.find(x => x.barcode === bc);
          if (!p) return;
          const g = GRADE_META[p.grade] || GRADE_META.G1;

          const item = document.createElement('div');
          item.className = 'print-label-item';
          item.style.width = dims[0] + 'mm';

          const top = document.createElement('div');
          top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:700;margin-bottom:2px;';
          const modelSpan = document.createElement('span');
          modelSpan.textContent = p.modelCode;
          const gradeSpan = document.createElement('span');
          gradeSpan.style.cssText = 'border:1px solid #000;padding:0 4px;border-radius:3px;';
          gradeSpan.textContent = g.code;
          top.appendChild(modelSpan);
          top.appendChild(gradeSpan);

          const nameDiv = document.createElement('div');
          nameDiv.style.cssText = 'font-size:10px;font-weight:600;margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right;';
          if (p.nameAr) nameDiv.setAttribute('dir', 'rtl');
          nameDiv.textContent = p.nameAr || p.nameEn;

          const svgNode = createCode128SVGNode(p.barcode, 44);

          const bottom = document.createElement('div');
          bottom.style.cssText = 'text-align:center;font-family:monospace;font-size:9px;font-weight:700;margin-top:2px;';
          bottom.textContent = p.barcode;

          item.appendChild(top);
          item.appendChild(nameDiv);
          if (svgNode) item.appendChild(svgNode);
          item.appendChild(bottom);
          sheet.appendChild(item);
        });

        document.body.classList.add('printing-labels');
        setTimeout(() => {
          window.print();
          setTimeout(() => document.body.classList.remove('printing-labels'), 400);
        }, 80);
      }

      function loadSampleShift() {
        if (!requirePerm('scan:create')) return;
        const today = getTodayISO();
        const sampleSpecs = [
          { code: 'HT101L', g1: 8, g2: 2, sc: 1, defect: 'Air Bubbles / Void' },
          { code: 'HT207',  g1: 6, g2: 1, sc: 0, defect: 'Mold Flash / Seam' },
          { code: 'HT216',  g1: 5, g2: 1, sc: 1, defect: 'Incomplete Mold Fill' },
          { code: 'HT303',  g1: 4, g2: 0, sc: 0, defect: '' },
          { code: 'HT105J', g1: 3, g2: 1, sc: 0, defect: 'Surface Tear / Cut' },
          { code: 'RC901',  g1: 5, g2: 0, sc: 1, defect: 'Density / Hardness Off' }
        ];
        const mmyydd = isoToMMYYDD(today);
        const nowTime = new Date().toTimeString().slice(0, 8);
        const batchCtx = getActiveBatchContext();
        let added = 0;

        sampleSpecs.forEach(spec => {
          const m = findModel(spec.code);
          if (!m) return;
          const seqKey = m.code + '_' + mmyydd;
          let seq = state.sequences[seqKey] || 0;
          [['G1', spec.g1], ['G2', spec.g2], ['SC', spec.sc]].forEach(([grade, count]) => {
            for (let i = 0; i < count; i++) {
              seq += 1;
              const barcode = m.code + '-' + mmyydd + '-' + grade + '-' + String(seq).padStart(4, '0');
              state.pieces.unshift({
                barcode: barcode,
                modelCode: m.code,
                material: m.material,
                nameEn: m.nameEn,
                nameAr: m.nameAr,
                grade: grade,
                prodDate: today,
                qcDate: today,
                qcTime: nowTime,
                status: 'SCANNED',
                seq: seq,
                defectReason: grade === 'G1' ? '' : spec.defect,
                notes: 'Sample shift record',
                inspector: state.inspectorName,
                productionNumber: batchCtx.productionNumber,
                rawMaterials: batchCtx.rawMaterials,
                createdAt: new Date().toISOString()
              });
              added += 1;
            }
          });
          state.sequences[seqKey] = seq;
        });

        saveState();
        renderAll();
        showToast('Loaded ' + added + ' sample shift scans across 6 models.', 'info');
      }

      // =====================================================================
      // 6. RENDERING FUNCTIONS
      // =====================================================================
      function renderModelDropdown() {
        const search = (document.getElementById('gen-model-search').value || '').trim().toLowerCase();
        const select = document.getElementById('gen-model-select');
        const prev = select.value;

        const filtered = state.models.filter(m => {
          if (ui.genMaterial !== 'ALL' && m.material !== ui.genMaterial) return false;
          if (!search) return true;
          return m.code.toLowerCase().includes(search) ||
                 m.nameEn.toLowerCase().includes(search) ||
                 (m.nameAr && m.nameAr.toLowerCase().includes(search));
        });

        if (filtered.length === 0) {
          select.innerHTML = '<option value="">No matching models found</option>';
        } else {
          select.innerHTML = filtered.map(m =>
            '<option value="' + escapeHtml(m.code) + '">' + escapeHtml(m.code) + ' — ' + escapeHtml(m.nameEn) + (m.nameAr ? ' (' + escapeHtml(m.nameAr) + ')' : '') + '</option>'
          ).join('');
          if (filtered.some(m => m.code === prev)) {
            select.value = prev;
          }
        }
        renderSelectedModelInfo();
      }

      function renderSelectedModelInfo() {
        const m = findModel(document.getElementById('gen-model-select').value);
        const box = document.getElementById('gen-model-info');
        if (!m) {
          box.classList.add('hidden');
          return;
        }
        box.classList.remove('hidden');
        document.getElementById('gen-info-code').textContent = m.code;
        document.getElementById('gen-info-en').textContent = m.nameEn;
        document.getElementById('gen-info-ar').textContent = m.nameAr || '';
        const matEl = document.getElementById('gen-info-mat');
        matEl.textContent = m.material;
        matEl.className = 'px-2 py-0.5 rounded-full text-[11px] font-semibold border ' + (MAT_BADGE[m.material] || MAT_BADGE['Foam']);
      }

      function buildRawMaterialsSectionNode(piece) {
        const mats = Array.isArray(piece.rawMaterials) ? piece.rawMaterials : [];
        const wrap = document.createElement('div');
        wrap.className = 'mt-2.5 pt-2.5 border-t border-slate-200/70';

        const heading = document.createElement('div');
        heading.className = 'flex items-center justify-between gap-2 mb-1.5';
        const lbl = document.createElement('span');
        lbl.className = 'text-[10px] uppercase font-bold tracking-wider text-slate-500';
        lbl.textContent = 'Materials Used in This Piece';
        heading.appendChild(lbl);
        if (piece.productionNumber) {
          const pnBtn = document.createElement('button');
          pnBtn.type = 'button';
          pnBtn.dataset.openBatch = piece.productionNumber;
          pnBtn.title = 'Open Production Order & all related pieces';
          pnBtn.className = 'px-2 py-0.5 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-mono text-[10px] font-bold underline decoration-dotted cursor-pointer transition';
          pnBtn.textContent = 'Prod #: ' + piece.productionNumber;
          heading.appendChild(pnBtn);
        }
        wrap.appendChild(heading);

        if (mats.length === 0) {
          const empty = document.createElement('p');
          empty.className = 'text-[11px] text-slate-500 italic';
          empty.textContent = piece.productionNumber
            ? 'No raw materials configured for batch ' + piece.productionNumber + '.'
            : 'No production batch materials linked to this piece.';
          wrap.appendChild(empty);
          return wrap;
        }

        const list = document.createElement('div');
        list.className = 'flex flex-wrap gap-1.5';
        mats.forEach(m => {
          const pill = document.createElement('span');
          const cls = MAT_BADGE[m.category] || MAT_BADGE['Both'];
          pill.className = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-semibold ' + cls;
          let txt = (m.name || m.code || 'Material');
          if (m.code && m.name) txt = m.code + ' — ' + m.name;
          if (m.lotNumber) txt += ' (Lot: ' + m.lotNumber + ')';
          if (m.ratio) txt += ' [' + m.ratio + ']';
          pill.textContent = txt;
          list.appendChild(pill);
        });
        wrap.appendChild(list);
        return wrap;
      }

      function renderBatchPreview() {
        const grid = document.getElementById('batch-preview-grid');
        const batchPieces = ui.currentBatchBarcodes
          .map(bc => state.pieces.find(p => p.barcode === bc))
          .filter(Boolean);

        document.getElementById('batch-count').textContent = batchPieces.length;
        document.getElementById('btn-print-batch').disabled = batchPieces.length === 0;
        const printAllPieceBtn = document.getElementById('btn-print-all-piece-queue');
        if (printAllPieceBtn) printAllPieceBtn.disabled = batchPieces.length === 0;
        document.getElementById('btn-scan-all-batch').disabled = batchPieces.filter(p => p.status !== 'SCANNED').length === 0;

        grid.replaceChildren();
        if (batchPieces.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'col-span-full rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500';
          empty.textContent = 'Select a model, QC grade, and production date above, then click Generate Unique Barcodes to create scannable Code 128 piece labels.';
          grid.appendChild(empty);
          return;
        }

        // Barcode label cards intentionally omit production date, full grade wording, and material data
        batchPieces.forEach(p => {
          const g = GRADE_META[p.grade] || GRADE_META.G1;
          const isScanned = p.status === 'SCANNED';

          const card = document.createElement('div');
          card.className = 'barcode-label-card rounded-xl p-3 shadow-xs flex flex-col gap-1.5';

          const top = document.createElement('div');
          top.className = 'flex items-center justify-between gap-1';
          const codeSpan = document.createElement('span');
          codeSpan.className = 'font-mono text-xs font-extrabold';
          codeSpan.textContent = p.modelCode;
          const gradeSpan = document.createElement('span');
          gradeSpan.className = g.labelClass + ' px-1.5 py-0.5 rounded text-[10px] font-bold uppercase';
          gradeSpan.textContent = g.code;
          top.appendChild(codeSpan);
          top.appendChild(gradeSpan);

          const nameDiv = document.createElement('div');
          nameDiv.className = 'text-xs font-semibold truncate text-right';
          if (p.nameAr) nameDiv.setAttribute('dir', 'rtl');
          nameDiv.textContent = p.nameAr || p.nameEn;

          const svgWrap = document.createElement('div');
          svgWrap.className = 'my-0.5';
          const svgNode = createCode128SVGNode(p.barcode, 44);
          if (svgNode) svgWrap.appendChild(svgNode);

          const bcRow = document.createElement('div');
          bcRow.className = 'text-center text-[10px] font-mono font-bold';
          bcRow.textContent = p.barcode;

          const actions = document.createElement('div');
          actions.className = 'pt-1.5 mt-0.5 border-t border-slate-200 flex items-center justify-between gap-1.5 no-print';
          if (isScanned) {
            const scannedSpan = document.createElement('span');
            scannedSpan.className = 'text-[10px] font-bold text-emerald-700 flex items-center gap-1';
            scannedSpan.textContent = '✓ Scanned (' + (p.qcDate || '') + ')';
            actions.appendChild(scannedSpan);
          } else {
            const simBtn = document.createElement('button');
            simBtn.type = 'button';
            simBtn.dataset.simScan = p.barcode;
            simBtn.className = 'px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 !text-white text-[10px] font-semibold transition';
            simBtn.textContent = 'Simulate Scan';
            actions.appendChild(simBtn);
          }

          const printBtn = document.createElement('button');
          printBtn.type = 'button';
          printBtn.dataset.printOne = p.barcode;
          printBtn.className = 'px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-[10px] font-semibold transition';
          printBtn.textContent = 'Print';
          actions.appendChild(printBtn);

          card.appendChild(top);
          card.appendChild(nameDiv);
          card.appendChild(svgWrap);
          card.appendChild(bcRow);
          card.appendChild(actions);
          grid.appendChild(card);
        });
      }

      function renderLastScanBanner(kind, piece) {
        const box = document.getElementById('last-scan-result');
        box.classList.remove('hidden');
        if (kind === 'undone') {
          const g = GRADE_META[piece.grade] || GRADE_META.G1;
          box.className = 'rounded-xl border-2 border-amber-400 bg-amber-50 p-4 text-xs text-amber-900';
          box.replaceChildren();

          const topRow = document.createElement('div');
          topRow.className = 'flex flex-wrap items-center justify-between gap-2 mb-1.5';

          const left = document.createElement('div');
          left.className = 'flex items-center gap-2';
          const badge = document.createElement('span');
          badge.className = 'px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold uppercase';
          badge.textContent = 'UNDONE';
          const bcSpan = document.createElement('span');
          bcSpan.className = 'font-mono font-bold text-slate-900 text-sm line-through';
          bcSpan.textContent = piece.barcode || '';
          left.appendChild(badge);
          left.appendChild(bcSpan);

          const gradeSpan = document.createElement('span');
          gradeSpan.className = 'px-2 py-0.5 rounded-md border text-[11px] font-bold ' + g.badgeClass;
          gradeSpan.textContent = g.label + ' (' + g.code + ')';

          topRow.appendChild(left);
          topRow.appendChild(gradeSpan);

          const detail = document.createElement('p');
          detail.className = 'text-amber-800 font-medium';
          detail.textContent = 'Removed last scanned record for ' + (piece.modelCode || '') + (piece.nameEn ? ' — ' + piece.nameEn : '') + '.';

          box.appendChild(topRow);
          box.appendChild(detail);
          return;
        }
        if (kind === 'invalid') {
          box.className = 'rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800';
          box.replaceChildren();
          const title = document.createElement('div');
          title.className = 'font-bold';
          title.textContent = 'Unrecognized Barcode: ';
          const mono = document.createElement('span');
          mono.className = 'font-mono';
          mono.textContent = piece.barcode || '';
          title.appendChild(mono);
          const hint = document.createElement('p');
          hint.className = 'mt-1';
          hint.textContent = piece.errorMsg || 'Expected format: MODEL-MMYYDD-G1|G2|SC-SEQ, CMD-MODEL-G1|G2|SC, or CMD-UNDO.';
          box.appendChild(title);
          box.appendChild(hint);
          return;
        }
        const g = GRADE_META[piece.grade] || GRADE_META.G1;
        const headerBadge = kind === 'recorded'
          ? '<span class="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">RECORDED</span>'
          : (kind === 'duplicate'
            ? '<span class="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold">ALREADY SCANNED</span>'
            : '<span class="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">TRACEABILITY LOOKUP</span>');

        box.className = 'rounded-xl border p-4 text-xs ' + (kind === 'duplicate' ? 'border-amber-200 bg-amber-50' : 'border-emerald-200 bg-emerald-50');
        box.innerHTML =
          '<div class="flex flex-wrap items-center justify-between gap-2 mb-2">' +
            '<div class="flex items-center gap-2">' + headerBadge + '<span class="font-mono font-bold text-slate-900 text-sm">' + escapeHtml(piece.barcode) + '</span></div>' +
            '<span class="px-2 py-0.5 rounded-md border text-[11px] font-bold ' + g.badgeClass + '">' + g.label + ' (' + g.code + ')</span>' +
          '</div>' +
          '<div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-slate-700">' +
            '<div><span class="block text-[10px] uppercase text-slate-500 font-semibold">Model</span><strong class="text-slate-900">' + escapeHtml(piece.modelCode) + '</strong> — ' + escapeHtml(piece.nameEn) + '</div>' +
            '<div><span class="block text-[10px] uppercase text-slate-500 font-semibold">Production #</span>' +
              (piece.productionNumber
                ? '<button type="button" data-open-batch="' + escapeHtml(piece.productionNumber) + '" class="font-mono font-bold text-blue-700 hover:underline decoration-dotted">' + escapeHtml(piece.productionNumber) + '</button>'
                : '<strong class="text-slate-900 font-mono">—</strong>') +
            '</div>' +
            '<div><span class="block text-[10px] uppercase text-slate-500 font-semibold">Line Material</span><strong class="text-slate-900">' + escapeHtml(piece.material) + '</strong></div>' +
            '<div><span class="block text-[10px] uppercase text-slate-500 font-semibold">Production Date</span><strong class="text-slate-900 font-mono">' + escapeHtml(piece.prodDate) + '</strong></div>' +
            '<div><span class="block text-[10px] uppercase text-slate-500 font-semibold">QC Inspect Date</span><strong class="text-slate-900 font-mono">' + (piece.qcDate ? escapeHtml(piece.qcDate + (piece.qcTime ? ' ' + piece.qcTime : '')) : 'Not scanned yet') + '</strong></div>' +
          '</div>' +
          (piece.defectReason ? '<div class="mt-2 pt-2 border-t border-slate-200/70 text-[11px]"><strong>Defect:</strong> ' + escapeHtml(piece.defectReason) + (piece.notes ? ' — ' + escapeHtml(piece.notes) : '') + '</div>' : '');
        if ((piece.grade === 'G2' || piece.grade === 'SC') && can('scan:create')) {
          const defActionRow = document.createElement('div');
          defActionRow.className = 'mt-2 flex items-center justify-between gap-2';
          const hint = document.createElement('span');
          hint.className = 'text-[11px] font-medium text-slate-600';
          hint.textContent = piece.defectReason ? 'Defect reason recorded.' : 'No defect reason added yet for this ' + piece.grade + ' piece.';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.dataset.editDefect = piece.barcode;
          btn.className = 'px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold transition shrink-0';
          btn.textContent = piece.defectReason ? 'Edit Defect Reason' : '+ Add Defect Reason';
          defActionRow.appendChild(hint);
          defActionRow.appendChild(btn);
          box.appendChild(defActionRow);
        }
        box.appendChild(buildRawMaterialsSectionNode(piece));
      }

      function renderWorkstationKPIsAndFeed() {
        const today = getTodayISO();
        const todayScanned = state.pieces.filter(p => p.status === 'SCANNED' && p.qcDate === today);
        const pending = state.pieces.filter(p => p.status === 'PRINTED').length;
        const g1 = todayScanned.filter(p => p.grade === 'G1').length;
        const g2 = todayScanned.filter(p => p.grade === 'G2').length;
        const sc = todayScanned.filter(p => p.grade === 'SC').length;
        const total = todayScanned.length;
        const yieldPct = total > 0 ? Math.round((g1 / total) * 100) : 0;
        const g2Pct = total > 0 ? Math.round((g2 / total) * 100) : 0;
        const scPct = total > 0 ? Math.round((sc / total) * 100) : 0;

        document.getElementById('kpi-today-total').textContent = total;
        document.getElementById('kpi-today-g1').textContent = g1;
        document.getElementById('kpi-today-yield').textContent = yieldPct + '%';
        document.getElementById('kpi-today-g2').textContent = g2;
        const g2PctEl = document.getElementById('kpi-today-g2-pct');
        if (g2PctEl) g2PctEl.textContent = g2Pct + '%';
        document.getElementById('kpi-today-sc').textContent = sc;
        const scPctEl = document.getElementById('kpi-today-sc-pct');
        if (scPctEl) scPctEl.textContent = scPct + '%';
        document.getElementById('kpi-today-pending').textContent = pending;

        const tbody = document.getElementById('recent-scans-tbody');
        const scannedAll = state.pieces.filter(p => p.status === 'SCANNED').slice(0, 30);
        ui.visibleIds.recentScans = scannedAll.map(p => p.barcode);
        if (scannedAll.length === 0) {
          ui.selections.recentScans.clear();
          tbody.innerHTML = '<tr><td colspan="6" class="px-4 py-8 text-center text-slate-500">No pieces scanned yet. Generate a barcode on the left and click <strong>Simulate Scan</strong> or scan with your USB barcode reader.</td></tr>';
          syncSelectionUI('recentScans');
          return;
        }
        tbody.innerHTML = scannedAll.map(p => {
          const g = GRADE_META[p.grade] || GRADE_META.G1;
          const checked = ui.selections.recentScans.has(p.barcode) ? ' checked' : '';
          return '<tr class="hover:bg-slate-50">' +
            '<td class="w-9 px-3 py-2.5"><input type="checkbox" data-select-group="recentScans" data-select-id="' + escapeHtml(p.barcode) + '"' + checked + ' class="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"></td>' +
            '<td class="px-4 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">' +
              '<button type="button" data-trace-bc="' + escapeHtml(p.barcode) + '" class="hover:text-blue-600 underline decoration-dotted">' + escapeHtml(p.barcode) + '</button>' +
            '</td>' +
            '<td class="px-3 py-2.5"><div class="font-semibold text-slate-800">' + escapeHtml(p.modelCode) + '</div><div class="text-[11px] text-slate-500 truncate max-w-[160px]">' + escapeHtml(p.nameEn) + '</div></td>' +
            '<td class="px-3 py-2.5 whitespace-nowrap">' +
              '<span class="px-2 py-0.5 rounded-full border text-[10px] font-bold ' + g.badgeClass + '">' + g.code + ' • ' + g.label + '</span>' +
              ((p.grade === 'G2' || p.grade === 'SC') && p.defectReason ? '<div class="text-[10px] text-slate-500 mt-0.5 truncate max-w-[140px]" title="' + escapeHtml(p.defectReason) + '">' + escapeHtml(p.defectReason) + '</div>' : '') +
            '</td>' +
            '<td class="px-3 py-2.5 whitespace-nowrap font-mono text-[11px] text-slate-600"><div>P: ' + escapeHtml(p.prodDate) + '</div><div>Q: ' + escapeHtml(p.qcDate || '—') + '</div></td>' +
            '<td class="px-3 py-2.5 text-right whitespace-nowrap space-x-1">' +
              ((p.grade === 'G2' || p.grade === 'SC') && can('scan:create')
                ? '<button type="button" data-edit-defect="' + escapeHtml(p.barcode) + '" class="px-2 py-0.5 rounded border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-semibold" title="Select or type defect reason">' + (p.defectReason ? 'Edit Reason' : '+ Reason') + '</button>'
                : '') +
              (can('scan:delete')
                ? '<button type="button" data-del-piece="' + escapeHtml(p.barcode) + '" class="text-slate-400 hover:text-rose-600 p-1 rounded" title="Delete scan record"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>'
                : '') +
            '</td>' +
          '</tr>';
        }).join('');
        syncSelectionUI('recentScans');
      }

      function renderLookupResult(rawCode) {
        const box = document.getElementById('lookup-result-card');
        const code = String(rawCode || '').trim().toUpperCase();
        if (!code) {
          box.classList.add('hidden');
          return;
        }
        box.classList.remove('hidden');
        const found = state.pieces.find(p => p.barcode === code);
        const parsed = parseBarcodeString(code);

        if (!found && !parsed) {
          box.innerHTML = '<div class="text-rose-700 font-semibold text-xs">No piece found matching <span class="font-mono">' + escapeHtml(code) + '</span>, and it does not match the Inspecto barcode pattern (MODEL-MMYYDD-G1|G2|SC-SEQ).</div>';
          return;
        }

        const p = found || (function () {
          const m = findModel(parsed.modelCode);
          return {
            barcode: parsed.barcode,
            modelCode: parsed.modelCode,
            material: m ? m.material : 'Unknown',
            nameEn: m ? m.nameEn : 'Unregistered Model',
            nameAr: m ? m.nameAr : '',
            grade: parsed.grade,
            prodDate: parsed.prodDate,
            qcDate: null,
            qcTime: null,
            status: 'DECODED_ONLY',
            seq: parsed.seq,
            defectReason: '',
            notes: 'Decoded directly from barcode string (not recorded in local browser DB).',
            inspector: '—',
            productionNumber: '',
            rawMaterials: []
          };
        })();

        const g = GRADE_META[p.grade] || GRADE_META.G1;
        const linkedBatch = p.productionNumber
          ? state.batches.find(b => b.productionNumber.toUpperCase() === p.productionNumber.toUpperCase())
          : null;
        box.innerHTML =
          '<div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">' +
            '<div id="lookup-details-col" class="lg:col-span-8 space-y-3">' +
              '<div class="flex flex-wrap items-center gap-2">' +
                '<span class="font-mono text-base font-extrabold text-slate-900">' + escapeHtml(p.barcode) + '</span>' +
                '<span class="px-2.5 py-0.5 rounded-full border text-xs font-bold ' + g.badgeClass + '">' + g.label + ' (' + g.code + ' • ' + g.ar + ')</span>' +
                '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ' + (p.status === 'SCANNED' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700') + '">' + escapeHtml(p.status) + '</span>' +
                (p.productionNumber ? '<button type="button" data-open-batch="' + escapeHtml(p.productionNumber) + '" class="px-2 py-0.5 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-mono text-[11px] font-bold underline decoration-dotted transition" title="Open Production Order & all related pieces">Prod #: ' + escapeHtml(p.productionNumber) + (linkedBatch && linkedBatch.isArchived ? ' (Archived)' : '') + '</button>' : '') +
              '</div>' +
              '<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">' +
                '<div class="bg-white rounded-xl border border-slate-200 p-3"><span class="block text-[10px] uppercase font-semibold text-slate-500">Model Number</span><p class="font-mono font-bold text-sm text-blue-700 mt-0.5">' + escapeHtml(p.modelCode) + '</p><p class="text-slate-600 mt-0.5">' + escapeHtml(p.nameEn) + '</p>' + (p.nameAr ? '<p class="text-slate-500" dir="rtl">' + escapeHtml(p.nameAr) + '</p>' : '') + '</div>' +
                '<div class="bg-white rounded-xl border border-slate-200 p-3"><span class="block text-[10px] uppercase font-semibold text-slate-500">Production Order</span>' +
                  (p.productionNumber
                    ? '<button type="button" data-open-batch="' + escapeHtml(p.productionNumber) + '" class="font-mono font-bold text-sm text-blue-700 hover:underline decoration-dotted mt-0.5 text-left">' + escapeHtml(p.productionNumber) + '</button>'
                    : '<p class="font-mono font-bold text-sm text-slate-900 mt-0.5">Unassigned</p>') +
                  '<p class="text-slate-500 mt-0.5">' + escapeHtml(p.material) + (linkedBatch && linkedBatch.isArchived ? ' • Archived' : '') + '</p>' +
                  (linkedBatch && linkedBatch.notes ? '<p class="text-[11px] text-slate-600 mt-1 truncate" title="' + escapeHtml(linkedBatch.notes) + '">Note: ' + escapeHtml(linkedBatch.notes) + '</p>' : '') +
                '</div>' +
                '<div class="bg-white rounded-xl border border-slate-200 p-3"><span class="block text-[10px] uppercase font-semibold text-slate-500">Day of Production</span><p class="font-mono font-bold text-sm text-slate-900 mt-0.5">' + escapeHtml(p.prodDate) + '</p><p class="text-slate-500 mt-0.5">Piece #' + String(p.seq).padStart(4, '0') + '</p></div>' +
                '<div class="bg-white rounded-xl border border-slate-200 p-3"><span class="block text-[10px] uppercase font-semibold text-slate-500">Day of QC Inspect</span><p class="font-mono font-bold text-sm text-slate-900 mt-0.5">' + (p.qcDate ? escapeHtml(p.qcDate) : 'Not Scanned Yet') + '</p><p class="text-slate-500 mt-0.5">' + (p.qcTime ? 'Time: ' + escapeHtml(p.qcTime) + ' • ' : '') + escapeHtml(p.inspector || '—') + '</p></div>' +
              '</div>' +
              (p.defectReason || p.notes
                ? '<div class="text-xs text-slate-700 bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2"><div><strong>Defect / Notes:</strong> ' + escapeHtml([p.defectReason, p.notes].filter(Boolean).join(' — ')) + '</div>' + (found && can('scan:create') && (p.grade === 'G2' || p.grade === 'SC') ? '<button type="button" data-edit-defect="' + escapeHtml(p.barcode) + '" class="px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold">Edit Reason</button>' : '') + '</div>'
                : (found && can('scan:create') && (p.grade === 'G2' || p.grade === 'SC') ? '<div class="text-xs text-slate-700 bg-white rounded-xl border border-amber-200 p-3 flex flex-wrap items-center justify-between gap-2"><span>No defect reason recorded yet for this ' + escapeHtml(p.grade) + ' piece.</span><button type="button" data-edit-defect="' + escapeHtml(p.barcode) + '" class="px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold">+ Add Defect Reason</button></div>' : '')) +
            '</div>' +
            '<div class="lg:col-span-4">' +
              '<div class="barcode-label-card rounded-xl p-3.5 shadow-xs space-y-1.5">' +
                '<div class="flex items-center justify-between text-xs font-bold"><span>' + escapeHtml(p.modelCode) + '</span><span class="' + g.labelClass + ' px-1.5 py-0.5 rounded text-[10px]">' + g.code + '</span></div>' +
                '<div class="text-xs font-semibold truncate text-right" dir="' + (p.nameAr ? 'rtl' : 'ltr') + '">' + escapeHtml(p.nameAr || p.nameEn) + '</div>' +
                generateCode128SVG(p.barcode, 50) +
                '<div class="text-center font-mono text-[11px] font-bold">' + escapeHtml(p.barcode) + '</div>' +
                '<div class="pt-2 flex justify-center gap-2 no-print">' +
                  (found ? '<button type="button" data-print-one="' + escapeHtml(p.barcode) + '" class="px-3 py-1 rounded-lg bg-slate-900 !text-white text-[11px] font-semibold">Re-Print Label</button>' : '') +
                  (found && can('scan:create') && p.status !== 'SCANNED' ? '<button type="button" data-sim-scan="' + escapeHtml(p.barcode) + '" class="px-3 py-1 rounded-lg bg-emerald-600 !text-white text-[11px] font-semibold">Record QC Scan</button>' : '') +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>';
        const detailsCol = document.getElementById('lookup-details-col');
        if (detailsCol) {
          const matsCard = document.createElement('div');
          matsCard.className = 'bg-white rounded-xl border border-slate-200 p-3';
          const matsSection = buildRawMaterialsSectionNode(p);
          matsSection.className = '';
          matsCard.appendChild(matsSection);
          detailsCol.appendChild(matsCard);
        }
      }

      function renderRegistryTable() {
        const search = (document.getElementById('registry-search').value || '').trim().toLowerCase();
        const gradeF = document.getElementById('registry-grade-filter').value;
        const statusF = document.getElementById('registry-status-filter').value;

        const list = state.pieces.filter(p => {
          if (gradeF !== 'ALL' && p.grade !== gradeF) return false;
          if (statusF !== 'ALL' && p.status !== statusF) return false;
          if (!search) return true;
          return p.barcode.toLowerCase().includes(search) ||
                 p.modelCode.toLowerCase().includes(search) ||
                 (p.nameEn && p.nameEn.toLowerCase().includes(search));
        });

        document.getElementById('registry-count').textContent = list.length;
        const tbody = document.getElementById('registry-tbody');
        const visibleList = list.slice(0, 150);
        ui.visibleIds.registry = visibleList.map(p => p.barcode);
        if (visibleList.length === 0) {
          tbody.innerHTML = '<tr><td colspan="10" class="px-4 py-8 text-center text-slate-500">No piece records match the current filters.</td></tr>';
          syncSelectionUI('registry');
          return;
        }
        tbody.innerHTML = visibleList.map(p => {
          const g = GRADE_META[p.grade] || GRADE_META.G1;
          const mCls = MAT_BADGE[p.material] || MAT_BADGE['Foam'];
          const checked = ui.selections.registry.has(p.barcode) ? ' checked' : '';
          return '<tr class="hover:bg-slate-50">' +
            '<td class="w-9 px-3 py-2.5"><input type="checkbox" data-select-group="registry" data-select-id="' + escapeHtml(p.barcode) + '"' + checked + ' class="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"></td>' +
            '<td class="px-4 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">' +
              '<button type="button" data-trace-bc="' + escapeHtml(p.barcode) + '" class="hover:text-blue-600 underline decoration-dotted">' + escapeHtml(p.barcode) + '</button>' +
            '</td>' +
            '<td class="px-3 py-2.5"><span class="font-bold text-slate-800">' + escapeHtml(p.modelCode) + '</span> <span class="text-slate-500">— ' + escapeHtml(p.nameEn) + '</span></td>' +
            '<td class="px-3 py-2.5 font-mono text-[11px] text-slate-700 whitespace-nowrap">' +
              (p.productionNumber
                ? '<button type="button" data-open-batch="' + escapeHtml(p.productionNumber) + '" class="font-bold text-blue-700 hover:underline decoration-dotted" title="View Production Order & all pieces">' + escapeHtml(p.productionNumber) + '</button>'
                : '<span class="text-slate-400">—</span>') +
            '</td>' +
            '<td class="px-3 py-2.5 whitespace-nowrap"><span class="px-2 py-0.5 rounded-full border text-[10px] font-semibold ' + mCls + '">' + escapeHtml(p.material) + '</span></td>' +
            '<td class="px-3 py-2.5 whitespace-nowrap"><span class="px-2 py-0.5 rounded-full border text-[10px] font-bold ' + g.badgeClass + '">' + g.code + ' • ' + g.label + '</span></td>' +
            '<td class="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">' + escapeHtml(p.prodDate) + '</td>' +
            '<td class="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">' + (p.qcDate ? escapeHtml(p.qcDate) : '<span class="text-slate-400">Pending</span>') + '</td>' +
            '<td class="px-3 py-2.5 whitespace-nowrap"><span class="px-2 py-0.5 rounded-md text-[10px] font-bold ' + (p.status === 'SCANNED' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600') + '">' + escapeHtml(p.status) + '</span></td>' +
            '<td class="px-3 py-2.5 text-right whitespace-nowrap space-x-1">' +
              ((p.grade === 'G2' || p.grade === 'SC') && can('scan:create') ? '<button type="button" data-edit-defect="' + escapeHtml(p.barcode) + '" class="px-2 py-1 rounded border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-semibold">' + (p.defectReason ? 'Reason' : '+ Reason') + '</button>' : '') +
              '<button type="button" data-print-one="' + escapeHtml(p.barcode) + '" class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[10px] font-semibold">Print</button>' +
              (p.status !== 'SCANNED' && can('scan:create') ? '<button type="button" data-sim-scan="' + escapeHtml(p.barcode) + '" class="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold">Scan</button>' : '') +
              (can('scan:delete') ? '<button type="button" data-del-piece="' + escapeHtml(p.barcode) + '" class="px-2 py-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-semibold">Delete</button>' : '') +
            '</td>' +
          '</tr>';
        }).join('');
        syncSelectionUI('registry');
      }

      function getFilteredReportData() {
        const dateType = document.getElementById('report-date-type').value;
        const dateVal = document.getElementById('report-date').value || getTodayISO();
        const matVal = document.getElementById('report-material').value;

        const scanned = state.pieces.filter(p => {
          if (p.status !== 'SCANNED') return false;
          if (matVal !== 'ALL' && p.material !== matVal) return false;
          if (!ui.reportAllDates) {
            const targetDate = dateType === 'prodDate' ? p.prodDate : p.qcDate;
            if (targetDate !== dateVal) return false;
          }
          return true;
        });

        const byModelMap = {};
        scanned.forEach(p => {
          if (!byModelMap[p.modelCode]) {
            byModelMap[p.modelCode] = {
              code: p.modelCode,
              nameEn: p.nameEn,
              nameAr: p.nameAr,
              material: p.material,
              G1: 0, G2: 0, SC: 0, total: 0
            };
          }
          byModelMap[p.modelCode][p.grade] = (byModelMap[p.modelCode][p.grade] || 0) + 1;
          byModelMap[p.modelCode].total += 1;
        });

        const rows = Object.values(byModelMap).sort((a, b) => b.total - a.total || a.code.localeCompare(b.code));
        return { scanned, rows, dateVal, dateType };
      }

      function renderReport() {
        const { scanned, rows, dateVal } = getFilteredReportData();
        const total = scanned.length;
        const g1 = scanned.filter(p => p.grade === 'G1').length;
        const g2 = scanned.filter(p => p.grade === 'G2').length;
        const sc = scanned.filter(p => p.grade === 'SC').length;
        const pct = (n) => total > 0 ? ((n / total) * 100).toFixed(1) + '%' : '0%';

        document.getElementById('rep-total').textContent = total;
        document.getElementById('rep-g1').textContent = g1;
        document.getElementById('rep-g1-pct').textContent = pct(g1) + ' yield';
        document.getElementById('rep-g2').textContent = g2;
        document.getElementById('rep-g2-pct').textContent = pct(g2) + ' of total';
        document.getElementById('rep-sc').textContent = sc;
        document.getElementById('rep-sc-pct').textContent = pct(sc) + ' scrap rate';
        document.getElementById('rep-models').textContent = rows.length;
        document.getElementById('rep-date-label').textContent = ui.reportAllDates ? 'All Dates' : dateVal;
        document.getElementById('rep-summary-badge').textContent = rows.length + ' model(s) • ' + total + ' piece(s)';

        const tbody = document.getElementById('report-tbody');
        const tfoot = document.getElementById('report-tfoot');

        if (rows.length === 0) {
          tbody.innerHTML = '<tr><td colspan="8" class="px-4 py-10 text-center text-slate-500">No scanned pieces for this date/filter. Switch to <strong>Print &amp; Scan</strong> to scan pieces or click <strong>Load Sample Shift</strong>.</td></tr>';
          tfoot.innerHTML = '';
        } else {
          tbody.innerHTML = rows.map(r => {
            const yPct = r.total > 0 ? ((r.G1 / r.total) * 100).toFixed(1) + '%' : '0%';
            const mCls = MAT_BADGE[r.material] || MAT_BADGE['Foam'];
            return '<tr class="hover:bg-slate-50">' +
              '<td class="px-4 py-2.5 font-mono font-bold text-slate-900">' + escapeHtml(r.code) + '</td>' +
              '<td class="px-3 py-2.5"><div class="font-medium text-slate-800">' + escapeHtml(r.nameEn) + '</div>' + (r.nameAr ? '<div class="text-[11px] text-slate-500" dir="rtl">' + escapeHtml(r.nameAr) + '</div>' : '') + '</td>' +
              '<td class="px-3 py-2.5 whitespace-nowrap"><span class="px-2 py-0.5 rounded-full border text-[10px] font-semibold ' + mCls + '">' + escapeHtml(r.material) + '</span></td>' +
              '<td class="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">' + r.G1 + '</td>' +
              '<td class="px-3 py-2.5 text-right font-mono font-bold text-amber-700">' + r.G2 + '</td>' +
              '<td class="px-3 py-2.5 text-right font-mono font-bold text-rose-700">' + r.SC + '</td>' +
              '<td class="px-3 py-2.5 text-right font-mono font-extrabold text-slate-900">' + r.total + '</td>' +
              '<td class="px-4 py-2.5 text-right font-mono font-semibold text-slate-700">' + yPct + '</td>' +
            '</tr>';
          }).join('');

          tfoot.innerHTML = '<tr>' +
            '<td colspan="3" class="px-4 py-3 text-xs uppercase tracking-wide">Total Shift Summary</td>' +
            '<td class="px-3 py-3 text-right font-mono text-emerald-700">' + g1 + '</td>' +
            '<td class="px-3 py-3 text-right font-mono text-amber-700">' + g2 + '</td>' +
            '<td class="px-3 py-3 text-right font-mono text-rose-700">' + sc + '</td>' +
            '<td class="px-3 py-3 text-right font-mono">' + total + '</td>' +
            '<td class="px-4 py-3 text-right font-mono">' + pct(g1) + '</td>' +
          '</tr>';
        }

        renderReportCharts(rows, g1, g2, sc);
      }

      function renderReportCharts(rows, g1, g2, sc) {
        if (typeof Chart === 'undefined') return;
        const isDark = document.documentElement.classList.contains('dark');
        const textColor = isDark ? '#cbd5e1' : '#334155';
        const gridColor = isDark ? '#1f2937' : '#e2e8f0';

        const ctxModel = document.getElementById('chart-by-model');
        if (modelChart) modelChart.destroy();
        const topRows = rows.slice(0, 15);
        modelChart = new Chart(ctxModel, {
          type: 'bar',
          data: {
            labels: topRows.length ? topRows.map(r => r.code) : ['No Data'],
            datasets: [
              { label: 'First Grade (G1)',  data: topRows.length ? topRows.map(r => r.G1) : [0], backgroundColor: '#10b981', borderRadius: 4 },
              { label: 'Second Grade (G2)', data: topRows.length ? topRows.map(r => r.G2) : [0], backgroundColor: '#f59e0b', borderRadius: 4 },
              { label: 'Scrap (SC)',        data: topRows.length ? topRows.map(r => r.SC) : [0], backgroundColor: '#f43f5e', borderRadius: 4 }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              x: { stacked: true, ticks: { color: textColor, font: { size: 11 } }, grid: { display: false } },
              y: { stacked: true, beginAtZero: true, ticks: { precision: 0, color: textColor }, grid: { color: gridColor } }
            },
            plugins: {
              legend: { position: 'bottom', labels: { color: textColor, boxWidth: 12, font: { size: 11 } } }
            }
          }
        });

        const ctxGrade = document.getElementById('chart-by-grade');
        if (gradeChart) gradeChart.destroy();
        const hasAny = (g1 + g2 + sc) > 0;
        gradeChart = new Chart(ctxGrade, {
          type: 'doughnut',
          data: {
            labels: hasAny ? ['First Grade (G1)', 'Second Grade (G2)', 'Scrap (SC)'] : ['No Scans Yet'],
            datasets: [{
              data: hasAny ? [g1, g2, sc] : [1],
              backgroundColor: hasAny ? ['#10b981', '#f59e0b', '#f43f5e'] : [isDark ? '#334155' : '#e2e8f0'],
              borderWidth: 0
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '62%',
            plugins: {
              legend: { position: 'bottom', labels: { color: textColor, boxWidth: 12, font: { size: 11 } } }
            }
          }
        });
      }

      function renderModelsTable() {
        const search = (document.getElementById('db-search').value || '').trim().toLowerCase();
        const filtered = state.models.filter(m => {
          if (ui.dbMaterial !== 'ALL' && m.material !== ui.dbMaterial) return false;
          if (!search) return true;
          return m.code.toLowerCase().includes(search) ||
                 m.nameEn.toLowerCase().includes(search) ||
                 (m.nameAr && m.nameAr.toLowerCase().includes(search));
        });

        document.getElementById('nav-models-count').textContent = state.models.length;
        const tbody = document.getElementById('models-tbody');
        ui.visibleIds.models = filtered.map(m => m.code);
        if (filtered.length === 0) {
          tbody.innerHTML = '<tr><td colspan="7" class="px-4 py-8 text-center text-slate-500">No models match your search.</td></tr>';
          syncSelectionUI('models');
          return;
        }
        const canManageModels = can('models:manage');
        tbody.innerHTML = filtered.map(m => {
          const mCls = MAT_BADGE[m.material] || MAT_BADGE['Foam'];
          const checked = ui.selections.models.has(m.code) ? ' checked' : '';
          const stdVal = m.stdBoxQty != null ? String(m.stdBoxQty) : '';
          return '<tr class="hover:bg-slate-50">' +
            '<td class="w-9 px-3 py-2.5"><input type="checkbox" data-select-group="models" data-select-id="' + escapeHtml(m.code) + '"' + checked + ' class="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"></td>' +
            '<td class="px-4 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">' + escapeHtml(m.code) + '</td>' +
            '<td class="px-3 py-2.5 whitespace-nowrap"><span class="px-2 py-0.5 rounded-full border text-[10px] font-semibold ' + mCls + '">' + escapeHtml(m.material) + '</span></td>' +
            '<td class="px-3 py-2.5 font-medium text-slate-800">' + escapeHtml(m.nameEn) + '</td>' +
            '<td class="px-3 py-2.5 text-right text-slate-700" dir="rtl">' + escapeHtml(m.nameAr || '') + '</td>' +
            '<td class="px-3 py-2.5 text-center whitespace-nowrap">' +
              '<input type="number" min="1" max="10000" data-std-box-model="' + escapeHtml(m.code) + '" value="' + escapeHtml(stdVal) + '"' + (canManageModels ? '' : ' disabled') + ' placeholder="—" title="Standard pieces per box" class="w-16 px-2 py-1 rounded-lg border border-slate-200 text-center font-mono text-xs font-bold disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-blue-500">' +
            '</td>' +
            '<td class="px-4 py-2.5 text-right whitespace-nowrap space-x-1">' +
              (can('workstation:view') ? '<button type="button" data-quick-print="' + escapeHtml(m.code) + '" class="px-2 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold">Print</button>' : '') +
              (canManageModels ? '<button type="button" data-edit-model="' + escapeHtml(m.code) + '" class="px-2 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold">Edit</button>' : '') +
              (canManageModels ? '<button type="button" data-del-model="' + escapeHtml(m.code) + '" class="px-2 py-1 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold">Delete</button>' : '') +
            '</td>' +
          '</tr>';
        }).join('');
        syncSelectionUI('models');
      }

      function exportReportCSV() {
        if (!requirePerm('reports:export')) return;
        const { scanned, rows, dateVal, dateType } = getFilteredReportData();
        if (backendOnline && window.InspectoAPI && rows.length > 0) {
          const matVal = document.getElementById('report-material').value;
          window.InspectoAPI.downloadExcel(ui.reportAllDates ? 'ALL' : dateVal, dateType, matVal)
            .then(() => showToast('Downloaded native Excel (.xlsx) report.', 'success'))
            .catch(err => showToast((err && err.message) || 'Excel export failed', 'error'));
          return;
        }
        if (rows.length === 0) {
          showToast('No scanned data to export for the selected date.', 'warning');
          return;
        }
        const suffix = ui.reportAllDates ? 'ALL' : dateVal;
        const sumG1 = rows.reduce((s, r) => s + r.G1, 0);
        const sumG2 = rows.reduce((s, r) => s + r.G2, 0);
        const sumSC = rows.reduce((s, r) => s + r.SC, 0);
        const sumTot = rows.reduce((s, r) => s + r.total, 0);
        const sumYield = sumTot > 0 ? Number(((sumG1 / sumTot) * 100).toFixed(1)) : 0;

        // Sheet 1: Daily Model Summary (real numbers, clean columns, total row)
        const summaryAoA = [
          ['Model Code', 'English Name', 'Arabic Name', 'Material', 'First Grade (G1)', 'Second Grade (G2)', 'Scrap (SC)', 'Total Scanned', 'G1 Yield %']
        ];
        rows.forEach(r => {
          const yPct = r.total > 0 ? Number(((r.G1 / r.total) * 100).toFixed(1)) : 0;
          summaryAoA.push([r.code, r.nameEn, r.nameAr || '', r.material, r.G1, r.G2, r.SC, r.total, yPct + '%']);
        });
        summaryAoA.push(['TOTAL', '', '', '', sumG1, sumG2, sumSC, sumTot, sumYield + '%']);

        // Sheet 2: Individual Scanned Pieces Log
        const piecesAoA = [
          ['Piece Barcode', 'Model Code', 'English Name', 'Arabic Name', 'Material', 'QC Grade', 'Production Date', 'QC Inspect Date', 'QC Time', 'Defect Reason', 'Inspector', 'Notes']
        ];
        scanned.forEach(p => {
          const g = GRADE_META[p.grade] || GRADE_META.G1;
          piecesAoA.push([
            p.barcode, p.modelCode, p.nameEn, p.nameAr || '', p.material,
            g.label + ' (' + g.code + ')', p.prodDate, p.qcDate || '', p.qcTime || '',
            p.defectReason || '', p.inspector || '', p.notes || ''
          ]);
        });

        if (typeof window.XLSX !== 'undefined') {
          const wb = window.XLSX.utils.book_new();
          const wsSummary = window.XLSX.utils.aoa_to_sheet(summaryAoA);
          wsSummary['!cols'] = [
            { wch: 13 }, { wch: 28 }, { wch: 28 }, { wch: 15 },
            { wch: 16 }, { wch: 17 }, { wch: 12 }, { wch: 14 }, { wch: 12 }
          ];
          window.XLSX.utils.book_append_sheet(wb, wsSummary, 'Daily Model Summary');

          const wsPieces = window.XLSX.utils.aoa_to_sheet(piecesAoA);
          wsPieces['!cols'] = [
            { wch: 24 }, { wch: 12 }, { wch: 26 }, { wch: 26 }, { wch: 14 },
            { wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 11 }, { wch: 24 }, { wch: 16 }, { wch: 22 }
          ];
          window.XLSX.utils.book_append_sheet(wb, wsPieces, 'Scanned Pieces Log');

          window.XLSX.writeFile(wb, 'Inspecto_QC_Report_' + suffix + '.xlsx');
          showToast('Exported Excel workbook (.xlsx) with Summary & Piece Log sheets.', 'success');
          return;
        }

        // Fallback if offline: Tab-separated UTF-8 with BOM (opens cleanly in separate Excel columns on all locales)
        const tsvLines = summaryAoA.map(row => row.map(v => String(v == null ? '' : v).replace(/\t|\r|\n/g, ' ')).join('\t'));
        const blob = new Blob(['\uFEFF' + tsvLines.join('\r\n')], { type: 'text/tab-separated-values;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Inspecto_QC_Report_' + suffix + '.xls';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast('Exported Excel spreadsheet report.', 'success');
      }

      function initDefaultControlSheetSelection() {
        if (ui.csSelectedCodes.size === 0 && state.models.length > 0) {
          state.models.slice(0, 12).forEach(m => ui.csSelectedCodes.add(m.code));
        }
      }

      function buildUndoBannerNode(positionLabel) {
        const wrap = document.createElement('div');
        wrap.className = 'cs-undo-banner flex flex-col sm:flex-row items-center justify-between gap-3';

        const left = document.createElement('div');
        left.className = 'text-center sm:text-left';
        const title = document.createElement('div');
        title.className = 'text-sm font-extrabold tracking-tight text-rose-800 flex items-center justify-center sm:justify-start gap-2';
        title.textContent = 'UNDO LAST MISTAKE — إلغاء آخر قطعة';
        const sub = document.createElement('p');
        sub.className = 'text-[11px] font-medium text-rose-700 mt-0.5';
        sub.textContent = 'Scan this red barcode to immediately delete the last recorded piece (' + positionLabel + ').';
        left.appendChild(title);
        left.appendChild(sub);

        const right = document.createElement('div');
        right.className = 'flex items-center gap-3 w-full sm:w-auto justify-center';

        const svgWrap = document.createElement('div');
        svgWrap.className = 'cs-undo-svg-wrap w-56 sm:w-64';
        const svgNode = createCode128SVGNode('CMD-UNDO', 42);
        if (svgNode) svgWrap.appendChild(svgNode);
        const codeLbl = document.createElement('div');
        codeLbl.className = 'text-center font-mono text-[11px] font-extrabold text-rose-900 mt-0.5';
        codeLbl.textContent = 'CMD-UNDO';
        svgWrap.appendChild(codeLbl);

        const testBtn = document.createElement('button');
        testBtn.type = 'button';
        testBtn.className = 'no-print px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition shrink-0';
        testBtn.textContent = 'Test Undo';
        testBtn.addEventListener('click', () => processScan('CMD-UNDO'));

        right.appendChild(svgWrap);
        right.appendChild(testBtn);

        wrap.appendChild(left);
        wrap.appendChild(right);
        return wrap;
      }

      function renderControlSheet() {
        initDefaultControlSheetSelection();

        const searchEl = document.getElementById('cs-search');
        const pickerEl = document.getElementById('cs-model-picker');
        const rowsEl = document.getElementById('cs-sheet-rows');
        const countEl = document.getElementById('cs-selected-count');
        const metaEl = document.getElementById('cs-sheet-meta');
        const undoTopEl = document.getElementById('cs-undo-top');
        const undoBottomEl = document.getElementById('cs-undo-bottom');
        if (!pickerEl || !rowsEl) return;

        const search = (searchEl ? searchEl.value : '').trim().toLowerCase();
        const filtered = state.models.filter(m => {
          if (ui.csMaterial !== 'ALL' && m.material !== ui.csMaterial) return false;
          if (!search) return true;
          return m.code.toLowerCase().includes(search) ||
                 m.nameEn.toLowerCase().includes(search) ||
                 (m.nameAr && m.nameAr.toLowerCase().includes(search));
        });

        // Picker Checkboxes
        pickerEl.replaceChildren();
        if (filtered.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'col-span-full py-4 text-center text-xs text-slate-500';
          empty.textContent = 'No models match the current filter.';
          pickerEl.appendChild(empty);
        } else {
          filtered.forEach(m => {
            const label = document.createElement('label');
            label.className = 'flex items-start gap-2 p-2 rounded-lg border border-slate-200 bg-white hover:bg-blue-50/50 cursor-pointer text-xs select-none';

            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = ui.csSelectedCodes.has(m.code);
            cb.className = 'mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500';
            cb.addEventListener('change', () => {
              if (cb.checked) ui.csSelectedCodes.add(m.code);
              else ui.csSelectedCodes.delete(m.code);
              renderControlSheet();
            });

            const txtWrap = document.createElement('div');
            txtWrap.className = 'min-w-0';
            const codeEl = document.createElement('div');
            codeEl.className = 'font-mono font-bold text-slate-900 truncate';
            codeEl.textContent = m.code;
            const nameEl = document.createElement('div');
            nameEl.className = 'text-[10px] text-slate-500 truncate';
            nameEl.textContent = m.nameEn;
            txtWrap.appendChild(codeEl);
            txtWrap.appendChild(nameEl);

            label.appendChild(cb);
            label.appendChild(txtWrap);
            pickerEl.appendChild(label);
          });
        }

        const selectedModels = state.models.filter(m => ui.csSelectedCodes.has(m.code));
        if (countEl) countEl.textContent = String(selectedModels.length);
        if (metaEl) metaEl.textContent = selectedModels.length + ' Model(s) • ' + getTodayISO();

        // Top & Bottom UNDO Banners
        if (undoTopEl) {
          undoTopEl.replaceChildren(buildUndoBannerNode('Top'));
        }
        if (undoBottomEl) {
          undoBottomEl.replaceChildren(buildUndoBannerNode('Bottom'));
        }

        // Model Rows Grid
        rowsEl.replaceChildren();
        if (selectedModels.length === 0) {
          const emptyMsg = document.createElement('div');
          emptyMsg.className = 'rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500';
          emptyMsg.textContent = 'Select at least one model above (or click "Select Top 12") to build your printable A4 Control Sheet.';
          rowsEl.appendChild(emptyMsg);
          return;
        }

        const grades = [
          { code: 'G1', label: 'First Grade', ar: 'درجة أولى', cellCls: 'cs-barcode-cell-g1', headerCls: 'text-emerald-700' },
          { code: 'G2', label: 'Second Grade', ar: 'درجة ثانية', cellCls: 'cs-barcode-cell-g2', headerCls: 'text-amber-700' },
          { code: 'SC', label: 'Scrap', ar: 'هالك', cellCls: 'cs-barcode-cell-sc', headerCls: 'text-rose-700' }
        ];

        selectedModels.forEach(m => {
          const row = document.createElement('div');
          row.className = 'cs-model-row grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center p-3 rounded-xl border border-slate-200 bg-slate-50/50';

          // Model Info Column
          const infoCol = document.createElement('div');
          infoCol.className = 'md:col-span-3 space-y-0.5';

          const codeLine = document.createElement('div');
          codeLine.className = 'flex items-center gap-1.5 flex-wrap';
          const codeBadge = document.createElement('span');
          codeBadge.className = 'font-mono text-sm font-extrabold text-slate-900';
          codeBadge.textContent = m.code;
          const matBadge = document.createElement('span');
          matBadge.className = 'px-1.5 py-0.5 rounded-full border text-[10px] font-semibold ' + (MAT_BADGE[m.material] || MAT_BADGE['Foam']);
          matBadge.textContent = m.material;
          codeLine.appendChild(codeBadge);
          codeLine.appendChild(matBadge);

          const enLine = document.createElement('div');
          enLine.className = 'text-xs font-semibold text-slate-800 leading-snug';
          enLine.textContent = m.nameEn;

          infoCol.appendChild(codeLine);
          infoCol.appendChild(enLine);

          if (m.nameAr) {
            const arLine = document.createElement('div');
            arLine.className = 'text-[11px] text-slate-500 leading-snug';
            arLine.setAttribute('dir', 'rtl');
            arLine.textContent = m.nameAr;
            infoCol.appendChild(arLine);
          }

          row.appendChild(infoCol);

          // 3 Color-Coded Barcode Cells
          const barcodesWrap = document.createElement('div');
          barcodesWrap.className = 'md:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-2';

          grades.forEach(g => {
            const cmdCode = 'CMD-' + m.code + '-' + g.code;
            const cell = document.createElement('div');
            cell.className = 'cs-barcode-cell ' + g.cellCls + ' flex flex-col justify-between gap-1';

            const top = document.createElement('div');
            top.className = 'flex items-center justify-between text-[10px] font-extrabold ' + g.headerCls;
            const gLabel = document.createElement('span');
            gLabel.textContent = g.code + ' • ' + g.label;
            const gAr = document.createElement('span');
            gAr.setAttribute('dir', 'rtl');
            gAr.textContent = g.ar;
            top.appendChild(gLabel);
            top.appendChild(gAr);

            const svgNode = createCode128SVGNode(cmdCode, 38);

            const bottom = document.createElement('div');
            bottom.className = 'flex items-center justify-between gap-1';
            const cmdTxt = document.createElement('span');
            cmdTxt.className = 'font-mono text-[10px] font-bold text-slate-900 truncate';
            cmdTxt.textContent = cmdCode;

            const simBtn = document.createElement('button');
            simBtn.type = 'button';
            simBtn.className = 'no-print px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[9px] font-bold transition shrink-0';
            simBtn.textContent = 'Test';
            simBtn.addEventListener('click', () => processScan(cmdCode));

            bottom.appendChild(cmdTxt);
            bottom.appendChild(simBtn);

            cell.appendChild(top);
            if (svgNode) cell.appendChild(svgNode);
            cell.appendChild(bottom);
            barcodesWrap.appendChild(cell);
          });

          row.appendChild(barcodesWrap);
          rowsEl.appendChild(row);
        });
      }

      function printControlSheet() {
        if (ui.csSelectedCodes.size === 0) {
          showToast('Select at least one model to print the Control Sheet.', 'warning');
          return;
        }
        document.body.classList.add('printing-control-sheet');
        const cleanup = () => {
          document.body.classList.remove('printing-control-sheet');
          window.removeEventListener('afterprint', cleanup);
        };
        window.addEventListener('afterprint', cleanup);
        setTimeout(() => {
          window.print();
          setTimeout(cleanup, 600);
        }, 80);
      }

      // =====================================================================
      // RAW MATERIALS & PRODUCTION BATCHES UI
      // =====================================================================
      function renderActiveBatchBar() {
        const select = document.getElementById('active-batch-select');
        const badge = document.getElementById('active-batch-mats-badge');
        const editBtn = document.getElementById('btn-edit-active-batch');
        const navCount = document.getElementById('nav-materials-count');
        if (navCount) navCount.textContent = state.rawMaterials.length;
        if (!select) return;

        select.replaceChildren();
        const noneOpt = document.createElement('option');
        noneOpt.value = '';
        noneOpt.textContent = 'No Production Batch Selected';
        select.appendChild(noneOpt);

        state.batches.filter(b => !b.isArchived).forEach(b => {
          const opt = document.createElement('option');
          opt.value = b.productionNumber;
          const mCount = Array.isArray(b.materials) ? b.materials.length : 0;
          opt.textContent = b.productionNumber + ' (' + b.materialCategory + ' • ' + mCount + ' mat' + (mCount === 1 ? '' : 's') + ')';
          if (b.productionNumber === state.activeProductionNumber) opt.selected = true;
          select.appendChild(opt);
        });

        const active = getActiveBatch();
        select.disabled = !can('materials:manage');
        if (editBtn) editBtn.disabled = !active || !can('materials:manage');
        if (badge) {
          if (active) {
            const count = Array.isArray(active.materials) ? active.materials.length : 0;
            badge.textContent = count + ' material' + (count === 1 ? '' : 's') + ' configured (visible on scan)';
            badge.classList.remove('hidden');
          } else {
            badge.classList.add('hidden');
          }
        }
      }

      function renderBatchesTable() {
        const tbody = document.getElementById('batches-tbody');
        if (!tbody) return;

        const activeCount = state.batches.filter(b => !b.isArchived).length;
        const archivedCount = state.batches.filter(b => b.isArchived).length;
        const actCountEl = document.getElementById('batches-active-count');
        const archCountEl = document.getElementById('batches-archived-count');
        if (actCountEl) actCountEl.textContent = activeCount;
        if (archCountEl) archCountEl.textContent = archivedCount;

        const searchEl = document.getElementById('batches-search');
        const search = (searchEl ? searchEl.value : '').trim().toLowerCase();
        const filtered = state.batches.filter(b => {
          if (ui.batchFilter === 'active' && b.isArchived) return false;
          if (ui.batchFilter === 'archived' && !b.isArchived) return false;
          if (!search) return true;
          return b.productionNumber.toLowerCase().includes(search) ||
                 (b.notes && b.notes.toLowerCase().includes(search)) ||
                 (b.materialCategory && b.materialCategory.toLowerCase().includes(search));
        });

        tbody.replaceChildren();
        ui.visibleIds.batches = filtered.map(b => b.productionNumber);

        if (filtered.length === 0) {
          const tr = document.createElement('tr');
          const td = document.createElement('td');
          td.colSpan = 6;
          td.className = 'px-4 py-8 text-center text-slate-500';
          td.textContent = ui.batchFilter === 'archived'
            ? 'No archived production orders yet.'
            : 'No production orders match the current filter. Click "Add Production Batch" to create one.';
          tr.appendChild(td);
          tbody.appendChild(tr);
          syncSelectionUI('batches');
          return;
        }

        filtered.forEach(b => {
          const isActive = !b.isArchived && (b.productionNumber === state.activeProductionNumber || b.isActive);
          const tr = document.createElement('tr');
          tr.className = 'hover:bg-slate-50';
          tr.appendChild(createSelectCell('batches', b.productionNumber));

          // Production Number (clickable -> opens full order + pieces) + Active/Archived badge
          const tdPn = document.createElement('td');
          tdPn.className = 'px-4 py-2.5 whitespace-nowrap';
          const pnWrap = document.createElement('div');
          pnWrap.className = 'flex items-center gap-2';
          const pnBtn = document.createElement('button');
          pnBtn.type = 'button';
          pnBtn.dataset.openBatch = b.productionNumber;
          pnBtn.title = 'Open Production Order & all related pieces';
          pnBtn.className = 'font-mono font-bold text-blue-700 hover:underline decoration-dotted cursor-pointer';
          pnBtn.textContent = b.productionNumber;
          pnWrap.appendChild(pnBtn);
          if (isActive) {
            const actBadge = document.createElement('span');
            actBadge.className = 'px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase';
            actBadge.textContent = 'Active';
            pnWrap.appendChild(actBadge);
          } else if (b.isArchived) {
            const archBadge = document.createElement('span');
            archBadge.className = 'px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold uppercase';
            archBadge.textContent = 'Archived';
            pnWrap.appendChild(archBadge);
          }
          tdPn.appendChild(pnWrap);

          // Category
          const tdCat = document.createElement('td');
          tdCat.className = 'px-3 py-2.5 whitespace-nowrap';
          const catBadge = document.createElement('span');
          catBadge.className = 'px-2 py-0.5 rounded-full border text-[10px] font-semibold ' + (MAT_BADGE[b.materialCategory] || MAT_BADGE['All']);
          catBadge.textContent = b.materialCategory || 'All';
          tdCat.appendChild(catBadge);

          // Configured Materials
          const tdMats = document.createElement('td');
          tdMats.className = 'px-3 py-2.5';
          const mats = Array.isArray(b.materials) ? b.materials : [];
          if (mats.length === 0) {
            const none = document.createElement('span');
            none.className = 'text-slate-400 italic';
            none.textContent = 'No materials configured';
            tdMats.appendChild(none);
          } else {
            const wrap = document.createElement('div');
            wrap.className = 'flex flex-wrap gap-1';
            mats.forEach(m => {
              const pill = document.createElement('span');
              pill.className = 'px-2 py-0.5 rounded-md border text-[10px] font-semibold ' + (MAT_BADGE[m.category] || MAT_BADGE['Both']);
              let label = m.code + ' • ' + m.name;
              if (m.lotNumber) label += ' (Lot ' + m.lotNumber + ')';
              if (m.ratio) label += ' [' + m.ratio + ']';
              pill.textContent = label;
              wrap.appendChild(pill);
            });
            tdMats.appendChild(wrap);
          }

          // Notes
          const tdNotes = document.createElement('td');
          tdNotes.className = 'px-3 py-2.5 text-slate-600 max-w-[220px] truncate';
          tdNotes.textContent = b.notes || '—';

          // Actions
          const tdAct = document.createElement('td');
          tdAct.className = 'px-4 py-2.5 text-right whitespace-nowrap space-x-1';
          const canManageMats = can('materials:manage');
          if (canManageMats && !isActive && !b.isArchived) {
            const actBtn = document.createElement('button');
            actBtn.type = 'button';
            actBtn.dataset.activateBatch = b.productionNumber;
            actBtn.className = 'px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold transition';
            actBtn.textContent = 'Set Active';
            tdAct.appendChild(actBtn);
          }
          const viewBtn = document.createElement('button');
          viewBtn.type = 'button';
          viewBtn.dataset.openBatch = b.productionNumber;
          viewBtn.className = 'px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold transition';
          viewBtn.textContent = 'View Pieces';
          tdAct.appendChild(viewBtn);

          if (canManageMats) {
            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.dataset.editBatch = b.productionNumber;
            editBtn.className = 'px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold transition';
            editBtn.textContent = 'Configure';
            tdAct.appendChild(editBtn);

            if (b.isArchived) {
              const restoreBtn = document.createElement('button');
              restoreBtn.type = 'button';
              restoreBtn.dataset.unarchiveBatch = b.productionNumber;
              restoreBtn.className = 'px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold transition';
              restoreBtn.textContent = 'Restore';
              tdAct.appendChild(restoreBtn);
            } else {
              const archBtn = document.createElement('button');
              archBtn.type = 'button';
              archBtn.dataset.archiveBatch = b.productionNumber;
              archBtn.className = 'px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold transition';
              archBtn.textContent = 'Archive';
              tdAct.appendChild(archBtn);
            }

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.dataset.delBatch = b.productionNumber;
            delBtn.className = 'px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition';
            delBtn.textContent = 'Delete';
            tdAct.appendChild(delBtn);
          }

          tr.appendChild(tdPn);
          tr.appendChild(tdCat);
          tr.appendChild(tdMats);
          tr.appendChild(tdNotes);
          tr.appendChild(tdAct);
          tbody.appendChild(tr);
        });
        syncSelectionUI('batches');
      }

      function renderRawMaterialsTable() {
        const tbody = document.getElementById('raw-materials-tbody');
        if (!tbody) return;
        const searchEl = document.getElementById('raw-mat-search');
        const search = (searchEl ? searchEl.value : '').trim().toLowerCase();

        const list = state.rawMaterials.filter(m => {
          if (ui.rmCategory !== 'ALL' && m.category !== ui.rmCategory) return false;
          if (!search) return true;
          return (m.code && m.code.toLowerCase().includes(search)) ||
                 (m.name && m.name.toLowerCase().includes(search)) ||
                 (m.supplier && m.supplier.toLowerCase().includes(search));
        });

        tbody.replaceChildren();
        ui.visibleIds.rawMaterials = list.map(m => String(m.id));
        if (list.length === 0) {
          const tr = document.createElement('tr');
          const td = document.createElement('td');
          td.colSpan = 8;
          td.className = 'px-4 py-8 text-center text-slate-500';
          td.textContent = 'No raw materials match the current filter.';
          tr.appendChild(td);
          tbody.appendChild(tr);
          syncSelectionUI('rawMaterials');
          return;
        }

        list.forEach(m => {
          const tr = document.createElement('tr');
          tr.className = 'hover:bg-slate-50';
          tr.appendChild(createSelectCell('rawMaterials', String(m.id)));

          const tdCode = document.createElement('td');
          tdCode.className = 'px-4 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap';
          tdCode.textContent = m.code;

          const tdName = document.createElement('td');
          tdName.className = 'px-3 py-2.5 font-semibold text-slate-800';
          tdName.textContent = m.name;

          const tdCat = document.createElement('td');
          tdCat.className = 'px-3 py-2.5 whitespace-nowrap';
          const catSpan = document.createElement('span');
          catSpan.className = 'px-2 py-0.5 rounded-full border text-[10px] font-semibold ' + (MAT_BADGE[m.category] || MAT_BADGE['Both']);
          catSpan.textContent = m.category;
          tdCat.appendChild(catSpan);

          const tdSup = document.createElement('td');
          tdSup.className = 'px-3 py-2.5 text-slate-600';
          tdSup.textContent = m.supplier || '—';

          const tdUnit = document.createElement('td');
          tdUnit.className = 'px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap';
          tdUnit.textContent = m.unit || 'kg';

          const tdNotes = document.createElement('td');
          tdNotes.className = 'px-3 py-2.5 text-slate-500 max-w-[200px] truncate';
          tdNotes.textContent = m.notes || '—';

          const tdAct = document.createElement('td');
          tdAct.className = 'px-4 py-2.5 text-right whitespace-nowrap space-x-1';

          if (can('materials:manage')) {
            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.dataset.editRawMat = String(m.id);
            editBtn.className = 'px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold transition';
            editBtn.textContent = 'Edit';
            tdAct.appendChild(editBtn);

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.dataset.delRawMat = String(m.id);
            delBtn.className = 'px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition';
            delBtn.textContent = 'Remove';
            tdAct.appendChild(delBtn);
          } else {
            const ro = document.createElement('span');
            ro.className = 'text-slate-400 text-[10px]';
            ro.textContent = 'View only';
            tdAct.appendChild(ro);
          }

          tr.appendChild(tdCode);
          tr.appendChild(tdName);
          tr.appendChild(tdCat);
          tr.appendChild(tdSup);
          tr.appendChild(tdUnit);
          tr.appendChild(tdNotes);
          tr.appendChild(tdAct);
          tbody.appendChild(tr);
        });
        syncSelectionUI('rawMaterials');
      }

      function openRawMaterialModal(mat) {
        const modal = document.getElementById('raw-material-modal');
        document.getElementById('rm-modal-title').textContent = mat ? ('Edit Material ' + mat.code) : 'Add Raw Material';
        document.getElementById('rm-edit-id').value = mat ? String(mat.id) : '';
        document.getElementById('rm-code-input').value = mat ? mat.code : '';
        document.getElementById('rm-cat-input').value = mat ? mat.category : 'Both';
        document.getElementById('rm-name-input').value = mat ? mat.name : '';
        document.getElementById('rm-supplier-input').value = mat ? (mat.supplier || '') : '';
        document.getElementById('rm-unit-input').value = mat ? (mat.unit || 'kg') : 'kg';
        document.getElementById('rm-notes-input').value = mat ? (mat.notes || '') : '';
        modal.classList.remove('hidden');
      }

      function openBatchModal(batch) {
        const modal = document.getElementById('batch-modal');
        const isEdit = Boolean(batch);
        document.getElementById('batch-modal-title').textContent = isEdit
          ? ('Configure Batch ' + batch.productionNumber)
          : 'Add Production Batch';
        document.getElementById('batch-edit-orig-pn').value = isEdit ? batch.productionNumber : '';
        const pnInput = document.getElementById('batch-pn-input');
        pnInput.value = isEdit ? batch.productionNumber : '';
        pnInput.readOnly = isEdit;
        document.getElementById('batch-cat-input').value = isEdit ? (batch.materialCategory || 'All') : 'All';
        document.getElementById('batch-notes-input').value = isEdit ? (batch.notes || '') : '';
        document.getElementById('batch-active-chk').checked = isEdit ? Boolean(batch.isActive || batch.productionNumber === state.activeProductionNumber) : true;

        const checklist = document.getElementById('batch-materials-checklist');
        checklist.replaceChildren();
        const existingMap = new Map();
        if (isEdit && Array.isArray(batch.materials)) {
          batch.materials.forEach(m => existingMap.set(Number(m.materialId), m));
        }

        if (state.rawMaterials.length === 0) {
          const empty = document.createElement('p');
          empty.className = 'text-xs text-slate-500 italic p-3 rounded-xl border border-dashed border-slate-300 text-center';
          empty.textContent = 'No raw materials in the library yet. Add materials in the Materials & Batches tab first.';
          checklist.appendChild(empty);
        } else {
          state.rawMaterials.forEach(rm => {
            const assigned = existingMap.get(Number(rm.id));
            const row = document.createElement('div');
            row.className = 'grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl border border-slate-200 bg-slate-50/60';
            row.dataset.rmRow = String(rm.id);

            const left = document.createElement('label');
            left.className = 'sm:col-span-6 flex items-center gap-2 cursor-pointer select-none text-xs';
            const chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.className = 'batch-mat-chk rounded border-slate-300 text-blue-600 focus:ring-blue-500';
            chk.dataset.materialId = String(rm.id);
            chk.checked = Boolean(assigned);

            const info = document.createElement('div');
            info.className = 'min-w-0';
            const topTxt = document.createElement('div');
            topTxt.className = 'font-semibold text-slate-800 truncate';
            topTxt.textContent = rm.code + ' — ' + rm.name;
            const catTxt = document.createElement('div');
            catTxt.className = 'text-[10px] text-slate-500';
            catTxt.textContent = rm.category + (rm.supplier ? ' • ' + rm.supplier : '');
            info.appendChild(topTxt);
            info.appendChild(catTxt);
            left.appendChild(chk);
            left.appendChild(info);

            const lotInput = document.createElement('input');
            lotInput.type = 'text';
            lotInput.placeholder = 'Lot # (optional)';
            lotInput.value = assigned ? (assigned.lotNumber || '') : '';
            lotInput.className = 'batch-mat-lot sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-mono';

            const ratioInput = document.createElement('input');
            ratioInput.type = 'text';
            ratioInput.placeholder = 'Ratio / Qty (e.g. 60%)';
            ratioInput.value = assigned ? (assigned.ratio || '') : '';
            ratioInput.className = 'batch-mat-ratio sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px]';

            row.appendChild(left);
            row.appendChild(lotInput);
            row.appendChild(ratioInput);
            checklist.appendChild(row);
          });
        }

        modal.classList.remove('hidden');
      }

      async function activateProductionBatch(pn) {
        if (!requirePerm('materials:manage')) return;
        const cleanPn = String(pn || '').trim().toUpperCase();
        if (cleanPn && backendOnline && window.InspectoAPI) {
          try {
            await window.InspectoAPI.activateBatch(cleanPn);
          } catch (err) {
            showToast((err && err.message) || 'Permission denied', 'error');
            renderAll();
            return;
          }
        }
        state.activeProductionNumber = cleanPn;
        state.batches.forEach(b => {
          b.isActive = Boolean(cleanPn && b.productionNumber === cleanPn);
          if (b.isActive) {
            b.isArchived = false;
            b.archivedAt = null;
          }
        });
        saveState();
        renderAll();
        showToast(cleanPn ? ('Active Production Number set to ' + cleanPn) : 'Cleared active production number.', 'info');
      }

      async function setProductionBatchArchived(pn, archived) {
        if (!requirePerm('materials:manage')) return;
        const cleanPn = String(pn || '').trim().toUpperCase();
        if (!cleanPn) return;
        if (backendOnline && window.InspectoAPI) {
          try {
            if (archived) await window.InspectoAPI.archiveBatch(cleanPn);
            else await window.InspectoAPI.unarchiveBatch(cleanPn);
          } catch (err) {
            showToast((err && err.message) || 'Permission denied', 'error');
            return;
          }
        }
        const nowIso = new Date().toISOString();
        const b = state.batches.find(x => x.productionNumber === cleanPn);
        if (b) {
          b.isArchived = Boolean(archived);
          b.archivedAt = archived ? nowIso : null;
          if (archived) {
            b.isActive = false;
            if (state.activeProductionNumber === cleanPn) state.activeProductionNumber = '';
          }
        }
        saveState();
        renderAll();
        showToast(archived ? ('Archived production order ' + cleanPn) : ('Restored production order ' + cleanPn), 'success');
      }

      let activeBatchDetail = null;

      function renderBatchDetailPieces() {
        const tbody = document.getElementById('bd-pieces-tbody');
        if (!tbody || !activeBatchDetail) return;
        const search = (document.getElementById('bd-pieces-search').value || '').trim().toLowerCase();
        const gradeF = document.getElementById('bd-pieces-grade').value;

        const pieces = (activeBatchDetail.pieces || []).filter(p => {
          if (gradeF !== 'ALL' && p.grade !== gradeF) return false;
          if (!search) return true;
          return p.barcode.toLowerCase().includes(search) ||
                 p.modelCode.toLowerCase().includes(search) ||
                 (p.nameEn && p.nameEn.toLowerCase().includes(search)) ||
                 (p.nameAr && p.nameAr.toLowerCase().includes(search)) ||
                 (p.defectReason && p.defectReason.toLowerCase().includes(search)) ||
                 (p.notes && p.notes.toLowerCase().includes(search));
        });

        document.getElementById('bd-pieces-count').textContent = pieces.length;
        tbody.replaceChildren();
        if (pieces.length === 0) {
          const tr = document.createElement('tr');
          const td = document.createElement('td');
          td.colSpan = 7;
          td.className = 'px-4 py-8 text-center text-slate-500';
          td.textContent = 'No pieces recorded under this production order match the filter.';
          tr.appendChild(td);
          tbody.appendChild(tr);
          return;
        }

        pieces.forEach(p => {
          const g = GRADE_META[p.grade] || GRADE_META.G1;
          const tr = document.createElement('tr');
          tr.className = 'hover:bg-slate-50';

          const tdBc = document.createElement('td');
          tdBc.className = 'px-3 py-2 font-mono font-bold whitespace-nowrap';
          const bcBtn = document.createElement('button');
          bcBtn.type = 'button';
          bcBtn.className = 'text-blue-700 hover:underline decoration-dotted';
          bcBtn.textContent = p.barcode;
          bcBtn.addEventListener('click', () => {
            document.getElementById('batch-detail-modal').classList.add('hidden');
            switchTab('lookup');
            document.getElementById('lookup-input').value = p.barcode;
            renderLookupResult(p.barcode);
          });
          tdBc.appendChild(bcBtn);

          const tdModel = document.createElement('td');
          tdModel.className = 'px-3 py-2';
          const mTop = document.createElement('div');
          mTop.className = 'font-bold text-slate-800';
          mTop.textContent = p.modelCode;
          const mSub = document.createElement('div');
          mSub.className = 'text-[10px] text-slate-500 truncate max-w-[160px]';
          mSub.textContent = p.nameAr || p.nameEn;
          tdModel.appendChild(mTop);
          tdModel.appendChild(mSub);

          const tdGrade = document.createElement('td');
          tdGrade.className = 'px-3 py-2 whitespace-nowrap';
          const gSpan = document.createElement('span');
          gSpan.className = 'px-2 py-0.5 rounded-full border text-[10px] font-bold ' + g.badgeClass;
          gSpan.textContent = g.code;
          tdGrade.appendChild(gSpan);

          const tdDef = document.createElement('td');
          tdDef.className = 'px-3 py-2 text-slate-600 max-w-[200px] truncate';
          const defTxt = [p.defectReason, p.notes].filter(Boolean).join(' — ');
          tdDef.textContent = defTxt || '—';
          if (defTxt) tdDef.title = defTxt;

          const tdProd = document.createElement('td');
          tdProd.className = 'px-3 py-2 font-mono text-slate-600 whitespace-nowrap';
          tdProd.textContent = p.prodDate || '—';

          const tdQc = document.createElement('td');
          tdQc.className = 'px-3 py-2 font-mono text-slate-600 whitespace-nowrap';
          tdQc.textContent = p.qcDate || 'Pending';

          const tdStatus = document.createElement('td');
          tdStatus.className = 'px-3 py-2 whitespace-nowrap';
          const stSpan = document.createElement('span');
          stSpan.className = 'px-2 py-0.5 rounded-md text-[10px] font-bold ' + (p.status === 'SCANNED' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600');
          stSpan.textContent = p.status;
          tdStatus.appendChild(stSpan);

          tr.appendChild(tdBc);
          tr.appendChild(tdModel);
          tr.appendChild(tdGrade);
          tr.appendChild(tdDef);
          tr.appendChild(tdProd);
          tr.appendChild(tdQc);
          tr.appendChild(tdStatus);
          tbody.appendChild(tr);
        });
      }

      async function openBatchDetailModal(productionNumber) {
        const pn = String(productionNumber || '').trim().toUpperCase();
        if (!pn) return;

        let detail = null;
        if (backendOnline && window.InspectoAPI) {
          try {
            detail = await window.InspectoAPI.getBatchDetails(pn);
          } catch (_) {}
        }
        if (!detail) {
          const localBatch = state.batches.find(b => b.productionNumber.toUpperCase() === pn) || {
            productionNumber: pn,
            materialCategory: 'All',
            notes: '',
            isActive: state.activeProductionNumber === pn,
            isArchived: false,
            archivedAt: null,
            createdAt: '',
            updatedAt: '',
            materials: []
          };
          const localPieces = state.pieces.filter(p => (p.productionNumber || '').toUpperCase() === pn);
          const total = localPieces.length;
          const g1 = localPieces.filter(p => p.grade === 'G1').length;
          const g2 = localPieces.filter(p => p.grade === 'G2').length;
          const sc = localPieces.filter(p => p.grade === 'SC').length;
          detail = {
            batch: localBatch,
            summary: { total, g1, g2, sc, yieldPct: total > 0 ? Math.round((g1 / total) * 1000) / 10 : 0 },
            pieces: localPieces
          };
        }

        activeBatchDetail = detail;
        const b = detail.batch;
        const s = detail.summary;

        document.getElementById('bd-title').textContent = b.productionNumber;
        const stBadge = document.getElementById('bd-status-badge');
        if (b.isArchived) {
          stBadge.className = 'px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold uppercase';
          stBadge.textContent = 'Archived';
        } else if (b.isActive) {
          stBadge.className = 'px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase';
          stBadge.textContent = 'Active';
        } else {
          stBadge.className = 'px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase';
          stBadge.textContent = 'Open';
        }

        const catBadge = document.getElementById('bd-cat-badge');
        catBadge.className = 'px-2 py-0.5 rounded-full border text-[10px] font-semibold ' + (MAT_BADGE[b.materialCategory] || MAT_BADGE['All']);
        catBadge.textContent = b.materialCategory || 'All';

        const archBtn = document.getElementById('btn-bd-archive-toggle');
        archBtn.textContent = b.isArchived ? 'Restore Order' : 'Archive Order';

        document.getElementById('bd-kpi-total').textContent = s.total;
        document.getElementById('bd-kpi-g1').textContent = s.g1;
        document.getElementById('bd-kpi-g2').textContent = s.g2;
        document.getElementById('bd-kpi-sc').textContent = s.sc;
        document.getElementById('bd-kpi-yield').textContent = s.yieldPct + '%';
        const bdG1Pct = document.getElementById('bd-kpi-g1-pct');
        const bdG2Pct = document.getElementById('bd-kpi-g2-pct');
        const bdScPct = document.getElementById('bd-kpi-sc-pct');
        if (bdG1Pct) bdG1Pct.textContent = (s.total > 0 ? Math.round((s.g1 / s.total) * 100) : 0) + '%';
        if (bdG2Pct) bdG2Pct.textContent = (s.total > 0 ? Math.round((s.g2 / s.total) * 100) : 0) + '%';
        if (bdScPct) bdScPct.textContent = (s.total > 0 ? Math.round((s.sc / s.total) * 100) : 0) + '%';

        document.getElementById('bd-notes').textContent = b.notes || 'No notes recorded for this production order.';
        const datesParts = [];
        if (b.createdAt) datesParts.push('Created: ' + b.createdAt.slice(0, 10));
        if (b.archivedAt) datesParts.push('Archived: ' + b.archivedAt.slice(0, 10));
        document.getElementById('bd-dates').textContent = datesParts.join(' • ');

        const matsList = document.getElementById('bd-materials-list');
        matsList.replaceChildren();
        const mats = Array.isArray(b.materials) ? b.materials : [];
        if (mats.length === 0) {
          const none = document.createElement('span');
          none.className = 'text-slate-400 italic';
          none.textContent = 'No raw materials configured for this production order.';
          matsList.appendChild(none);
        } else {
          mats.forEach(m => {
            const pill = document.createElement('span');
            pill.className = 'px-2 py-0.5 rounded-lg border text-[11px] font-semibold ' + (MAT_BADGE[m.category] || MAT_BADGE['Both']);
            let txt = m.code + ' — ' + m.name;
            if (m.lotNumber) txt += ' (Lot: ' + m.lotNumber + ')';
            if (m.ratio) txt += ' [' + m.ratio + ']';
            pill.textContent = txt;
            matsList.appendChild(pill);
          });
        }

        document.getElementById('bd-pieces-search').value = '';
        document.getElementById('bd-pieces-grade').value = 'ALL';
        renderBatchDetailPieces();

        document.getElementById('batch-detail-modal').classList.remove('hidden');
        if (window.lucide) window.lucide.createIcons();
      }

      let pendingDefectBarcodes = [];

      function openDefectModal(barcodes) {
        if (!requirePerm('scan:create')) return;
        const list = (Array.isArray(barcodes) ? barcodes : [barcodes]).filter(Boolean);
        if (list.length === 0) return;
        pendingDefectBarcodes = list;

        const modal = document.getElementById('defect-modal');
        const titleEl = document.getElementById('defect-modal-title');
        const targetEl = document.getElementById('defect-modal-target');
        const selEl = document.getElementById('defect-modal-select');
        const customEl = document.getElementById('defect-modal-custom');
        const notesEl = document.getElementById('defect-modal-notes');

        if (list.length === 1) {
          const p = state.pieces.find(x => x.barcode === list[0]);
          const gLabel = p && GRADE_META[p.grade] ? (p.grade + ' • ' + GRADE_META[p.grade].label) : '';
          titleEl.textContent = 'Set Defect Reason (' + (gLabel || 'G2 / Scrap') + ')';
          targetEl.textContent = list[0] + (p ? ' — ' + p.modelCode + ' (' + (p.nameAr || p.nameEn) + ')' : '');

          const existingReason = (p && p.defectReason) || '';
          const matchingOpt = Array.from(selEl.options).find(o => o.value && o.value !== '__CUSTOM__' && o.value === existingReason);
          if (matchingOpt) {
            selEl.value = existingReason;
            customEl.value = '';
          } else if (existingReason) {
            selEl.value = '__CUSTOM__';
            customEl.value = existingReason;
          } else {
            selEl.value = '';
            customEl.value = '';
          }
          notesEl.value = (p && p.notes) || '';
        } else {
          titleEl.textContent = 'Set Defect Reason for ' + list.length + ' Pieces';
          targetEl.textContent = list.length + ' selected pieces (' + list.slice(0, 3).join(', ') + (list.length > 3 ? '…' : '') + ')';
          selEl.value = '';
          customEl.value = '';
          notesEl.value = '';
        }

        modal.classList.remove('hidden');
        setTimeout(() => customEl.focus(), 50);
      }

      function closeDefectModal() {
        document.getElementById('defect-modal').classList.add('hidden');
        pendingDefectBarcodes = [];
      }

      // =====================================================================
      // WAREHOUSE BOX PACKING LABELS
      // =====================================================================
      function setBoxGradeSelection(grade) {
        ui.boxGrade = grade;
        document.querySelectorAll('.box-grade-btn').forEach(btn => {
          const g = btn.dataset.boxGrade;
          const active = g === grade;
          btn.className = 'box-grade-btn px-3 py-2 rounded-xl text-xs font-bold transition flex flex-col items-center gap-0.5 ' + (
            active
              ? (g === 'G1' ? 'border-2 border-emerald-600 bg-emerald-50 text-emerald-800'
                 : g === 'G2' ? 'border-2 border-amber-500 bg-amber-50 text-amber-800'
                 : 'border-2 border-rose-600 bg-rose-50 text-rose-800')
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          );
        });
      }

      function renderBoxModelDropdown() {
        const sel = document.getElementById('box-model-select');
        if (!sel) return;
        const search = (document.getElementById('box-model-search').value || '').trim().toLowerCase();
        const prev = sel.value;

        const filtered = state.models.filter(m => {
          if (ui.boxMaterial !== 'ALL' && m.material !== ui.boxMaterial) return false;
          if (!search) return true;
          return m.code.toLowerCase().includes(search) ||
                 m.nameEn.toLowerCase().includes(search) ||
                 (m.nameAr && m.nameAr.toLowerCase().includes(search));
        });

        sel.replaceChildren();
        filtered.forEach(m => {
          const opt = document.createElement('option');
          opt.value = m.code;
          opt.textContent = m.code + ' — ' + m.nameEn + (m.nameAr ? ' (' + m.nameAr + ')' : '') + (m.stdBoxQty ? ' [' + m.stdBoxQty + '/box]' : '');
          sel.appendChild(opt);
        });
        if (prev && filtered.some(m => m.code === prev)) sel.value = prev;
        renderBoxSelectedModelInfo(prev !== sel.value);
      }

      function renderBoxSelectedModelInfo(syncQtyInput) {
        const sel = document.getElementById('box-model-select');
        const info = document.getElementById('box-model-info');
        if (!sel || !info) return;
        const m = findModel(sel.value);
        if (!m) {
          info.classList.add('hidden');
          return;
        }
        info.classList.remove('hidden');
        document.getElementById('box-info-code').textContent = m.code;
        document.getElementById('box-info-ar').textContent = m.nameAr || '';
        document.getElementById('box-info-en').textContent = m.nameEn || '';
        const stdInput = document.getElementById('box-std-qty-inline');
        if (stdInput) {
          stdInput.value = m.stdBoxQty != null ? String(m.stdBoxQty) : '';
          stdInput.disabled = !can('models:manage');
        }
        if (syncQtyInput) {
          const qtyInput = document.getElementById('box-pieces-qty');
          if (qtyInput) qtyInput.value = m.stdBoxQty != null ? String(m.stdBoxQty) : '';
        }
      }

      function renderBoxProdNumDropdown() {
        const sel = document.getElementById('box-prod-num-select');
        if (!sel) return;
        const prev = sel.value;
        sel.replaceChildren();
        const noneOpt = document.createElement('option');
        noneOpt.value = '';
        noneOpt.textContent = 'No Production Number';
        sel.appendChild(noneOpt);

        state.batches.filter(b => !b.isArchived).forEach(b => {
          const opt = document.createElement('option');
          opt.value = b.productionNumber;
          opt.textContent = b.productionNumber + (b.isActive ? ' (Active)' : '');
          sel.appendChild(opt);
        });

        if (prev && Array.from(sel.options).some(o => o.value === prev)) {
          sel.value = prev;
        } else if (state.activeProductionNumber && Array.from(sel.options).some(o => o.value === state.activeProductionNumber)) {
          sel.value = state.activeProductionNumber;
        }
      }

      async function saveModelStdBoxQty(modelCode, rawVal) {
        if (!requirePerm('models:manage')) {
          renderAll();
          return;
        }
        const m = findModel(modelCode);
        if (!m) return;
        const trimmed = String(rawVal == null ? '' : rawVal).trim();
        const parsed = trimmed === '' ? null : parseInt(trimmed, 10);
        if (parsed !== null && (isNaN(parsed) || parsed < 1 || parsed > 10000)) {
          showToast('Standard box quantity must be between 1 and 10000 (or empty).', 'error');
          renderAll();
          return;
        }
        if (backendOnline && window.InspectoAPI) {
          try {
            await window.InspectoAPI.updateModel(m.code, {
              material: m.material,
              nameEn: m.nameEn,
              nameAr: m.nameAr || '',
              stdBoxQty: parsed
            });
          } catch (err) {
            showToast((err && err.message) || 'Permission denied', 'error');
            renderAll();
            return;
          }
        }
        m.stdBoxQty = parsed;
        saveState();
        renderAll();
        showToast(parsed != null ? ('Saved standard box qty (' + parsed + ' pcs) for ' + m.code) : ('Cleared standard box qty for ' + m.code), 'success');
      }

      async function generateBoxLabelBatch() {
        if (!requirePerm('boxes:manage')) return;
        const modelCode = document.getElementById('box-model-select').value;
        const model = findModel(modelCode);
        if (!model) {
          showToast('Please select a product model first.', 'error');
          return;
        }
        const piecesQty = parseInt(document.getElementById('box-pieces-qty').value, 10);
        if (!piecesQty || piecesQty < 1) {
          showToast('Please enter the number of pieces inside the box.', 'error');
          document.getElementById('box-pieces-qty').focus();
          return;
        }
        const packDate = document.getElementById('box-pack-date').value || getTodayISO();
        const boxCount = Math.max(1, Math.min(100, parseInt(document.getElementById('box-count').value, 10) || 1));
        document.getElementById('box-count').value = boxCount;
        const grade = ui.boxGrade;
        const productionNumber = document.getElementById('box-prod-num-select').value || '';
        const notes = (document.getElementById('box-notes').value || '').trim();

        if (backendOnline && window.InspectoAPI) {
          try {
            const created = await window.InspectoAPI.generateBoxes({
              modelCode: model.code,
              packDate,
              grade,
              piecesQty,
              boxCount,
              productionNumber,
              notes,
              packer: state.inspectorName
            });
            if (Array.isArray(created) && created.length) {
              state.boxLabels = created.concat(state.boxLabels);
              ui.currentBoxQueue = created.map(b => b.boxBarcode);
              saveState();
              renderAll();
              showToast('Generated ' + created.length + ' box label(s) for ' + model.code + '.', 'success');
              return;
            }
          } catch (err) {
            showToast((err && err.message) || 'Failed to generate box labels', 'error');
            return;
          }
        }

        // Offline local fallback
        const mmyydd = isoToMMYYDD(packDate);
        const seqKey = 'BOX_' + model.code + '_' + mmyydd;
        let lastSeq = state.sequences[seqKey] || 0;
        const createdCodes = [];
        for (let i = 0; i < boxCount; i++) {
          lastSeq += 1;
          const bc = 'BOX-' + model.code + '-' + mmyydd + '-' + grade + '-' + String(lastSeq).padStart(4, '0');
          state.boxLabels.unshift({
            boxBarcode: bc,
            modelCode: model.code,
            material: model.material,
            nameEn: model.nameEn,
            nameAr: model.nameAr || '',
            grade,
            packDate,
            productionNumber,
            piecesQty,
            notes,
            packer: state.inspectorName,
            seq: lastSeq,
            createdAt: new Date().toISOString()
          });
          createdCodes.push(bc);
        }
        state.sequences[seqKey] = lastSeq;
        ui.currentBoxQueue = createdCodes;
        saveState();
        renderAll();
        showToast('Generated ' + boxCount + ' box label(s) for ' + model.code + '.', 'success');
      }

      function renderBoxPreview() {
        const grid = document.getElementById('box-preview-grid');
        if (!grid) return;
        const items = ui.currentBoxQueue
          .map(bc => state.boxLabels.find(b => b.boxBarcode === bc))
          .filter(Boolean);

        document.getElementById('box-queue-count').textContent = items.length;
        const printBatchBtn = document.getElementById('btn-print-box-batch');
        if (printBatchBtn) printBatchBtn.disabled = items.length === 0;
        const printAllBoxBtn = document.getElementById('btn-print-all-box-queue');
        if (printAllBoxBtn) printAllBoxBtn.disabled = items.length === 0;

        grid.replaceChildren();
        if (items.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'col-span-full rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500';
          empty.textContent = 'Select a model, grade, production number, and pieces inside the box, then click Generate Box Label(s).';
          grid.appendChild(empty);
          return;
        }

        items.forEach(b => {
          const g = GRADE_META[b.grade] || GRADE_META.G1;
          const card = document.createElement('div');
          card.className = 'barcode-label-card rounded-xl p-3.5 shadow-xs flex flex-col gap-1.5';

          // Top row: Model + Grade badge
          const top = document.createElement('div');
          top.className = 'flex items-center justify-between gap-1';
          const modelSpan = document.createElement('span');
          modelSpan.className = 'font-mono text-sm font-extrabold';
          modelSpan.textContent = b.modelCode;
          const gradeSpan = document.createElement('span');
          gradeSpan.className = g.labelClass + ' px-2 py-0.5 rounded text-[11px] font-bold uppercase';
          gradeSpan.textContent = g.code;
          top.appendChild(modelSpan);
          top.appendChild(gradeSpan);

          // Product name (Arabic primary)
          const nameDiv = document.createElement('div');
          nameDiv.className = 'text-xs font-bold truncate text-right';
          if (b.nameAr) nameDiv.setAttribute('dir', 'rtl');
          nameDiv.textContent = b.nameAr || b.nameEn;

          // Key Box Info Grid: Date, Production #, Qty
          const meta = document.createElement('div');
          meta.className = 'grid grid-cols-3 gap-1 text-[10px] font-mono font-bold border-y border-slate-200 py-1 my-0.5';
          const dSpan = document.createElement('span');
          dSpan.textContent = 'DATE: ' + b.packDate;
          const pSpan = document.createElement('span');
          pSpan.className = 'text-center truncate';
          pSpan.textContent = b.productionNumber ? ('PN: ' + b.productionNumber) : 'PN: —';
          const qSpan = document.createElement('span');
          qSpan.className = 'text-right';
          qSpan.textContent = 'QTY: ' + b.piecesQty + ' pcs';
          meta.appendChild(dSpan);
          meta.appendChild(pSpan);
          meta.appendChild(qSpan);

          // Code 128 Barcode
          const svgWrap = document.createElement('div');
          svgWrap.className = 'my-0.5';
          const svgNode = createCode128SVGNode(b.boxBarcode, 46);
          if (svgNode) svgWrap.appendChild(svgNode);

          const bcText = document.createElement('div');
          bcText.className = 'text-center text-[10px] font-mono font-bold';
          bcText.textContent = b.boxBarcode;

          card.appendChild(top);
          card.appendChild(nameDiv);
          card.appendChild(meta);
          card.appendChild(svgWrap);
          card.appendChild(bcText);

          if (b.notes) {
            const notesDiv = document.createElement('div');
            notesDiv.className = 'text-[10px] font-semibold border-t border-slate-200 pt-1 truncate';
            notesDiv.textContent = 'Note: ' + b.notes;
            card.appendChild(notesDiv);
          }

          const actions = document.createElement('div');
          actions.className = 'pt-1.5 mt-0.5 border-t border-slate-200 flex items-center justify-end gap-1.5 no-print';
          const printBtn = document.createElement('button');
          printBtn.type = 'button';
          printBtn.dataset.printBox = b.boxBarcode;
          printBtn.className = 'px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-[10px] font-semibold transition';
          printBtn.textContent = 'Print Box Label';
          actions.appendChild(printBtn);
          card.appendChild(actions);

          grid.appendChild(card);
        });
      }

      function printBoxLabels(boxBarcodes) {
        if (!boxBarcodes || boxBarcodes.length === 0) {
          showToast('No box labels to print.', 'warning');
          return;
        }
        const sizeVal = (document.getElementById('box-label-size') && document.getElementById('box-label-size').value) || '100x60';
        const dims = sizeVal.split('x');
        const sheet = document.getElementById('print-sheet');
        sheet.replaceChildren();

        boxBarcodes.forEach(bc => {
          const b = state.boxLabels.find(x => x.boxBarcode === bc);
          if (!b) return;
          const g = GRADE_META[b.grade] || GRADE_META.G1;

          const item = document.createElement('div');
          item.className = 'print-label-item';
          item.style.width = dims[0] + 'mm';

          const top = document.createElement('div');
          top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:800;margin-bottom:2px;';
          const mSpan = document.createElement('span');
          mSpan.textContent = b.modelCode;
          const gSpan = document.createElement('span');
          gSpan.style.cssText = 'border:1.5px solid #000;padding:0 5px;border-radius:3px;';
          gSpan.textContent = g.code;
          top.appendChild(mSpan);
          top.appendChild(gSpan);

          const nameDiv = document.createElement('div');
          nameDiv.style.cssText = 'font-size:11px;font-weight:700;margin-bottom:3px;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
          if (b.nameAr) nameDiv.setAttribute('dir', 'rtl');
          nameDiv.textContent = b.nameAr || b.nameEn;

          const meta = document.createElement('div');
          meta.style.cssText = 'display:flex;justify-content:space-between;font-family:monospace;font-size:10px;font-weight:700;border-top:1px solid #000;border-bottom:1px solid #000;padding:2px 0;margin-bottom:3px;';
          const dEl = document.createElement('span');
          dEl.textContent = 'DATE:' + b.packDate;
          const pEl = document.createElement('span');
          pEl.textContent = 'PN:' + (b.productionNumber || '—');
          const qEl = document.createElement('span');
          qEl.textContent = 'QTY:' + b.piecesQty;
          meta.appendChild(dEl);
          meta.appendChild(pEl);
          meta.appendChild(qEl);

          const svgNode = createCode128SVGNode(b.boxBarcode, 48);

          const bcRow = document.createElement('div');
          bcRow.style.cssText = 'text-align:center;font-family:monospace;font-size:10px;font-weight:700;margin-top:2px;';
          bcRow.textContent = b.boxBarcode;

          item.appendChild(top);
          item.appendChild(nameDiv);
          item.appendChild(meta);
          if (svgNode) item.appendChild(svgNode);
          item.appendChild(bcRow);

          if (b.notes) {
            const notesDiv = document.createElement('div');
            notesDiv.style.cssText = 'font-size:9px;font-weight:600;border-top:1px dashed #000;margin-top:3px;padding-top:2px;';
            notesDiv.textContent = 'Notes: ' + b.notes;
            item.appendChild(notesDiv);
          }

          sheet.appendChild(item);
        });

        document.body.classList.add('printing-labels');
        setTimeout(() => {
          window.print();
          setTimeout(() => document.body.classList.remove('printing-labels'), 400);
        }, 80);
      }

      function renderBoxesTable() {
        const tbody = document.getElementById('boxes-tbody');
        const navBadge = document.getElementById('nav-boxes-count');
        const totalEl = document.getElementById('boxes-total-count');
        if (navBadge) navBadge.textContent = state.boxLabels.length;
        if (totalEl) totalEl.textContent = state.boxLabels.length;
        if (!tbody) return;

        const searchEl = document.getElementById('boxes-search');
        const search = (searchEl ? searchEl.value : '').trim().toLowerCase();
        const filtered = state.boxLabels.filter(b => {
          if (!search) return true;
          return b.boxBarcode.toLowerCase().includes(search) ||
                 b.modelCode.toLowerCase().includes(search) ||
                 (b.productionNumber && b.productionNumber.toLowerCase().includes(search)) ||
                 (b.notes && b.notes.toLowerCase().includes(search));
        });

        tbody.replaceChildren();
        ui.visibleIds.boxes = filtered.map(b => b.boxBarcode);

        if (filtered.length === 0) {
          const tr = document.createElement('tr');
          const td = document.createElement('td');
          td.colSpan = 8;
          td.className = 'px-4 py-8 text-center text-slate-500';
          td.textContent = 'No packed box labels generated yet.';
          tr.appendChild(td);
          tbody.appendChild(tr);
          syncSelectionUI('boxes');
          return;
        }

        filtered.slice(0, 150).forEach(b => {
          const g = GRADE_META[b.grade] || GRADE_META.G1;
          const tr = document.createElement('tr');
          tr.className = 'hover:bg-slate-50';
          tr.appendChild(createSelectCell('boxes', b.boxBarcode));

          const tdBc = document.createElement('td');
          tdBc.className = 'px-3 py-2 font-mono font-bold text-slate-900 whitespace-nowrap';
          tdBc.textContent = b.boxBarcode;

          const tdModel = document.createElement('td');
          tdModel.className = 'px-3 py-2';
          const mTop = document.createElement('div');
          mTop.className = 'font-bold text-slate-800';
          mTop.textContent = b.modelCode;
          const mSub = document.createElement('div');
          mSub.className = 'text-[10px] text-slate-500 truncate max-w-[140px]';
          mSub.textContent = b.nameAr || b.nameEn;
          tdModel.appendChild(mTop);
          tdModel.appendChild(mSub);

          const tdGrade = document.createElement('td');
          tdGrade.className = 'px-3 py-2 whitespace-nowrap';
          const gSpan = document.createElement('span');
          gSpan.className = 'px-2 py-0.5 rounded-full border text-[10px] font-bold ' + g.badgeClass;
          gSpan.textContent = g.code;
          tdGrade.appendChild(gSpan);

          const tdQty = document.createElement('td');
          tdQty.className = 'px-3 py-2 font-mono font-bold text-slate-900 whitespace-nowrap';
          tdQty.textContent = String(b.piecesQty) + ' pcs';

          const tdPn = document.createElement('td');
          tdPn.className = 'px-3 py-2 font-mono text-[11px] whitespace-nowrap';
          if (b.productionNumber) {
            const pnBtn = document.createElement('button');
            pnBtn.type = 'button';
            pnBtn.dataset.openBatch = b.productionNumber;
            pnBtn.className = 'font-bold text-blue-700 hover:underline decoration-dotted';
            pnBtn.textContent = b.productionNumber;
            tdPn.appendChild(pnBtn);
          } else {
            tdPn.className += ' text-slate-400';
            tdPn.textContent = '—';
          }

          const tdDateNotes = document.createElement('td');
          tdDateNotes.className = 'px-3 py-2';
          const dDiv = document.createElement('div');
          dDiv.className = 'font-mono text-[11px] text-slate-600';
          dDiv.textContent = b.packDate;
          tdDateNotes.appendChild(dDiv);
          if (b.notes) {
            const nDiv = document.createElement('div');
            nDiv.className = 'text-[10px] text-slate-500 truncate max-w-[160px]';
            nDiv.title = b.notes;
            nDiv.textContent = b.notes;
            tdDateNotes.appendChild(nDiv);
          }

          const tdAct = document.createElement('td');
          tdAct.className = 'px-3 py-2 text-right whitespace-nowrap space-x-1';
          const pBtn = document.createElement('button');
          pBtn.type = 'button';
          pBtn.dataset.printBox = b.boxBarcode;
          pBtn.className = 'px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[10px] font-semibold';
          pBtn.textContent = 'Print';
          tdAct.appendChild(pBtn);
          if (can('boxes:manage')) {
            const dBtn = document.createElement('button');
            dBtn.type = 'button';
            dBtn.dataset.delBox = b.boxBarcode;
            dBtn.className = 'px-2 py-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-semibold';
            dBtn.textContent = 'Delete';
            tdAct.appendChild(dBtn);
          }

          tr.appendChild(tdBc);
          tr.appendChild(tdModel);
          tr.appendChild(tdGrade);
          tr.appendChild(tdQty);
          tr.appendChild(tdPn);
          tr.appendChild(tdDateNotes);
          tr.appendChild(tdAct);
          tbody.appendChild(tr);
        });
        syncSelectionUI('boxes');
      }

      function computeDailyBoxPlan() {
        const dateEl = document.getElementById('box-plan-date');
        const gradeEl = document.getElementById('box-plan-grade');
        const targetDate = (dateEl && dateEl.value) || getTodayISO();
        const gradeFilter = (gradeEl && gradeEl.value) || 'G1';

        const gradeAllowed = (g) => {
          if (gradeFilter === 'ALL') return true;
          if (gradeFilter === 'G1') return g === 'G1' || g === 'G2';
          if (gradeFilter === 'G1_ONLY') return g === 'G1';
          if (gradeFilter === 'G2_ONLY') return g === 'G2';
          if (gradeFilter === 'SC_ONLY') return g === 'SC';
          return true;
        };

        // Group daily scanned pieces by modelCode + grade
        const map = new Map();
        state.pieces.forEach(p => {
          if (p.status !== 'SCANNED') return;
          if (p.qcDate !== targetDate) return;
          if (!gradeAllowed(p.grade)) return;
          const key = p.modelCode + '__' + p.grade;
          if (!map.has(key)) {
            const m = findModel(p.modelCode);
            map.set(key, {
              key,
              modelCode: p.modelCode,
              nameEn: (m && m.nameEn) || p.nameEn || p.modelCode,
              nameAr: (m && m.nameAr) || p.nameAr || '',
              grade: p.grade,
              produced: 0,
              packed: 0,
              stdBoxQty: m ? m.stdBoxQty : null,
              productionNumber: p.productionNumber || ''
            });
          }
          const entry = map.get(key);
          entry.produced += 1;
          if (!entry.productionNumber && p.productionNumber) entry.productionNumber = p.productionNumber;
        });

        // Subtract pieces already packed in box labels on the same date
        state.boxLabels.forEach(b => {
          if (b.packDate !== targetDate) return;
          const key = b.modelCode + '__' + b.grade;
          if (map.has(key)) {
            map.get(key).packed += Number(b.piecesQty) || 0;
          }
        });

        return Array.from(map.values())
          .map(item => {
            const remaining = Math.max(0, item.produced - item.packed);
            let fullBoxes = 0;
            let partialQty = 0;
            let totalBoxes = 0;
            if (remaining > 0 && item.stdBoxQty && item.stdBoxQty > 0) {
              fullBoxes = Math.floor(remaining / item.stdBoxQty);
              partialQty = remaining % item.stdBoxQty;
              totalBoxes = fullBoxes + (partialQty > 0 ? 1 : 0);
            }
            return Object.assign(item, { targetDate, remaining, fullBoxes, partialQty, totalBoxes });
          })
          .sort((a, b) => (b.remaining - a.remaining) || a.modelCode.localeCompare(b.modelCode));
      }

      async function generatePlanRowBoxes(item, quiet) {
        if (!requirePerm('boxes:manage')) return [];
        if (!item || item.remaining <= 0) return [];
        if (!item.stdBoxQty || item.stdBoxQty < 1) {
          if (!quiet) showToast('Set Std Box Qty for ' + item.modelCode + ' first.', 'warning');
          return [];
        }
        const packDate = item.targetDate || getTodayISO();
        const pn = item.productionNumber || state.activeProductionNumber || '';
        const allCreated = [];

        const runCreate = async (piecesQty, boxCount, notes) => {
          if (backendOnline && window.InspectoAPI) {
            const created = await window.InspectoAPI.generateBoxes({
              modelCode: item.modelCode,
              packDate,
              grade: item.grade,
              piecesQty,
              boxCount,
              productionNumber: pn,
              notes,
              packer: state.inspectorName
            });
            if (Array.isArray(created)) {
              state.boxLabels = created.concat(state.boxLabels);
              created.forEach(c => allCreated.push(c.boxBarcode));
            }
            return;
          }
          // Offline fallback
          const m = findModel(item.modelCode);
          const mmyydd = isoToMMYYDD(packDate);
          const seqKey = 'BOX_' + item.modelCode + '_' + mmyydd;
          let lastSeq = state.sequences[seqKey] || 0;
          for (let i = 0; i < boxCount; i++) {
            lastSeq += 1;
            const bc = 'BOX-' + item.modelCode + '-' + mmyydd + '-' + item.grade + '-' + String(lastSeq).padStart(4, '0');
            state.boxLabels.unshift({
              boxBarcode: bc,
              modelCode: item.modelCode,
              material: (m && m.material) || 'Foam',
              nameEn: item.nameEn,
              nameAr: item.nameAr,
              grade: item.grade,
              packDate,
              productionNumber: pn,
              piecesQty,
              notes,
              packer: state.inspectorName,
              seq: lastSeq,
              createdAt: new Date().toISOString()
            });
            allCreated.push(bc);
          }
          state.sequences[seqKey] = lastSeq;
        };

        try {
          if (item.fullBoxes > 0) {
            await runCreate(item.stdBoxQty, item.fullBoxes, '');
          }
          if (item.partialQty > 0) {
            await runCreate(item.partialQty, 1, 'Partial box (' + item.partialQty + '/' + item.stdBoxQty + ')');
          }
        } catch (err) {
          if (!quiet) showToast((err && err.message) || 'Failed to generate boxes', 'error');
          return allCreated;
        }

        if (!quiet && allCreated.length > 0) {
          ui.currentBoxQueue = allCreated.concat(ui.currentBoxQueue);
          saveState();
          renderAll();
          showToast('Generated ' + allCreated.length + ' box label(s) for ' + item.modelCode + ' (' + item.grade + ').', 'success');
        }
        return allCreated;
      }

      function renderDailyBoxPlan() {
        const tbody = document.getElementById('box-plan-tbody');
        const genAllBtn = document.getElementById('btn-generate-all-plan-boxes');
        if (!tbody) return;

        const plan = computeDailyBoxPlan();
        const readyRows = plan.filter(r => r.remaining > 0 && r.totalBoxes > 0);
        if (genAllBtn) genAllBtn.disabled = readyRows.length === 0;

        tbody.replaceChildren();
        if (plan.length === 0) {
          const tr = document.createElement('tr');
          const td = document.createElement('td');
          td.colSpan = 8;
          td.className = 'px-4 py-6 text-center text-slate-500';
          td.textContent = 'No inspected pieces found for this date and grade filter. Scan pieces on Print & Scan first, or pick another date.';
          tr.appendChild(td);
          tbody.appendChild(tr);
          return;
        }

        plan.forEach(item => {
          const g = GRADE_META[item.grade] || GRADE_META.G1;
          const tr = document.createElement('tr');
          tr.className = 'hover:bg-slate-50';

          // Model
          const tdModel = document.createElement('td');
          tdModel.className = 'px-4 py-2.5';
          const mTop = document.createElement('div');
          mTop.className = 'font-mono font-bold text-slate-900';
          mTop.textContent = item.modelCode;
          const mSub = document.createElement('div');
          mSub.className = 'text-[11px] text-slate-500 truncate max-w-[180px]';
          mSub.textContent = item.nameAr || item.nameEn;
          tdModel.appendChild(mTop);
          tdModel.appendChild(mSub);

          // Grade
          const tdGrade = document.createElement('td');
          tdGrade.className = 'px-3 py-2.5 whitespace-nowrap';
          const gSpan = document.createElement('span');
          gSpan.className = 'px-2 py-0.5 rounded-full border text-[10px] font-bold ' + g.badgeClass;
          gSpan.textContent = g.code;
          tdGrade.appendChild(gSpan);

          // Produced / Packed / Remaining
          const tdProd = document.createElement('td');
          tdProd.className = 'px-3 py-2.5 text-right font-mono font-bold text-slate-900';
          tdProd.textContent = String(item.produced);

          const tdPacked = document.createElement('td');
          tdPacked.className = 'px-3 py-2.5 text-right font-mono text-emerald-700 font-semibold';
          tdPacked.textContent = String(item.packed);

          const tdRem = document.createElement('td');
          tdRem.className = 'px-3 py-2.5 text-right font-mono font-bold ' + (item.remaining > 0 ? 'text-blue-700' : 'text-slate-400');
          tdRem.textContent = String(item.remaining);

          // Inline Editable Std Box Qty
          const tdStd = document.createElement('td');
          tdStd.className = 'px-3 py-2.5 text-center';
          const stdInput = document.createElement('input');
          stdInput.type = 'number';
          stdInput.min = '1';
          stdInput.max = '10000';
          stdInput.dataset.stdBoxModel = item.modelCode;
          stdInput.value = item.stdBoxQty != null ? String(item.stdBoxQty) : '';
          stdInput.disabled = !can('models:manage');
          stdInput.placeholder = 'Set qty';
          stdInput.className = 'w-20 px-2 py-1 rounded-lg border border-slate-200 text-center font-mono text-xs font-bold disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-blue-500';
          tdStd.appendChild(stdInput);

          // Boxes Needed breakdown
          const tdBoxes = document.createElement('td');
          tdBoxes.className = 'px-3 py-2.5 text-xs';
          if (item.remaining === 0) {
            const done = document.createElement('span');
            done.className = 'px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold text-[10px]';
            done.textContent = '✓ All Packed';
            tdBoxes.appendChild(done);
          } else if (!item.stdBoxQty) {
            const hint = document.createElement('span');
            hint.className = 'text-amber-700 font-medium text-[11px]';
            hint.textContent = 'Enter Std Box Qty →';
            tdBoxes.appendChild(hint);
          } else {
            const parts = [];
            if (item.fullBoxes > 0) parts.push(item.fullBoxes + ' × ' + item.stdBoxQty + ' pcs');
            if (item.partialQty > 0) parts.push('1 × ' + item.partialQty + ' pcs (partial)');
            const bold = document.createElement('span');
            bold.className = 'font-bold text-slate-900';
            bold.textContent = item.totalBoxes + ' box' + (item.totalBoxes === 1 ? '' : 'es') + ' ';
            const detail = document.createElement('span');
            detail.className = 'text-[11px] text-slate-500 font-mono';
            detail.textContent = '(' + parts.join(' + ') + ')';
            tdBoxes.appendChild(bold);
            tdBoxes.appendChild(detail);
          }

          // Action button
          const tdAct = document.createElement('td');
          tdAct.className = 'px-4 py-2.5 text-right whitespace-nowrap';
          if (item.remaining > 0 && item.totalBoxes > 0 && can('boxes:manage')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold transition';
            btn.textContent = 'Generate ' + item.totalBoxes + ' Box' + (item.totalBoxes === 1 ? '' : 'es');
            btn.addEventListener('click', () => generatePlanRowBoxes(item, false));
            tdAct.appendChild(btn);
          } else {
            const dash = document.createElement('span');
            dash.className = 'text-slate-400';
            dash.textContent = '—';
            tdAct.appendChild(dash);
          }

          tr.appendChild(tdModel);
          tr.appendChild(tdGrade);
          tr.appendChild(tdProd);
          tr.appendChild(tdPacked);
          tr.appendChild(tdRem);
          tr.appendChild(tdStd);
          tr.appendChild(tdBoxes);
          tr.appendChild(tdAct);
          tbody.appendChild(tr);
        });
      }

      // =====================================================================
      // DAILY ARCHIVE BROWSER (BY DAY -> MODELS -> G2 & SCRAP REASONS)
      // =====================================================================
      function computeLocalDailyArchive() {
        const daysMap = new Map();
        state.pieces.forEach(p => {
          if (p.status !== 'SCANNED' || !p.qcDate) return;
          if (!daysMap.has(p.qcDate)) daysMap.set(p.qcDate, []);
          daysMap.get(p.qcDate).push(p);
        });

        return Array.from(daysMap.keys()).sort().reverse().map(dayStr => {
          const dayPieces = daysMap.get(dayStr);
          const total = dayPieces.length;
          const g1 = dayPieces.filter(p => p.grade === 'G1').length;
          const g2 = dayPieces.filter(p => p.grade === 'G2').length;
          const sc = dayPieces.filter(p => p.grade === 'SC').length;

          const byModel = new Map();
          dayPieces.forEach(p => {
            if (!byModel.has(p.modelCode)) {
              byModel.set(p.modelCode, {
                code: p.modelCode,
                nameEn: p.nameEn,
                nameAr: p.nameAr || '',
                material: p.material,
                G1: 0,
                G2: 0,
                SC: 0,
                total: 0,
                _g2Map: new Map(),
                _scMap: new Map(),
                defectPieces: []
              });
            }
            const m = byModel.get(p.modelCode);
            m[p.grade] = (m[p.grade] || 0) + 1;
            m.total += 1;
            if (p.grade === 'G2' || p.grade === 'SC') {
              const rLbl = (p.defectReason || '').trim() || 'Unspecified';
              const bucket = p.grade === 'G2' ? m._g2Map : m._scMap;
              bucket.set(rLbl, (bucket.get(rLbl) || 0) + 1);
              m.defectPieces.push({
                barcode: p.barcode,
                grade: p.grade,
                defectReason: p.defectReason || '',
                notes: p.notes || '',
                productionNumber: p.productionNumber || '',
                qcTime: p.qcTime || '',
                inspector: p.inspector || ''
              });
            }
          });

          const models = Array.from(byModel.values())
            .sort((a, b) => (b.total - a.total) || a.code.localeCompare(b.code))
            .map(m => {
              const mt = m.total;
              const g2Reasons = Array.from(m._g2Map.entries())
                .sort((a, b) => b[1] - a[1])
                .map(([reason, count]) => ({ reason, count }));
              const scReasons = Array.from(m._scMap.entries())
                .sort((a, b) => b[1] - a[1])
                .map(([reason, count]) => ({ reason, count }));
              return {
                code: m.code,
                nameEn: m.nameEn,
                nameAr: m.nameAr,
                material: m.material,
                G1: m.G1,
                G2: m.G2,
                SC: m.SC,
                total: mt,
                g1Pct: mt > 0 ? Math.round((m.G1 / mt) * 1000) / 10 : 0,
                g2Pct: mt > 0 ? Math.round((m.G2 / mt) * 1000) / 10 : 0,
                scPct: mt > 0 ? Math.round((m.SC / mt) * 1000) / 10 : 0,
                g2Reasons,
                scReasons,
                defectPieces: m.defectPieces
              };
            });

          return {
            date: dayStr,
            totalScanned: total,
            totalG1: g1,
            totalG2: g2,
            totalSC: sc,
            g1Pct: total > 0 ? Math.round((g1 / total) * 1000) / 10 : 0,
            g2Pct: total > 0 ? Math.round((g2 / total) * 1000) / 10 : 0,
            scPct: total > 0 ? Math.round((sc / total) * 1000) / 10 : 0,
            modelsCount: models.length,
            models
          };
        });
      }

      let cachedDailyArchive = [];

      function renderDailyArchiveDetail(dayObj) {
        const emptyEl = document.getElementById('daily-archive-detail-empty');
        const detailEl = document.getElementById('daily-archive-detail');
        if (!emptyEl || !detailEl) return;

        if (!dayObj) {
          emptyEl.classList.remove('hidden');
          detailEl.classList.add('hidden');
          return;
        }
        emptyEl.classList.add('hidden');
        detailEl.classList.remove('hidden');

        document.getElementById('da-day-title').textContent = dayObj.date;
        document.getElementById('da-day-sub').textContent = dayObj.modelsCount + ' model(s) inspected • ' + dayObj.totalScanned + ' total pieces';
        document.getElementById('da-kpi-total').textContent = dayObj.totalScanned;
        document.getElementById('da-kpi-g1').textContent = dayObj.totalG1;
        document.getElementById('da-kpi-g1-pct').textContent = dayObj.g1Pct + '%';
        document.getElementById('da-kpi-g2').textContent = dayObj.totalG2;
        document.getElementById('da-kpi-g2-pct').textContent = dayObj.g2Pct + '%';
        document.getElementById('da-kpi-sc').textContent = dayObj.totalSC;
        document.getElementById('da-kpi-sc-pct').textContent = dayObj.scPct + '%';

        const modelsTbody = document.getElementById('da-models-tbody');
        modelsTbody.replaceChildren();

        const renderReasonPills = (reasons, cls) => {
          const wrap = document.createElement('div');
          wrap.className = 'flex flex-wrap gap-1';
          if (!reasons || reasons.length === 0) {
            const dash = document.createElement('span');
            dash.className = 'text-slate-400';
            dash.textContent = '—';
            wrap.appendChild(dash);
            return wrap;
          }
          reasons.forEach(r => {
            const pill = document.createElement('span');
            pill.className = 'px-1.5 py-0.5 rounded border text-[10px] font-semibold ' + cls;
            pill.textContent = r.reason + ' ×' + r.count;
            wrap.appendChild(pill);
          });
          return wrap;
        };

        dayObj.models.forEach(m => {
          const tr = document.createElement('tr');
          const isSelectedModel = ui.archiveModelFilter === m.code;
          tr.className = 'hover:bg-slate-50 cursor-pointer ' + (isSelectedModel ? 'bg-blue-50/70' : '');
          tr.addEventListener('click', () => {
            ui.archiveModelFilter = (ui.archiveModelFilter === m.code) ? '' : m.code;
            renderDailyArchiveDetail(dayObj);
          });

          const tdModel = document.createElement('td');
          tdModel.className = 'px-4 py-2.5';
          const codeDiv = document.createElement('div');
          codeDiv.className = 'font-mono font-bold text-slate-900';
          codeDiv.textContent = m.code;
          const nameDiv = document.createElement('div');
          nameDiv.className = 'text-[11px] text-slate-500 truncate max-w-[170px]';
          nameDiv.textContent = m.nameAr || m.nameEn;
          tdModel.appendChild(codeDiv);
          tdModel.appendChild(nameDiv);

          const tdG1 = document.createElement('td');
          tdG1.className = 'px-2.5 py-2.5 text-right font-mono font-bold text-emerald-700 whitespace-nowrap';
          tdG1.textContent = m.G1 + ' (' + m.g1Pct + '%)';

          const tdG2 = document.createElement('td');
          tdG2.className = 'px-2.5 py-2.5 text-right font-mono font-bold text-amber-700 whitespace-nowrap';
          tdG2.textContent = m.G2 + (m.G2 > 0 ? ' (' + m.g2Pct + '%)' : '');

          const tdSC = document.createElement('td');
          tdSC.className = 'px-2.5 py-2.5 text-right font-mono font-bold text-rose-700 whitespace-nowrap';
          tdSC.textContent = m.SC + (m.SC > 0 ? ' (' + m.scPct + '%)' : '');

          const tdTot = document.createElement('td');
          tdTot.className = 'px-2.5 py-2.5 text-right font-mono font-bold text-slate-900';
          tdTot.textContent = String(m.total);

          const tdG2R = document.createElement('td');
          tdG2R.className = 'px-3 py-2.5';
          tdG2R.appendChild(renderReasonPills(m.g2Reasons, 'bg-amber-50 text-amber-800 border-amber-200'));

          const tdSCR = document.createElement('td');
          tdSCR.className = 'px-3 py-2.5';
          tdSCR.appendChild(renderReasonPills(m.scReasons, 'bg-rose-50 text-rose-800 border-rose-200'));

          tr.appendChild(tdModel);
          tr.appendChild(tdG1);
          tr.appendChild(tdG2);
          tr.appendChild(tdSC);
          tr.appendChild(tdTot);
          tr.appendChild(tdG2R);
          tr.appendChild(tdSCR);
          modelsTbody.appendChild(tr);
        });

        // Render G2 & Scrap pieces table
        const clearModelBtn = document.getElementById('btn-da-clear-model-filter');
        if (clearModelBtn) {
          clearModelBtn.classList.toggle('hidden', !ui.archiveModelFilter);
          if (ui.archiveModelFilter) clearModelBtn.textContent = 'Model: ' + ui.archiveModelFilter + ' ×';
        }
        const gradeF = (document.getElementById('da-defect-grade-filter') && document.getElementById('da-defect-grade-filter').value) || 'ALL';
        const defectRows = [];
        dayObj.models.forEach(m => {
          if (ui.archiveModelFilter && m.code !== ui.archiveModelFilter) return;
          (m.defectPieces || []).forEach(dp => {
            if (gradeF !== 'ALL' && dp.grade !== gradeF) return;
            defectRows.push(Object.assign({ modelCode: m.code, nameAr: m.nameAr, nameEn: m.nameEn }, dp));
          });
        });

        document.getElementById('da-defects-count').textContent = defectRows.length;
        const defTbody = document.getElementById('da-defects-tbody');
        defTbody.replaceChildren();

        if (defectRows.length === 0) {
          const tr = document.createElement('tr');
          const td = document.createElement('td');
          td.colSpan = 6;
          td.className = 'px-4 py-6 text-center text-slate-500';
          td.textContent = 'No Second Grade (G2) or Scrap (SC) pieces recorded for this selection.';
          tr.appendChild(td);
          defTbody.appendChild(tr);
          return;
        }

        defectRows.forEach(dp => {
          const g = GRADE_META[dp.grade] || GRADE_META.G2;
          const tr = document.createElement('tr');
          tr.className = 'hover:bg-slate-50';

          const tdBc = document.createElement('td');
          tdBc.className = 'px-4 py-2 font-mono font-bold whitespace-nowrap';
          const bcBtn = document.createElement('button');
          bcBtn.type = 'button';
          bcBtn.dataset.traceBc = dp.barcode;
          bcBtn.className = 'text-blue-700 hover:underline decoration-dotted';
          bcBtn.textContent = dp.barcode;
          tdBc.appendChild(bcBtn);

          const tdM = document.createElement('td');
          tdM.className = 'px-3 py-2';
          tdM.textContent = dp.modelCode + ' — ' + (dp.nameAr || dp.nameEn);

          const tdG = document.createElement('td');
          tdG.className = 'px-3 py-2 whitespace-nowrap';
          const gBadge = document.createElement('span');
          gBadge.className = 'px-2 py-0.5 rounded-full border text-[10px] font-bold ' + g.badgeClass;
          gBadge.textContent = g.code;
          tdG.appendChild(gBadge);

          const tdR = document.createElement('td');
          tdR.className = 'px-3 py-2';
          const rMain = document.createElement('div');
          rMain.className = 'font-semibold ' + (dp.defectReason ? 'text-slate-800' : 'text-slate-400 italic');
          rMain.textContent = dp.defectReason || 'Unspecified';
          tdR.appendChild(rMain);
          if (dp.notes) {
            const rNote = document.createElement('div');
            rNote.className = 'text-[10px] text-slate-500';
            rNote.textContent = dp.notes;
            tdR.appendChild(rNote);
          }

          const tdPn = document.createElement('td');
          tdPn.className = 'px-3 py-2 font-mono text-[11px] whitespace-nowrap';
          if (dp.productionNumber) {
            const pnBtn = document.createElement('button');
            pnBtn.type = 'button';
            pnBtn.dataset.openBatch = dp.productionNumber;
            pnBtn.className = 'font-bold text-blue-700 hover:underline decoration-dotted';
            pnBtn.textContent = dp.productionNumber;
            tdPn.appendChild(pnBtn);
          } else {
            tdPn.className += ' text-slate-400';
            tdPn.textContent = '—';
          }

          const tdAct = document.createElement('td');
          tdAct.className = 'px-3 py-2 text-right whitespace-nowrap';
          if (can('scan:create')) {
            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.dataset.editDefect = dp.barcode;
            editBtn.className = 'px-2 py-0.5 rounded border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-semibold';
            editBtn.textContent = dp.defectReason ? 'Edit Reason' : '+ Add Reason';
            tdAct.appendChild(editBtn);
          } else {
            const dash = document.createElement('span');
            dash.className = 'text-slate-400';
            dash.textContent = '—';
            tdAct.appendChild(dash);
          }

          tr.appendChild(tdBc);
          tr.appendChild(tdM);
          tr.appendChild(tdG);
          tr.appendChild(tdR);
          tr.appendChild(tdPn);
          tr.appendChild(tdAct);
          defTbody.appendChild(tr);
        });
      }

      function renderDailyArchiveUI() {
        const listEl = document.getElementById('daily-archive-list');
        const countBadge = document.getElementById('daily-archive-days-count');
        const daysBadge = document.getElementById('archive-days-badge');
        const searchEl = document.getElementById('daily-archive-search');

        const archive = computeLocalDailyArchive();
        cachedDailyArchive = archive;
        if (countBadge) countBadge.textContent = archive.length;
        if (daysBadge) daysBadge.textContent = archive.length + ' day' + (archive.length === 1 ? '' : 's');
        if (!listEl) return;

        const search = (searchEl ? searchEl.value : '').trim().toLowerCase();
        const filtered = archive.filter(d => {
          if (!search) return true;
          if (d.date.toLowerCase().includes(search)) return true;
          return d.models.some(m =>
            m.code.toLowerCase().includes(search) ||
            (m.nameEn && m.nameEn.toLowerCase().includes(search)) ||
            (m.nameAr && m.nameAr.toLowerCase().includes(search))
          );
        });

        listEl.replaceChildren();
        if (filtered.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'p-6 text-center text-xs text-slate-500';
          empty.textContent = 'No completed days found yet.';
          listEl.appendChild(empty);
          renderDailyArchiveDetail(null);
          return;
        }

        if (!ui.selectedArchiveDay || !filtered.some(d => d.date === ui.selectedArchiveDay)) {
          ui.selectedArchiveDay = filtered[0].date;
          ui.archiveModelFilter = '';
        }

        filtered.forEach(day => {
          const active = day.date === ui.selectedArchiveDay;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'w-full text-left px-4 py-3 transition flex flex-col gap-1.5 ' + (active ? 'bg-blue-50/70 border-l-4 border-blue-600' : 'hover:bg-slate-50');
          btn.addEventListener('click', () => {
            ui.selectedArchiveDay = day.date;
            ui.archiveModelFilter = '';
            renderDailyArchiveUI();
          });

          const top = document.createElement('div');
          top.className = 'flex items-center justify-between gap-2';
          const dateSpan = document.createElement('span');
          dateSpan.className = 'font-mono text-xs font-extrabold text-slate-900';
          dateSpan.textContent = day.date;
          const totSpan = document.createElement('span');
          totSpan.className = 'px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold';
          totSpan.textContent = day.totalScanned + ' pcs • ' + day.modelsCount + ' models';
          top.appendChild(dateSpan);
          top.appendChild(totSpan);

          const gradesRow = document.createElement('div');
          gradesRow.className = 'flex flex-wrap items-center gap-2 text-[10px] font-bold';
          const g1s = document.createElement('span');
          g1s.className = 'text-emerald-700';
          g1s.textContent = 'G1: ' + day.totalG1 + ' (' + day.g1Pct + '%)';
          const g2s = document.createElement('span');
          g2s.className = 'text-amber-700';
          g2s.textContent = 'G2: ' + day.totalG2 + ' (' + day.g2Pct + '%)';
          const scs = document.createElement('span');
          scs.className = 'text-rose-700';
          scs.textContent = 'SC: ' + day.totalSC + ' (' + day.scPct + '%)';
          gradesRow.appendChild(g1s);
          gradesRow.appendChild(g2s);
          gradesRow.appendChild(scs);

          btn.appendChild(top);
          btn.appendChild(gradesRow);
          listEl.appendChild(btn);
        });

        const selectedObj = filtered.find(d => d.date === ui.selectedArchiveDay) || filtered[0];
        renderDailyArchiveDetail(selectedObj);
      }

      function switchReportSubView(sub) {
        ui.reportSubView = sub;
        document.querySelectorAll('.report-sub-btn').forEach(btn => {
          const active = btn.dataset.reportSub === sub;
          btn.classList.toggle('active', active);
          btn.classList.toggle('text-slate-600', !active);
        });
        const sumEl = document.getElementById('report-sub-summary');
        const archEl = document.getElementById('report-sub-archive');
        if (sumEl) sumEl.classList.toggle('hidden', sub !== 'summary');
        if (archEl) archEl.classList.toggle('hidden', sub !== 'archive');
        if (sub === 'archive') renderDailyArchiveUI();
        else renderReport();
        if (window.lucide) window.lucide.createIcons();
      }

      // =====================================================================
      // ADMIN USER & ACCESS MANAGEMENT CONSOLE
      // =====================================================================
      let adminUsersCache = [];
      let permissionsCatalogCache = null;

      function generateReadablePassword() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
        const arr = new Uint32Array(10);
        if (window.crypto && window.crypto.getRandomValues) {
          window.crypto.getRandomValues(arr);
        } else {
          for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 100000);
        }
        let out = '';
        for (let i = 0; i < arr.length; i++) out += chars[arr[i] % chars.length];
        return out;
      }

      async function loadAdminUsersData() {
        if (!window.InspectoAPI || !window.InspectoAuth || !window.InspectoAuth.isAdmin()) return;
        try {
          const [users, catalog] = await Promise.all([
            window.InspectoAPI.listUsers(),
            permissionsCatalogCache ? Promise.resolve(permissionsCatalogCache) : window.InspectoAPI.getPermissionsCatalog()
          ]);
          adminUsersCache = Array.isArray(users) ? users : [];
          permissionsCatalogCache = catalog;
          renderAdminUsersTable();
        } catch (err) {
          showToast((err && err.message) || 'Failed to load users', 'error');
        }
      }

      function renderAdminUsersTable() {
        const tbody = document.getElementById('admin-users-tbody');
        if (!tbody) return;
        const me = window.InspectoAuth ? window.InspectoAuth.getUser() : null;
        const activeCount = adminUsersCache.filter(u => u.is_active).length;
        const inactiveCount = adminUsersCache.length - activeCount;
        const actEl = document.getElementById('admin-active-users-badge');
        const inactEl = document.getElementById('admin-inactive-users-badge');
        if (actEl) actEl.textContent = activeCount + ' Active';
        if (inactEl) inactEl.textContent = inactiveCount + ' Deactivated';

        const roleCls = {
          admin: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          supervisor: 'bg-blue-50 text-blue-700 border-blue-200',
          operator: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          warehouse: 'bg-amber-50 text-amber-800 border-amber-200',
          viewer: 'bg-slate-100 text-slate-700 border-slate-200'
        };

        tbody.replaceChildren();
        if (adminUsersCache.length === 0) {
          const tr = document.createElement('tr');
          const td = document.createElement('td');
          td.colSpan = 6;
          td.className = 'px-4 py-8 text-center text-slate-500';
          td.textContent = 'No users found.';
          tr.appendChild(td);
          tbody.appendChild(tr);
          return;
        }

        adminUsersCache.forEach(u => {
          const isSelf = me && Number(me.user_id) === Number(u.user_id);
          const tr = document.createElement('tr');
          tr.className = 'hover:bg-slate-50';

          // Full name & @username
          const tdName = document.createElement('td');
          tdName.className = 'px-4 py-2.5';
          const topLine = document.createElement('div');
          topLine.className = 'flex items-center gap-1.5';
          const fn = document.createElement('span');
          fn.className = 'font-bold text-slate-900';
          fn.textContent = u.full_name;
          topLine.appendChild(fn);
          if (isSelf) {
            const you = document.createElement('span');
            you.className = 'px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold uppercase';
            you.textContent = 'You';
            topLine.appendChild(you);
          }
          const un = document.createElement('div');
          un.className = 'font-mono text-[11px] text-slate-500';
          un.textContent = '@' + u.username;
          tdName.appendChild(topLine);
          tdName.appendChild(un);

          // Role badge
          const tdRole = document.createElement('td');
          tdRole.className = 'px-3 py-2.5 whitespace-nowrap';
          const rSpan = document.createElement('span');
          rSpan.className = 'px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ' + (roleCls[u.role] || roleCls.viewer);
          rSpan.textContent = u.role;
          tdRole.appendChild(rSpan);

          // Permissions summary
          const tdPerms = document.createElement('td');
          tdPerms.className = 'px-3 py-2.5';
          if (u.role === 'admin') {
            const allSpan = document.createElement('span');
            allSpan.className = 'px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold';
            allSpan.textContent = 'All Access';
            tdPerms.appendChild(allSpan);
          } else {
            const perms = Array.isArray(u.permissions) ? u.permissions : [];
            const wrap = document.createElement('div');
            wrap.className = 'flex flex-wrap gap-1 max-w-xs';
            perms.slice(0, 4).forEach(pk => {
              const pPill = document.createElement('span');
              pPill.className = 'px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px]';
              pPill.textContent = pk;
              wrap.appendChild(pPill);
            });
            if (perms.length > 4) {
              const more = document.createElement('span');
              more.className = 'px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold';
              more.textContent = '+' + (perms.length - 4) + ' more';
              more.title = perms.join(', ');
              wrap.appendChild(more);
            }
            if (perms.length === 0) {
              const none = document.createElement('span');
              none.className = 'text-slate-400 italic';
              none.textContent = 'No permissions';
              wrap.appendChild(none);
            }
            tdPerms.appendChild(wrap);
          }

          // Status
          const tdStatus = document.createElement('td');
          tdStatus.className = 'px-3 py-2.5 whitespace-nowrap';
          const stSpan = document.createElement('span');
          stSpan.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold ' + (u.is_active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200');
          stSpan.textContent = u.is_active ? 'Active' : 'Deactivated';
          tdStatus.appendChild(stSpan);

          // Last Login
          const tdLogin = document.createElement('td');
          tdLogin.className = 'px-3 py-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap';
          tdLogin.textContent = u.last_login_at ? u.last_login_at.slice(0, 16).replace('T', ' ') : 'Never';

          // Actions
          const tdAct = document.createElement('td');
          tdAct.className = 'px-4 py-2.5 text-right whitespace-nowrap space-x-1';

          const editBtn = document.createElement('button');
          editBtn.type = 'button';
          editBtn.dataset.adminEditUser = String(u.user_id);
          editBtn.className = 'px-2 py-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold';
          editBtn.textContent = 'Edit Access';
          tdAct.appendChild(editBtn);

          const resetBtn = document.createElement('button');
          resetBtn.type = 'button';
          resetBtn.dataset.adminResetPw = String(u.user_id);
          resetBtn.className = 'px-2 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold';
          resetBtn.textContent = 'Reset PW';
          tdAct.appendChild(resetBtn);

          const toggleBtn = document.createElement('button');
          toggleBtn.type = 'button';
          toggleBtn.dataset.adminToggleActive = String(u.user_id);
          toggleBtn.disabled = Boolean(isSelf);
          toggleBtn.title = isSelf ? 'Cannot deactivate your own admin account' : (u.is_active ? 'Deactivate user immediately' : 'Activate user');
          toggleBtn.className = 'px-2 py-1 rounded-lg border text-[11px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed ' + (u.is_active ? 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700' : 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700');
          toggleBtn.textContent = u.is_active ? 'Deactivate' : 'Activate';
          tdAct.appendChild(toggleBtn);

          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.dataset.adminDelUser = String(u.user_id);
          delBtn.disabled = Boolean(isSelf);
          delBtn.title = isSelf ? 'Cannot delete your own admin account' : 'Delete user permanently';
          delBtn.className = 'px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed';
          delBtn.textContent = 'Delete';
          tdAct.appendChild(delBtn);

          tr.appendChild(tdName);
          tr.appendChild(tdRole);
          tr.appendChild(tdPerms);
          tr.appendChild(tdStatus);
          tr.appendChild(tdLogin);
          tr.appendChild(tdAct);
          tbody.appendChild(tr);
        });
      }

      function renderAdminPermissionCheckboxes(selectedPerms, isAdminRole) {
        const container = document.getElementById('au-permissions-groups');
        const lockNote = document.getElementById('au-admin-lock-note');
        if (!container || !permissionsCatalogCache) return;
        if (lockNote) lockNote.classList.toggle('hidden', !isAdminRole);

        const permSet = new Set(selectedPerms || []);
        const grouped = new Map();
        (permissionsCatalogCache.permissions || []).forEach(p => {
          if (!grouped.has(p.group)) grouped.set(p.group, []);
          grouped.get(p.group).push(p);
        });

        container.replaceChildren();
        grouped.forEach((items, groupName) => {
          const box = document.createElement('div');
          box.className = 'rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2';
          const hdr = document.createElement('div');
          hdr.className = 'text-[10px] uppercase font-bold tracking-wider text-slate-500';
          hdr.textContent = groupName;
          box.appendChild(hdr);

          const grid = document.createElement('div');
          grid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2';
          items.forEach(p => {
            const lbl = document.createElement('label');
            lbl.className = 'flex items-start gap-2 text-xs cursor-pointer select-none';
            const chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.className = 'au-perm-chk mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500';
            chk.value = p.key;
            chk.checked = isAdminRole ? true : permSet.has(p.key);
            chk.disabled = Boolean(isAdminRole);

            const txtWrap = document.createElement('div');
            const title = document.createElement('div');
            title.className = 'font-semibold text-slate-800';
            title.textContent = p.label;
            const desc = document.createElement('div');
            desc.className = 'text-[10px] text-slate-500 leading-tight';
            desc.textContent = p.description;
            txtWrap.appendChild(title);
            txtWrap.appendChild(desc);

            lbl.appendChild(chk);
            lbl.appendChild(txtWrap);
            grid.appendChild(lbl);
          });
          box.appendChild(grid);
          container.appendChild(box);
        });
      }

      async function openAdminUserModal(user) {
        if (!permissionsCatalogCache && window.InspectoAPI) {
          try { permissionsCatalogCache = await window.InspectoAPI.getPermissionsCatalog(); } catch (_) {}
        }
        const modal = document.getElementById('admin-user-modal');
        const isEdit = Boolean(user);
        document.getElementById('au-modal-title').textContent = isEdit ? ('Edit Access — @' + user.username) : 'Create User Account';
        document.getElementById('au-edit-user-id').value = isEdit ? String(user.user_id) : '';
        document.getElementById('au-fullname-input').value = isEdit ? user.full_name : '';
        const unInput = document.getElementById('au-username-input');
        unInput.value = isEdit ? user.username : '';
        unInput.readOnly = isEdit;

        const pwWrap = document.getElementById('au-password-wrap');
        const pwInput = document.getElementById('au-password-input');
        pwWrap.classList.toggle('hidden', isEdit);
        pwInput.required = !isEdit;
        pwInput.value = isEdit ? '' : generateReadablePassword();

        const role = isEdit ? user.role : 'operator';
        document.getElementById('au-role-select').value = role;
        document.getElementById('au-active-chk').checked = isEdit ? Boolean(user.is_active) : true;

        const presetPerms = (permissionsCatalogCache && permissionsCatalogCache.role_presets && permissionsCatalogCache.role_presets[role]) || [];
        renderAdminPermissionCheckboxes(isEdit ? (user.permissions || []) : presetPerms, role === 'admin');
        modal.classList.remove('hidden');
      }

      function openAdminResetPwModal(user) {
        if (!user) return;
        document.getElementById('arp-title').textContent = 'Reset Password — @' + user.username;
        document.getElementById('arp-user-id').value = String(user.user_id);
        document.getElementById('arp-password-input').value = generateReadablePassword();
        document.getElementById('admin-reset-pw-modal').classList.remove('hidden');
      }

      // =====================================================================
      // ADMIN ACTIVITY AUDIT LOG CONSOLE
      // =====================================================================
      const AUDIT_LIMIT = 50;
      let auditOffset = 0;
      let auditTotal = 0;

      function getAuditFilters() {
        return {
          username: (document.getElementById('audit-filter-username') && document.getElementById('audit-filter-username').value.trim()) || '',
          action: (document.getElementById('audit-filter-action') && document.getElementById('audit-filter-action').value) || '',
          entity_type: (document.getElementById('audit-filter-entity') && document.getElementById('audit-filter-entity').value) || '',
          date_from: (document.getElementById('audit-filter-from') && document.getElementById('audit-filter-from').value) || '',
          date_to: (document.getElementById('audit-filter-to') && document.getElementById('audit-filter-to').value) || '',
          search: (document.getElementById('audit-filter-search') && document.getElementById('audit-filter-search').value.trim()) || '',
          limit: AUDIT_LIMIT,
          offset: auditOffset
        };
      }

      function auditActionBadgeClass(action) {
        const a = String(action || '');
        if (a.endsWith('.created')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (a.endsWith('.deleted')) return 'bg-rose-50 text-rose-700 border-rose-200';
        if (a.endsWith('.updated') || a.endsWith('.archived') || a.endsWith('.password_reset') || a.endsWith('.password_changed')) {
          return 'bg-amber-50 text-amber-800 border-amber-200';
        }
        if (a === 'report.exported') return 'bg-blue-50 text-blue-700 border-blue-200';
        if (a.startsWith('user.') || a.startsWith('auth.')) return 'bg-purple-50 text-purple-700 border-purple-200';
        return 'bg-slate-100 text-slate-700 border-slate-200';
      }

      async function loadAndRenderAuditLogs() {
        if (!window.InspectoAPI || !window.InspectoAuth || !window.InspectoAuth.isAdmin()) return;
        const tbody = document.getElementById('audit-logs-tbody');
        if (!tbody) return;

        try {
          const res = await window.InspectoAPI.listAuditLogs(getAuditFilters());
          const items = (res && Array.isArray(res.items)) ? res.items : [];
          auditTotal = (res && Number(res.total)) || 0;

          const totalBadge = document.getElementById('audit-total-badge');
          if (totalBadge) totalBadge.textContent = auditTotal + ' event' + (auditTotal === 1 ? '' : 's');

          const pageNum = Math.floor(auditOffset / AUDIT_LIMIT) + 1;
          const totalPages = Math.max(1, Math.ceil(auditTotal / AUDIT_LIMIT));
          const pageInfo = document.getElementById('audit-page-info');
          if (pageInfo) pageInfo.textContent = 'Page ' + pageNum + ' of ' + totalPages + ' (' + auditTotal + ' matching events)';
          const prevBtn = document.getElementById('btn-audit-prev');
          const nextBtn = document.getElementById('btn-audit-next');
          if (prevBtn) prevBtn.disabled = auditOffset <= 0;
          if (nextBtn) nextBtn.disabled = (auditOffset + AUDIT_LIMIT) >= auditTotal;

          tbody.replaceChildren();
          if (items.length === 0) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = 6;
            td.className = 'px-4 py-8 text-center text-slate-500';
            td.textContent = 'No audit events match the current filters.';
            tr.appendChild(td);
            tbody.appendChild(tr);
            return;
          }

          items.forEach(ev => {
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-slate-50 align-top';

            // Timestamp (local formatted)
            const tdTime = document.createElement('td');
            tdTime.className = 'px-4 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap';
            try {
              tdTime.textContent = new Date(ev.created_at).toLocaleString();
            } catch (_) {
              tdTime.textContent = ev.created_at;
            }

            // Actor (Full Name + @username)
            const tdActor = document.createElement('td');
            tdActor.className = 'px-3 py-2.5 whitespace-nowrap';
            const fnDiv = document.createElement('div');
            fnDiv.className = 'font-semibold text-slate-800';
            fnDiv.textContent = ev.actor_full_name;
            const unDiv = document.createElement('div');
            unDiv.className = 'font-mono text-[10px] text-slate-500';
            unDiv.textContent = '@' + ev.actor_username;
            tdActor.appendChild(fnDiv);
            tdActor.appendChild(unDiv);

            // Color-coded Action badge
            const tdAction = document.createElement('td');
            tdAction.className = 'px-3 py-2.5 whitespace-nowrap';
            const aBadge = document.createElement('span');
            aBadge.className = 'px-2 py-0.5 rounded-full border font-mono text-[10px] font-bold ' + auditActionBadgeClass(ev.action);
            aBadge.textContent = ev.action;
            tdAction.appendChild(aBadge);

            // Entity
            const tdEntity = document.createElement('td');
            tdEntity.className = 'px-3 py-2.5 whitespace-nowrap';
            const eType = document.createElement('span');
            eType.className = 'px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold uppercase mr-1.5';
            eType.textContent = ev.entity_type;
            const eId = document.createElement('span');
            eId.className = 'font-mono font-bold text-slate-900';
            eId.textContent = ev.entity_id || '—';
            tdEntity.appendChild(eType);
            tdEntity.appendChild(eId);

            // IP Address
            const tdIp = document.createElement('td');
            tdIp.className = 'px-3 py-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap';
            tdIp.textContent = ev.ip_address || '—';

            // Expandable Details
            const tdDet = document.createElement('td');
            tdDet.className = 'px-4 py-2.5';
            if (ev.details && Object.keys(ev.details).length > 0) {
              const detailsEl = document.createElement('details');
              detailsEl.className = 'text-[11px]';
              const summary = document.createElement('summary');
              summary.className = 'cursor-pointer font-semibold text-blue-700 hover:underline select-none';
              summary.textContent = 'View details (' + Object.keys(ev.details).length + ')';
              const pre = document.createElement('pre');
              pre.className = 'mt-1.5 p-2 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[10px] text-slate-700 overflow-x-auto max-w-sm';
              pre.textContent = JSON.stringify(ev.details, null, 2);
              detailsEl.appendChild(summary);
              detailsEl.appendChild(pre);
              tdDet.appendChild(detailsEl);
            } else {
              const dash = document.createElement('span');
              dash.className = 'text-slate-400';
              dash.textContent = '—';
              tdDet.appendChild(dash);
            }

            tr.appendChild(tdTime);
            tr.appendChild(tdActor);
            tr.appendChild(tdAction);
            tr.appendChild(tdEntity);
            tr.appendChild(tdIp);
            tr.appendChild(tdDet);
            tbody.appendChild(tr);
          });
        } catch (err) {
          showToast((err && err.message) || 'Failed to load audit logs', 'error');
        }
      }

      function renderAll() {
        document.getElementById('nav-inspector-name').textContent = state.inspectorName;
        renderActiveBatchBar();
        renderModelDropdown();
        renderBatchPreview();
        renderWorkstationKPIsAndFeed();
        renderRegistryTable();
        renderModelsTable();
        const navBoxes = document.getElementById('nav-boxes-count');
        if (navBoxes) navBoxes.textContent = state.boxLabels.length;
        if (ui.activeTab === 'materials') {
          renderBatchesTable();
          renderRawMaterialsTable();
        }
        if (ui.activeTab === 'boxes') {
          renderDailyBoxPlan();
          renderBoxModelDropdown();
          renderBoxProdNumDropdown();
          renderBoxPreview();
          renderBoxesTable();
        }
        if (ui.activeTab === 'report') {
          if (ui.reportSubView === 'archive') renderDailyArchiveUI();
          else renderReport();
        }
        const daCountBadge = document.getElementById('daily-archive-days-count');
        if (daCountBadge) daCountBadge.textContent = computeLocalDailyArchive().length;
        if (ui.activeTab === 'admin-users') loadAdminUsersData();
        if (ui.activeTab === 'admin-audit-logs') loadAndRenderAuditLogs();
        if (ui.activeTab === 'control-sheet') renderControlSheet();
        if (window.InspectoAuth) window.InspectoAuth.applyPermissionGates(document);
        if (window.lucide) window.lucide.createIcons();
      }

      function switchTab(tabName) {
        if (!canAccessTab(tabName)) {
          showToast('You do not have permission to access this section.', 'warning');
          return;
        }
        ui.activeTab = tabName;
        document.querySelectorAll('.tab-btn').forEach(btn => {
          const active = btn.dataset.tab === tabName;
          btn.classList.toggle('active', active);
          if (!active) {
            btn.classList.add('text-slate-600');
          } else {
            btn.classList.remove('text-slate-600');
          }
        });
        document.querySelectorAll('.tab-pane').forEach(p => {
          p.classList.toggle('hidden', p.id !== 'pane-' + tabName);
        });
        if (tabName === 'materials') {
          renderBatchesTable();
          renderRawMaterialsTable();
        }
        if (tabName === 'boxes') {
          renderDailyBoxPlan();
          renderBoxModelDropdown();
          renderBoxProdNumDropdown();
          renderBoxPreview();
          renderBoxesTable();
        }
        if (tabName === 'report') {
          if (ui.reportSubView === 'archive') renderDailyArchiveUI();
          else renderReport();
        }
        if (tabName === 'admin-users') loadAdminUsersData();
        if (tabName === 'admin-audit-logs') { auditOffset = 0; loadAndRenderAuditLogs(); }
        if (tabName === 'control-sheet') renderControlSheet();
        if (tabName === 'workstation' && document.getElementById('chk-autofocus').checked) {
          setTimeout(() => document.getElementById('scanner-input').focus(), 50);
        }
        if (window.lucide) window.lucide.createIcons();
      }

      function updateThemeUI() {
        const isDark = document.documentElement.classList.contains('dark');
        const tr = (k, fb) => (window.InspectoI18n ? window.InspectoI18n.t(k) : fb);
        document.getElementById('theme-toggle-label').textContent = isDark ? tr('themeLight', 'Light') : tr('themeDark', 'Dark');
        document.getElementById('theme-toggle-icon').innerHTML = isDark
          ? '<i data-lucide="sun" class="w-3.5 h-3.5 text-amber-400"></i>'
          : '<i data-lucide="moon" class="w-3.5 h-3.5"></i>';
        if (window.lucide) window.lucide.createIcons();
        if (ui.activeTab === 'report') {
          if (ui.reportSubView === 'archive') renderDailyArchiveUI();
          else renderReport();
        }
        const daCountBadge = document.getElementById('daily-archive-days-count');
        if (daCountBadge) daCountBadge.textContent = computeLocalDailyArchive().length;
      }

      function updateSoundUI() {
        const btn = document.getElementById('btn-sound-toggle');
        const lbl = document.getElementById('sound-toggle-label');
        const tr = (k, fb) => (window.InspectoI18n ? window.InspectoI18n.t(k) : fb);
        lbl.textContent = state.soundOn ? tr('beepOn', 'Beep On') : tr('beepMuted', 'Muted');
        const icon = btn.querySelector('svg, i');
        if (icon) {
          icon.outerHTML = state.soundOn
            ? '<i data-lucide="volume-2" class="w-3.5 h-3.5 text-emerald-600"></i>'
            : '<i data-lucide="volume-x" class="w-3.5 h-3.5 text-slate-400"></i>';
        }
        if (window.lucide) window.lucide.createIcons();
      }

      function setGradeSelection(grade) {
        ui.genGrade = grade;
        document.querySelectorAll('.grade-btn').forEach(btn => {
          const g = btn.dataset.grade;
          const active = g === grade;
          btn.className = 'grade-btn px-3 py-2.5 rounded-xl text-xs font-bold transition flex flex-col items-center gap-0.5 ' + (
            active
              ? (g === 'G1' ? 'border-2 border-emerald-600 bg-emerald-50 text-emerald-800'
                 : g === 'G2' ? 'border-2 border-amber-500 bg-amber-50 text-amber-800'
                 : 'border-2 border-rose-600 bg-rose-50 text-rose-800')
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          );
        });
        const defWrap = document.getElementById('gen-defect-wrap');
        defWrap.classList.toggle('hidden', grade === 'G1');
      }

      // =====================================================================
      // 7. EVENT BINDINGS & INIT
      // =====================================================================
      function bindEvents() {
        // Tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
          btn.addEventListener('click', () => switchTab(btn.dataset.tab));
        });

        // Language Selector (English / Arabic)
        const langSelect = document.getElementById('lang-select');
        if (langSelect && window.InspectoI18n) {
          langSelect.value = window.InspectoI18n.getLang();
          langSelect.addEventListener('change', (e) => {
            window.InspectoI18n.setLang(e.target.value);
            updateThemeUI();
            updateSoundUI();
            renderAll();
            showToast(window.InspectoI18n.t('langSwitched'), 'info');
          });
        }

        // Theme & Sound
        document.getElementById('btn-theme-toggle').addEventListener('click', () => {
          document.documentElement.classList.toggle('dark');
          try {
            localStorage.setItem('inspecto_theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
          } catch (_) {}
          updateThemeUI();
        });

        document.getElementById('btn-sound-toggle').addEventListener('click', () => {
          state.soundOn = !state.soundOn;
          saveState();
          updateSoundUI();
        });

        // Generator Material Pills
        document.querySelectorAll('[data-gen-mat]').forEach(btn => {
          btn.addEventListener('click', () => {
            ui.genMaterial = btn.dataset.genMat;
            document.querySelectorAll('[data-gen-mat]').forEach(b => b.classList.toggle('active', b === btn));
            renderModelDropdown();
          });
        });

        document.getElementById('gen-model-search').addEventListener('input', renderModelDropdown);
        document.getElementById('gen-model-select').addEventListener('change', renderSelectedModelInfo);

        // Grade Selector
        document.querySelectorAll('.grade-btn').forEach(btn => {
          btn.addEventListener('click', () => setGradeSelection(btn.dataset.grade));
        });

        // Generate / Print / Scan All / Clear Batch
        document.getElementById('btn-generate-labels').addEventListener('click', generateBarcodeBatch);
        document.getElementById('btn-print-batch').addEventListener('click', () => printLabels(ui.currentBatchBarcodes));
        const btnPrintAllPieceQ = document.getElementById('btn-print-all-piece-queue');
        if (btnPrintAllPieceQ) btnPrintAllPieceQ.addEventListener('click', () => printLabels(ui.currentBatchBarcodes));
        document.getElementById('btn-scan-all-batch').addEventListener('click', () => {
          let count = 0;
          ui.currentBatchBarcodes.forEach(bc => {
            const p = state.pieces.find(x => x.barcode === bc);
            if (p && p.status !== 'SCANNED') {
              processScan(bc, 'record');
              count++;
            }
          });
          if (count > 0) showToast('Recorded ' + count + ' piece(s) from current batch.', 'success');
        });
        document.getElementById('btn-clear-batch').addEventListener('click', () => {
          ui.currentBatchBarcodes = [];
          renderBatchPreview();
        });

        // Scan Mode Toggle
        document.querySelectorAll('[data-scan-mode]').forEach(btn => {
          btn.addEventListener('click', () => {
            ui.scanMode = btn.dataset.scanMode;
            document.querySelectorAll('[data-scan-mode]').forEach(b => {
              b.classList.toggle('active', b === btn);
              b.classList.toggle('text-slate-600', b !== btn);
            });
            document.getElementById('scanner-input').focus();
          });
        });

        // Scanner Form Submit (USB HID Enter)
        document.getElementById('scanner-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const input = document.getElementById('scanner-input');
          const val = input.value;
          input.value = '';
          processScan(val);
          if (document.getElementById('chk-autofocus').checked) input.focus();
        });

        // Sample Shift & Goto Report
        document.getElementById('btn-load-sample').addEventListener('click', loadSampleShift);
        document.getElementById('btn-goto-report').addEventListener('click', () => switchTab('report'));

        // Lookup Form
        document.getElementById('lookup-form').addEventListener('submit', (e) => {
          e.preventDefault();
          renderLookupResult(document.getElementById('lookup-input').value);
        });

        // Registry Filters
        ['registry-search', 'registry-grade-filter', 'registry-status-filter'].forEach(id => {
          document.getElementById(id).addEventListener('input', renderRegistryTable);
          document.getElementById(id).addEventListener('change', renderRegistryTable);
        });

        // Report Filters & Exports
        document.querySelectorAll('.report-sub-btn').forEach(btn => {
          btn.addEventListener('click', () => switchReportSubView(btn.dataset.reportSub));
        });
        const daSearchEl = document.getElementById('daily-archive-search');
        if (daSearchEl) daSearchEl.addEventListener('input', renderDailyArchiveUI);
        const daDefGradeEl = document.getElementById('da-defect-grade-filter');
        if (daDefGradeEl) {
          daDefGradeEl.addEventListener('change', () => {
            const sel = cachedDailyArchive.find(d => d.date === ui.selectedArchiveDay);
            if (sel) renderDailyArchiveDetail(sel);
          });
        }
        const btnDaClearModel = document.getElementById('btn-da-clear-model-filter');
        if (btnDaClearModel) {
          btnDaClearModel.addEventListener('click', () => {
            ui.archiveModelFilter = '';
            const sel = cachedDailyArchive.find(d => d.date === ui.selectedArchiveDay);
            if (sel) renderDailyArchiveDetail(sel);
          });
        }
        const btnDaExport = document.getElementById('btn-da-export-xlsx');
        if (btnDaExport) {
          btnDaExport.addEventListener('click', () => {
            if (!ui.selectedArchiveDay) return;
            if (backendOnline && window.InspectoAPI) {
              window.InspectoAPI.downloadExcel(ui.selectedArchiveDay, 'qcDate', 'ALL')
                .then(() => showToast('Downloaded Excel report for ' + ui.selectedArchiveDay + '.', 'success'))
                .catch(err => showToast((err && err.message) || 'Excel export failed', 'error'));
            }
          });
        }
        document.getElementById('report-date-type').addEventListener('change', renderReport);
        document.getElementById('report-date').addEventListener('change', () => {
          ui.reportAllDates = false;
          document.getElementById('btn-report-all-dates').classList.remove('bg-blue-600', 'text-white');
          renderReport();
        });
        document.getElementById('report-material').addEventListener('change', renderReport);
        document.getElementById('btn-report-all-dates').addEventListener('click', () => {
          ui.reportAllDates = !ui.reportAllDates;
          const btn = document.getElementById('btn-report-all-dates');
          btn.classList.toggle('bg-blue-600', ui.reportAllDates);
          btn.classList.toggle('text-white', ui.reportAllDates);
          renderReport();
        });
        document.getElementById('btn-export-csv').addEventListener('click', exportReportCSV);
        document.getElementById('btn-print-report').addEventListener('click', () => window.print());

        // Models DB Filters
        document.querySelectorAll('[data-db-mat]').forEach(btn => {
          btn.addEventListener('click', () => {
            ui.dbMaterial = btn.dataset.dbMat;
            document.querySelectorAll('[data-db-mat]').forEach(b => b.classList.toggle('active', b === btn));
            renderModelsTable();
          });
        });
        document.getElementById('db-search').addEventListener('input', renderModelsTable);

        // Box Packing Tab Controls
        const boxPlanDateEl = document.getElementById('box-plan-date');
        if (boxPlanDateEl) boxPlanDateEl.addEventListener('change', renderDailyBoxPlan);
        const boxPlanGradeEl = document.getElementById('box-plan-grade');
        if (boxPlanGradeEl) boxPlanGradeEl.addEventListener('change', renderDailyBoxPlan);
        const btnGenAllPlan = document.getElementById('btn-generate-all-plan-boxes');
        if (btnGenAllPlan) {
          btnGenAllPlan.addEventListener('click', async () => {
            const ready = computeDailyBoxPlan().filter(r => r.remaining > 0 && r.totalBoxes > 0);
            if (ready.length === 0) return;
            const createdAll = [];
            for (const row of ready) {
              const codes = await generatePlanRowBoxes(row, true);
              codes.forEach(c => createdAll.push(c));
            }
            if (createdAll.length > 0) {
              ui.currentBoxQueue = createdAll.concat(ui.currentBoxQueue);
              saveState();
              renderAll();
              showToast('Generated ' + createdAll.length + ' box label(s) for today\'s production.', 'success');
            }
          });
        }

        document.querySelectorAll('[data-box-mat]').forEach(btn => {
          btn.addEventListener('click', () => {
            ui.boxMaterial = btn.dataset.boxMat;
            document.querySelectorAll('[data-box-mat]').forEach(b => b.classList.toggle('active', b === btn));
            renderBoxModelDropdown();
          });
        });
        const boxSearchEl = document.getElementById('box-model-search');
        if (boxSearchEl) boxSearchEl.addEventListener('input', renderBoxModelDropdown);
        const boxSelectEl = document.getElementById('box-model-select');
        if (boxSelectEl) boxSelectEl.addEventListener('change', () => renderBoxSelectedModelInfo(true));
        document.querySelectorAll('.box-grade-btn').forEach(btn => {
          btn.addEventListener('click', () => setBoxGradeSelection(btn.dataset.boxGrade));
        });
        const btnSaveStdQty = document.getElementById('btn-save-std-box-qty');
        if (btnSaveStdQty) {
          btnSaveStdQty.addEventListener('click', () => {
            const code = document.getElementById('box-model-select').value;
            const val = document.getElementById('box-std-qty-inline').value;
            saveModelStdBoxQty(code, val);
            const qtyInput = document.getElementById('box-pieces-qty');
            if (qtyInput && val) qtyInput.value = val;
          });
        }
        const btnGenBoxes = document.getElementById('btn-generate-boxes');
        if (btnGenBoxes) btnGenBoxes.addEventListener('click', generateBoxLabelBatch);
        const btnPrintBoxBatch = document.getElementById('btn-print-box-batch');
        if (btnPrintBoxBatch) btnPrintBoxBatch.addEventListener('click', () => printBoxLabels(ui.currentBoxQueue));
        const btnPrintAllBoxQ = document.getElementById('btn-print-all-box-queue');
        if (btnPrintAllBoxQ) btnPrintAllBoxQ.addEventListener('click', () => printBoxLabels(ui.currentBoxQueue));
        const btnClearBoxQueue = document.getElementById('btn-clear-box-queue');
        if (btnClearBoxQueue) {
          btnClearBoxQueue.addEventListener('click', () => {
            ui.currentBoxQueue = [];
            renderBoxPreview();
          });
        }
        const boxesSearchEl = document.getElementById('boxes-search');
        if (boxesSearchEl) boxesSearchEl.addEventListener('input', renderBoxesTable);
        const btnBulkPrintBoxes = document.getElementById('btn-bulk-print-boxes');
        if (btnBulkPrintBoxes) {
          btnBulkPrintBoxes.addEventListener('click', () => {
            const codes = Array.from(ui.selections.boxes);
            if (codes.length > 0) printBoxLabels(codes);
          });
        }

        // Active Production Batch Bar & Materials/Batches Tab Controls
        const activeBatchSelect = document.getElementById('active-batch-select');
        if (activeBatchSelect) {
          activeBatchSelect.addEventListener('change', (e) => {
            activateProductionBatch(e.target.value);
          });
        }
        const btnQuickNewBatch = document.getElementById('btn-quick-new-batch');
        if (btnQuickNewBatch) {
          btnQuickNewBatch.addEventListener('click', () => openBatchModal(null));
        }
        const btnEditActiveBatch = document.getElementById('btn-edit-active-batch');
        if (btnEditActiveBatch) {
          btnEditActiveBatch.addEventListener('click', () => {
            const active = getActiveBatch();
            if (active) openBatchModal(active);
          });
        }
        const btnOpenAddBatch = document.getElementById('btn-open-add-batch');
        if (btnOpenAddBatch) {
          btnOpenAddBatch.addEventListener('click', () => openBatchModal(null));
        }
        const btnOpenAddMat = document.getElementById('btn-open-add-material');
        if (btnOpenAddMat) {
          btnOpenAddMat.addEventListener('click', () => openRawMaterialModal(null));
        }

        document.querySelectorAll('[data-rm-cat]').forEach(btn => {
          btn.addEventListener('click', () => {
            ui.rmCategory = btn.dataset.rmCat;
            document.querySelectorAll('[data-rm-cat]').forEach(b => b.classList.toggle('active', b === btn));
            renderRawMaterialsTable();
          });
        });
        const rmSearchEl = document.getElementById('raw-mat-search');
        if (rmSearchEl) rmSearchEl.addEventListener('input', renderRawMaterialsTable);

        // Production Orders Archive Filter & Search
        document.querySelectorAll('[data-batch-filter]').forEach(btn => {
          btn.addEventListener('click', () => {
            ui.batchFilter = btn.dataset.batchFilter;
            document.querySelectorAll('[data-batch-filter]').forEach(b => b.classList.toggle('active', b === btn));
            renderBatchesTable();
          });
        });
        const batchesSearchEl = document.getElementById('batches-search');
        if (batchesSearchEl) batchesSearchEl.addEventListener('input', renderBatchesTable);

        // Batch Detail Modal Controls
        const bdModal = document.getElementById('batch-detail-modal');
        const btnCloseBd = document.getElementById('btn-close-bd-modal');
        if (btnCloseBd) btnCloseBd.addEventListener('click', () => bdModal.classList.add('hidden'));
        const bdSearch = document.getElementById('bd-pieces-search');
        if (bdSearch) bdSearch.addEventListener('input', renderBatchDetailPieces);
        const bdGrade = document.getElementById('bd-pieces-grade');
        if (bdGrade) bdGrade.addEventListener('change', renderBatchDetailPieces);
        const btnBdArch = document.getElementById('btn-bd-archive-toggle');
        if (btnBdArch) {
          btnBdArch.addEventListener('click', async () => {
            if (!activeBatchDetail || !activeBatchDetail.batch) return;
            const b = activeBatchDetail.batch;
            await setProductionBatchArchived(b.productionNumber, !b.isArchived);
            openBatchDetailModal(b.productionNumber);
          });
        }
        const btnBdConf = document.getElementById('btn-bd-configure');
        if (btnBdConf) {
          btnBdConf.addEventListener('click', () => {
            if (!activeBatchDetail || !activeBatchDetail.batch) return;
            const pn = activeBatchDetail.batch.productionNumber;
            const b = state.batches.find(x => x.productionNumber === pn) || activeBatchDetail.batch;
            bdModal.classList.add('hidden');
            openBatchModal(b);
          });
        }
        const btnBulkArchBatches = document.getElementById('btn-bulk-archive-batches');
        if (btnBulkArchBatches) {
          btnBulkArchBatches.addEventListener('click', async () => {
            const pns = Array.from(ui.selections.batches);
            if (pns.length === 0) return;
            for (const pn of pns) {
              await setProductionBatchArchived(pn, true);
            }
            ui.selections.batches.clear();
            renderAll();
          });
        }

        // Raw Material Modal
        const rmModal = document.getElementById('raw-material-modal');
        document.getElementById('btn-close-rm-modal').addEventListener('click', () => rmModal.classList.add('hidden'));
        document.getElementById('btn-cancel-rm-modal').addEventListener('click', () => rmModal.classList.add('hidden'));
        document.getElementById('raw-material-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const editId = document.getElementById('rm-edit-id').value;
          const payload = {
            code: document.getElementById('rm-code-input').value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
            name: document.getElementById('rm-name-input').value.trim(),
            category: document.getElementById('rm-cat-input').value,
            supplier: document.getElementById('rm-supplier-input').value.trim(),
            unit: document.getElementById('rm-unit-input').value.trim() || 'kg',
            notes: document.getElementById('rm-notes-input').value.trim()
          };
          if (!payload.code || !payload.name) return;

          if (backendOnline && window.InspectoAPI) {
            try {
              if (editId) {
                const updated = await window.InspectoAPI.updateMaterial(Number(editId), payload);
                const idx = state.rawMaterials.findIndex(m => Number(m.id) === Number(editId));
                if (idx >= 0) state.rawMaterials[idx] = updated;
                showToast('Updated material ' + updated.code, 'success');
              } else {
                const created = await window.InspectoAPI.createMaterial(payload);
                state.rawMaterials.push(created);
                showToast('Added material ' + created.code, 'success');
              }
              const freshBatches = await window.InspectoAPI.listBatches();
              if (Array.isArray(freshBatches)) state.batches = freshBatches;
            } catch (err) {
              showToast((err && err.message) || 'Failed to save material', 'error');
              return;
            }
          } else {
            if (editId) {
              const idx = state.rawMaterials.findIndex(m => Number(m.id) === Number(editId));
              if (idx >= 0) state.rawMaterials[idx] = Object.assign({}, state.rawMaterials[idx], payload);
              showToast('Updated material ' + payload.code, 'success');
            } else {
              const nextId = state.rawMaterials.reduce((max, m) => Math.max(max, Number(m.id) || 0), 0) + 1;
              state.rawMaterials.push(Object.assign({ id: nextId, createdAt: new Date().toISOString() }, payload));
              showToast('Added material ' + payload.code, 'success');
            }
          }
          saveState();
          rmModal.classList.add('hidden');
          renderAll();
        });

        // Production Batch Modal
        const batchModal = document.getElementById('batch-modal');
        document.getElementById('btn-close-batch-modal').addEventListener('click', () => batchModal.classList.add('hidden'));
        document.getElementById('btn-cancel-batch-modal').addEventListener('click', () => batchModal.classList.add('hidden'));
        document.getElementById('batch-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const origPn = document.getElementById('batch-edit-orig-pn').value;
          const pn = document.getElementById('batch-pn-input').value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
          if (!pn) {
            showToast('Please enter a valid Production Number.', 'error');
            return;
          }
          const materialCategory = document.getElementById('batch-cat-input').value;
          const notes = document.getElementById('batch-notes-input').value.trim();
          const isActive = document.getElementById('batch-active-chk').checked;

          const selectedMaterials = [];
          document.querySelectorAll('#batch-materials-checklist [data-rm-row]').forEach(row => {
            const chk = row.querySelector('.batch-mat-chk');
            if (chk && chk.checked) {
              selectedMaterials.push({
                materialId: Number(chk.dataset.materialId),
                lotNumber: (row.querySelector('.batch-mat-lot').value || '').trim(),
                ratio: (row.querySelector('.batch-mat-ratio').value || '').trim()
              });
            }
          });

          if (backendOnline && window.InspectoAPI) {
            try {
              if (origPn) {
                await window.InspectoAPI.updateBatch(origPn, { materialCategory, notes, isActive, materials: selectedMaterials });
              } else {
                await window.InspectoAPI.createBatch({ productionNumber: pn, materialCategory, notes, isActive, materials: selectedMaterials });
              }
              const freshBatches = await window.InspectoAPI.listBatches();
              if (Array.isArray(freshBatches)) {
                state.batches = freshBatches;
                const act = freshBatches.find(b => b.isActive);
                state.activeProductionNumber = act ? act.productionNumber : '';
              }
              showToast((origPn ? 'Updated' : 'Created') + ' production batch ' + pn, 'success');
            } catch (err) {
              showToast((err && err.message) || 'Failed to save production batch', 'error');
              return;
            }
          } else {
            const detailedMats = selectedMaterials.map(sm => {
              const rm = state.rawMaterials.find(r => Number(r.id) === sm.materialId);
              return rm ? {
                materialId: rm.id,
                code: rm.code,
                name: rm.name,
                category: rm.category,
                supplier: rm.supplier || '',
                unit: rm.unit || 'kg',
                lotNumber: sm.lotNumber,
                ratio: sm.ratio
              } : null;
            }).filter(Boolean);
            if (isActive) {
              state.batches.forEach(b => { b.isActive = false; });
              state.activeProductionNumber = pn;
            } else if (state.activeProductionNumber === pn) {
              state.activeProductionNumber = '';
            }
            const nowIso = new Date().toISOString();
            const existingIdx = state.batches.findIndex(b => b.productionNumber === pn);
            const record = {
              productionNumber: pn,
              materialCategory,
              notes,
              isActive,
              createdAt: existingIdx >= 0 ? state.batches[existingIdx].createdAt : nowIso,
              updatedAt: nowIso,
              materials: detailedMats
            };
            if (existingIdx >= 0) state.batches[existingIdx] = record;
            else state.batches.unshift(record);
            showToast((origPn ? 'Updated' : 'Created') + ' production batch ' + pn, 'success');
          }

          saveState();
          batchModal.classList.add('hidden');
          renderAll();
        });

        // Control Sheet Filters & Actions
        document.querySelectorAll('[data-cs-mat]').forEach(btn => {
          btn.addEventListener('click', () => {
            ui.csMaterial = btn.dataset.csMat;
            document.querySelectorAll('[data-cs-mat]').forEach(b => b.classList.toggle('active', b === btn));
            renderControlSheet();
          });
        });
        const csSearchEl = document.getElementById('cs-search');
        if (csSearchEl) csSearchEl.addEventListener('input', renderControlSheet);

        const btnCsTop12 = document.getElementById('btn-cs-top12');
        if (btnCsTop12) {
          btnCsTop12.addEventListener('click', () => {
            ui.csSelectedCodes.clear();
            state.models.slice(0, 12).forEach(m => ui.csSelectedCodes.add(m.code));
            renderControlSheet();
          });
        }
        const btnCsSelectAll = document.getElementById('btn-cs-select-all');
        if (btnCsSelectAll) {
          btnCsSelectAll.addEventListener('click', () => {
            const search = (csSearchEl ? csSearchEl.value : '').trim().toLowerCase();
            state.models.forEach(m => {
              if (ui.csMaterial !== 'ALL' && m.material !== ui.csMaterial) return;
              if (search && !m.code.toLowerCase().includes(search) && !m.nameEn.toLowerCase().includes(search) && !(m.nameAr && m.nameAr.toLowerCase().includes(search))) return;
              ui.csSelectedCodes.add(m.code);
            });
            renderControlSheet();
          });
        }
        const btnCsClear = document.getElementById('btn-cs-clear');
        if (btnCsClear) {
          btnCsClear.addEventListener('click', () => {
            ui.csSelectedCodes.clear();
            renderControlSheet();
          });
        }
        const btnPrintCs = document.getElementById('btn-print-control-sheet');
        if (btnPrintCs) {
          btnPrintCs.addEventListener('click', printControlSheet);
        }

        // Global USB HID Scanner Listener (Screen-Free Kiosk Mode)
        let kioskBuffer = '';
        let kioskLastTime = 0;
        document.addEventListener('keydown', (e) => {
          const kioskChk = document.getElementById('chk-kiosk-mode');
          if (!kioskChk || !kioskChk.checked) return;

          const active = document.activeElement;
          if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')) {
            return;
          }
          if (e.ctrlKey || e.metaKey || e.altKey) return;

          const now = Date.now();
          if (e.key === 'Enter') {
            if (kioskBuffer.length >= 4 && (now - kioskLastTime) <= 250) {
              e.preventDefault();
              const scanned = kioskBuffer;
              kioskBuffer = '';
              kioskLastTime = 0;
              processScan(scanned);
            } else {
              kioskBuffer = '';
              kioskLastTime = 0;
            }
            return;
          }

          if (e.key.length === 1) {
            if (now - kioskLastTime > 80) {
              kioskBuffer = '';
            }
            kioskBuffer += e.key;
            kioskLastTime = now;
          }
        });

        // Add / Edit Model Modal
        const modelModal = document.getElementById('model-modal');
        document.getElementById('btn-open-add-model').addEventListener('click', () => {
          document.getElementById('model-modal-title').textContent = 'Add New Product Model';
          document.getElementById('model-edit-orig-code').value = '';
          document.getElementById('model-code-input').value = '';
          document.getElementById('model-mat-input').value = 'Foam';
          document.getElementById('model-en-input').value = '';
          document.getElementById('model-ar-input').value = '';
          const stdEl = document.getElementById('model-std-box-input');
          if (stdEl) stdEl.value = '';
          modelModal.classList.remove('hidden');
        });
        document.getElementById('btn-close-model-modal').addEventListener('click', () => modelModal.classList.add('hidden'));
        document.getElementById('btn-cancel-model-modal').addEventListener('click', () => modelModal.classList.add('hidden'));

        document.getElementById('model-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          if (!requirePerm('models:manage')) return;
          const origCode = document.getElementById('model-edit-orig-code').value;
          const code = document.getElementById('model-code-input').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
          const material = document.getElementById('model-mat-input').value;
          const nameEn = document.getElementById('model-en-input').value.trim();
          const nameAr = document.getElementById('model-ar-input').value.trim();
          const rawStd = (document.getElementById('model-std-box-input') && document.getElementById('model-std-box-input').value.trim()) || '';
          const stdBoxQty = rawStd ? parseInt(rawStd, 10) : null;
          if (!code || !nameEn) return;

          try {
            if (origCode) {
              if (backendOnline && window.InspectoAPI) {
                await window.InspectoAPI.updateModel(code, { material, nameEn, nameAr, stdBoxQty });
              }
              const idx = state.models.findIndex(m => m.code === origCode);
              if (idx >= 0) state.models[idx] = { code, material, nameEn, nameAr, stdBoxQty };
              showToast('Updated model ' + code, 'success');
            } else {
              if (findModel(code)) {
                showToast('Model code ' + code + ' already exists.', 'error');
                return;
              }
              if (backendOnline && window.InspectoAPI) {
                await window.InspectoAPI.createModel({ code, material, nameEn, nameAr, stdBoxQty });
              }
              state.models.unshift({ code, material, nameEn, nameAr, stdBoxQty });
              showToast('Added new model ' + code, 'success');
            }
          } catch (err) {
            showToast((err && err.message) || 'Permission denied', 'error');
            return;
          }
          saveState();
          modelModal.classList.add('hidden');
          renderAll();
        });

        // Inspector & Settings Modal
        const inspModal = document.getElementById('inspector-modal');
        document.getElementById('btn-open-inspector').addEventListener('click', () => {
          document.getElementById('inspector-name-input').value = state.inspectorName;
          inspModal.classList.remove('hidden');
        });
        document.getElementById('btn-close-inspector-modal').addEventListener('click', () => inspModal.classList.add('hidden'));
        document.getElementById('btn-save-inspector').addEventListener('click', async () => {
          const name = document.getElementById('inspector-name-input').value.trim();
          if (!name) return;
          if (backendOnline && window.InspectoAPI && window.InspectoAuth && window.InspectoAuth.isAuthenticated()) {
            try {
              const updated = await window.InspectoAPI.updateProfile(name);
              window.InspectoAuth.setUser(updated);
              state.inspectorName = updated.full_name;
            } catch (err) {
              showToast((err && err.message) || 'Failed to save name', 'error');
              return;
            }
          } else {
            state.inspectorName = name;
          }
          saveState();
          renderAll();
          inspModal.classList.add('hidden');
          showToast('Saved display name: ' + state.inspectorName, 'success');
        });

        document.getElementById('btn-export-json').addEventListener('click', () => {
          if (!requirePerm('backup:manage')) return;
          const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'Inspecto_QC_Backup_' + getTodayISO() + '.json';
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          showToast('Exported JSON backup.', 'success');
        });

        document.getElementById('input-import-json').addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const parsed = JSON.parse(reader.result);
              if (Array.isArray(parsed.models)) state.models = parsed.models;
              if (Array.isArray(parsed.pieces)) state.pieces = parsed.pieces;
              if (parsed.sequences) state.sequences = parsed.sequences;
              if (Array.isArray(parsed.rawMaterials)) state.rawMaterials = parsed.rawMaterials;
              if (Array.isArray(parsed.batches)) {
                state.batches = parsed.batches;
                const act = parsed.batches.find(b => b.isActive);
                state.activeProductionNumber = act ? act.productionNumber : '';
              }
              if (parsed.inspectorName) state.inspectorName = parsed.inspectorName;
              saveState();
              renderAll();
              inspModal.classList.add('hidden');
              showToast('Database imported successfully.', 'success');
            } catch (_) {
              showToast('Invalid JSON backup file.', 'error');
            }
          };
          reader.readAsText(file);
          e.target.value = '';
        });

        document.getElementById('btn-reset-pieces').addEventListener('click', () => {
          if (!requirePerm('scan:delete')) return;
          openConfirm('Clear All Piece Records?', 'This will delete all printed and scanned piece history while keeping your 56+ product models.', async () => {
            if (backendOnline && window.InspectoAPI) {
              try {
                await window.InspectoAPI.clearPieces();
              } catch (err) {
                showToast((err && err.message) || 'Permission denied', 'error');
                return;
              }
            }
            state.pieces = [];
            state.sequences = {};
            ui.currentBatchBarcodes = [];
            saveState();
            inspModal.classList.add('hidden');
            renderAll();
            showToast('Cleared all piece records.', 'info');
          });
        });

        // Sign Out & Change Own Password
        const doSignOut = () => {
          if (window.InspectoAuth) window.InspectoAuth.logout(true);
        };
        const btnSignOut = document.getElementById('btn-sign-out');
        if (btnSignOut) btnSignOut.addEventListener('click', doSignOut);
        const btnModalSignOut = document.getElementById('btn-modal-sign-out');
        if (btnModalSignOut) btnModalSignOut.addEventListener('click', doSignOut);

        const changeOwnPwForm = document.getElementById('change-own-pw-form');
        if (changeOwnPwForm) {
          changeOwnPwForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const curPw = document.getElementById('own-current-pw').value;
            const newPw = document.getElementById('own-new-pw').value;
            try {
              const res = await window.InspectoAPI.changePassword(curPw, newPw);
              showToast((res && res.message) || 'Password updated. Signing out...', 'success');
              setTimeout(() => { if (window.InspectoAuth) window.InspectoAuth.logout(true); }, 900);
            } catch (err) {
              showToast((err && err.message) || 'Failed to update password', 'error');
            }
          });
        }

        // Admin Users Console Controls
        const btnOpenCreateUser = document.getElementById('btn-open-create-user');
        if (btnOpenCreateUser) btnOpenCreateUser.addEventListener('click', () => openAdminUserModal(null));
        const auModal = document.getElementById('admin-user-modal');
        const btnCloseAu = document.getElementById('btn-close-au-modal');
        const btnCancelAu = document.getElementById('btn-cancel-au-modal');
        if (btnCloseAu) btnCloseAu.addEventListener('click', () => auModal.classList.add('hidden'));
        if (btnCancelAu) btnCancelAu.addEventListener('click', () => auModal.classList.add('hidden'));

        const btnAuGenPw = document.getElementById('btn-au-gen-pw');
        if (btnAuGenPw) {
          btnAuGenPw.addEventListener('click', () => {
            document.getElementById('au-password-input').value = generateReadablePassword();
          });
        }
        const btnAuCopyPw = document.getElementById('btn-au-copy-pw');
        if (btnAuCopyPw) {
          btnAuCopyPw.addEventListener('click', () => {
            const val = document.getElementById('au-password-input').value;
            if (val && navigator.clipboard) {
              navigator.clipboard.writeText(val).then(() => showToast('Password copied to clipboard.', 'info')).catch(() => {});
            }
          });
        }
        const auRoleSel = document.getElementById('au-role-select');
        if (auRoleSel) {
          auRoleSel.addEventListener('change', (e) => {
            const role = e.target.value;
            const preset = (permissionsCatalogCache && permissionsCatalogCache.role_presets && permissionsCatalogCache.role_presets[role]) || [];
            renderAdminPermissionCheckboxes(preset, role === 'admin');
          });
        }
        const auForm = document.getElementById('admin-user-form');
        if (auForm) {
          auForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const editId = document.getElementById('au-edit-user-id').value;
            const full_name = document.getElementById('au-fullname-input').value.trim();
            const username = document.getElementById('au-username-input').value.trim().toLowerCase();
            const role = document.getElementById('au-role-select').value;
            const is_active = document.getElementById('au-active-chk').checked;
            const permissions = Array.from(document.querySelectorAll('.au-perm-chk:checked')).map(c => c.value);

            try {
              if (editId) {
                await window.InspectoAPI.updateUser(Number(editId), { full_name, role, permissions, is_active });
                showToast('Updated user @' + username, 'success');
              } else {
                const password = document.getElementById('au-password-input').value;
                await window.InspectoAPI.createUser({ username, full_name, password, role, permissions, is_active });
                showToast('Created user @' + username, 'success');
              }
              auModal.classList.add('hidden');
              loadAdminUsersData();
            } catch (err) {
              showToast((err && err.message) || 'Failed to save user', 'error');
            }
          });
        }

        // Admin Reset Password Modal
        const arpModal = document.getElementById('admin-reset-pw-modal');
        const btnCloseArp = document.getElementById('btn-close-arp-modal');
        const btnCancelArp = document.getElementById('btn-cancel-arp-modal');
        if (btnCloseArp) btnCloseArp.addEventListener('click', () => arpModal.classList.add('hidden'));
        if (btnCancelArp) btnCancelArp.addEventListener('click', () => arpModal.classList.add('hidden'));
        const btnArpGen = document.getElementById('btn-arp-gen-pw');
        if (btnArpGen) btnArpGen.addEventListener('click', () => { document.getElementById('arp-password-input').value = generateReadablePassword(); });
        const btnArpCopy = document.getElementById('btn-arp-copy-pw');
        if (btnArpCopy) {
          btnArpCopy.addEventListener('click', () => {
            const val = document.getElementById('arp-password-input').value;
            if (val && navigator.clipboard) navigator.clipboard.writeText(val).then(() => showToast('Password copied.', 'info')).catch(() => {});
          });
        }
        const arpForm = document.getElementById('admin-reset-pw-form');
        if (arpForm) {
          arpForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const uid = Number(document.getElementById('arp-user-id').value);
            const newPw = document.getElementById('arp-password-input').value;
            try {
              const res = await window.InspectoAPI.resetUserPassword(uid, newPw);
              arpModal.classList.add('hidden');
              showToast((res && res.message) || 'Password reset.', 'success');
            } catch (err) {
              showToast((err && err.message) || 'Failed to reset password', 'error');
            }
          });
        }

        // Admin Audit Logs Filter, Pagination & CSV Export
        ['audit-filter-username', 'audit-filter-action', 'audit-filter-entity', 'audit-filter-from', 'audit-filter-to', 'audit-filter-search'].forEach(id => {
          const el = document.getElementById(id);
          if (!el) return;
          const evt = el.tagName === 'INPUT' && el.type === 'text' ? 'input' : 'change';
          el.addEventListener(evt, () => {
            auditOffset = 0;
            loadAndRenderAuditLogs();
          });
        });
        const btnAuditReset = document.getElementById('btn-audit-reset');
        if (btnAuditReset) {
          btnAuditReset.addEventListener('click', () => {
            ['audit-filter-username', 'audit-filter-action', 'audit-filter-entity', 'audit-filter-from', 'audit-filter-to', 'audit-filter-search'].forEach(id => {
              const el = document.getElementById(id);
              if (el) el.value = '';
            });
            auditOffset = 0;
            loadAndRenderAuditLogs();
          });
        }
        const btnAuditPrev = document.getElementById('btn-audit-prev');
        if (btnAuditPrev) {
          btnAuditPrev.addEventListener('click', () => {
            auditOffset = Math.max(0, auditOffset - AUDIT_LIMIT);
            loadAndRenderAuditLogs();
          });
        }
        const btnAuditNext = document.getElementById('btn-audit-next');
        if (btnAuditNext) {
          btnAuditNext.addEventListener('click', () => {
            if (auditOffset + AUDIT_LIMIT < auditTotal) {
              auditOffset += AUDIT_LIMIT;
              loadAndRenderAuditLogs();
            }
          });
        }
        const btnAuditExport = document.getElementById('btn-audit-export-csv');
        if (btnAuditExport) {
          btnAuditExport.addEventListener('click', () => {
            const filters = getAuditFilters();
            delete filters.limit;
            delete filters.offset;
            window.InspectoAPI.exportAuditLogsCsv(filters)
              .then(() => {
                showToast('Exported filtered Activity Audit Log CSV.', 'success');
                loadAndRenderAuditLogs();
              })
              .catch(err => showToast((err && err.message) || 'Failed to export CSV', 'error'));
          });
        }

        // Confirm Modal
        document.getElementById('btn-confirm-cancel').addEventListener('click', closeConfirm);
        document.getElementById('btn-confirm-ok').addEventListener('click', () => {
          if (typeof pendingConfirmCallback === 'function') pendingConfirmCallback();
          closeConfirm();
        });

        // Post-Scan Defect Reason Modal
        document.getElementById('btn-close-defect-modal').addEventListener('click', closeDefectModal);
        document.getElementById('btn-cancel-defect-modal').addEventListener('click', closeDefectModal);
        document.getElementById('defect-modal-select').addEventListener('change', (e) => {
          if (e.target.value && e.target.value !== '__CUSTOM__') {
            document.getElementById('defect-modal-custom').value = '';
          }
        });
        document.getElementById('defect-modal-custom').addEventListener('input', (e) => {
          if (e.target.value.trim()) {
            document.getElementById('defect-modal-select').value = '__CUSTOM__';
          }
        });
        document.getElementById('defect-modal-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          if (pendingDefectBarcodes.length === 0) return;
          const selVal = document.getElementById('defect-modal-select').value;
          const customVal = document.getElementById('defect-modal-custom').value.trim();
          const notesVal = document.getElementById('defect-modal-notes').value.trim();
          const finalReason = customVal || (selVal && selVal !== '__CUSTOM__' ? selVal : '');

          const targetCodes = pendingDefectBarcodes.slice();
          const updates = [];
          targetCodes.forEach(bc => {
            const p = state.pieces.find(x => x.barcode === bc);
            if (p) {
              p.defectReason = finalReason;
              p.notes = notesVal;
              if (backendOnline && window.InspectoAPI) {
                updates.push(window.InspectoAPI.updatePieceDefect(bc, finalReason, notesVal).catch(() => {}));
              }
            }
          });
          if (updates.length) await Promise.all(updates);
          saveState();
          closeDefectModal();
          renderAll();
          if (targetCodes.length === 1) {
            const updatedPiece = state.pieces.find(x => x.barcode === targetCodes[0]);
            if (updatedPiece) {
              const lastBox = document.getElementById('last-scan-result');
              if (lastBox && !lastBox.classList.contains('hidden')) {
                renderLastScanBanner('recorded', updatedPiece);
              }
              if (ui.activeTab === 'lookup') renderLookupResult(updatedPiece.barcode);
            }
          }
          showToast('Saved defect reason for ' + targetCodes.length + ' piece(s).', 'success');
        });

        const btnBulkDefectRecent = document.getElementById('btn-bulk-defect-recentScans');
        if (btnBulkDefectRecent) {
          btnBulkDefectRecent.addEventListener('click', () => {
            const codes = Array.from(ui.selections.recentScans).filter(bc => {
              const p = state.pieces.find(x => x.barcode === bc);
              return p && (p.grade === 'G2' || p.grade === 'SC');
            });
            if (codes.length === 0) {
              showToast('Select at least one G2 or Scrap (SC) piece to set a defect reason.', 'warning');
              return;
            }
            openDefectModal(codes);
          });
        }
        const btnBulkDefectReg = document.getElementById('btn-bulk-defect-registry');
        if (btnBulkDefectReg) {
          btnBulkDefectReg.addEventListener('click', () => {
            const codes = Array.from(ui.selections.registry).filter(bc => {
              const p = state.pieces.find(x => x.barcode === bc);
              return p && (p.grade === 'G2' || p.grade === 'SC');
            });
            if (codes.length === 0) {
              showToast('Select at least one G2 or Scrap (SC) piece to set a defect reason.', 'warning');
              return;
            }
            openDefectModal(codes);
          });
        }

        // Bulk Selection Checkboxes (Select & Select All)
        document.addEventListener('change', (e) => {
          const allChk = e.target.closest('[data-select-all]');
          if (allChk) {
            const group = allChk.dataset.selectAll;
            const set = ui.selections[group];
            const visible = ui.visibleIds[group] || [];
            if (!set) return;
            if (allChk.checked) {
              visible.forEach(id => set.add(String(id)));
            } else {
              visible.forEach(id => set.delete(String(id)));
            }
            document.querySelectorAll('[data-select-group="' + group + '"]').forEach(chk => {
              chk.checked = set.has(chk.dataset.selectId);
            });
            syncSelectionUI(group);
            return;
          }
          const rowChk = e.target.closest('[data-select-group][data-select-id]');
          if (rowChk) {
            const group = rowChk.dataset.selectGroup;
            const id = rowChk.dataset.selectId;
            const set = ui.selections[group];
            if (!set) return;
            if (rowChk.checked) set.add(id);
            else set.delete(id);
            syncSelectionUI(group);
            return;
          }
          const stdBoxInput = e.target.closest('[data-std-box-model]');
          if (stdBoxInput) {
            saveModelStdBoxQty(stdBoxInput.dataset.stdBoxModel, stdBoxInput.value);
          }
        });

        // Bulk Edit / Print / Scan Actions
        const btnBulkPrintReg = document.getElementById('btn-bulk-print-registry');
        if (btnBulkPrintReg) {
          btnBulkPrintReg.addEventListener('click', () => {
            const codes = Array.from(ui.selections.registry);
            if (codes.length === 0) return;
            printLabels(codes);
          });
        }
        const btnBulkScanReg = document.getElementById('btn-bulk-scan-registry');
        if (btnBulkScanReg) {
          btnBulkScanReg.addEventListener('click', () => {
            const codes = Array.from(ui.selections.registry);
            let scanned = 0;
            codes.forEach(bc => {
              const p = state.pieces.find(x => x.barcode === bc);
              if (p && p.status !== 'SCANNED') {
                processScan(bc, 'record');
                scanned += 1;
              }
            });
            ui.selections.registry.clear();
            renderAll();
            showToast(scanned > 0 ? ('Scanned ' + scanned + ' selected piece(s).') : 'All selected pieces were already scanned.', scanned > 0 ? 'success' : 'info');
          });
        }
        const btnBulkEditModels = document.getElementById('btn-bulk-edit-models');
        if (btnBulkEditModels) {
          btnBulkEditModels.addEventListener('click', async () => {
            const codes = Array.from(ui.selections.models);
            if (codes.length === 0) return;
            const newMat = document.getElementById('bulk-models-material-select').value;
            const updates = [];
            codes.forEach(code => {
              const m = findModel(code);
              if (m) {
                m.material = newMat;
                if (backendOnline && window.InspectoAPI) {
                  updates.push(window.InspectoAPI.updateModel(m.code, { material: newMat, nameEn: m.nameEn, nameAr: m.nameAr || '' }).catch(() => {}));
                }
              }
            });
            if (updates.length) await Promise.all(updates);
            ui.selections.models.clear();
            saveState();
            renderAll();
            showToast('Updated material to ' + newMat + ' for ' + codes.length + ' model(s).', 'success');
          });
        }
        const btnBulkEditRm = document.getElementById('btn-bulk-edit-rm');
        if (btnBulkEditRm) {
          btnBulkEditRm.addEventListener('click', async () => {
            const ids = Array.from(ui.selections.rawMaterials).map(Number);
            if (ids.length === 0) return;
            const newCat = document.getElementById('bulk-rm-cat-select').value;
            const updates = [];
            ids.forEach(id => {
              const rm = state.rawMaterials.find(m => Number(m.id) === id);
              if (rm) {
                rm.category = newCat;
                if (backendOnline && window.InspectoAPI) {
                  updates.push(window.InspectoAPI.updateMaterial(id, {
                    code: rm.code,
                    name: rm.name,
                    category: newCat,
                    supplier: rm.supplier || '',
                    unit: rm.unit || 'kg',
                    notes: rm.notes || ''
                  }).catch(() => {}));
                }
              }
            });
            if (updates.length) await Promise.all(updates);
            ui.selections.rawMaterials.clear();
            saveState();
            renderAll();
            showToast('Updated category to ' + newCat + ' for ' + ids.length + ' material(s).', 'success');
          });
        }

        // Delegated Click Handlers for Dynamic Tables & Labels
        document.addEventListener('click', (e) => {
          const clearSelBtn = e.target.closest('[data-bulk-clear]');
          if (clearSelBtn) {
            const group = clearSelBtn.dataset.bulkClear;
            if (ui.selections[group]) {
              ui.selections[group].clear();
              document.querySelectorAll('[data-select-group="' + group + '"]').forEach(chk => { chk.checked = false; });
              syncSelectionUI(group);
            }
            return;
          }
          const bulkDelBtn = e.target.closest('[data-bulk-delete]');
          if (bulkDelBtn) {
            const group = bulkDelBtn.dataset.bulkDelete;
            const ids = Array.from(ui.selections[group] || []);
            if (ids.length === 0) return;

            if (group === 'recentScans' || group === 'registry') {
              if (!requirePerm('scan:delete')) return;
              openConfirm('Delete ' + ids.length + ' Selected Piece(s)?', 'Remove ' + ids.length + ' selected barcode record(s) from the QC database?', async () => {
                if (backendOnline && window.InspectoAPI) {
                  try {
                    await Promise.all(ids.map(bc => window.InspectoAPI.deletePiece(bc)));
                  } catch (err) {
                    showToast((err && err.message) || 'Permission denied', 'error');
                    return;
                  }
                }
                const idSet = new Set(ids);
                state.pieces = state.pieces.filter(p => !idSet.has(p.barcode));
                ui.currentBatchBarcodes = ui.currentBatchBarcodes.filter(bc => !idSet.has(bc));
                ui.selections.recentScans.clear();
                ui.selections.registry.clear();
                saveState();
                renderAll();
                showToast('Deleted ' + ids.length + ' piece record(s).', 'info');
              });
            } else if (group === 'models') {
              if (!requirePerm('models:manage')) return;
              openConfirm('Delete ' + ids.length + ' Selected Model(s)?', 'Remove ' + ids.length + ' model(s) from the Models Database? Existing scanned history is kept.', async () => {
                if (backendOnline && window.InspectoAPI) {
                  try {
                    await Promise.all(ids.map(code => window.InspectoAPI.deleteModel(code)));
                  } catch (err) {
                    showToast((err && err.message) || 'Permission denied', 'error');
                    return;
                  }
                }
                const idSet = new Set(ids);
                state.models = state.models.filter(m => !idSet.has(m.code));
                ui.selections.models.clear();
                saveState();
                renderAll();
                showToast('Deleted ' + ids.length + ' model(s).', 'info');
              });
            } else if (group === 'batches') {
              if (!requirePerm('materials:manage')) return;
              openConfirm('Delete ' + ids.length + ' Selected Batch(es)?', 'Remove ' + ids.length + ' production batch configuration(s)? Existing scanned pieces keep their recorded snapshot.', async () => {
                if (backendOnline && window.InspectoAPI) {
                  try {
                    await Promise.all(ids.map(pn => window.InspectoAPI.deleteBatch(pn)));
                  } catch (err) {
                    showToast((err && err.message) || 'Permission denied', 'error');
                    return;
                  }
                }
                const idSet = new Set(ids);
                state.batches = state.batches.filter(b => !idSet.has(b.productionNumber));
                if (idSet.has(state.activeProductionNumber)) state.activeProductionNumber = '';
                ui.selections.batches.clear();
                saveState();
                renderAll();
                showToast('Deleted ' + ids.length + ' production batch(es).', 'info');
              });
            } else if (group === 'rawMaterials') {
              if (!requirePerm('materials:manage')) return;
              openConfirm('Remove ' + ids.length + ' Selected Material(s)?', 'Remove ' + ids.length + ' raw material(s) from the library? Previously scanned pieces keep their recorded snapshot.', async () => {
                if (backendOnline && window.InspectoAPI) {
                  try {
                    await Promise.all(ids.map(id => window.InspectoAPI.deleteMaterial(Number(id))));
                  } catch (err) {
                    showToast((err && err.message) || 'Permission denied', 'error');
                    return;
                  }
                }
                const numSet = new Set(ids.map(Number));
                state.rawMaterials = state.rawMaterials.filter(m => !numSet.has(Number(m.id)));
                state.batches.forEach(b => {
                  if (Array.isArray(b.materials)) b.materials = b.materials.filter(m => !numSet.has(Number(m.materialId)));
                });
                ui.selections.rawMaterials.clear();
                saveState();
                renderAll();
                showToast('Removed ' + ids.length + ' raw material(s).', 'info');
              });
            } else if (group === 'boxes') {
              if (!requirePerm('boxes:manage')) return;
              openConfirm('Delete ' + ids.length + ' Selected Box Label(s)?', 'Remove ' + ids.length + ' box label(s) from the packing log?', async () => {
                if (backendOnline && window.InspectoAPI) {
                  try {
                    await Promise.all(ids.map(bc => window.InspectoAPI.deleteBox(bc)));
                  } catch (err) {
                    showToast((err && err.message) || 'Permission denied', 'error');
                    return;
                  }
                }
                const idSet = new Set(ids);
                state.boxLabels = state.boxLabels.filter(b => !idSet.has(b.boxBarcode));
                ui.currentBoxQueue = ui.currentBoxQueue.filter(bc => !idSet.has(bc));
                ui.selections.boxes.clear();
                saveState();
                renderAll();
                showToast('Deleted ' + ids.length + ' box label(s).', 'info');
              });
            }
            return;
          }
          const printBoxBtn = e.target.closest('[data-print-box]');
          if (printBoxBtn) {
            printBoxLabels([printBoxBtn.dataset.printBox]);
            return;
          }
          const delBoxBtn = e.target.closest('[data-del-box]');
          if (delBoxBtn) {
            if (!requirePerm('boxes:manage')) return;
            const bc = delBoxBtn.dataset.delBox;
            openConfirm('Delete Box Label?', 'Remove box label ' + bc + ' from the packing log?', async () => {
              if (backendOnline && window.InspectoAPI) {
                try {
                  await window.InspectoAPI.deleteBox(bc);
                } catch (err) {
                  showToast((err && err.message) || 'Permission denied', 'error');
                  return;
                }
              }
              state.boxLabels = state.boxLabels.filter(b => b.boxBarcode !== bc);
              ui.currentBoxQueue = ui.currentBoxQueue.filter(x => x !== bc);
              saveState();
              renderAll();
              showToast('Deleted box label ' + bc, 'info');
            });
            return;
          }
          const adminEditBtn = e.target.closest('[data-admin-edit-user]');
          if (adminEditBtn) {
            const u = adminUsersCache.find(x => Number(x.user_id) === Number(adminEditBtn.dataset.adminEditUser));
            if (u) openAdminUserModal(u);
            return;
          }
          const adminResetBtn = e.target.closest('[data-admin-reset-pw]');
          if (adminResetBtn) {
            const u = adminUsersCache.find(x => Number(x.user_id) === Number(adminResetBtn.dataset.adminResetPw));
            if (u) openAdminResetPwModal(u);
            return;
          }
          const adminToggleBtn = e.target.closest('[data-admin-toggle-active]');
          if (adminToggleBtn) {
            const u = adminUsersCache.find(x => Number(x.user_id) === Number(adminToggleBtn.dataset.adminToggleActive));
            if (!u) return;
            window.InspectoAPI.updateUser(u.user_id, { is_active: !u.is_active })
              .then(() => {
                showToast((!u.is_active ? 'Activated' : 'Deactivated') + ' @' + u.username, 'info');
                loadAdminUsersData();
              })
              .catch(err => showToast((err && err.message) || 'Failed to update status', 'error'));
            return;
          }
          const adminDelBtn = e.target.closest('[data-admin-del-user]');
          if (adminDelBtn) {
            const u = adminUsersCache.find(x => Number(x.user_id) === Number(adminDelBtn.dataset.adminDelUser));
            if (!u) return;
            openConfirm('Delete User @' + u.username + '?', 'Permanently delete ' + u.full_name + ' (@' + u.username + ')? They will immediately lose all access.', async () => {
              try {
                await window.InspectoAPI.deleteUser(u.user_id);
                showToast('Deleted user @' + u.username, 'info');
                loadAdminUsersData();
              } catch (err) {
                showToast((err && err.message) || 'Failed to delete user', 'error');
              }
            });
            return;
          }
          const editDefect = e.target.closest('[data-edit-defect]');
          if (editDefect) {
            openDefectModal([editDefect.dataset.editDefect]);
            return;
          }
          const simBtn = e.target.closest('[data-sim-scan]');
          if (simBtn) {
            processScan(simBtn.dataset.simScan, 'record');
            if (ui.activeTab === 'lookup') renderLookupResult(simBtn.dataset.simScan);
            return;
          }
          const printOne = e.target.closest('[data-print-one]');
          if (printOne) {
            printLabels([printOne.dataset.printOne]);
            return;
          }
          const traceBtn = e.target.closest('[data-trace-bc]');
          if (traceBtn) {
            const bc = traceBtn.dataset.traceBc;
            switchTab('lookup');
            document.getElementById('lookup-input').value = bc;
            renderLookupResult(bc);
            return;
          }
          const delPiece = e.target.closest('[data-del-piece]');
          if (delPiece) {
            if (!requirePerm('scan:delete')) return;
            const bc = delPiece.dataset.delPiece;
            openConfirm('Delete Piece Record?', 'Remove barcode ' + bc + ' from the QC database?', async () => {
              if (backendOnline && window.InspectoAPI) {
                try {
                  await window.InspectoAPI.deletePiece(bc);
                } catch (err) {
                  showToast((err && err.message) || 'Permission denied', 'error');
                  return;
                }
              }
              state.pieces = state.pieces.filter(p => p.barcode !== bc);
              ui.currentBatchBarcodes = ui.currentBatchBarcodes.filter(x => x !== bc);
              saveState();
              renderAll();
              showToast('Removed ' + bc, 'info');
            });
            return;
          }
          const qPrint = e.target.closest('[data-quick-print]');
          if (qPrint) {
            const code = qPrint.dataset.quickPrint;
            ui.genMaterial = 'ALL';
            document.querySelectorAll('[data-gen-mat]').forEach(b => b.classList.toggle('active', b.dataset.genMat === 'ALL'));
            document.getElementById('gen-model-search').value = '';
            renderModelDropdown();
            document.getElementById('gen-model-select').value = code;
            renderSelectedModelInfo();
            switchTab('workstation');
            showToast('Selected ' + code + ' for barcode printing.', 'info');
            return;
          }
          const editM = e.target.closest('[data-edit-model]');
          if (editM) {
            if (!requirePerm('models:manage')) return;
            const m = findModel(editM.dataset.editModel);
            if (!m) return;
            document.getElementById('model-modal-title').textContent = 'Edit Model ' + m.code;
            document.getElementById('model-edit-orig-code').value = m.code;
            document.getElementById('model-code-input').value = m.code;
            document.getElementById('model-mat-input').value = m.material;
            document.getElementById('model-en-input').value = m.nameEn;
            document.getElementById('model-ar-input').value = m.nameAr || '';
            const stdEl = document.getElementById('model-std-box-input');
            if (stdEl) stdEl.value = m.stdBoxQty != null ? String(m.stdBoxQty) : '';
            modelModal.classList.remove('hidden');
            return;
          }
          const delM = e.target.closest('[data-del-model]');
          if (delM) {
            if (!requirePerm('models:manage')) return;
            const code = delM.dataset.delModel;
            openConfirm('Delete Model ' + code + '?', 'This removes ' + code + ' from the Models Database (existing scanned history is kept).', async () => {
              if (backendOnline && window.InspectoAPI) {
                try {
                  await window.InspectoAPI.deleteModel(code);
                } catch (err) {
                  showToast((err && err.message) || 'Permission denied', 'error');
                  return;
                }
              }
              state.models = state.models.filter(m => m.code !== code);
              saveState();
              renderAll();
              showToast('Deleted model ' + code, 'info');
            });
            return;
          }
          const editRm = e.target.closest('[data-edit-raw-mat]');
          if (editRm) {
            if (!requirePerm('materials:manage')) return;
            const rm = state.rawMaterials.find(m => Number(m.id) === Number(editRm.dataset.editRawMat));
            if (rm) openRawMaterialModal(rm);
            return;
          }
          const delRm = e.target.closest('[data-del-raw-mat]');
          if (delRm) {
            if (!requirePerm('materials:manage')) return;
            const id = Number(delRm.dataset.delRawMat);
            const rm = state.rawMaterials.find(m => Number(m.id) === id);
            openConfirm('Remove Raw Material?', 'Delete ' + (rm ? rm.code + ' — ' + rm.name : 'this material') + ' from the library? Previously scanned pieces keep their recorded snapshot.', async () => {
              if (backendOnline && window.InspectoAPI) {
                try {
                  await window.InspectoAPI.deleteMaterial(id);
                } catch (err) {
                  showToast((err && err.message) || 'Permission denied', 'error');
                  return;
                }
              }
              state.rawMaterials = state.rawMaterials.filter(m => Number(m.id) !== id);
              state.batches.forEach(b => {
                if (Array.isArray(b.materials)) b.materials = b.materials.filter(m => Number(m.materialId) !== id);
              });
              saveState();
              renderAll();
              showToast('Removed raw material.', 'info');
            });
            return;
          }
          const openBatchBtn = e.target.closest('[data-open-batch]');
          if (openBatchBtn) {
            openBatchDetailModal(openBatchBtn.dataset.openBatch);
            return;
          }
          const archBatchBtn = e.target.closest('[data-archive-batch]');
          if (archBatchBtn) {
            setProductionBatchArchived(archBatchBtn.dataset.archiveBatch, true);
            return;
          }
          const unarchBatchBtn = e.target.closest('[data-unarchive-batch]');
          if (unarchBatchBtn) {
            setProductionBatchArchived(unarchBatchBtn.dataset.unarchiveBatch, false);
            return;
          }
          const actBatch = e.target.closest('[data-activate-batch]');
          if (actBatch) {
            activateProductionBatch(actBatch.dataset.activateBatch);
            return;
          }
          const editBatch = e.target.closest('[data-edit-batch]');
          if (editBatch) {
            if (!requirePerm('materials:manage')) return;
            const b = state.batches.find(x => x.productionNumber === editBatch.dataset.editBatch);
            if (b) openBatchModal(b);
            return;
          }
          const delBatch = e.target.closest('[data-del-batch]');
          if (delBatch) {
            if (!requirePerm('materials:manage')) return;
            const pn = delBatch.dataset.delBatch;
            openConfirm('Delete Production Batch ' + pn + '?', 'Remove batch configuration ' + pn + '? Previously scanned pieces keep their production number and material snapshot.', async () => {
              if (backendOnline && window.InspectoAPI) {
                try {
                  await window.InspectoAPI.deleteBatch(pn);
                } catch (err) {
                  showToast((err && err.message) || 'Permission denied', 'error');
                  return;
                }
              }
              state.batches = state.batches.filter(x => x.productionNumber !== pn);
              if (state.activeProductionNumber === pn) state.activeProductionNumber = '';
              saveState();
              renderAll();
              showToast('Deleted production batch ' + pn, 'info');
            });
          }
        });
      }

      // Require authentication before initializing workspace
      if (window.InspectoAuth && !window.InspectoAuth.requireLoginOrRedirect()) {
        return;
      }

      // Initialize
      loadState();
      if (window.InspectoAuth) {
        const cachedUser = window.InspectoAuth.getUser();
        if (cachedUser) {
          state.inspectorName = cachedUser.full_name || cachedUser.username;
          const rb = document.getElementById('nav-user-role-badge');
          if (rb) rb.textContent = cachedUser.role;
        }
        window.InspectoAuth.applyPermissionGates(document);
        ensurePermittedActiveTab();
      }
      const today = getTodayISO();
      document.getElementById('gen-prod-date').value = today;
      document.getElementById('report-date').value = today;
      const boxDateEl = document.getElementById('box-pack-date');
      if (boxDateEl) boxDateEl.value = today;
      const boxPlanDateInit = document.getElementById('box-plan-date');
      if (boxPlanDateInit) boxPlanDateInit.value = today;
      bindEvents();
      if (window.InspectoI18n) window.InspectoI18n.applyTranslations(document);
      updateThemeUI();
      updateSoundUI();
      renderAll();
      syncFromBackend();
    })();
