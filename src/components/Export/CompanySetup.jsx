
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
} from "lucide-react";

import "./CompanySetup.css";

const initialFormData = {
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
        required: true,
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
          "Other",
        ],
      },
      {
        name: "incorporationDate",
        label: "Date of Incorporation",
        type: "date",
      },
      {
        name: "website",
        label: "Company Website",
        placeholder: "https://www.example.com",
      },
      {
        name: "country",
        label: "Country",
        placeholder: "Enter country",
        required: true,
      },
    ],
  },
  {
    title: "Contact Information",
    description: "Primary contact details for business communication.",
    icon: UserRound,
    fields: [
      {
        name: "contactPerson",
        label: "Contact Person Name",
        placeholder: "Enter contact person name",
        required: true,
      },
      {
        name: "designation",
        label: "Designation",
        placeholder: "e.g. Export Manager",
      },
      {
        name: "email",
        label: "Email Address",
        type: "email",
        placeholder: "company@example.com",
        required: true,
      },
      {
        name: "phone",
        label: "Phone Number",
        type: "tel",
        placeholder: "Enter phone number",
        required: true,
      },
      {
        name: "alternatePhone",
        label: "Alternate Phone Number",
        type: "tel",
        placeholder: "Enter alternate number",
      },
    ],
  },
  {
    title: "Registered Address",
    description: "Enter the official registered business address.",
    icon: MapPin,
    fields: [
      {
        name: "addressLine1",
        label: "Address Line 1",
        placeholder: "Building number, street name",
        required: true,
        span: 2,
      },
      {
        name: "addressLine2",
        label: "Address Line 2",
        placeholder: "Area, locality (optional)",
        span: 2,
      },
      {
        name: "city",
        label: "City",
        placeholder: "Enter city",
        required: true,
      },
      {
        name: "state",
        label: "State",
        placeholder: "Enter state",
        required: true,
      },
      {
        name: "pinCode",
        label: "PIN / ZIP Code",
        placeholder: "Enter PIN code",
        required: true,
      },
    ],
  },
  {
    title: "Registration & Tax Details",
    description: "Enter your business registration and tax information.",
    icon: FileText,
    fields: [
      {
        name: "iecNumber",
        label: "IEC Number",
        placeholder: "Enter Import Export Code",
        required: true,
      },
      {
        name: "iecIssueDate",
        label: "IEC Issue Date",
        type: "date",
      },
      {
        name: "gstin",
        label: "GSTIN",
        placeholder: "Enter GST identification number",
        required: true,
      },
      {
        name: "panNumber",
        label: "PAN Number",
        placeholder: "Enter PAN number",
        required: true,
      },
      {
        name: "adCode",
        label: "AD Code",
        placeholder: "Enter Authorised Dealer code",
      },
      {
        name: "rcmcNumber",
        label: "RCMC Number",
        placeholder: "Enter RCMC number (if applicable)",
      },
    ],
  },
  {
    title: "Bank Details",
    description: "Enter the company's banking information.",
    icon: Landmark,
    fields: [
      {
        name: "bankName",
        label: "Bank Name",
        placeholder: "Enter bank name",
        required: true,
      },
      {
        name: "accountHolder",
        label: "Account Holder Name",
        placeholder: "Enter account holder name",
        required: true,
      },
      {
        name: "accountNumber",
        label: "Account Number",
        placeholder: "Enter bank account number",
        required: true,
      },
      {
        name: "ifscCode",
        label: "IFSC Code",
        placeholder: "Enter IFSC code",
        required: true,
      },
      {
        name: "swiftCode",
        label: "SWIFT Code",
        placeholder: "Enter SWIFT code",
      },
      {
        name: "bankBranch",
        label: "Bank Branch",
        placeholder: "Enter branch name",
      },
    ],
  },
];

function CompanySetup({ onBack }) {
  const [formData, setFormData] = useState(initialFormData);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const storedData = localStorage.getItem("tradeflow_company_details");

      if (storedData) {
        setFormData({
          ...initialFormData,
          ...JSON.parse(storedData),
        });
      }
    } catch (error) {
      console.error("Unable to load company details:", error);
    }
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSaved(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    try {
      localStorage.setItem(
        "tradeflow_company_details",
        JSON.stringify(formData)
      );

      setSaved(true);
    } catch (error) {
      console.error("Unable to save company details:", error);
      alert("Unable to save company details. Please try again.");
    }
  };

  return (
    <div className="company-setup-page">
      {/* PAGE HEADER */}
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
            <p>Manage your exporter company information and registration details.</p>
          </div>
        </div>

        <div className="company-header-icon">
          <Building2 size={25} />
        </div>
      </div>

      {/* FORM */}
      <form onSubmit={handleSubmit}>
        {fieldSections.map((section, index) => {
          const SectionIcon = section.icon;

          return (
            <section className="company-form-section" key={section.title}>
              <div className="company-form-section-heading">
                <div className="company-section-icon">
                  <SectionIcon size={20} />
                </div>

                <div>
                  <h2>{section.title}</h2>
                  <p>{section.description}</p>
                </div>

                <span className="company-section-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <div className="company-form-grid">
                {section.fields.map((field) => (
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
                        value={formData[field.name]}
                        onChange={handleChange}
                        required={field.required}
                      >
                        <option value="">Select business type</option>

                        {field.options.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={field.name}
                        name={field.name}
                        type={field.type || "text"}
                        value={formData[field.name]}
                        onChange={handleChange}
                        placeholder={field.placeholder || ""}
                        required={field.required}
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        {/* FORM FOOTER */}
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
              onClick={() => {
                const confirmed = window.confirm(
                  "Clear all unsaved form changes?"
                );

                if (confirmed) {
                  const storedData = localStorage.getItem(
                    "tradeflow_company_details"
                  );

                  setFormData(
                    storedData
                      ? { ...initialFormData, ...JSON.parse(storedData) }
                      : initialFormData
                  );

                  setSaved(false);
                }
              }}
            >
              Reset Changes
            </button>

            <button type="submit" className="company-save-button">
              <Save size={17} />
              Save Company Details
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default CompanySetup;
