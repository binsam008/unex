"use client";
import React, { useState, useEffect } from "react";
import {
  collection,
  deleteDoc,
  doc,
  setDoc,
  getDoc,
  onSnapshot
} from "firebase/firestore";
import { db, auth } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";
import emailjs from "@emailjs/browser";
import {
  Package, MapPin, User, Mail, Phone, PlaneTakeoff, Navigation,
  Edit2, Trash2, ArrowRight, ArrowLeft, Save, ShieldAlert, Clock, FileText, Calendar, Plus, CheckCircle2, History, List, Printer, ScanBarcode, Calculator, RefreshCw, Check, FileStack
} from "lucide-react";
import LocationInput from "../components/LocationInput";
import AirwayBillModal from "../components/AirwayBillModal";
import { AWB_COPIES, createInitialAwbData, mapShipmentToAwbData } from "../utils/airwayBillDefaults";
import { motion, AnimatePresence } from "framer-motion";

/* ✅ TRACKING STEPS */
const trackingSteps = [
  "Shipment Information Received",
  "Picked Up",
  "Handover To Airline",
  "Arrived Hub",
  "Custom Clearance In Progress",
  "Out For Delivery",
  "Delivered"
];

// Helper to get datetime-local string format YYYY-MM-DDTHH:mm
const getCurrentDateTimeLocal = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

export default function AdminDashboard() {

  const [shipments, setShipments] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isCustomStatus, setIsCustomStatus] = useState(false);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [copiedInvoice, setCopiedInvoice] = useState(null);
  const [awbModalOpen, setAwbModalOpen] = useState(false);
  const [awbTargetShipment, setAwbTargetShipment] = useState(null);
  const [activeSlide, setActiveSlide] = useState("shipment"); // "shipment" | "airwaybill"

  /* ✅ SEARCH & FILTER STATE */
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Filter shipments based on search term & status filter
  const filteredShipments = shipments.filter(ship => {
    const matchesSearch =
      (ship.id || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ship.customerName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ship.phone || "").includes(searchTerm) ||
      (ship.origin || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ship.destination || "").toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === "delivered") return ship.currentStep === trackingSteps.length - 1;
    if (statusFilter === "active") return ship.currentStep < trackingSteps.length - 1;
    return true;
  });

  // Operational stats
  const activeCount = shipments.filter(s => s.currentStep < trackingSteps.length - 1).length;
  const deliveredCount = shipments.filter(s => s.currentStep === trackingSteps.length - 1).length;

  const [formData, setFormData] = useState({
    invoice: "",
    customerName: "",
    email: "",
    secondaryEmail: "",
    phone: "",
    logisticsType: "Sea",
    shipmentType: "FCL",
    origin: "",
    destination: "",
    currentStep: 0,
    currentLocation: "",
    updateText: "",
    updatedBy: "",
    useAutoTimestamp: true,
    manualTimestamp: "",
    lastUpdated: "",
    history: [],
    airwayBill: createInitialAwbData()
  });

  /* ✅ AUTH + FETCH */
  useEffect(() => {
    let unsubscribeSnapshot = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        console.log("✅ Logged in UID:", currentUser.uid);
        setUser(currentUser);

        // Firestore listener ONLY after login
        unsubscribeSnapshot = onSnapshot(
          collection(db, "shipments"),
          (snapshot) => {
            const data = snapshot.docs.map(doc => ({
              id: doc.id,
              ...doc.data()
            }));

            data.sort((a, b) => new Date(b.lastUpdated || 0) - new Date(a.lastUpdated || 0));
            setShipments(data);
          }
        );

      } else {
        console.log("❌ User not logged in");
        setUser(null);
        setShipments([]);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, []);

  /* ✅ SAVE / UPDATE */
  const handleSubmit = async () => {
    if (!user) {
      alert("You must be logged in");
      return;
    }

    try {
      if (!formData.invoice) {
        alert("Invoice is required");
        return;
      }

      setLoading(true);

      const docRef = doc(db, "shipments", formData.invoice);
      const existingDoc = await getDoc(docRef);

      let updatedHistory = formData.history && formData.history.length > 0
        ? [...formData.history]
        : existingDoc.exists()
          ? existingDoc.data().history || []
          : [];

      // Determine timestamp based on Automatic vs Manual mode selection
      const timestampToUse = (!formData.useAutoTimestamp && formData.manualTimestamp)
        ? new Date(formData.manualTimestamp).toISOString()
        : new Date().toISOString();

      const statusTextToUse = formData.updateText.trim() || trackingSteps[formData.currentStep] || "Status Update";

      const updatedByName = formData.updatedBy.trim() || user?.email || "Admin";
      const syncedAwb = mapShipmentToAwbData({
        ...formData,
        id: formData.invoice,
        updatedBy: updatedByName
      });

      const newEntry = {
        step: statusTextToUse,
        statusText: statusTextToUse,
        location: formData.currentLocation || "",
        updatedBy: updatedByName,
        date: timestampToUse,
        timestamp: timestampToUse
      };

      const lastHistory = updatedHistory[updatedHistory.length - 1];

      if (!lastHistory || lastHistory.statusText !== newEntry.statusText || lastHistory.date !== newEntry.date || lastHistory.location !== newEntry.location || lastHistory.updatedBy !== newEntry.updatedBy) {
        updatedHistory.push(newEntry);
      }

      const cleanData = {
        ...formData,
        updateText: statusTextToUse,
        updatedBy: updatedByName,
        lastUpdated: timestampToUse,
        history: updatedHistory,
        airwayBill: syncedAwb
      };

      await setDoc(docRef, cleanData);

      /* ✅ EMAILJS (Primary + Secondary Email) */
      const recipientEmails = Array.from(
        new Set(
          [formData.email, formData.secondaryEmail]
            .map((addr) => (addr || "").trim())
            .filter(Boolean)
        )
      );

      for (const toEmail of recipientEmails) {
        try {
          await emailjs.send(
            import.meta.env.VITE_EMAILJS_SERVICE,
            import.meta.env.VITE_EMAILJS_TEMPLATE,
            {
              customer_name: formData.customerName,
              invoice: formData.invoice,
              status: statusTextToUse,
              location: formData.currentLocation,
              to_email: toEmail
            },
            import.meta.env.VITE_EMAILJS_PUBLIC_KEY
          );
        } catch (err) {
          console.warn(`Email failed for ${toEmail} (non-blocking)`, err);
        }
      }

      alert(isEditing ? "Shipment Updated" : "Shipment Created");

      resetForm();
      setLoading(false);

    } catch (error) {
      console.error(error);
      alert("Error saving shipment");
      setLoading(false);
    }
  };

  /* ✅ RESET */
  const resetForm = () => {
    setIsEditing(false);
    setIsCustomStatus(false);

    setFormData({
      invoice: "",
      customerName: "",
      email: "",
      secondaryEmail: "",
      phone: "",
      logisticsType: "Sea",
      shipmentType: "FCL",
      origin: "",
      destination: "",
      currentStep: 0,
      currentLocation: "",
      updateText: "",
      updatedBy: "",
      useAutoTimestamp: true,
      manualTimestamp: "",
      lastUpdated: "",
      history: [],
      airwayBill: createInitialAwbData()
    });
  };

  /* ✅ DELETE SHIPMENT */
  const handleDelete = async (id) => {
    if (!user) return alert("Login required");

    if (!window.confirm("Are you sure?")) return;

    try {
      await deleteDoc(doc(db, "shipments", id));
    } catch (error) {
      console.error(error);
      alert("Delete failed");
    }
  };

  /* ✅ EDIT SHIPMENT */
  const handleEdit = (ship) => {
    let localTime = "";
    if (ship.lastUpdated) {
      try {
        const d = new Date(ship.lastUpdated);
        if (!isNaN(d.getTime())) {
          localTime = d.toISOString().slice(0, 16);
        }
      } catch (e) {
        localTime = "";
      }
    }

    const stepIndex = ship.currentStep || 0;
    const defaultStepText = trackingSteps[stepIndex] || "";
    const hasCustomText = ship.updateText && ship.updateText !== defaultStepText;

    setFormData({
      invoice: ship.id,
      customerName: ship.customerName || "",
      email: ship.email || "",
      secondaryEmail: ship.secondaryEmail || "",
      phone: ship.phone || "",
      logisticsType: ship.logisticsType || "Sea",
      shipmentType: ship.shipmentType || "FCL",
      origin: ship.origin || "",
      destination: ship.destination || "",
      currentStep: stepIndex,
      currentLocation: ship.currentLocation || "",
      updateText: ship.updateText || defaultStepText,
      updatedBy: ship.updatedBy || "",
      useAutoTimestamp: true,
      manualTimestamp: localTime || getCurrentDateTimeLocal(),
      lastUpdated: ship.lastUpdated || "",
      history: ship.history || [],
      airwayBill: mapShipmentToAwbData(ship)
    });

    setIsCustomStatus(!!hasCustomText);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };


  /* ✅ COPY INVOICE / TRACKING LINK */
  const handleCopyInvoice = (inv) => {
    navigator.clipboard.writeText(inv);
    setCopiedInvoice(inv);
    setTimeout(() => setCopiedInvoice(null), 2000);
  };

  /* ✅ 1-CLICK QUICK ADVANCE FROM LIST */
  const handleQuickAdvance = async (ship) => {
    if (ship.currentStep >= trackingSteps.length - 1) return;

    const nextStepIdx = ship.currentStep + 1;
    const nextStepText = trackingSteps[nextStepIdx];
    const nowIso = new Date().toISOString();
    const updaterName = user?.email || "Admin";

    const newHistoryEntry = {
      step: nextStepText,
      statusText: nextStepText,
      location: ship.currentLocation || "",
      updatedBy: updaterName,
      date: nowIso,
      timestamp: nowIso
    };

    const updatedHistory = [...(ship.history || []), newHistoryEntry];
    const docRef = doc(db, "shipments", ship.id);

    try {
      await setDoc(docRef, {
        ...ship,
        currentStep: nextStepIdx,
        updateText: nextStepText,
        updatedBy: updaterName,
        lastUpdated: nowIso,
        history: updatedHistory
      });
    } catch (e) {
      console.error("Quick advance error", e);
    }
  };

  /* ✅ NEXT STEP */
  const nextStep = () => {
    if (formData.currentStep < trackingSteps.length - 1) {
      const newStep = formData.currentStep + 1;
      const stepText = trackingSteps[newStep];
      setFormData({
        ...formData,
        currentStep: newStep,
        updateText: stepText
      });
    }
  };

  /* ✅ ADD TIMELINE ENTRY MANUALLY */
  const handleAddTimelineEntry = () => {
    const statusTextToUse = formData.updateText.trim() || trackingSteps[formData.currentStep] || "Status Update";
    const timestampToUse = (!formData.useAutoTimestamp && formData.manualTimestamp)
      ? new Date(formData.manualTimestamp).toISOString()
      : new Date().toISOString();

    const newEntry = {
      step: statusTextToUse,
      statusText: statusTextToUse,
      location: formData.currentLocation || "",
      date: timestampToUse,
      timestamp: timestampToUse
    };

    setFormData({
      ...formData,
      history: [...(formData.history || []), newEntry]
    });
  };

  /* ✅ REMOVE TIMELINE ENTRY */
  const handleRemoveTimelineEntry = (index) => {
    const updated = [...(formData.history || [])];
    updated.splice(index, 1);
    setFormData({ ...formData, history: updated });
  };

  /* ✅ AIRWAY BILL INLINE FORM HELPERS */
  const awb = formData.airwayBill || createInitialAwbData();

  const updateAwbField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      airwayBill: {
        ...(prev.airwayBill || createInitialAwbData()),
        [field]: value
      }
    }));
  };

  const generateRandomAwb = () => {
    const num = String(Math.floor(1000000 + Math.random() * 9000000));
    updateAwbField("awbNumber", num);
  };

  const autoCalcAwbWeights = () => {
    const l = parseFloat(awb.dimL) || 0;
    const w = parseFloat(awb.dimW) || 0;
    const h = parseFloat(awb.dimH) || 0;
    const pcs = Math.max(1, parseInt(awb.pieces, 10) || 1);
    const actual = parseFloat(awb.actualWeight) || 0;
    const volWeight =
      l > 0 && w > 0 && h > 0 ? ((l * w * h) / 5000) * pcs : parseFloat(awb.volumeWeight) || 0;
    const chargeable = Math.max(actual, volWeight);

    setFormData((prev) => ({
      ...prev,
      airwayBill: {
        ...(prev.airwayBill || createInitialAwbData()),
        volumeWeight: volWeight > 0 ? volWeight.toFixed(2) : awb.volumeWeight,
        chargeableWeight: chargeable > 0 ? chargeable.toFixed(2) : awb.chargeableWeight
      }
    }));
  };

  const autoCalcAwbTotal = () => {
    const f = parseFloat(awb.freightCharges) || 0;
    const v = parseFloat(awb.vat) || 0;
    const h = parseFloat(awb.handlingFee) || 0;
    const sum = f + v + h;
    updateAwbField("totalCharges", sum > 0 ? sum.toFixed(2) : "");
  };

  /* ✅ AIRWAY BILL MODAL HANDLERS */
  const openAwbForForm = () => {
    setAwbTargetShipment({
      ...formData,
      id: formData.invoice || "",
      airwayBill: mapShipmentToAwbData({
        ...formData,
        id: formData.invoice || ""
      })
    });
    setAwbModalOpen(true);
  };

  const openAwbForShipment = (ship) => {
    setAwbTargetShipment(ship);
    setAwbModalOpen(true);
  };

  const toggleAwbCopy = (copyId) => {
    const current =
      Array.isArray(awb.selectedCopies) && awb.selectedCopies.length > 0
        ? awb.selectedCopies
        : AWB_COPIES.map((c) => c.id);

    let next;
    if (current.includes(copyId)) {
      if (current.length === 1) return;
      next = current.filter((id) => id !== copyId);
    } else {
      next = AWB_COPIES.map((c) => c.id).filter((id) => id === copyId || current.includes(id));
    }
    updateAwbField("selectedCopies", next);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-outfit relative pb-12">

      {/* Top Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-slate-200 shadow-sm px-6 md:px-10 py-2 flex justify-between items-center transition-all">
        <div className="flex items-center gap-4 md:gap-6">
          <img src="/logo.png" alt="Unex Logistics" className="h-10 md:h-12 lg:h-14 w-auto object-contain drop-shadow-sm transition-all hover:scale-105" />
          <div className="h-8 w-px bg-slate-200 hidden sm:block"></div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight hidden sm:flex items-center gap-2">
            {/* <span className="text-blue-600">Admin</span> Portal */}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {user && (
            <>
              <button
                type="button"
                onClick={openAwbForForm}
                className="px-4 py-2 bg-[#1f4e96] hover:bg-[#173c75] text-white rounded-full text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                title="Open A4 Airway Bill & Barcode Generator"
              >
                <ScanBarcode size={15} />
                <span>Airway Bill (A4)</span>
              </button>
              <div className="px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-full text-xs font-bold hidden sm:flex items-center gap-2 shadow-sm pointer-events-none">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live System
              </div>
            </>
          )}
        </div>
      </nav>

      {!user ? (
        <div className="flex h-[80vh] items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-8 md:p-10 rounded-3xl shadow-xl border border-slate-200 flex flex-col items-center text-center max-w-sm w-full"
          >
            <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-6 ring-8 ring-red-50/50">
              <ShieldAlert size={36} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Access Restricted</h2>
            <p className="text-slate-500 mb-6 font-medium">Please sign in as an administrator to access the control center.</p>
          </motion.div>
        </div>
      ) : (
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 mt-8 space-y-8">

          {/* Header Dashboard Summary */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2"
          >
            <div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">Shipment Control Center</h2>
              <p className="text-slate-500 mt-1 font-medium text-base">Real-time management, automated status tracking, and dispatch control.</p>
            </div>

            {/* Operational Summary Counters */}
            <div className="flex flex-wrap gap-3 w-full md:w-auto">
              <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3 hover:shadow-md transition-all flex-1 md:flex-none">
                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center font-bold">
                  <Package size={20} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total</span>
                  <span className="text-2xl font-black text-slate-800 leading-none mt-0.5">{shipments.length}</span>
                </div>
              </div>

              <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3 hover:shadow-md transition-all flex-1 md:flex-none">
                <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center font-bold">
                  <Navigation size={20} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">In Transit</span>
                  <span className="text-2xl font-black text-slate-800 leading-none mt-0.5">{activeCount}</span>
                </div>
              </div>

              <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3 hover:shadow-md transition-all flex-1 md:flex-none">
                <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center font-bold">
                  <CheckCircle2 size={20} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Delivered</span>
                  <span className="text-2xl font-black text-slate-800 leading-none mt-0.5">{deliveredCount}</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* 2-SLIDE SWITCHER: SHIPMENT CONTROL vs AIRWAY BILL */}
          <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm inline-flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSlide("shipment")}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeSlide === "shipment"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Package size={17} />
              <span>1. Shipment Control</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSlide("airwaybill")}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeSlide === "airwaybill"
                  ? "bg-[#1f4e96] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <ScanBarcode size={17} />
              <span>2. Airway Bill &amp; Print</span>
              {formData.invoice && (
                <span
                  className={`font-mono text-xs px-2 py-0.5 rounded-md ${
                    activeSlide === "airwaybill"
                      ? "bg-white/20 text-white"
                      : "bg-blue-50 text-[#1f4e96]"
                  }`}
                >
                  #{awb.awbNumber || formData.invoice}
                </span>
              )}
            </button>
          </div>

          {activeSlide === "shipment" ? (
          <div className="grid xl:grid-cols-12 gap-8">

            {/* INBOX/FORM PANEL */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="xl:col-span-8 bg-white shadow-lg shadow-slate-200/40 rounded-[2rem] p-6 md:p-8 border border-slate-200 flex flex-col"
            >
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-3">
                  {isEditing ? (
                    <><span className="text-orange-500 bg-orange-50 p-2 rounded-xl"><Edit2 size={22} /></span> Modify Shipment <span className="text-blue-600 font-mono bg-blue-50 px-3 py-1 rounded-lg ml-2 border border-blue-100 text-sm">#{formData.invoice}</span></>
                  ) : (
                    <><span className="text-blue-600 bg-blue-50 p-2 rounded-xl"><Package size={22} /></span> Create New Shipment</>
                  )}
                </h2>

                {isEditing && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
                <InputField
                  icon={<Package />}
                  placeholder="Invoice Number"
                  value={formData.invoice}
                  disabled={isEditing}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData((prev) => {
                      const prevAwb = prev.airwayBill || createInitialAwbData();
                      const syncAwb = !prevAwb.awbNumber || prevAwb.awbNumber === prev.invoice;
                      return {
                        ...prev,
                        invoice: val,
                        airwayBill: {
                          ...prevAwb,
                          awbNumber: syncAwb ? val : prevAwb.awbNumber
                        }
                      };
                    });
                  }}
                />

                <InputField
                  icon={<User />}
                  placeholder="Customer Name"
                  value={formData.customerName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData((prev) => {
                      const prevAwb = prev.airwayBill || createInitialAwbData();
                      const syncName = !prevAwb.receiverName || prevAwb.receiverName === prev.customerName;
                      const syncContact = !prevAwb.receiverContact || prevAwb.receiverContact === prev.customerName;
                      return {
                        ...prev,
                        customerName: val,
                        airwayBill: {
                          ...prevAwb,
                          receiverName: syncName ? val : prevAwb.receiverName,
                          receiverContact: syncContact ? val : prevAwb.receiverContact
                        }
                      };
                    });
                  }}
                />
                <InputField icon={<Mail />} placeholder="Primary Email Address" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                <InputField icon={<Mail />} placeholder="Secondary / Alternate Email" type="email" value={formData.secondaryEmail} onChange={(e) => setFormData({ ...formData, secondaryEmail: e.target.value })} />
                <InputField
                  icon={<Phone />}
                  placeholder="Phone Number"
                  value={formData.phone}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData((prev) => {
                      const prevAwb = prev.airwayBill || createInitialAwbData();
                      const syncPhone = !prevAwb.receiverPhone || prevAwb.receiverPhone === prev.phone;
                      return {
                        ...prev,
                        phone: val,
                        airwayBill: {
                          ...prevAwb,
                          receiverPhone: syncPhone ? val : prevAwb.receiverPhone
                        }
                      };
                    });
                  }}
                />

                <LocationInput
                  icon={<PlaneTakeoff />}
                  placeholder="Origin Location"
                  value={formData.origin}
                  onChange={(val) => {
                    setFormData((prev) => {
                      const prevAwb = prev.airwayBill || createInitialAwbData();
                      const syncOrig = !prevAwb.origin || prevAwb.origin === prev.origin;
                      return {
                        ...prev,
                        origin: val,
                        airwayBill: {
                          ...prevAwb,
                          origin: syncOrig ? val : prevAwb.origin
                        }
                      };
                    });
                  }}
                />
                <LocationInput
                  icon={<MapPin />}
                  placeholder="Destination Location"
                  value={formData.destination}
                  onChange={(val) => {
                    setFormData((prev) => {
                      const prevAwb = prev.airwayBill || createInitialAwbData();
                      const syncDest = !prevAwb.destination || prevAwb.destination === prev.destination;
                      return {
                        ...prev,
                        destination: val,
                        airwayBill: {
                          ...prevAwb,
                          destination: syncDest ? val : prevAwb.destination
                        }
                      };
                    });
                  }}
                />

                <InputField
                  icon={<Package />}
                  placeholder="Logistics Mode"
                  value={formData.logisticsType}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData((prev) => {
                      const prevAwb = prev.airwayBill || createInitialAwbData();
                      return {
                        ...prev,
                        logisticsType: val,
                        airwayBill: {
                          ...prevAwb,
                          logisticsMode: val
                        }
                      };
                    });
                  }}
                />
                <InputField
                  icon={<Package />}
                  placeholder="Container Type"
                  value={formData.shipmentType}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData((prev) => {
                      const prevAwb = prev.airwayBill || createInitialAwbData();
                      return {
                        ...prev,
                        shipmentType: val,
                        airwayBill: {
                          ...prevAwb,
                          shipmentType: val
                        }
                      };
                    });
                  }}
                />

                {/* Status Step Dropdown / Custom Edit Dual Field */}
                <div className="relative group col-span-1 md:col-span-1">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors z-10">
                    <Navigation size={18} strokeWidth={2.5} />
                  </div>
                  {!isCustomStatus ? (
                    <div className="relative flex items-center">
                      <select
                        value={formData.currentStep}
                        onChange={(e) => {
                          const idx = Number(e.target.value);
                          setFormData({
                            ...formData,
                            currentStep: idx,
                            updateText: trackingSteps[idx] || ""
                          });
                        }}
                        className="w-full pl-12 pr-10 py-4 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all appearance-none font-medium cursor-pointer hover:border-slate-300"
                      >
                        {trackingSteps.map((step, i) => (
                          <option key={i} value={i} className="text-slate-800">{step}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setIsCustomStatus(true)}
                        title="Edit status as custom text"
                        className="absolute right-3.5 p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer z-10"
                      >
                        <Edit2 size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        placeholder="Enter custom status"
                        value={formData.updateText}
                        onChange={(e) => setFormData({ ...formData, updateText: e.target.value })}
                        className="w-full pl-12 pr-10 py-3.5 bg-blue-50/50 border border-blue-300 text-slate-900 placeholder-slate-400 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setIsCustomStatus(false);
                          setFormData({
                            ...formData,
                            updateText: trackingSteps[formData.currentStep] || ""
                          });
                        }}
                        title="Switch to status dropdown"
                        className="absolute right-3.5 p-1.5 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer z-10"
                      >
                        <List size={16} />
                      </button>
                    </div>
                  )}
                </div>

                <LocationInput
                  icon={<MapPin />}
                  placeholder="Current Location Details"
                  value={formData.currentLocation}
                  onChange={(val) => setFormData({ ...formData, currentLocation: val })}
                />
              </div>

              {/* SHIPMENT UPDATE DETAILS */}
              <div className="mt-6 pt-6 border-t border-slate-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-800 font-bold text-xs uppercase tracking-wider">
                    <FileText size={16} className="text-blue-600" />
                    <span>Shipment Update Details (Timestamp & Officer)</span>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">

                  {/* Updated By Input */}
                  <div className="col-span-1 md:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1 tracking-wider">
                      Updated By (Staff / Agent / Officer Name)
                    </label>
                    <div className="relative group">
                      <div className="absolute top-3.5 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors">
                        <User size={18} strokeWidth={2.5} />
                      </div>
                      <input
                        type="text"
                        placeholder="Enter who updated this shipment"
                        value={formData.updatedBy}
                        onChange={(e) => setFormData({ ...formData, updatedBy: e.target.value })}
                        className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium hover:border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  {/* Timestamp Mode Selection */}
                  <div className="col-span-1 md:col-span-2 space-y-2">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Update Timestamp Option
                    </label>

                    <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, useAutoTimestamp: true })}
                        className={`py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${formData.useAutoTimestamp
                          ? "bg-white text-blue-600 shadow-sm border border-slate-200/80"
                          : "text-slate-500 hover:text-slate-800"
                          }`}
                      >
                        <Clock size={14} className={formData.useAutoTimestamp ? "text-blue-600 animate-spin-slow" : ""} />
                        <span>⚡ Automatic (Current Time)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormData({
                          ...formData,
                          useAutoTimestamp: false,
                          manualTimestamp: formData.manualTimestamp || getCurrentDateTimeLocal()
                        })}
                        className={`py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${!formData.useAutoTimestamp
                          ? "bg-white text-blue-600 shadow-sm border border-slate-200/80"
                          : "text-slate-500 hover:text-slate-800"
                          }`}
                      >
                        <Calendar size={14} className={!formData.useAutoTimestamp ? "text-blue-600" : ""} />
                        <span>📅 Manual Entry</span>
                      </button>
                    </div>

                    {formData.useAutoTimestamp ? (
                      <div className="p-3 bg-blue-50/80 border border-blue-100 rounded-xl flex items-center justify-between text-xs text-blue-700 font-medium">
                        <span className="flex items-center gap-2">
                          <CheckCircle2 size={16} className="text-blue-600 shrink-0" />
                          <span>Automatically uses system time when saved.</span>
                        </span>
                        <span className="font-mono text-[10px] text-blue-600 font-bold bg-white px-2 py-0.5 rounded border border-blue-200 shrink-0">
                          Auto Active
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between items-center">
                          <span className="text-[11px] text-slate-500 font-semibold">Select date & time:</span>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, manualTimestamp: getCurrentDateTimeLocal() })}
                            className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Clock size={12} /> Set Current Time
                          </button>
                        </div>
                        <div className="relative group">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors">
                            <Calendar size={18} strokeWidth={2.5} />
                          </div>
                          <input
                            type="datetime-local"
                            value={formData.manualTimestamp}
                            onChange={(e) => setFormData({ ...formData, manualTimestamp: e.target.value })}
                            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium hover:border-slate-300 text-sm"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* LOGGED UPDATES HISTORY MANAGER */}
              {formData.history && formData.history.length > 0 && (
                <div className="mt-5 p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                      <History size={16} className="text-emerald-600" /> Logged History ({formData.history.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleAddTimelineEntry}
                      className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all shadow-sm cursor-pointer"
                    >
                      <Plus size={14} /> Add Log Entry
                    </button>
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                    {formData.history.map((entry, idx) => (
                      <div key={idx} className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs gap-2">
                        <div className="flex items-center gap-2 flex-1 overflow-hidden">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          <span className="font-bold text-slate-800 truncate">{entry.statusText || entry.step}</span>
                          {entry.location && <span className="text-slate-500 bg-slate-100 px-2 py-0.5 rounded text-[10px] truncate">{entry.location}</span>}
                          {entry.updatedBy && <span className="text-slate-400 text-[10px]">by {entry.updatedBy}</span>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-slate-400 font-mono text-[10px]">
                            {entry.date ? new Date(entry.date).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ""}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTimelineEntry(idx)}
                            className="text-slate-400 hover:text-red-500 p-1 cursor-pointer"
                            title="Remove entry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* FORM ACTION BUTTONS */}
              <div className="flex flex-col sm:flex-row gap-3 mt-6 pt-5 border-t border-slate-100">
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 text-white font-bold text-sm rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition-all disabled:opacity-70 shadow-md shadow-blue-500/20 cursor-pointer"
                >
                  <Save size={18} />
                  {loading ? "Processing..." : isEditing ? "Save Modifications" : "Initialize Shipment"}
                </button>

                <button
                  onClick={nextStep}
                  disabled={formData.currentStep >= trackingSteps.length - 1}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 text-slate-700 font-bold text-sm rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] transition-all disabled:opacity-40 cursor-pointer border border-slate-200/80"
                >
                  Advance Step
                  <ArrowRight size={18} />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSlide("airwaybill")}
                  className="flex items-center justify-center gap-2 py-3.5 px-5 text-[#1f4e96] font-bold text-sm rounded-xl bg-blue-50 hover:bg-blue-100 active:scale-[0.98] transition-all cursor-pointer border border-blue-200"
                  title="Go to Airway Bill details slide"
                >
                  <ScanBarcode size={18} />
                  <span>Airway Bill Slide</span>
                  <ArrowRight size={16} />
                </button>

                {(isEditing || formData.invoice || formData.customerName) && (
                  <button
                    onClick={resetForm}
                    className="px-4 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl transition-all border border-slate-200 cursor-pointer"
                    title="Clear form"
                  >
                    Clear
                  </button>
                )}
              </div>
            </motion.div>

            {/* SHIPMENTS LIST PANEL WITH REAL-TIME SEARCH & FILTERS */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="xl:col-span-4 flex flex-col space-y-6"
            >
              <div className="bg-white shadow-lg shadow-slate-200/40 rounded-[2rem] p-6 border border-slate-200 flex-1 flex flex-col min-h-[780px]">

                {/* Search & Filter Header */}
                <div className="space-y-3 mb-5 pb-4 border-b border-slate-100">
                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                      Recent Shipments
                    </h2>
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200/60">
                      {filteredShipments.length} Found
                    </span>
                  </div>

                  {/* Real-time Search Box */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search invoice, customer, or place..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    />
                    <Package size={14} className="absolute left-3 top-3 text-slate-400" />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm("")}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 text-xs font-bold"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Status Filter Pills */}
                  <div className="flex items-center gap-1.5 pt-1">
                    {[
                      { id: "all", label: `All (${shipments.length})` },
                      { id: "active", label: `Active (${activeCount})` },
                      { id: "delivered", label: `Delivered (${deliveredCount})` }
                    ].map((filter) => (
                      <button
                        key={filter.id}
                        onClick={() => setStatusFilter(filter.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${statusFilter === filter.id
                            ? "bg-slate-900 text-white shadow-sm"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                      >
                        {filter.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* List Items */}
                <div className="overflow-y-auto pr-1 space-y-3.5 custom-scrollbar flex-1 pb-2">
                  <AnimatePresence mode="wait">
                    {filteredShipments.map((ship, idx) => {
                      const isComplete = ship.currentStep === trackingSteps.length - 1;

                      return (
                        <motion.div
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ delay: idx * 0.04 }}
                          key={ship.id}
                          className={`bg-white border p-4.5 rounded-2xl flex flex-col gap-2.5 transition-all duration-300 group relative ${isEditing && formData.invoice === ship.id
                              ? "border-blue-500 ring-2 ring-blue-500/20 shadow-md bg-blue-50/20"
                              : "border-slate-200 hover:border-blue-300 hover:shadow-md"
                            }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-black text-slate-900 group-hover:text-blue-600 transition-colors text-sm">
                                  {ship.id}
                                </span>

                                {/* Copy Button */}
                                <button
                                  type="button"
                                  onClick={() => handleCopyInvoice(ship.id)}
                                  className="text-slate-400 hover:text-blue-600 p-1 transition-colors cursor-pointer"
                                  title="Copy invoice ID"
                                >
                                  {copiedInvoice === ship.id ? (
                                    <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-bold">Copied!</span>
                                  ) : (
                                    <FileText size={13} />
                                  )}
                                </button>
                              </div>

                              <p className="text-xs text-slate-500 font-semibold truncate w-44 mt-0.5" title={ship.customerName}>
                                {ship.customerName}
                              </p>
                            </div>

                            {/* Actions: Quick Advance, Edit, Delete */}
                            <div className="flex items-center gap-1">
                              {!isComplete && (
                                <button
                                  type="button"
                                  onClick={() => handleQuickAdvance(ship)}
                                  className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                                  title="Advance to next step in 1-click"
                                >
                                  <span>Step +1</span>
                                  <ArrowRight size={11} />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => openAwbForShipment(ship)}
                                className="p-1.5 text-slate-400 hover:text-[#1f4e96] hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                                title="Generate A4 Airway Bill (4 Copies)"
                              >
                                <Printer size={15} />
                              </button>
                              <button onClick={() => handleEdit(ship)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer" title="Edit shipment">
                                <Edit2 size={15} />
                              </button>
                              <button onClick={() => handleDelete(ship.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all cursor-pointer" title="Delete shipment">
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>

                          {/* Progress Line */}
                          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-0.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${isComplete ? "bg-emerald-500" : "bg-blue-500"}`}
                              style={{ width: `${(ship.currentStep / (trackingSteps.length - 1)) * 100}%` }}
                            />
                          </div>

                          <div className="flex justify-between items-center text-xs">
                            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-100 inline-block px-2 py-0.5 rounded-md max-w-[200px] truncate" title={ship.updateText || trackingSteps[ship.currentStep]}>
                              {ship.updateText || trackingSteps[ship.currentStep]}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono font-bold">
                              {Math.round((ship.currentStep / (trackingSteps.length - 1)) * 100)}%
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}

                    {filteredShipments.length === 0 && (
                      <div className="text-center py-16 flex flex-col items-center">
                        <div className="w-14 h-14 bg-slate-50 rounded-full flex items-center justify-center mb-3 border border-slate-100">
                          <Package className="text-slate-300 w-7 h-7" />
                        </div>
                        <p className="text-slate-500 font-semibold text-sm">No matching shipments</p>
                        <p className="text-slate-400 text-xs mt-1">Try adjusting search or status filter.</p>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>

          </div>
          ) : (
            /* SLIDE 2: DEDICATED AIRWAY BILL & PRINT SLIDE (LARGE FONT) */
            <motion.div
              key="airwaybill-slide"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white shadow-lg shadow-slate-200/40 rounded-[2rem] p-6 md:p-8 border border-slate-200 space-y-6"
            >
              {/* Slide 2 Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveSlide("shipment")}
                    className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                    title="Back to Shipment Control"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <div>
                    <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2.5">
                      <ScanBarcode size={24} className="text-[#1f4e96]" />
                      <span>Airway Bill &amp; Consignment Details</span>
                      {formData.invoice && (
                        <span className="text-sm font-mono bg-blue-50 text-[#1f4e96] border border-blue-200 px-3 py-1 rounded-lg">
                          #{awb.awbNumber || formData.invoice}
                        </span>
                      )}
                    </h2>
                    <p className="text-sm text-slate-500 font-medium mt-0.5">
                      Fill consignment details once — synced with shipment &amp; ready for A4 Portrait print (2 copies per page).
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Save size={17} />
                    <span>{loading ? "Saving..." : isEditing ? "Save Shipment" : "Save & Create"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openAwbForForm}
                    className="px-5 py-3 rounded-xl bg-[#1f4e96] hover:bg-[#173c75] text-white font-bold text-sm flex items-center gap-2 shadow-md shadow-blue-900/20 transition-all cursor-pointer"
                  >
                    <Printer size={18} />
                    <span>Preview / Print A4 Portrait</span>
                  </button>
                </div>
              </div>

              {/* Copies to Generate */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                    <FileStack size={16} className="text-[#1f4e96]" />
                    Copies to Generate (A4 Portrait)
                  </span>
                  <button
                    type="button"
                    onClick={() => updateAwbField("selectedCopies", AWB_COPIES.map((c) => c.id))}
                    className="text-sm font-bold text-[#1f4e96] hover:underline cursor-pointer"
                  >
                    Select All 4
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {AWB_COPIES.map((copy) => {
                    const selectedList =
                      Array.isArray(awb.selectedCopies) && awb.selectedCopies.length > 0
                        ? awb.selectedCopies
                        : AWB_COPIES.map((c) => c.id);
                    const active = selectedList.includes(copy.id);
                    return (
                      <button
                        key={copy.id}
                        type="button"
                        onClick={() => toggleAwbCopy(copy.id)}
                        className={`px-4 py-3 rounded-xl text-sm font-bold border flex items-center justify-between transition-all cursor-pointer ${
                          active
                            ? "bg-[#1f4e96] text-white border-[#1f4e96] shadow-sm"
                            : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <span>{copy.label}</span>
                        {active && <Check size={16} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* AWB Number + Service + Pieces */}
              <div className="grid sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    AWB / Barcode Number
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Defaults to Invoice #"
                      value={awb.awbNumber}
                      onChange={(e) => updateAwbField("awbNumber", e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-base font-mono font-bold text-slate-900 focus:bg-white focus:border-[#1f4e96] outline-none"
                    />
                    <button
                      type="button"
                      onClick={generateRandomAwb}
                      className="px-4 py-3 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer shrink-0"
                      title="Generate 7-digit AWB barcode number"
                    >
                      <RefreshCw size={15} />
                      Gen
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    Service Type
                  </label>
                  <select
                    value={awb.serviceType}
                    onChange={(e) => updateAwbField("serviceType", e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-base font-semibold text-slate-800 focus:bg-white focus:border-[#1f4e96] outline-none"
                  >
                    <option value="Express">Express</option>
                    <option value="Economy">Economy</option>
                    <option value="Ground">Ground</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    No. of Pieces
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="1"
                    value={awb.pieces}
                    onChange={(e) => updateAwbField("pieces", e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-base font-mono font-bold text-slate-900 focus:bg-white focus:border-[#1f4e96] outline-none"
                  />
                </div>
              </div>

              {/* Origin & Destination */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    Origin
                  </label>
                  <LocationInput
                    icon={<PlaneTakeoff />}
                    placeholder="Origin Location (e.g. Dubai / BLR)"
                    value={awb.origin}
                    onChange={(val) => {
                      setFormData((prev) => ({
                        ...prev,
                        origin: !prev.origin || prev.origin === awb.origin ? val : prev.origin,
                        airwayBill: {
                          ...(prev.airwayBill || createInitialAwbData()),
                          origin: val
                        }
                      }));
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    Destination
                  </label>
                  <LocationInput
                    icon={<MapPin />}
                    placeholder="Destination Location (e.g. London / NYC)"
                    value={awb.destination}
                    onChange={(val) => {
                      setFormData((prev) => ({
                        ...prev,
                        destination: !prev.destination || prev.destination === awb.destination ? val : prev.destination,
                        airwayBill: {
                          ...(prev.airwayBill || createInitialAwbData()),
                          destination: val
                        }
                      }));
                    }}
                  />
                </div>
              </div>

              {/* Shipper & Receiver Grid */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* Shipper / Consignor */}
                <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-200 space-y-3">
                  <div className="text-sm font-extrabold text-[#1f4e96] uppercase tracking-wider">
                    Shipper / Consignor
                  </div>
                  <input
                    type="text"
                    placeholder="Company / Full Name"
                    value={awb.shipperName}
                    onChange={(e) => updateAwbField("shipperName", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                  />
                  <textarea
                    rows={2}
                    placeholder="Street / Building Address"
                    value={awb.shipperAddress}
                    onChange={(e) => updateAwbField("shipperAddress", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none resize-none"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="City"
                      value={awb.shipperCity}
                      onChange={(e) => updateAwbField("shipperCity", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Post / Zip Code"
                      value={awb.shipperPostalCode}
                      onChange={(e) => updateAwbField("shipperPostalCode", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Country"
                      value={awb.shipperCountry}
                      onChange={(e) => updateAwbField("shipperCountry", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Contact Name"
                      value={awb.shipperContact}
                      onChange={(e) => updateAwbField("shipperContact", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Shipper Telephone No."
                    value={awb.shipperPhone}
                    onChange={(e) => updateAwbField("shipperPhone", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                  />
                </div>

                {/* Receiver / Consignee */}
                <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#1f4e96] uppercase tracking-wider">
                      Receiver / Consignee
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">
                      Synced with Customer &amp; Phone
                    </span>
                  </div>
                  <input
                    type="text"
                    placeholder="Company / Full Name"
                    value={awb.receiverName}
                    onChange={(e) => updateAwbField("receiverName", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                  />
                  <textarea
                    rows={2}
                    placeholder="Street / Building Address"
                    value={awb.receiverAddress}
                    onChange={(e) => updateAwbField("receiverAddress", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none resize-none"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="City"
                      value={awb.receiverCity}
                      onChange={(e) => updateAwbField("receiverCity", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Post / Zip Code"
                      value={awb.receiverPostalCode}
                      onChange={(e) => updateAwbField("receiverPostalCode", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Country"
                      value={awb.receiverCountry}
                      onChange={(e) => updateAwbField("receiverCountry", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Contact Name"
                      value={awb.receiverContact}
                      onChange={(e) => updateAwbField("receiverContact", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Receiver Telephone No."
                    value={awb.receiverPhone}
                    onChange={(e) => updateAwbField("receiverPhone", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                  />
                </div>
              </div>

              {/* Description + Remarks */}
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    Description of Contents (incl. packing &amp; material)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Garments & electronics packed in 2 corrugated boxes"
                    value={awb.description}
                    onChange={(e) => updateAwbField("description", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:border-[#1f4e96] outline-none resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    Special Remarks
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Fragile / Keep Dry / Customs Ref"
                    value={awb.remarks}
                    onChange={(e) => updateAwbField("remarks", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:border-[#1f4e96] outline-none resize-none"
                  />
                </div>
              </div>

              {/* Dimensions, Weights & Billing */}
              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#1f4e96] uppercase">
                      Dimensions (CM) &amp; Weights (KG)
                    </span>
                    <button
                      type="button"
                      onClick={autoCalcAwbWeights}
                      className="text-xs font-bold text-[#1f4e96] bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Calculator size={14} /> Auto Calc
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <input
                      type="number"
                      placeholder="L (cm)"
                      value={awb.dimL}
                      onChange={(e) => updateAwbField("dimL", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                    <input
                      type="number"
                      placeholder="W (cm)"
                      value={awb.dimW}
                      onChange={(e) => updateAwbField("dimW", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                    <input
                      type="number"
                      placeholder="H (cm)"
                      value={awb.dimH}
                      onChange={(e) => updateAwbField("dimH", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <input
                      type="text"
                      placeholder="Actual Wt (kg)"
                      value={awb.actualWeight}
                      onChange={(e) => updateAwbField("actualWeight", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Volume Wt (kg)"
                      value={awb.volumeWeight}
                      onChange={(e) => updateAwbField("volumeWeight", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Chargeable (kg)"
                      value={awb.chargeableWeight}
                      onChange={(e) => updateAwbField("chargeableWeight", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                  </div>
                </div>

                <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#1f4e96] uppercase">
                      Freight &amp; Billing
                    </span>
                    <button
                      type="button"
                      onClick={autoCalcAwbTotal}
                      className="text-xs font-bold text-[#1f4e96] bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Calculator size={14} /> Sum Total
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Currency (AED/INR/USD)"
                      value={awb.currency}
                      onChange={(e) => updateAwbField("currency", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Freight Charges"
                      value={awb.freightCharges}
                      onChange={(e) => updateAwbField("freightCharges", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Service Tax"
                      value={awb.vat}
                      onChange={(e) => updateAwbField("vat", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Handling Fee"
                      value={awb.handlingFee}
                      onChange={(e) => updateAwbField("handlingFee", e.target.value)}
                      className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="TOTAL Amount"
                    value={awb.totalCharges}
                    onChange={(e) => updateAwbField("totalCharges", e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-blue-50/50 border border-blue-200 rounded-xl text-base font-bold text-slate-900 focus:bg-white focus:border-[#1f4e96] outline-none"
                  />
                </div>
              </div>

              {/* Shipper Sign-off & Pickup Details */}
              <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-200 space-y-3">
                <div className="text-sm font-extrabold text-[#1f4e96] uppercase">
                  Shipper Sign-Off &amp; UNEX Pickup
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
                  <input
                    type="text"
                    placeholder="Shipper Print Name"
                    value={awb.shipperPrintName}
                    onChange={(e) => updateAwbField("shipperPrintName", e.target.value)}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Shipper Date"
                    value={awb.shipperDate}
                    onChange={(e) => updateAwbField("shipperDate", e.target.value)}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Picked up by (Officer)"
                    value={awb.pickupOfficer}
                    onChange={(e) => updateAwbField("pickupOfficer", e.target.value)}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Pickup Date"
                    value={awb.pickupDate}
                    onChange={(e) => updateAwbField("pickupDate", e.target.value)}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Time (e.g. 10:30)"
                    value={awb.pickupTime}
                    onChange={(e) => updateAwbField("pickupTime", e.target.value)}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:border-[#1f4e96] outline-none"
                  />
                  <select
                    value={awb.pickupPeriod}
                    onChange={(e) => updateAwbField("pickupPeriod", e.target.value)}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:border-[#1f4e96] outline-none"
                  >
                    <option value="AM">AM</option>
                    <option value="PM">PM</option>
                  </select>
                </div>
              </div>

              {/* Bottom Slide 2 Footer Actions */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveSlide("shipment")}
                  className="w-full sm:w-auto px-5 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <ArrowLeft size={17} />
                  <span>Back to Shipment Control</span>
                </button>
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Save size={18} />
                    <span>{loading ? "Processing..." : isEditing ? "Save Modifications" : "Initialize Shipment"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openAwbForForm}
                    className="px-6 py-3.5 rounded-xl bg-[#1f4e96] hover:bg-[#173c75] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-900/20 transition-all cursor-pointer"
                  >
                    <Printer size={18} />
                    <span>Preview / Print A4 Portrait</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* A4 AIRWAY BILL PRINT PREVIEW MODAL */}
      <AirwayBillModal
        isOpen={awbModalOpen}
        onClose={() => setAwbModalOpen(false)}
        shipment={awbTargetShipment}
      />
    </div>
  );
}

// Custom Input Field Helper
function InputField({ icon, disabled, ...props }) {
  return (
    <div className={`relative group ${disabled ? 'opacity-50' : ''}`}>
      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors">
        {React.cloneElement(icon, { size: 18, strokeWidth: 2.5 })}
      </div>
      <input
        {...props}
        disabled={disabled}
        className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium hover:border-slate-300 disabled:hover:border-slate-200"
      />
    </div>
  );
}