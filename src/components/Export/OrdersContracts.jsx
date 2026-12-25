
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

const documentForms = [
  {
    id: "E05",
    name: "Quotation",
    icon: FileText,
    description: "Create a price quotation for the importer.",
    fields: [
      { name: "quotationNumber", label: "Quotation Number", required: true },
      { name: "quotationDate", label: "Quotation Date", type: "date", required: true },
      { name: "validityDate", label: "Valid Until", type: "date", required: true },
      { name: "buyerName", label: "Client / Importer Name", required: true },
      { name: "buyerEmail", label: "Client Email", type: "email" },
      { name: "buyerAddress", label: "Client Address", full: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "productDescription", label: "Product Description", full: true },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit", placeholder: "e.g. KG, MT, Pieces" },
      { name: "unitPrice", label: "Unit Price", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP"] },
      { name: "totalAmount", label: "Total Amount", type: "number", required: true },
      { name: "paymentTerms", label: "Payment Terms", placeholder: "e.g. 30% advance, 70% before shipment" },
      { name: "deliveryTerms", label: "Delivery Terms / Incoterms", placeholder: "e.g. FOB, CIF, EXW" },
    ],
  },
  {
    id: "E06",
    name: "Purchase Order",
    icon: ShoppingCart,
    description: "Enter the purchase order details received from the importer.",
    fields: [
      { name: "poNumber", label: "Purchase Order Number", required: true },
      { name: "poDate", label: "Purchase Order Date", type: "date", required: true },
      { name: "buyerName", label: "Client / Importer Name", required: true },
      { name: "buyerEmail", label: "Client Email", type: "email" },
      { name: "buyerAddress", label: "Client Address", full: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "productSpecification", label: "Product Specification", full: true },
      { name: "quantity", label: "Order Quantity", type: "number", required: true },
      { name: "unit", label: "Unit", placeholder: "e.g. KG, MT, Pieces" },
      { name: "unitPrice", label: "Agreed Unit Price", type: "number" },
      { name: "totalAmount", label: "Total Order Value", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP"] },
      { name: "deliveryDate", label: "Expected Delivery Date", type: "date" },
      { name: "paymentTerms", label: "Payment Terms" },
    ],
  },
  {
    id: "E07",
    name: "Proforma Invoice",
    icon: Receipt,
    description: "Create a preliminary invoice for the export order.",
    fields: [
      { name: "invoiceNumber", label: "Proforma Invoice Number", required: true },
      { name: "invoiceDate", label: "Invoice Date", type: "date", required: true },
      { name: "buyerName", label: "Client / Importer Name", required: true },
      { name: "buyerAddress", label: "Buyer Address", full: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit" },
      { name: "unitPrice", label: "Unit Price", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP"] },
      { name: "totalAmount", label: "Total Amount", type: "number", required: true },
      { name: "shippingCharges", label: "Shipping Charges", type: "number" },
      { name: "insuranceCharges", label: "Insurance Charges", type: "number" },
      { name: "paymentTerms", label: "Payment Terms", full: true },
      { name: "deliveryTerms", label: "Delivery Terms / Incoterms" },
      { name: "portOfLoading", label: "Port of Loading" },
      { name: "portOfDestination", label: "Port of Destination" },
    ],
  },
  {
    id: "E08",
    name: "Export Sales Contract",
    icon: FileCheck,
    description: "Enter the agreed commercial terms between exporter and importer.",
    fields: [
      { name: "contractNumber", label: "Contract Number", required: true },
      { name: "contractDate", label: "Contract Date", type: "date", required: true },
      { name: "exporterName", label: "Exporter Company Name", required: true },
      { name: "buyerName", label: "Client / Importer Name", required: true },
      { name: "buyerAddress", label: "Importer Address", full: true },
      { name: "productName", label: "Product Name", required: true },
      { name: "qualitySpecification", label: "Quality / Specification", full: true },
      { name: "quantity", label: "Contract Quantity", type: "number", required: true },
      { name: "unit", label: "Unit" },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "totalAmount", label: "Contract Value", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP"] },
      { name: "paymentTerms", label: "Payment Terms", full: true },
      { name: "deliveryTerms", label: "Delivery Terms / Incoterms" },
      { name: "shipmentDate", label: "Expected Shipment Date", type: "date" },
      { name: "additionalTerms", label: "Additional Terms & Conditions", type: "textarea", full: true },
    ],
  },
  {
    id: "E09",
    name: "Letter of Credit",
    icon: Landmark,
    description: "Enter bank and payment details when the order uses an LC.",
    fields: [
      { name: "lcNumber", label: "LC Number", required: true },
      { name: "lcDate", label: "LC Issue Date", type: "date", required: true },
      { name: "issuingBank", label: "Issuing Bank", required: true },
      { name: "advisingBank", label: "Advising Bank" },
      { name: "applicant", label: "Applicant / Importer Name", required: true },
      { name: "beneficiary", label: "Beneficiary / Exporter Name", required: true },
      { name: "lcAmount", label: "LC Amount", type: "number", required: true },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP"] },
      { name: "expiryDate", label: "Expiry Date", type: "date", required: true },
      { name: "expiryPlace", label: "Place of Expiry" },
      { name: "paymentType", label: "Payment Type", type: "select", options: ["At Sight", "Deferred Payment", "Usance"] },
      { name: "shipmentDate", label: "Latest Shipment Date", type: "date" },
      { name: "portOfLoading", label: "Port of Loading" },
      { name: "portOfDestination", label: "Port of Destination" },
    ],
  },
];

function OrdersContracts({ onPrevious, onNext }) {
  const [activeForm, setActiveForm] = useState("E05");
  const [formData, setFormData] = useState({});
  const [savedForms, setSavedForms] = useState({});
  const [saved, setSaved] = useState(false);

  const currentForm = documentForms.find(
    (form) => form.id === activeForm
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem("tradeflow_order_contract_forms");

      if (stored) {
        const parsed = JSON.parse(stored);
        setSavedForms(parsed);
        setFormData(parsed[activeForm] || {});
      }
    } catch (error) {
      console.error("Unable to load order forms:", error);
    }
  }, []);

  const handleTabChange = (formId) => {
    setActiveForm(formId);
    setFormData(savedForms[formId] || {});
    setSaved(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSaved(false);
  };

  const handleSave = (event) => {
    event.preventDefault();

    const updatedForms = {
      ...savedForms,
      [activeForm]: formData,
    };

    try {
      localStorage.setItem(
        "tradeflow_order_contract_forms",
        JSON.stringify(updatedForms)
      );

      setSavedForms(updatedForms);
      setSaved(true);
    } catch (error) {
      console.error("Unable to save form:", error);
      alert("Unable to save details. Please try again.");
    }
  };

  return (
    <div className="order-page">
      {/* PAGE HEADER */}
      <div className="order-form-header">
        <div>
          <span className="order-eyebrow">EXPORT MANAGEMENT</span>
          <h1>Orders & Contracts</h1>
          <p>Create and manage order-related business information.</p>
        </div>

        <div className="order-header-icon">
          <ClipboardList size={25} />
        </div>
      </div>

      {/* SUMMARY */}
      <div className="order-form-summary">
        <div className="order-summary-icon">
          <FileCheck size={22} />
        </div>
        <div>
          <strong>{Object.keys(savedForms).length} / 5 Forms Saved</strong>
          <p>Complete the required information for each order document.</p>
        </div>
      </div>

      {/* DOCUMENT TABS */}
      <div className="order-form-tabs">
        {documentForms.map((form) => {
          const Icon = form.icon;
          const isSaved = Boolean(savedForms[form.id]);

          return (
            <button
              key={form.id}
              type="button"
              className={`order-form-tab ${
                activeForm === form.id ? "active" : ""
              }`}
              onClick={() => handleTabChange(form.id)}
            >
              <Icon size={18} />
              <span>
                <small>{form.id}</small>
                {form.name}
              </span>
              {isSaved && <CheckCircle2 size={16} className="order-tab-check" />}
            </button>
          );
        })}
      </div>

      {/* ACTIVE FORM */}
      <form className="order-form-section" onSubmit={handleSave}>
        <div className="order-form-section-heading">
          <div>
            <span className="order-eyebrow">{currentForm.id}</span>
            <h2>{currentForm.name}</h2>
            <p>{currentForm.description}</p>
          </div>
        </div>

        <div className="order-form-grid">
          {currentForm.fields.map((field) => (
            <div
              key={field.name}
              className={`order-form-field ${
                field.full ? "order-field-full" : ""
              }`}
            >
              <label htmlFor={field.name}>
                {field.label}
                {field.required && <span className="order-required">*</span>}
              </label>

              {field.type === "select" ? (
                <select
                  id={field.name}
                  name={field.name}
                  value={formData[field.name] || ""}
                  onChange={handleChange}
                  required={field.required}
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
                  id={field.name}
                  name={field.name}
                  value={formData[field.name] || ""}
                  onChange={handleChange}
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                  rows={4}
                  required={field.required}
                />
              ) : (
                <input
                  id={field.name}
                  name={field.name}
                  type={field.type || "text"}
                  value={formData[field.name] || ""}
                  onChange={handleChange}
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                  required={field.required}
                />
              )}
            </div>
          ))}
        </div>

        <div className="order-form-footer">
          <span className="order-save-message">
            {saved && (
              <>
                <CheckCircle2 size={16} />
                {currentForm.name} details saved successfully.
              </>
            )}
          </span>

          <button type="submit" className="order-save-button">
            <Save size={17} />
            Save {currentForm.name}
          </button>
        </div>
      </form>

      {/* NAVIGATION */}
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
