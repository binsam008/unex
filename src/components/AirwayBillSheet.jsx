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
        padding: "8px 12px 6px 12px",
        fontFamily: "'Archivo', 'Outfit', Arial, sans-serif",
        boxSizing: "border-box"
      }}
    >
      {/* TOP HEADER BAR INSIDE BLUE FRAME */}
      <div className="flex items-stretch justify-between gap-2 pb-1.5" style={{ height: "84px" }}>
        {/* Brand Block */}
        <div className="bg-white/95 px-3.5 py-1 flex flex-col justify-center min-w-[258px] border border-[#14376d]">
          <div className="flex items-baseline leading-none">
            <span className="text-[30px] font-black tracking-tight text-[#1a4789]">UN</span>
            <span className="text-[30px] font-black tracking-tight text-[#dc2626]">EX</span>
            <span className="text-[14px] font-extrabold tracking-[0.14em] text-[#1a4789] ml-2 uppercase">
              WORLDWIDE
            </span>
          </div>
          <span className="text-[11px] font-bold tracking-[0.09em] text-slate-700 uppercase mt-1">
            GLOBAL CARGO &amp; SERVICE PROVIDERS
          </span>
        </div>

        {/* Website Bar */}
        <div className="flex-1 flex items-center justify-center px-1">
          <span className="text-white font-extrabold tracking-[0.03em] text-[20px]">
            www.unexworld.com
          </span>
        </div>

        {/* ORIGIN & DESTINATION BOXES */}
        <div className="flex items-stretch gap-1.5">
          <div className="bg-white border border-[#14376d] w-[148px] flex flex-col justify-between px-2.5 py-1.5">
            <span className="text-[12px] font-extrabold uppercase tracking-wider text-[#1a4789] border-b border-slate-200 pb-0.5 leading-none">
              ORIGIN
            </span>
            <span className="text-[19px] font-black text-slate-900 uppercase truncate leading-tight">
              {data.origin || "—"}
            </span>
          </div>
          <div className="bg-white border border-[#14376d] w-[148px] flex flex-col justify-between px-2.5 py-1.5">
            <span className="text-[12px] font-extrabold uppercase tracking-wider text-[#1a4789] border-b border-slate-200 pb-0.5 leading-none">
              DESTINATION
            </span>
            <span className="text-[19px] font-black text-slate-900 uppercase truncate leading-tight">
              {data.destination || "—"}
            </span>
          </div>
        </div>

        {/* ENLARGED UNEX LOGO BOX */}
        <div className="bg-white border border-[#14376d] w-[224px] flex items-center justify-center px-1 overflow-hidden">
          <img
            src="/unex_logo_transparent.png"
            alt="UNEX Worldwide Service Provider"
            className="h-[74px] w-auto max-w-[214px] object-contain scale-110"
          />
        </div>
      </div>

      {/* MAIN WHITE FORM GRID */}
      <div className="bg-white border-2 border-[#14376d] flex-1 flex flex-col overflow-hidden">
        {/* TOP HALF: SHIPPER | RECEIVER | ROUTING & REF */}
        <div className="grid grid-cols-12 border-b-[1.5px] border-[#1f4e96]" style={{ height: "268px" }}>
          {/* Column 1: Shipper / Consignor */}
          <div className="col-span-5 border-r-[1.5px] border-[#1f4e96] flex flex-col">
            <div className="px-2.5 py-1 border-b border-slate-300 flex-1 flex flex-col overflow-hidden">
              <div className="text-[13px] font-extrabold text-[#1f4e96] uppercase tracking-wide leading-tight">
                Shipper / Consignor
              </div>
              <div className="mt-0.5 text-[18px] font-extrabold text-slate-900 leading-tight uppercase truncate">
                {data.shipperName}
              </div>
              <div className="text-[14.5px] font-semibold text-slate-800 leading-snug whitespace-pre-line mt-0.5 line-clamp-2">
                {data.shipperAddress}
              </div>
            </div>

            <div className="grid grid-cols-12 border-b border-slate-300 h-[44px]">
              <div className="col-span-7 border-r border-slate-300 px-2.5 py-1 flex flex-col justify-between">
                <span className="text-[12px] font-extrabold text-[#1f4e96] uppercase leading-none">City</span>
                <span className="text-[16.5px] font-extrabold text-slate-900 truncate uppercase leading-none">{data.shipperCity}</span>
              </div>
              <div className="col-span-5 px-2.5 py-1 flex flex-col justify-between">
                <span className="text-[12px] font-extrabold text-[#1f4e96] uppercase leading-none">Post / Zip Code</span>
                <span className="text-[16.5px] font-extrabold text-slate-900 truncate uppercase leading-none">{data.shipperPostalCode}</span>
              </div>
            </div>

            <div className="border-b border-slate-300 px-2.5 py-1 h-[42px] flex flex-col justify-between">
              <span className="text-[12px] font-extrabold text-[#1f4e96] uppercase leading-none">Country</span>
              <span className="text-[16.5px] font-extrabold text-slate-900 truncate uppercase leading-none">{data.shipperCountry}</span>
            </div>

            <div className="border-b border-slate-300 px-2.5 py-1 h-[42px] flex flex-col justify-between">
              <span className="text-[12px] font-extrabold text-[#1f4e96] uppercase leading-none">Contact Name</span>
              <span className="text-[16.5px] font-extrabold text-slate-900 truncate leading-none">{data.shipperContact}</span>
            </div>

            <div className="px-2.5 py-1 h-[42px] flex flex-col justify-between">
              <span className="text-[12px] font-extrabold text-[#1f4e96] uppercase leading-none">Telephone No.</span>
              <span className="text-[16.5px] font-mono font-extrabold text-slate-900 truncate leading-none">{data.shipperPhone}</span>
            </div>
          </div>

          {/* Column 2: Receiver / Consignee */}
          <div className="col-span-5 border-r-[1.5px] border-[#1f4e96] flex flex-col">
            <div className="px-2.5 py-1 border-b border-slate-300 flex-1 flex flex-col overflow-hidden">
              <div className="text-[13px] font-extrabold text-[#1f4e96] uppercase tracking-wide leading-tight">
                Receiver / Consignee
              </div>
              <div className="mt-0.5 text-[18px] font-extrabold text-slate-900 leading-tight uppercase truncate">
                {data.receiverName}
              </div>
              <div className="text-[14.5px] font-semibold text-slate-800 leading-snug whitespace-pre-line mt-0.5 line-clamp-2">
                {data.receiverAddress}
              </div>
            </div>

            <div className="grid grid-cols-12 border-b border-slate-300 h-[44px]">
              <div className="col-span-7 border-r border-slate-300 px-2.5 py-1 flex flex-col justify-between">
                <span className="text-[12px] font-extrabold text-[#1f4e96] uppercase leading-none">City</span>
                <span className="text-[16.5px] font-extrabold text-slate-900 truncate uppercase leading-none">{data.receiverCity}</span>
              </div>
              <div className="col-span-5 px-2.5 py-1 flex flex-col justify-between">
                <span className="text-[12px] font-extrabold text-[#1f4e96] uppercase leading-none">Post / Zip Code</span>
                <span className="text-[16.5px] font-extrabold text-slate-900 truncate uppercase leading-none">{data.receiverPostalCode}</span>
              </div>
            </div>

            <div className="border-b border-slate-300 px-2.5 py-1 h-[42px] flex flex-col justify-between">
              <span className="text-[12px] font-extrabold text-[#1f4e96] uppercase leading-none">Country</span>
              <span className="text-[16.5px] font-extrabold text-slate-900 truncate uppercase leading-none">{data.receiverCountry}</span>
            </div>

            <div className="border-b border-slate-300 px-2.5 py-1 h-[42px] flex flex-col justify-between">
              <span className="text-[12px] font-extrabold text-[#1f4e96] uppercase leading-none">Contact Name</span>
              <span className="text-[16.5px] font-extrabold text-slate-900 truncate leading-none">{data.receiverContact}</span>
            </div>

            <div className="px-2.5 py-1 h-[42px] flex flex-col justify-between">
              <span className="text-[12px] font-extrabold text-[#1f4e96] uppercase leading-none">Telephone No.</span>
              <span className="text-[16.5px] font-mono font-extrabold text-slate-900 truncate leading-none">{data.receiverPhone}</span>
            </div>
          </div>

          {/* Column 3: Reference / Shipment Details */}
          <div className="col-span-2 flex flex-col justify-between bg-slate-50/40">
            <div className="p-2 border-b border-slate-300">
              <div className="text-[11.5px] font-extrabold text-[#1f4e96] uppercase tracking-wide leading-none">AWB / Invoice No.</div>
              <div className="text-[18px] font-mono font-black text-slate-900 mt-1 break-all leading-tight">{awbCode}</div>
            </div>
            <div className="p-2 border-b border-slate-300">
              <div className="text-[11.5px] font-extrabold text-[#1f4e96] uppercase tracking-wide leading-none">Logistics Mode</div>
              <div className="text-[17px] font-extrabold text-slate-900 uppercase mt-1 leading-tight">{data.logisticsMode || "Air"}</div>
            </div>
            <div className="p-2 border-b border-slate-300">
              <div className="text-[11.5px] font-extrabold text-[#1f4e96] uppercase tracking-wide leading-none">Shipment Type</div>
              <div className="text-[17px] font-extrabold text-slate-900 uppercase mt-1 leading-tight">{data.shipmentType || "—"}</div>
            </div>
            <div className="p-2 flex-1 flex flex-col justify-between overflow-hidden">
              <div className="text-[11.5px] font-extrabold text-[#1f4e96] uppercase tracking-wide leading-none">Special Remarks</div>
              <div className="text-[14px] font-bold text-slate-800 leading-tight line-clamp-3 mt-1">
                {data.remarks}
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM HALF: DESCRIPTION + BARCODE + WEIGHTS + CHARGES + POD */}
        <div className="grid grid-cols-12 flex-1 overflow-hidden">
          {/* LEFT SECTION (6 cols) */}
          <div className="col-span-6 border-r-[1.5px] border-[#1f4e96] flex flex-col">
            {/* Description of Contents */}
            <div className="px-2.5 py-1 border-b-[1.5px] border-[#1f4e96] h-[68px] flex flex-col overflow-hidden">
              <span className="text-[12.5px] font-extrabold text-[#1f4e96] leading-tight">
                Description of Contents (including packing and material)
              </span>
              <p className="text-[16px] font-bold text-slate-900 mt-0.5 leading-snug line-clamp-2">
                {data.description}
              </p>
            </div>

            {/* AIRWAY BILL & BARCODE */}
            <div className="px-4 py-1 border-b border-slate-300 flex-1 flex flex-col items-center justify-center bg-white">
              <div className="text-[24px] font-black tracking-[0.14em] text-[#1f4e96] mb-1 leading-none">
                AIRWAY BILL
              </div>
              <div className="w-full max-w-[360px]">
                <BarcodeSVG value={awbCode} height={42} showText={true} />
              </div>
            </div>

            {/* Dimensions of Packages (CM) */}
            <div className="border-b-[1.5px] border-[#1f4e96] px-2.5 py-1 bg-slate-50/50 h-[56px] flex flex-col justify-center">
              <div className="text-[11.5px] font-extrabold text-[#1f4e96] uppercase leading-none">
                Dimensions of Packages (CM)
              </div>
              <div className="grid grid-cols-7 items-center text-center gap-1 mt-1">
                <div className="border border-slate-300 bg-white py-0.5 px-1">
                  <span className="text-[12px] text-slate-500 font-bold mr-1">L</span>
                  <span className="text-[16px] font-extrabold text-slate-900">{data.dimL || "—"}</span>
                </div>
                <span className="text-[15px] font-bold text-slate-500">×</span>
                <div className="border border-slate-300 bg-white py-0.5 px-1">
                  <span className="text-[12px] text-slate-500 font-bold mr-1">W</span>
                  <span className="text-[16px] font-extrabold text-slate-900">{data.dimW || "—"}</span>
                </div>
                <span className="text-[15px] font-bold text-slate-500">×</span>
                <div className="border border-slate-300 bg-white py-0.5 px-1">
                  <span className="text-[12px] text-slate-500 font-bold mr-1">H</span>
                  <span className="text-[16px] font-extrabold text-slate-900">{data.dimH || "—"}</span>
                </div>
                <span className="text-[15px] font-bold text-slate-500">=</span>
                <div className="border border-slate-300 bg-white py-0.5 px-1">
                  <span className="text-[14.5px] font-extrabold text-slate-900">
                    {data.volumeWeight ? `${data.volumeWeight} kg` : "Vol"}
                  </span>
                </div>
              </div>
            </div>

            {/* Terms & Conditions + Shipper Signature */}
            <div className="grid grid-cols-12 h-[94px]">
              <div className="col-span-6 border-r border-slate-300 p-2 flex flex-col justify-between bg-slate-50/40">
                <p className="text-[9.5px] leading-[1.2] text-slate-700 text-justify font-medium">
                  UNEX operates under limited liability and standard carriage conditions. Shipper certifies particulars are accurate and contain no prohibited or hazardous items.
                </p>
                <span className="text-[9.5px] font-extrabold text-[#1f4e96] uppercase">
                  Terms &amp; Conditions Apply
                </span>
              </div>
              <div className="col-span-6 p-2 flex flex-col justify-between">
                <div className="border-b border-slate-300 pb-0.5">
                  <span className="text-[11.5px] font-extrabold text-[#1f4e96] uppercase">Print Name: </span>
                  <span className="text-[15px] font-extrabold text-slate-900">
                    {data.shipperPrintName || data.shipperContact || data.shipperName}
                  </span>
                </div>
                <div className="flex items-end justify-between gap-2 pt-1">
                  <div className="flex-1">
                    <span className="text-[11px] font-extrabold text-[#1f4e96] uppercase block leading-none">Date:</span>
                    <span className="text-[15px] font-mono font-extrabold text-slate-900">{data.shipperDate}</span>
                  </div>
                  <div className="flex-1 text-right border-t border-dashed border-slate-400 pt-0.5">
                    <span className="text-[11.5px] font-bold text-slate-700">Shipper&apos;s Signature</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MIDDLE SECTION (3 cols): Pieces, Weights, Service */}
          <div className="col-span-3 border-r-[1.5px] border-[#1f4e96] flex flex-col">
            <div className="px-2.5 py-1 border-b border-slate-300 h-[46px] flex flex-col justify-between">
              <span className="text-[12.5px] font-extrabold text-[#1f4e96] leading-none">No. of Pieces</span>
              <span className="text-[19px] font-black text-slate-900 font-mono leading-none">{data.pieces || "—"}</span>
            </div>

            <div className="px-2.5 py-1 border-b border-slate-300 h-[46px] flex flex-col justify-between">
              <span className="text-[12.5px] font-extrabold text-[#1f4e96] leading-none">Actual Weight</span>
              <span className="text-[18px] font-extrabold text-slate-900 font-mono leading-none">
                {data.actualWeight ? `${data.actualWeight} kg` : "—"}
              </span>
            </div>

            <div className="px-2.5 py-1 border-b border-slate-300 h-[46px] flex flex-col justify-between">
              <span className="text-[12.5px] font-extrabold text-[#1f4e96] leading-none">Volume Weight</span>
              <span className="text-[18px] font-extrabold text-slate-900 font-mono leading-none">
                {data.volumeWeight ? `${data.volumeWeight} kg` : "—"}
              </span>
            </div>

            <div className="px-2.5 py-1 border-b-[1.5px] border-[#1f4e96] h-[48px] flex flex-col justify-between bg-blue-50/40">
              <span className="text-[12.5px] font-black text-[#1f4e96] leading-none">Chargeable Weight</span>
              <span className="text-[19px] font-black text-slate-900 font-mono leading-none">
                {data.chargeableWeight ? `${data.chargeableWeight} kg` : "—"}
              </span>
            </div>

            {/* Service Selection Checkboxes */}
            <div className="p-2.5 flex-1 flex flex-col justify-between">
              <span className="text-[13.5px] font-extrabold text-[#1f4e96] uppercase">Service</span>
              <div className="space-y-2 my-auto">
                {serviceOptions.map((opt) => {
                  const isChecked = (data.serviceType || "").toLowerCase() === opt.toLowerCase();
                  return (
                    <div key={opt} className="flex items-center justify-between pr-1">
                      <span className="text-[17.5px] font-extrabold text-slate-900">{opt}</span>
                      <span
                        className={`w-7 h-5 border-[1.5px] border-[#1f4e96] flex items-center justify-center text-[14px] font-black ${
                          isChecked ? "bg-[#1f4e96] text-white" : "bg-white text-transparent"
                        }`}
                      >
                        ✓
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="text-[11px] text-slate-500 font-semibold">Check applicable service</div>
            </div>
          </div>

          {/* RIGHT SECTION (3 cols): Charges, Receiver POD, Picked up by UNEX */}
          <div className="col-span-3 flex flex-col">
            {/* Charges */}
            <div className="px-2.5 py-1 border-b border-slate-300 h-[38px] flex items-center justify-between">
              <span className="text-[12.5px] font-extrabold text-[#1f4e96]">Freight Charges</span>
              <span className="text-[16.5px] font-mono font-extrabold text-slate-900">{formatMoney(data.freightCharges)}</span>
            </div>
            <div className="px-2.5 py-1 border-b border-slate-300 h-[38px] flex items-center justify-between">
              <span className="text-[12.5px] font-extrabold text-[#1f4e96]">Service Tax</span>
              <span className="text-[16.5px] font-mono font-extrabold text-slate-900">{formatMoney(data.vat)}</span>
            </div>
            <div className="px-2.5 py-1 border-b border-slate-300 h-[38px] flex items-center justify-between">
              <span className="text-[12.5px] font-extrabold text-[#1f4e96]">Handling Fee</span>
              <span className="text-[16.5px] font-mono font-extrabold text-slate-900">{formatMoney(data.handlingFee)}</span>
            </div>
            <div className="px-2.5 py-1 border-b-[1.5px] border-[#1f4e96] h-[40px] flex items-center justify-between bg-blue-50/50">
              <span className="text-[13.5px] font-black text-[#1f4e96] uppercase">TOTAL</span>
              <span className="text-[18px] font-mono font-black text-slate-900">{formatMoney(data.totalCharges)}</span>
            </div>

            {/* Proof of Delivery Block */}
            <div className="p-2 border-b-[1.5px] border-[#1f4e96] flex-1 flex flex-col justify-between">
              <div className="text-[11px] font-extrabold text-[#1f4e96] leading-tight">
                For Proof of Delivery Visit www.unexworld.com
              </div>
              <div className="space-y-1 text-[12.5px] text-slate-800 font-bold mt-0.5">
                <div className="border-b border-dotted border-slate-400 pb-0.5">Name :</div>
                <div className="border-b border-dotted border-slate-400 pb-0.5">Date :</div>
                <div className="flex items-center justify-between">
                  <span>Time : ___:___ AM / PM</span>
                </div>
              </div>
              <div className="text-right text-[12px] font-extrabold text-slate-700 border-t border-dashed border-slate-300 pt-0.5">
                Receiver&apos;s Signature
              </div>
            </div>

            {/* Picked up by UNEX */}
            <div className="p-2 h-[64px] flex flex-col justify-between bg-slate-50/40">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[12px] font-black text-[#1f4e96]">Picked up by UNEX</span>
                <span className="text-[14px] font-extrabold text-slate-900 truncate max-w-[100px]">
                  {data.pickupOfficer}
                </span>
              </div>
              <div className="flex items-center justify-between text-[12.5px] text-slate-800 font-bold">
                <span>Date: <span className="font-mono font-extrabold text-slate-900">{data.pickupDate || "____/____/____"}</span></span>
                <span>
                  Time: <span className="font-mono font-extrabold text-slate-900">{data.pickupTime || "__:__"}</span> {data.pickupPeriod || "AM"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM BLUE FOOTER STRIP */}
      <div className="flex items-center justify-between pt-1 px-1" style={{ height: "38px" }}>
        <div className="text-white font-black tracking-[0.06em] text-[26px] leading-none uppercase">
          {copyLabel}
        </div>
        <div className="text-white/95 text-[15.5px] font-extrabold tracking-wider uppercase">
          AWB #{awbCode}
        </div>
      </div>
    </div>
  );
}
