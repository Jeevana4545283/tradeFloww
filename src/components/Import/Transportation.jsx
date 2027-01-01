import React, { useEffect, useMemo, useState } from "react";
import {
  Anchor,
  Plane,
  Bell,
  FileText,
  FileCheck,
  ShieldCheck,
  Truck,
  Save,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Upload,
  RefreshCw,
  AlertCircle
} from "lucide-react";

import "./Transportation.css";
import SensitiveInput from "../common/SensitiveInput";
import { isSensitiveField } from "../../utils/maskSensitive";
import {
  PORTS,
  AIRPORTS,
  CURRENCIES,
  withCurrentOption,
  todayISO,
  isSeaTransport,
  isOOCGranted,
  isDeliveryOrderConfirmed,
  getImportChainRefs
} from "./importConstants";

const buildDocs = (imp) => {
  const isSea = isSeaTransport(imp);
  const transportDoc = isSea
    ? {
        id: "I16",
        title: "Ocean Bill of Lading (B/L)",
        kind: "received",
        source: "Shipping Line",
        subtitle: "Sea transport document (under LC, originals come through the bank).",
        icon: Anchor,
        fields: [
          { name: "documentNumber", label: "B/L Number", required: true },
          { name: "issueDate", label: "B/L Issue Date", type: "date", required: true },
          { name: "carrier", label: "Shipping Line", required: true },
          { name: "vesselFlight", label: "Vessel Name" },
          { name: "voyageNumber", label: "Voyage Number" },
          { name: "lcNumber", label: "LC Number (I10)" },
          { name: "invoiceNumber", label: "Invoice Number (I11)" },
          { name: "portLoading", label: "Port of Loading", type: "select", options: PORTS },
          { name: "portDischarge", label: "Port of Discharge", type: "select", options: PORTS },
          { name: "containerNumber", label: "Container Number", required: true },
          { name: "sealNumber", label: "Seal Number" },
          { name: "packageCount", label: "Packages", type: "number" },
          { name: "grossWeight", label: "Gross Weight (kg)", type: "number" },
          { name: "freightTerms", label: "Freight Terms", type: "select", options: ["Prepaid", "Collect"] },
          { name: "originalBLSurrendered", label: "Original B/L Surrendered?", type: "select", options: ["No", "Yes"] }
        ]
      }
    : {
        id: "I15",
        title: "Air Waybill (AWB)",
        kind: "received",
        source: "Airline / Forwarder",
        subtitle: "Air transport document (goods delivered to named consignee).",
        icon: Plane,
        fields: [
          { name: "documentNumber", label: "AWB Number", required: true },
          { name: "issueDate", label: "AWB Issue Date", type: "date", required: true },
          { name: "carrier", label: "Airline / Forwarder", required: true },
          { name: "voyageNumber", label: "Flight Number" },
          { name: "invoiceNumber", label: "Invoice Number (I11)" },
          { name: "portLoading", label: "Airport of Departure", type: "select", options: AIRPORTS },
          { name: "portDischarge", label: "Airport of Arrival", type: "select", options: AIRPORTS },
          { name: "packageCount", label: "Packages", type: "number" },
          { name: "grossWeight", label: "Gross Weight (kg)", type: "number" },
          { name: "freightTerms", label: "Freight Terms", type: "select", options: ["Prepaid", "Collect"] }
        ]
      };

  return [
    transportDoc,
    {
      id: "I17",
      title: "Cargo Arrival Notice",
      kind: "received",
      source: "Shipping Line's Agent",
      subtitle: "Gives the IGM number needed for Bill of Entry and lists local charges.",
      icon: Bell,
      fields: [
        { name: "noticeNumber", label: "Arrival Notice Number", required: true },
        { name: "noticeDate", label: "Notice Date", type: "date", required: true },
        { name: "carrierAgent", label: "Carrier / Local Agent", required: true },
        { name: "documentNumber", label: "B/L or AWB Number (I15/I16)" },
        { name: "vesselFlight", label: "Vessel / Flight Name" },
        { name: "igmNumber", label: "IGM Number", required: true },
        { name: "igmDate", label: "IGM Date", type: "date", required: true },
        { name: "igmLineNumber", label: "IGM Line Number", required: true },
        { name: "containerNumber", label: "Container Number" },
        { name: "arrivalPort", label: "Arrival Port / Airport", type: "select", options: isSea ? PORTS : AIRPORTS },
        { name: "estimatedArrival", label: "Estimated Arrival Date", type: "date" },
        { name: "localChargesAmount", label: "Local Charges Amount", type: "number" },
        { name: "currency", label: "Currency", type: "select", options: CURRENCIES },
        { name: "lastFreeDay", label: "Last Free Day", type: "date" }
      ]
    },
    {
      id: "I18",
      title: "Import General Manifest (IGM)",
      kind: "typed",
      source: "Copied from Arrival Notice",
      subtitle: "Never made by TradeFlow — only number, date and line number are recorded.",
      icon: FileText,
      fields: [
        { name: "igmNumber", label: "IGM Number", required: true },
        { name: "igmDate", label: "IGM Date", type: "date", required: true },
        { name: "igmLineNumber", label: "IGM Line Number", required: true },
        { name: "vesselFlight", label: "Vessel / Flight Name" },
        { name: "arrivalPort", label: "Port of Entry", type: "select", options: isSea ? PORTS : AIRPORTS }
      ]
    },
    {
      id: "I22",
      title: "DO Authorisation Letter",
      kind: "created",
      source: "Importer to Shipping Line",
      subtitle: "Authorises shipping line to hand the Delivery Order to your CHA.",
      icon: ShieldCheck,
      fields: [
        { name: "letterNumber", label: "Authorisation Letter Number", required: true },
        { name: "letterDate", label: "Letter Date", type: "date", required: true },
        { name: "importerName", label: "Importer Name", required: true },
        { name: "iecNumber", label: "IEC Number" },
        { name: "chaName", label: "CHA / Customs Broker Name", required: true },
        { name: "documentNumber", label: "B/L or AWB Number (I15/I16)" },
        { name: "containerNumber", label: "Container Number" }
      ]
    },
    {
      id: "I23",
      title: "Delivery Order (DO)",
      kind: "received",
      source: "Shipping Line's Agent",
      subtitle: "Requires original B/L surrender and local charges paid.",
      icon: FileCheck,
      fields: [
        { name: "deliveryOrderNumber", label: "Delivery Order Number", required: true },
        { name: "issueDate", label: "DO Issue Date", type: "date", required: true },
        { name: "billOfEntryNumber", label: "Bill of Entry Number (I19)" },
        { name: "documentNumber", label: "B/L or AWB Number (I15/I16)" },
        { name: "containerNumber", label: "Container Number" },
        { name: "igmNumber", label: "IGM Number (I17/I18)" },
        { name: "blSurrendered", label: "Original B/L Surrendered?", type: "select", options: ["Yes", "No"], required: true },
        { name: "chargesPaid", label: "Local Charges Paid?", type: "select", options: ["Yes", "No"], required: true },
        { name: "paymentReference", label: "Local Charges Receipt Ref" },
        { name: "validUntil", label: "DO Valid Until", type: "date" }
      ]
    },
    {
      id: "I24",
      title: "CFS Gate Pass",
      kind: "received",
      source: "Port / CFS",
      subtitle: "Needs BOTH Out of Charge (on I19) and confirmed Delivery Order (I23).",
      icon: Truck,
      fields: [
        { name: "gatePassNumber", label: "Gate Pass Number", required: true },
        { name: "gatePassDate", label: "Gate Pass Date", type: "date", required: true },
        { name: "billOfEntryNumber", label: "Bill of Entry Number (I19)", required: true },
        { name: "oocNumber", label: "Out of Charge Number (I19)", required: true },
        { name: "deliveryOrderNumber", label: "Delivery Order Number (I23)", required: true },
        { name: "containerNumber", label: "Container Number" },
        { name: "sealNumber", label: "Seal Number" },
        { name: "vehicleNumber", label: "Truck / Vehicle Number", required: true }
      ]
    },
    {
      id: "I25",
      title: "E-way Bill",
      kind: "created",
      source: "GST Portal (Importer)",
      subtitle: "Road transport document quoting the Bill of Entry number (I19).",
      icon: Truck,
      fields: [
        { name: "ewayBillNumber", label: "E-way Bill Number", required: true },
        { name: "ewayBillDate", label: "E-way Bill Date", type: "date", required: true },
        { name: "billOfEntryNumber", label: "Bill of Entry Number (I19)", required: true },
        { name: "gstin", label: "Importer GSTIN (I02)", required: true },
        { name: "fromLocation", label: "From Port / CFS", required: true },
        { name: "toLocation", label: "To Factory / Warehouse", required: true },
        { name: "vehicleNumber", label: "Vehicle Number" },
        { name: "validUntil", label: "Valid Until", type: "date" }
      ]
    }
  ];
};

const buildDefaults = (docId, imp) => {
  const refs = getImportChainRefs(imp);
  const existing = imp?.documents?.[docId]?.data || {};
  const suffix = String(imp?.id || "NEW").slice(-6);

  return {
    importerName: refs.importerName,
    iecNumber: refs.iecNumber,
    gstin: refs.gstin,
    chaName: refs.chaName,
    lcNumber: refs.lcNumber,
    invoiceNumber: refs.invoiceNumber,
    documentNumber: refs.transportDocNumber,
    vesselFlight: refs.vesselFlight,
    portLoading: refs.portOfLoading,
    portDischarge: refs.destinationPort,
    arrivalPort: refs.destinationPort,
    fromLocation: refs.destinationPort,
    containerNumber: refs.containerNumber,
    sealNumber: refs.sealNumber,
    packageCount: refs.numberOfPackages,
    grossWeight: refs.grossWeight,
    igmNumber: refs.igmNumber,
    igmDate: refs.igmDate,
    igmLineNumber: refs.igmLineNumber,
    billOfEntryNumber: refs.billOfEntryNumber,
    oocNumber: refs.oocNumber,
    deliveryOrderNumber: refs.deliveryOrderNumber,
    currency: refs.currency,
    letterNumber: docId === "I22" ? `DOA-${suffix}` : undefined,
    letterDate: docId === "I22" ? todayISO() : undefined,
    ...existing
  };
};

export default function Transportation({
  importItem,
  selectedImportId,
  onUpdateDocument,
  onPrevious,
  onNext
}) {
  const docs = useMemo(() => buildDocs(importItem), [importItem]);
  const [activeId, setActiveId] = useState(docs[0].id);
  const [formData, setFormData] = useState({});
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  useEffect(() => {
    if (!docs.some((d) => d.id === activeId)) {
      setActiveId(docs[0].id);
    }
  }, [docs, activeId]);

  const activeDoc = docs.find((d) => d.id === activeId) || docs[0];
  const record = importItem?.documents?.[activeDoc.id] || {};
  const isReceived = activeDoc.kind === "received";

  const oocReady = isOOCGranted(importItem);
  const doReady = isDeliveryOrderConfirmed(importItem);
  const refs = getImportChainRefs(importItem);

  useEffect(() => {
    setFormData(buildDefaults(activeDoc.id, importItem));
    setMessage("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedImportId, activeDoc.id]);

  const handleChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    setMessage("");
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onUpdateDocument?.(activeDoc.id, {
      status: "Uploaded",
      data: formData,
      fileName: file.name,
      fileSize: file.size,
      uploadedAt: new Date().toISOString()
    });
    setMessage(`${file.name} attached. Verify details and confirm.`);
    setMessageType("success");
    e.target.value = "";
  };

  const validate = () => {
    const missing = activeDoc.fields.filter(
      (f) => f.required && !String(formData[f.name] ?? "").trim()
    );
    if (missing.length) {
      setMessage(`Required: ${missing.map((f) => f.label).join(", ")}.`);
      setMessageType("error");
      return false;
    }

    if (activeDoc.id === "I23") {
      if (isSeaTransport(importItem) && formData.blSurrendered !== "Yes") {
        setMessage("Delivery Order requires original B/L to be surrendered first.");
        setMessageType("error");
        return false;
      }
      if (formData.chargesPaid !== "Yes") {
        setMessage("Delivery Order requires local charges to be paid first.");
        setMessageType("error");
        return false;
      }
    }

    if (activeDoc.id === "I24" && (!oocReady || !doReady)) {
      setMessage("CFS Gate Pass requires BOTH Out of Charge (on I19) and confirmed Delivery Order (I23).");
      setMessageType("error");
      return false;
    }

    if (activeDoc.id === "I25" && !String(refs.billOfEntryNumber || formData.billOfEntryNumber || "").trim()) {
      setMessage("E-way Bill requires the Bill of Entry number (I19).");
      setMessageType("error");
      return false;
    }

    return true;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const nextStatus = isReceived
      ? record.status === "Confirmed" ? "Confirmed" : "Uploaded"
      : activeDoc.kind === "typed"
        ? "Confirmed"
        : "Generated";
    onUpdateDocument?.(activeDoc.id, { status: nextStatus, data: formData });
    setMessage(`${activeDoc.title} saved as ${nextStatus}.`);
    setMessageType("success");
  };

  const handleConfirm = () => {
    if (!validate()) return;
    onUpdateDocument?.(activeDoc.id, {
      status: "Confirmed",
      data: formData,
      confirmedAt: new Date().toISOString()
    });
    setMessage(`${activeDoc.title} confirmed.`);
    setMessageType("success");
  };

  const completedDocs = docs.filter((d) => {
    const st = importItem?.documents?.[d.id]?.status;
    return st === "Generated" || st === "Confirmed";
  }).length;
  const ActiveIcon = activeDoc.icon;

  return (
    <div className="import-transport-page">
      <div className="import-transport-header">
        <div>
          <span className="import-transport-breadcrumb">IMPORT · {selectedImportId}</span>
          <h2>Arrival, Release &amp; Delivery</h2>
          <p>I15/I16 Transport Doc · I17 Arrival Notice · I18 IGM · I22–I25 DO, Gate Pass &amp; E-way Bill.</p>
        </div>
        <div className="import-transport-header-icon">
          <ActiveIcon size={22} />
        </div>
      </div>

      <div className="import-transport-progress">
        <div className="import-transport-progress-top">
          <span>Stage Progress</span>
          <strong>{completedDocs} / {docs.length}</strong>
        </div>
        <div className="import-transport-progress-track">
          <div
            className="import-transport-progress-fill"
            style={{ width: `${docs.length ? (completedDocs / docs.length) * 100 : 0}%` }}
          />
        </div>
      </div>

      <div className="import-transport-layout">
        <aside className="import-transport-sidebar">
          <p className="import-transport-sidebar-subtitle">DOCUMENTS</p>
          {docs.map((doc) => {
            const Icon = doc.icon;
            const st = importItem?.documents?.[doc.id]?.status;
            const done = st === "Generated" || st === "Confirmed";
            return (
              <button
                key={doc.id}
                type="button"
                className={`import-transport-nav-item ${activeDoc.id === doc.id ? "active" : ""}`}
                onClick={() => setActiveId(doc.id)}
              >
                <span className="import-transport-nav-icon">
                  <Icon size={17} />
                </span>
                <span className="import-transport-nav-text">
                  <small>{doc.id}</small>
                  <strong>{doc.title}</strong>
                </span>
                {done && <CheckCircle2 size={15} className="import-transport-saved-icon" />}
              </button>
            );
          })}
        </aside>

        <form className="import-transport-form-card" onSubmit={handleSave}>
          <div className="import-transport-form-heading">
            <div className="import-transport-form-icon">
              <ActiveIcon size={20} />
            </div>
            <div style={{ flex: 1 }}>
              <span className="import-transport-saved-label">
                {activeDoc.id} · {activeDoc.source} · {record.status || "Not Started"}
              </span>
              <h3>{activeDoc.title}</h3>
              <p>{activeDoc.subtitle}</p>
            </div>
            <button
              type="button"
              className="import-transport-secondary-btn"
              onClick={() => {
                setFormData(buildDefaults(activeDoc.id, importItem));
                setMessage("Autofilled from previous documents (B/L, Container, IGM, BE, OOC, DO).");
                setMessageType("success");
              }}
            >
              <RefreshCw size={15} /> Autofill
            </button>
          </div>

          {activeDoc.id === "I24" && (!oocReady || !doReady) && (
            <div style={{ padding: "10px 14px", marginBottom: 16, borderRadius: 8, background: "#fffbeb", border: "1px solid #f59e0b", color: "#92400e", fontSize: 13 }}>
              <AlertCircle size={15} style={{ verticalAlign: "middle", marginRight: 6 }} />
              Gate Pass blocked: Out of Charge = {oocReady ? "Granted" : "Pending"} · Delivery Order (I23) = {doReady ? "Confirmed" : "Pending"}.
            </div>
          )}

          {isReceived && (
            <div style={{ marginBottom: 18 }}>
              <label className="import-transport-secondary-btn" style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                <Upload size={15} /> {record.fileName ? `Replace (${record.fileName})` : "Attach Received File"}
                <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={handleFileUpload} hidden />
              </label>
            </div>
          )}

          <div className="import-transport-fields">
            {activeDoc.fields.map((field) => (
              <div key={field.name} className={`import-transport-field ${field.type === "textarea" ? "full-width" : ""}`}>
                <label>
                  {field.label}
                  {field.required && " *"}
                </label>
                {field.type === "select" ? (
                  <select
                    value={formData[field.name] || ""}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                  >
                    <option value="">Select {field.label}</option>
                    {withCurrentOption(field.options, formData[field.name]).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : isSensitiveField(field.name) ? (
                  <SensitiveInput
                    fieldName={field.name}
                    value={formData[field.name] ?? ""}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    required={field.required}
                  />
                ) : (
                  <input
                    type={field.type || "text"}
                    min={field.type === "number" ? "0" : undefined}
                    step={field.type === "number" ? "any" : undefined}
                    value={formData[field.name] ?? ""}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    placeholder={`Enter ${field.label.toLowerCase()}`}
                  />
                )}
              </div>
            ))}
          </div>

          {message && (
            <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 6, color: messageType === "error" ? "#dc2626" : "#047857", fontSize: 13 }}>
              {messageType === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
              {message}
            </div>
          )}

          <div className="import-transport-form-actions">
            <button type="submit" className="import-transport-save-btn">
              <Save size={15} /> {isReceived ? "Save Review" : activeDoc.kind === "typed" ? "Save IGM Details" : `Save ${activeDoc.id}`}
            </button>
            {isReceived && (
              <button type="button" className="import-transport-save-btn" onClick={handleConfirm}>
                <CheckCircle2 size={15} /> Confirm {activeDoc.id}
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="import-transport-bottom-navigation">
        <button type="button" className="import-transport-secondary-btn" onClick={onPrevious}>
          <ArrowLeft size={16} /> Previous: Payment &amp; Supplier Docs
        </button>
        <button type="button" className="import-transport-next-btn" onClick={onNext}>
          Next: Customs Clearance <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
