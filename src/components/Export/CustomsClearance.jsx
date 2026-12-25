
import React, { useEffect, useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Save,
  CheckCircle2,
  ShieldCheck,
  ClipboardCheck,
  Upload,
  Paperclip
} from "lucide-react";

import "./CustomsClearance.css";

const documents = [
  {
    id: "E16",
    name: "CHA Authorisation Letter",
    description: "Enter exporter and Customs House Agent authorization details.",
    icon: ShieldCheck,
    fields: [
      { name: "letterNumber", label: "Authorisation Letter Number", required: true },
      { name: "letterDate", label: "Letter Date", type: "date", required: true },
      { name: "exporterName", label: "Exporter / Company Name", required: true },
      { name: "iecNumber", label: "IEC Number", required: true },
      { name: "chaName", label: "CHA / Customs Broker Name", required: true },
      { name: "chaLicenseNumber", label: "CHA License Number", required: true },
      { name: "chaAddress", label: "CHA Address", type: "textarea" },
      { name: "portName", label: "Customs Port", required: true },
      { name: "validFrom", label: "Valid From", type: "date" },
      { name: "validUntil", label: "Valid Until", type: "date" },
      { name: "authorisedPerson", label: "Authorised Signatory", required: true },
      { name: "remarks", label: "Additional Instructions", type: "textarea" }
    ]
  },
  {
    id: "E17",
    name: "Shipping Bill",
    description: "Enter shipping bill, customs declaration and clearance details.",
    icon: ClipboardCheck,
    fields: [
      { name: "shippingBillNumber", label: "Shipping Bill Number", required: true },
      { name: "shippingBillDate", label: "Shipping Bill Date", type: "date", required: true },
      { name: "shippingBillType", label: "Shipping Bill Type", type: "select", options: ["Free Shipping Bill", "Drawback Shipping Bill", "Export Promotion Shipping Bill", "Other"] },
      { name: "exporterName", label: "Exporter Name", required: true },
      { name: "iecNumber", label: "IEC Number", required: true },
      { name: "buyerName", label: "Buyer / Consignee Name", required: true },
      { name: "portOfLoading", label: "Port of Loading", required: true },
      { name: "destinationCountry", label: "Destination Country", required: true },
      { name: "customsLocation", label: "Customs Location / Port Code" },
      { name: "invoiceNumber", label: "Commercial Invoice Number" },
      { name: "invoiceValue", label: "Invoice Value", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "EUR", "INR", "GBP"] },
      { name: "fobValue", label: "FOB Value", type: "number" },
      { name: "hsCode", label: "HS Code" },
      { name: "goodsDescription", label: "Description of Goods", type: "textarea", required: true },
      { name: "grossWeight", label: "Gross Weight" },
      { name: "netWeight", label: "Net Weight" },
      { name: "numberOfPackages", label: "Number of Packages", type: "number" },
      { name: "chaName", label: "CHA / Customs Broker" },
      { name: "leoStatus", label: "Let Export Order (LEO) Status", type: "select", options: ["Pending", "Granted", "On Hold", "Rejected"] },
      { name: "leoDate", label: "LEO Date", type: "date" },
      { name: "remarks", label: "Customs Remarks", type: "textarea" }
    ]
  }
];

const STORAGE_KEY = "tradeflow_customs_clearance";

export default function CustomsClearance({
  onBack,
  onPrevious,
  onNext
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [formData, setFormData] = useState({});
  const [savedDocuments, setSavedDocuments] = useState({});
  const [savedMessage, setSavedMessage] = useState(false);
  const [attachments, setAttachments] = useState({});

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
      <div className="customs-field" key={field.name}>
        <label htmlFor={field.name}>
          {field.label}
          {field.required && <span className="customs-required"> *</span>}
        </label>

        {field.type === "textarea" ? (
          <textarea {...commonProps} rows={3} />
        ) : field.type === "select" ? (
          <select {...commonProps}>
            <option value="">Select {field.label}</option>
            {field.options.map(option => (
              <option value={option} key={option}>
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
    <div className="customs-page">

      {/* HEADER */}
      <div className="customs-header">
        <div>
          <button
            type="button"
            className="customs-back-btn"
            onClick={onBack}
          >
            <ArrowLeft size={16} />
            Export Overview
          </button>

          <span className="customs-eyebrow">
            EXPORT DOCUMENTATION / CUSTOMS CLEARANCE
          </span>

          <h2>Customs Clearance</h2>

          <p>
            Manage customs authorization and shipping bill information.
          </p>
        </div>

        <div className="customs-progress-info">
          <strong>{completedCount} of 2 completed</strong>
          <div className="customs-progress-track">
            <span style={{ width: `${completedCount * 50}%` }} />
          </div>
        </div>
      </div>

      {/* MAIN LAYOUT */}
      <div className="customs-layout">

        {/* DOCUMENT SIDEBAR */}
        <aside className="customs-sidebar">
          <div className="customs-sidebar-heading">
            <span>DOCUMENT CHECKLIST</span>
            <strong>02 Documents</strong>
          </div>

          {documents.map((doc, index) => {
            const Icon = doc.icon;

            return (
              <button
                type="button"
                key={doc.id}
                className={`customs-document-tab ${
                  activeIndex === index ? "active" : ""
                }`}
                onClick={() => {
                  setActiveIndex(index);
                  setSavedMessage(false);
                }}
              >
                <span className="customs-tab-icon">
                  <Icon size={18} />
                </span>

                <span className="customs-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.name}</strong>
                </span>

                {savedDocuments[doc.id] && (
                  <CheckCircle2
                    size={17}
                    className="customs-tab-check"
                  />
                )}
              </button>
            );
          })}
        </aside>

        {/* DOCUMENT FORM */}
        <main className="customs-form-card">
          <div className="customs-form-heading">
            <div className="customs-heading-icon">
              <ActiveIcon size={21} />
            </div>

            <div>
              <span>{activeDocument.id} DOCUMENT</span>
              <h3>{activeDocument.name}</h3>
              <p>{activeDocument.description}</p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="customs-fields-grid">
              {activeDocument.fields.map(renderField)}
            </div>

            {/* OPTIONAL SUPPORTING DOCUMENT */}
            <div className="customs-attachment-section">
              <div>
                <strong>Supporting Document</strong>
                <p>
                  Attach a scanned or signed copy, if available.
                </p>
              </div>

              <label className="customs-upload-btn">
                <Upload size={15} />
                Attach File
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleAttachment}
                />
              </label>

              {attachments[activeDocument.id] && (
                <div className="customs-attached-file">
                  <Paperclip size={15} />
                  <span>{attachments[activeDocument.id].name}</span>
                </div>
              )}
            </div>

            {savedMessage && (
              <div className="customs-success-message">
                <CheckCircle2 size={17} />
                {activeDocument.name} details saved successfully.
              </div>
            )}

            <div className="customs-form-actions">
              <span>
                <FileText size={15} />
                {activeDocument.id} · {activeDocument.name}
              </span>

              <button type="submit" className="customs-save-btn">
                <Save size={16} />
                Save Details
              </button>
            </div>
          </form>
        </main>
      </div>

      {/* FOOTER NAVIGATION */}
      <div className="customs-footer">
        <button
          type="button"
          className="customs-nav-btn"
          onClick={onPrevious}
        >
          <ArrowLeft size={16} />
          Previous: Pre-Shipment
        </button>

        <button
          type="button"
          className="customs-nav-btn customs-next-btn"
          onClick={onNext}
        >
          Next: Transportation
          <ArrowRight size={16} />
        </button>
      </div>

    </div>
  );
}
