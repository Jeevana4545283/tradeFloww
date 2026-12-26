
import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Save,
  CheckCircle2,
  Receipt,
  Package,
  Globe,
  ShieldCheck,
  ClipboardCheck,
  FileCheck,
} from "lucide-react";

import "./PreShipment.css";

const documents = [
  {
    id: "I10",
    title: "Commercial Invoice",
    subtitle: "Invoice details provided by the overseas supplier.",
    icon: Receipt,
    fields: [
      { name: "invoiceNumber", label: "Invoice Number", required: true },
      { name: "invoiceDate", label: "Invoice Date", type: "date", required: true },
      { name: "exporterName", label: "Exporter / Supplier Name", required: true },
      { name: "importerName", label: "Importer Name", required: true },
      { name: "exporterAddress", label: "Exporter Address", type: "textarea" },
      { name: "importerAddress", label: "Importer Address", type: "textarea" },
      { name: "productName", label: "Product Name", required: true },
      { name: "hsCode", label: "HS Code" },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit", type: "select", options: ["Pieces", "Kg", "MT", "Litres", "Boxes", "Units"] },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP", "AED", "CNY"] },
      { name: "totalValue", label: "Total Invoice Value", type: "number" },
      { name: "freightCharges", label: "Freight Charges", type: "number" },
      { name: "insuranceCharges", label: "Insurance Charges", type: "number" },
      { name: "paymentTerms", label: "Payment Terms" },
      { name: "deliveryTerms", label: "Delivery Terms / Incoterms" },
    ],
  },
  {
    id: "I11",
    title: "Packing List",
    subtitle: "Package, quantity and weight information for the shipment.",
    icon: Package,
    fields: [
      { name: "packingListNumber", label: "Packing List Number", required: true },
      { name: "packingDate", label: "Packing Date", type: "date", required: true },
      { name: "exporterName", label: "Exporter Name", required: true },
      { name: "importerName", label: "Importer Name", required: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "packageType", label: "Package Type", type: "select", options: ["Cartons", "Wooden Boxes", "Pallets", "Bags", "Drums", "Crates", "Other"] },
      { name: "numberOfPackages", label: "Number of Packages", type: "number", required: true },
      { name: "netWeight", label: "Net Weight (kg)", type: "number" },
      { name: "grossWeight", label: "Gross Weight (kg)", type: "number" },
      { name: "totalVolume", label: "Total Volume (CBM)", type: "number" },
      { name: "dimensions", label: "Package Dimensions" },
      { name: "marksNumbers", label: "Shipping Marks & Numbers", type: "textarea" },
      { name: "containerNumber", label: "Container Number" },
      { name: "remarks", label: "Additional Remarks", type: "textarea" },
    ],
  },
  {
    id: "I12",
    title: "Certificate of Origin",
    subtitle: "Details identifying the country where goods originate.",
    icon: Globe,
    fields: [
      { name: "certificateNumber", label: "Certificate Number", required: true },
      { name: "issueDate", label: "Issue Date", type: "date", required: true },
      { name: "issuingAuthority", label: "Issuing Authority", required: true },
      { name: "countryOfOrigin", label: "Country of Origin", required: true },
      { name: "exporterName", label: "Exporter Name", required: true },
      { name: "importerName", label: "Importer Name", required: true },
      { name: "productDescription", label: "Product Description", type: "textarea", required: true },
      { name: "hsCode", label: "HS Code" },
      { name: "invoiceNumber", label: "Related Invoice Number" },
      { name: "originCriteria", label: "Origin Criteria" },
      { name: "destinationCountry", label: "Destination Country" },
      { name: "remarks", label: "Remarks", type: "textarea" },
    ],
  },
  {
    id: "I13",
    title: "Insurance Certificate",
    subtitle: "Cargo insurance policy details for imported goods.",
    icon: ShieldCheck,
    fields: [
      { name: "policyNumber", label: "Policy / Certificate Number", required: true },
      { name: "issueDate", label: "Issue Date", type: "date", required: true },
      { name: "insuranceCompany", label: "Insurance Company", required: true },
      { name: "insuredName", label: "Insured / Importer Name", required: true },
      { name: "supplierName", label: "Supplier Name" },
      { name: "insuredValue", label: "Insured Value", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP", "AED", "CNY"] },
      { name: "coverageType", label: "Coverage Type", type: "select", options: ["All Risks", "Named Perils", "Institute Cargo Clauses A", "Institute Cargo Clauses B", "Institute Cargo Clauses C", "Other"] },
      { name: "transportMode", label: "Transport Mode", type: "select", options: ["Sea", "Air", "Road", "Rail"] },
      { name: "voyageDetails", label: "Voyage Details", type: "textarea" },
      { name: "departureDate", label: "Departure Date", type: "date" },
      { name: "arrivalDate", label: "Expected Arrival Date", type: "date" },
      { name: "remarks", label: "Remarks", type: "textarea" },
    ],
  },
  {
    id: "I14",
    title: "Inspection Certificate",
    subtitle: "Inspection results and details provided by the inspection agency.",
    icon: ClipboardCheck,
    fields: [
      { name: "certificateNumber", label: "Inspection Certificate Number", required: true },
      { name: "inspectionAgency", label: "Inspection Agency", required: true },
      { name: "inspectionDate", label: "Inspection Date", type: "date", required: true },
      { name: "inspectionLocation", label: "Inspection Location" },
      { name: "productName", label: "Product Name", required: true },
      { name: "quantityInspected", label: "Quantity Inspected", type: "number" },
      { name: "inspectionType", label: "Inspection Type", type: "select", options: ["Quality Inspection", "Quantity Inspection", "Pre-shipment Inspection", "Other"] },
      { name: "result", label: "Inspection Result", type: "select", options: ["Passed", "Failed", "Pending"] },
      { name: "inspectorName", label: "Inspector Name" },
      { name: "remarks", label: "Inspection Remarks", type: "textarea" },
    ],
  },
  {
    id: "I15",
    title: "Product Specification",
    subtitle: "Technical, quality and product identification details.",
    icon: FileCheck,
    fields: [
      { name: "productName", label: "Product Name", required: true },
      { name: "productCode", label: "Product Code / SKU" },
      { name: "hsCode", label: "HS Code" },
      { name: "category", label: "Product Category" },
      { name: "grade", label: "Product Grade / Quality" },
      { name: "material", label: "Material / Composition" },
      { name: "size", label: "Size / Dimensions" },
      { name: "standard", label: "Applicable Quality Standard" },
      { name: "countryOfOrigin", label: "Country of Origin" },
      { name: "quantity", label: "Order Quantity", type: "number" },
      { name: "unit", label: "Unit", type: "select", options: ["Pieces", "Kg", "MT", "Litres", "Boxes", "Units"] },
      { name: "technicalDetails", label: "Technical Specifications", type: "textarea" },
      { name: "qualityRequirements", label: "Quality Requirements", type: "textarea" },
      { name: "additionalRemarks", label: "Additional Remarks", type: "textarea" },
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

export default function PreShipment({
  selectedImportId = "default",
  onBack,
  onPrevious,
  onNext,
  inspectionRequired = false,
}) {
  const storageKey = `tradeflow_import_preshipment_${selectedImportId}`;

  const [activeIndex, setActiveIndex] = useState(0);
  const [formData, setFormData] = useState(emptyForm);
  const [savedDocs, setSavedDocs] = useState({});
  const [savedMessage, setSavedMessage] = useState(false);

  const visibleDocuments = documents.filter(
    (doc) => doc.id !== "I14" || inspectionRequired
  );

  const activeDocument = visibleDocuments[activeIndex];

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
  const completedCount = visibleDocuments.filter(
    (doc) => savedDocs[doc.id]
  ).length;

  return (
    <div className="import-pre-page">
      <div className="import-pre-header">
        <button className="import-pre-back" onClick={onBack}>
          <ArrowLeft size={17} />
          Back to Import
        </button>

        <div className="import-pre-heading">
          <div>
            <span className="import-pre-eyebrow">
              IMPORT PROCESS / I10–I15
            </span>
            <h1>Pre-Shipment</h1>
            <p>
              Manage supplier invoices, packing, origin, insurance and
              product information.
            </p>
          </div>

          <div className="import-pre-progress-info">
            <strong>{completedCount}/{visibleDocuments.length}</strong>
            <span>Documents saved</span>
          </div>
        </div>

        <div className="import-pre-progress-track">
          <span
            style={{
              width: `${(completedCount / visibleDocuments.length) * 100}%`,
            }}
          />
        </div>
      </div>

      <div className="import-pre-layout">
        <aside className="import-pre-sidebar">
          <h3>Pre-Shipment Documents</h3>
          <p>Choose a document to enter details.</p>

          {visibleDocuments.map((doc, index) => {
            const DocIcon = doc.icon;

            return (
              <button
                key={doc.id}
                className={`import-pre-tab ${
                  activeIndex === index ? "active" : ""
                }`}
                onClick={() => {
                  setActiveIndex(index);
                  setSavedMessage(false);
                }}
              >
                <span className="import-pre-tab-icon">
                  <DocIcon size={18} />
                </span>

                <span className="import-pre-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.title}</strong>
                </span>

                {savedDocs[doc.id] && (
                  <CheckCircle2
                    size={17}
                    className="import-pre-tab-check"
                  />
                )}
              </button>
            );
          })}
        </aside>

        <main className="import-pre-form-card">
          <div className="import-pre-form-heading">
            <span className="import-pre-heading-icon">
              <Icon size={21} />
            </span>

            <div>
              <span className="import-pre-document-id">
                DOCUMENT {activeDocument.id}
              </span>
              <h2>{activeDocument.title}</h2>
              <p>{activeDocument.subtitle}</p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="import-pre-fields">
              {activeDocument.fields.map((field) => (
                <label
                  className={`import-pre-field ${
                    field.type === "textarea" ? "full-width" : ""
                  }`}
                  key={field.name}
                >
                  <span>
                    {field.label}
                    {field.required && (
                      <b className="import-pre-required"> *</b>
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

            <div className="import-pre-form-actions">
              {savedMessage && (
                <span className="import-pre-success">
                  <CheckCircle2 size={17} />
                  {activeDocument.title} saved successfully
                </span>
              )}

              <button type="submit" className="import-pre-save">
                <Save size={17} />
                Save Details
              </button>
            </div>
          </form>
        </main>
      </div>

      <div className="import-pre-footer">
        <button
          className="import-pre-nav-btn"
          onClick={onPrevious}
        >
          <ArrowLeft size={16} />
          Previous: Orders & Contracts
        </button>

        <button
          className="import-pre-nav-btn next"
          onClick={onNext}
        >
          Next: Customs Clearance
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
