import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { printDomElement } from "@/lib/printHelper";
import {
  Archive,
  ArchiveRestore,
  Barcode,
  Box,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FlaskConical,
  Plus,
  Printer,
  Search,
  Trash2,
  Undo2,
  Zap,
} from "lucide-react";
import {
  activateBatch,
  archiveBatch,
  commandScan,
  createBatch,
  deleteBatch,
  deleteBox,
  deletePiece,
  downloadExcelReport,
  generateBoxes,
  generatePieces,
  getActiveBatch,
  getDailyArchive,
  getDailyReport,
  listBatches,
  listBoxes,
  listFoamModels,
  listPieces,
  lookupPiece,
  scanPiece,
  unarchiveBatch,
  updatePieceDefect,
} from "@/api/foamLine";
import { listMaterials } from "@/api/materials";
import { Can } from "@/components/auth/Can";
import { Code128Barcode } from "@/components/common/Code128Barcode";
import { playScanBeep } from "@/lib/sound";
import { useAuthStore } from "@/stores/authStore";
import type { BoxLabelRecord, PieceRecord } from "@/types";

const TODAY = new Date().toISOString().slice(0, 10);

export function FoamWorkstationPage() {
  const isAr = useAuthStore((s) => s.locale === "ar");
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();

  const [mode, setMode] = useState<"command" | "standard">("command");
  const [modelCode, setModelCode] = useState("HT101L");
  const [prodDate, setProdDate] = useState(TODAY);
  const [grade, setGrade] = useState<"G1" | "G2" | "SC">("G1");
  const [quantity, setQuantity] = useState(1);
  const [defectReason, setDefectReason] = useState("");
  const [scanInput, setScanInput] = useState("");
  const [cmdInput, setCmdInput] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "ok" | "warn" | "err"; text: string } | null>(null);
  const [printQueue, setPrintQueue] = useState<PieceRecord[]>([]);
  const [singlePrintPiece, setSinglePrintPiece] = useState<PieceRecord | null>(null);
  const [autoPrint, setAutoPrint] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("inspecto-auto-print");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const [editingDefect, setEditingDefect] = useState<{ barcode: string; reason: string } | null>(null);

  function toggleAutoPrint() {
    const next = !autoPrint;
    setAutoPrint(next);
    try {
      localStorage.setItem("inspecto-auto-print", String(next));
    } catch {
      // ignore storage errors
    }
  }

  const singlePrintRef = useRef<HTMLDivElement>(null);
  const labelQueueRef = useRef<HTMLDivElement>(null);

  const THERMAL_60X40_CSS = `
    html, body { background: #ffffff !important; }
    .lbl-grid { display: block !important; }
    .lbl-box, .lbl-item {
      width: 60mm;
      height: 40mm;
      padding: 2mm 2.5mm;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      text-align: center;
      border: 0 !important;
      border-radius: 0 !important;
      background: #ffffff;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .lbl-box:last-child, .lbl-item:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .lbl-top {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-weight: 800;
      font-size: 9pt;
      line-height: 1.1;
      color: #000000;
    }
    .lbl-name {
      width: 100%;
      font-size: 7pt;
      font-weight: 600;
      color: #111827;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      line-height: 1.15;
    }
    .lbl-meta {
      width: 100%;
      font-size: 6.5pt;
      font-weight: 600;
      color: #111827;
      line-height: 1.1;
    }
    .lbl-box svg, .lbl-item svg {
      width: 54mm !important;
      max-height: 22mm !important;
      height: auto !important;
    }
  `;

  function triggerSingleLabelPrint(piece: PieceRecord) {
    setSinglePrintPiece(piece);
    requestAnimationFrame(() => {
      setTimeout(() => {
        printDomElement(singlePrintRef.current, {
          title: `Label 60x40mm — ${piece.barcode}`,
          pageSize: "60mm 40mm",
          pageMargin: "0",
          sheetWidth: "60mm",
          extraCss: THERMAL_60X40_CSS,
        });
        setTimeout(() => {
          setSinglePrintPiece(null);
          cmdInputRef.current?.focus();
        }, 500);
      }, 80);
    });
  }

  const cmdInputRef = useRef<HTMLInputElement>(null);

  const { data: models = [] } = useQuery({ queryKey: ["foam", "models"], queryFn: listFoamModels });
  const { data: activeBatch } = useQuery({ queryKey: ["foam", "active-batch"], queryFn: getActiveBatch });
  const { data: recentPieces = [] } = useQuery({
    queryKey: ["foam", "pieces"],
    queryFn: () => listPieces(500),
  });

  const genMut = useMutation({
    mutationFn: () =>
      generatePieces({
        modelCode,
        prodDate,
        grade,
        quantity,
        defectReason,
        inspector: user?.full_name || "QC Inspector",
      }),
    onSuccess: (created) => {
      playScanBeep("ok");
      setPrintQueue(created);
      qc.invalidateQueries({ queryKey: ["foam", "pieces"] });
      setFeedback({
        kind: "ok",
        text: `Generated ${created.length} barcode(s): ${created[0]?.barcode || ""}`,
      });
    },
    onError: (err) => {
      playScanBeep("error");
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Generate failed" });
    },
  });

  const scanMut = useMutation({
    mutationFn: (raw: string) =>
      scanPiece({
        barcode: raw.trim().toUpperCase(),
        inspector: user?.full_name || "QC Inspector",
      }),
    onSuccess: (res) => {
      setScanInput("");
      if (res.outcome === "duplicate") {
        playScanBeep("dup");
        setFeedback({ kind: "warn", text: `DUPLICATE: ${res.piece.barcode} already scanned` });
      } else {
        playScanBeep("ok");
        setFeedback({
          kind: "ok",
          text: `${res.outcome.toUpperCase()}: ${res.piece.barcode} (${res.piece.grade})`,
        });
      }
      qc.invalidateQueries({ queryKey: ["foam", "pieces"] });
    },
    onError: (err) => {
      playScanBeep("error");
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Scan failed" });
    },
  });

  const cmdMut = useMutation({
    mutationFn: (cmd: string) =>
      commandScan({
        command: cmd.trim().toUpperCase(),
        prodDate,
        inspector: user?.full_name || "QC Inspector",
      }),
    onSuccess: (res) => {
      setCmdInput("");
      if (res.action === "undone") {
        playScanBeep("undo");
        setFeedback({ kind: "warn", text: res.message });
      } else {
        playScanBeep("ok");
        setFeedback({ kind: "ok", text: res.message });
        if (res.piece) {
          setPrintQueue((prev) => [res.piece!, ...prev].slice(0, 24));
          if (autoPrint) {
            triggerSingleLabelPrint(res.piece);
          }
        }
      }
      qc.invalidateQueries({ queryKey: ["foam", "pieces"] });
      cmdInputRef.current?.focus();
    },
    onError: (err) => {
      playScanBeep("error");
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Command failed" });
      cmdInputRef.current?.focus();
    },
  });

  const defectMut = useMutation({
    mutationFn: ({ barcode, reason }: { barcode: string; reason: string }) =>
      updatePieceDefect(barcode, { defectReason: reason, notes: "" }),
    onSuccess: () => {
      setEditingDefect(null);
      qc.invalidateQueries({ queryKey: ["foam", "pieces"] });
    },
  });

  const delPieceMut = useMutation({
    mutationFn: (barcode: string) => deletePiece(barcode),
    onSuccess: () => {
      playScanBeep("undo");
      qc.invalidateQueries({ queryKey: ["foam", "pieces"] });
    },
  });

  function handleSmartCommandSubmit(e: FormEvent) {
    e.preventDefault();
    const raw = cmdInput.trim().toUpperCase();
    if (!raw) return;
    if (raw.startsWith("CMD-")) {
      cmdMut.mutate(raw);
    } else {
      // Also accept regular piece barcodes seamlessly in 1-Scan Mode!
      scanMut.mutate(raw);
      setCmdInput("");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isAr ? "محطة الطباعة والفحص — خط الفوم" : "Foam Line — Workstation & 1-Scan Mode"}
          </h1>
          <p className="text-sm text-slate-600">
            {activeBatch
              ? `Active Production Batch: ${activeBatch.productionNumber} (${activeBatch.materials.length} foam materials)`
              : "No active production batch selected"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setMode("command")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                mode === "command"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isAr ? "وضع المسح الواحد (بدون شاشة)" : "Screen-Free 1-Scan Mode"}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("standard")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                mode === "standard"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Barcode className="w-3.5 h-3.5" />
              <span>{isAr ? "طباعة ومسح قياسي" : "Standard Print & Scan"}</span>
            </button>
          </div>

          <Can permission="control_sheet:view">
            <Link
              to="/foam-line/control-sheet"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isAr ? "لوحة الأوامر A4" : "Control Sheet (A4)"}</span>
            </Link>
          </Can>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold no-print ${
            feedback.kind === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : feedback.kind === "warn"
              ? "bg-amber-50 border-amber-200 text-amber-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* MODE 1: Screen-Free 1-Scan Command Mode */}
      {mode === "command" && (
        <Can permission="scan:create">
          <div className="bg-white rounded-2xl border-2 border-blue-500/40 p-5 space-y-4 no-print">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-extrabold text-slate-900 text-sm">
                    {isAr ? "ماسح أوامر المسح الواحد (1-Scan)" : "Screen-Free 1-Scan Command Scanner"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Scan <code className="font-mono font-bold">CMD-&lt;MODEL&gt;-G1|G2|SC</code>,{" "}
                    <code className="font-mono font-bold">CMD-UNDO</code>, or any piece barcode.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAutoPrint}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition ${
                    autoPrint
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-50 text-slate-600"
                  }`}
                  title="Automatically trigger print for each scanned 1-Scan command"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{autoPrint ? "Auto-Print: ON" : "Auto-Print: OFF"}</span>
                </button>
                <input
                  type="date"
                  value={prodDate}
                  onChange={(e) => setProdDate(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold"
                />
                <Can permission="scan:delete">
                  <button
                    type="button"
                    disabled={cmdMut.isPending}
                    onClick={() => cmdMut.mutate("CMD-UNDO")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                  >
                    <Undo2 className="w-4 h-4" />
                    <span>CMD-UNDO</span>
                  </button>
                </Can>
              </div>
            </div>

            <form onSubmit={handleSmartCommandSubmit} className="flex gap-2">
              <input
                ref={cmdInputRef}
                autoFocus
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                placeholder="Scan CMD-HT101L-G1 or CMD-UNDO..."
                className="flex-1 px-4 py-3 rounded-xl border-2 border-blue-300 text-base font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={cmdMut.isPending}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold"
              >
                {isAr ? "تنفيذ" : "Execute"}
              </button>
            </form>
          </div>
        </Can>
      )}

      {/* MODE 2: Standard Print & Scan */}
      {mode === "standard" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 no-print">
          <Can permission="scan:create">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center gap-2 font-extrabold text-slate-900">
                <Barcode className="w-5 h-5 text-blue-600" />
                <span>{isAr ? "توليد وطباعة باركود" : "Generate Piece Barcodes"}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Model</label>
                  <select
                    value={modelCode}
                    onChange={(e) => setModelCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {models.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.code} — {m.nameEn} ({m.material})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Prod Date</label>
                  <input
                    type="date"
                    value={prodDate}
                    onChange={(e) => setProdDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Grade</label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value as "G1" | "G2" | "SC")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="G1">G1 — First Grade</option>
                    <option value="G2">G2 — Second Grade</option>
                    <option value="SC">SC — Scrap</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Defect Reason (G2/SC)
                  </label>
                  <input
                    value={defectReason}
                    onChange={(e) => setDefectReason(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="col-span-2 flex gap-2">
                  <button
                    type="button"
                    disabled={genMut.isPending}
                    onClick={() => genMut.mutate()}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
                  >
                    Generate Labels
                  </button>
                </div>
              </div>
            </div>
          </Can>

          <Can permission="scan:create">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-extrabold text-slate-900">
                  <ClipboardCheck className="w-5 h-5 text-emerald-600" />
                  <span>{isAr ? "مسح باركود الفحص" : "Scan QC Barcode"}</span>
                </div>
                <Can permission="scan:delete">
                  <button
                    type="button"
                    onClick={() => cmdMut.mutate("CMD-UNDO")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Undo Last</span>
                  </button>
                </Can>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (scanInput.trim()) scanMut.mutate(scanInput);
                }}
                className="flex gap-2"
              >
                <input
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  placeholder="HT101L-122622-G1-0001"
                  className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono uppercase"
                />
                <button
                  type="submit"
                  disabled={scanMut.isPending}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
                >
                  Scan
                </button>
              </form>
            </div>
          </Can>
        </div>
      )}

      {/* Dedicated Single-Label Auto-Print Target (60x40mm thermal sticker) */}
      {singlePrintPiece && (
        <div ref={singlePrintRef} className="hidden print-only">
          <div className="lbl-box border border-slate-900 rounded-lg p-3 bg-white text-center space-y-1 max-w-[320px] mx-auto">
            <div className="lbl-top flex items-center justify-between text-xs font-extrabold text-slate-900">
              <span>{singlePrintPiece.modelCode}</span>
              <span>{singlePrintPiece.grade}</span>
            </div>
            <div className="lbl-name text-[11px] text-slate-700 truncate">{singlePrintPiece.nameEn}</div>
            <Code128Barcode value={singlePrintPiece.barcode} height={42} />
            <div className="lbl-meta text-[10px] text-slate-600">
              {singlePrintPiece.prodDate}
              {singlePrintPiece.productionNumber ? ` • ${singlePrintPiece.productionNumber}` : ""}
            </div>
          </div>
        </div>
      )}

      {/* Printable Label Queue */}
      {printQueue.length > 0 && (
        <div className={`bg-white rounded-2xl border border-slate-200 p-4 space-y-3 ${singlePrintPiece ? "no-print" : ""}`}>
          <div className="flex items-center justify-between no-print">
            <span className="font-bold text-sm text-slate-900">
              Label Print Queue ({printQueue.length}) — 60×40 mm
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPrintQueue([])}
                className="text-xs font-semibold text-slate-500 hover:text-rose-600"
              >
                Clear Queue
              </button>
              <button
                type="button"
                onClick={() =>
                  printDomElement(labelQueueRef.current, {
                    title: `Inspecto Piece Labels 60x40mm (${printQueue.length})`,
                    pageSize: "60mm 40mm",
                    pageMargin: "0",
                    sheetWidth: "60mm",
                    extraCss: THERMAL_60X40_CSS,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Labels (60×40 mm)</span>
              </button>
            </div>
          </div>
          <div ref={labelQueueRef} className="lbl-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {printQueue.map((p) => (
              <div
                key={p.barcode}
                className="lbl-item border border-slate-300 rounded-xl p-3 bg-white text-center space-y-1 break-inside-avoid"
              >
                <div className="lbl-top flex items-center justify-between text-[11px] font-extrabold text-slate-900">
                  <span>{p.modelCode}</span>
                  <span>{p.grade}</span>
                </div>
                <div className="lbl-name text-[10px] text-slate-600 truncate">{p.nameEn}</div>
                <Code128Barcode value={p.barcode} height={40} />
                <div className="lbl-meta text-[10px] text-slate-600">
                  {p.prodDate}
                  {p.productionNumber ? ` • ${p.productionNumber}` : ""}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Pieces */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden no-print">
        <div className="px-4 py-3 border-b border-slate-200 font-bold text-sm text-slate-800">
          {isAr ? "أحدث الباركودات" : "Recent Piece Barcodes"} ({recentPieces.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
              <tr>
                <th className="p-3 text-start">Barcode</th>
                <th className="p-3 text-start">Model</th>
                <th className="p-3 text-start">Grade</th>
                <th className="p-3 text-start">Status</th>
                <th className="p-3 text-start">Defect Reason</th>
                <th className="p-3 text-start">Batch</th>
                <th className="p-3 text-start">QC Date</th>
                <th className="p-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentPieces.slice(0, 40).map((p) => (
                <tr key={p.barcode}>
                  <td className="p-3 font-mono font-bold text-slate-900">{p.barcode}</td>
                  <td className="p-3">{p.modelCode}</td>
                  <td className="p-3 font-bold">{p.grade}</td>
                  <td className="p-3">{p.status}</td>
                  <td className="p-3">
                    {editingDefect?.barcode === p.barcode ? (
                      <div className="flex items-center gap-1">
                        <input
                          value={editingDefect.reason}
                          onChange={(e) =>
                            setEditingDefect({ barcode: p.barcode, reason: e.target.value })
                          }
                          className="px-2 py-1 rounded border border-slate-300 text-xs w-36"
                        />
                        <button
                          type="button"
                          onClick={() => defectMut.mutate(editingDefect)}
                          className="px-2 py-1 rounded bg-emerald-600 text-white font-bold"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingDefect({ barcode: p.barcode, reason: p.defectReason || "" })
                        }
                        className="text-slate-600 hover:text-blue-600 underline decoration-dotted"
                      >
                        {p.defectReason || "Set defect"}
                      </button>
                    )}
                  </td>
                  <td className="p-3">{p.productionNumber || "—"}</td>
                  <td className="p-3">{p.qcDate || "—"}</td>
                  <td className="p-3 text-end">
                    <Can permission="scan:delete">
                      <button
                        type="button"
                        onClick={() => delPieceMut.mutate(p.barcode)}
                        className="p-1 rounded text-rose-600 hover:bg-rose-50"
                        title="Delete piece"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </Can>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function FoamBoxesPage() {
  const qc = useQueryClient();
  const [modelCode, setModelCode] = useState("HT101L");
  const [piecesQty, setPiecesQty] = useState(6);
  const [boxCount, setBoxCount] = useState(1);
  const [boxPrintQueue, setBoxPrintQueue] = useState<BoxLabelRecord[]>([]);
  const boxQueueRef = useRef<HTMLDivElement>(null);

  const { data: models = [] } = useQuery({ queryKey: ["foam", "models"], queryFn: listFoamModels });
  const { data: boxes = [] } = useQuery({ queryKey: ["foam", "boxes"], queryFn: () => listBoxes(500) });

  const genMut = useMutation({
    mutationFn: () =>
      generateBoxes({
        modelCode,
        packDate: TODAY,
        grade: "G1",
        piecesQty,
        boxCount,
      }),
    onSuccess: (created) => {
      playScanBeep("ok");
      setBoxPrintQueue(created);
      qc.invalidateQueries({ queryKey: ["foam", "boxes"] });
    },
  });

  const delMut = useMutation({
    mutationFn: (boxBarcode: string) => deleteBox(boxBarcode),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["foam", "boxes"] }),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 no-print">Warehouse Box Packing</h1>

      <Can permission="boxes:manage">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-end gap-3 no-print">
          <div className="min-w-[220px]">
            <label className="block text-xs font-bold text-slate-700 mb-1">Model</label>
            <select
              value={modelCode}
              onChange={(e) => {
                const code = e.target.value;
                setModelCode(code);
                const found = models.find((m) => m.code === code);
                if (found?.stdBoxQty) setPiecesQty(found.stdBoxQty);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {models.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.code} — {m.nameEn} {m.stdBoxQty ? `(Std: ${m.stdBoxQty})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Pieces / Box</label>
            <input
              type="number"
              min={1}
              value={piecesQty}
              onChange={(e) => setPiecesQty(Number(e.target.value))}
              className="w-28 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Box Count</label>
            <input
              type="number"
              min={1}
              value={boxCount}
              onChange={(e) => setBoxCount(Number(e.target.value))}
              className="w-28 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => genMut.mutate()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
          >
            <Box className="w-4 h-4" />
            <span>Generate Box Labels</span>
          </button>
        </div>
      </Can>

      {boxPrintQueue.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between no-print">
            <span className="font-bold text-sm">
              Box Label Print Queue — 100×70 mm ({boxPrintQueue.length})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBoxPrintQueue([])}
                className="text-xs font-semibold text-slate-500 hover:text-rose-600"
              >
                Clear Queue
              </button>
              <button
                type="button"
                onClick={() =>
                  printDomElement(boxQueueRef.current, {
                    title: `Inspecto Box Labels 100x70mm (${boxPrintQueue.length})`,
                    pageSize: "100mm 70mm",
                    pageMargin: "0",
                    sheetWidth: "100mm",
                    extraCss: `
                      .box-grid { display: block !important; margin: 0; padding: 0; }
                      .box-item {
                        width: 100mm;
                        height: 70mm;
                        padding: 3.5mm 4mm;
                        margin: 0;
                        border: 0 !important;
                        border-radius: 0 !important;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: space-between;
                        text-align: center;
                        overflow: hidden;
                        page-break-after: always;
                        break-after: page;
                        background: #ffffff !important;
                        color: #000000 !important;
                      }
                      .box-item:last-child { page-break-after: auto; break-after: auto; }
                      .box-head {
                        width: 100%;
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        border-bottom: 1.5px solid #000000;
                        padding-bottom: 1.5mm;
                        font-weight: 800;
                        font-size: 11pt;
                        color: #000000;
                      }
                      .box-grade {
                        border: 1.5px solid #000000;
                        border-radius: 3px;
                        padding: 0.5mm 2.5mm;
                        font-size: 10pt;
                        font-weight: 900;
                      }
                      .box-name {
                        width: 100%;
                        font-size: 9.5pt;
                        font-weight: 700;
                        color: #111827;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                      }
                      .box-item svg {
                        width: 90mm !important;
                        max-height: 30mm !important;
                        height: auto !important;
                      }
                      .box-meta {
                        width: 100%;
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        border-top: 1px solid #000000;
                        padding-top: 1.5mm;
                        font-size: 9pt;
                        font-weight: 700;
                        color: #000000;
                      }
                    `,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Box Labels (100×70 mm)</span>
              </button>
            </div>
          </div>
          <div ref={boxQueueRef} className="box-grid grid grid-cols-1 sm:grid-cols-2 gap-3">
            {boxPrintQueue.map((b) => (
              <div key={b.boxBarcode} className="box-item border border-slate-300 rounded-xl p-3 bg-white text-center space-y-1.5">
                <div className="box-head flex items-center justify-between border-b border-slate-200 pb-1">
                  <span className="font-extrabold text-sm text-slate-900">
                    {b.modelCode} — {b.piecesQty} pcs
                  </span>
                  <span className="box-grade px-2 py-0.5 rounded bg-slate-100 text-xs font-extrabold text-slate-900">
                    {b.grade}
                  </span>
                </div>
                <div className="box-name text-xs font-semibold text-slate-700 truncate">
                  {b.nameEn}{b.nameAr ? ` · ${b.nameAr}` : ""}
                </div>
                <Code128Barcode value={b.boxBarcode} height={54} />
                <div className="box-meta flex items-center justify-between text-[11px] font-bold text-slate-700 border-t border-slate-200 pt-1">
                  <span>Date: {b.packDate}</span>
                  <span>Batch: {b.productionNumber || "—"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden no-print">
        <table className="w-full text-xs text-start">
          <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 uppercase">
            <tr>
              <th className="p-3 text-start">Box Barcode</th>
              <th className="p-3 text-start">Model</th>
              <th className="p-3 text-start">Qty</th>
              <th className="p-3 text-start">Pack Date</th>
              <th className="p-3 text-start">Batch</th>
              <th className="p-3 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {boxes.map((b) => (
              <tr key={b.boxBarcode}>
                <td className="p-3 font-mono font-bold text-slate-900">{b.boxBarcode}</td>
                <td className="p-3">{b.modelCode}</td>
                <td className="p-3 font-bold">{b.piecesQty}</td>
                <td className="p-3">{b.packDate}</td>
                <td className="p-3">{b.productionNumber || "—"}</td>
                <td className="p-3 text-end">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setBoxPrintQueue((prev) =>
                          prev.some((x) => x.boxBarcode === b.boxBarcode) ? prev : [b, ...prev]
                        )
                      }
                      className="p-1 rounded text-blue-600 hover:bg-blue-50"
                      title="Add to 100×70 mm print queue"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <Can permission="boxes:manage">
                      <button
                        type="button"
                        onClick={() => delMut.mutate(b.boxBarcode)}
                        className="p-1 rounded text-rose-600 hover:bg-rose-50"
                        title="Delete box label"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </Can>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function FoamTraceabilityPage() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<PieceRecord | null>(null);
  const [error, setError] = useState("");

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    try {
      const piece = await lookupPiece(query.trim().toUpperCase());
      playScanBeep("ok");
      setResult(piece);
    } catch (err) {
      playScanBeep("error");
      setError(err instanceof Error ? err.message : "Barcode not found");
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-extrabold text-slate-900">Piece Barcode Traceability</h1>
      <form onSubmit={handleLookup} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter piece barcode (e.g. HT101L-122622-G1-0001)"
            className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-300 text-sm font-mono uppercase"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-sm font-bold"
        >
          Trace
        </button>
      </form>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono font-extrabold text-lg text-slate-900">{result.barcode}</span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">
              {result.grade} / {result.status}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div><span className="text-slate-500 block">Model</span><strong>{result.modelCode} — {result.nameEn}</strong></div>
            <div><span className="text-slate-500 block">Production Batch</span><strong>{result.productionNumber || "—"}</strong></div>
            <div><span className="text-slate-500 block">Inspector</span><strong>{result.inspector || "—"}</strong></div>
          </div>
          {result.rawMaterials.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <div className="text-xs font-bold text-slate-700 mb-2">Raw Materials Snapshot</div>
              <div className="flex flex-wrap gap-2">
                {result.rawMaterials.map((rm) => (
                  <span key={rm.materialId} className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold">
                    {rm.code} — {rm.name} {rm.lotNumber ? `(Lot: ${rm.lotNumber})` : ""}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FoamBatchesPage() {
  const qc = useQueryClient();
  const [prodNum, setProdNum] = useState("");
  const [selectedMatIds, setSelectedMatIds] = useState<number[]>([]);
  const [notes, setNotes] = useState("");

  const { data: batches = [] } = useQuery({ queryKey: ["foam", "batches"], queryFn: listBatches });
  const { data: foamMaterials = [] } = useQuery({
    queryKey: ["materials", "list", "foam_injection"],
    queryFn: () => listMaterials({ section: "foam_injection" }),
  });

  const createMut = useMutation({
    mutationFn: () =>
      createBatch({
        productionNumber: prodNum.trim().toUpperCase(),
        materialCategory: "All",
        notes,
        isActive: true,
        materials: selectedMatIds.map((id) => ({ materialId: id, lotNumber: "", ratio: "" })),
      }),
    onSuccess: () => {
      setProdNum("");
      setNotes("");
      setSelectedMatIds([]);
      qc.invalidateQueries({ queryKey: ["foam"] });
    },
  });

  const activateMut = useMutation({
    mutationFn: (pn: string) => activateBatch(pn),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["foam"] }),
  });

  const archiveMut = useMutation({
    mutationFn: ({ pn, archive }: { pn: string; archive: boolean }) =>
      archive ? archiveBatch(pn) : unarchiveBatch(pn),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["foam"] }),
  });

  const delMut = useMutation({
    mutationFn: (pn: string) => deleteBatch(pn),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["foam"] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Production Batches (Foam Injection)</h1>
      </div>

      <Can permission="materials:manage">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <FlaskConical className="w-4 h-4 text-blue-600" />
            <span>Create &amp; Activate Production Batch</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={prodNum}
              onChange={(e) => setProdNum(e.target.value)}
              placeholder="Production Number (e.g. PO-2026-101)"
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
            />
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Batch notes (optional)"
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-600 mb-2">
              Select Foam Injection Chemicals ({foamMaterials.length} available)
            </div>
            <div className="flex flex-wrap gap-2">
              {foamMaterials.map((m) => {
                const picked = selectedMatIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setSelectedMatIds(
                        picked ? selectedMatIds.filter((x) => x !== m.id) : [...selectedMatIds, m.id]
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      picked
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300"
                    }`}
                  >
                    {m.code} — {m.name}
                  </button>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            disabled={!prodNum.trim() || createMut.isPending}
            onClick={() => createMut.mutate()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>Create &amp; Activate Batch</span>
          </button>
        </div>
      </Can>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {batches.map((b) => (
          <div
            key={b.productionNumber}
            className={`bg-white rounded-2xl border border-slate-200 p-4 space-y-2 ${
              b.isArchived ? "opacity-65" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900">{b.productionNumber}</span>
                {b.isArchived && (
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                    Archived
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {b.isActive ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Active
                  </span>
                ) : (
                  <Can permission="materials:manage">
                    <button
                      type="button"
                      onClick={() => activateMut.mutate(b.productionNumber)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-600 hover:text-white text-xs font-bold"
                    >
                      Set Active
                    </button>
                  </Can>
                )}
                <Can permission="materials:manage">
                  <button
                    type="button"
                    onClick={() => archiveMut.mutate({ pn: b.productionNumber, archive: !b.isArchived })}
                    title={b.isArchived ? "Restore Batch" : "Archive Batch"}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                  >
                    {b.isArchived ? (
                      <ArchiveRestore className="w-3.5 h-3.5" />
                    ) : (
                      <Archive className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => delMut.mutate(b.productionNumber)}
                    title="Delete Batch"
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </Can>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {b.materials.map((m) => (
                <span key={m.materialId} className="px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-semibold">
                  {m.code}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FoamReportsPage() {
  const [date, setDate] = useState(TODAY);
  const [dateType, setDateType] = useState<"qcDate" | "prodDate">("qcDate");
  const [material, setMaterial] = useState("ALL");

  const { data: report } = useQuery({
    queryKey: ["foam", "daily-report", date, dateType, material],
    queryFn: () => getDailyReport({ date, date_type: dateType, material }),
  });

  const { data: archive = [] } = useQuery({
    queryKey: ["foam", "daily-archive"],
    queryFn: getDailyArchive,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-slate-900">Daily QC Report &amp; Archive</h1>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date === "ALL" ? TODAY : date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          />
          <button
            type="button"
            onClick={() => setDate(date === "ALL" ? TODAY : "ALL")}
            className={`px-3 py-2 rounded-xl border text-xs font-bold ${
              date === "ALL"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            All Dates
          </button>
          <select
            value={dateType}
            onChange={(e) => setDateType(e.target.value as "qcDate" | "prodDate")}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="qcDate">By QC Date</option>
            <option value="prodDate">By Prod Date</option>
          </select>
          <select
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="ALL">All Materials</option>
            <option value="Foam">Foam</option>
            <option value="Memory Foam">Memory Foam</option>
            <option value="Micro Fiber">Micro Fiber</option>
            <option value="GEL">GEL</option>
          </select>
          <Can permission="reports:export">
            <button
              type="button"
              onClick={() => downloadExcelReport({ date, date_type: dateType, material })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <Download className="w-4 h-4" />
              <span>Export Excel (.xlsx)</span>
            </button>
          </Can>
        </div>
      </div>

      {report && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500 font-bold">Total Scanned</div>
              <div className="text-2xl font-extrabold mt-1">{report.totalScanned}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs text-emerald-600 font-bold">G1 (Pass)</div>
              <div className="text-2xl font-extrabold mt-1 text-emerald-700">{report.totalG1}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs text-amber-600 font-bold">G2</div>
              <div className="text-2xl font-extrabold mt-1 text-amber-700">{report.totalG2}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs text-rose-600 font-bold">Scrap</div>
              <div className="text-2xl font-extrabold mt-1 text-rose-700">{report.totalSC}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs text-blue-600 font-bold">Yield %</div>
              <div className="text-2xl font-extrabold mt-1 text-blue-700">{report.yieldPct}%</div>
            </div>
          </div>

          {report.rows?.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 font-bold text-sm">
                Model Breakdown
              </div>
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                  <tr>
                    <th className="p-3 text-start">Model</th>
                    <th className="p-3 text-start">Material</th>
                    <th className="p-3 text-end">G1</th>
                    <th className="p-3 text-end">G2</th>
                    <th className="p-3 text-end">SC</th>
                    <th className="p-3 text-end">Total</th>
                    <th className="p-3 text-end">Yield %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.rows.map(
                    (r: {
                      code: string;
                      nameEn: string;
                      material: string;
                      G1: number;
                      G2: number;
                      SC: number;
                      total: number;
                      yieldPct: number;
                    }) => (
                      <tr key={r.code}>
                        <td className="p-3 font-bold">
                          {r.code} — {r.nameEn}
                        </td>
                        <td className="p-3">{r.material}</td>
                        <td className="p-3 text-end text-emerald-700 font-bold">{r.G1}</td>
                        <td className="p-3 text-end text-amber-700 font-bold">{r.G2}</td>
                        <td className="p-3 text-end text-rose-700 font-bold">{r.SC}</td>
                        <td className="p-3 text-end font-extrabold">{r.total}</td>
                        <td className="p-3 text-end font-bold text-blue-700">{r.yieldPct}%</td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {archive.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 font-bold text-sm">
            Daily Production Archive
          </div>
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
              <tr>
                <th className="p-3 text-start">Date</th>
                <th className="p-3 text-end">G1</th>
                <th className="p-3 text-end">G2</th>
                <th className="p-3 text-end">SC</th>
                <th className="p-3 text-end">Total</th>
                <th className="p-3 text-end">Yield %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {archive.map((a) => (
                <tr
                  key={a.date}
                  onClick={() => setDate(a.date)}
                  className="cursor-pointer hover:bg-slate-50"
                >
                  <td className="p-3 font-bold text-blue-600">{a.date}</td>
                  <td className="p-3 text-end">{a.G1}</td>
                  <td className="p-3 text-end">{a.G2}</td>
                  <td className="p-3 text-end">{a.SC}</td>
                  <td className="p-3 text-end font-bold">{a.total}</td>
                  <td className="p-3 text-end font-bold">{a.yieldPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
