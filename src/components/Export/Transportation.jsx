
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
  Paperclip,
  Send,
  Check
} from "lucide-react";

import "./Transportation.css";

const airDocument = {
  id: "E18",
  name: "Air Waybill (AWB)",
  mode: "Air",
  icon: Plane,
  description: "Air cargo transport document issued by the airline or freight forwarder.",
  fields: [
    { name: "shipperName", label: "Shipper Name", required: true },
    { name: "consigneeName", label: "Consignee Name", required: true },
    { name: "notifyParty", label: "Notify Party" },
    { name: "airlineName", label: "Preferred Airline" },
    { name: "originAirport", label: "Airport of Departure", required: true },
    { name: "destinationAirport", label: "Airport of Destination", required: true },
    { name: "productDescription", label: "Description of Goods", type: "textarea", required: true },
    { name: "numberOfPackages", label: "Number of Packages", type: "number", required: true },
    { name: "grossWeight", label: "Gross Weight" },
    { name: "dimensions", label: "Package Dimensions" },
    { name: "handlingInstructions", label: "Special Handling Instructions", type: "textarea" },
    { name: "requestedDepartureDate", label: "Requested Departure Date", type: "date" }
  ],
  reviewFields: [
    { name: "awbNumber", label: "AWB Number", required: true },
    { name: "awbDate", label: "AWB Issue Date", type: "date", required: true },
    { name: "airlineName", label: "Airline Name", required: true },
    { name: "flightNumber", label: "Flight Number" },
    { name: "originAirport", label: "Airport of Departure" },
    { name: "destinationAirport", label: "Airport of Destination" },
    { name: "departureDate", label: "Departure Date", type: "date" },
    { name: "arrivalDate", label: "Expected Arrival Date", type: "date" },
    { name: "numberOfPackages", label: "Number of Packages", type: "number" },
    { name: "grossWeight", label: "Gross Weight" },
    { name: "chargeableWeight", label: "Chargeable Weight" },
    { name: "freightCharges", label: "Freight Charges", type: "number" },
    { name: "currency", label: "Currency", type: "select", options: ["USD", "EUR", "INR", "GBP"] }
  ]
};

const seaDocument = {
  id: "E19",
  name: "Ocean Bill of Lading",
  mode: "Sea",
  icon: Ship,
  description: "Ocean cargo transport document issued by the shipping line or freight forwarder.",
  fields: [
    { name: "shipperName", label: "Shipper Name", required: true },
    { name: "consigneeName", label: "Consignee Name", required: true },
    { name: "notifyParty", label: "Notify Party" },
    { name: "shippingLine", label: "Preferred Shipping Line" },
    { name: "portOfLoading", label: "Port of Loading", required: true },
    { name: "portOfDischarge", label: "Port of Discharge", required: true },
    { name: "placeOfDelivery", label: "Place of Delivery" },
    { name: "productDescription", label: "Description of Goods", type: "textarea", required: true },
    { name: "numberOfPackages", label: "Number of Packages", type: "number", required: true },
    { name: "grossWeight", label: "Gross Weight" },
    { name: "containerType", label: "Container Type" },
    { name: "containerNumber", label: "Container Number" },
    { name: "sealNumber", label: "Seal Number" },
    { name: "freightTerms", label: "Freight Terms", type: "select", options: ["Prepaid", "Collect"] },
    { name: "specialInstructions", label: "Special Shipping Instructions", type: "textarea" },
    { name: "requestedDepartureDate", label: "Requested Departure Date", type: "date" }
  ],
  reviewFields: [
    { name: "blNumber", label: "Bill of Lading Number", required: true },
    { name: "blDate", label: "B/L Issue Date", type: "date", required: true },
    { name: "shippingLine", label: "Shipping Line", required: true },
    { name: "bookingNumber", label: "Booking Number" },
    { name: "vesselName", label: "Vessel Name" },
    { name: "voyageNumber", label: "Voyage Number" },
    { name: "portOfLoading", label: "Port of Loading" },
    { name: "portOfDischarge", label: "Port of Discharge" },
    { name: "placeOfDelivery", label: "Place of Delivery" },
    { name: "departureDate", label: "Departure Date", type: "date" },
    { name: "arrivalDate", label: "Expected Arrival Date", type: "date" },
    { name: "containerNumber", label: "Container Number" },
    { name: "sealNumber", label: "Seal Number" },
    { name: "numberOfPackages", label: "Number of Packages", type: "number" },
    { name: "grossWeight", label: "Gross Weight" },
    { name: "freightTerms", label: "Freight Terms", type: "select", options: ["Prepaid", "Collect"] }
  ]
};

export default function Transportation({
  shipment,
  onUpdateDocument,
  onBack,
  onPrevious,
  onNext
}) {
  const transportMode = String(shipment?.transport || "Air").toLowerCase();
  const isSea = transportMode.includes("sea") || transportMode.includes("ocean");

  const activeDocument = isSea ? seaDocument : airDocument;
  const ActiveIcon = activeDocument.icon;
  const documentId = activeDocument.id;

  const [showDocument, setShowDocument] = useState(false);
  const [activeTab, setActiveTab] = useState("instructions");
  const [instructionData, setInstructionData] = useState({});
  const [reviewData, setReviewData] = useState({});
  const [attachment, setAttachment] = useState(null);
  const [savedMessage, setSavedMessage] = useState("");

  const savedDocument = shipment?.documents?.[documentId] || {};
  const status = savedDocument.status || "Pending";

  useEffect(() => {
    const saved = shipment?.documents?.[documentId] || {};

    setInstructionData(saved.instructionData || {});
    setReviewData(saved.reviewData || {});
    setAttachment(saved.attachment || null);
    setShowDocument(false);
    setActiveTab("instructions");
    setSavedMessage("");
  }, [shipment?.id, documentId]);

  const handleBackToShipment = () => {
    setShowDocument(false);
    setSavedMessage("");
  };

  const handleInstructionChange = (name, value) => {
    setInstructionData(previous => ({
      ...previous,
      [name]: value
    }));
    setSavedMessage("");
  };

  const handleReviewChange = (name, value) => {
    setReviewData(previous => ({
      ...previous,
      [name]: value
    }));
    setSavedMessage("");
  };

  const handleAttachment = event => {
    const file = event.target.files?.[0];
    if (!file) return;

    setAttachment({
      name: file.name,
      size: file.size,
      type: file.type
    });

    setSavedMessage("");
    event.target.value = "";
  };

  const updateDocument = data => {
    if (!onUpdateDocument) {
      setSavedMessage("Unable to save. Shipment connection is missing.");
      return false;
    }

    onUpdateDocument(documentId, data);
    return true;
  };

  const handleSubmitInstructions = event => {
    event.preventDefault();

    const success = updateDocument({
      ...savedDocument,
      instructionData,
      status: "Requested",
      requestedAt: new Date().toISOString()
    });

    if (success) {
      setSavedMessage("Shipping Instructions submitted successfully.");
    }
  };

  const handleSaveReview = event => {
    event.preventDefault();

    if (!attachment) {
      setSavedMessage(`Please upload the ${activeDocument.name} first.`);
      return;
    }

    const success = updateDocument({
      ...savedDocument,
      instructionData,
      reviewData,
      attachment,
      status: "Uploaded",
      uploadedAt: new Date().toISOString()
    });

    if (success) {
      setSavedMessage("Document details saved. Please review and confirm.");
    }
  };

  const handleConfirm = () => {
    if (!attachment) {
      setSavedMessage("Please upload the transport document first.");
      return;
    }

    const requiredFields = activeDocument.reviewFields.filter(
      field => field.required
    );

    const missingField = requiredFields.find(
      field => !reviewData[field.name]?.toString().trim()
    );

    if (missingField) {
      setSavedMessage(`Please enter ${missingField.label}.`);
      return;
    }

    const success = updateDocument({
      ...savedDocument,
      instructionData,
      reviewData,
      attachment,
      status: "Confirmed",
      confirmedAt: new Date().toISOString()
    });

    if (success) {
      setSavedMessage(`${activeDocument.name} confirmed successfully.`);
    }
  };

  const renderFields = (fields, values, changeHandler) =>
    fields.map(field => {
      const fieldId = `${documentId}-${field.name}-${activeTab}`;

      const commonProps = {
        id: fieldId,
        name: field.name,
        required: Boolean(field.required),
        value: values[field.name] || "",
        placeholder: `Enter ${field.label.toLowerCase()}`,
        onChange: event => changeHandler(field.name, event.target.value)
      };

      return (
        <div className="transport-field" key={field.name}>
          <label htmlFor={fieldId}>
            {field.label}
            {field.required && <span className="transport-required"> *</span>}
          </label>

          {field.type === "textarea" ? (
            <textarea {...commonProps} rows={3} />
          ) : field.type === "select" ? (
            <select {...commonProps}>
              <option value="">Select {field.label}</option>
              {field.options.map(option => (
                <option value={option} key={option}>{option}</option>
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
    });

  return (
    <div className="transport-page">

      {!showDocument ? (
        <>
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

              <h2>{isSea ? "Sea Shipment" : "Air Shipment"}</h2>

              <p>
                Manage your {isSea ? "ocean" : "air"} shipment and its transport document.
              </p>
            </div>
          </div>

          <div className="shipment-overview-card">
            <div className="shipment-overview-heading">
              <div className="transport-heading-icon">
                <ActiveIcon size={22} />
              </div>

              <div>
                <span>TRANSPORTATION / {activeDocument.mode.toUpperCase()}</span>
                <h3>{isSea ? "Sea Shipment" : "Air Shipment"}</h3>
                <p>
                  {isSea
                    ? "Manage sea cargo transportation and its Bill of Lading."
                    : "Manage air cargo transportation and its Air Waybill."}
                </p>
              </div>
            </div>

            <div className="shipment-details-grid">
              <div>
                <span>Shipment ID</span>
                <strong>{shipment?.shipmentId || shipment?.id || "—"}</strong>
              </div>

              <div>
                <span>Transport Mode</span>
                <strong>{activeDocument.mode}</strong>
              </div>

              <div>
                <span>Buyer</span>
                <strong>{shipment?.buyerName || shipment?.buyer || "—"}</strong>
              </div>

              <div>
                <span>Product</span>
                <strong>{shipment?.product || "—"}</strong>
              </div>

              <div>
                <span>Quantity</span>
                <strong>{shipment?.quantity || "—"}</strong>
              </div>

              <div>
                <span>Document Status</span>
                <strong>{status}</strong>
              </div>
            </div>

            <div className="shipment-document-section">
              <div>
                <span className="transport-eyebrow">{documentId} TRANSPORT DOCUMENT</span>
                <h3>{activeDocument.name}</h3>
                <p>{activeDocument.description}</p>
              </div>

              <button
                type="button"
                className="transport-save-btn"
                onClick={() => {
                  setShowDocument(true);
                  setActiveTab("instructions");
                  setSavedMessage("");
                }}
              >
                Open {activeDocument.name}
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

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
        </>
      ) : (
        <>
          <div className="transport-header">
            <div>
              <button
                type="button"
                className="transport-back-btn"
                onClick={handleBackToShipment}
              >
                <ArrowLeft size={16} />
                Back to {isSea ? "Sea Shipment" : "Air Shipment"}
              </button>

              <span className="transport-eyebrow">
                EXPORT DOCUMENTATION / TRANSPORTATION / {documentId}
              </span>

              <h2>{activeDocument.name}</h2>
              <p>Manage shipping instructions and the received transport document.</p>
            </div>

            <div className="transport-progress-info">
              <strong>{status === "Confirmed" ? "1 of 1 completed" : "0 of 1 completed"}</strong>
              <div className="transport-progress-track">
                <span style={{ width: status === "Confirmed" ? "100%" : "0%" }} />
              </div>
            </div>
          </div>

          <div className="transport-layout">
            <aside className="transport-sidebar">
              <div className="transport-sidebar-heading">
                <span>TRANSPORT DOCUMENT</span>
                <strong>{activeDocument.mode} Shipment</strong>
              </div>

              <div className="transport-document-tab active">
                <span className="transport-tab-icon">
                  <ActiveIcon size={18} />
                </span>

                <span className="transport-tab-text">
                  <small>{documentId}</small>
                  <strong>{activeDocument.name}</strong>
                  <small>{status}</small>
                </span>

                {status === "Confirmed" && (
                  <CheckCircle2 size={17} className="transport-tab-check" />
                )}
              </div>
            </aside>

            <main className="transport-form-card">
              <div className="transport-form-heading">
                <div className="transport-heading-icon">
                  <ActiveIcon size={21} />
                </div>

                <div>
                  <span>{documentId} DOCUMENT · {activeDocument.mode.toUpperCase()}</span>
                  <h3>{activeDocument.name}</h3>
                  <p>{activeDocument.description}</p>
                </div>
              </div>

              <div className="transport-tabs">
                <button
                  type="button"
                  className={activeTab === "instructions" ? "active" : ""}
                  onClick={() => {
                    setActiveTab("instructions");
                    setSavedMessage("");
                  }}
                >
                  <Send size={15} />
                  Shipping Instructions
                </button>

                <button
                  type="button"
                  className={activeTab === "received" ? "active" : ""}
                  onClick={() => {
                    setActiveTab("received");
                    setSavedMessage("");
                  }}
                >
                  <FileText size={15} />
                  Received Document
                </button>
              </div>

              {activeTab === "instructions" ? (
                <form onSubmit={handleSubmitInstructions}>
                  <div className="transport-instruction-note">
                    <Send size={17} />
                    <div>
                      <strong>Send Shipping Instructions</strong>
                      <p>
                        Enter cargo and route details to share with your
                        airline, shipping line or freight forwarder.
                      </p>
                    </div>
                  </div>

                  <div className="transport-fields-grid">
                    {renderFields(activeDocument.fields, instructionData, handleInstructionChange)}
                  </div>

                  {savedMessage && (
                    <div className="transport-success-message">
                      <CheckCircle2 size={17} />
                      {savedMessage}
                    </div>
                  )}

                  <div className="transport-form-actions">
                    <span><FileText size={15} /> {documentId} · Shipping Instructions</span>
                    <button type="submit" className="transport-save-btn">
                      <Send size={16} />
                      Submit Instructions
                    </button>
                  </div>
                </form>
              ) : (
                <div>
                  <div className="transport-attachment-section">
                    <div>
                      <strong>Upload {activeDocument.name}</strong>
                      <p>Upload the issued document received from your airline, shipping line or forwarder.</p>
                    </div>

                    <label className="transport-upload-btn">
                      <Upload size={15} />
                      Upload File
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleAttachment}
                      />
                    </label>

                    {attachment && (
                      <div className="transport-attached-file">
                        <Paperclip size={15} />
                        {attachment.name}
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSaveReview}>
                    <div className="transport-instruction-note">
                      <FileText size={17} />
                      <div>
                        <strong>Review Received Document</strong>
                        <p>Check the uploaded document and enter its issued details below.</p>
                      </div>
                    </div>

                    <div className="transport-fields-grid">
                      {renderFields(activeDocument.reviewFields, reviewData, handleReviewChange)}
                    </div>

                    {savedMessage && (
                      <div className="transport-success-message">
                        <CheckCircle2 size={17} />
                        {savedMessage}
                      </div>
                    )}

                    <div className="transport-form-actions">
                      <span><FileText size={15} /> {documentId} · Received Document</span>
                      <button type="submit" className="transport-save-btn">
                        <Save size={16} />
                        Save Review Details
                      </button>
                    </div>
                  </form>

                  <div className="transport-form-actions">
                    <span>
                      {status === "Confirmed"
                        ? "Document confirmed"
                        : "Confirm after checking the uploaded document"}
                    </span>

                    <button
                      type="button"
                      className="transport-save-btn"
                      onClick={handleConfirm}
                      disabled={!attachment || status === "Confirmed"}
                    >
                      <Check size={16} />
                      Confirm Document
                    </button>
                  </div>
                </div>
              )}
            </main>
          </div>
        </>
      )}
    </div>
  );
}
