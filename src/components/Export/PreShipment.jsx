import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Save,
  CheckCircle2,
  Receipt,
  Package,
  Ship,
  ShieldCheck,
  ClipboardCheck,
  Globe,
  Upload,
  Send,
  FileCheck,
  Clock,
  AlertCircle
} from "lucide-react";
import "./PreShipment.css";

const createdDocuments = [
  {
    id: "E10",
    name: "Commercial Invoice",
    description: "Create the final invoice using the shipment and buyer details.",
    icon: Receipt,
    action: "generate",
    fields: [
      { name: "invoiceNumber", label: "Invoice Number", required: true },
      { name: "invoiceDate", label: "Invoice Date", type: "date", required: true },
      { name: "buyerName", label: "Buyer Name", required: true },
      { name: "buyerAddress", label: "Buyer Address", type: "textarea" },
      { name: "product", label: "Product Description", required: true },
      { name: "quantity", label: "Quantity", required: true },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "totalAmount", label: "Total Invoice Amount", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "EUR", "INR", "GBP"] },
      { name: "paymentTerms", label: "Payment Terms" },
      { name: "deliveryTerms", label: "Delivery Terms" }
    ]
  },
  {
    id: "E11",
    name: "Packing List",
    description: "Create the packing details for the goods in this shipment.",
    icon: Package,
    action: "generate",
    fields: [
      { name: "packingListNumber", label: "Packing List Number", required: true },
      { name: "packingDate", label: "Packing Date", type: "date" },
      { name: "product", label: "Product Description", required: true },
      { name: "numberOfPackages", label: "Number of Packages", type: "number", required: true },
      { name: "packageType", label: "Package Type", placeholder: "Cartons / Bags / Pallets" },
      { name: "netWeight", label: "Net Weight" },
      { name: "grossWeight", label: "Gross Weight" },
      { name: "dimensions", label: "Package Dimensions" },
      { name: "marks", label: "Shipping Marks", type: "textarea" }
    ]
  }
];

const receivedDocuments = [
  {
    id: "E12",
    name: "Booking Confirmation",
    description: "Send a booking request to the freight forwarder or carrier. Upload the confirmation when received.",
    icon: Ship,
    requestTitle: "Booking Request",
    requestFields: [
      { name: "shippingCompany", label: "Preferred Shipping Company / Forwarder" },
      { name: "portOfLoading", label: "Port of Loading", required: true },
      { name: "portOfDischarge", label: "Port of Discharge", required: true },
      { name: "requestedDeparture", label: "Preferred Departure Date", type: "date" },
      { name: "cargoReadyDate", label: "Cargo Ready Date", type: "date" },
      { name: "bookingNotes", label: "Additional Booking Instructions", type: "textarea" }
    ],
    reviewFields: [
      { name: "bookingNumber", label: "Booking Number" },
      { name: "shippingCompany", label: "Shipping Company" },
      { name: "vesselName", label: "Vessel / Flight Name" },
      { name: "portOfLoading", label: "Port of Loading" },
      { name: "portOfDischarge", label: "Port of Discharge" },
      { name: "departureDate", label: "Expected Departure Date", type: "date" },
      { name: "arrivalDate", label: "Expected Arrival Date", type: "date" }
    ]
  },
  {
    id: "E13",
    name: "Pre-shipment Inspection Certificate",
    description: "Request inspection from the inspection agency. Upload and verify its certificate after inspection.",
    icon: ClipboardCheck,
    requestTitle: "Inspection Request",
    requestFields: [
      { name: "inspectionAgency", label: "Inspection Agency", required: true },
      { name: "inspectionLocation", label: "Inspection Location" },
      { name: "requestedInspectionDate", label: "Requested Inspection Date", type: "date" },
      { name: "inspectionNotes", label: "Inspection Requirements", type: "textarea" }
    ],
    reviewFields: [
      { name: "inspectionNumber", label: "Certificate Number" },
      { name: "inspectionAgency", label: "Inspection Agency" },
      { name: "inspectionDate", label: "Inspection Date", type: "date" },
      { name: "inspectionLocation", label: "Inspection Location" },
      { name: "result", label: "Inspection Result", type: "select", options: ["Passed", "Failed", "Pending"] },
      { name: "remarks", label: "Remarks", type: "textarea" }
    ]
  },
  {
    id: "E14",
    name: "Marine Cargo Insurance Certificate",
    description: "Provide shipment details to the insurance company. Upload the issued policy for review.",
    icon: ShieldCheck,
    requestTitle: "Insurance Request Details",
    requestFields: [
      { name: "insuranceCompany", label: "Insurance Company", required: true },
      { name: "insuredName", label: "Insured Name" },
      { name: "insuredValue", label: "Insured Value", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "EUR", "INR", "GBP"] },
      { name: "coverageType", label: "Coverage Type" },
      { name: "voyageDetails", label: "Voyage / Shipment Details", type: "textarea" }
    ],
    reviewFields: [
      { name: "policyNumber", label: "Insurance Policy Number" },
      { name: "insuranceCompany", label: "Insurance Company" },
      { name: "policyDate", label: "Policy Date", type: "date" },
      { name: "insuredName", label: "Insured Name" },
      { name: "insuredValue", label: "Insured Value", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "EUR", "INR", "GBP"] },
      { name: "coverageType", label: "Coverage Type" }
    ]
  },
  {
    id: "E15",
    name: "Certificate of Origin",
    description: "Apply to the authorised issuing agency. Upload the issued certificate and verify its details.",
    icon: Globe,
    requestTitle: "Certificate of Origin Application",
    requestFields: [
      { name: "issuingAuthority", label: "Issuing Authority", required: true },
      { name: "countryOfOrigin", label: "Country of Origin", required: true },
      { name: "hsCode", label: "HS Code" },
      { name: "applicationNotes", label: "Application Notes", type: "textarea" }
    ],
    reviewFields: [
      { name: "certificateNumber", label: "Certificate Number" },
      { name: "issueDate", label: "Issue Date", type: "date" },
      { name: "issuingAuthority", label: "Issuing Authority" },
      { name: "countryOfOrigin", label: "Country of Origin" },
      { name: "exporterName", label: "Exporter Name" },
      { name: "buyerName", label: "Buyer Name" },
      { name: "productDescription", label: "Product Description" },
      { name: "hsCode", label: "HS Code" }
    ]
  }
];

const today = () => new Date().toISOString().slice(0, 10);

function makeInitialData(document, shipment) {
  const buyer = shipment?.buyerName || "";
  const product = shipment?.product || shipment?.productName || "";
  const quantity = shipment?.quantity || "";
  const currency = shipment?.currency || "USD";
  const amount = shipment?.value || shipment?.totalAmount || "";
  const payment = shipment?.payment || shipment?.paymentTerms || "";
  const transport = shipment?.transport || shipment?.transportMode || "";

  if (document.id === "E10") {
    return {
      invoiceDate: today(), buyerName: buyer, product, quantity,
      totalAmount: amount, currency, paymentTerms: payment,
      deliveryTerms: shipment?.incoterm || ""
    };
  }
  if (document.id === "E11") return { packingDate: today(), product };
  if (document.id === "E12") return { portOfLoading: shipment?.portOfLoading || "", portOfDischarge: shipment?.portOfDestination || shipment?.destination || "", bookingNotes: transport ? `Transport mode: ${transport}` : "" };
  if (document.id === "E13") return { inspectionNotes: product ? `Product: ${product}` : "" };
  if (document.id === "E14") return { insuredName: shipment?.exporterName || "", insuredValue: amount, currency, voyageDetails: `${product}${quantity ? ` · Quantity: ${quantity}` : ""}` };
  if (document.id === "E15") return { exporterName: shipment?.exporterName || "", buyerName: buyer, productDescription: product };
  return {};
}

export default function PreShipment({
  shipment,
  shipmentId,
  onUpdateShipment,
  onUpdateDocument,
  onBack,
  onPrevious,
  onNext
}) {
  const visibleDocuments = useMemo(() => {
    const list = [...createdDocuments, ...receivedDocuments.filter(doc => {
      if (doc.id === "E13") return Boolean(shipment?.inspection);
      if (doc.id === "E14") return Boolean(shipment?.insurance && shipment?.insuranceByExporter);
      return true;
    })];
    return list;
  }, [shipment]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [message, setMessage] = useState("");

  const activeDocument = visibleDocuments[Math.min(activeIndex, visibleDocuments.length - 1)];
  const activeRecord = shipment?.documents?.[activeDocument?.id] || {};
  const isCreated = activeDocument?.action === "generate";
  const activeFields = isCreated ? activeDocument.fields : activeRecord.status === "Uploaded" || activeRecord.status === "Confirmed" ? activeDocument.reviewFields : activeDocument.requestFields;
  const currentDraft = drafts[activeDocument?.id] || activeRecord.data || makeInitialData(activeDocument || {}, shipment);

  useEffect(() => {
    setActiveIndex(0);
    setDrafts({});
    setMessage("");
  }, [shipmentId]);

  useEffect(() => {
    if (activeIndex >= visibleDocuments.length) setActiveIndex(0);
  }, [activeIndex, visibleDocuments.length]);

  const updateDraft = (fieldName, value) => {
    setDrafts(previous => ({
      ...previous,
      [activeDocument.id]: { ...currentDraft, [fieldName]: value }
    }));
    setMessage("");
  };

  const saveDocument = (status, extra = {}) => {
    const payload = {
      status,
      data: currentDraft,
      updatedAt: new Date().toISOString(),
      ...extra
    };
    if (onUpdateDocument) onUpdateDocument(activeDocument.id, payload);
    setMessage(status === "Generated" ? `${activeDocument.name} generated successfully.` : "Details saved successfully.");
  };

  const handleGenerate = event => {
    event.preventDefault();
    saveDocument("Generated", { generatedAt: new Date().toISOString() });
  };

  const handleRequest = event => {
    event.preventDefault();
    saveDocument("Requested", { requestedAt: new Date().toISOString() });
  };

  const handleUpload = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const payload = {
      status: "Uploaded",
      data: currentDraft,
      fileName: file.name,
      fileSize: file.size,
      uploadedAt: new Date().toISOString(),
      reviewNote: "Review the uploaded document and enter/correct its details below before confirming."
    };
    if (onUpdateDocument) onUpdateDocument(activeDocument.id, payload);
    setMessage(`${file.name} attached. Review the document details and confirm when correct.`);
    event.target.value = "";
  };

  const handleConfirm = () => {
    saveDocument("Confirmed", {
      confirmedAt: new Date().toISOString(),
      confirmedBy: "Exporter"
    });
  };

  const completedCount = visibleDocuments.filter(doc => {
    const status = shipment?.documents?.[doc.id]?.status;
    return status === "Generated" || status === "Confirmed";
  }).length;

  const renderField = field => {
    const value = currentDraft[field.name] ?? "";
    const commonProps = {
      id: `${activeDocument.id}-${field.name}`,
      name: field.name,
      required: Boolean(field.required),
      value,
      placeholder: field.placeholder || `Enter ${field.label.toLowerCase()}`,
      onChange: event => updateDraft(field.name, event.target.value)
    };

    return (
      <div className="pre-field" key={field.name}>
        <label htmlFor={commonProps.id}>
          {field.label}{field.required && <span className="required-star"> *</span>}
        </label>
        {field.type === "textarea" ? (
          <textarea {...commonProps} rows={3} />
        ) : field.type === "select" ? (
          <select {...commonProps}>
            <option value="">Select {field.label}</option>
            {field.options.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        ) : (
          <input {...commonProps} type={field.type || "text"} min={field.type === "number" ? "0" : undefined} />
        )}
      </div>
    );
  };

  if (!shipment) {
    return (
      <div className="pre-shipment-page">
        <div className="pre-form-card">
          <AlertCircle size={20} /> Select an export shipment before opening Pre-Shipment.
          <button type="button" className="pre-back-btn" onClick={onBack}>Back to Export Overview</button>
        </div>
      </div>
    );
  }

  const status = activeRecord.status || "Not Started";

  return (
    <div className="pre-shipment-page">
      <div className="pre-shipment-header">
        <div className="pre-header-left">
          <button className="pre-back-btn" onClick={onBack} type="button">
            <ArrowLeft size={16} /> Export Overview
          </button>
          <span className="pre-eyebrow">EXPORT DOCUMENTATION / PRE-SHIPMENT</span>
          <h2>Pre-Shipment Documents</h2>
          <p>{shipment.buyerName || shipment.companyName || "Selected shipment"} · {shipment.id || shipmentId}</p>
        </div>
        <div className="pre-progress-info">
          <strong>{completedCount} of {visibleDocuments.length} completed</strong>
          <div className="pre-progress-track">
            <span style={{ width: `${visibleDocuments.length ? (completedCount / visibleDocuments.length) * 100 : 0}%` }} />
          </div>
        </div>
      </div>

      <div className="pre-layout">
        <aside className="pre-sidebar">
          <div className="pre-sidebar-heading">
            <span>DOCUMENT CHECKLIST</span>
            <strong>{String(visibleDocuments.length).padStart(2, "0")} Documents</strong>
          </div>
          {visibleDocuments.map((doc, index) => {
            const Icon = doc.icon;
            const docStatus = shipment.documents?.[doc.id]?.status || "Not Started";
            const isComplete = docStatus === "Generated" || docStatus === "Confirmed";
            return (
              <button
                type="button"
                key={doc.id}
                className={`pre-document-tab ${activeIndex === index ? "active" : ""}`}
                onClick={() => { setActiveIndex(index); setMessage(""); }}
              >
                <span className="pre-tab-icon"><Icon size={18} /></span>
                <span className="pre-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.name}</strong>
                  <small>{docStatus}</small>
                </span>
                {isComplete && <CheckCircle2 className="pre-tab-check" size={17} />}
              </button>
            );
          })}
        </aside>

        <main className="pre-form-card">
          <div className="pre-form-heading">
            <div className="pre-heading-icon"><activeDocument.icon size={21} /></div>
            <div>
              <span>{activeDocument.id} DOCUMENT · {isCreated ? "CREATED BY EXPORTER" : "RECEIVED DOCUMENT"}</span>
              <h3>{activeDocument.name}</h3>
              <p>{activeDocument.description}</p>
            </div>
          </div>

          <div className="pre-status-row">
            <span><Clock size={15} /> Status: <strong>{status}</strong></span>
            {activeRecord.fileName && <span><FileText size={15} /> {activeRecord.fileName}</span>}
          </div>

          {!isCreated && status === "Not Started" && (
            <div className="pre-workflow-note">
              <AlertCircle size={17} /> This document is issued by an external party. First submit the request details below; do not create the certificate yourself.
            </div>
          )}

          {!isCreated && status === "Requested" && (
            <div className="pre-workflow-note">
              <Clock size={17} /> Request details saved. Wait for the relevant party to issue the document, then upload the received file below.
            </div>
          )}

          {!isCreated && (status === "Uploaded" || status === "Confirmed") && (
            <div className="pre-workflow-note">
              <FileCheck size={17} /> Uploaded file attached. TradeFlow does not perform OCR yet; manually check the file and correct the fields before confirming.
            </div>
          )}

          <form onSubmit={isCreated ? handleGenerate : status === "Not Started" ? handleRequest : event => { event.preventDefault(); saveDocument(status); }}>
            <div className="pre-fields-grid">
              {activeFields.map(renderField)}
            </div>

            {message && <div className="pre-success-message"><CheckCircle2 size={17} /> {message}</div>}

            <div className="pre-form-actions">
              <span><FileText size={15} /> {activeDocument.id} · {activeDocument.name}</span>
              {isCreated ? (
                <button type="submit" className="pre-save-btn"><FileCheck size={16} /> Generate Document</button>
              ) : status === "Not Started" ? (
                <button type="submit" className="pre-save-btn"><Send size={16} /> Submit Request</button>
              ) : (
                <button type="submit" className="pre-save-btn"><Save size={16} /> Save Review Details</button>
              )}
            </div>
          </form>

          {!isCreated && status === "Requested" && (
            <div className="pre-upload-section">
              <h4><Upload size={17} /> Upload Received Document</h4>
              <p>Upload the confirmation or certificate received from the external party.</p>
              <label className="pre-save-btn pre-upload-label">
                <Upload size={16} /> Choose File
                <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={handleUpload} hidden />
              </label>
            </div>
          )}

          {!isCreated && status === "Uploaded" && (
            <div className="pre-upload-section">
              <h4><CheckCircle2 size={17} /> Review and Confirm</h4>
              <p>Check the uploaded document against the details above. Confirm only after verifying the information.</p>
              <button type="button" className="pre-save-btn" onClick={handleConfirm}>
                <CheckCircle2 size={16} /> Confirm Document
              </button>
            </div>
          )}
        </main>
      </div>

      <div className="pre-footer">
        <button type="button" className="pre-nav-btn" onClick={onPrevious}>
          <ArrowLeft size={16} /> Previous: Orders & Contracts
        </button>
        <button type="button" className="pre-nav-btn pre-next-btn" onClick={onNext}>
          Next: Customs Clearance <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
