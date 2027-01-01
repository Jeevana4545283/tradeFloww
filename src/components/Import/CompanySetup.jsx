import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  UserRound,
  MapPin,
  FileText,
  Landmark,
  ShieldCheck,
  Save,
  CheckCircle2,
  ChevronDown
} from "lucide-react";

import "./CompanySetup.css";
import SensitiveInput from "../common/SensitiveInput";
import { isSensitiveField } from "../../utils/maskSensitive";
import {
  COMPANY_STORAGE_KEY,
  IMPORT_BROKER_STORAGE_KEY,
  PORTS,
  readStorageJSON,
  writeStorageJSON,
  withCurrentOption
} from "./importConstants";

const sections = [
  {
    id: "basic",
    title: "Basic Company Information",
    icon: Building2,
    fields: [
      { name: "companyName", label: "Company / Legal Name", required: true },
      {
        name: "businessType",
        label: "Business Type",
        type: "select",
        options: [
          "Private Limited",
          "Public Limited",
          "Partnership",
          "Proprietorship",
          "LLP",
          "Other"
        ]
      },
      { name: "incorporationDate", label: "Date of Incorporation", type: "date" },
      { name: "website", label: "Company Website" },
      { name: "country", label: "Country", required: true }
    ]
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
      { name: "alternatePhone", label: "Alternate Phone", type: "tel" }
    ]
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
      { name: "pinCode", label: "PIN / ZIP Code", required: true }
    ]
  },
  {
    id: "registration",
    title: "I01–I02 · Registration & Tax Details",
    icon: FileText,
    fields: [
      { name: "iecNumber", label: "IEC Number (I01)", required: true },
      { name: "iecIssueDate", label: "IEC Issue Date", type: "date" },
      { name: "gstin", label: "GSTIN (I02)", required: true },
      { name: "panNumber", label: "PAN Number", required: true },
      { name: "adCode", label: "AD Code" },
      { name: "rcmcNumber", label: "RCMC Number" }
    ]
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
      { name: "bankBranch", label: "Bank Branch" }
    ]
  },
  {
    id: "broker",
    title: "I03 · Customs Broker (CHA) Authorisation — One-Time",
    icon: ShieldCheck,
    fields: [
      { name: "chaName", label: "CHA / Customs Broker Name" },
      { name: "chaLicenseNumber", label: "CHA Licence Number" },
      { name: "chaLetterNumber", label: "Authorisation Letter Number" },
      { name: "chaLetterDate", label: "Letter Date", type: "date" },
      { name: "chaPortName", label: "Registered Customs Port", type: "select", options: PORTS },
      { name: "chaValidUntil", label: "Authorisation Valid Until", type: "date" }
    ]
  }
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
  chaName: "",
  chaLicenseNumber: "",
  chaLetterNumber: "",
  chaLetterDate: "",
  chaPortName: "",
  chaValidUntil: ""
};

export default function CompanySetup({
  importItem,
  selectedImportId,
  onUpdateImport,
  onBack,
  onNext
}) {
  const [formData, setFormData] = useState(emptyForm);
  const [saved, setSaved] = useState(false);
  const [openSections, setOpenSections] = useState({ 0: true });

  const toggleSection = (index) => {
    setOpenSections((prev) => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const getSectionProgress = (section) => {
    const requiredFields = section.fields.filter((f) => f.required);
    const targetFields = requiredFields.length > 0 ? requiredFields : section.fields;
    const filled = targetFields.filter((f) =>
      String(formData[f.name] ?? "").trim() !== ""
    ).length;
    const complete =
      requiredFields.length > 0
        ? requiredFields.every((f) => String(formData[f.name] ?? "").trim() !== "")
        : filled === targetFields.length && targetFields.length > 0;
    return { filled, total: targetFields.length, complete };
  };

  useEffect(() => {
    const globalCompany = readStorageJSON(COMPANY_STORAGE_KEY, {});
    const broker = readStorageJSON(IMPORT_BROKER_STORAGE_KEY, {});
    const shipmentCompany = importItem?.companyDetails || {};

    setFormData({
      ...emptyForm,
      ...globalCompany,
      ...shipmentCompany,
      chaName: broker.chaName || "",
      chaLicenseNumber: broker.chaLicenseNumber || "",
      chaLetterNumber: broker.letterNumber || "",
      chaLetterDate: broker.letterDate || "",
      chaPortName: broker.portName || "",
      chaValidUntil: broker.validUntil || ""
    });
    setSaved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedImportId]);

  const handleChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    setSaved(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const missingIndex = sections.findIndex((section) =>
      section.fields.some(
        (field) =>
          field.required && String(formData[field.name] ?? "").trim() === ""
      )
    );

    if (missingIndex !== -1) {
      const missingSection = sections[missingIndex];
      const missingLabels = missingSection.fields
        .filter((f) => f.required && String(formData[f.name] ?? "").trim() === "")
        .map((f) => f.label)
        .join(", ");
      setOpenSections((prev) => ({ ...prev, [missingIndex]: true }));
      alert(
        `Please complete required fields in "${missingSection.title}": ${missingLabels}.`
      );
      return;
    }

    const {
      chaName,
      chaLicenseNumber,
      chaLetterNumber,
      chaLetterDate,
      chaPortName,
      chaValidUntil,
      ...companyFields
    } = formData;

    writeStorageJSON(COMPANY_STORAGE_KEY, companyFields);

    if (chaName || chaLicenseNumber) {
      writeStorageJSON(IMPORT_BROKER_STORAGE_KEY, {
        chaName,
        chaLicenseNumber,
        letterNumber: chaLetterNumber,
        letterDate: chaLetterDate,
        portName: chaPortName,
        validUntil: chaValidUntil,
        updatedAt: new Date().toISOString()
      });
    }

    onUpdateImport?.({ companyDetails: companyFields });
    setSaved(true);
  };

  return (
    <div className="import-company-page">
      <div className="import-company-header">
        <button type="button" className="import-company-back" onClick={onBack}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className="import-company-heading">
          <div>
            <span className="import-company-eyebrow">IMPORT / COMPANY SETUP</span>
            <h1>Company Setup</h1>
            <p>
              Saved once and autofilled across all Import &amp; Export documents (I01, I02, I03).
            </p>
          </div>
          <span className="import-company-step">I01–I03</span>
        </div>
      </div>

      <form className="import-company-content" onSubmit={handleSubmit}>
        {sections.map((section, index) => {
          const Icon = section.icon;
          const isOpen = Boolean(openSections[index]);
          const progress = getSectionProgress(section);

          return (
            <section
              className={`import-company-section import-accordion-item ${
                isOpen ? "is-open" : ""
              }`}
              key={section.id}
            >
              <button
                type="button"
                className="import-company-section-heading import-accordion-trigger"
                onClick={() => toggleSection(index)}
                aria-expanded={isOpen}
              >
                <span className="import-company-section-icon">
                  <Icon size={16} />
                </span>
                <div className="import-accordion-title">
                  <h2>{section.title}</h2>
                </div>
                <div className="import-accordion-meta">
                  <span
                    className={`import-section-status ${
                      progress.complete
                        ? "status-complete"
                        : progress.filled > 0
                          ? "status-partial"
                          : "status-empty"
                    }`}
                  >
                    {progress.complete && <CheckCircle2 size={12} />}
                    {progress.complete
                      ? "Complete"
                      : `${progress.filled}/${progress.total}`}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`import-accordion-chevron ${
                      isOpen ? "rotated" : ""
                    }`}
                  />
                </div>
              </button>

              {isOpen && (
                <div className="import-company-fields">
                  {section.fields.map((field) => (
                    <div className="import-company-field" key={field.name}>
                      <label>
                        {field.label}
                        {field.required && <span className="import-company-star"> *</span>}
                      </label>
                      {field.type === "select" ? (
                        <select
                          value={formData[field.name] || ""}
                          required={field.required}
                          onChange={(e) => handleChange(field.name, e.target.value)}
                        >
                          <option value="">Select {field.label}</option>
                          {withCurrentOption(
                            field.options,
                            formData[field.name]
                          ).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : isSensitiveField(field.name) ? (
                        <SensitiveInput
                          fieldName={field.name}
                          value={formData[field.name] || ""}
                          required={field.required}
                          onChange={(e) => handleChange(field.name, e.target.value)}
                          placeholder={`Enter ${field.label.toLowerCase()}`}
                        />
                      ) : (
                        <input
                          type={field.type || "text"}
                          value={formData[field.name] || ""}
                          required={field.required}
                          onChange={(e) => handleChange(field.name, e.target.value)}
                          placeholder={`Enter ${field.label.toLowerCase()}`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}

        {saved && (
          <div className="import-company-success">
            <CheckCircle2 size={17} />
            Company &amp; CHA details saved. They will autofill in all future documents.
          </div>
        )}

        <div className="import-company-actions">
          <button type="submit" className="import-company-save">
            <Save size={16} /> Save Company Details
          </button>

          {onNext && (
            <button
              type="button"
              className="import-company-next"
              onClick={onNext}
            >
              Next: Orders &amp; Contracts <ArrowRight size={16} />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
