import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  ShoppingCart,
  Receipt,
  FileCheck,
  Save,
  CheckCircle2,
  Upload,
  RefreshCw,
  AlertCircle
} from "lucide-react";

import "./OrdersContracts.css";
import SensitiveInput from "../common/SensitiveInput";
import { isSensitiveField } from "../../utils/maskSensitive";
import {
  CURRENCIES,
  COUNTRIES,
  PORTS,
  INCOTERMS,
  PAYMENT_OPTIONS,
  UNITS,
  withCurrentOption,
  todayISO,
  getImportChainRefs,
  isSeaOnlyIncoterm,
  getIncotermCode
} from "./importConstants";

const DOCS = [
  {
    id: "I04",
    title: "Quotation (Optional)",
    kind: "received",
    source: "Overseas Supplier",
    subtitle: "Supplier's price offer (optional, not binding until accepted).",
    icon: FileText,
    fields: [
      { name: "quotationNumber", label: "Quotation Number", required: true },
      { name: "quotationDate", label: "Quotation Date", type: "date", required: true },
      { name: "validityDate", label: "Valid Until", type: "date" },
      { name: "supplierName", label: "Supplier Name", required: true },
      { name: "supplierCountry", label: "Supplier Country", type: "select", options: COUNTRIES },
      { name: "supplierEmail", label: "Supplier Email", type: "email" },
      { name: "productName", label: "Product Name", required: true },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit", type: "select", options: UNITS },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true },
      { name: "totalAmount", label: "Total Amount", type: "number", required: true },
      { name: "paymentTerms", label: "Payment Terms", type: "select", options: PAYMENT_OPTIONS },
      { name: "deliveryTerms", label: "Incoterms", type: "select", options: INCOTERMS },
      { name: "remarks", label: "Remarks", type: "textarea" }
    ]
  },
  {
    id: "I05",
    title: "Purchase Order",
    kind: "created",
    source: "Importer",
    subtitle: "Your formal order to the overseas supplier.",
    icon: ShoppingCart,
    fields: [
      { name: "poNumber", label: "Purchase Order Number", required: true },
      { name: "poDate", label: "PO Date", type: "date", required: true },
      { name: "importerName", label: "Importer Name", required: true },
      { name: "iecNumber", label: "IEC Number" },
      { name: "supplierName", label: "Supplier Name", required: true },
      { name: "supplierCountry", label: "Supplier Country", type: "select", options: COUNTRIES, required: true },
      { name: "supplierEmail", label: "Supplier Email", type: "email" },
      { name: "productName", label: "Product Name", required: true },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit", type: "select", options: UNITS },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true },
      { name: "totalAmount", label: "Total Order Value", type: "number", required: true },
      { name: "shipByDate", label: "Required Ship-By Date", type: "date", required: true },
      { name: "portOfLoading", label: "Port of Loading", type: "select", options: PORTS },
      { name: "destinationPort", label: "Destination Port", type: "select", options: PORTS, required: true },
      { name: "paymentTerms", label: "Payment Terms", type: "select", options: PAYMENT_OPTIONS, required: true },
      { name: "deliveryTerms", label: "Incoterms", type: "select", options: INCOTERMS, required: true },
      { name: "remarks", label: "Additional Remarks", type: "textarea" }
    ]
  },
  {
    id: "I06",
    title: "Proforma Invoice",
    kind: "received",
    source: "Overseas Supplier",
    subtitle: "Draft invoice confirming price and terms (needed for advance or LC).",
    icon: Receipt,
    fields: [
      { name: "invoiceNumber", label: "Proforma Invoice Number", required: true },
      { name: "invoiceDate", label: "Invoice Date", type: "date", required: true },
      { name: "poNumber", label: "Purchase Order Number (I05)" },
      { name: "supplierName", label: "Supplier Name", required: true },
      { name: "importerName", label: "Importer Name", required: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "hsCode", label: "HS Code" },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit", type: "select", options: UNITS },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true },
      { name: "totalAmount", label: "Total Invoice Amount", type: "number", required: true },
      { name: "shippingCharges", label: "Shipping Charges", type: "number" },
      { name: "insuranceCharges", label: "Insurance Charges", type: "number" },
      { name: "portOfLoading", label: "Port of Loading", type: "select", options: PORTS },
      { name: "destinationPort", label: "Destination Port", type: "select", options: PORTS },
      { name: "paymentTerms", label: "Payment Terms", type: "select", options: PAYMENT_OPTIONS },
      { name: "deliveryTerms", label: "Incoterms", type: "select", options: INCOTERMS }
    ]
  },
  {
    id: "I07",
    title: "Import Purchase Contract (Optional)",
    kind: "received",
    source: "Signed by Supplier & Importer",
    subtitle: "Signed agreement (for small orders, PO + Proforma cover this).",
    icon: FileCheck,
    fields: [
      { name: "contractNumber", label: "Contract Number", required: true },
      { name: "contractDate", label: "Contract Date", type: "date", required: true },
      { name: "poNumber", label: "Purchase Order Number (I05)" },
      { name: "supplierName", label: "Seller / Supplier Name", required: true },
      { name: "importerName", label: "Buyer / Importer Name", required: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "hsCode", label: "HS Code" },
      { name: "quantity", label: "Contract Quantity", type: "number" },
      { name: "unit", label: "Unit", type: "select", options: UNITS },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES },
      { name: "totalValue", label: "Total Contract Value", type: "number" },
      { name: "paymentTerms", label: "Payment Terms", type: "select", options: PAYMENT_OPTIONS },
      { name: "deliveryTerms", label: "Incoterms", type: "select", options: INCOTERMS },
      { name: "additionalTerms", label: "Terms & Conditions", type: "textarea" }
    ]
  }
];

const buildDefaults = (docId, imp) => {
  const refs = getImportChainRefs(imp);
  const existing = imp?.documents?.[docId]?.data || {};
  const suffix = String(imp?.id || "NEW").slice(-6);

  const common = {
    importerName: refs.importerName,
    iecNumber: refs.iecNumber,
    supplierName: refs.supplierName,
    supplierCountry: refs.supplierCountry,
    supplierEmail: refs.supplierEmail,
    productName: refs.productName,
    quantity: refs.quantity,
    unit: refs.unit,
    currency: refs.currency,
    paymentTerms: imp?.payment || "",
    deliveryTerms: refs.incoterm,
    portOfLoading: refs.portOfLoading,
    destinationPort: refs.destinationPort,
    poNumber: refs.poNumber
  };

  if (docId === "I05") {
    return {
      ...common,
      poNumber: `PO-${suffix}`,
      poDate: todayISO(),
      totalAmount: imp?.value || "",
      shipByDate: imp?.date || "",
      ...existing
    };
  }
  if (docId === "I04") {
    return { ...common, totalAmount: imp?.value || "", ...existing };
  }
  if (docId === "I06") {
    return { ...common, totalAmount: refs.invoiceValue || imp?.value || "", ...existing };
  }
  return { ...common, totalValue: refs.invoiceValue || imp?.value || "", ...existing };
};

export default function OrdersContracts({
  importItem,
  selectedImportId,
  onUpdateDocument,
  onBack,
  onPrevious,
  onNext
}) {
  const [activeId, setActiveId] = useState("I05");
  const [formData, setFormData] = useState({});
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const activeDoc = DOCS.find((d) => d.id === activeId) || DOCS[0];
  const record = importItem?.documents?.[activeId] || {};
  const status = record.status || "Not Started";
  const isReceived = activeDoc.kind === "received";

  useEffect(() => {
    setFormData(buildDefaults(activeId, importItem));
    setMessage("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedImportId, activeId]);

  const handleChange = (name, value) => {
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "quantity" || name === "unitPrice") {
        const qty = Number(next.quantity || 0);
        const price = Number(next.unitPrice || 0);
        if (qty > 0 && price > 0) {
          const calc = (qty * price).toFixed(2);
          if ("totalAmount" in next) next.totalAmount = calc;
          if ("totalValue" in next) next.totalValue = calc;
        }
      }
      return next;
    });
    setMessage("");
  };

  const handleAutofill = () => {
    setFormData(buildDefaults(activeId, importItem));
    setMessage("Autofilled from Company Setup, Import record, and previous documents.");
    setMessageType("success");
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onUpdateDocument?.(activeId, {
      status: "Uploaded",
      data: formData,
      fileName: file.name,
      fileSize: file.size,
      uploadedAt: new Date().toISOString()
    });
    setMessage(`${file.name} attached. Review the fields below and confirm.`);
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
      String(importItem?.transport || "").toLowerCase().includes("air") &&
      isSeaOnlyIncoterm(formData.deliveryTerms)
    ) {
      setMessage(
        `${getIncotermCode(formData.deliveryTerms)} is only valid for Sea & Inland Waterways. Use EXW, FCA, CPT, CIP, DAP, DPU, or DDP for Air.`
      );
      setMessageType("error");
      return false;
    }
    return true;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const nextStatus = isReceived ? (record.status === "Confirmed" ? "Confirmed" : "Uploaded") : "Generated";
    onUpdateDocument?.(activeId, {
      status: nextStatus,
      data: formData,
      ...(nextStatus === "Generated" ? { generatedAt: new Date().toISOString() } : {})
    });
    setMessage(`${activeDoc.title} saved as ${nextStatus}.`);
    setMessageType("success");
  };

  const handleConfirm = () => {
    if (!validate()) return;
    onUpdateDocument?.(activeId, {
      status: "Confirmed",
      data: formData,
      confirmedAt: new Date().toISOString()
    });
    setMessage(`${activeDoc.title} confirmed.`);
    setMessageType("success");
  };

  const completedDocs = DOCS.filter((d) => {
    const st = importItem?.documents?.[d.id]?.status;
    return st === "Generated" || st === "Confirmed";
  }).length;

  return (
    <div className="import-orders-page">
      <div className="import-orders-header">
        <div className="import-orders-heading">
          <div>
            <span className="import-orders-eyebrow">IMPORT · {selectedImportId}</span>
            <h1>Purchase Orders &amp; Contracts</h1>
            <p>I04 Quotation · I05 Purchase Order · I06 Proforma Invoice · I07 Contract.</p>
          </div>
          <div className="import-orders-progress">
            <strong>{completedDocs} / {DOCS.length}</strong>
            <div className="import-orders-progress-track">
              <span style={{ width: `${(completedDocs / DOCS.length) * 100}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="import-orders-layout">
        <aside className="import-orders-sidebar">
          {DOCS.map((doc) => {
            const Icon = doc.icon;
            const st = importItem?.documents?.[doc.id]?.status;
            const done = st === "Generated" || st === "Confirmed";
            return (
              <button
                key={doc.id}
                type="button"
                className={`import-orders-tab ${activeId === doc.id ? "active" : ""}`}
                onClick={() => setActiveId(doc.id)}
              >
                <span className="import-orders-tab-icon">
                  <Icon size={17} />
                </span>
                <span className="import-orders-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.title}</strong>
                </span>
                {done && <CheckCircle2 size={16} className="import-orders-tab-check" />}
              </button>
            );
          })}
        </aside>

        <form className="import-orders-form-card" onSubmit={handleSave}>
          <div className="import-orders-form-heading">
            <div className="import-orders-heading-icon">
              <activeDoc.icon size={20} />
            </div>
            <div style={{ flex: 1 }}>
              <span className="import-orders-document-id">
                {activeDoc.id} · {isReceived ? `RECEIVED (${activeDoc.source})` : "CREATED BY IMPORTER"} · {status}
              </span>
              <h2>{activeDoc.title}</h2>
              <p>{activeDoc.subtitle}</p>
            </div>
            <button type="button" className="import-orders-nav-btn" onClick={handleAutofill}>
              <RefreshCw size={15} /> Autofill
            </button>
          </div>

          {isReceived && (
            <div style={{ marginBottom: 18 }}>
              <label className="import-orders-nav-btn" style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                <Upload size={15} /> {record.fileName ? `Replace (${record.fileName})` : "Upload Received Document"}
                <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={handleFileUpload} hidden />
              </label>
            </div>
          )}

          <div className="import-orders-fields">
            {activeDoc.fields.map((field) => (
              <div key={field.name} className={`import-orders-field ${field.type === "textarea" ? "full-width" : ""}`}>
                <label>
                  {field.label}
                  {field.required && <span className="import-orders-required"> *</span>}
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
            <div className="import-orders-success" style={{ color: messageType === "error" ? "#dc2626" : "#047857" }}>
              {messageType === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
              {message}
            </div>
          )}

          <div className="import-orders-form-actions">
            <button type="submit" className="import-orders-save">
              <Save size={16} /> {isReceived ? "Save Review" : `Generate ${activeDoc.title}`}
            </button>
            {isReceived && (
              <button type="button" className="import-orders-save" onClick={handleConfirm}>
                <CheckCircle2 size={16} /> Confirm {activeDoc.id}
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="import-orders-footer">
        <button type="button" className="import-orders-nav-btn" onClick={onPrevious}>
          <ArrowLeft size={16} /> Previous: Company Setup
        </button>
        <button type="button" className="import-orders-nav-btn next" onClick={onNext}>
          Next: Payment &amp; Supplier Docs <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
