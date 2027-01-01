import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Receipt,
  ShieldCheck,
  Save,
  CheckCircle2,
  Upload,
  RefreshCw,
  AlertCircle
} from "lucide-react";

import "./CustomsClearance.css";
import SensitiveInput from "../common/SensitiveInput";
import { isSensitiveField } from "../../utils/maskSensitive";
import {
  CURRENCIES,
  COUNTRIES,
  PORTS,
  withCurrentOption,
  todayISO,
  isIGMRecorded,
  getImportChainRefs
} from "./importConstants";

const ALL_DOCS = [
  {
    id: "I19",
    title: "Bill of Entry",
    source: "Filed by CHA on ICEGATE",
    subtitle: "Requires IGM number from Arrival Notice (I17/I18). Out of Charge is a status recorded here.",
    icon: FileText,
    fields: [
      { name: "billOfEntryNumber", label: "Bill of Entry Number", required: true },
      { name: "filingDate", label: "Filing Date", type: "date", required: true },
      { name: "beType", label: "Bill of Entry Type", type: "select", options: ["Home Consumption", "Warehousing", "Ex-Bond"], required: true },
      { name: "importerName", label: "Importer Name", required: true },
      { name: "iecNumber", label: "IEC Number (I01)", required: true },
      { name: "gstin", label: "GSTIN (I02)", required: true },
      { name: "chaName", label: "CHA Name (I03)" },
      { name: "chaLicenseNumber", label: "CHA Licence Number" },
      { name: "portCode", label: "Customs Port", type: "select", options: PORTS, required: true },
      { name: "countryOfOrigin", label: "Country of Origin", type: "select", options: COUNTRIES },
      { name: "cooNumber", label: "Certificate of Origin No. (I13)" },
      { name: "invoiceNumber", label: "Supplier Invoice No. (I11)" },
      { name: "transportDocNumber", label: "B/L or AWB No. (I15/I16)" },
      { name: "containerNumber", label: "Container Number" },
      { name: "igmNumber", label: "IGM Number (I17/I18)", required: true },
      { name: "igmDate", label: "IGM Date", type: "date", required: true },
      { name: "igmLineNumber", label: "IGM Line Number" },
      { name: "hsCode", label: "HS Code", required: true },
      { name: "currency", label: "Invoice Currency", type: "select", options: CURRENCIES },
      { name: "invoiceValue", label: "Invoice Value", type: "number" },
      { name: "customsExchangeRate", label: "Customs Notified Exchange Rate (INR)", type: "number", required: true },
      { name: "assessableValueINR", label: "Assessable Value (INR)", type: "number" },
      { name: "assessmentStatus", label: "Assessment Status", type: "select", options: ["Pending", "Assessed", "Query Raised"] },
      { name: "outOfChargeStatus", label: "Out of Charge Status", type: "select", options: ["Pending", "Granted"] },
      { name: "outOfChargeNumber", label: "Out of Charge Number" },
      { name: "outOfChargeDate", label: "Out of Charge Date", type: "date" }
    ]
  },
  {
    id: "I20",
    title: "Customs Duty e-Payment Receipt",
    source: "ICEGATE / Bank",
    subtitle: "Paid after Bill of Entry assessment. IGST paid can be claimed as GST credit.",
    icon: Receipt,
    fields: [
      { name: "challanNumber", label: "Challan / Payment Ref Number", required: true },
      { name: "paymentDate", label: "Payment Date", type: "date", required: true },
      { name: "billOfEntryNumber", label: "Bill of Entry Number (I19)", required: true },
      { name: "importerName", label: "Importer Name", required: true },
      { name: "basicCustomsDuty", label: "Basic Customs Duty (INR)", type: "number" },
      { name: "socialWelfareSurcharge", label: "Social Welfare Surcharge (INR)", type: "number" },
      { name: "igst", label: "IGST (INR — GST Credit)", type: "number" },
      { name: "totalDuty", label: "Total Duty Paid (INR)", type: "number", required: true },
      { name: "bankName", label: "Bank Name" },
      { name: "transactionId", label: "Bank Transaction ID" }
    ]
  },
  {
    id: "I21",
    title: "Ex-Bond Clearance Copy",
    source: "Customs Broker / Customs",
    subtitle: "Used when goods were stored in a bonded warehouse and are now being cleared.",
    icon: ShieldCheck,
    fields: [
      { name: "billOfEntryNumber", label: "Ex-Bond BE Number", required: true },
      { name: "bondNumber", label: "Warehouse Bond Number", required: true },
      { name: "outOfChargeNumber", label: "Out of Charge Number", required: true },
      { name: "outOfChargeDate", label: "Out of Charge Date", type: "date", required: true },
      { name: "remarks", label: "Remarks", type: "textarea" }
    ]
  }
];

const buildDefaults = (docId, imp) => {
  const refs = getImportChainRefs(imp);
  const existing = imp?.documents?.[docId]?.data || {};
  return {
    importerName: refs.importerName,
    iecNumber: refs.iecNumber,
    gstin: refs.gstin,
    chaName: refs.chaName,
    chaLicenseNumber: refs.chaLicenseNumber,
    portCode: refs.destinationPort,
    countryOfOrigin: refs.supplierCountry,
    cooNumber: refs.cooNumber,
    invoiceNumber: refs.invoiceNumber,
    invoiceValue: refs.invoiceValue,
    currency: refs.currency,
    transportDocNumber: refs.transportDocNumber,
    containerNumber: refs.containerNumber,
    igmNumber: refs.igmNumber,
    igmDate: refs.igmDate,
    igmLineNumber: refs.igmLineNumber,
    billOfEntryNumber: refs.billOfEntryNumber,
    outOfChargeNumber: refs.oocNumber,
    outOfChargeDate: refs.oocDate,
    bankName: refs.bankName,
    beType: refs.beType || "Home Consumption",
    ...existing
  };
};

export default function CustomsClearance({
  importItem,
  selectedImportId,
  onUpdateDocument,
  onPrevious,
  onNext
}) {
  const beType = buildDefaults("I19", importItem).beType;
  const docs = useMemo(
    () => ALL_DOCS.filter((d) => d.id !== "I21" || beType === "Ex-Bond"),
    [beType]
  );

  const [activeId, setActiveId] = useState("I19");
  const [formData, setFormData] = useState({});
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  useEffect(() => {
    if (!docs.some((d) => d.id === activeId)) {
      setActiveId("I19");
    }
  }, [docs, activeId]);

  const activeDoc = docs.find((d) => d.id === activeId) || docs[0];
  const record = importItem?.documents?.[activeDoc.id] || {};
  const igmReady = isIGMRecorded(importItem);

  useEffect(() => {
    setFormData(buildDefaults(activeDoc.id, importItem));
    setMessage("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedImportId, activeDoc.id]);

  const handleChange = (name, value) => {
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (
        activeDoc.id === "I20" &&
        ["basicCustomsDuty", "socialWelfareSurcharge", "igst"].includes(name)
      ) {
        next.totalDuty = (
          Number(next.basicCustomsDuty || 0) +
          Number(next.socialWelfareSurcharge || 0) +
          Number(next.igst || 0)
        ).toFixed(2);
      }
      return next;
    });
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
    if (activeDoc.id === "I19" && !igmReady && !formData.igmNumber) {
      setMessage("Record the IGM number and date in Arrival Notice (I17) or IGM (I18) first.");
      setMessageType("error");
      return false;
    }

    const missing = activeDoc.fields.filter(
      (f) => f.required && !String(formData[f.name] ?? "").trim()
    );
    if (missing.length) {
      setMessage(`Required: ${missing.map((f) => f.label).join(", ")}.`);
      setMessageType("error");
      return false;
    }

    if (
      activeDoc.id === "I19" &&
      formData.outOfChargeStatus === "Granted" &&
      (!formData.outOfChargeNumber || !formData.outOfChargeDate)
    ) {
      setMessage("Enter both Out of Charge number and date when status is Granted.");
      setMessageType("error");
      return false;
    }

    if (activeDoc.id === "I20" && formData.paymentDate && formData.paymentDate > todayISO()) {
      setMessage("Duty payment date cannot be in the future.");
      setMessageType("error");
      return false;
    }

    return true;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onUpdateDocument?.(activeDoc.id, {
      status: record.status === "Confirmed" ? "Confirmed" : "Uploaded",
      data: formData
    });
    setMessage(`${activeDoc.title} saved.`);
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

  const completedDocs = docs.filter(
    (d) => importItem?.documents?.[d.id]?.status === "Confirmed"
  ).length;
  const ActiveIcon = activeDoc.icon;

  return (
    <div className="import-customs-page">
      <div className="import-customs-header">
        <div className="import-customs-heading">
          <div>
            <span className="import-customs-eyebrow">IMPORT · {selectedImportId}</span>
            <h1>Customs Clearance</h1>
            <p>I19 Bill of Entry (with Out of Charge status) · I20 Duty Receipt · I21 Ex-Bond (if applicable).</p>
          </div>
          <div className="import-customs-progress-info">
            <strong>{completedDocs} / {docs.length}</strong>
            <div className="import-customs-progress-track">
              <span style={{ width: `${docs.length ? (completedDocs / docs.length) * 100 : 0}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="import-customs-layout">
        <aside className="import-customs-sidebar">
          {docs.map((doc) => {
            const Icon = doc.icon;
            const done = importItem?.documents?.[doc.id]?.status === "Confirmed";
            return (
              <button
                key={doc.id}
                type="button"
                className={`import-customs-tab ${activeDoc.id === doc.id ? "active" : ""}`}
                onClick={() => setActiveId(doc.id)}
              >
                <span className="import-customs-tab-icon">
                  <Icon size={17} />
                </span>
                <span className="import-customs-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.title}</strong>
                </span>
                {done && <CheckCircle2 size={15} className="import-customs-tab-check" />}
              </button>
            );
          })}
        </aside>

        <form className="import-customs-form-card" onSubmit={handleSave}>
          <div className="import-customs-form-heading">
            <div className="import-customs-heading-icon">
              <ActiveIcon size={20} />
            </div>
            <div style={{ flex: 1 }}>
              <span className="import-customs-document-id">
                {activeDoc.id} · RECEIVED ({activeDoc.source}) · {record.status || "Not Started"}
              </span>
              <h2>{activeDoc.title}</h2>
              <p>{activeDoc.subtitle}</p>
            </div>
            <button
              type="button"
              className="import-customs-nav-btn"
              onClick={() => {
                setFormData(buildDefaults(activeDoc.id, importItem));
                setMessage("Autofilled from Company Setup, Invoice, CoO, B/L & IGM.");
                setMessageType("success");
              }}
            >
              <RefreshCw size={15} /> Autofill
            </button>
          </div>

          {activeDoc.id === "I19" && !igmReady && (
            <div style={{ padding: "10px 14px", marginBottom: 16, borderRadius: 8, background: "#fffbeb", border: "1px solid #f59e0b", color: "#92400e", fontSize: 13 }}>
              <AlertCircle size={15} style={{ verticalAlign: "middle", marginRight: 6 }} />
              IGM number and date are missing. Record Arrival Notice (I17) or IGM (I18) first.
            </div>
          )}

          <div style={{ marginBottom: 18 }}>
            <label className="import-customs-nav-btn" style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <Upload size={15} /> {record.fileName ? `Replace (${record.fileName})` : "Attach Received File"}
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={handleFileUpload} hidden />
            </label>
          </div>

          <div className="import-customs-fields">
            {activeDoc.fields.map((field) => (
              <div key={field.name} className={`import-customs-field ${field.type === "textarea" ? "full-width" : ""}`}>
                <label>
                  {field.label}
                  {field.required && <span className="import-customs-required"> *</span>}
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
                ) : field.type === "textarea" ? (
                  <textarea
                    rows={3}
                    value={formData[field.name] || ""}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    placeholder={`Enter ${field.label.toLowerCase()}`}
                  />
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
            <div className="import-customs-success" style={{ color: messageType === "error" ? "#dc2626" : "#047857" }}>
              {messageType === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
              {message}
            </div>
          )}

          <div className="import-customs-form-actions">
            <button type="submit" className="import-customs-save">
              <Save size={15} /> Save Review
            </button>
            <button type="button" className="import-customs-save" onClick={handleConfirm}>
              <CheckCircle2 size={15} /> Confirm {activeDoc.id}
            </button>
          </div>
        </form>
      </div>

      <div className="import-customs-footer">
        <button type="button" className="import-customs-nav-btn" onClick={onPrevious}>
          <ArrowLeft size={16} /> Previous: Arrival, Release &amp; Delivery
        </button>
        <button type="button" className="import-customs-nav-btn next" onClick={onNext}>
          Next: Payment &amp; Closing <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
