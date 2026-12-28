import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  FileText,
  FileCheck,
  ShoppingCart,
  Receipt,
  Landmark,
  Save,
  CheckCircle2,
  Upload,
  FileUp,
  Eye,
  RefreshCw
} from "lucide-react";
import "./OrdersContracts.css";

const CURRENCIES = ["USD", "INR", "EUR", "GBP"];

const INCOTERMS = [
  "EXW - Ex Works",
  "FCA - Free Carrier",
  "CPT - Carriage Paid To",
  "CIP - Carriage and Insurance Paid To",
  "DAP - Delivered at Place",
  "DPU - Delivered at Place Unloaded",
  "DDP - Delivered Duty Paid",
  "FAS - Free Alongside Ship",
  "FOB - Free on Board",
  "CFR - Cost and Freight",
  "CIF - Cost, Insurance and Freight"
];

const documentForms = [
  {
    id: "E05",
    name: "Quotation",
    icon: FileText,
    kind: "created",
    description: "Create a price quotation for the importer.",
    fields: [
      { name: "quotationNumber", label: "Quotation Number", required: true },
      { name: "quotationDate", label: "Quotation Date", type: "date", required: true },
      { name: "validityDate", label: "Valid Until", type: "date", required: true },
      { name: "buyerName", label: "Client / Importer Name", required: true },
      { name: "buyerEmail", label: "Client Email", type: "email" },
      { name: "buyerAddress", label: "Client Address", full: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "productDescription", label: "Product Description", full: true },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit", placeholder: "e.g. KG, MT, Pieces" },
      { name: "unitPrice", label: "Unit Price", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES },
      { name: "totalAmount", label: "Total Amount", type: "number", required: true },
      { name: "paymentTerms", label: "Payment Terms" },
      { name: "deliveryTerms", label: "Delivery Terms" }
    ]
  },
  {
    id: "E06",
    name: "Purchase Order",
    icon: ShoppingCart,
    kind: "received",
    source: "Buyer / Importer",
    description: "Upload the purchase order received from the importer, review its details and confirm them.",
    fields: [
      { name: "poNumber", label: "Purchase Order Number", required: true },
      { name: "poDate", label: "Purchase Order Date", type: "date", required: true },
      { name: "buyerName", label: "Client / Importer Name", required: true },
      { name: "buyerEmail", label: "Client Email", type: "email" },
      { name: "buyerAddress", label: "Client Address", full: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "productSpecification", label: "Product Specification", full: true },
      { name: "quantity", label: "Order Quantity", type: "number", required: true },
      { name: "unit", label: "Unit" },
      { name: "unitPrice", label: "Agreed Unit Price", type: "number" },
      { name: "totalAmount", label: "Total Order Value", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES },
      { name: "deliveryDate", label: "Expected Delivery Date", type: "date" },
      { name: "paymentTerms", label: "Payment Terms", full: true }
    ]
  },
  {
    id: "E07",
    name: "Proforma Invoice",
    icon: Receipt,
    kind: "created",
    description: "Create a preliminary invoice using the confirmed order information.",
    fields: [
      { name: "invoiceNumber", label: "Proforma Invoice Number", required: true },
      { name: "invoiceDate", label: "Invoice Date", type: "date", required: true },
      { name: "buyerName", label: "Client / Importer Name", required: true },
      { name: "buyerAddress", label: "Buyer Address", full: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit" },
      { name: "unitPrice", label: "Unit Price", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES },
      { name: "totalAmount", label: "Goods Total", type: "number", required: true },
      { name: "shippingCharges", label: "Shipping Charges", type: "number" },
      { name: "insuranceCharges", label: "Insurance Charges", type: "number" },
      { name: "invoiceTotal", label: "Invoice Total", type: "number", required: true },
      { name: "paymentTerms", label: "Payment Terms", full: true },
      { name: "deliveryTerms", label: "Delivery Terms" },
      { name: "portOfLoading", label: "Port of Loading" },
      { name: "portOfDestination", label: "Port of Destination" }
    ]
  },
  {
    id: "E08",
    name: "Export Sales Contract",
    icon: FileCheck,
    kind: "created",
    description: "Create the agreement containing the commercial terms agreed by exporter and importer.",
    fields: [
      { name: "contractNumber", label: "Contract Number", required: true },
      { name: "contractDate", label: "Contract Date", type: "date", required: true },
      { name: "exporterName", label: "Exporter Company Name", required: true },
      { name: "buyerName", label: "Client / Importer Name", required: true },
      { name: "buyerAddress", label: "Importer Address", full: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "qualitySpecification", label: "Quality / Specification", full: true },
      { name: "quantity", label: "Contract Quantity", type: "number", required: true },
      { name: "unit", label: "Unit" },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "totalAmount", label: "Contract Value", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES },
      { name: "paymentTerms", label: "Payment Terms", full: true },
      { name: "incoterm", label: "Incoterms", type: "select", options: INCOTERMS, required: true },
      { name: "namedPlace", label: "Named Place / Port", placeholder: "e.g. Port of Mumbai, India", required: true },
      { name: "incotermsVersion", label: "Incoterms Version", type: "select", options: ["Incoterms 2020"], required: true },
      { name: "shipmentDate", label: "Expected Shipment Date", type: "date" },
      { name: "additionalTerms", label: "Additional Terms & Conditions", type: "textarea", full: true }
    ]
  },
  {
    id: "E09",
    name: "Letter of Credit",
    icon: Landmark,
    kind: "received",
    source: "Buyer's Bank (received through exporter's bank)",
    description: "Upload the LC received through your bank, review its terms and confirm the details.",
    fields: [
      { name: "lcNumber", label: "LC Number", required: true },
      { name: "lcDate", label: "LC Issue Date", type: "date", required: true },
      { name: "issuingBank", label: "Issuing Bank", required: true },
      { name: "advisingBank", label: "Advising Bank" },
      { name: "applicant", label: "Applicant / Importer Name", required: true },
      { name: "beneficiary", label: "Beneficiary / Exporter Name", required: true },
      { name: "lcAmount", label: "LC Amount", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES },
      { name: "expiryDate", label: "Expiry Date", type: "date", required: true },
      { name: "expiryPlace", label: "Place of Expiry" },
      { name: "paymentType", label: "Payment Type", type: "select", options: ["At Sight", "Deferred Payment", "Usance"] },
      { name: "shipmentDate", label: "Latest Shipment Date", type: "date" },
      { name: "portOfLoading", label: "Port of Loading" },
      { name: "portOfDestination", label: "Port of Destination" },
      { name: "documentaryRequirements", label: "Documents Required Under LC", type: "textarea", full: true }
    ]
  }
];

const today = () => new Date().toISOString().slice(0, 10);

const makeDocumentNumber = (prefix, shipmentId) => {
  const suffix = String(shipmentId || "SHIPMENT").replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase();
  return `${prefix}-${suffix || "NEW"}`;
};

const getInitialData = (documentId, shipment, documents) => {
  const existing = documents?.[documentId]?.data || {};
  const quotation = documents?.E05?.data || {};
  const purchaseOrder = documents?.E06?.data || {};
  const proforma = documents?.E07?.data || {};
  const contract = documents?.E08?.data || {};
  const lc = documents?.E09?.data || {};
  const orderSource = Object.keys(purchaseOrder).length ? purchaseOrder : quotation;
  const base = {
    buyerName: shipment?.buyer || "",
    buyerEmail: shipment?.buyerEmail || "",
    buyerAddress: shipment?.buyerAddress || "",
    productName: shipment?.product || "",
    quantity: String(shipment?.quantity || "").match(/[\d.]+/)?.[0] || "",
    unit: String(shipment?.quantity || "").replace(/[\d.\s,]/g, "") || "",
    currency: shipment?.currency || "USD",
    paymentTerms: shipment?.payment || "",
    shipmentDate: shipment?.date || "",
    portOfLoading: shipment?.portOfLoading || "",
    portOfDestination: shipment?.portOfDestination || shipment?.country || ""
  };

  if (documentId === "E05") {
    return {
      ...base,
      quotationNumber: makeDocumentNumber("QT", shipment?.id),
      quotationDate: today(),
      validityDate: "",
      unitPrice: shipment?.value && Number(base.quantity) ? (Number(shipment.value) / Number(base.quantity)).toFixed(2) : "",
      totalAmount: shipment?.value || "",
      ...existing
    };
  }
  if (documentId === "E06") {
    return {
      ...base,
      poNumber: "",
      poDate: "",
      buyerName: shipment?.buyer || "",
      quantity: base.quantity,
      totalAmount: shipment?.value || "",
      ...existing
    };
  }
  if (documentId === "E07") {
    const source = Object.keys(orderSource).length ? orderSource : base;
    return {
      ...base,
      invoiceNumber: makeDocumentNumber("PI", shipment?.id),
      invoiceDate: today(),
      buyerName: source.buyerName || base.buyerName,
      buyerAddress: source.buyerAddress || base.buyerAddress,
      productName: source.productName || base.productName,
      quantity: source.quantity || base.quantity,
      unit: source.unit || base.unit,
      unitPrice: source.unitPrice || (shipment?.value && Number(base.quantity) ? (Number(shipment.value) / Number(base.quantity)).toFixed(2) : ""),
      totalAmount: source.totalAmount || shipment?.value || "",
      shippingCharges: "0",
      insuranceCharges: "0",
      invoiceTotal: source.totalAmount || shipment?.value || "",
      paymentTerms: source.paymentTerms || base.paymentTerms,
      deliveryTerms: contract.incoterm || "",
      ...existing
    };
  }
  if (documentId === "E08") {
    const source = Object.keys(proforma).length ? proforma : orderSource;
    return {
      ...base,
      contractNumber: makeDocumentNumber("SC", shipment?.id),
      contractDate: today(),
      exporterName: shipment?.exporterName || "",
      buyerName: source.buyerName || base.buyerName,
      buyerAddress: source.buyerAddress || base.buyerAddress,
      productName: source.productName || base.productName,
      quantity: source.quantity || base.quantity,
      unit: source.unit || base.unit,
      unitPrice: source.unitPrice || "",
      totalAmount: source.totalAmount || shipment?.value || "",
      paymentTerms: source.paymentTerms || base.paymentTerms,
      incoterm: "",
      namedPlace: "",
      incotermsVersion: "Incoterms 2020",
      ...existing
    };
  }
  return {
    ...base,
    lcNumber: "",
    lcDate: "",
    issuingBank: "",
    advisingBank: "",
    applicant: shipment?.buyer || "",
    beneficiary: shipment?.exporterName || "",
    lcAmount: shipment?.value || "",
    expiryDate: "",
    expiryPlace: "",
    paymentType: "At Sight",
    ...existing,
    ...lc
  };
};

function OrdersContracts({
  shipment,
  shipmentId,
  onUpdateDocument,
  onPrevious,
  onNext,
  onBack
}) {
  const availableForms = useMemo(
    () => documentForms.filter(form => form.id !== "E09" || shipment?.payment === "LC"),
    [shipment?.payment]
  );
  const [activeForm, setActiveForm] = useState("E05");
  const [formData, setFormData] = useState({});
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState("");
  const documents = shipment?.documents || {};
  const currentForm = availableForms.find(form => form.id === activeForm) || availableForms[0];
  const currentDocument = documents?.[currentForm?.id] || {};
  const isReceived = currentForm?.kind === "received";
  const isConfirmed = currentDocument.status === "Confirmed";
  const isGenerated = currentDocument.status === "Generated";

  useEffect(() => {
    if (!availableForms.some(form => form.id === activeForm)) {
      setActiveForm("E05");
    }
  }, [availableForms, activeForm]);

  useEffect(() => {
    if (!currentForm) return;
    setFormData(getInitialData(currentForm.id, shipment, documents));
    setSaved(false);
    setNotice("");
  // Reload when switching shipment or document, and when its saved document changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shipmentId, activeForm]);

  const completedCount = availableForms.filter(form =>
    ["Generated", "Confirmed"].includes(documents?.[form.id]?.status)
  ).length;

  const handleTabChange = formId => {
    setActiveForm(formId);
    setSaved(false);
    setNotice("");
  };

  const handleChange = event => {
    const { name, value } = event.target;
    setFormData(previous => {
      const updated = { ...previous, [name]: value };
      if (["quantity", "unitPrice", "shippingCharges", "insuranceCharges", "totalAmount"].includes(name)) {
        const goodsTotal = Number(name === "totalAmount" ? value : updated.totalAmount || (Number(updated.quantity) * Number(updated.unitPrice))) || 0;
        const freight = Number(updated.shippingCharges || 0);
        const insurance = Number(updated.insuranceCharges || 0);
        if (currentForm.id === "E07") updated.invoiceTotal = (goodsTotal + freight + insurance).toFixed(2);
        if (name === "quantity" || name === "unitPrice") {
          updated.totalAmount = (Number(updated.quantity || 0) * Number(updated.unitPrice || 0)).toFixed(2);
          if (currentForm.id === "E07") updated.invoiceTotal = (Number(updated.totalAmount) + freight + insurance).toFixed(2);
        }
      }
      return updated;
    });
    setSaved(false);
    setNotice("");
  };

  const persistDocument = (status, extra = {}) => {
    if (!shipmentId || !onUpdateDocument) {
      setNotice("Shipment connection is missing. Return to Export and select a shipment.");
      return false;
    }
    onUpdateDocument(currentForm.id, {
      status,
      data: { ...formData },
      ...extra
    });
    setSaved(true);
    setNotice(status === "Generated" ? `${currentForm.name} generated and saved.` : status === "Confirmed" ? `${currentForm.name} details confirmed and saved.` : `${currentForm.name} details saved.`);
    return true;
  };

  const handleGenerate = event => {
    event.preventDefault();
    persistDocument("Generated", { generatedAt: new Date().toISOString() });
  };

  const handleSaveReview = event => {
    event.preventDefault();
    const existingFile = currentDocument.file || null;
    persistDocument(existingFile ? "Uploaded" : "Draft", { file: existingFile });
  };

  const handleFileUpload = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const fileInfo = {
      name: file.name,
      size: file.size,
      type: file.type || "application/octet-stream",
      uploadedAt: new Date().toISOString()
    };
    if (!shipmentId || !onUpdateDocument) {
      setNotice("Shipment connection is missing. Return to Export and select a shipment.");
      return;
    }
    onUpdateDocument(currentForm.id, {
      status: "Uploaded",
      data: { ...formData },
      file: fileInfo
    });
    setSaved(true);
    setNotice(`${file.name} added. Review the details below and confirm them.`);
    event.target.value = "";
  };

  const handleConfirm = () => {
    const requiredFields = currentForm.fields.filter(field => field.required);
    const missing = requiredFields.filter(field => !String(formData[field.name] ?? "").trim());
    if (missing.length) {
      setNotice(`Please complete required fields: ${missing.map(field => field.label).join(", ")}.`);
      return;
    }
    persistDocument("Confirmed", {
      confirmedAt: new Date().toISOString(),
      confirmedBy: "Exporter"
    });
  };

  const handleResetFromShipment = () => {
    setFormData(getInitialData(currentForm.id, shipment, documents));
    setSaved(false);
    setNotice("Available shipment details have been filled again. Review before saving.");
  };

  if (!shipment) {
    return (
      <div className="order-page">
        <div className="order-form-section">
          <h2>No shipment selected</h2>
          <p>Please select an export shipment before managing order documents.</p>
          <button type="button" className="order-navigation-btn secondary" onClick={onBack}>
            <ArrowLeft size={17} /> Back to Export
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="order-page">
      <div className="order-form-header">
        <div>
          <span className="order-eyebrow">EXPORT MANAGEMENT · {shipmentId}</span>
          <h1>Orders &amp; Contracts</h1>
          <p>Create exporter documents and review documents received from the buyer or bank.</p>
        </div>
        <div className="order-header-icon"><ClipboardList size={25} /></div>
      </div>

      <div className="order-form-summary">
        <div className="order-summary-icon"><FileCheck size={22} /></div>
        <div>
          <strong>{completedCount} / {availableForms.length} Documents Completed</strong>
          <p>Shipment: {shipment.buyer} · {shipment.product} · {shipment.transport}</p>
        </div>
      </div>

      <div className="order-form-tabs">
        {availableForms.map(form => {
          const Icon = form.icon;
          const status = documents?.[form.id]?.status;
          const isDone = ["Generated", "Confirmed"].includes(status);
          return (
            <button
              key={form.id}
              type="button"
              className={`order-form-tab ${activeForm === form.id ? "active" : ""}`}
              onClick={() => handleTabChange(form.id)}
            >
              <Icon size={18} />
              <span><small>{form.id}</small>{form.name}</span>
              {isDone && <CheckCircle2 size={16} className="order-tab-check" />}
            </button>
          );
        })}
      </div>

      {currentForm && (
        <form
          className="order-form-section"
          onSubmit={isReceived ? handleSaveReview : handleGenerate}
        >
          <div className="order-form-section-heading">
            <div>
              <span className="order-eyebrow">{currentForm.id} · {isReceived ? "RECEIVED DOCUMENT" : "CREATED BY EXPORTER"}</span>
              <h2>{currentForm.name}</h2>
              <p>{currentForm.description}</p>
              {isReceived && <p><strong>Document source:</strong> {currentForm.source}</p>}
            </div>
            <button type="button" className="order-navigation-btn secondary" onClick={handleResetFromShipment}>
              <RefreshCw size={15} /> Autofill available details
            </button>
          </div>

          {isReceived && (
            <div className="order-form-summary" style={{ marginBottom: 20 }}>
              <div className="order-summary-icon"><FileUp size={21} /></div>
              <div style={{ flex: 1 }}>
                <strong>Upload received {currentForm.name}</strong>
                <p>Choose the original PDF or scanned image. Then check and correct the details in the fields below.</p>
                <label className="order-navigation-btn secondary" style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 8, cursor: "pointer" }}>
                  <Upload size={16} /> Upload document
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    onChange={handleFileUpload}
                    style={{ display: "none" }}
                  />
                </label>
                {currentDocument.file?.name && (
                  <p style={{ marginTop: 9 }}><strong>Uploaded file:</strong> {currentDocument.file.name} ({Math.ceil((currentDocument.file.size || 0) / 1024)} KB)</p>
                )}
                <p style={{ marginTop: 6, fontSize: 12, color: "#64748b" }}>The file name and details are recorded in this browser. Automatic OCR extraction and permanent file storage require backend integration.</p>
              </div>
            </div>
          )}

          <div className="order-form-grid">
            {currentForm.fields.map(field => (
              <div key={field.name} className={`order-form-field ${field.full ? "order-field-full" : ""}`}>
                <label htmlFor={`${currentForm.id}-${field.name}`}>
                  {field.label}{field.required && <span className="order-required">*</span>}
                </label>
                {field.type === "select" ? (
                  <select
                    id={`${currentForm.id}-${field.name}`}
                    name={field.name}
                    value={formData[field.name] || ""}
                    onChange={handleChange}
                    required={field.required}
                  >
                    <option value="">Select {field.label}</option>
                    {field.options.map(option => <option key={option} value={option}>{option}</option>)}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea
                    id={`${currentForm.id}-${field.name}`}
                    name={field.name}
                    value={formData[field.name] || ""}
                    onChange={handleChange}
                    placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                    rows={4}
                    required={field.required}
                  />
                ) : (
                  <input
                    id={`${currentForm.id}-${field.name}`}
                    name={field.name}
                    type={field.type || "text"}
                    value={formData[field.name] ?? ""}
                    onChange={handleChange}
                    placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                    required={field.required}
                    min={field.type === "number" ? "0" : undefined}
                    step={field.type === "number" ? "any" : undefined}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="order-form-footer">
            <span className="order-save-message" role="status">
              {notice && <>{saved && <CheckCircle2 size={16} />} {notice}</>}
              {!notice && isConfirmed && <><CheckCircle2 size={16} /> Confirmed</>}
              {!notice && isGenerated && <><CheckCircle2 size={16} /> Generated</>}
            </span>
            {isReceived ? (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button type="submit" className="order-save-button"><Save size={17} /> Save reviewed details</button>
                <button type="button" className="order-save-button" onClick={handleConfirm} disabled={!currentDocument.file}>
                  <CheckCircle2 size={17} /> Confirm {currentForm.name}
                </button>
              </div>
            ) : (
              <button type="submit" className="order-save-button">
                <FileText size={17} /> Generate {currentForm.name}
              </button>
            )}
          </div>
        </form>
      )}

      <div className="order-footer">
        <button className="order-navigation-btn secondary" onClick={onPrevious} type="button">
          <ArrowLeft size={17} /> Previous: Company Setup
        </button>
        <button className="order-navigation-btn primary" onClick={onNext} type="button">
          Next: Pre-Shipment <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}

export default OrdersContracts;
