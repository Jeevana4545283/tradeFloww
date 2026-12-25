
import React, { useEffect, useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Save,
  CheckCircle2,
  Plane,
  Ship,
  Upload,
  Paperclip
} from "lucide-react";

import "./Transportation.css";

const documents = [
  {
    id: "E18",
    name: "Air Waybill (AWB)",
    description: "Enter airline and air cargo shipment details.",
    icon: Plane,
    fields: [
      { name: "awbNumber", label: "AWB Number", required: true },
      { name: "awbDate", label: "AWB Date", type: "date", required: true },
      { name: "airlineName", label: "Airline Name", required: true },
      { name: "shipperName", label: "Shipper Name", required: true },
      { name: "consigneeName", label: "Consignee Name", required: true },
      { name: "originAirport", label: "Airport of Departure", required: true },
      { name: "destinationAirport", label: "Airport of Destination", required: true },
      { name: "flightNumber", label: "Flight Number" },
      { name: "departureDate", label: "Departure Date", type: "date" },
      { name: "arrivalDate", label: "Expected Arrival Date", type: "date" },
      { name: "numberOfPackages", label: "Number of Packages", type: "number" },
      { name: "grossWeight", label: "Gross Weight" },
      { name: "chargeableWeight", label: "Chargeable Weight" },
      { name: "freightCharges", label: "Freight Charges", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "EUR", "INR", "GBP"] },
      { name: "remarks", label: "Additional Remarks", type: "textarea" }
    ]
  },
  {
    id: "E19",
    name: "Ocean Bill of Lading",
    description: "Enter shipping line, vessel and ocean cargo details.",
    icon: Ship,
    fields: [
      { name: "blNumber", label: "Bill of Lading Number", required: true },
      { name: "blDate", label: "B/L Issue Date", type: "date", required: true },
      { name: "shippingLine", label: "Shipping Line", required: true },
      { name: "bookingNumber", label: "Booking Number" },
      { name: "shipperName", label: "Shipper Name", required: true },
      { name: "consigneeName", label: "Consignee Name", required: true },
      { name: "notifyParty", label: "Notify Party" },
      { name: "vesselName", label: "Vessel Name", required: true },
      { name: "voyageNumber", label: "Voyage Number" },
      { name: "portOfLoading", label: "Port of Loading", required: true },
      { name: "portOfDischarge", label: "Port of Discharge", required: true },
      { name: "placeOfDelivery", label: "Place of Delivery" },
      { name: "departureDate", label: "Departure Date", type: "date" },
      { name: "arrivalDate", label: "Expected Arrival Date", type: "date" },
      { name: "containerNumber", label: "Container Number" },
      { name: "sealNumber", label: "Seal Number" },
      { name: "numberOfPackages", label: "Number of Packages", type: "number" },
      { name: "grossWeight", label: "Gross Weight" },
      { name: "freightTerms", label: "Freight Terms", type: "select", options: ["Prepaid", "Collect"] },
      { name: "remarks", label: "Additional Remarks", type: "textarea" }
    ]
  }
];

const STORAGE_KEY = "tradeflow_transportation";

export default function Transportation({
  onBack,
  onPrevious,
  onNext
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [formData, setFormData] = useState({});
  const [savedDocuments, setSavedDocuments] = useState({});
  const [attachments, setAttachments] = useState({});
  const [savedMessage, setSavedMessage] = useState(false);

  const activeDocument = documents[activeIndex];
  const ActiveIcon = activeDocument.icon;
  const currentForm = formData[activeDocument.id] || {};

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "{}"
      );

      setFormData(saved.formData || {});
      setSavedDocuments(saved.savedDocuments || {});
      setAttachments(saved.attachments || {});
    } catch {
      setFormData({});
      setSavedDocuments({});
      setAttachments({});
    }
  }, []);

  const handleChange = (fieldName, value) => {
    setFormData(previous => ({
      ...previous,
      [activeDocument.id]: {
        ...(previous[activeDocument.id] || {}),
        [fieldName]: value
      }
    }));

    setSavedMessage(false);
  };

  const handleAttachment = event => {
    const file = event.target.files?.[0];

    if (!file) return;

    setAttachments(previous => ({
      ...previous,
      [activeDocument.id]: {
        name: file.name,
        size: file.size
      }
    }));

    setSavedMessage(false);
    event.target.value = "";
  };

  const handleSave = event => {
    event.preventDefault();

    const updatedSaved = {
      ...savedDocuments,
      [activeDocument.id]: true
    };

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        formData,
        savedDocuments: updatedSaved,
        attachments
      })
    );

    setSavedDocuments(updatedSaved);
    setSavedMessage(true);
  };

  const completedCount = documents.filter(
    doc => savedDocuments[doc.id]
  ).length;

  const renderField = field => {
    const commonProps = {
      id: field.name,
      name: field.name,
      required: Boolean(field.required),
      value: currentForm[field.name] || "",
      onChange: event =>
        handleChange(field.name, event.target.value),
      placeholder: `Enter ${field.label.toLowerCase()}`
    };

    return (
      <div className="transport-field" key={field.name}>
        <label htmlFor={field.name}>
          {field.label}
          {field.required && <span className="transport-required"> *</span>}
        </label>

        {field.type === "textarea" ? (
          <textarea {...commonProps} rows={3} />
        ) : field.type === "select" ? (
          <select {...commonProps}>
            <option value="">Select {field.label}</option>
            {field.options.map(option => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...commonProps}
            type={field.type || "text"}
            min={field.type === "number" ? "0" : undefined}
          />
        )}
      </div>
    );
  };

  return (
    <div className="transport-page">

      {/* HEADER */}
      <div className="transport-header">
        <div>
          <button
            type="button"
            className="transport-back-btn"
            onClick={onBack}
          >
            <ArrowLeft size={16} />
            Export Overview
          </button>

          <span className="transport-eyebrow">
            EXPORT DOCUMENTATION / TRANSPORTATION
          </span>

          <h2>Transportation</h2>

          <p>
            Manage air cargo and ocean freight transportation documents.
          </p>
        </div>

        <div className="transport-progress-info">
          <strong>{completedCount} of 2 completed</strong>
          <div className="transport-progress-track">
            <span style={{ width: `${completedCount * 50}%` }} />
          </div>
        </div>
      </div>

      {/* MAIN LAYOUT */}
      <div className="transport-layout">

        {/* SIDEBAR */}
        <aside className="transport-sidebar">
          <div className="transport-sidebar-heading">
            <span>DOCUMENT CHECKLIST</span>
            <strong>02 Documents</strong>
          </div>

          {documents.map((doc, index) => {
            const Icon = doc.icon;

            return (
              <button
                type="button"
                key={doc.id}
                className={`transport-document-tab ${
                  activeIndex === index ? "active" : ""
                }`}
                onClick={() => {
                  setActiveIndex(index);
                  setSavedMessage(false);
                }}
              >
                <span className="transport-tab-icon">
                  <Icon size={18} />
                </span>

                <span className="transport-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.name}</strong>
                </span>

                {savedDocuments[doc.id] && (
                  <CheckCircle2
                    size={17}
                    className="transport-tab-check"
                  />
                )}
              </button>
            );
          })}
        </aside>

        {/* FORM */}
        <main className="transport-form-card">
          <div className="transport-form-heading">
            <div className="transport-heading-icon">
              <ActiveIcon size={21} />
            </div>

            <div>
              <span>{activeDocument.id} DOCUMENT</span>
              <h3>{activeDocument.name}</h3>
              <p>{activeDocument.description}</p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="transport-fields-grid">
              {activeDocument.fields.map(renderField)}
            </div>

            {/* ATTACHMENT */}
            <div className="transport-attachment-section">
              <div>
                <strong>Supporting Document</strong>
                <p>Attach the issued AWB or Bill of Lading copy.</p>
              </div>

              <label className="transport-upload-btn">
                <Upload size={15} />
                Attach File
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleAttachment}
                />
              </label>

              {attachments[activeDocument.id] && (
                <div className="transport-attached-file">
                  <Paperclip size={15} />
                  {attachments[activeDocument.id].name}
                </div>
              )}
            </div>

            {savedMessage && (
              <div className="transport-success-message">
                <CheckCircle2 size={17} />
                {activeDocument.name} details saved successfully.
              </div>
            )}

            <div className="transport-form-actions">
              <span>
                <FileText size={15} />
                {activeDocument.id} · {activeDocument.name}
              </span>

              <button type="submit" className="transport-save-btn">
                <Save size={16} />
                Save Details
              </button>
            </div>
          </form>
        </main>
      </div>

      {/* FOOTER */}
      <div className="transport-footer">
        <button
          type="button"
          className="transport-nav-btn"
          onClick={onPrevious}
        >
          <ArrowLeft size={16} />
          Previous: Customs Clearance
        </button>

        <button
          type="button"
          className="transport-nav-btn transport-next-btn"
          onClick={onNext}
        >
          Next: Payment & Closing
          <ArrowRight size={16} />
        </button>
      </div>

    </div>
  );
}
