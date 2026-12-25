
import React, { useMemo } from "react";
import {
  ArrowLeft,
  Building2,
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  Trash2,
} from "lucide-react";

import "./CompanySetup.css";

const requiredDocuments = [
  {
    id: "E01",
    name: "IEC Certificate",
    description: "Import Export Code certificate issued by DGFT.",
  },
  {
    id: "E02",
    name: "GST Registration Certificate",
    description: "Valid GST registration certificate of the exporter.",
  },
  {
    id: "E03",
    name: "AD Code Registration Letter",
    description: "Bank-issued Authorised Dealer code registration letter.",
  },
];

function CompanySetup({
  shipments,
  selectedShipmentId,
  onSelectShipment,
  documents,
  onUpload,
  onRemove,
  onBack,
}) {
  const selectedShipment = useMemo(
    () => shipments.find(
      (item) => item.id === selectedShipmentId
    ),
    [shipments, selectedShipmentId]
  );

  const uploadedCount = requiredDocuments.filter(
    (doc) => documents?.[doc.id]?.status === "Uploaded"
  ).length;

  const progress = Math.round(
    (uploadedCount / requiredDocuments.length) * 100
  );

  return (
    <div className="company-setup-page">

      {/* HEADER - DUPLICATE TITLE REMOVED */}
      <div className="company-setup-header">
        <div>
          <button className="company-back-button" onClick={onBack}>
            <ArrowLeft size={17} />
            Back to Export
          </button>
        </div>

        <div className="company-header-icon">
          <Building2 size={28} />
        </div>
      </div>

      {/* PROGRESS */}
      <div className="company-progress-card">
        <div className="company-progress-top">
          <div>
            <span className="company-section-label">
              COMPANY SETUP DOCUMENTS
            </span>

            <h2>Document Completion</h2>

            <p>
              {uploadedCount} of {requiredDocuments.length} documents uploaded
            </p>
          </div>

          <div className="company-progress-number">
            {progress}%
          </div>
        </div>

        <div className="company-progress-track">
          <div
            className="company-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* SHIPMENT SELECTION */}
      <div className="company-shipment-card">
        <div className="company-card-heading">
          <h2>Select Export Shipment</h2>
          <p>Select a shipment to manage its company documents.</p>
        </div>

        <select
          className="company-shipment-select"
          value={selectedShipmentId}
          onChange={(event) => onSelectShipment(event.target.value)}
        >
          <option value="">Select a shipment</option>

          {shipments.map((shipment) => (
            <option key={shipment.id} value={shipment.id}>
              {shipment.id} - {shipment.buyer}
            </option>
          ))}
        </select>

        {selectedShipment && (
          <div className="company-shipment-summary">
            <div>
              <span>BUYER</span>
              <strong>{selectedShipment.buyer || "-"}</strong>
            </div>

            <div>
              <span>DESTINATION</span>
              <strong>{selectedShipment.country || "-"}</strong>
            </div>

            <div>
              <span>PRODUCT</span>
              <strong>{selectedShipment.product || "-"}</strong>
            </div>

            <div>
              <span>QUANTITY</span>
              <strong>{selectedShipment.quantity || "-"}</strong>
            </div>

            <div>
              <span>ORDER VALUE</span>
              <strong>
                {selectedShipment.value || "-"}{" "}
                {selectedShipment.currency || ""}
              </strong>
            </div>

            <div>
              <span>SHIPMENT ID</span>
              <strong>{selectedShipment.id}</strong>
            </div>
          </div>
        )}
      </div>

      {/* DOCUMENTS */}
      <div className="company-documents-section">
        <div className="company-documents-heading">
          <div>
            <h2>Required Documents</h2>
            <p>Upload the following mandatory company documents.</p>
          </div>

          <span className="company-required-tag">
            3 Required
          </span>
        </div>

        {!selectedShipment ? (
          <p className="export-note">
            Select a shipment to view and upload company documents.
          </p>
        ) : (
          <div className="company-document-list">
            {requiredDocuments.map((doc) => {
              const uploadedFile = documents?.[doc.id];

              return (
                <div className="company-document-card" key={doc.id}>
                  <div className="company-document-icon">
                    <FileText size={22} />
                  </div>

                  <div className="company-document-info">
                    <span className="company-document-code">
                      {doc.id}
                    </span>

                    <h3>{doc.name}</h3>
                    <p>{doc.description}</p>

                    {uploadedFile && (
                      <div className="company-uploaded-file">
                        <CheckCircle2 size={15} />
                        {uploadedFile.fileName}
                      </div>
                    )}
                  </div>

                  <div className="company-document-action">
                    {uploadedFile?.status === "Uploaded" ? (
                      <>
                        <span className="company-uploaded-status">
                          <CheckCircle2 size={15} />
                          Uploaded
                        </span>

                        <button
                          className="company-remove-button"
                          onClick={() => onRemove(doc.id)}
                          title="Remove document"
                        >
                          <Trash2 size={17} />
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="company-pending-status">
                          <Clock size={15} />
                          Pending
                        </span>

                        <label className="company-upload-button">
                          <Upload size={16} />
                          Upload

                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            hidden
                            onChange={(event) => {
                              const file = event.target.files[0];

                              if (file) {
                                onUpload(doc.id, file);
                              }

                              event.target.value = "";
                            }}
                          />
                        </label>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default CompanySetup;
