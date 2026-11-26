export const AWB_COPIES = [
  { id: "pod", label: "POD COPY", badge: "COPY 1 OF 4", accent: "#1e4d91" },
  { id: "accounts", label: "ACCOUNTS COPY", badge: "COPY 2 OF 4", accent: "#1e4d91" },
  { id: "transit", label: "TRANSIT COPY", badge: "COPY 3 OF 4", accent: "#1e4d91" },
  { id: "shipping", label: "SHIPPING COPY", badge: "COPY 4 OF 4", accent: "#1e4d91" }
];

export const DEFAULT_AWB_DATA = {
  awbNumber: "",
  origin: "",
  destination: "",
  shipperName: "",
  shipperAddress: "",
  shipperCity: "",
  shipperPostalCode: "",
  shipperCountry: "",
  shipperContact: "",
  shipperPhone: "",
  receiverName: "",
  receiverAddress: "",
  receiverCity: "",
  receiverPostalCode: "",
  receiverCountry: "",
  receiverContact: "",
  receiverPhone: "",
  logisticsMode: "Air",
  shipmentType: "Express",
  serviceType: "Express",
  description: "",
  pieces: "1",
  actualWeight: "",
  volumeWeight: "",
  chargeableWeight: "",
  dimL: "",
  dimW: "",
  dimH: "",
  currency: "AED",
  freightCharges: "",
  vat: "",
  handlingFee: "",
  totalCharges: "",
  shipperPrintName: "",
  shipperDate: "",
  pickupOfficer: "",
  pickupDate: "",
  pickupTime: "",
  pickupPeriod: "AM",
  remarks: "",
  selectedCopies: ["pod", "accounts", "transit", "shipping"]
};

export function getTodayFormatted() {
  return new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

export function createInitialAwbData() {
  const todayStr = getTodayFormatted();
  return {
    ...DEFAULT_AWB_DATA,
    shipperDate: todayStr,
    pickupDate: todayStr
  };
}

export function mapShipmentToAwbData(shipment) {
  if (!shipment) return createInitialAwbData();

  const saved = shipment.airwayBill || {};
  const todayStr = getTodayFormatted();

  const mode = saved.logisticsMode || shipment.logisticsType || "Air";
  let defaultService = "Express";
  if (mode.toLowerCase().includes("sea")) defaultService = "Economy";
  else if (mode.toLowerCase().includes("ground") || mode.toLowerCase().includes("road")) defaultService = "Ground";

  return {
    ...DEFAULT_AWB_DATA,
    ...saved,
    awbNumber: saved.awbNumber || shipment.id || shipment.invoice || "",
    origin: saved.origin || shipment.origin || "",
    destination: saved.destination || shipment.destination || "",
    receiverName: saved.receiverName || shipment.customerName || "",
    receiverContact: saved.receiverContact || shipment.customerName || "",
    receiverPhone: saved.receiverPhone || shipment.phone || "",
    logisticsMode: mode,
    shipmentType: saved.shipmentType || shipment.shipmentType || "",
    serviceType: saved.serviceType || defaultService,
    shipperDate: saved.shipperDate || todayStr,
    pickupDate: saved.pickupDate || todayStr,
    pickupOfficer: saved.pickupOfficer || shipment.updatedBy || ""
  };
}
