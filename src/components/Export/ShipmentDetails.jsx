
import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  FileText,
  Save,
  CheckCircle2,
  Receipt,
  Package,
  Ship,
  ShieldCheck,
  ClipboardCheck,
  Globe,
} from "lucide-react";
import "./ShipmentDetails.css";

const documents = [
  {
    id: "E10",
    title: "Commercial Invoice",
    icon: Receipt,
    fields: [
      ["invoiceNumber", "Invoice Number", "text"],
      ["invoiceDate", "Invoice Date", "date"],
      ["buyerName", "Buyer / Importer Name", "text"],
      ["buyerAddress", "Buyer Address", "textarea"],
      ["product", "Product Description", "text"],
      ["quantity", "Quantity", "number"],
      ["unitPrice", "Unit Price", "number"],
      ["totalAmount", "Total Invoice Value", "number"],
      ["currency", "Currency", "select", ["USD", "INR", "EUR", "GBP"]],
      ["paymentTerms", "Payment Terms", "text"],
    ],
  },
  {
    id: "E11",
    title: "Packing List",
    icon: Package,
    fields: [
      ["packingListNumber", "Packing List Number", "text"],
      ["packingDate", "Packing Date", "date"],
      ["product", "Product Name", "text"],
      ["numberOfPackages", "Number of Packages", "number"],
      ["packageType", "Package Type", "text"],
      ["netWeight", "Net Weight (kg)", "number"],
      ["grossWeight", "Gross Weight (kg)", "number"],
      ["dimensions", "Package Dimensions", "text"],
      ["marks", "Shipping Marks", "textarea"],
    ],
  },
  {
    id: "E12",
    title: "Booking Confirmation",
    icon: Ship,
    fields: [
      ["bookingNumber", "Booking Reference Number", "text"],
      ["bookingDate", "Booking Date", "date"],
      ["shippingCompany", "Shipping Company / Freight Forwarder", "text"],
      ["vesselName", "Vessel / Flight Name", "text"],
      ["portOfLoading", "Port of Loading", "text"],
      ["portOfDischarge", "Port of Discharge", "text"],
      ["departureDate", "Expected Departure Date", "date"],
      ["arrivalDate", "Expected Arrival Date", "date"],
    ],
  },
  {
    id: "E13",
    title: "Pre-shipment Inspection Certificate",
    icon: ClipboardCheck,
    fields: [
      ["inspectionNumber", "Inspection Certificate Number", "text"],
      ["inspectionAgency", "Inspection Agency", "text"],
      ["inspectionDate", "Inspection Date", "date"],
      ["inspectionLocation", "Inspection Location", "text"],
      ["productInspected", "Product Inspected", "text"],
      ["inspectionResult", "Inspection Result", "select", ["Passed", "Failed", "Pending"]],
      ["remarks", "Inspection Remarks", "textarea"],
    ],
  },
  {
    id: "E14",
    title: "Marine Cargo Insurance Certificate",
    icon: ShieldCheck,
    fields: [
      ["policyNumber", "Insurance Policy Number", "text"],
      ["insuranceCompany", "Insurance Provider", "text"],
      ["policyDate", "Policy Issue Date", "date"],
      ["insuredName", "Insured Party", "text"],
      ["insuredValue", "Insured Amount", "number"],
      ["currency", "Currency", "select", ["USD", "INR", "EUR", "GBP"]],
      ["coverageType", "Coverage Type", "text"],
      ["voyageDetails", "Voyage Details", "textarea"],
    ],
  },
  {
    id: "E15",
    title: "Certificate of Origin",
    icon: Globe,
    fields: [
      ["certificateNumber", "Certificate Number", "text"],
      ["issueDate", "Issue Date", "date"],
      ["issuingAuthority", "Issuing Authority", "text"],
      ["countryOfOrigin", "Country of Origin", "text"],
      ["exporterName", "Exporter Name", "text"],
      ["buyerName", "Buyer / Importer Name", "text"],
      ["productDescription", "Product Description", "textarea"],
      ["hsCode", "HS Code", "text"],
    ],
  },
];

function PreShipment({ onBack, onPrevious, onNext }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [formData, setFormData] = useState({});
  const [savedDocuments, setSavedDocuments] = useState([]);
  const [showSuccess, setShowSuccess] = useState(false);

  const activeDocument = documents[activeIndex];
  const ActiveIcon = activeDocument.icon;

  useEffect(() => {
    const saved = JSON.parse(
      localStorage.getItem("tradeflow_pre_shipment") || "{}"
    );
    setFormData(saved);
    setSavedDocuments(Object.keys(saved).filter(
      (id) => Object.values(saved[id] || {}).some((value) => value !== "")
    ));
  }, []);

  const handleChange = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [activeDocument.id]: {
        ...(previous[activeDocument.id] || {}),
        [field]: value,
      },
    }));
    setShowSuccess(false);
  };

  const handleSave = () => {
    localStorage.setItem(
      "tradeflow_pre_shipment",
      JSON.stringify(formData)
    );

    setSavedDocuments((previous) =>
      previous.includes(activeDocument.id)
        ? previous
        : [...previous, activeDocument.id]
    );

    setShowSuccess(true);
  };

  const currentValues = formData[activeDocument.id] || {};

  return (
    <div className="pre-shipment-page">
      <div className="pre-shipment-header">
        <div>
          <button className="pre-back-btn" onClick={onBack}>
            <ArrowLeft size={16} /> Back
          </button>
          <span className="pre-eyebrow">EXPORT MANAGEMENT / STEP 03</span>
          <h1>Pre-Shipment Documents</h1>
          <p>Enter and manage the documents required before shipment.</p>
        </div>

        <div className="pre-progress-info">
          <strong>{savedDocuments.length} / 6</strong>
          <span>Documents completed</span>
        </div>
      </div>

      <div className="pre-progress-track">
        <div
          className="pre-progress-fill"
          style={{ width: `${(savedDocuments.length / 6) * 100}%` }}
        />
      </div>

      <div className="pre-layout">
        <aside className="pre-sidebar">
          <h3>DOCUMENT CHECKLIST</h3>

          {documents.map((doc, index) => {
            const Icon = doc.icon;
            const isSaved = savedDocuments.includes(doc.id);

            return (
              <button
                key={doc.id}
                className={`pre-document-tab ${activeIndex === index ? "active" : ""}`}
                onClick={() => {
                  setActiveIndex(index);
                  setShowSuccess(false);
                }}
              >
                <span className="pre-tab-icon"><Icon size={18} /></span>
                <span className="pre-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.title}</strong>
                </span>
                {isSaved && <CheckCircle2 size={17} className="pre-check" />}
              </button>
            );
          })}
        </aside>

        <main className="pre-form-card">
          <div className="pre-form-heading">
            <div className="pre-main-icon"><ActiveIcon size={22} /></div>
            <div>
              <span>{activeDocument.id}</span>
              <h2>{activeDocument.title}</h2>
              <p>Fill in the details below and save this document.</p>
            </div>
          </div>

          <div className="pre-fields-grid">
            {activeDocument.fields.map(([name, label, type, options]) => (
              <div
                className={`pre-field ${type === "textarea" ? "full-width" : ""}`}
                key={name}
              >
                <label>{label}</label>

                {type === "textarea" ? (
                  <textarea
                    value={currentValues[name] || ""}
                    onChange={(e) => handleChange(name, e.target.value)}
                    placeholder={`Enter ${label.toLowerCase()}`}
                  />
                ) : type === "select" ? (
                  <select
                    value={currentValues[name] || ""}
                    onChange={(e) => handleChange(name, e.target.value)}
                  >
                    <option value="">Select {label}</option>
                    {options.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={type}
                    min={type === "number" ? "0" : undefined}
                    value={currentValues[name] || ""}
                    onChange={(e) => handleChange(name, e.target.value)}
                    placeholder={type === "number" ? "Enter value" : `Enter ${label.toLowerCase()}`}
                  />
                )}
              </div>
            ))}
          </div>

          {showSuccess && (
            <div className="pre-success-message">
              <CheckCircle2 size={17} />
              {activeDocument.title} details saved successfully.
            </div>
          )}

          <div className="pre-form-actions">
            <span>
              {savedDocuments.includes(activeDocument.id)
                ? "Saved"
                : "Not saved yet"}
            </span>

            <button className="pre-save-btn" onClick={handleSave}>
              <Save size={16} /> Save Details
            </button>
          </div>
        </main>
      </div>

      <div className="pre-footer">
        <button className="pre-nav-btn secondary" onClick={onPrevious}>
          <ArrowLeft size={16} /> Previous: Orders & Contracts
        </button>

        <button className="pre-nav-btn primary" onClick={onNext}>
          Next: Customs Clearance <ArrowLeft size={16} className="pre-next-arrow" />
        </button>
      </div>
    </div>
  );
}

export default PreShipment;
