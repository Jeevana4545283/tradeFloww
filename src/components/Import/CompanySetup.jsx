
import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  UserRound,
  MapPin,
  FileText,
  Landmark,
  Save,
  CheckCircle2,
} from "lucide-react";

import "./CompanySetup.css";

const sections = [
  {
    id: "basic",
    title: "Basic Company Information",
    icon: Building2,
    fields: [
      { name: "companyName", label: "Company / Legal Name", required: true },
      { name: "businessType", label: "Business Type", type: "select", options: ["Private Limited", "Public Limited", "Partnership", "Proprietorship", "LLP", "Other"] },
      { name: "incorporationDate", label: "Date of Incorporation", type: "date" },
      { name: "website", label: "Company Website" },
      { name: "country", label: "Country", required: true },
    ],
  },
  {
    id: "contact",
    title: "Contact Information",
    icon: UserRound,
    fields: [
      { name: "contactPerson", label: "Contact Person", required: true },
      { name: "designation", label: "Designation" },
      { name: "email", label: "Email Address", type: "email", required: true },
      { name: "phone", label: "Phone Number", type: "tel", required: true },
      { name: "alternatePhone", label: "Alternate Phone", type: "tel" },
    ],
  },
  {
    id: "address",
    title: "Registered Address",
    icon: MapPin,
    fields: [
      { name: "addressLine1", label: "Address Line 1", required: true },
      { name: "addressLine2", label: "Address Line 2" },
      { name: "city", label: "City", required: true },
      { name: "state", label: "State", required: true },
      { name: "pinCode", label: "PIN / ZIP Code", required: true },
    ],
  },
  {
    id: "registration",
    title: "Registration & Tax Details",
    icon: FileText,
    fields: [
      { name: "iecNumber", label: "IEC Number", required: true },
      { name: "iecIssueDate", label: "IEC Issue Date", type: "date" },
      { name: "gstin", label: "GSTIN", required: true },
      { name: "panNumber", label: "PAN Number", required: true },
      { name: "adCode", label: "AD Code" },
      { name: "rcmcNumber", label: "RCMC Number" },
    ],
  },
  {
    id: "bank",
    title: "Bank Details",
    icon: Landmark,
    fields: [
      { name: "bankName", label: "Bank Name", required: true },
      { name: "accountHolder", label: "Account Holder Name", required: true },
      { name: "accountNumber", label: "Account Number", required: true },
      { name: "ifscCode", label: "IFSC Code" },
      { name: "swiftCode", label: "SWIFT Code" },
      { name: "bankBranch", label: "Bank Branch" },
    ],
  },
];

const emptyForm = {
  companyName: "",
  businessType: "",
  incorporationDate: "",
  website: "",
  country: "India",
  contactPerson: "",
  designation: "",
  email: "",
  phone: "",
  alternatePhone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pinCode: "",
  iecNumber: "",
  iecIssueDate: "",
  gstin: "",
  panNumber: "",
  adCode: "",
  rcmcNumber: "",
  bankName: "",
  accountHolder: "",
  accountNumber: "",
  ifscCode: "",
  swiftCode: "",
  bankBranch: "",
};

export default function CompanySetup({
  selectedImportId = "default",
  onBack,
  onNext,
}) {
  const storageKey = `tradeflow_import_company_${selectedImportId}`;

  const [form, setForm] = useState(emptyForm);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const data = localStorage.getItem(storageKey);
      setForm(data ? { ...emptyForm, ...JSON.parse(data) } : emptyForm);
    } catch {
      setForm(emptyForm);
    }
    setSaved(false);
  }, [storageKey]);

  const handleChange = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setSaved(false);
  };

  const handleSave = (e) => {
    e.preventDefault();

    localStorage.setItem(storageKey, JSON.stringify(form));
    setSaved(true);
  };

  return (
    <div className="import-company-page">
      <div className="import-company-header">
        <button className="import-company-back" onClick={onBack}>
          <ArrowLeft size={17} />
          Back to Import
        </button>

        <div className="import-company-heading">
          <div>
            <span className="import-company-eyebrow">
              IMPORT PROCESS / I01–I04
            </span>
            <h1>Company Setup</h1>
            <p>
              Enter your company registration, contact, address and bank
              information.
            </p>
          </div>

          <span className="import-company-step">STEP 01 / 06</span>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <div className="import-company-content">
          <div className="import-company-intro">
            <div>
              <h2>Importer Information</h2>
              <p>
                Complete the following details for your import business.
              </p>
            </div>
            <span className="import-company-required">* Required fields</span>
          </div>

          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <section className="import-company-section" key={section.id}>
                <div className="import-company-section-heading">
                  <span className="import-company-section-icon">
                    <Icon size={19} />
                  </span>
                  <div>
                    <h3>{section.title}</h3>
                    <p>Provide the relevant information below.</p>
                  </div>
                </div>

                <div className="import-company-fields">
                  {section.fields.map((field) => (
                    <label className="import-company-field" key={field.name}>
                      <span>
                        {field.label}
                        {field.required && (
                          <b className="import-company-star"> *</b>
                        )}
                      </span>

                      {field.type === "select" ? (
                        <select
                          value={form[field.name]}
                          required={field.required}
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
                      ) : (
                        <input
                          type={field.type || "text"}
                          value={form[field.name]}
                          required={field.required}
                          onChange={(e) =>
                            handleChange(field.name, e.target.value)
                          }
                          placeholder={`Enter ${field.label.toLowerCase()}`}
                        />
                      )}
                    </label>
                  ))}
                </div>
              </section>
            );
          })}

          <div className="import-company-actions">
            {saved && (
              <span className="import-company-success">
                <CheckCircle2 size={17} />
                Company details saved successfully
              </span>
            )}

            <button type="submit" className="import-company-save">
              <Save size={17} />
              Save Details
            </button>
          </div>
        </div>
      </form>

      <div className="import-company-footer">
        <button
          type="button"
          className="import-company-next"
          onClick={onNext}
        >
          Next: Purchase Orders
          <ArrowLeft size={16} className="import-company-arrow" />
        </button>
      </div>
    </div>
  );
}
