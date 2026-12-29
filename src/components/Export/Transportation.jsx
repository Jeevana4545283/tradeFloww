
import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Save,
  CheckCircle2,
  Plane,
  Ship,
  Upload,
  Paperclip,
  Send,
  Check,
  RefreshCw,
  Plus,
  Trash2,
  AlertCircle,
  ShieldCheck,
  PackageCheck
} from "lucide-react";

import "./Transportation.css";

// ==========================================
// HELPERS
// ==========================================

const getCompanyDetails = () => {
  try {
    const saved = localStorage.getItem("tradeflow_company_details");
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};

const getCompanyAddress = company =>
  [
    company.addressLine1,
    company.addressLine2,
    company.city,
    company.state,
    company.pinCode,
    company.country
  ].filter(Boolean).join(", ");

const getDocumentData = document => {
  if (!document) return {};

  return {
    ...(document.data || {}),
    ...(document.formData || {})
  };
};

const getTransportMode = shipment => {
  const mode = String(
    shipment?.transport ||
    shipment?.transportMode ||
    "Air"
  ).toLowerCase();

  return (
    mode.includes("sea") ||
    mode.includes("ocean") ||
    mode.includes("ship")
  ) ? "Sea" : "Air";
};

const createContainer = (size = "20 FT") => ({
  id: `${Date.now()}-${Math.random()}`,
  containerNumber: "",
  sealNumber: "",
  containerSize: size || "20 FT",
  grossWeight: ""
});

// ==========================================
// TRANSPORT DEFAULTS
// ==========================================

const getTransportDefaults = shipment => {
  const globalCompany = getCompanyDetails();

  const company = {
    ...globalCompany,
    ...(shipment?.companyDetails || {})
  };

  const invoice = getDocumentData(shipment?.documents?.E10);
  const packing = getDocumentData(shipment?.documents?.E11);
  const booking = getDocumentData(shipment?.documents?.E12);

  const productLines =
    invoice.productLines ||
    packing.productLines ||
    shipment?.productLines ||
    [];

  const productDescription = productLines.length
    ? productLines.map(line =>
        `${line.productName || line.description || "Product"} - Qty: ${line.quantity || ""} ${line.unit || ""}`
      ).join("\n")
    : shipment?.product || "";

  const packages =
    packing.productLines?.reduce(
      (total, line) =>
        total + Number(line.packageCount || 0),
      0
    ) ||
    packing.numberOfPackages ||
    packing.totalPackages ||
    shipment?.numberOfPackages ||
    "";

  const grossWeight =
    packing.productLines?.reduce(
      (total, line) =>
        total + Number(line.grossWeight || 0),
      0
    ) ||
    packing.grossWeight ||
    packing.totalGrossWeight ||
    shipment?.grossWeight ||
    "";

  return {
    shipperName: company.companyName || "",
    shipperAddress: getCompanyAddress(company),

    consigneeName:
      shipment?.buyerName ||
      shipment?.buyer ||
      "",

    productDescription,
    numberOfPackages: packages,
    grossWeight,

    shippingCompany:
      booking.shippingCompany || "",

    bookingNumber:
      booking.bookingNumber || "",

    vesselName:
      booking.vesselName || "",

    portOfLoading:
      booking.portOfLoading ||
      shipment?.portOfLoading ||
      "",

    portOfDischarge:
      booking.portOfDischarge ||
      shipment?.portOfDestination ||
      shipment?.destinationPort ||
      shipment?.destination ||
      "",

    departureDate:
      booking.departureDate ||
      booking.requestedDeparture ||
      "",

    arrivalDate:
      booking.arrivalDate || "",

    documentCutoff:
      booking.documentCutoff || "",

    cargoCutoff:
      booking.cargoCutoff || "",

    containerSize:
      booking.containerSize || "",

    containerCount:
      booking.containerCount || "",

    originAirport:
      shipment?.originAirport || "",

    destinationAirport:
      shipment?.destinationAirport || ""
  };
};

// ==========================================
// AIR WAYBILL - E18
// ==========================================

const airDocument = {
  id: "E18",
  name: "Air Waybill (AWB)",
  mode: "Air",
  icon: Plane,

  description:
    "Air cargo transport document issued by the airline or freight forwarder.",

  fields: [
    { name: "shipperName", label: "Shipper Name", required: true },
    { name: "shipperAddress", label: "Shipper Address", type: "textarea" },
    { name: "consigneeName", label: "Consignee Name", required: true },
    { name: "notifyParty", label: "Notify Party" },
    { name: "airlineName", label: "Preferred Airline" },
    { name: "originAirport", label: "Airport of Departure", required: true },
    { name: "destinationAirport", label: "Airport of Destination", required: true },
    { name: "productDescription", label: "Description of Goods", type: "textarea", required: true },
    { name: "numberOfPackages", label: "Number of Packages", type: "number", required: true },
    { name: "grossWeight", label: "Gross Weight" },
    { name: "dimensions", label: "Package Dimensions" },
    { name: "handlingInstructions", label: "Special Handling Instructions", type: "textarea" },
    { name: "requestedDepartureDate", label: "Requested Departure Date", type: "date" }
  ],

  reviewFields: [
    { name: "awbNumber", label: "AWB Number", required: true },
    { name: "awbDate", label: "AWB Issue Date", type: "date", required: true },
    { name: "airlineName", label: "Airline Name", required: true },
    { name: "flightNumber", label: "Flight Number" },
    { name: "originAirport", label: "Airport of Departure" },
    { name: "destinationAirport", label: "Airport of Destination" },
    { name: "departureDate", label: "Departure Date", type: "date" },
    { name: "arrivalDate", label: "Expected Arrival Date", type: "date" },
    { name: "numberOfPackages", label: "Number of Packages", type: "number" },
    { name: "grossWeight", label: "Gross Weight" },
    { name: "chargeableWeight", label: "Chargeable Weight" },
    { name: "freightCharges", label: "Freight Charges", type: "number" },
    {
      name: "currency",
      label: "Currency",
      type: "select",
      options: ["USD", "EUR", "INR", "GBP"]
    }
  ]
};

// ==========================================
// OCEAN BILL OF LADING - E19
// ==========================================

const seaDocument = {
  id: "E19",
  name: "Ocean Bill of Lading",
  mode: "Sea",
  icon: Ship,

  description:
    "Ocean cargo transport document issued by the shipping line or freight forwarder.",

  fields: [
    { name: "shipperName", label: "Shipper Name", required: true },
    { name: "shipperAddress", label: "Shipper Address", type: "textarea" },
    { name: "consigneeName", label: "Consignee Name", required: true },
    { name: "notifyParty", label: "Notify Party" },
    { name: "shippingLine", label: "Preferred Shipping Line" },
    { name: "portOfLoading", label: "Port of Loading", required: true },
    { name: "portOfDischarge", label: "Port of Discharge", required: true },
    { name: "placeOfDelivery", label: "Place of Delivery" },
    { name: "productDescription", label: "Description of Goods", type: "textarea", required: true },
    { name: "numberOfPackages", label: "Number of Packages", type: "number", required: true },
    { name: "grossWeight", label: "Gross Weight" },
    {
      name: "freightTerms",
      label: "Freight Terms",
      type: "select",
      options: ["Prepaid", "Collect"]
    },
    { name: "specialInstructions", label: "Special Shipping Instructions", type: "textarea" },
    { name: "requestedDepartureDate", label: "Requested Departure Date", type: "date" }
  ],

  reviewFields: [
    { name: "blNumber", label: "Bill of Lading Number", required: true },
    { name: "blDate", label: "B/L Issue Date", type: "date", required: true },
    { name: "shippingLine", label: "Shipping Line", required: true },
    { name: "bookingNumber", label: "Booking Number" },
    { name: "vesselName", label: "Vessel Name" },
    { name: "voyageNumber", label: "Voyage Number" },
    { name: "portOfLoading", label: "Port of Loading" },
    { name: "portOfDischarge", label: "Port of Discharge" },
    { name: "placeOfDelivery", label: "Place of Delivery" },
    { name: "departureDate", label: "Departure Date", type: "date" },
    { name: "arrivalDate", label: "Expected Arrival Date", type: "date" },
    { name: "numberOfPackages", label: "Number of Packages", type: "number" },
    { name: "grossWeight", label: "Gross Weight" },
    {
      name: "freightTerms",
      label: "Freight Terms",
      type: "select",
      options: ["Prepaid", "Collect"]
    }
  ]
};

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function Transportation({
  shipment,
  onUpdateDocument,
  onBack,
  onPrevious,
  onNext
}) {
  const transportMode = getTransportMode(shipment);
  const isSea = transportMode === "Sea";

  const activeDocument = isSea ? seaDocument : airDocument;
  const ActiveIcon = activeDocument.icon;
  const documentId = activeDocument.id;

  const [showDocument, setShowDocument] = useState(false);
  const [activeTab, setActiveTab] = useState("instructions");

  const [instructionData, setInstructionData] = useState({});
  const [reviewData, setReviewData] = useState({});
  const [containers, setContainers] = useState([createContainer()]);

  const [attachment, setAttachment] = useState(null);
  const [savedMessage, setSavedMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const savedDocument = shipment?.documents?.[documentId] || {};
  const status = savedDocument.status || "Pending";

  // ==========================================
  // E12 BOOKING + E17 CUSTOMS DATA
  // ==========================================

  const bookingRecord = shipment?.documents?.E12 || {};
  const bookingData = getDocumentData(bookingRecord);

  const customsRecord = shipment?.documents?.E17 || {};
  const customsData = getDocumentData(customsRecord);

  // Support both top-level and nested E17 LEO fields.
  const leoStatus =
    customsRecord.leoStatus ||
    customsData.leoStatus ||
    "Pending";

  const leoGranted =
    customsRecord.status === "Confirmed" &&
    leoStatus === "Granted";

  const vgmCompleted =
    Boolean(instructionData.vgmVerified) &&
    Number(instructionData.vgmWeight) > 0 &&
    Boolean(String(instructionData.vgmMethod || "").trim());

  const loadingAtCFS =
    instructionData.loadingLocation === "CFS";

  const portEntryReady =
    leoGranted && vgmCompleted;

  // ==========================================
  // INITIALIZE
  // ==========================================

  useEffect(() => {
    const saved = shipment?.documents?.[documentId] || {};
    const defaults = getTransportDefaults(shipment);

    const bookingCount = Number(defaults.containerCount || 0);
    const bookingSize = defaults.containerSize || "20 FT";

    const initialContainers = saved.containers?.length
      ? saved.containers
      : isSea && bookingCount > 0
        ? Array.from(
            { length: Math.min(bookingCount, 50) },
            () => createContainer(bookingSize)
          )
        : [createContainer(bookingSize)];

    setInstructionData({
      ...defaults,
      loadingLocation: "Factory",
      vgmWeight: "",
      vgmMethod: "",
      vgmVerified: false,
      ...(saved.instructionData || {})
    });

    setReviewData(saved.reviewData || {});
    setContainers(initialContainers);
    setAttachment(saved.attachment || null);

    setShowDocument(false);
    setActiveTab("instructions");
    setSavedMessage("");
  }, [shipment?.id, documentId]);

  // ==========================================
  // MESSAGE HELPER
  // ==========================================

  const showMessage = (message, type = "success") => {
    setSavedMessage(message);
    setMessageType(type);
  };

  // ==========================================
  // UPDATE DOCUMENT
  // ==========================================

  const updateDocument = data => {
    if (!onUpdateDocument) {
      showMessage(
        "Unable to save. Shipment connection is missing.",
        "error"
      );
      return false;
    }

    onUpdateDocument(documentId, data);
    return true;
  };

  // ==========================================
  // FORM CHANGE HANDLERS
  // ==========================================

  const handleInstructionChange = (name, value) => {
    setInstructionData(previous => ({
      ...previous,
      [name]: value
    }));

    setSavedMessage("");
  };

  const handleReviewChange = (name, value) => {
    setReviewData(previous => ({
      ...previous,
      [name]: value
    }));

    setSavedMessage("");
  };

  // ==========================================
  // CONTAINER HANDLERS
  // ==========================================

  const handleContainerChange = (id, name, value) => {
    setContainers(previous =>
      previous.map(container =>
        container.id === id
          ? { ...container, [name]: value }
          : container
      )
    );

    setSavedMessage("");
  };

  const addContainer = () => {
    setContainers(previous => [
      ...previous,
      createContainer(instructionData.containerSize || "20 FT")
    ]);
  };

  const removeContainer = id => {
    setContainers(previous =>
      previous.length > 1
        ? previous.filter(container => container.id !== id)
        : previous
    );
  };

  // ==========================================
  // AUTOFILL
  // ==========================================

  const handleAutofill = () => {
    const defaults = getTransportDefaults(shipment);

    setInstructionData(previous => ({
      ...previous,
      ...defaults
    }));

    if (isSea && Number(defaults.containerCount) > 0) {
      setContainers(previous => {
        if (
          previous.some(container =>
            container.containerNumber ||
            container.sealNumber ||
            container.grossWeight
          )
        ) {
          return previous;
        }

        return Array.from(
          { length: Math.min(Number(defaults.containerCount), 50) },
          () => createContainer(defaults.containerSize || "20 FT")
        );
      });
    }

    showMessage(
      "Company, shipment and E12 booking details refreshed successfully."
    );
  };

  // ==========================================
  // FILE UPLOAD
  // ==========================================

  const handleAttachment = event => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png"
    ];

    if (file.type && !allowedTypes.includes(file.type)) {
      showMessage(
        "Please upload a PDF, JPG or PNG file.",
        "error"
      );

      event.target.value = "";
      return;
    }

    // Prototype stores file metadata, not actual file bytes.
    setAttachment({
      name: file.name,
      size: file.size,
      type: file.type
    });

    setSavedMessage("");
    event.target.value = "";
  };

  // ==========================================
  // VGM HANDLER
  // ==========================================

  const handleVgmVerification = checked => {
    setInstructionData(previous => ({
      ...previous,
      vgmVerified: checked
    }));

    setSavedMessage("");
  };

  // ==========================================
  // SUBMIT SHIPPING INSTRUCTIONS
  // ==========================================

  const handleSubmitInstructions = event => {
    event.preventDefault();

    const requiredFields = activeDocument.fields.filter(
      field => field.required
    );

    const missingField = requiredFields.find(field =>
      !String(instructionData[field.name] ?? "").trim()
    );

    if (missingField) {
      showMessage(
        `Please enter ${missingField.label}.`,
        "error"
      );
      return;
    }

    if (isSea) {
      const invalidContainer = containers.some(container =>
        !String(container.containerNumber || "").trim() ||
        !String(container.sealNumber || "").trim() ||
        !container.grossWeight ||
        Number(container.grossWeight) <= 0
      );

      if (invalidContainer) {
        showMessage(
          "Enter container number, seal number and valid gross weight for every container.",
          "error"
        );
        return;
      }
    }

    const success = updateDocument({
      ...savedDocument,
      instructionData,
      containers: isSea ? containers : [],
      reviewData,
      attachment,

      // Preserve a previously confirmed transport document.
      status:
        savedDocument.status === "Confirmed"
          ? "Confirmed"
          : "Requested",

      requestedAt: new Date().toISOString()
    });

    if (success) {
      showMessage("Shipping Instructions submitted successfully.");
    }
  };

  // ==========================================
  // SAVE RECEIVED DOCUMENT REVIEW
  // ==========================================

  const handleSaveReview = event => {
    event.preventDefault();

    if (!attachment) {
      showMessage(
        `Please upload the ${activeDocument.name} first.`,
        "error"
      );
      return;
    }

    const requiredFields = activeDocument.reviewFields.filter(
      field => field.required
    );

    const missingField = requiredFields.find(field =>
      !String(reviewData[field.name] ?? "").trim()
    );

    if (missingField) {
      showMessage(
        `Please enter ${missingField.label}.`,
        "error"
      );
      return;
    }

    const success = updateDocument({
      ...savedDocument,
      instructionData,
      containers: isSea ? containers : [],
      reviewData,
      attachment,
      status: "Uploaded",
      uploadedAt: new Date().toISOString()
    });

    if (success) {
      showMessage(
        "Document details saved. Please review and confirm."
      );
    }
  };

  // ==========================================
  // CONFIRM DOCUMENT
  // ==========================================

  const handleConfirm = () => {
    if (!attachment) {
      showMessage(
        "Please upload the transport document first.",
        "error"
      );
      return;
    }

    const requiredFields = activeDocument.reviewFields.filter(
      field => field.required
    );

    const missingField = requiredFields.find(field =>
      !String(reviewData[field.name] ?? "").trim()
    );

    if (missingField) {
      showMessage(
        `Please enter ${missingField.label}.`,
        "error"
      );
      return;
    }

    const issueDate = isSea
      ? reviewData.blDate
      : reviewData.awbDate;

    if (
      issueDate &&
      issueDate > new Date().toISOString().slice(0, 10)
    ) {
      showMessage(
        "Document issue date cannot be in the future.",
        "error"
      );
      return;
    }

    const success = updateDocument({
      ...savedDocument,
      instructionData,
      containers: isSea ? containers : [],
      reviewData,
      attachment,
      status: "Confirmed",
      confirmedAt: new Date().toISOString()
    });

    if (success) {
      showMessage(
        `${activeDocument.name} confirmed successfully.`
      );
    }
  };

  // ==========================================
  // RENDER FORM FIELDS
  // ==========================================

  const renderFields = (fields, values, changeHandler) =>
    fields.map(field => {
      const fieldId = `${documentId}-${field.name}-${activeTab}`;

      const commonProps = {
        id: fieldId,
        name: field.name,
        required: Boolean(field.required),
        value: values[field.name] ?? "",
        placeholder: `Enter ${field.label.toLowerCase()}`,
        onChange: event =>
          changeHandler(field.name, event.target.value)
      };

      return (
        <div className="transport-field" key={field.name}>
          <label htmlFor={fieldId}>
            {field.label}

            {field.required && (
              <span className="transport-required"> *</span>
            )}
          </label>

          {field.type === "textarea" ? (
            <textarea {...commonProps} rows={3} />
          ) : field.type === "select" ? (
            <select {...commonProps}>
              <option value="">
                Select {field.label}
              </option>

              {field.options.map(option => (
                <option value={option} key={option}>
                  {option}
                </option>
              ))}
            </select>
          ) : (
            <input
              {...commonProps}
              type={field.type || "text"}
              min={field.type === "number" ? "0" : undefined}
              step={field.type === "number" ? "any" : undefined}
            />
          )}
        </div>
      );
    });

  // ==========================================
  // BOOKING INFORMATION
  // ==========================================

  const renderBookingInformation = () => (
    <div className="transport-instruction-note">
      <Ship size={18} />

      <div>
        <strong>E12 Booking Confirmation Details</strong>

        <p>
          Booking information is automatically loaded from
          Pre-Shipment. Update it in E12 if any booking detail changes.
        </p>

        <div className="transport-booking-summary">
          <p>
            <strong>Booking Number:</strong>{" "}
            {bookingData.bookingNumber || "Not available yet"}
          </p>

          <p>
            <strong>Shipping Company:</strong>{" "}
            {bookingData.shippingCompany || "Not available yet"}
          </p>

          <p>
            <strong>Vessel:</strong>{" "}
            {bookingData.vesselName || "Not available yet"}
          </p>

          <p>
            <strong>Document Cut-off:</strong>{" "}
            {bookingData.documentCutoff || "Not available"}
          </p>

          <p>
            <strong>Cargo Cut-off:</strong>{" "}
            {bookingData.cargoCutoff || "Not available"}
          </p>
        </div>
      </div>
    </div>
  );

  // ==========================================
  // CONTAINER SECTION
  // ==========================================

  const renderContainers = () => (
    <div className="transport-container-section">
      <div className="transport-container-heading">
        <div>
          <h4>Container Details</h4>

          <p>
            Enter individual container number, seal number, size and weight.
            E12 booking container count:{" "}
            {bookingData.containerCount || "Not specified"}.
          </p>
        </div>

        <button
          type="button"
          className="transport-add-container-btn"
          onClick={addContainer}
        >
          <Plus size={15} />
          Add Container
        </button>
      </div>

      {containers.map((container, index) => (
        <div
          className="transport-container-card"
          key={container.id}
        >
          <div className="transport-container-card-heading">
            <strong>Container {index + 1}</strong>

            {containers.length > 1 && (
              <button
                type="button"
                className="transport-remove-container-btn"
                onClick={() => removeContainer(container.id)}
              >
                <Trash2 size={15} />
                Remove
              </button>
            )}
          </div>

          <div className="transport-fields-grid">
            <div className="transport-field">
              <label>Container Number *</label>

              <input
                value={container.containerNumber}
                placeholder="Enter container number"
                onChange={event =>
                  handleContainerChange(
                    container.id,
                    "containerNumber",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="transport-field">
              <label>Seal Number *</label>

              <input
                value={container.sealNumber}
                placeholder="Enter seal number"
                onChange={event =>
                  handleContainerChange(
                    container.id,
                    "sealNumber",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="transport-field">
              <label>Container Size *</label>

              <select
                value={container.containerSize}
                onChange={event =>
                  handleContainerChange(
                    container.id,
                    "containerSize",
                    event.target.value
                  )
                }
              >
                <option value="20 FT">20 FT</option>
                <option value="40 FT">40 FT</option>
                <option value="40 FT HC">40 FT HC</option>
                <option value="45 FT HC">45 FT HC</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="transport-field">
              <label>Gross Weight *</label>

              <input
                type="number"
                min="0"
                step="any"
                value={container.grossWeight}
                placeholder="Enter weight"
                onChange={event =>
                  handleContainerChange(
                    container.id,
                    "grossWeight",
                    event.target.value
                  )
                }
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  // ==========================================
  // LOADING LOCATION + VGM
  // ==========================================

  const renderLoadingAndVgm = () => (
    <>
      <div className="transport-container-section">
        <div className="transport-container-heading">
          <div>
            <h4>Loading Location</h4>

            <p>
              Select where the cargo will be loaded.
              CFS loading and port entry are subject to customs clearance.
            </p>
          </div>
        </div>

        <div className="transport-fields-grid">
          <div className="transport-field">
            <label>Loading Location *</label>

            <select
              value={instructionData.loadingLocation || "Factory"}
              onChange={event =>
                handleInstructionChange(
                  "loadingLocation",
                  event.target.value
                )
              }
            >
              <option value="Factory">Factory</option>
              <option value="CFS">CFS</option>
            </select>
          </div>
        </div>
      </div>

      <div className="transport-container-section">
        <div className="transport-container-heading">
          <div>
            <h4>Verified Gross Mass (VGM)</h4>

            <p>
              Enter the verified gross mass before port entry for sea cargo.
            </p>
          </div>
        </div>

        <div className="transport-fields-grid">
          <div className="transport-field">
            <label>Verified Gross Weight *</label>

            <input
              type="number"
              min="0"
              step="any"
              value={instructionData.vgmWeight || ""}
              placeholder="Enter VGM weight"
              onChange={event =>
                handleInstructionChange(
                  "vgmWeight",
                  event.target.value
                )
              }
            />
          </div>

          <div className="transport-field">
            <label>VGM Method *</label>

            <select
              value={instructionData.vgmMethod || ""}
              onChange={event =>
                handleInstructionChange(
                  "vgmMethod",
                  event.target.value
                )
              }
            >
              <option value="">Select VGM method</option>

              <option value="Method 1 - Weigh packed container">
                Method 1 - Weigh packed container
              </option>

              <option value="Method 2 - Calculate total weight">
                Method 2 - Calculate total weight
              </option>
            </select>
          </div>
        </div>

        <label className="transport-vgm-check">
          <input
            type="checkbox"
            checked={Boolean(instructionData.vgmVerified)}
            onChange={event =>
              handleVgmVerification(event.target.checked)
            }
          />

          I confirm that the VGM details have been verified.
        </label>
      </div>
    </>
  );

  // ==========================================
  // READINESS STATUS
  // ==========================================

  const renderReadiness = () => (
    <div className="transport-container-section">
      <div className="transport-container-heading">
        <div>
          <h4>
            <ShieldCheck size={18} />
            Customs & Port Entry Readiness
          </h4>

          <p>
            Readiness is calculated from the confirmed Shipping Bill
            and the VGM details entered above.
          </p>
        </div>
      </div>

      <div className="transport-readiness-list">
        <div className="transport-readiness-item">
          {leoGranted ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}

          <div>
            <strong>Customs LEO Status</strong>

            <p>
              {leoGranted
                ? "LEO Granted — E17 Shipping Bill is confirmed."
                : `Not ready — E17 status: ${customsRecord.status || "Not Started"}, LEO: ${leoStatus}.`}
            </p>
          </div>
        </div>

        <div className="transport-readiness-item">
          {vgmCompleted ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}

          <div>
            <strong>VGM Verification</strong>

            <p>
              {vgmCompleted
                ? `VGM verified: ${instructionData.vgmWeight}`
                : "VGM weight, method and verification are required."}
            </p>
          </div>
        </div>

        <div className="transport-readiness-item">
          {portEntryReady ? (
            <PackageCheck size={18} />
          ) : (
            <AlertCircle size={18} />
          )}

          <div>
            <strong>Port Entry Readiness</strong>

            <p>
              {portEntryReady
                ? "LEO and VGM requirements are complete."
                : "Port entry is not ready. Complete both LEO and VGM requirements first."}
            </p>
          </div>
        </div>
      </div>

      {loadingAtCFS && !leoGranted && (
        <div className="transport-instruction-note">
          <AlertCircle size={17} />

          <div>
            <strong>CFS loading is waiting for Customs LEO</strong>

            <p>
              The shipment cannot proceed to the port until LEO is granted.
            </p>
          </div>
        </div>
      )}
    </div>
  );

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="transport-page">
      {!showDocument ? (
        <>
          <div className="transport-header">
            <div>
              <button
                type="button"
                className="transport-back-btn"
                onClick={onBack}
              >
                <ArrowLeft size={16} />
                Export Overview
              </button>

              <span className="transport-eyebrow">
                EXPORT DOCUMENTATION / TRANSPORTATION
              </span>

              <h2>{isSea ? "Sea Shipment" : "Air Shipment"}</h2>

              <p>
                Manage your {isSea ? "ocean" : "air"} shipment
                and its transport document.
              </p>
            </div>
          </div>

          <div className="shipment-overview-card">
            <div className="shipment-overview-heading">
              <div className="transport-heading-icon">
                <ActiveIcon size={22} />
              </div>

              <div>
                <span>
                  TRANSPORTATION / {activeDocument.mode.toUpperCase()}
                </span>

                <h3>{isSea ? "Sea Shipment" : "Air Shipment"}</h3>

                <p>
                  {isSea
                    ? "Manage sea cargo, containers, VGM and Ocean Bill of Lading."
                    : "Manage air cargo and Air Waybill."}
                </p>
              </div>
            </div>

            <div className="shipment-details-grid">
              <div>
                <span>Shipment ID</span>

                <strong>
                  {shipment?.shipmentId || shipment?.id || "—"}
                </strong>
              </div>

              <div>
                <span>Transport Mode</span>
                <strong>{activeDocument.mode}</strong>
              </div>

              <div>
                <span>Buyer</span>

                <strong>
                  {shipment?.buyerName || shipment?.buyer || "—"}
                </strong>
              </div>

              <div>
                <span>Product</span>
                <strong>{shipment?.product || "—"}</strong>
              </div>

              <div>
                <span>Quantity</span>
                <strong>{shipment?.quantity || "—"}</strong>
              </div>

              <div>
                <span>Transport Document Status</span>
                <strong>{status}</strong>
              </div>
            </div>

            {isSea && (
              <div className="shipment-document-section">
                <div>
                  <span className="transport-eyebrow">
                    CUSTOMS & PORT ENTRY
                  </span>

                  <h3>
                    {portEntryReady
                      ? "Port Entry Ready"
                      : "Port Entry Pending"}
                  </h3>

                  <p>
                    LEO: {leoGranted ? "Granted" : "Pending"} ·
                    {" "}VGM: {vgmCompleted ? "Verified" : "Pending"}
                  </p>
                </div>
              </div>
            )}

            <div className="shipment-document-section">
              <div>
                <span className="transport-eyebrow">
                  {documentId} TRANSPORT DOCUMENT
                </span>

                <h3>{activeDocument.name}</h3>
                <p>{activeDocument.description}</p>
              </div>

              <button
                type="button"
                className="transport-save-btn"
                onClick={() => {
                  setShowDocument(true);
                  setActiveTab("instructions");
                  setSavedMessage("");
                }}
              >
                Open {activeDocument.name}
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <div className="transport-footer">
            <button
              type="button"
              className="transport-nav-btn"
              onClick={onPrevious}
            >
              <ArrowLeft size={16} />
              Previous: Customs Clearance
            </button>

            <button
              type="button"
              className="transport-nav-btn transport-next-btn"
              onClick={onNext}
            >
              Next: Payment & Closing
              <ArrowRight size={16} />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="transport-header">
            <div>
              <button
                type="button"
                className="transport-back-btn"
                onClick={() => {
                  setShowDocument(false);
                  setSavedMessage("");
                }}
              >
                <ArrowLeft size={16} />
                Back to {isSea ? "Sea Shipment" : "Air Shipment"}
              </button>

              <span className="transport-eyebrow">
                EXPORT DOCUMENTATION / TRANSPORTATION / {documentId}
              </span>

              <h2>{activeDocument.name}</h2>

              <p>
                Manage shipping instructions and the received transport document.
              </p>
            </div>

            <div className="transport-progress-info">
              <strong>
                {status === "Confirmed"
                  ? "1 of 1 completed"
                  : "0 of 1 completed"}
              </strong>

              <div className="transport-progress-track">
                <span
                  style={{
                    width: status === "Confirmed" ? "100%" : "0%"
                  }}
                />
              </div>
            </div>
          </div>

          <div className="transport-layout">
            <aside className="transport-sidebar">
              <div className="transport-sidebar-heading">
                <span>TRANSPORT DOCUMENT</span>
                <strong>{activeDocument.mode} Shipment</strong>
              </div>

              <div className="transport-document-tab active">
                <span className="transport-tab-icon">
                  <ActiveIcon size={18} />
                </span>

                <span className="transport-tab-text">
                  <small>{documentId}</small>
                  <strong>{activeDocument.name}</strong>
                  <small>{status}</small>
                </span>

                {status === "Confirmed" && (
                  <CheckCircle2
                    size={17}
                    className="transport-tab-check"
                  />
                )}
              </div>
            </aside>

            <main className="transport-form-card">
              <div className="transport-form-heading">
                <div className="transport-heading-icon">
                  <ActiveIcon size={21} />
                </div>

                <div>
                  <span>
                    {documentId} DOCUMENT · {activeDocument.mode.toUpperCase()}
                  </span>

                  <h3>{activeDocument.name}</h3>
                  <p>{activeDocument.description}</p>
                </div>
              </div>

              <div className="transport-tabs">
                <button
                  type="button"
                  className={activeTab === "instructions" ? "active" : ""}
                  onClick={() => {
                    setActiveTab("instructions");
                    setSavedMessage("");
                  }}
                >
                  <Send size={15} />
                  Shipping Instructions
                </button>

                <button
                  type="button"
                  className={activeTab === "received" ? "active" : ""}
                  onClick={() => {
                    setActiveTab("received");
                    setSavedMessage("");
                  }}
                >
                  <FileText size={15} />
                  Received Document
                </button>
              </div>

              {activeTab === "instructions" ? (
                <form onSubmit={handleSubmitInstructions}>
                  {isSea && renderBookingInformation()}

                  <div className="transport-instruction-note">
                    <Send size={17} />

                    <div>
                      <strong>Send Shipping Instructions</strong>

                      <p>
                        Enter cargo and route details to share with
                        your airline, shipping line or freight forwarder.
                      </p>
                    </div>
                  </div>

                  <div className="transport-attachment-section">
                    <div>
                      <strong>Company & Shipment Details</strong>

                      <p>
                        Shipper information is connected to Company Setup.
                        Refresh details whenever your company profile changes.
                      </p>
                    </div>

                    <button
                      type="button"
                      className="transport-save-btn"
                      onClick={handleAutofill}
                    >
                      <RefreshCw size={15} />
                      Autofill Details
                    </button>
                  </div>

                  <div className="transport-fields-grid">
                    {renderFields(
                      activeDocument.fields,
                      instructionData,
                      handleInstructionChange
                    )}
                  </div>

                  {isSea && (
                    <>
                      {renderContainers()}
                      {renderLoadingAndVgm()}
                      {renderReadiness()}
                    </>
                  )}

                  {savedMessage && (
                    <div
                      className={`transport-success-message ${
                        messageType === "error"
                          ? "transport-error-message"
                          : ""
                      }`}
                    >
                      {messageType === "error"
                        ? <AlertCircle size={17} />
                        : <CheckCircle2 size={17} />}

                      {savedMessage}
                    </div>
                  )}

                  <div className="transport-form-actions">
                    <span>
                      <FileText size={15} />
                      {documentId} · Shipping Instructions
                    </span>

                    <button
                      type="submit"
                      className="transport-save-btn"
                    >
                      <Send size={16} />
                      Submit Instructions
                    </button>
                  </div>
                </form>
              ) : (
                <div>
                  <div className="transport-attachment-section">
                    <div>
                      <strong>Upload {activeDocument.name}</strong>

                      <p>
                        Upload the issued document received from
                        your airline, shipping line or forwarder.
                      </p>
                    </div>

                    <label className="transport-upload-btn">
                      <Upload size={15} />
                      Upload File

                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleAttachment}
                      />
                    </label>

                    {attachment && (
                      <div className="transport-attached-file">
                        <Paperclip size={15} />
                        {attachment.name}
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSaveReview}>
                    <div className="transport-instruction-note">
                      <FileText size={17} />

                      <div>
                        <strong>Review Received Document</strong>

                        <p>
                          Check the uploaded document and enter
                          its issued details below.
                        </p>
                      </div>
                    </div>

                    <div className="transport-fields-grid">
                      {renderFields(
                        activeDocument.reviewFields,
                        reviewData,
                        handleReviewChange
                      )}
                    </div>

                    {savedMessage && (
                      <div
                        className={`transport-success-message ${
                          messageType === "error"
                            ? "transport-error-message"
                            : ""
                        }`}
                      >
                        {messageType === "error"
                          ? <AlertCircle size={17} />
                          : <CheckCircle2 size={17} />}

                        {savedMessage}
                      </div>
                    )}

                    <div className="transport-form-actions">
                      <span>
                        <FileText size={15} />
                        {documentId} · Received Document
                      </span>

                      <button
                        type="submit"
                        className="transport-save-btn"
                      >
                        <Save size={16} />
                        Save Review Details
                      </button>
                    </div>
                  </form>

                  <div className="transport-form-actions">
                    <span>
                      {status === "Confirmed"
                        ? "Document confirmed"
                        : "Confirm after checking the uploaded document"}
                    </span>

                    <button
                      type="button"
                      className="transport-save-btn"
                      onClick={handleConfirm}
                      disabled={!attachment || status === "Confirmed"}
                    >
                      <Check size={16} />
                      Confirm Document
                    </button>
                  </div>
                </div>
              )}
            </main>
          </div>
        </>
      )}
    </div>
  );
}
