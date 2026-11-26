import React from "react";
import BarcodeSVG from "./BarcodeSVG";

export default function AirwayBillSheet({ data, copyLabel = "ACCOUNTS COPY" }) {
  const awbCode = (data.awbNumber || "1214834").trim();

  const serviceOptions = ["Express", "Economy", "Ground"];

  const formatMoney = (val) => {
    if (val === undefined || val === null || String(val).trim() === "") return "";
    return `${data.currency ? data.currency + " " : ""}${val}`;
  };

  return (
    <div
      className="awb-sheet bg-white text-slate-900 select-none flex flex-col justify-between overflow-hidden"
      style={{
        width: "1060px",
        height: "734px",
        backgroundColor: "#1f4e96",
        padding: "14px 16px 10px 16px",
        fontFamily: "'Archivo', 'Outfit', Arial, sans-serif",
        boxSizing: "border-box"
      }}
    >
      {/* TOP HEADER BAR INSIDE BLUE FRAME */}
      <div className="flex items-stretch justify-between gap-2 pb-2" style={{ height: "64px" }}>
        {/* Brand Block */}
        <div className="bg-white/95 px-3.5 py-1.5 flex flex-col justify-center min-w-[275px] border border-[#14376d]">
          <div className="flex items-baseline leading-none">
            <span className="text-[22px] font-black tracking-tight text-[#1a4789]">UN</span>
            <span className="text-[22px] font-black tracking-tight text-[#dc2626]">EX</span>
            <span className="text-[11px] font-extrabold tracking-[0.14em] text-[#1a4789] ml-2 uppercase">
              WORLDWIDE
            </span>
          </div>
          <span className="text-[8.5px] font-bold tracking-[0.14em] text-slate-700 uppercase mt-1">
            GLOBAL CARGO &amp; SERVICE PROVIDERS
          </span>
        </div>

        {/* Website Bar */}
        <div className="flex-1 flex items-center justify-center px-2">
          <span className="text-white font-bold tracking-[0.06em] text-[14.5px]">
            www.unexworld.com
          </span>
        </div>

        {/* ORIGIN & DESTINATION BOXES */}
        <div className="flex items-stretch gap-1.5">
          <div className="bg-white border border-[#14376d] w-[140px] flex flex-col justify-between px-2.5 py-1">
            <span className="text-[8.5px] font-extrabold uppercase tracking-wider text-[#1a4789] border-b border-slate-200 pb-0.5">
              ORIGIN
            </span>
            <span className="text-[12px] font-black text-slate-900 uppercase truncate leading-tight">
              {data.origin || "—"}
            </span>
          </div>
          <div className="bg-white border border-[#14376d] w-[140px] flex flex-col justify-between px-2.5 py-1">
            <span className="text-[8.5px] font-extrabold uppercase tracking-wider text-[#1a4789] border-b border-slate-200 pb-0.5">
              DESTINATION
            </span>
            <span className="text-[12px] font-black text-slate-900 uppercase truncate leading-tight">
              {data.destination || "—"}
            </span>
          </div>
        </div>

        {/* UNEX LOGO BOX */}
        <div className="bg-white border border-[#14376d] w-[160px] flex items-center justify-center px-2 py-1">
          <img
            src="/unex_logo_transparent.png"
            alt="UNEX Worldwide Service Provider"
            className="max-h-[48px] w-auto object-contain"
          />
        </div>
      </div>

      {/* MAIN WHITE FORM GRID */}
      <div className="bg-white border-2 border-[#14376d] flex-1 flex flex-col overflow-hidden">
        {/* TOP HALF: SHIPPER | RECEIVER | ROUTING & REF */}
        <div className="grid grid-cols-12 border-b-[1.5px] border-[#1f4e96]" style={{ height: "238px" }}>
          {/* Column 1: Shipper / Consignor */}
          <div className="col-span-5 border-r-[1.5px] border-[#1f4e96] flex flex-col">
            <div className="px-2.5 py-1.5 border-b border-slate-300 flex-1 flex flex-col">
              <div className="text-[9.5px] font-bold text-[#1f4e96] uppercase tracking-wide">
                Shipper / Consignor
              </div>
              <div className="mt-1 text-[12px] font-bold text-slate-900 leading-snug uppercase">
                {data.shipperName}
              </div>
              <div className="text-[10.5px] text-slate-700 leading-snug whitespace-pre-line mt-0.5">
                {data.shipperAddress}
              </div>
            </div>

            <div className="grid grid-cols-12 border-b border-slate-300 h-[36px]">
              <div className="col-span-7 border-r border-slate-300 px-2.5 py-1 flex flex-col justify-between">
                <span className="text-[8.5px] font-bold text-[#1f4e96] uppercase">City</span>
                <span className="text-[11px] font-semibold text-slate-900 truncate uppercase">{data.shipperCity}</span>
              </div>
              <div className="col-span-5 px-2.5 py-1 flex flex-col justify-between">
                <span className="text-[8.5px] font-bold text-[#1f4e96] uppercase">Post / Zip Code</span>
                <span className="text-[11px] font-semibold text-slate-900 truncate uppercase">{data.shipperPostalCode}</span>
              </div>
            </div>

            <div className="border-b border-slate-300 px-2.5 py-1 h-[34px] flex flex-col justify-between">
              <span className="text-[8.5px] font-bold text-[#1f4e96] uppercase">Country</span>
              <span className="text-[11px] font-semibold text-slate-900 truncate uppercase">{data.shipperCountry}</span>
            </div>

            <div className="border-b border-slate-300 px-2.5 py-1 h-[34px] flex flex-col justify-between">
              <span className="text-[8.5px] font-bold text-[#1f4e96] uppercase">Contact Name</span>
              <span className="text-[11px] font-semibold text-slate-900 truncate">{data.shipperContact}</span>
            </div>

            <div className="px-2.5 py-1 h-[34px] flex flex-col justify-between">
              <span className="text-[8.5px] font-bold text-[#1f4e96] uppercase">Telephone No.</span>
              <span className="text-[11px] font-mono font-bold text-slate-900 truncate">{data.shipperPhone}</span>
            </div>
          </div>

          {/* Column 2: Receiver / Consignee */}
          <div className="col-span-5 border-r-[1.5px] border-[#1f4e96] flex flex-col">
            <div className="px-2.5 py-1.5 border-b border-slate-300 flex-1 flex flex-col">
              <div className="text-[9.5px] font-bold text-[#1f4e96] uppercase tracking-wide">
                Receiver / Consignee
              </div>
              <div className="mt-1 text-[12px] font-bold text-slate-900 leading-snug uppercase">
                {data.receiverName}
              </div>
              <div className="text-[10.5px] text-slate-700 leading-snug whitespace-pre-line mt-0.5">
                {data.receiverAddress}
              </div>
            </div>

            <div className="grid grid-cols-12 border-b border-slate-300 h-[36px]">
              <div className="col-span-7 border-r border-slate-300 px-2.5 py-1 flex flex-col justify-between">
                <span className="text-[8.5px] font-bold text-[#1f4e96] uppercase">City</span>
                <span className="text-[11px] font-semibold text-slate-900 truncate uppercase">{data.receiverCity}</span>
              </div>
              <div className="col-span-5 px-2.5 py-1 flex flex-col justify-between">
                <span className="text-[8.5px] font-bold text-[#1f4e96] uppercase">Post / Zip Code</span>
                <span className="text-[11px] font-semibold text-slate-900 truncate uppercase">{data.receiverPostalCode}</span>
              </div>
            </div>

            <div className="border-b border-slate-300 px-2.5 py-1 h-[34px] flex flex-col justify-between">
              <span className="text-[8.5px] font-bold text-[#1f4e96] uppercase">Country</span>
              <span className="text-[11px] font-semibold text-slate-900 truncate uppercase">{data.receiverCountry}</span>
            </div>

            <div className="border-b border-slate-300 px-2.5 py-1 h-[34px] flex flex-col justify-between">
              <span className="text-[8.5px] font-bold text-[#1f4e96] uppercase">Contact Name</span>
              <span className="text-[11px] font-semibold text-slate-900 truncate">{data.receiverContact}</span>
            </div>

            <div className="px-2.5 py-1 h-[34px] flex flex-col justify-between">
              <span className="text-[8.5px] font-bold text-[#1f4e96] uppercase">Telephone No.</span>
              <span className="text-[11px] font-mono font-bold text-slate-900 truncate">{data.receiverPhone}</span>
            </div>
          </div>

          {/* Column 3: Reference / Shipment Details / Stamp */}
          <div className="col-span-2 flex flex-col justify-between bg-slate-50/40">
            <div className="p-2 border-b border-slate-300">
              <div className="text-[8px] font-bold text-[#1f4e96] uppercase tracking-wider">AWB / Invoice No.</div>
              <div className="text-[12px] font-mono font-black text-slate-900 mt-0.5 break-all">{awbCode}</div>
            </div>
            <div className="p-2 border-b border-slate-300">
              <div className="text-[8px] font-bold text-[#1f4e96] uppercase tracking-wider">Logistics Mode</div>
              <div className="text-[11px] font-bold text-slate-900 uppercase mt-0.5">{data.logisticsMode || "Air"}</div>
            </div>
            <div className="p-2 border-b border-slate-300">
              <div className="text-[8px] font-bold text-[#1f4e96] uppercase tracking-wider">Shipment Type</div>
              <div className="text-[11px] font-bold text-slate-900 uppercase mt-0.5">{data.shipmentType || "—"}</div>
            </div>
            <div className="p-2 flex-1 flex flex-col justify-between">
              <div className="text-[8px] font-bold text-[#1f4e96] uppercase tracking-wider">Special Remarks</div>
              <div className="text-[9.5px] text-slate-700 leading-tight line-clamp-3 mt-0.5">
                {data.remarks}
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM HALF: DESCRIPTION + BARCODE + WEIGHTS + CHARGES + POD */}
        <div className="grid grid-cols-12 flex-1 overflow-hidden">
          {/* LEFT SECTION (6 cols): Description, Airway Bill Barcode, Dimensions, Terms & Shipper Sign */}
          <div className="col-span-6 border-r-[1.5px] border-[#1f4e96] flex flex-col">
            {/* Description of Contents */}
            <div className="px-2.5 py-1.5 border-b-[1.5px] border-[#1f4e96] h-[72px] flex flex-col">
              <span className="text-[9px] font-bold text-[#1f4e96]">
                Description of Contents (including packing and material)
              </span>
              <p className="text-[11px] font-medium text-slate-900 mt-1 leading-snug line-clamp-3">
                {data.description}
              </p>
            </div>

            {/* AIRWAY BILL & BARCODE */}
            <div className="px-4 py-2 border-b border-slate-300 flex-1 flex flex-col items-center justify-center bg-white">
              <div className="text-[20px] font-black tracking-[0.14em] text-[#1f4e96] mb-1.5 leading-none">
                AIRWAY BILL
              </div>
              <div className="w-full max-w-[330px]">
                <BarcodeSVG value={awbCode} height={54} showText={true} />
              </div>
            </div>

            {/* Dimensions of Packages (CM) */}
            <div className="border-b-[1.5px] border-[#1f4e96] px-2.5 py-1 bg-slate-50/50">
              <div className="text-[8.5px] font-bold text-[#1f4e96] uppercase mb-1">
                Dimensions of Packages (CM)
              </div>
              <div className="grid grid-cols-7 items-center text-center gap-1">
                <div className="border border-slate-300 bg-white py-0.5 px-1">
                  <span className="text-[8px] text-slate-400 mr-1">L</span>
                  <span className="text-[10.5px] font-bold text-slate-900">{data.dimL || "—"}</span>
                </div>
                <span className="text-[10px] font-bold text-slate-500">×</span>
                <div className="border border-slate-300 bg-white py-0.5 px-1">
                  <span className="text-[8px] text-slate-400 mr-1">W</span>
                  <span className="text-[10.5px] font-bold text-slate-900">{data.dimW || "—"}</span>
                </div>
                <span className="text-[10px] font-bold text-slate-500">×</span>
                <div className="border border-slate-300 bg-white py-0.5 px-1">
                  <span className="text-[8px] text-slate-400 mr-1">H</span>
                  <span className="text-[10.5px] font-bold text-slate-900">{data.dimH || "—"}</span>
                </div>
                <span className="text-[10px] font-bold text-slate-500">=</span>
                <div className="border border-slate-300 bg-white py-0.5 px-1">
                  <span className="text-[9.5px] font-bold text-slate-900">
                    {data.volumeWeight ? `${data.volumeWeight} kg` : "Vol"}
                  </span>
                </div>
              </div>
            </div>

            {/* Terms & Conditions + Shipper Signature */}
            <div className="grid grid-cols-12 h-[108px]">
              <div className="col-span-6 border-r border-slate-300 p-2 flex flex-col justify-between bg-slate-50/40">
                <p className="text-[7px] leading-[1.28] text-slate-600 text-justify">
                  UNEX operates under limited liability and standard international carriage conditions. The shipper certifies that all particulars declared on this Airway Bill are accurate and that the consignment contains no prohibited, hazardous, or undeclared restricted materials. All shipments are subject to security screening and customs inspection.
                </p>
                <span className="text-[7px] font-bold text-[#1f4e96] uppercase">
                  Terms &amp; Conditions Apply
                </span>
              </div>
              <div className="col-span-6 p-2 flex flex-col justify-between">
                <div className="border-b border-slate-300 pb-1">
                  <span className="text-[8px] font-bold text-[#1f4e96] uppercase">Print Name: </span>
                  <span className="text-[10px] font-semibold text-slate-900">
                    {data.shipperPrintName || data.shipperContact || data.shipperName}
                  </span>
                </div>
                <div className="flex items-end justify-between gap-2 pt-2">
                  <div className="flex-1">
                    <span className="text-[8px] font-bold text-[#1f4e96] uppercase block">Date:</span>
                    <span className="text-[10px] font-mono font-semibold text-slate-900">{data.shipperDate}</span>
                  </div>
                  <div className="flex-1 text-right border-t border-dashed border-slate-400 pt-0.5">
                    <span className="text-[8px] font-bold text-slate-600">Shipper&apos;s Signature</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MIDDLE SECTION (2.5 -> use 3 cols): Pieces, Weights, Service */}
          <div className="col-span-3 border-r-[1.5px] border-[#1f4e96] flex flex-col">
            <div className="px-2.5 py-1.5 border-b border-slate-300 h-[44px] flex flex-col justify-between">
              <span className="text-[9px] font-bold text-[#1f4e96]">No. of Pieces</span>
              <span className="text-[13px] font-black text-slate-900 font-mono">{data.pieces || "—"}</span>
            </div>

            <div className="px-2.5 py-1.5 border-b border-slate-300 h-[44px] flex flex-col justify-between">
              <span className="text-[9px] font-bold text-[#1f4e96]">Actual Weight</span>
              <span className="text-[12px] font-bold text-slate-900 font-mono">
                {data.actualWeight ? `${data.actualWeight} kg` : "—"}
              </span>
            </div>

            <div className="px-2.5 py-1.5 border-b border-slate-300 h-[44px] flex flex-col justify-between">
              <span className="text-[9px] font-bold text-[#1f4e96]">Volume Weight</span>
              <span className="text-[12px] font-bold text-slate-900 font-mono">
                {data.volumeWeight ? `${data.volumeWeight} kg` : "—"}
              </span>
            </div>

            <div className="px-2.5 py-1.5 border-b-[1.5px] border-[#1f4e96] h-[44px] flex flex-col justify-between bg-blue-50/40">
              <span className="text-[9px] font-black text-[#1f4e96]">Chargeable Weight</span>
              <span className="text-[13px] font-black text-slate-900 font-mono">
                {data.chargeableWeight ? `${data.chargeableWeight} kg` : "—"}
              </span>
            </div>

            {/* Service Selection Checkboxes */}
            <div className="p-2.5 flex-1 flex flex-col justify-between">
              <span className="text-[9.5px] font-bold text-[#1f4e96] uppercase">Service</span>
              <div className="space-y-2 my-auto">
                {serviceOptions.map((opt) => {
                  const isChecked = (data.serviceType || "").toLowerCase() === opt.toLowerCase();
                  return (
                    <div key={opt} className="flex items-center justify-between pr-2">
                      <span className="text-[11px] font-bold text-slate-800">{opt}</span>
                      <span
                        className={`w-6 h-4 border-[1.5px] border-[#1f4e96] flex items-center justify-center text-[10px] font-black ${
                          isChecked ? "bg-[#1f4e96] text-white" : "bg-white text-transparent"
                        }`}
                      >
                        ✓
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="text-[8px] text-slate-400 font-medium">Check applicable service</div>
            </div>
          </div>

          {/* RIGHT SECTION (3 cols): Charges, Receiver POD, Picked up by UNEX */}
          <div className="col-span-3 flex flex-col">
            {/* Charges */}
            <div className="px-2.5 py-1 border-b border-slate-300 h-[34px] flex items-center justify-between">
              <span className="text-[8.5px] font-bold text-[#1f4e96]">Freight Charges</span>
              <span className="text-[11px] font-mono font-bold text-slate-900">{formatMoney(data.freightCharges)}</span>
            </div>
            <div className="px-2.5 py-1 border-b border-slate-300 h-[34px] flex items-center justify-between">
              <span className="text-[8.5px] font-bold text-[#1f4e96]">VAT</span>
              <span className="text-[11px] font-mono font-bold text-slate-900">{formatMoney(data.vat)}</span>
            </div>
            <div className="px-2.5 py-1 border-b border-slate-300 h-[34px] flex items-center justify-between">
              <span className="text-[8.5px] font-bold text-[#1f4e96]">Handling Fee</span>
              <span className="text-[11px] font-mono font-bold text-slate-900">{formatMoney(data.handlingFee)}</span>
            </div>
            <div className="px-2.5 py-1 border-b-[1.5px] border-[#1f4e96] h-[36px] flex items-center justify-between bg-blue-50/50">
              <span className="text-[9.5px] font-black text-[#1f4e96] uppercase">TOTAL</span>
              <span className="text-[12.5px] font-mono font-black text-slate-900">{formatMoney(data.totalCharges)}</span>
            </div>

            {/* Proof of Delivery Block */}
            <div className="p-2.5 border-b-[1.5px] border-[#1f4e96] flex-1 flex flex-col justify-between">
              <div className="text-[8px] font-bold text-[#1f4e96]">
                For Proof of Delivery Visit www.unexworld.com
              </div>
              <div className="space-y-1.5 text-[9px] text-slate-700 font-semibold mt-1">
                <div className="border-b border-dotted border-slate-400 pb-0.5">Name :</div>
                <div className="border-b border-dotted border-slate-400 pb-0.5">Date :</div>
                <div className="flex items-center justify-between pt-0.5">
                  <span>Time : ___:___ AM / PM</span>
                </div>
              </div>
              <div className="text-right text-[8.5px] font-bold text-slate-700 border-t border-dashed border-slate-300 pt-1">
                Receiver&apos;s Signature
              </div>
            </div>

            {/* Picked up by UNEX */}
            <div className="p-2.5 h-[68px] flex flex-col justify-between bg-slate-50/40">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-black text-[#1f4e96]">Picked up by UNEX</span>
                <span className="text-[9px] font-semibold text-slate-800 truncate max-w-[100px]">
                  {data.pickupOfficer}
                </span>
              </div>
              <div className="flex items-center justify-between text-[8.5px] text-slate-700 font-semibold">
                <span>Date: <span className="font-mono text-slate-900">{data.pickupDate || "____/____/____"}</span></span>
                <span>
                  Time: <span className="font-mono text-slate-900">{data.pickupTime || "__:__"}</span> {data.pickupPeriod || "AM"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM BLUE FOOTER STRIP */}
      <div className="flex items-center justify-between pt-1.5 px-1" style={{ height: "34px" }}>
        <div className="text-white font-black tracking-[0.06em] text-[20px] leading-none uppercase">
          {copyLabel}
        </div>
        <div className="text-white/90 text-[10.5px] font-bold tracking-wider uppercase">
          AWB #{awbCode}
        </div>
      </div>
    </div>
  );
}
