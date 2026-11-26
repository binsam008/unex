import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import AirwayBillSheet from "./AirwayBillSheet";
import {
  AWB_COPIES,
  mapShipmentToAwbData
} from "../utils/airwayBillDefaults";

export default function AirwayBillModal({ isOpen, onClose, shipment }) {
  const [paperLayout, setPaperLayout] = useState("landscape-1"); // "landscape-1" | "portrait-2"

  const awbData = useMemo(() => mapShipmentToAwbData(shipment), [shipment]);

  if (!isOpen) return null;

  const activeCopyIds =
    Array.isArray(awbData.selectedCopies) && awbData.selectedCopies.length > 0
      ? awbData.selectedCopies
      : AWB_COPIES.map((c) => c.id);

  const copiesToPrint = AWB_COPIES.filter((c) => activeCopyIds.includes(c.id));

  // Chunk copies into pairs for A4 Portrait 2-per-page layout
  const portraitPages = [];
  for (let i = 0; i < copiesToPrint.length; i += 2) {
    portraitPages.push(copiesToPrint.slice(i, i + 2));
  }

  const handlePrint = () => {
    window.print();
  };

  const pageOrientationCss =
    paperLayout === "landscape-1"
      ? "@page { size: A4 landscape; margin: 0; }"
      : "@page { size: A4 portrait; margin: 0; }";

  return (
    <>
      {/* SCREEN MODAL: CLEAN A4 PRINT PREVIEW */}
      <div className="no-print fixed inset-0 z-[100] bg-slate-900/75 backdrop-blur-sm flex flex-col">
        {/* TOP BAR */}
        <div className="bg-white border-b border-slate-200 px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <img
              src="/unex_logo_transparent.png"
              alt="UNEX"
              className="h-9 w-auto object-contain"
            />
            <div className="h-6 w-px bg-slate-200" />
            <div>
              <h2 className="text-base md:text-lg font-extrabold text-slate-900 leading-tight flex items-center gap-2">
                <span>A4 Airway Bill</span>
                <span className="text-xs font-mono bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md">
                  #{awbData.awbNumber || "NEW"}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                {copiesToPrint.map((c) => c.label).join(" · ")}
              </p>
            </div>
          </div>

          {/* Print & Layout Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setPaperLayout("landscape-1")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  paperLayout === "landscape-1"
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                A4 Landscape (1/Page)
              </button>
              <button
                type="button"
                onClick={() => setPaperLayout("portrait-2")}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  paperLayout === "portrait-2"
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                A4 Portrait (2/Page)
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-[#1f4e96] hover:bg-[#173c75] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-blue-900/20 transition-all cursor-pointer"
            >
              <Printer size={16} />
              <span>
                Print A4 ({copiesToPrint.length} {copiesToPrint.length === 1 ? "Copy" : "Copies"})
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all cursor-pointer"
              title="Close Airway Bill Preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* FULL-WIDTH A4 PREVIEW */}
        <div className="flex-1 bg-slate-200/85 overflow-y-auto p-6 flex flex-col items-center gap-6 custom-scrollbar">
          <div className="w-full max-w-[920px] flex items-center justify-between text-xs text-slate-600 font-semibold">
            <span>
              {paperLayout === "landscape-1"
                ? "A4 Landscape (297mm × 210mm · 1 Copy per Page)"
                : "A4 Portrait (210mm × 297mm · 2 Copies per Page)"}
            </span>
            <span className="bg-white px-2.5 py-1 rounded-md border border-slate-300 text-slate-700">
              {copiesToPrint.length} {copiesToPrint.length === 1 ? "Copy" : "Copies"}
            </span>
          </div>

          {paperLayout === "landscape-1"
            ? copiesToPrint.map((copy) => (
                <div
                  key={copy.id}
                  className="bg-white shadow-xl border border-slate-300 p-3 rounded-sm"
                  style={{ width: "860px" }}
                >
                  <div style={{ width: "834px", height: "578px", overflow: "hidden" }}>
                    <div
                      style={{
                        transform: "scale(0.7868)",
                        transformOrigin: "top left",
                        width: "1060px",
                        height: "734px"
                      }}
                    >
                      <AirwayBillSheet data={awbData} copyLabel={copy.label} />
                    </div>
                  </div>
                </div>
              ))
            : portraitPages.map((pair, pageIdx) => (
                <div
                  key={pageIdx}
                  className="bg-white shadow-xl border border-slate-300 p-4 rounded-sm flex flex-col justify-between gap-3"
                  style={{ width: "640px", minHeight: "905px" }}
                >
                  {pair.map((copy, idx) => (
                    <React.Fragment key={copy.id}>
                      <div style={{ width: "606px", height: "420px", overflow: "hidden" }}>
                        <div
                          style={{
                            transform: "scale(0.5717)",
                            transformOrigin: "top left",
                            width: "1060px",
                            height: "734px"
                          }}
                        >
                          <AirwayBillSheet data={awbData} copyLabel={copy.label} />
                        </div>
                      </div>
                      {idx === 0 && pair.length === 2 && (
                        <div className="border-t border-dashed border-slate-400 my-1 relative flex items-center justify-center">
                          <span className="bg-white px-2 text-[10px] text-slate-400 font-mono">
                            ✂ CUT HERE
                          </span>
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              ))}
        </div>
      </div>

      {/* PORTAL PRINT CONTAINER (ONLY VISIBLE WHEN PRINTING ON A4) */}
      {createPortal(
        <div id="awb-print-root">
          <style>{pageOrientationCss}</style>
          {paperLayout === "landscape-1"
            ? copiesToPrint.map((copy, idx) => (
                <div
                  key={copy.id}
                  className={`awb-print-page awb-print-landscape ${
                    idx < copiesToPrint.length - 1 ? "awb-page-break" : ""
                  }`}
                >
                  <div className="awb-landscape-scaler">
                    <AirwayBillSheet data={awbData} copyLabel={copy.label} />
                  </div>
                </div>
              ))
            : portraitPages.map((pair, pageIdx) => (
                <div
                  key={pageIdx}
                  className={`awb-print-page awb-print-portrait ${
                    pageIdx < portraitPages.length - 1 ? "awb-page-break" : ""
                  }`}
                >
                  {pair.map((copy, idx) => (
                    <React.Fragment key={copy.id}>
                      <div className="awb-portrait-slot">
                        <div className="awb-portrait-scaler">
                          <AirwayBillSheet data={awbData} copyLabel={copy.label} />
                        </div>
                      </div>
                      {idx === 0 && pair.length === 2 && (
                        <div className="awb-cut-line">
                          <span>✂</span>
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              ))}
        </div>,
        document.body
      )}
    </>
  );
}
