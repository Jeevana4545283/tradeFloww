import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Upload,
  Trash2,
  CheckCircle2,
  Clock,
  Package,
  ClipboardList,
  FileCheck,
  Building2,
} from "lucide-react";

import "./OrdersContracts.css";

const documentList = [
  {
    id: "E05",
    name: "Quotation",
    description: "Price quotation sent by exporter to buyer.",
    requirement: "Important",
    uploadedBy: "Exporter",
  },
  {
    id: "E06",
    name: "Purchase Order",
    description: "Confirmed order document received from buyer.",
    requirement: "Required",
    uploadedBy: "Buyer",
  },
  {
    id: "E07",
    name: "Proforma Invoice",
    description: "Preliminary invoice sent by exporter to buyer.",
    requirement: "Important",
    uploadedBy: "Exporter",
  },
  {
    id: "E08",
    name: "Export Sales Contract",
    description: "Agreed terms and conditions between buyer and exporter.",
    requirement: "If applicable",
    uploadedBy: "Buyer & Exporter",
  },
  {
    id: "E09",
    name: "Letter of Credit (LC)",
    description: "Bank document confirming the payment arrangement.",
    requirement: "Conditional",
    uploadedBy: "Buyer's Bank",
  },
];

function OrdersContracts({
  shipments = [],
  selectedShipmentId,
  onSelectShipment,
  selectedShipment,
  documents = {},
  onUpload,
  onRemove,
  onBack,
  onPrevious,
  onNext,
}) {
  const shipment = selectedShipment;

  const isLC = (shipment?.paymentMethod || shipment?.payment || shipment?.paymentTerms || "")
    .toString()
    .toLowerCase()
    .includes("lc");

  const visibleDocuments = documentList.filter((doc) => {
    if (doc.id === "E09") return isLC;
    return true;
  });

  const uploadedCount = visibleDocuments.filter(
    (doc) => documents?.[doc.id]
  ).length;

  const requiredUploaded = Boolean(documents?.E06);

  const handleFileChange = (event, docId) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Please upload only PDF, JPG or PNG files.");
      event.target.value = "";
      return;
    }

    if (onUpload) {
      onUpload(docId, file);
    }

    event.target.value = "";
  };

  const getDocument = (docId) => documents?.[docId];

  return (
    <div className="order-page">
      {/* Header */}
      
        

      {/* Overview Cards */}
      <div className="order-stats-grid">
        <div className="order-stat-card">
          <div className="order-stat-icon purple">
            <ClipboardList size={21} />
          </div>
          <div>
            <span>Total Orders</span>
            <h2>{shipments.length}</h2>
          </div>
        </div>

        <div className="order-stat-card">
          <div className="order-stat-icon green">
            <FileCheck size={21} />
          </div>
          <div>
            <span>Documents Uploaded</span>
            <h2>{uploadedCount}</h2>
          </div>
        </div>

        <div className="order-stat-card">
          <div className="order-stat-icon orange">
            <Clock size={21} />
          </div>
          <div>
            <span>Documents Pending</span>
            <h2>{visibleDocuments.length - uploadedCount}</h2>
          </div>
        </div>

        <div className="order-stat-card">
          <div className="order-stat-icon blue">
            <Package size={21} />
          </div>
          <div>
            <span>Purchase Order</span>
            <h2>{requiredUploaded ? "Uploaded" : "Pending"}</h2>
          </div>
        </div>
      </div>

      {/* Shipment Selection */}
      <div className="order-section">
        <div className="order-section-heading">
          <div>
            <h2>Select Export Order</h2>
            <p>Select a shipment to manage its order documents.</p>
          </div>
        </div>

        <div className="order-select-wrapper">
          <label htmlFor="order-shipment-select">Shipment</label>

          <select
            id="order-shipment-select"
            value={selectedShipmentId || ""}
            onChange={(event) => onSelectShipment?.(event.target.value)}
          >
            <option value="">Select a shipment</option>

            {shipments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.id} - {item.buyer || item.buyerName || item.companyName || "Buyer"}
              </option>
            ))}
          </select>
        </div>

        {!shipment && (
          <div className="order-empty-state">
            <Package size={34} />
            <h3>No shipment selected</h3>
            <p>Please select an export shipment to view its order details and upload documents.</p>
          </div>
        )}
      </div>

      {/* Order Details */}
      {shipment && (
        <>
          <div className="order-section">
            <div className="order-section-heading">
              <div>
                <h2>Order Details</h2>
                <p>Basic information about the selected export order.</p>
              </div>

              <span className="order-shipment-id">
                {shipment.id}
              </span>
            </div>

            <div className="order-details-grid">
              <div className="order-detail-item">
                <span>Buyer / Company</span>
                <strong>
                  {shipment.buyer || shipment.buyerName || shipment.companyName || "Not provided"}
                </strong>
              </div>

              <div className="order-detail-item">
                <span>Order Date</span>
                <strong>
                  {shipment.orderDate || shipment.date || "Not provided"}
                </strong>
              </div>

              <div className="order-detail-item">
                <span>Product</span>
                <strong>
                  {shipment.product || shipment.productName || "Not provided"}
                </strong>
              </div>

              <div className="order-detail-item">
                <span>Quantity</span>
                <strong>
                  {shipment.quantity || "Not provided"}
                </strong>
              </div>

              <div className="order-detail-item">
                <span>Total Amount</span>
                <strong>
                  {shipment.amount || shipment.totalAmount || "Not provided"}
                </strong>
              </div>

              <div className="order-detail-item">
                <span>Payment Terms</span>
                <strong>
                  {shipment.paymentMethod || shipment.payment || shipment.paymentTerms || "Not provided"}
                </strong>
              </div>
            </div>
          </div>

          {/* Documents */}
          <div className="order-section">
            <div className="order-section-heading">
              <div>
                <h2>Contracts & Documents</h2>
                <p>
                  Upload and manage all documents related to this export order.
                </p>
              </div>

              <span className="order-upload-count">
                {uploadedCount} / {visibleDocuments.length} Uploaded
              </span>
            </div>

            <div className="order-progress-track">
              <div
                className="order-progress-fill"
                style={{
                  width: `${
                    visibleDocuments.length
                      ? (uploadedCount / visibleDocuments.length) * 100
                      : 0
                  }%`,
                }}
              ></div>
            </div>

            <div className="order-document-list">
              {visibleDocuments.map((doc) => {
                const uploadedFile = getDocument(doc.id);

                return (
                  <div className="order-document-card" key={doc.id}>
                    <div className="order-document-top">
                      <div className="order-document-icon">
                        <FileText size={22} />
                      </div>

                      <div className="order-document-info">
                        <div className="order-document-title">
                          <h3>
                            {doc.id} – {doc.name}
                          </h3>

                          <span
                            className={`order-requirement ${
                              doc.requirement === "Required"
                                ? "required"
                                : doc.requirement === "Conditional"
                                ? "conditional"
                                : "optional"
                            }`}
                          >
                            {doc.requirement}
                          </span>
                        </div>

                        <p>{doc.description}</p>

                        <span className="order-uploaded-by">
                          Uploaded by: {doc.uploadedBy}
                        </span>
                      </div>

                      <div className="order-document-status">
                        {uploadedFile ? (
                          <span className="order-status uploaded">
                            <CheckCircle2 size={15} />
                            Uploaded
                          </span>
                        ) : (
                          <span className="order-status pending">
                            <Clock size={15} />
                            Pending
                          </span>
                        )}
                      </div>
                    </div>

                    {uploadedFile && (
                      <div className="order-file-details">
                        <div className="order-file-name">
                          <FileText size={17} />
                          <span title={uploadedFile.fileName}>
                            {uploadedFile.fileName}
                          </span>
                        </div>

                        <button
                          className="order-remove-btn"
                          onClick={() => onRemove?.(doc.id)}
                          type="button"
                        >
                          <Trash2 size={15} />
                          Remove
                        </button>
                      </div>
                    )}

                    <div className="order-document-actions">
                      <label
                        className="order-upload-btn"
                        htmlFor={`order-upload-${doc.id}`}
                      >
                        <Upload size={16} />
                        {uploadedFile ? "Replace Document" : "Upload Document"}
                      </label>

                      <input
                        id={`order-upload-${doc.id}`}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(event) =>
                          handleFileChange(event, doc.id)
                        }
                        hidden
                      />

                      <span className="order-file-hint">
                        PDF, JPG or PNG
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Footer Navigation */}
      <div className="order-footer">
        <button
          className="order-navigation-btn secondary"
          onClick={onPrevious}
          type="button"
        >
          <ArrowLeft size={17} />
          Previous: Company Setup
        </button>

        <button
          className="order-navigation-btn primary"
          onClick={onNext}
          type="button"
        >
          Next: Pre-Shipment
          <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}

export default OrdersContracts;