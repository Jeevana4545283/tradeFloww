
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
  Paperclip,
  Check,
  FileCheck
} from "lucide-react";

import "./CustomsClearance.css";

const documents = [
  {
    id: "E16",
    name: "CHA Authorisation Letter",
    description:
      "Create an authorisation letter allowing your Customs House Agent to handle export customs procedures.",
    icon: ShieldCheck,
    action: "generate",
    fields: [
      { name: "letterNumber", label: "Authorisation Letter Number" },
      { name: "letterDate", label: "Letter Date", type: "date" },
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
    description:
      "Upload the Shipping Bill received after your CHA files it with Customs. Review the details and confirm.",
    icon: ClipboardCheck,
    action: "upload",
    fields: [
      { name: "shippingBillNumber", label: "Shipping Bill Number", required: true },
      { name: "shippingBillDate", label: "Shipping Bill Date", type: "date", required: true },
      {
        name: "shippingBillType",
        label: "Shipping Bill Type",
        type: "select",
        options: [
          "Free Shipping Bill",
          "Drawback Shipping Bill",
          "Export Promotion Shipping Bill",
          "Other"
        ]
      },
      { name: "exporterName", label: "Exporter Name", required: true },
      { name: "iecNumber", label: "IEC Number", required: true },
      { name: "buyerName", label: "Buyer / Consignee Name", required: true },
      { name: "portOfLoading", label: "Port of Loading", required: true },
      { name: "destinationCountry", label: "Destination Country", required: true },
      { name: "customsLocation", label: "Customs Location / Port Code" },
      { name: "invoiceNumber", label: "Commercial Invoice Number" },
      { name: "invoiceValue", label: "Invoice Value", type: "number" },
      {
        name: "currency",
        label: "Currency",
        type: "select",
        options: ["USD", "EUR", "INR", "GBP"]
      },
      { name: "fobValue", label: "FOB Value", type: "number" },
      { name: "hsCode", label: "HS Code" },
      { name: "goodsDescription", label: "Description of Goods", type: "textarea", required: true },
      { name: "grossWeight", label: "Gross Weight" },
      { name: "netWeight", label: "Net Weight" },
      { name: "numberOfPackages", label: "Number of Packages", type: "number" },
      { name: "chaName", label: "CHA / Customs Broker" },
      {
        name: "leoStatus",
        label: "Let Export Order (LEO) Status",
        type: "select",
        options: ["Pending", "Granted", "On Hold", "Rejected"]
      },
      { name: "leoDate", label: "LEO Date", type: "date" },
      { name: "remarks", label: "Customs Remarks", type: "textarea" }
    ]
  }
];

export default function CustomsClearance({
  shipment,
  onUpdateDocument,
  onBack,
  onPrevious,
  onNext
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [formData, setFormData] = useState({});
  const [attachments, setAttachments] = useState({});
  const [savedMessage, setSavedMessage] = useState("");

  const activeDocument = documents[activeIndex];
  const ActiveIcon = activeDocument.icon;
  const currentForm = formData[activeDocument.id] || {};
  const currentAttachment = attachments[activeDocument.id];
  const currentDocument =
    shipment?.documents?.[activeDocument.id] || {};

  useEffect(() => {
    const savedDocuments = shipment?.documents || {};
    const initialForms = {};
    const initialAttachments = {};

    documents.forEach(doc => {
      initialForms[doc.id] = {
        ...(savedDocuments[doc.id]?.formData || {})
      };

      if (savedDocuments[doc.id]?.attachment) {
        initialAttachments[doc.id] =
          savedDocuments[doc.id].attachment;
      }
    });

    setFormData(initialForms);
    setAttachments(initialAttachments);
    setSavedMessage("");
  }, [shipment?.id]);

  const handleChange = (fieldName, value) => {
    setFormData(previous => ({
      ...previous,
      [activeDocument.id]: {
        ...(previous[activeDocument.id] || {}),
        [fieldName]: value
      }
    }));

    setSavedMessage("");
  };

  const handleAttachment = event => {
    const file = event.target.files?.[0];

    if (!file) return;

    const fileInfo = {
      name: file.name,
      size: file.size,
      type: file.type
    };

    setAttachments(previous => ({
      ...previous,
      E17: fileInfo
    }));

    setSavedMessage("");
    event.target.value = "";
  };

  const saveDocument = (documentId, data) => {
    if (!onUpdateDocument) {
      setSavedMessage("Unable to save. Shipment connection is missing.");
      return;
    }

    onUpdateDocument(documentId, data);
  };

  const handleGenerate = event => {
    event.preventDefault();

    const data = {
      formData: currentForm,
      status: "Generated",
      generatedAt: new Date().toISOString()
    };

    saveDocument("E16", data);
    setSavedMessage("CHA Authorisation Letter generated successfully.");
  };

  const handleSaveReview = event => {
    event.preventDefault();

    if (!currentAttachment) {
      setSavedMessage("Please upload the Shipping Bill first.");
      return;
    }

    saveDocument("E17", {
      formData: currentForm,
      attachment: currentAttachment,
      status: "Uploaded",
      uploadedAt: new Date().toISOString()
    });

    setSavedMessage("Shipping Bill details saved. Please review and confirm.");
  };

  const handleConfirm = () => {
    if (!currentAttachment) {
      setSavedMessage("Please upload the Shipping Bill first.");
      return;
    }

    saveDocument("E17", {
      formData: currentForm,
      attachment: currentAttachment,
      status: "Confirmed",
      confirmedAt: new Date().toISOString()
    });

    setSavedMessage("Shipping Bill reviewed and confirmed successfully.");
  };

  const getStatus = id =>
    shipment?.documents?.[id]?.status || "Pending";

  const completedCount = documents.filter(doc =>
    ["Generated", "Confirmed"].includes(getStatus(doc.id))
  ).length;

  const renderField = field => {
    const commonProps = {
      id: `${activeDocument.id}-${field.name}`,
      name: field.name,
      required: Boolean(field.required),
      value: currentForm[field.name] || "",
      onChange: event =>
        handleChange(field.name, event.target.value),
      placeholder: `Enter ${field.label.toLowerCase()}`
    };

    return (
      <div className="customs-field" key={field.name}>
        <label htmlFor={commonProps.id}>
          {field.label}
          {field.required && (
            <span className="customs-required"> *</span>
          )}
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
            Generate CHA authorisation and manage the Shipping Bill
            received from your customs broker.
          </p>
        </div>

        <div className="customs-progress-info">
          <strong>{completedCount} of 2 completed</strong>

          <div className="customs-progress-track">
            <span
              style={{
                width: `${completedCount * 50}%`
              }}
            />
          </div>
        </div>
      </div>

      <div className="customs-layout">

        <aside className="customs-sidebar">
          <div className="customs-sidebar-heading">
            <span>DOCUMENT CHECKLIST</span>
            <strong>02 Documents</strong>
          </div>

          {documents.map((doc, index) => {
            const Icon = doc.icon;
            const status = getStatus(doc.id);

            return (
              <button
                type="button"
                key={doc.id}
                className={`customs-document-tab ${
                  activeIndex === index ? "active" : ""
                }`}
                onClick={() => {
                  setActiveIndex(index);
                  setSavedMessage("");
                }}
              >
                <span className="customs-tab-icon">
                  <Icon size={18} />
                </span>

                <span className="customs-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.name}</strong>
                  <small>{status}</small>
                </span>

                {["Generated", "Confirmed"].includes(status) && (
                  <CheckCircle2
                    size={17}
                    className="customs-tab-check"
                  />
                )}
              </button>
            );
          })}
        </aside>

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

          {activeDocument.id === "E17" && (
            <div className="customs-attachment-section">
              <div>
                <strong>Upload Shipping Bill</strong>
                <p>
                  Upload the Shipping Bill received from your CHA
                  after customs filing.
                </p>
              </div>

              <label className="customs-upload-btn">
                <Upload size={15} />
                Upload File

                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleAttachment}
                />
              </label>

              {currentAttachment && (
                <div className="customs-attached-file">
                  <Paperclip size={15} />
                  <span>{currentAttachment.name}</span>
                </div>
              )}
            </div>
          )}

          <form
            onSubmit={
              activeDocument.action === "generate"
                ? handleGenerate
                : handleSaveReview
            }
          >
            <div className="customs-fields-grid">
              {activeDocument.fields.map(renderField)}
            </div>

            {activeDocument.id === "E17" && (
              <div className="customs-attachment-section">
                <div>
                  <strong>Review Shipping Bill Details</strong>
                  <p>
                    Check the uploaded document and correct the
                    details above before confirming.
                  </p>
                </div>
              </div>
            )}

            {savedMessage && (
              <div className="customs-success-message">
                <CheckCircle2 size={17} />
                {savedMessage}
              </div>
            )}

            <div className="customs-form-actions">
              <span>
                <FileText size={15} />
                {activeDocument.id} · {activeDocument.name}
              </span>

              <button
                type="submit"
                className="customs-save-btn"
              >
                {activeDocument.action === "generate" ? (
                  <>
                    <FileCheck size={16} />
                    Generate Letter
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    Save Review Details
                  </>
                )}
              </button>
            </div>
          </form>

          {activeDocument.id === "E17" && (
            <div className="customs-form-actions">
              <span>
                {getStatus("E17") === "Confirmed"
                  ? "Shipping Bill confirmed"
                  : "Confirm only after checking all details"}
              </span>

              <button
                type="button"
                className="customs-save-btn"
                onClick={handleConfirm}
                disabled={
                  !currentAttachment ||
                  getStatus("E17") === "Confirmed"
                }
              >
                <Check size={16} />
                Confirm Shipping Bill
              </button>
            </div>
          )}

        </main>
      </div>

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
