
import React, { useEffect, useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Save,
  CheckCircle2,
  Receipt,
  Landmark,
  Upload,
  Paperclip
} from "lucide-react";

import "./PaymentClosing.css";

const documents = [
  {
    id: "E20",
    name: "Bill of Exchange",
    description: "Enter export payment and bill of exchange details.",
    icon: Receipt,
    fields: [
      { name: "billNumber", label: "Bill of Exchange Number", required: true },
      { name: "billDate", label: "Bill Date", type: "date", required: true },
      { name: "exporterName", label: "Drawer / Exporter Name", required: true },
      { name: "buyerName", label: "Drawee / Buyer Name", required: true },
      { name: "buyerAddress", label: "Buyer Address", type: "textarea" },
      { name: "bankName", label: "Presenting Bank" },
      { name: "bankReference", label: "Bank Reference Number" },
      { name: "invoiceNumber", label: "Related Invoice Number" },
      { name: "billAmount", label: "Bill Amount", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "EUR", "INR", "GBP"] },
      { name: "paymentType", label: "Payment Type", type: "select", options: ["Sight", "Usance", "Deferred Payment"] },
      { name: "dueDate", label: "Payment Due Date", type: "date" },
      { name: "acceptanceStatus", label: "Acceptance Status", type: "select", options: ["Pending", "Accepted", "Rejected"] },
      { name: "paymentStatus", label: "Payment Status", type: "select", options: ["Pending", "Partially Paid", "Paid"] },
      { name: "remarks", label: "Additional Remarks", type: "textarea" }
    ]
  },
  {
    id: "E21",
    name: "Electronic Bank Realisation Certificate (e-BRC)",
    description: "Enter export proceeds realization and bank certificate details.",
    icon: Landmark,
    fields: [
      { name: "brcNumber", label: "e-BRC Number", required: true },
      { name: "issueDate", label: "Certificate Issue Date", type: "date" },
      { name: "exporterName", label: "Exporter Name", required: true },
      { name: "iecNumber", label: "IEC Number", required: true },
      { name: "bankName", label: "Bank Name", required: true },
      { name: "bankBranch", label: "Bank Branch" },
      { name: "bankReference", label: "Bank Realisation Reference" },
      { name: "shippingBillNumber", label: "Shipping Bill Number", required: true },
      { name: "invoiceNumber", label: "Export Invoice Number" },
      { name: "buyerName", label: "Foreign Buyer Name" },
      { name: "country", label: "Buyer Country" },
      { name: "invoiceValue", label: "Export Invoice Value", type: "number" },
      { name: "realisedAmount", label: "Amount Realised", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "EUR", "INR", "GBP"] },
      { name: "realisationDate", label: "Realisation Date", type: "date" },
      { name: "outstandingAmount", label: "Outstanding Amount", type: "number" },
      { name: "realisationStatus", label: "Realisation Status", type: "select", options: ["Pending", "Partially Realised", "Fully Realised"] },
      { name: "remarks", label: "Additional Remarks", type: "textarea" }
    ]
  }
];

const STORAGE_KEY = "tradeflow_payment_closing";

export default function PaymentClosing({
  onBack,
  onPrevious,
  onFinish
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
      <div className="payment-field" key={field.name}>
        <label htmlFor={field.name}>
          {field.label}
          {field.required && <span className="payment-required"> *</span>}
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
    <div className="payment-page">

      {/* HEADER */}
      <div className="payment-header">
        <div>
          <button
            type="button"
            className="payment-back-btn"
            onClick={onBack}
          >
            <ArrowLeft size={16} />
            Export Overview
          </button>

          <span className="payment-eyebrow">
            EXPORT DOCUMENTATION / PAYMENT & CLOSING
          </span>

          <h2>Payment & Closing</h2>

          <p>
            Manage export payment realization and closing documents.
          </p>
        </div>

        <div className="payment-progress-info">
          <strong>{completedCount} of 2 completed</strong>
          <div className="payment-progress-track">
            <span style={{ width: `${completedCount * 50}%` }} />
          </div>
        </div>
      </div>

      {/* MAIN LAYOUT */}
      <div className="payment-layout">

        {/* SIDEBAR */}
        <aside className="payment-sidebar">
          <div className="payment-sidebar-heading">
            <span>DOCUMENT CHECKLIST</span>
            <strong>02 Documents</strong>
          </div>

          {documents.map((doc, index) => {
            const Icon = doc.icon;

            return (
              <button
                type="button"
                key={doc.id}
                className={`payment-document-tab ${
                  activeIndex === index ? "active" : ""
                }`}
                onClick={() => {
                  setActiveIndex(index);
                  setSavedMessage(false);
                }}
              >
                <span className="payment-tab-icon">
                  <Icon size={18} />
                </span>

                <span className="payment-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.name}</strong>
                </span>

                {savedDocuments[doc.id] && (
                  <CheckCircle2
                    size={17}
                    className="payment-tab-check"
                  />
                )}
              </button>
            );
          })}
        </aside>

        {/* FORM */}
        <main className="payment-form-card">
          <div className="payment-form-heading">
            <div className="payment-heading-icon">
              <ActiveIcon size={21} />
            </div>

            <div>
              <span>{activeDocument.id} DOCUMENT</span>
              <h3>{activeDocument.name}</h3>
              <p>{activeDocument.description}</p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="payment-fields-grid">
              {activeDocument.fields.map(renderField)}
            </div>

            {/* ATTACHMENT */}
            <div className="payment-attachment-section">
              <div>
                <strong>Supporting Document</strong>
                <p>Attach the issued payment or bank certificate copy.</p>
              </div>

              <label className="payment-upload-btn">
                <Upload size={15} />
                Attach File
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleAttachment}
                />
              </label>

              {attachments[activeDocument.id] && (
                <div className="payment-attached-file">
                  <Paperclip size={15} />
                  {attachments[activeDocument.id].name}
                </div>
              )}
            </div>

            {savedMessage && (
              <div className="payment-success-message">
                <CheckCircle2 size={17} />
                {activeDocument.name} details saved successfully.
              </div>
            )}

            <div className="payment-form-actions">
              <span>
                <FileText size={15} />
                {activeDocument.id} · {activeDocument.name}
              </span>

              <button type="submit" className="payment-save-btn">
                <Save size={16} />
                Save Details
              </button>
            </div>
          </form>
        </main>
      </div>

      {/* FOOTER */}
      <div className="payment-footer">
        <button
          type="button"
          className="payment-nav-btn"
          onClick={onPrevious}
        >
          <ArrowLeft size={16} />
          Previous: Transportation
        </button>

        <button
          type="button"
          className="payment-nav-btn payment-finish-btn"
          onClick={onFinish}
        >
          Finish Export
          <CheckCircle2 size={16} />
        </button>
      </div>

    </div>
  );
}
