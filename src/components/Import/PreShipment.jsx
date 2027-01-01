import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Landmark,
  Receipt,
  Package,
  Globe,
  ShieldCheck,
  Send,
  Save,
  CheckCircle2,
  Upload,
  RefreshCw,
  AlertCircle
} from "lucide-react";

import "./PreShipment.css";
import SensitiveInput from "../common/SensitiveInput";
import { isSensitiveField } from "../../utils/maskSensitive";
import {
  CURRENCIES,
  COUNTRIES,
  INCOTERMS,
  UNITS,
  withCurrentOption,
  todayISO,
  isLetterOfCredit,
  isRemittanceRequired,
  isInsuranceBySupplier,
  getImportChainRefs
} from "./importConstants";

const ALL_DOCS = [
  {
    id: "I08",
    title: "Remittance Request",
    kind: "created",
    source: "Importer to Bank",
    subtitle: "Bank instruction to wire advance or post-shipment payment.",
    icon: Send,
    fields: [
      { name: "requestNumber", label: "Request Reference", required: true },
      { name: "requestDate", label: "Request Date", type: "date", required: true },
      { name: "importerName", label: "Importer Name", required: true },
      { name: "iecNumber", label: "IEC Number", required: true },
      { name: "adCode", label: "AD Code" },
      { name: "bankName", label: "Bank Name", required: true },
      { name: "supplierName", label: "Beneficiary / Supplier", required: true },
      { name: "poNumber", label: "PO Number (I05)" },
      { name: "proformaNumber", label: "Proforma Number (I06)" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true },
      { name: "amount", label: "Remittance Amount", type: "number", required: true },
      { name: "purpose", label: "Purpose", type: "select", options: ["Advance Payment", "Balance Payment", "After Shipment Payment"], required: true }
    ]
  },
  {
    id: "I09",
    title: "LC Application",
    kind: "created",
    source: "Importer to Bank",
    subtitle: "Application to your bank to open a Letter of Credit (LC payments only).",
    icon: Landmark,
    fields: [
      { name: "applicationNumber", label: "Application Number", required: true },
      { name: "applicationDate", label: "Application Date", type: "date", required: true },
      { name: "importerName", label: "Applicant / Importer", required: true },
      { name: "iecNumber", label: "IEC Number", required: true },
      { name: "bankName", label: "Opening Bank", required: true },
      { name: "supplierName", label: "Beneficiary / Supplier", required: true },
      { name: "poNumber", label: "PO Number (I05)" },
      { name: "proformaNumber", label: "Proforma Number (I06)" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true },
      { name: "lcAmount", label: "LC Amount", type: "number", required: true },
      { name: "latestShipmentDate", label: "Latest Shipment Date", type: "date", required: true },
      { name: "expiryDate", label: "LC Expiry Date", type: "date", required: true },
      { name: "requiredDocs", label: "Documents Required Under LC", type: "textarea" }
    ]
  },
  {
    id: "I10",
    title: "Letter of Credit (MT700)",
    kind: "received",
    source: "Importer's Bank",
    subtitle: "SWIFT MT700 copy issued by bank (reused on Invoice, B/L & Bank Advice).",
    icon: Landmark,
    fields: [
      { name: "lcNumber", label: "LC Number", required: true },
      { name: "lcDate", label: "LC Issue Date", type: "date", required: true },
      { name: "issuingBank", label: "Issuing Bank", required: true },
      { name: "supplierName", label: "Beneficiary / Supplier", required: true },
      { name: "poNumber", label: "PO Number (I05)" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true },
      { name: "lcAmount", label: "LC Amount", type: "number", required: true },
      { name: "latestShipmentDate", label: "Latest Shipment Date", type: "date", required: true },
      { name: "expiryDate", label: "Expiry Date", type: "date", required: true },
      { name: "paymentType", label: "Payment Type", type: "select", options: ["At Sight", "Usance", "Deferred"] }
    ]
  },
  {
    id: "I11",
    title: "Commercial Invoice",
    kind: "received",
    source: "Overseas Supplier",
    subtitle: "Final supplier bill used for customs duty and closing payment.",
    icon: Receipt,
    fields: [
      { name: "invoiceNumber", label: "Invoice Number", required: true },
      { name: "invoiceDate", label: "Invoice Date", type: "date", required: true },
      { name: "poNumber", label: "PO Number (I05)" },
      { name: "lcNumber", label: "LC Number (I10)" },
      { name: "supplierName", label: "Supplier Name", required: true },
      { name: "importerName", label: "Importer Name", required: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "hsCode", label: "HS Code", required: true },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit", type: "select", options: UNITS },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true },
      { name: "totalValue", label: "Total Invoice Value", type: "number", required: true },
      { name: "freightCharges", label: "Freight Charges", type: "number" },
      { name: "insuranceCharges", label: "Insurance Charges", type: "number" },
      { name: "deliveryTerms", label: "Incoterms", type: "select", options: INCOTERMS }
    ]
  },
  {
    id: "I12",
    title: "Packing List",
    kind: "received",
    source: "Overseas Supplier",
    subtitle: "Cartons, weights and container info (no prices).",
    icon: Package,
    fields: [
      { name: "packingListNumber", label: "Packing List Number", required: true },
      { name: "packingDate", label: "Packing Date", type: "date", required: true },
      { name: "invoiceNumber", label: "Invoice Number (I11)" },
      { name: "supplierName", label: "Supplier Name", required: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "numberOfPackages", label: "Number of Packages", type: "number", required: true },
      { name: "packageType", label: "Package Type", type: "select", options: ["Cartons", "Wooden Boxes", "Pallets", "Bags", "Drums", "Crates", "Other"] },
      { name: "netWeight", label: "Net Weight (kg)", type: "number" },
      { name: "grossWeight", label: "Gross Weight (kg)", type: "number" },
      { name: "totalVolume", label: "Volume (CBM)", type: "number" },
      { name: "containerNumber", label: "Container Number" },
      { name: "marksNumbers", label: "Shipping Marks", type: "textarea" }
    ]
  },
  {
    id: "I13",
    title: "Certificate of Origin",
    kind: "received",
    source: "Chamber / Authority",
    subtitle: "Preferential CoO for lower import duty under trade agreements.",
    icon: Globe,
    fields: [
      { name: "certificateNumber", label: "Certificate Number", required: true },
      { name: "issueDate", label: "Issue Date", type: "date", required: true },
      { name: "issuingAuthority", label: "Issuing Authority", required: true },
      { name: "countryOfOrigin", label: "Country of Origin", type: "select", options: COUNTRIES, required: true },
      { name: "invoiceNumber", label: "Invoice Number (I11)" },
      { name: "hsCode", label: "HS Code" },
      { name: "originCriteria", label: "Origin Criteria / FTA" }
    ]
  },
  {
    id: "I14",
    title: "Marine Cargo Insurance",
    kind: "received",
    source: "Insurance Company",
    subtitle: "Supplier arranges on CIF; importer buys on FOB or similar.",
    icon: ShieldCheck,
    fields: [
      { name: "policyNumber", label: "Policy Number", required: true },
      { name: "issueDate", label: "Issue Date", type: "date", required: true },
      { name: "insuranceCompany", label: "Insurance Company", required: true },
      { name: "insuredName", label: "Insured Party", required: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES },
      { name: "insuredValue", label: "Insured Value", type: "number", required: true },
      { name: "coverageType", label: "Coverage Type", type: "select", options: ["Institute Cargo Clauses A", "Institute Cargo Clauses B", "Institute Cargo Clauses C", "All Risks", "Other"] }
    ]
  }
];

const buildDefaults = (docId, imp) => {
  const refs = getImportChainRefs(imp);
  const existing = imp?.documents?.[docId]?.data || {};
  const suffix = String(imp?.id || "NEW").slice(-6);

  return {
    requestNumber: docId === "I08" ? `REM-${suffix}` : undefined,
    requestDate: docId === "I08" ? todayISO() : undefined,
    applicationNumber: docId === "I09" ? `LCAPP-${suffix}` : undefined,
    applicationDate: docId === "I09" ? todayISO() : undefined,
    importerName: refs.importerName,
    insuredName: refs.importerName,
    iecNumber: refs.iecNumber,
    adCode: refs.adCode,
    bankName: refs.bankName,
    issuingBank: refs.bankName,
    supplierName: refs.supplierName,
    countryOfOrigin: refs.supplierCountry,
    poNumber: refs.poNumber,
    proformaNumber: refs.proformaNumber,
    lcNumber: refs.lcNumber,
    invoiceNumber: refs.invoiceNumber,
    productName: refs.productName,
    quantity: refs.quantity,
    unit: refs.unit,
    currency: refs.currency,
    amount: refs.invoiceValue || imp?.value || "",
    lcAmount: refs.invoiceValue || imp?.value || "",
    totalValue: refs.invoiceValue || imp?.value || "",
    insuredValue: refs.invoiceValue || imp?.value || "",
    deliveryTerms: refs.incoterm,
    containerNumber: refs.containerNumber,
    ...existing
  };
};

export default function PreShipment({
  importItem,
  selectedImportId,
  onUpdateDocument,
  onPrevious,
  onNext
}) {
  const visibleDocs = useMemo(() => {
    const hasLC = isLetterOfCredit(importItem);
    const needsRemit = isRemittanceRequired(importItem);
    return ALL_DOCS.filter((doc) => {
      if (doc.id === "I08" && !needsRemit) return false;
      if ((doc.id === "I09" || doc.id === "I10") && !hasLC) return false;
      if (doc.id === "I13" && !importItem?.preferentialCoo) return false;
      if (
        doc.id === "I14" &&
        !(importItem?.insurance || isInsuranceBySupplier(importItem?.incoterm))
      ) return false;
      return true;
    });
  }, [importItem]);

  const [activeId, setActiveId] = useState(visibleDocs[0]?.id || "I11");
  const [formData, setFormData] = useState({});
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  useEffect(() => {
    if (!visibleDocs.some((d) => d.id === activeId)) {
      setActiveId(visibleDocs[0]?.id || "I11");
    }
  }, [visibleDocs, activeId]);

  const activeDoc = visibleDocs.find((d) => d.id === activeId) || visibleDocs[0];
  const record = importItem?.documents?.[activeDoc?.id] || {};
  const isReceived = activeDoc?.kind === "received";

  useEffect(() => {
    if (!activeDoc) return;
    setFormData(buildDefaults(activeDoc.id, importItem));
    setMessage("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedImportId, activeDoc?.id]);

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
    setMessage(`${file.name} attached. Review fields and confirm.`);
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
    if (
      activeDoc.id === "I10" &&
      formData.expiryDate &&
      formData.latestShipmentDate &&
      formData.expiryDate < formData.latestShipmentDate
    ) {
      setMessage("LC expiry date cannot be earlier than latest shipment date.");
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

  const completedDocs = visibleDocs.filter((d) => {
    const st = importItem?.documents?.[d.id]?.status;
    return st === "Generated" || st === "Confirmed";
  }).length;
  const ActiveIcon = activeDoc.icon;

  return (
    <div className="import-pre-page">
      <div className="import-pre-header">
        <div className="import-pre-heading">
          <div>
            <span className="import-pre-eyebrow">IMPORT · {selectedImportId}</span>
            <h1>Payment &amp; Supplier Shipping Docs</h1>
            <p>I08–I10 Bank arrangements · I11–I14 Supplier documents.</p>
          </div>
          <div className="import-pre-progress-info">
            <strong>{completedDocs} / {visibleDocs.length}</strong>
            <div className="import-pre-progress-track">
              <span style={{ width: `${visibleDocs.length ? (completedDocs / visibleDocs.length) * 100 : 0}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="import-pre-layout">
        <aside className="import-pre-sidebar">
          {visibleDocs.map((doc) => {
            const Icon = doc.icon;
            const st = importItem?.documents?.[doc.id]?.status;
            const done = st === "Generated" || st === "Confirmed";
            return (
              <button
                key={doc.id}
                type="button"
                className={`import-pre-tab ${activeDoc?.id === doc.id ? "active" : ""}`}
                onClick={() => setActiveId(doc.id)}
              >
                <span className="import-pre-tab-icon">
                  <Icon size={17} />
                </span>
                <span className="import-pre-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.title}</strong>
                </span>
                {done && <CheckCircle2 size={15} className="import-pre-tab-check" />}
              </button>
            );
          })}
        </aside>

        <form className="import-pre-form-card" onSubmit={handleSave}>
          <div className="import-pre-form-heading">
            <div className="import-pre-heading-icon">
              <ActiveIcon size={20} />
            </div>
            <div style={{ flex: 1 }}>
              <span className="import-pre-document-id">
                {activeDoc.id} · {isReceived ? `RECEIVED (${activeDoc.source})` : "CREATED BY IMPORTER"} · {record.status || "Not Started"}
              </span>
              <h2>{activeDoc.title}</h2>
              <p>{activeDoc.subtitle}</p>
            </div>
            <button
              type="button"
              className="import-pre-nav-btn"
              onClick={() => {
                setFormData(buildDefaults(activeDoc.id, importItem));
                setMessage("Autofilled from Company Setup and previous documents.");
                setMessageType("success");
              }}
            >
              <RefreshCw size={15} /> Autofill
            </button>
          </div>

          {isReceived && (
            <div style={{ marginBottom: 18 }}>
              <label className="import-pre-nav-btn" style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                <Upload size={15} /> {record.fileName ? `Replace (${record.fileName})` : "Attach Received File"}
                <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={handleFileUpload} hidden />
              </label>
            </div>
          )}

          <div className="import-pre-fields">
            {activeDoc.fields.map((field) => (
              <div key={field.name} className={`import-pre-field ${field.type === "textarea" ? "full-width" : ""}`}>
                <label>
                  {field.label}
                  {field.required && <span className="import-pre-required"> *</span>}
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
            <div className="import-pre-success" style={{ color: messageType === "error" ? "#dc2626" : "#047857" }}>
              {messageType === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
              {message}
            </div>
          )}

          <div className="import-pre-form-actions">
            <button type="submit" className="import-pre-save">
              <Save size={15} /> {isReceived ? "Save Review" : `Generate ${activeDoc.id}`}
            </button>
            {isReceived && (
              <button type="button" className="import-pre-save" onClick={handleConfirm}>
                <CheckCircle2 size={15} /> Confirm {activeDoc.id}
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="import-pre-footer">
        <button type="button" className="import-pre-nav-btn" onClick={onPrevious}>
          <ArrowLeft size={16} /> Previous: Orders &amp; Contracts
        </button>
        <button type="button" className="import-pre-nav-btn next" onClick={onNext}>
          Next: Arrival, Release &amp; Delivery <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
