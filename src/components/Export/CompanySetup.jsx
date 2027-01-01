
import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  MapPin,
  UserRound,
  FileText,
  Landmark,
  Save,
  CheckCircle2,
  ShieldCheck,
  ChevronDown
} from "lucide-react";

import "./CompanySetup.css";
import SensitiveInput from "../common/SensitiveInput";
import { isSensitiveField } from "../../utils/maskSensitive";

// --------------------------------------------------
// INITIAL FORM DATA
// --------------------------------------------------

const initialFormData = {
  // Basic company details
  companyName: "",
  businessType: "",
  incorporationDate: "",
  website: "",
  country: "India",

  // Contact details
  contactPerson: "",
  designation: "",
  email: "",
  phone: "",
  alternatePhone: "",

  // Address
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pinCode: "",

  // IEC
  iecNumber: "",
  iecIssueDate: "",
  iecStatus: "",

  // GST
  gstin: "",
  gstRegistrationDate: "",
  gstStatus: "",

  // PAN
  panNumber: "",
  panLegalName: "",

  // AD Code
  adCode: "",
  adBankName: "",
  adBankBranch: "",
  adPortName: "",

  // RCMC
  rcmcNumber: "",
  rcmcCouncil: "",
  rcmcIssueDate: "",
  rcmcExpiryDate: "",

  // EIC
  eicApplicable: "No",
  eicRegistrationNumber: "",
  eicCertificateType: "",
  eicIssueDate: "",
  eicExpiryDate: "",

  // Bank details
  bankName: "",
  accountHolder: "",
  accountNumber: "",
  ifscCode: "",
  swiftCode: "",
  bankBranch: ""
};

// --------------------------------------------------
// FORM SECTIONS
// --------------------------------------------------

const fieldSections = [
  {
    title: "Basic Company Information",
    description: "Enter your registered company details.",
    icon: Building2,
    fields: [
      {
        name: "companyName",
        label: "Company Legal Name",
        placeholder: "Enter registered company name",
        required: true
      },
      {
        name: "businessType",
        label: "Business Type",
        type: "select",
        required: true,
        options: [
          "Private Limited",
          "Public Limited",
          "Partnership",
          "Limited Liability Partnership",
          "Proprietorship",
          "Other"
        ]
      },
      {
        name: "incorporationDate",
        label: "Date of Incorporation",
        type: "date"
      },
      {
        name: "website",
        label: "Company Website",
        placeholder: "https://www.example.com"
      },
      {
        name: "country",
        label: "Country",
        required: true
      }
    ]
  },

  {
    title: "Contact Information",
    description: "Primary contact details for business communication.",
    icon: UserRound,
    fields: [
      {
        name: "contactPerson",
        label: "Contact Person Name",
        required: true
      },
      {
        name: "designation",
        label: "Designation",
        placeholder: "e.g. Export Manager"
      },
      {
        name: "email",
        label: "Email Address",
        type: "email",
        required: true
      },
      {
        name: "phone",
        label: "Phone Number",
        type: "tel",
        required: true
      },
      {
        name: "alternatePhone",
        label: "Alternate Phone Number",
        type: "tel"
      }
    ]
  },

  {
    title: "Registered Address",
    description: "Enter the official registered business address.",
    icon: MapPin,
    fields: [
      {
        name: "addressLine1",
        label: "Address Line 1",
        required: true,
        span: 2
      },
      {
        name: "addressLine2",
        label: "Address Line 2",
        span: 2
      },
      {
        name: "city",
        label: "City",
        required: true
      },
      {
        name: "state",
        label: "State",
        required: true
      },
      {
        name: "pinCode",
        label: "PIN / ZIP Code",
        required: true
      }
    ]
  },

  {
    title: "IEC Registration Details",
    description: "Enter your Importer Exporter Code information.",
    icon: FileText,
    fields: [
      {
        name: "iecNumber",
        label: "IEC Number",
        required: true
      },
      {
        name: "iecIssueDate",
        label: "IEC Issue Date",
        type: "date"
      },
      {
        name: "iecStatus",
        label: "IEC Status",
        type: "select",
        options: ["Active", "Inactive", "Suspended"]
      }
    ]
  },

  {
    title: "GST Registration Details",
    description: "Enter your GST registration information.",
    icon: FileText,
    fields: [
      {
        name: "gstin",
        label: "GSTIN",
        placeholder: "Enter GST Identification Number"
      },
      {
        name: "gstRegistrationDate",
        label: "GST Registration Date",
        type: "date"
      },
      {
        name: "gstStatus",
        label: "GST Status",
        type: "select",
        options: ["Active", "Inactive", "Cancelled"]
      }
    ]
  },

  {
    title: "PAN Details",
    description: "Enter your company PAN information.",
    icon: ShieldCheck,
    fields: [
      {
        name: "panNumber",
        label: "PAN Number",
        required: true,
        placeholder: "Enter PAN Number"
      },
      {
        name: "panLegalName",
        label: "Name as per PAN",
        placeholder: "Enter PAN registered name"
      }
    ]
  },

  {
    title: "AD Code Registration Details",
    description: "Enter bank AD Code and customs port information.",
    icon: Landmark,
    fields: [
      {
        name: "adCode",
        label: "AD Code"
      },
      {
        name: "adBankName",
        label: "Bank Name"
      },
      {
        name: "adBankBranch",
        label: "Bank Branch"
      },
      {
        name: "adPortName",
        label: "Registered Customs Port"
      }
    ]
  },

  {
    title: "RCMC Registration Details",
    description: "Enter Registration-Cum-Membership Certificate details, if applicable.",
    icon: FileText,
    fields: [
      {
        name: "rcmcNumber",
        label: "RCMC Number"
      },
      {
        name: "rcmcCouncil",
        label: "Issuing Export Promotion Council"
      },
      {
        name: "rcmcIssueDate",
        label: "Issue Date",
        type: "date"
      },
      {
        name: "rcmcExpiryDate",
        label: "Expiry Date",
        type: "date"
      }
    ]
  },

  {
    title: "EIC Registration Details",
    description: "Enter Export Inspection Council details when applicable.",
    icon: ShieldCheck,
    fields: [
      {
        name: "eicApplicable",
        label: "EIC Registration Applicable?",
        type: "select",
        options: ["No", "Yes"]
      },
      {
        name: "eicRegistrationNumber",
        label: "EIC Registration Number"
      },
      {
        name: "eicCertificateType",
        label: "Certificate Type"
      },
      {
        name: "eicIssueDate",
        label: "Issue Date",
        type: "date"
      },
      {
        name: "eicExpiryDate",
        label: "Expiry Date",
        type: "date"
      }
    ]
  },

  {
    title: "Bank Details",
    description: "Enter the company's banking information.",
    icon: Landmark,
    fields: [
      {
        name: "bankName",
        label: "Bank Name",
        required: true
      },
      {
        name: "accountHolder",
        label: "Account Holder Name",
        required: true
      },
      {
        name: "accountNumber",
        label: "Account Number",
        required: true
      },
      {
        name: "ifscCode",
        label: "IFSC Code",
        required: true
      },
      {
        name: "swiftCode",
        label: "SWIFT Code"
      },
      {
        name: "bankBranch",
        label: "Bank Branch"
      }
    ]
  }
];

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

function CompanySetup({
  shipment,
  shipmentId,
  onUpdateShipment,
  onBack,
  onNext
}) {
  const [formData, setFormData] = useState(initialFormData);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openSections, setOpenSections] = useState({ 0: true });

  const toggleSection = (index) => {
    setOpenSections((prev) => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const getSectionProgress = (section) => {
    const visibleFields = section.fields.filter(
      (field) =>
        !field.name.startsWith("eic") ||
        field.name === "eicApplicable" ||
        formData.eicApplicable === "Yes"
    );
    const requiredFields = visibleFields.filter((f) => f.required);
    const targetFields = requiredFields.length > 0 ? requiredFields : visibleFields;
    const filled = targetFields.filter((f) =>
      String(formData[f.name] ?? "").trim() !== ""
    ).length;
    const complete =
      requiredFields.length > 0
        ? requiredFields.every((f) => String(formData[f.name] ?? "").trim() !== "")
        : filled === targetFields.length && targetFields.length > 0;
    return {
      filled,
      total: targetFields.length,
      complete,
      hasMissingRequired: requiredFields.some(
        (f) => String(formData[f.name] ?? "").trim() === ""
      )
    };
  };

  // ------------------------------------------------
  // LOAD COMPANY DETAILS
  // ------------------------------------------------

  useEffect(() => {
    try {
      const globalDetails = localStorage.getItem(
        "tradeflow_company_details"
      );

      const parsedGlobal = globalDetails
        ? JSON.parse(globalDetails)
        : {};

      const shipmentDetails =
        shipment?.companyDetails || {};

      setFormData({
        ...initialFormData,
        ...parsedGlobal,
        ...shipmentDetails
      });

      setSaved(false);
    } catch (error) {
      console.error(
        "Unable to load company details:",
        error
      );
    }
  }, [shipment?.id]);

  // ------------------------------------------------
  // HANDLE INPUT CHANGE
  // ------------------------------------------------

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));

    setSaved(false);
  };

  // ------------------------------------------------
  // SAVE COMPANY DETAILS
  // ------------------------------------------------

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!shipmentId) {
      alert("No shipment selected.");
      return;
    }

    // Validate required fields inside collapsed sections too.
    const missingIndex = fieldSections.findIndex((section) =>
      section.fields.some((field) => {
        if (!field.required) return false;
        if (
          field.name !== "eicApplicable" &&
          field.name.startsWith("eic") &&
          formData.eicApplicable !== "Yes"
        ) {
          return false;
        }
        return String(formData[field.name] ?? "").trim() === "";
      })
    );

    if (missingIndex !== -1) {
      const missingSection = fieldSections[missingIndex];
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

    setSaving(true);

    try {
      // Save reusable company profile.
      localStorage.setItem(
        "tradeflow_company_details",
        JSON.stringify(formData)
      );

      // Save company details against current shipment.
      if (typeof onUpdateShipment === "function") {
        onUpdateShipment({
          companyDetails: formData
        });
      }

      setSaved(true);
      onNext?.();
    } catch (error) {
      console.error(
        "Unable to save company details:",
        error
      );

      alert("Unable to save company details.");
    } finally {
      setSaving(false);
    }
  };

  // ------------------------------------------------
  // RESET UNSAVED CHANGES
  // ------------------------------------------------

  const resetChanges = () => {
    if (!window.confirm("Discard unsaved changes and reload saved details?")) {
      return;
    }

    try {
      const globalDetails = localStorage.getItem(
        "tradeflow_company_details"
      );

      const parsedGlobal = globalDetails
        ? JSON.parse(globalDetails)
        : {};

      const shipmentDetails =
        shipment?.companyDetails || {};

      setFormData({
        ...initialFormData,
        ...parsedGlobal,
        ...shipmentDetails
      });

      setSaved(false);
    } catch (error) {
      console.error("Unable to reset form:", error);
    }
  };

  // ------------------------------------------------
  // RENDER FIELD
  // ------------------------------------------------

  const renderField = (field) => {
    // EIC fields are shown only when applicable.
    if (
      field.name !== "eicApplicable" &&
      field.name.startsWith("eic") &&
      formData.eicApplicable !== "Yes"
    ) {
      return null;
    }

    return (
      <div
        className={`company-form-field ${
          field.span === 2 ? "company-field-full" : ""
        }`}
        key={field.name}
      >
        <label htmlFor={field.name}>
          {field.label}

          {field.required && (
            <span className="company-required">*</span>
          )}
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
        ) : isSensitiveField(field.name) ? (
          <SensitiveInput
            id={field.name}
            name={field.name}
            fieldName={field.name}
            value={formData[field.name] || ""}
            onChange={handleChange}
            placeholder={field.placeholder || ""}
            required={field.required}
          />
        ) : (
          <input
            id={field.name}
            name={field.name}
            type={field.type || "text"}
            value={formData[field.name] || ""}
            onChange={handleChange}
            placeholder={field.placeholder || ""}
            required={field.required}
          />
        )}
      </div>
    );
  };

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <div className="company-setup-page">

      {/* HEADER */}

      <div className="company-setup-header">
        <div className="company-header-left">
          <button
            type="button"
            className="company-back-button"
            onClick={onBack}
          >
            <ArrowLeft size={17} />
            Back to Export
          </button>

          <div>
            <h1>Company Setup</h1>

            <p>
              Manage your exporter company information,
              registration and banking details.
            </p>

            {shipment && (
              <small>
                Shipment: {shipment.id} · {shipment.buyer}
              </small>
            )}
          </div>
        </div>

        <div className="company-header-icon">
          <Building2 size={20} />
        </div>
      </div>

      <form onSubmit={handleSubmit}>

        {/* COMPANY INFORMATION ACCORDION SECTIONS */}

        {fieldSections.map((section, index) => {
          const SectionIcon = section.icon;
          const isOpen = Boolean(openSections[index]);
          const progress = getSectionProgress(section);

          const visibleFields = section.fields.filter(
            (field) =>
              !field.name.startsWith("eic") ||
              field.name === "eicApplicable" ||
              formData.eicApplicable === "Yes"
          );

          return (
            <section
              className={`company-form-section company-accordion-item ${
                isOpen ? "is-open" : ""
              }`}
              key={section.title}
            >
              <button
                type="button"
                className="company-form-section-heading company-accordion-trigger"
                onClick={() => toggleSection(index)}
                aria-expanded={isOpen}
              >
                <div className="company-section-icon">
                  <SectionIcon size={16} />
                </div>

                <div className="company-accordion-title">
                  <h2>{section.title}</h2>
                  <p>{section.description}</p>
                </div>

                <div className="company-accordion-meta">
                  <span
                    className={`company-section-status ${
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
                    className={`company-accordion-chevron ${
                      isOpen ? "rotated" : ""
                    }`}
                  />
                </div>
              </button>

              {isOpen && (
                <div className="company-form-grid">
                  {visibleFields.map(renderField)}
                </div>
              )}
            </section>
          );
        })}

        {/* FOOTER */}

        <div className="company-form-footer">
          <div className="company-save-message">
            {saved && (
              <>
                <CheckCircle2 size={17} />
                Company details saved successfully.
              </>
            )}
          </div>

          <div className="company-form-actions">
            <button
              type="button"
              className="company-cancel-button"
              onClick={resetChanges}
            >
              Reset Changes
            </button>

            <button
              type="submit"
              className="company-save-button"
              disabled={saving}
            >
              <Save size={17} />
              {saving ? "Saving..." : "Save Company Details"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default CompanySetup;
