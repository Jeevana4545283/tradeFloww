
import React, { useEffect, useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Save,
  CheckCircle2,
  Receipt,
  Package,
  Ship,
  ShieldCheck,
  ClipboardCheck,
  Globe
} from "lucide-react";

import "./PreShipment.css";

const documents = [
  {
    id: "E10",
    name: "Commercial Invoice",
    description: "Enter export invoice and buyer details.",
    icon: Receipt,
    fields: [
      { name: "invoiceNumber", label: "Invoice Number", required: true },
      { name: "invoiceDate", label: "Invoice Date", type: "date", required: true },
      { name: "buyerName", label: "Buyer Name", required: true },
      { name: "buyerAddress", label: "Buyer Address", type: "textarea", required: true },
      { name: "product", label: "Product Description", required: true },
      { name: "quantity", label: "Quantity", required: true },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "totalAmount", label: "Total Invoice Amount", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "EUR", "INR", "GBP"] },
      { name: "paymentTerms", label: "Payment Terms" },
      { name: "deliveryTerms", label: "Delivery Terms" }
    ]
  },
  {
    id: "E11",
    name: "Packing List",
    description: "Enter package, weight and packing information.",
    icon: Package,
    fields: [
      { name: "packingListNumber", label: "Packing List Number", required: true },
      { name: "packingDate", label: "Packing Date", type: "date" },
      { name: "product", label: "Product Description", required: true },
      { name: "numberOfPackages", label: "Number of Packages", type: "number", required: true },
      { name: "packageType", label: "Package Type", placeholder: "Cartons / Bags / Pallets" },
      { name: "netWeight", label: "Net Weight" },
      { name: "grossWeight", label: "Gross Weight" },
      { name: "dimensions", label: "Package Dimensions" },
      { name: "marks", label: "Shipping Marks", type: "textarea" }
    ]
  },
  {
    id: "E12",
    name: "Booking Confirmation",
    description: "Enter shipping booking and vessel details.",
    icon: Ship,
    fields: [
      { name: "bookingNumber", label: "Booking Number", required: true },
      { name: "bookingDate", label: "Booking Date", type: "date" },
      { name: "shippingCompany", label: "Shipping Company", required: true },
      { name: "vesselName", label: "Vessel / Flight Name" },
      { name: "portOfLoading", label: "Port of Loading", required: true },
      { name: "portOfDischarge", label: "Port of Discharge", required: true },
      { name: "departureDate", label: "Expected Departure Date", type: "date" },
      { name: "arrivalDate", label: "Expected Arrival Date", type: "date" }
    ]
  },
  {
    id: "E13",
    name: "Pre-shipment Inspection Certificate",
    description: "Enter inspection agency and inspection results.",
    icon: ClipboardCheck,
    fields: [
      { name: "inspectionNumber", label: "Inspection Certificate Number", required: true },
      { name: "inspectionAgency", label: "Inspection Agency", required: true },
      { name: "inspectionDate", label: "Inspection Date", type: "date" },
      { name: "inspectionLocation", label: "Inspection Location" },
      { name: "product", label: "Product Inspected" },
      {
        name: "result",
        label: "Inspection Result",
        type: "select",
        options: ["Pending", "Passed", "Failed"]
      },
      { name: "remarks", label: "Inspection Remarks", type: "textarea" }
    ]
  },
  {
    id: "E14",
    name: "Marine Cargo Insurance Certificate",
    description: "Enter cargo insurance policy information.",
    icon: ShieldCheck,
    fields: [
      { name: "policyNumber", label: "Insurance Policy Number", required: true },
      { name: "insuranceCompany", label: "Insurance Company", required: true },
      { name: "policyDate", label: "Policy Date", type: "date" },
      { name: "insuredName", label: "Insured Name", required: true },
      { name: "insuredValue", label: "Insured Value", type: "number" },
      {
        name: "currency",
        label: "Currency",
        type: "select",
        options: ["USD", "EUR", "INR", "GBP"]
      },
      { name: "coverageType", label: "Coverage Type" },
      { name: "voyageDetails", label: "Voyage Details", type: "textarea" }
    ]
  },
  {
    id: "E15",
    name: "Certificate of Origin",
    description: "Enter country of origin and certificate details.",
    icon: Globe,
    fields: [
      { name: "certificateNumber", label: "Certificate Number", required: true },
      { name: "issueDate", label: "Issue Date", type: "date" },
      { name: "issuingAuthority", label: "Issuing Authority", required: true },
      { name: "countryOfOrigin", label: "Country of Origin", required: true },
      { name: "exporterName", label: "Exporter Name", required: true },
      { name: "buyerName", label: "Buyer Name", required: true },
      { name: "productDescription", label: "Product Description", required: true },
      { name: "hsCode", label: "HS Code" }
    ]
  }
];

const STORAGE_KEY = "tradeflow_pre_shipment";

export default function PreShipment({
  onBack,
  onPrevious,
  onNext
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [formData, setFormData] = useState({});
  const [savedDocuments, setSavedDocuments] = useState({});
  const [savedMessage, setSavedMessage] = useState(false);

  const activeDocument = documents[activeIndex];
  const ActiveIcon = activeDocument.icon;

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "{}"
      );

      setFormData(saved.formData || {});
      setSavedDocuments(saved.savedDocuments || {});
    } catch {
      setFormData({});
      setSavedDocuments({});
    }
  }, []);

  const currentForm = formData[activeDocument.id] || {};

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
        savedDocuments: updatedSaved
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
      required: field.required || false,
      value: currentForm[field.name] || "",
      onChange: event =>
        handleChange(field.name, event.target.value),
      placeholder: field.placeholder || `Enter ${field.label.toLowerCase()}`
    };

    return (
      <div className="pre-field" key={field.name}>
        <label htmlFor={field.name}>
          {field.label}
          {field.required && <span className="required-star"> *</span>}
        </label>

        {field.type === "textarea" ? (
          <textarea
            {...commonProps}
            rows={3}
          />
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
    <div className="pre-shipment-page">

      {/* HEADER */}
      <div className="pre-shipment-header">
        <div className="pre-header-left">
          <button
            className="pre-back-btn"
            onClick={onBack}
            type="button"
          >
            <ArrowLeft size={16} />
            Export Overview
          </button>

          <span className="pre-eyebrow">
            EXPORT DOCUMENTATION / PRE-SHIPMENT
          </span>

          <h2>Pre-Shipment Documents</h2>

          <p>
            Complete the required information for your export shipment.
          </p>
        </div>

        <div className="pre-progress-info">
          <strong>{completedCount} of 6 completed</strong>

          <div className="pre-progress-track">
            <span
              style={{
                width: `${(completedCount / documents.length) * 100}%`
              }}
            />
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="pre-layout">

        {/* DOCUMENT SIDEBAR */}
        <aside className="pre-sidebar">
          <div className="pre-sidebar-heading">
            <span>DOCUMENT CHECKLIST</span>
            <strong>06 Documents</strong>
          </div>

          {documents.map((doc, index) => {
            const Icon = doc.icon;
            const isActive = activeIndex === index;
            const isSaved = savedDocuments[doc.id];

            return (
              <button
                type="button"
                key={doc.id}
                className={`pre-document-tab ${
                  isActive ? "active" : ""
                }`}
                onClick={() => {
                  setActiveIndex(index);
                  setSavedMessage(false);
                }}
              >
                <span className="pre-tab-icon">
                  <Icon size={18} />
                </span>

                <span className="pre-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.name}</strong>
                </span>

                {isSaved && (
                  <CheckCircle2
                    className="pre-tab-check"
                    size={17}
                  />
                )}
              </button>
            );
          })}
        </aside>

        {/* FORM */}
        <main className="pre-form-card">
          <div className="pre-form-heading">
            <div className="pre-heading-icon">
              <ActiveIcon size={21} />
            </div>

            <div>
              <span>{activeDocument.id} DOCUMENT</span>
              <h3>{activeDocument.name}</h3>
              <p>{activeDocument.description}</p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="pre-fields-grid">
              {activeDocument.fields.map(renderField)}
            </div>

            {savedMessage && (
              <div className="pre-success-message">
                <CheckCircle2 size={17} />
                {activeDocument.name} details saved successfully.
              </div>
            )}

            <div className="pre-form-actions">
              <span>
                <FileText size={15} />
                {activeDocument.id} · {activeDocument.name}
              </span>

              <button
                type="submit"
                className="pre-save-btn"
              >
                <Save size={16} />
                Save Details
              </button>
            </div>
          </form>
        </main>
      </div>

      {/* BOTTOM NAVIGATION */}
      <div className="pre-footer">
        <button
          type="button"
          className="pre-nav-btn"
          onClick={onPrevious}
        >
          <ArrowLeft size={16} />
          Previous: Orders & Contracts
        </button>

        <button
          type="button"
          className="pre-nav-btn pre-next-btn"
          onClick={onNext}
        >
          Next: Customs Clearance
          <ArrowRight size={16} />
        </button>
      </div>

    </div>
  );
}
