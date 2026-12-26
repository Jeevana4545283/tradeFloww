
import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Save,
  CheckCircle2,
  ClipboardCheck,
  Receipt,
  Landmark,
  ShieldCheck,
} from "lucide-react";

import "./CustomsClearance.css";

const documents = [
  {
    id: "I16",
    title: "Bill of Entry",
    subtitle: "Enter the import declaration details filed with Customs.",
    icon: FileText,
    fields: [
      { name: "billOfEntryNumber", label: "Bill of Entry Number", required: true },
      { name: "filingDate", label: "Filing Date", type: "date", required: true },
      { name: "beType", label: "Bill of Entry Type", type: "select", options: ["Home Consumption", "Into Bond", "Ex-Bond"] },
      { name: "importerName", label: "Importer / Consignee Name", required: true },
      { name: "iecNumber", label: "Importer IEC Number" },
      { name: "chaName", label: "CHA / Customs Broker Name" },
      { name: "chaLicenseNumber", label: "CHA License Number" },
      { name: "portCode", label: "Customs Port Code", required: true },
      { name: "countryOfOrigin", label: "Country of Origin" },
      { name: "supplierName", label: "Overseas Supplier Name" },
      { name: "invoiceNumber", label: "Supplier Invoice Number" },
      { name: "invoiceDate", label: "Invoice Date", type: "date" },
      { name: "hsCode", label: "HS Code", required: true },
      { name: "productDescription", label: "Goods Description", type: "textarea", required: true },
      { name: "assessableValue", label: "Assessable Value", type: "number" },
      { name: "currency", label: "Invoice Currency", type: "select", options: ["USD", "INR", "EUR", "GBP", "AED", "CNY"] },
      { name: "packages", label: "Number of Packages", type: "number" },
      { name: "grossWeight", label: "Gross Weight (kg)", type: "number" },
      { name: "containerNumber", label: "Container Number" },
      { name: "igmNumber", label: "IGM Number" },
    ],
  },
  {
    id: "I17",
    title: "Customs Duty Payment",
    subtitle: "Record customs assessment and duty payment information.",
    icon: Receipt,
    fields: [
      { name: "paymentReference", label: "Payment Reference / Challan Number", required: true },
      { name: "paymentDate", label: "Payment Date", type: "date", required: true },
      { name: "billOfEntryNumber", label: "Related Bill of Entry Number", required: true },
      { name: "importerName", label: "Importer Name", required: true },
      { name: "assessedValue", label: "Assessed Value", type: "number" },
      { name: "basicCustomsDuty", label: "Basic Customs Duty", type: "number" },
      { name: "socialWelfareSurcharge", label: "Social Welfare Surcharge", type: "number" },
      { name: "igst", label: "IGST", type: "number" },
      { name: "otherCharges", label: "Other Customs Charges", type: "number" },
      { name: "totalDuty", label: "Total Duty Paid", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["INR", "USD", "EUR"] },
      { name: "paymentMode", label: "Payment Mode", type: "select", options: ["ICEGATE e-Payment", "Bank Payment", "Other"] },
      { name: "bankName", label: "Bank Name" },
      { name: "transactionId", label: "Bank Transaction ID" },
      { name: "paymentStatus", label: "Payment Status", type: "select", options: ["Pending", "Paid", "Failed"] },
      { name: "remarks", label: "Additional Remarks", type: "textarea" },
    ],
  },
  {
    id: "I18",
    title: "Customs Clearance",
    subtitle: "Track customs examination and final clearance status.",
    icon: ShieldCheck,
    fields: [
      { name: "billOfEntryNumber", label: "Bill of Entry Number", required: true },
      { name: "customsPort", label: "Customs Port / Location", required: true },
      { name: "assessmentDate", label: "Assessment Date", type: "date" },
      { name: "examinationRequired", label: "Examination Required", type: "select", options: ["Yes", "No"] },
      { name: "examinationDate", label: "Examination Date", type: "date" },
      { name: "examinationResult", label: "Examination Result", type: "select", options: ["Pending", "Satisfactory", "Query Raised", "Re-examination Required"] },
      { name: "dutyPaymentStatus", label: "Duty Payment Status", type: "select", options: ["Pending", "Paid", "Not Applicable"] },
      { name: "outOfChargeNumber", label: "Out of Charge Reference Number" },
      { name: "outOfChargeDate", label: "Out of Charge Date", type: "date" },
      { name: "clearanceStatus", label: "Clearance Status", type: "select", options: ["Pending", "Under Assessment", "Under Examination", "Query Raised", "Cleared"] },
      { name: "chaName", label: "CHA / Customs Broker Name" },
      { name: "warehouseName", label: "Warehouse / Delivery Location" },
      { name: "releaseDate", label: "Goods Release Date", type: "date" },
      { name: "remarks", label: "Customs Remarks", type: "textarea" },
    ],
  },
];

const emptyForm = {};

documents.forEach((doc) => {
  emptyForm[doc.id] = {};
  doc.fields.forEach((field) => {
    emptyForm[doc.id][field.name] = "";
  });
});

export default function CustomsClearance({
  selectedImportId = "default",
  onBack,
  onPrevious,
  onNext,
}) {
  const storageKey = `tradeflow_import_customs_${selectedImportId}`;

  const [activeIndex, setActiveIndex] = useState(0);
  const [formData, setFormData] = useState(emptyForm);
  const [savedDocs, setSavedDocs] = useState({});
  const [savedMessage, setSavedMessage] = useState(false);

  const activeDocument = documents[activeIndex];

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);

      if (saved) {
        const parsed = JSON.parse(saved);
        setFormData({ ...emptyForm, ...parsed.formData });
        setSavedDocs(parsed.savedDocs || {});
      } else {
        setFormData(emptyForm);
        setSavedDocs({});
      }
    } catch {
      setFormData(emptyForm);
      setSavedDocs({});
    }

    setActiveIndex(0);
    setSavedMessage(false);
  }, [storageKey]);

  const handleChange = (fieldName, value) => {
    setFormData((prev) => ({
      ...prev,
      [activeDocument.id]: {
        ...prev[activeDocument.id],
        [fieldName]: value,
      },
    }));

    setSavedDocs((prev) => ({
      ...prev,
      [activeDocument.id]: false,
    }));

    setSavedMessage(false);
  };

  const handleSave = (e) => {
    e.preventDefault();

    const updatedSavedDocs = {
      ...savedDocs,
      [activeDocument.id]: true,
    };

    localStorage.setItem(
      storageKey,
      JSON.stringify({
        formData,
        savedDocs: updatedSavedDocs,
      })
    );

    setSavedDocs(updatedSavedDocs);
    setSavedMessage(true);
  };

  const Icon = activeDocument.icon;
  const completedCount = documents.filter(
    (doc) => savedDocs[doc.id]
  ).length;

  return (
    <div className="import-customs-page">
      <div className="import-customs-header">
        <button className="import-customs-back" onClick={onBack}>
          <ArrowLeft size={17} />
          Back to Import
        </button>

        <div className="import-customs-heading">
          <div>
            <span className="import-customs-eyebrow">
              IMPORT PROCESS / I16–I18
            </span>
            <h1>Customs Clearance</h1>
            <p>
              Manage import declarations, customs duty payments and goods
              clearance.
            </p>
          </div>

          <div className="import-customs-progress-info">
            <strong>{completedCount}/{documents.length}</strong>
            <span>Documents saved</span>
          </div>
        </div>

        <div className="import-customs-progress-track">
          <span
            style={{
              width: `${(completedCount / documents.length) * 100}%`,
            }}
          />
        </div>
      </div>

      <div className="import-customs-layout">
        <aside className="import-customs-sidebar">
          <h3>Customs Documents</h3>
          <p>Choose a document to enter details.</p>

          {documents.map((doc, index) => {
            const DocIcon = doc.icon;

            return (
              <button
                key={doc.id}
                className={`import-customs-tab ${
                  activeIndex === index ? "active" : ""
                }`}
                onClick={() => {
                  setActiveIndex(index);
                  setSavedMessage(false);
                }}
              >
                <span className="import-customs-tab-icon">
                  <DocIcon size={18} />
                </span>

                <span className="import-customs-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.title}</strong>
                </span>

                {savedDocs[doc.id] && (
                  <CheckCircle2
                    size={17}
                    className="import-customs-tab-check"
                  />
                )}
              </button>
            );
          })}
        </aside>

        <main className="import-customs-form-card">
          <div className="import-customs-form-heading">
            <span className="import-customs-heading-icon">
              <Icon size={21} />
            </span>

            <div>
              <span className="import-customs-document-id">
                DOCUMENT {activeDocument.id}
              </span>
              <h2>{activeDocument.title}</h2>
              <p>{activeDocument.subtitle}</p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="import-customs-fields">
              {activeDocument.fields.map((field) => (
                <label
                  className={`import-customs-field ${
                    field.type === "textarea" ? "full-width" : ""
                  }`}
                  key={field.name}
                >
                  <span>
                    {field.label}
                    {field.required && (
                      <b className="import-customs-required"> *</b>
                    )}
                  </span>

                  {field.type === "select" ? (
                    <select
                      required={field.required}
                      value={formData[activeDocument.id][field.name] || ""}
                      onChange={(e) =>
                        handleChange(field.name, e.target.value)
                      }
                    >
                      <option value="">Select {field.label}</option>
                      {field.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : field.type === "textarea" ? (
                    <textarea
                      required={field.required}
                      rows={3}
                      value={formData[activeDocument.id][field.name] || ""}
                      onChange={(e) =>
                        handleChange(field.name, e.target.value)
                      }
                      placeholder={`Enter ${field.label.toLowerCase()}`}
                    />
                  ) : (
                    <input
                      type={field.type || "text"}
                      min={field.type === "number" ? "0" : undefined}
                      required={field.required}
                      value={formData[activeDocument.id][field.name] || ""}
                      onChange={(e) =>
                        handleChange(field.name, e.target.value)
                      }
                      placeholder={`Enter ${field.label.toLowerCase()}`}
                    />
                  )}
                </label>
              ))}
            </div>

            <div className="import-customs-form-actions">
              {savedMessage && (
                <span className="import-customs-success">
                  <CheckCircle2 size={17} />
                  {activeDocument.title} saved successfully
                </span>
              )}

              <button type="submit" className="import-customs-save">
                <Save size={17} />
                Save Details
              </button>
            </div>
          </form>
        </main>
      </div>

      <div className="import-customs-footer">
        <button className="import-customs-nav-btn" onClick={onPrevious}>
          <ArrowLeft size={16} />
          Previous: Pre-Shipment
        </button>

        <button
          className="import-customs-nav-btn next"
          onClick={onNext}
        >
          Next: Transportation
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
