import React, { useMemo } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import AirwayBillSheet from "./AirwayBillSheet";
import {
  AWB_COPIES,
  mapShipmentToAwbData
} from "../utils/airwayBillDefaults";

export default function AirwayBillModal({ isOpen, onClose, shipment }) {
  const awbData = useMemo(() => mapShipmentToAwbData(shipment), [shipment]);

  if (!isOpen) return null;

  const activeCopyIds =
    Array.isArray(awbData.selectedCopies) && awbData.selectedCopies.length > 0
      ? awbData.selectedCopies
      : AWB_COPIES.map((c) => c.id);

  const copiesToPrint = AWB_COPIES.filter((c) => activeCopyIds.includes(c.id));

  // Chunk copies into pairs for A4 Portrait (2 copies per page)
  const portraitPages = [];
  for (let i = 0; i < copiesToPrint.length; i += 2) {
    portraitPages.push(copiesToPrint.slice(i, i + 2));
  }

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* SCREEN MODAL: CLEAN A4 PORTRAIT PRINT PREVIEW */}
      <div className="no-print fixed inset-0 z-[100] bg-slate-900/75 backdrop-blur-sm flex flex-col">
        {/* TOP BAR */}
        <div className="bg-white border-b border-slate-200 px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <img
              src="/unex_logo_transparent.png"
              alt="UNEX"
              className="h-11 w-auto object-contain"
            />
            <div className="h-6 w-px bg-slate-200" />
            <div>
              <h2 className="text-base md:text-lg font-extrabold text-slate-900 leading-tight flex items-center gap-2">
                <span>A4 Airway Bill (Portrait)</span>
                <span className="text-xs font-mono bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md">
                  #{awbData.awbNumber || "NEW"}
                </span>
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {copiesToPrint.map((c) => c.label).join(" · ")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl">
              A4 Portrait · 2 Copies / Page
            </span>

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

        {/* FULL-WIDTH A4 PORTRAIT PREVIEW */}
        <div className="flex-1 bg-slate-200/85 overflow-y-auto p-6 flex flex-col items-center gap-6 custom-scrollbar">
          <div className="w-full max-w-[680px] flex items-center justify-between text-xs text-slate-600 font-semibold">
            <span>A4 Portrait (210mm × 297mm · 2 Copies per Page)</span>
            <span className="bg-white px-2.5 py-1 rounded-md border border-slate-300 text-slate-700">
              {copiesToPrint.length} {copiesToPrint.length === 1 ? "Copy" : "Copies"} · {portraitPages.length}{" "}
              {portraitPages.length === 1 ? "Page" : "Pages"}
            </span>
          </div>

          {portraitPages.map((pair, pageIdx) => (
            <div
              key={pageIdx}
              className="bg-white shadow-xl border border-slate-300 p-4 rounded-sm flex flex-col justify-start gap-3"
              style={{ width: "680px", minHeight: "960px" }}
            >
              {pair.map((copy, idx) => (
                <React.Fragment key={copy.id}>
                  <div style={{ width: "646px", height: "448px", overflow: "hidden" }}>
                    <div
                      style={{
                        transform: "scale(0.6094)",
                        transformOrigin: "top left",
                        width: "1060px",
                        height: "734px"
                      }}
                    >
                      <AirwayBillSheet data={awbData} copyLabel={copy.label} />
                    </div>
                  </div>
                  {idx === 0 && pair.length === 2 && (
                    <div className="border-t border-dashed border-slate-400 my-0.5 relative flex items-center justify-center">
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

      {/* PORTAL PRINT CONTAINER (A4 PORTRAIT ONLY) */}
      {createPortal(
        <div id="awb-print-root">
          <style>{`@page { size: A4 portrait; margin: 0; }`}</style>
          {portraitPages.map((pair, pageIdx) => (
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
