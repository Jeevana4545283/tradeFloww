
import React from "react";
import {
  ArrowLeft,
  Package,
  Building2,
  FileText,
  Ship,
  CalendarDays,
  Pencil,
  CheckCircle2,
  Clock,
} from "lucide-react";
import "./ShipmentDetails.css";

function ShipmentDetails({ shipment, onBack, onEdit }) {
  if (!shipment) {
    return (
      <div className="shipment-details-page">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={16} /> Back
        </button>
        <p>Shipment not found.</p>
      </div>
    );
  }

  const documents = Object.values(shipment.documents || {});
  const uploadedCount = documents.filter(
    (doc) => doc.status === "Uploaded"
  ).length;

  const totalDocuments = documents.length;

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="shipment-details-page">

      <div className="shipment-details-header">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={16} />
          Back to Shipments
        </button>

        <button className="edit-shipment-button" onClick={onEdit}>
          <Pencil size={16} />
          Edit Shipment
        </button>
      </div>

      <div className="shipment-title-section">
        <div>
          <span className="page-eyebrow">EXPORT MANAGEMENT</span>
          <h1>Shipment Details</h1>
          <p>View and manage your export shipment information.</p>
        </div>

        <span className="shipment-status">
          {shipment.status || "Pending"}
        </span>
      </div>

      <div className="shipment-id-card">
        <div className="shipment-id-icon">
          <Package size={24} />
        </div>

        <div>
          <span>SHIPMENT ID</span>
          <h2>{shipment.id}</h2>
        </div>

        <div className="shipment-id-date">
          <CalendarDays size={17} />
          {formatDate(shipment.date)}
        </div>
      </div>

      <div className="shipment-info-grid">

        <div className="shipment-info-card">
          <div className="shipment-card-heading">
            <Building2 size={19} />
            <h3>Buyer Information</h3>
          </div>

          <div className="shipment-info-row">
            <span>Buyer / Company</span>
            <strong>{shipment.buyer || "-"}</strong>
          </div>

          <div className="shipment-info-row">
            <span>Contact Person</span>
            <strong>{shipment.buyerContact || "-"}</strong>
          </div>

          <div className="shipment-info-row">
            <span>Email</span>
            <strong>{shipment.buyerEmail || "-"}</strong>
          </div>

          <div className="shipment-info-row">
            <span>Phone</span>
            <strong>{shipment.buyerPhone || "-"}</strong>
          </div>

          <div className="shipment-info-row">
            <span>Country</span>
            <strong>{shipment.country || "-"}</strong>
          </div>
        </div>

        <div className="shipment-info-card">
          <div className="shipment-card-heading">
            <Package size={19} />
            <h3>Product & Order Details</h3>
          </div>

          <div className="shipment-info-row">
            <span>Product</span>
            <strong>{shipment.product || "-"}</strong>
          </div>

          <div className="shipment-info-row">
            <span>Quantity</span>
            <strong>{shipment.quantity || "-"}</strong>
          </div>

          <div className="shipment-info-row">
            <span>Order Value</span>
            <strong>
              {shipment.value || "-"} {shipment.currency || ""}
            </strong>
          </div>

          <div className="shipment-info-row">
            <span>Payment Terms</span>
            <strong>{shipment.payment || "-"}</strong>
          </div>

          <div className="shipment-info-row">
            <span>Transport Mode</span>
            <strong>{shipment.transport || "-"}</strong>
          </div>
        </div>

        <div className="shipment-info-card">
          <div className="shipment-card-heading">
            <Ship size={19} />
            <h3>Logistics Information</h3>
          </div>

          <div className="shipment-info-row">
            <span>Destination</span>
            <strong>{shipment.country || "-"}</strong>
          </div>

          <div className="shipment-info-row">
            <span>Transport</span>
            <strong>{shipment.transport || "-"}</strong>
          </div>

          <div className="shipment-info-row">
            <span>Insurance Required</span>
            <strong>{shipment.insurance ? "Yes" : "No"}</strong>
          </div>

          <div className="shipment-info-row">
            <span>Insurance By Exporter</span>
            <strong>
              {shipment.insuranceByExporter ? "Yes" : "No"}
            </strong>
          </div>

          <div className="shipment-info-row">
            <span>Shipment Date</span>
            <strong>{formatDate(shipment.date)}</strong>
          </div>
        </div>

        <div className="shipment-info-card">
          <div className="shipment-card-heading">
            <FileText size={19} />
            <h3>Document Summary</h3>
          </div>

          <div className="document-summary-number">
            <strong>{uploadedCount}</strong>
            <span>Uploaded documents</span>
          </div>

          <div className="shipment-info-row">
            <span>Documents with upload records</span>
            <strong>{totalDocuments}</strong>
          </div>

          <div className="shipment-document-note">
            <Clock size={16} />
            Document totals will update as you upload files in the workflow.
          </div>
        </div>

      </div>
    </div>
  );
}

export default ShipmentDetails;
