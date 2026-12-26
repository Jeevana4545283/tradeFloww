
import React, { useEffect, useState } from "react";
import {
  Anchor,
  Plane,
  Bell,
  FileCheck,
  Save,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import "./Transportation.css";

const sections = [
  {
    id: "transport",
    title: "Transport Document",
    subtitle: "Bill of Lading / Air Waybill details",
    icon: Anchor,
    fields: [
      { name: "documentType", label: "Document Type", type: "select", options: ["Ocean Bill of Lading (B/L)", "Air Waybill (AWB)"] },
      { name: "documentNumber", label: "B/L or AWB Number", required: true },
      { name: "issueDate", label: "Issue Date", type: "date" },
      { name: "carrier", label: "Shipping Line / Airline" },
      { name: "vesselFlight", label: "Vessel / Flight Name" },
      { name: "voyageNumber", label: "Voyage / Flight Number" },
      { name: "shipper", label: "Shipper Name" },
      { name: "consignee", label: "Consignee Name" },
      { name: "notifyParty", label: "Notify Party" },
      { name: "portLoading", label: "Port of Loading / Departure" },
      { name: "portDischarge", label: "Port of Discharge / Arrival" },
      { name: "placeDelivery", label: "Place of Delivery" },
      { name: "departureDate", label: "Departure Date", type: "date" },
      { name: "arrivalDate", label: "Expected Arrival Date", type: "date" },
      { name: "containerNumber", label: "Container Number" },
      { name: "sealNumber", label: "Seal Number" },
      { name: "packageCount", label: "Number of Packages", type: "number" },
      { name: "grossWeight", label: "Gross Weight" },
      { name: "freightTerms", label: "Freight Terms", type: "select", options: ["Prepaid", "Collect"] },
      { name: "freightAmount", label: "Freight Amount", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: ["USD", "INR", "EUR", "GBP", "AED", "Other"] },
      { name: "remarks", label: "Additional Remarks", type: "textarea", full: true },
    ],
  },
  {
    id: "arrival",
    title: "Arrival Notice",
    subtitle: "Record shipment arrival information",
    icon: Bell,
    fields: [
      { name: "noticeNumber", label: "Arrival Notice Number" },
      { name: "noticeDate", label: "Notice Date", type: "date" },
      { name: "carrierAgent", label: "Carrier / Local Agent" },
      { name: "documentNumber", label: "B/L or AWB Number" },
      { name: "vesselFlight", label: "Vessel / Flight Name" },
      { name: "arrivalPort", label: "Arrival Port / Airport" },
      { name: "estimatedArrival", label: "Estimated Arrival Date", type: "date" },
      { name: "actualArrival", label: "Actual Arrival Date", type: "date" },
      { name: "containerNumber", label: "Container Number" },
      { name: "packageCount", label: "Number of Packages", type: "number" },
      { name: "freeTimeEnd", label: "Last Free Day", type: "date" },
      { name: "demurrageDetails", label: "Demurrage / Detention Details", type: "textarea", full: true },
      { name: "contactPerson", label: "Contact Person" },
      { name: "contactEmail", label: "Contact Email", type: "email" },
      { name: "remarks", label: "Additional Remarks", type: "textarea", full: true },
    ],
  },
  {
    id: "delivery",
    title: "Delivery Order",
    subtitle: "Record cargo release and delivery details",
    icon: FileCheck,
    fields: [
      { name: "deliveryOrderNumber", label: "Delivery Order Number" },
      { name: "issueDate", label: "Issue Date", type: "date" },
      { name: "carrierAgent", label: "Shipping Line / Agent" },
      { name: "importerName", label: "Importer Name" },
      { name: "billOfEntryNumber", label: "Bill of Entry Number" },
      { name: "transportDocumentNumber", label: "B/L or AWB Number" },
      { name: "portTerminal", label: "Port / Terminal" },
      { name: "containerNumber", label: "Container Number" },
      { name: "releaseStatus", label: "Release Status", type: "select", options: ["Pending", "Released", "On Hold"] },
      { name: "releaseDate", label: "Release Date", type: "date" },
      { name: "chargesPaid", label: "Charges Paid", type: "select", options: ["Yes", "No", "Partially"] },
      { name: "paymentReference", label: "Payment Reference Number" },
      { name: "pickupLocation", label: "Cargo Pickup Location" },
      { name: "lastFreeDay", label: "Last Free Day", type: "date" },
      { name: "remarks", label: "Additional Remarks", type: "textarea", full: true },
    ],
  },
];

const emptyData = {
  transport: {},
  arrival: {},
  delivery: {},
};

export default function Transportation({
  selectedImportId = "default",
  onBack,
  onPrevious,
  onNext,
}) {
  const [activeSection, setActiveSection] = useState("transport");
  const [formData, setFormData] = useState(emptyData);
  const [savedSections, setSavedSections] = useState([]);

  const storageKey = `tradeflow_import_transportation_${selectedImportId}`;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved) {
        setFormData({ ...emptyData, ...saved.formData });
        setSavedSections(saved.savedSections || []);
      } else {
        setFormData(emptyData);
        setSavedSections([]);
      }
    } catch {
      setFormData(emptyData);
      setSavedSections([]);
    }
  }, [storageKey]);

  const currentSection = sections.find(
    (section) => section.id === activeSection
  );

  const updateField = (fieldName, value) => {
    setFormData((previous) => ({
      ...previous,
      [activeSection]: {
        ...previous[activeSection],
        [fieldName]: value,
      },
    }));
  };

  const saveSection = (event) => {
    event.preventDefault();

    const updatedSavedSections = savedSections.includes(activeSection)
      ? savedSections
      : [...savedSections, activeSection];

    localStorage.setItem(
      storageKey,
      JSON.stringify({
        formData,
        savedSections: updatedSavedSections,
      })
    );

    setSavedSections(updatedSavedSections);
  };

  const goToSection = (sectionId) => {
    setActiveSection(sectionId);
  };

  const Icon = currentSection.icon;

  return (
    <div className="import-transport-page">
      <div className="import-transport-header">
        <div>
          <div className="import-transport-breadcrumb">
            Import <span>/</span> Transportation
          </div>
          <h1>Transportation</h1>
          <p>
            Manage transport documents, shipment arrival and cargo delivery
            information.
          </p>
        </div>

        <div className="import-transport-header-icon">
          <Anchor size={25} />
        </div>
      </div>

      <div className="import-transport-progress">
        <div className="import-transport-progress-top">
          <span>Transportation Documents</span>
          <span>{savedSections.length} of 3 completed</span>
        </div>
        <div className="import-transport-progress-track">
          <div
            className="import-transport-progress-fill"
            style={{ width: `${(savedSections.length / 3) * 100}%` }}
          />
        </div>
      </div>

      <div className="import-transport-layout">
        <aside className="import-transport-sidebar">
          <h3>Transportation</h3>
          <p className="import-transport-sidebar-subtitle">
            Shipment movement and delivery
          </p>

          {sections.map((section, index) => {
            const SectionIcon = section.icon;
            const isActive = activeSection === section.id;
            const isSaved = savedSections.includes(section.id);

            return (
              <button
                type="button"
                key={section.id}
                className={`import-transport-nav-item ${
                  isActive ? "active" : ""
                }`}
                onClick={() => goToSection(section.id)}
              >
                <span className="import-transport-nav-icon">
                  <SectionIcon size={18} />
                </span>
                <span className="import-transport-nav-text">
                  <strong>{section.title}</strong>
                  <small>Document {index + 1}</small>
                </span>
                {isSaved && (
                  <CheckCircle2
                    className="import-transport-saved-icon"
                    size={17}
                  />
                )}
              </button>
            );
          })}
        </aside>

        <main className="import-transport-form-card">
          <div className="import-transport-form-heading">
            <div className="import-transport-form-icon">
              <Icon size={22} />
            </div>
            <div>
              <h2>{currentSection.title}</h2>
              <p>{currentSection.subtitle}</p>
            </div>
            {savedSections.includes(activeSection) && (
              <span className="import-transport-saved-label">
                <CheckCircle2 size={15} /> Saved
              </span>
            )}
          </div>

          <form onSubmit={saveSection}>
            <div className="import-transport-fields">
              {currentSection.fields.map((field) => (
                <div
                  className={`import-transport-field ${
                    field.full ? "full-width" : ""
                  }`}
                  key={field.name}
                >
                  <label htmlFor={`${activeSection}-${field.name}`}>
                    {field.label}
                    {field.required && <span> *</span>}
                  </label>

                  {field.type === "textarea" ? (
                    <textarea
                      id={`${activeSection}-${field.name}`}
                      rows={3}
                      value={formData[activeSection]?.[field.name] || ""}
                      onChange={(e) =>
                        updateField(field.name, e.target.value)
                      }
                      placeholder={`Enter ${field.label.toLowerCase()}`}
                    />
                  ) : field.type === "select" ? (
                    <select
                      id={`${activeSection}-${field.name}`}
                      value={formData[activeSection]?.[field.name] || ""}
                      onChange={(e) =>
                        updateField(field.name, e.target.value)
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
                      id={`${activeSection}-${field.name}`}
                      type={field.type || "text"}
                      min={field.type === "number" ? "0" : undefined}
                      step={field.type === "number" ? "any" : undefined}
                      required={field.required || false}
                      value={formData[activeSection]?.[field.name] || ""}
                      onChange={(e) =>
                        updateField(field.name, e.target.value)
                      }
                      placeholder={
                        field.type === "date"
                          ? undefined
                          : `Enter ${field.label.toLowerCase()}`
                      }
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="import-transport-form-actions">
              <span className="import-transport-required-note">
                * Required fields
              </span>
              <button type="submit" className="import-transport-save-btn">
                <Save size={17} /> Save Details
              </button>
            </div>
          </form>

          <div className="import-transport-section-navigation">
            <button
              type="button"
              className="import-transport-secondary-btn"
              disabled={activeSection === "transport"}
              onClick={() => {
                const index = sections.findIndex(
                  (section) => section.id === activeSection
                );
                if (index > 0) goToSection(sections[index - 1].id);
              }}
            >
              <ArrowLeft size={16} /> Previous Document
            </button>

            <button
              type="button"
              className="import-transport-next-btn"
              disabled={activeSection === "delivery"}
              onClick={() => {
                const index = sections.findIndex(
                  (section) => section.id === activeSection
                );
                if (index < sections.length - 1) {
                  goToSection(sections[index + 1].id);
                }
              }}
            >
              Next Document <ArrowRight size={16} />
            </button>
          </div>
        </main>
      </div>

      <div className="import-transport-bottom-navigation">
        <button
          type="button"
          className="import-transport-secondary-btn"
          onClick={onPrevious || onBack}
        >
          <ArrowLeft size={17} /> Previous: Customs Clearance
        </button>

        <button
          type="button"
          className="import-transport-next-btn"
          onClick={onNext}
        >
          Next: Payment &amp; Closing <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}
