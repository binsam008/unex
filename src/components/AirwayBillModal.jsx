import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Printer,
  X,
  ScanBarcode,
  RefreshCw,
  Save,
  Check,
  FileStack,
  Calculator
} from "lucide-react";
import AirwayBillSheet from "./AirwayBillSheet";
import {
  AWB_COPIES,
  DEFAULT_AWB_DATA,
  mapShipmentToAwbData
} from "../utils/airwayBillDefaults";

export default function AirwayBillModal({
  isOpen,
  onClose,
  shipment,
  onSaveToShipment,
  canSaveToShipment = false
}) {
  const [awbData, setAwbData] = useState(DEFAULT_AWB_DATA);
  const [selectedCopies, setSelectedCopies] = useState(AWB_COPIES.map((c) => c.id));
  const [paperLayout, setPaperLayout] = useState("landscape-1"); // "landscape-1" | "portrait-2"
  const [activeTab, setActiveTab] = useState("parties"); // "parties" | "cargo" | "charges"
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAwbData(mapShipmentToAwbData(shipment));
      setSelectedCopies(AWB_COPIES.map((c) => c.id));
      setSavedNotice(false);
    }
  }, [isOpen, shipment]);

  if (!isOpen) return null;

  const updateField = (field, value) => {
    setAwbData((prev) => ({ ...prev, [field]: value }));
  };

  const generateRandomAwb = () => {
    const num = Math.floor(1000000 + Math.random() * 9000000);
    updateField("awbNumber", String(num));
  };

  const autoCalcWeights = () => {
    const l = parseFloat(awbData.dimL) || 0;
    const w = parseFloat(awbData.dimW) || 0;
    const h = parseFloat(awbData.dimH) || 0;
    const pcs = Math.max(1, parseInt(awbData.pieces, 10) || 1);
    const actual = parseFloat(awbData.actualWeight) || 0;

    const volWeight = l > 0 && w > 0 && h > 0 ? ((l * w * h) / 5000) * pcs : parseFloat(awbData.volumeWeight) || 0;
    const volRounded = volWeight > 0 ? volWeight.toFixed(2) : "";
    const chargeable = Math.max(actual, volWeight);

    setAwbData((prev) => ({
      ...prev,
      volumeWeight: volRounded || prev.volumeWeight,
      chargeableWeight: chargeable > 0 ? chargeable.toFixed(2) : prev.chargeableWeight
    }));
  };

  const autoCalcTotal = () => {
    const f = parseFloat(awbData.freightCharges) || 0;
    const v = parseFloat(awbData.vat) || 0;
    const h = parseFloat(awbData.handlingFee) || 0;
    const sum = f + v + h;
    updateField("totalCharges", sum > 0 ? sum.toFixed(2) : "");
  };

  const toggleCopy = (copyId) => {
    setSelectedCopies((prev) => {
      if (prev.includes(copyId)) {
        if (prev.length === 1) return prev; // Keep at least 1 selected
        return prev.filter((id) => id !== copyId);
      }
      return AWB_COPIES.map((c) => c.id).filter((id) => id === copyId || prev.includes(id));
    });
  };

  const copiesToPrint = AWB_COPIES.filter((c) => selectedCopies.includes(c.id));

  // Chunk copies into pairs for A4 Portrait 2-per-page layout
  const portraitPages = [];
  for (let i = 0; i < copiesToPrint.length; i += 2) {
    portraitPages.push(copiesToPrint.slice(i, i + 2));
  }

  const handlePrint = () => {
    window.print();
  };

  const handleSave = async () => {
    if (!onSaveToShipment) return;
    setSaving(true);
    try {
      await onSaveToShipment(awbData);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const pageOrientationCss =
    paperLayout === "landscape-1"
      ? "@page { size: A4 landscape; margin: 0; }"
      : "@page { size: A4 portrait; margin: 0; }";

  return (
    <>
      {/* SCREEN MODAL STUDIO */}
      <div className="no-print fixed inset-0 z-[100] bg-slate-900/70 backdrop-blur-sm flex flex-col">
        {/* TOP STUDIO BAR */}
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
                <span>Airway Bill Studio</span>
                <span className="text-xs font-mono bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md">
                  #{awbData.awbNumber || "NEW"}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                A4 Print System · Code 128 Barcode · 4-Copy Set (POD, Accounts, Transit, Shipping)
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* A4 Layout Selector */}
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

            {canSaveToShipment && (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
              >
                {savedNotice ? <Check size={15} /> : <Save size={15} />}
                <span>{saving ? "Saving..." : savedNotice ? "Saved!" : "Save to Shipment"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-[#1f4e96] hover:bg-[#173c75] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-blue-900/20 transition-all cursor-pointer"
            >
              <Printer size={16} />
              <span>Print A4 ({copiesToPrint.length} {copiesToPrint.length === 1 ? "Copy" : "Copies"})</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all cursor-pointer"
              title="Close Airway Bill Studio"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* STUDIO BODY: LEFT EDITOR + RIGHT LIVE A4 PREVIEW */}
        <div className="flex-1 overflow-hidden grid lg:grid-cols-12">
          {/* LEFT EDITOR PANEL */}
          <div className="lg:col-span-4 xl:col-span-4 bg-white border-r border-slate-200 flex flex-col overflow-hidden">
            {/* Copy Selection Bar */}
            <div className="p-3.5 border-b border-slate-200 bg-slate-50/70 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <FileStack size={13} className="text-[#1f4e96]" />
                  Copies to Generate
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCopies(AWB_COPIES.map((c) => c.id))}
                  className="text-[11px] font-bold text-[#1f4e96] hover:underline cursor-pointer"
                >
                  Select All 4
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {AWB_COPIES.map((copy) => {
                  const active = selectedCopies.includes(copy.id);
                  return (
                    <button
                      key={copy.id}
                      type="button"
                      onClick={() => toggleCopy(copy.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center justify-between transition-all cursor-pointer ${
                        active
                          ? "bg-[#1f4e96] text-white border-[#1f4e96] shadow-sm"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <span>{copy.label}</span>
                      {active && <Check size={12} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* AWB Number + Barcode Quick Bar */}
            <div className="p-3.5 border-b border-slate-200 space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                AWB / Barcode Number
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <ScanBarcode size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={awbData.awbNumber}
                    onChange={(e) => updateField("awbNumber", e.target.value)}
                    placeholder="e.g. 1214834"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-[#1f4e96] outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={generateRandomAwb}
                  className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1 border border-slate-200 cursor-pointer"
                  title="Generate new 7-digit AWB number"
                >
                  <RefreshCw size={13} />
                  Gen
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <input
                  type="text"
                  value={awbData.origin}
                  onChange={(e) => updateField("origin", e.target.value)}
                  placeholder="Origin (e.g. DXB)"
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:border-[#1f4e96] outline-none"
                />
                <input
                  type="text"
                  value={awbData.destination}
                  onChange={(e) => updateField("destination", e.target.value)}
                  placeholder="Destination (e.g. BLR)"
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:border-[#1f4e96] outline-none"
                />
              </div>
            </div>

            {/* Editor Tabs */}
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-bold">
              {[
                { id: "parties", label: "Shipper & Receiver" },
                { id: "cargo", label: "Cargo & Weight" },
                { id: "charges", label: "Charges & Pickup" }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2.5 px-2 border-b-2 transition-all cursor-pointer ${
                    activeTab === tab.id
                      ? "border-[#1f4e96] text-[#1f4e96] bg-white"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Scrollable Editor Fields */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar text-xs">
              {activeTab === "parties" && (
                <>
                  {/* Shipper */}
                  <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="font-extrabold text-[#1f4e96] uppercase tracking-wider text-[11px]">
                      Shipper / Consignor
                    </div>
                    <input
                      type="text"
                      placeholder="Company / Full Name"
                      value={awbData.shipperName}
                      onChange={(e) => updateField("shipperName", e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                    />
                    <textarea
                      rows={2}
                      placeholder="Street / Building Address"
                      value={awbData.shipperAddress}
                      onChange={(e) => updateField("shipperAddress", e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96] resize-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="City"
                        value={awbData.shipperCity}
                        onChange={(e) => updateField("shipperCity", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="text"
                        placeholder="Post / Zip Code"
                        value={awbData.shipperPostalCode}
                        onChange={(e) => updateField("shipperPostalCode", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Country"
                        value={awbData.shipperCountry}
                        onChange={(e) => updateField("shipperCountry", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="text"
                        placeholder="Contact Name"
                        value={awbData.shipperContact}
                        onChange={(e) => updateField("shipperContact", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Telephone No."
                      value={awbData.shipperPhone}
                      onChange={(e) => updateField("shipperPhone", e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                    />
                  </div>

                  {/* Receiver */}
                  <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="font-extrabold text-[#1f4e96] uppercase tracking-wider text-[11px]">
                      Receiver / Consignee
                    </div>
                    <input
                      type="text"
                      placeholder="Company / Full Name"
                      value={awbData.receiverName}
                      onChange={(e) => updateField("receiverName", e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                    />
                    <textarea
                      rows={2}
                      placeholder="Street / Building Address"
                      value={awbData.receiverAddress}
                      onChange={(e) => updateField("receiverAddress", e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96] resize-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="City"
                        value={awbData.receiverCity}
                        onChange={(e) => updateField("receiverCity", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="text"
                        placeholder="Post / Zip Code"
                        value={awbData.receiverPostalCode}
                        onChange={(e) => updateField("receiverPostalCode", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Country"
                        value={awbData.receiverCountry}
                        onChange={(e) => updateField("receiverCountry", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="text"
                        placeholder="Contact Name"
                        value={awbData.receiverContact}
                        onChange={(e) => updateField("receiverContact", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Telephone No."
                      value={awbData.receiverPhone}
                      onChange={(e) => updateField("receiverPhone", e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                    />
                  </div>
                </>
              )}

              {activeTab === "cargo" && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      Description of Contents
                    </label>
                    <textarea
                      rows={3}
                      placeholder="e.g. Electronic components, packed in 2 corrugated cartons"
                      value={awbData.description}
                      onChange={(e) => updateField("description", e.target.value)}
                      className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-[#1f4e96] resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">Service Type</label>
                      <select
                        value={awbData.serviceType}
                        onChange={(e) => updateField("serviceType", e.target.value)}
                        className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      >
                        <option value="Express">Express</option>
                        <option value="Economy">Economy</option>
                        <option value="Ground">Ground</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">No. of Pieces</label>
                      <input
                        type="number"
                        min="1"
                        value={awbData.pieces}
                        onChange={(e) => updateField("pieces", e.target.value)}
                        className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-[#1f4e96]"
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-[#1f4e96] uppercase text-[11px]">
                        Dimensions (CM) &amp; Weights (KG)
                      </span>
                      <button
                        type="button"
                        onClick={autoCalcWeights}
                        className="text-[11px] font-bold text-[#1f4e96] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Calculator size={12} /> Auto Calc
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        placeholder="L (cm)"
                        value={awbData.dimL}
                        onChange={(e) => updateField("dimL", e.target.value)}
                        className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="number"
                        placeholder="W (cm)"
                        value={awbData.dimW}
                        onChange={(e) => updateField("dimW", e.target.value)}
                        className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="number"
                        placeholder="H (cm)"
                        value={awbData.dimH}
                        onChange={(e) => updateField("dimH", e.target.value)}
                        className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Actual Wt"
                        value={awbData.actualWeight}
                        onChange={(e) => updateField("actualWeight", e.target.value)}
                        className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="text"
                        placeholder="Volume Wt"
                        value={awbData.volumeWeight}
                        onChange={(e) => updateField("volumeWeight", e.target.value)}
                        className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="text"
                        placeholder="Chargeable"
                        value={awbData.chargeableWeight}
                        onChange={(e) => updateField("chargeableWeight", e.target.value)}
                        className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Logistics Mode (Air/Sea)"
                      value={awbData.logisticsMode}
                      onChange={(e) => updateField("logisticsMode", e.target.value)}
                      className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-[#1f4e96]"
                    />
                    <input
                      type="text"
                      placeholder="Shipment Type (FCL/Box)"
                      value={awbData.shipmentType}
                      onChange={(e) => updateField("shipmentType", e.target.value)}
                      className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-[#1f4e96]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Special Remarks</label>
                    <input
                      type="text"
                      placeholder="e.g. Fragile / Handle with care"
                      value={awbData.remarks}
                      onChange={(e) => updateField("remarks", e.target.value)}
                      className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-[#1f4e96]"
                    />
                  </div>
                </div>
              )}

              {activeTab === "charges" && (
                <div className="space-y-3">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-[#1f4e96] uppercase text-[11px]">
                        Billing &amp; Charges
                      </span>
                      <button
                        type="button"
                        onClick={autoCalcTotal}
                        className="text-[11px] font-bold text-[#1f4e96] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Calculator size={12} /> Sum Total
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Currency (e.g. AED, INR, USD)"
                        value={awbData.currency}
                        onChange={(e) => updateField("currency", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="text"
                        placeholder="Freight Charges"
                        value={awbData.freightCharges}
                        onChange={(e) => updateField("freightCharges", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="text"
                        placeholder="VAT"
                        value={awbData.vat}
                        onChange={(e) => updateField("vat", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="text"
                        placeholder="Handling Fee"
                        value={awbData.handlingFee}
                        onChange={(e) => updateField("handlingFee", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="TOTAL"
                      value={awbData.totalCharges}
                      onChange={(e) => updateField("totalCharges", e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg font-bold outline-none focus:border-[#1f4e96]"
                    />
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="font-extrabold text-[#1f4e96] uppercase text-[11px]">
                      Shipper Sign-Off &amp; UNEX Pickup
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Shipper Print Name"
                        value={awbData.shipperPrintName}
                        onChange={(e) => updateField("shipperPrintName", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="text"
                        placeholder="Shipper Date (DD/MM/YYYY)"
                        value={awbData.shipperDate}
                        onChange={(e) => updateField("shipperDate", e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Picked up by (UNEX Officer)"
                      value={awbData.pickupOfficer}
                      onChange={(e) => updateField("pickupOfficer", e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Pickup Date"
                        value={awbData.pickupDate}
                        onChange={(e) => updateField("pickupDate", e.target.value)}
                        className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <input
                        type="text"
                        placeholder="Time (e.g. 10:30)"
                        value={awbData.pickupTime}
                        onChange={(e) => updateField("pickupTime", e.target.value)}
                        className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      />
                      <select
                        value={awbData.pickupPeriod}
                        onChange={(e) => updateField("pickupPeriod", e.target.value)}
                        className="px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1f4e96]"
                      >
                        <option value="AM">AM</option>
                        <option value="PM">PM</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT LIVE A4 PREVIEW PANEL */}
          <div className="lg:col-span-8 xl:col-span-8 bg-slate-200/80 overflow-y-auto p-6 flex flex-col items-center gap-6 custom-scrollbar">
            <div className="w-full max-w-[920px] flex items-center justify-between text-xs text-slate-600 font-semibold">
              <span>
                Live A4 Preview · {paperLayout === "landscape-1" ? "A4 Landscape (297mm × 210mm, 1 Copy per Page)" : "A4 Portrait (210mm × 297mm, 2 Copies per Page)"}
              </span>
              <span className="bg-white px-2.5 py-1 rounded-md border border-slate-300 text-slate-700">
                {copiesToPrint.length} {copiesToPrint.length === 1 ? "Copy" : "Copies"} Selected
              </span>
            </div>

            {paperLayout === "landscape-1" ? (
              copiesToPrint.map((copy) => (
                <div
                  key={copy.id}
                  className="bg-white shadow-xl border border-slate-300 p-3 rounded-sm"
                  style={{ width: "860px" }}
                >
                  <div
                    style={{
                      width: "834px",
                      height: "578px",
                      overflow: "hidden"
                    }}
                  >
                    <div
                      style={{
                        transform: "scale(0.7868)",
                        transformOrigin: "top left",
                        width: "1060px",
                        height: "734px"
                      }}
                    >
                      <AirwayBillSheet
                        data={awbData}
                        copyLabel={copy.label}
                        copyBadge={copy.badge}
                      />
                    </div>
                  </div>
                </div>
              ))
            ) : (
              portraitPages.map((pair, pageIdx) => (
                <div
                  key={pageIdx}
                  className="bg-white shadow-xl border border-slate-300 p-4 rounded-sm flex flex-col justify-between gap-3"
                  style={{ width: "640px", minHeight: "905px" }}
                >
                  {pair.map((copy, idx) => (
                    <React.Fragment key={copy.id}>
                      <div
                        style={{
                          width: "606px",
                          height: "420px",
                          overflow: "hidden"
                        }}
                      >
                        <div
                          style={{
                            transform: "scale(0.5717)",
                            transformOrigin: "top left",
                            width: "1060px",
                            height: "734px"
                          }}
                        >
                          <AirwayBillSheet
                            data={awbData}
                            copyLabel={copy.label}
                            copyBadge={copy.badge}
                          />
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
              ))
            )}
          </div>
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
                    <AirwayBillSheet
                      data={awbData}
                      copyLabel={copy.label}
                      copyBadge={copy.badge}
                    />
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
                          <AirwayBillSheet
                            data={awbData}
                            copyLabel={copy.label}
                            copyBadge={copy.badge}
                          />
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
