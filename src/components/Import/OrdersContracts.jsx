
import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  FileText,
  FileCheck,
  ShoppingCart,
  Receipt,
  Landmark,
  Save,
  CheckCircle2,
} from "lucide-react";

import "./OrdersContracts.css";

const documents = [
  {
    id: "I05",
    title: "Purchase Order",
    subtitle: "Purchase order issued by the importer to the supplier.",
    icon: ShoppingCart,
    fields: [
      { name: "poNumber", label: "Purchase Order Number", required: true },
      { name: "poDate", label: "PO Date", type: "date", required: true },
      { name: "supplierName", label: "Supplier Name", required: true },
      { name: "supplierCountry", label: "Supplier Country" },
      { name: "supplierEmail", label: "Supplier Email", type: "email" },
      { name: "productName", label: "Product Name", required: true },
      { name: "productDescription", label: "Product Description", type: "textarea" },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit", type: "select", options: ["Pieces", "Kg", "MT", "Litres", "Boxes", "Units"] },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP", "AED", "CNY"] },
      { name: "totalAmount", label: "Total Amount", type: "number" },
      { name: "deliveryDate", label: "Expected Delivery Date", type: "date" },
      { name: "paymentTerms", label: "Payment Terms", type: "select", options: ["Letter of Credit", "Advance Payment", "Documents Against Payment", "Documents Against Acceptance", "Open Account"] },
      { name: "deliveryTerms", label: "Delivery Terms / Incoterms" },
      { name: "remarks", label: "Additional Remarks", type: "textarea" },
    ],
  },
  {
    id: "I06",
    title: "Proforma Invoice",
    subtitle: "Preliminary invoice received from the overseas supplier.",
    icon: Receipt,
    fields: [
      { name: "invoiceNumber", label: "Proforma Invoice Number", required: true },
      { name: "invoiceDate", label: "Invoice Date", type: "date", required: true },
      { name: "supplierName", label: "Supplier Name", required: true },
      { name: "buyerName", label: "Importer / Buyer Name", required: true },
      { name: "supplierAddress", label: "Supplier Address", type: "textarea" },
      { name: "productName", label: "Product Name", required: true },
      { name: "hsCode", label: "HS Code" },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit", type: "select", options: ["Pieces", "Kg", "MT", "Litres", "Boxes", "Units"] },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP", "AED", "CNY"] },
      { name: "totalAmount", label: "Total Invoice Amount", type: "number" },
      { name: "shippingCharges", label: "Shipping Charges", type: "number" },
      { name: "insuranceCharges", label: "Insurance Charges", type: "number" },
      { name: "paymentTerms", label: "Payment Terms" },
      { name: "deliveryTerms", label: "Delivery Terms / Incoterms" },
      { name: "portOfLoading", label: "Port of Loading" },
      { name: "destinationPort", label: "Destination Port" },
    ],
  },
  {
    id: "I07",
    title: "Sales Contract",
    subtitle: "Agreed terms and conditions between buyer and seller.",
    icon: FileCheck,
    fields: [
      { name: "contractNumber", label: "Contract Number", required: true },
      { name: "contractDate", label: "Contract Date", type: "date", required: true },
      { name: "supplierName", label: "Seller / Supplier Name", required: true },
      { name: "buyerName", label: "Buyer / Importer Name", required: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "productSpecification", label: "Product Specification", type: "textarea" },
      { name: "hsCode", label: "HS Code" },
      { name: "quantity", label: "Contract Quantity", type: "number" },
      { name: "unit", label: "Unit", type: "select", options: ["Pieces", "Kg", "MT", "Litres", "Boxes", "Units"] },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP", "AED", "CNY"] },
      { name: "totalValue", label: "Total Contract Value", type: "number" },
      { name: "paymentTerms", label: "Payment Terms", type: "textarea" },
      { name: "deliveryTerms", label: "Delivery Terms / Incoterms" },
      { name: "deliveryDate", label: "Expected Delivery Date", type: "date" },
      { name: "additionalTerms", label: "Additional Terms & Conditions", type: "textarea" },
    ],
  },
  {
    id: "I08",
    title: "Letter of Credit",
    subtitle: "Letter of Credit details issued by the importer's bank.",
    icon: Landmark,
    fields: [
      { name: "lcNumber", label: "LC Number", required: true },
      { name: "lcDate", label: "LC Issue Date", type: "date", required: true },
      { name: "applicantName", label: "Applicant / Importer Name", required: true },
      { name: "beneficiaryName", label: "Beneficiary / Supplier Name", required: true },
      { name: "issuingBank", label: "Issuing Bank", required: true },
      { name: "advisingBank", label: "Advising Bank" },
      { name: "lcAmount", label: "LC Amount", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP", "AED", "CNY"] },
      { name: "expiryDate", label: "LC Expiry Date", type: "date" },
      { name: "expiryPlace", label: "Place of Expiry" },
      { name: "paymentType", label: "Payment Type", type: "select", options: ["At Sight", "Usance", "Deferred Payment"] },
      { name: "latestShipmentDate", label: "Latest Shipment Date", type: "date" },
      { name: "portOfLoading", label: "Port of Loading" },
      { name: "destinationPort", label: "Destination Port" },
      { name: "lcTerms", label: "LC Terms & Conditions", type: "textarea" },
    ],
  },
  {
    id: "I09",
    title: "Supplier Details",
    subtitle: "Contact and business information of the overseas supplier.",
    icon: ClipboardList,
    fields: [
      { name: "supplierName", label: "Supplier / Company Name", required: true },
      { name: "country", label: "Country", required: true },
      { name: "businessType", label: "Business Type", type: "select", options: ["Manufacturer", "Wholesaler", "Distributor", "Trading Company", "Other"] },
      { name: "registrationNumber", label: "Business Registration Number" },
      { name: "taxId", label: "Tax Identification Number" },
      { name: "contactPerson", label: "Contact Person", required: true },
      { name: "designation", label: "Designation" },
      { name: "email", label: "Email Address", type: "email", required: true },
      { name: "phone", label: "Phone Number", type: "tel" },
      { name: "website", label: "Website" },
      { name: "address", label: "Registered Address", type: "textarea", required: true },
      { name: "bankName", label: "Bank Name" },
      { name: "accountHolder", label: "Account Holder Name" },
      { name: "accountNumber", label: "Account Number" },
      { name: "swiftCode", label: "SWIFT Code" },
      { name: "bankAddress", label: "Bank Address", type: "textarea" },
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

export default function OrdersContracts({
  selectedImportId = "default",
  onBack,
  onPrevious,
  onNext,
  paymentMethod = "",
}) {
  const storageKey = `tradeflow_import_orders_${selectedImportId}`;

  const [activeIndex, setActiveIndex] = useState(0);
  const [formData, setFormData] = useState(emptyForm);
  const [savedDocs, setSavedDocs] = useState({});
  const [savedMessage, setSavedMessage] = useState(false);

  const isLcApplicable = !paymentMethod || paymentMethod === "LC";

  const visibleDocuments = documents.filter(
    (doc) => doc.id !== "I08" || isLcApplicable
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
    <div className="import-orders-page">
      <div className="import-orders-header">
        <button className="import-orders-back" onClick={onBack}>
          <ArrowLeft size={17} />
          Back to Import
        </button>

        <div className="import-orders-heading">
          <div>
            <span className="import-orders-eyebrow">
              IMPORT PROCESS / I05–I09
            </span>
            <h1>Purchase Orders & Contracts</h1>
            <p>
              Manage purchase orders, supplier agreements and payment
              arrangements.
            </p>
          </div>

          <div className="import-orders-progress">
            <strong>{completedCount}/{visibleDocuments.length}</strong>
            <span>Documents saved</span>
          </div>
        </div>

        <div className="import-orders-progress-track">
          <span
            style={{
              width: `${(completedCount / visibleDocuments.length) * 100}%`,
            }}
          />
        </div>
      </div>

      <div className="import-orders-layout">
        <aside className="import-orders-sidebar">
          <h3>Documents</h3>
          <p>Complete each document form.</p>

          {visibleDocuments.map((doc, index) => {
            const DocIcon = doc.icon;

            return (
              <button
                key={doc.id}
                className={`import-orders-tab ${
                  activeIndex === index ? "active" : ""
                }`}
                onClick={() => {
                  setActiveIndex(index);
                  setSavedMessage(false);
                }}
              >
                <span className="import-orders-tab-icon">
                  <DocIcon size={18} />
                </span>

                <span className="import-orders-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.title}</strong>
                </span>

                {savedDocs[doc.id] && (
                  <CheckCircle2
                    className="import-orders-tab-check"
                    size={17}
                  />
                )}
              </button>
            );
          })}
        </aside>

        <main className="import-orders-form-card">
          <div className="import-orders-form-heading">
            <span className="import-orders-heading-icon">
              <Icon size={21} />
            </span>

            <div>
              <span className="import-orders-document-id">
                DOCUMENT {activeDocument.id}
              </span>
              <h2>{activeDocument.title}</h2>
              <p>{activeDocument.subtitle}</p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="import-orders-fields">
              {activeDocument.fields.map((field) => (
                <label
                  className={`import-orders-field ${
                    field.type === "textarea" ? "full-width" : ""
                  }`}
                  key={field.name}
                >
                  <span>
                    {field.label}
                    {field.required && (
                      <b className="import-orders-required"> *</b>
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
                      required={field.required}
                      min={field.type === "number" ? "0" : undefined}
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

            <div className="import-orders-form-actions">
              {savedMessage && (
                <span className="import-orders-success">
                  <CheckCircle2 size={17} />
                  {activeDocument.title} saved successfully
                </span>
              )}

              <button type="submit" className="import-orders-save">
                <Save size={17} />
                Save Details
              </button>
            </div>
          </form>
        </main>
      </div>

      <div className="import-orders-footer">
        <button
          className="import-orders-nav-btn"
          onClick={onPrevious}
        >
          <ArrowLeft size={16} />
          Previous: Company Setup
        </button>

        <button
          className="import-orders-nav-btn next"
          onClick={onNext}
        >
          Next: Pre-Shipment
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
