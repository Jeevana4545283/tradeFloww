
import React, { useEffect, useMemo, useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Save,
  CheckCircle2,
  ShieldCheck,
  ClipboardCheck,
  Upload,
  Paperclip,
  Check,
  FileCheck,
  RefreshCw,
  Plus,
  Trash2,
  AlertCircle
} from "lucide-react";

import "./CustomsClearance.css";

const BROKER_STORAGE_KEY = "tradeflow_cha_details";

const getCompanyDetails = () => {
  try {
    return JSON.parse(
      localStorage.getItem("tradeflow_company_details") || "{}"
    );
  } catch {
    return {};
  }
};

const getExporterData = () => {
  const company = getCompanyDetails();

  return {
    exporterName: company.companyName || "",
    iecNumber: company.iecNumber || "",
    authorisedPerson: company.contactPerson || ""
  };
};

const getSavedBroker = () => {
  try {
    return JSON.parse(
      localStorage.getItem(BROKER_STORAGE_KEY) || "{}"
    );
  } catch {
    return {};
  }
};

const createProductLine = (product = {}, index = 0) => ({
  id: product.id || `customs-line-${Date.now()}-${index}`,
  productName: product.productName || product.product || "",
  hsCode: product.hsCode || "",
  quantity: product.quantity || "",
  unit: product.unit || "",
  fobValue: product.fobValue || product.lineTotal || "",
  drawback: product.drawback || "",
  rodtep: product.rodtep || "",
  igst: product.igst || ""
});

const documents = [
  {
    id: "E16",
    name: "CHA Authorisation Letter",
    description:
      "Authorise your Customs House Agent to handle export customs procedures. Save broker details for reuse in future shipments.",
    icon: ShieldCheck,
    action: "generate",
    fields: [
      { name: "letterNumber", label: "Authorisation Letter Number" },
      { name: "letterDate", label: "Letter Date", type: "date" },
      { name: "exporterName", label: "Exporter / Company Name", required: true },
      { name: "iecNumber", label: "IEC Number", required: true },
      { name: "chaName", label: "CHA / Customs Broker Name", required: true },
      { name: "chaLicenseNumber", label: "CHA License Number", required: true },
      { name: "chaAddress", label: "CHA Address", type: "textarea" },
      { name: "portName", label: "Customs Port", required: true },
      { name: "validFrom", label: "Valid From", type: "date" },
      { name: "validUntil", label: "Valid Until", type: "date" },
      { name: "authorisedPerson", label: "Authorised Signatory", required: true },
      { name: "remarks", label: "Additional Instructions", type: "textarea" }
    ]
  },
  {
    id: "E17",
    name: "Shipping Bill",
    description:
      "Upload the Shipping Bill filed by your CHA. Verify product-wise HS codes, quantities, FOB values and export incentive details.",
    icon: ClipboardCheck,
    action: "upload",
    fields: [
      { name: "shippingBillNumber", label: "Shipping Bill Number", required: true },
      { name: "shippingBillDate", label: "Shipping Bill Date", type: "date", required: true },
      {
        name: "shippingBillType",
        label: "Shipping Bill Type",
        type: "select",
        options: [
          "Free Shipping Bill",
          "Drawback Shipping Bill",
          "Export Promotion Shipping Bill",
          "Other"
        ]
      },
      { name: "exporterName", label: "Exporter Name", required: true },
      { name: "iecNumber", label: "IEC Number", required: true },
      { name: "buyerName", label: "Buyer / Consignee Name", required: true },
      { name: "portOfLoading", label: "Port of Loading", required: true },
      { name: "destinationCountry", label: "Destination Country", required: true },
      { name: "customsLocation", label: "Customs Location / Port Code" },
      { name: "invoiceNumber", label: "Commercial Invoice Number" },
      { name: "invoiceValue", label: "Invoice Value", type: "number" },
      {
        name: "currency",
        label: "Currency",
        type: "select",
        options: ["USD", "EUR", "INR", "GBP"]
      },
      { name: "grossWeight", label: "Gross Weight" },
      { name: "netWeight", label: "Net Weight" },
      { name: "numberOfPackages", label: "Number of Packages", type: "number" },
      { name: "chaName", label: "CHA / Customs Broker" },
      {
        name: "leoStatus",
        label: "Let Export Order (LEO) Status",
        type: "select",
        options: ["Pending", "Granted", "On Hold", "Rejected"]
      },
      { name: "leoDate", label: "LEO Date", type: "date" },
      { name: "remarks", label: "Customs Remarks", type: "textarea" }
    ]
  }
];

export default function CustomsClearance({
  shipment,
  onUpdateDocument,
  onBack,
  onPrevious,
  onNext
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [formData, setFormData] = useState({});
  const [attachments, setAttachments] = useState({});
  const [savedMessage, setSavedMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const activeDocument = documents[activeIndex];
  const ActiveIcon = activeDocument.icon;

  const currentForm = formData[activeDocument.id] || {};
  const currentAttachment = attachments[activeDocument.id];

  const currentDocument =
    shipment?.documents?.[activeDocument.id] || {};

  const currentStatus = currentDocument.status || "Not Started";

  // ------------------------------------------
  // PRODUCT DETAILS FROM PRE-SHIPMENT
  // ------------------------------------------

  const getShipmentProductLines = () => {
    const invoiceData =
      shipment?.documents?.E10?.data ||
      shipment?.documents?.E10?.formData ||
      {};

    const packingData =
      shipment?.documents?.E11?.data ||
      shipment?.documents?.E11?.formData ||
      {};

    const invoiceLines = invoiceData.productLines || [];
    const packingLines = packingData.productLines || [];

    const sourceLines = invoiceLines.length
      ? invoiceLines
      : packingLines;

    if (sourceLines.length) {
      return sourceLines.map((line, index) => {
        const packedLine = packingLines.find(
          item => item.productName === line.productName
        );

        return createProductLine({
          ...line,
          packageCount: packedLine?.packageCount || "",
          packageType: packedLine?.packageType || ""
        }, index);
      });
    }

    return [
      createProductLine({
        productName:
          shipment?.product ||
          shipment?.productName ||
          "",
        quantity: shipment?.quantity || "",
        fobValue: shipment?.value || shipment?.totalAmount || ""
      })
    ];
  };

  // ------------------------------------------
  // INITIAL DATA
  // ------------------------------------------

  const getInitialFormData = (doc, savedData = {}) => {
    const exporter = getExporterData();
    const broker = getSavedBroker();

    const defaults = {};

    if (doc.id === "E16") {
      Object.assign(defaults, exporter, broker);
    }

    if (doc.id === "E17") {
      Object.assign(defaults, exporter);

      defaults.buyerName =
        shipment?.buyerName ||
        shipment?.buyer ||
        "";

      defaults.destinationCountry =
        shipment?.country ||
        "";

      defaults.portOfLoading =
        shipment?.portOfLoading ||
        "";

      defaults.invoiceValue =
        shipment?.value ||
        shipment?.totalAmount ||
        "";

      defaults.currency = shipment?.currency || "USD";

      defaults.invoiceNumber =
        shipment?.documents?.E10?.data?.invoiceNumber ||
        "";

      defaults.productLines = getShipmentProductLines();
    }

    return {
      ...defaults,
      ...savedData
    };
  };

  useEffect(() => {
    const savedDocuments = shipment?.documents || {};

    const initialForms = {};
    const initialAttachments = {};

    documents.forEach(doc => {
      const savedRecord = savedDocuments[doc.id] || {};

      initialForms[doc.id] = getInitialFormData(
        doc,
        savedRecord.formData || savedRecord.data || {}
      );

      if (savedRecord.attachment) {
        initialAttachments[doc.id] = savedRecord.attachment;
      } else if (savedRecord.fileName) {
        initialAttachments[doc.id] = {
          name: savedRecord.fileName,
          size: savedRecord.fileSize || 0,
          type: savedRecord.fileType || ""
        };
      }
    });

    setFormData(initialForms);
    setAttachments(initialAttachments);
    setSavedMessage("");
  }, [shipment?.id]);

  // ------------------------------------------
  // FORM HANDLERS
  // ------------------------------------------

  const handleChange = (fieldName, value) => {
    setFormData(previous => ({
      ...previous,
      [activeDocument.id]: {
        ...(previous[activeDocument.id] || {}),
        [fieldName]: value
      }
    }));

    setSavedMessage("");
  };

  const updateProductLine = (index, fieldName, value) => {
    const lines = [...(currentForm.productLines || [])];

    lines[index] = {
      ...lines[index],
      [fieldName]: value
    };

    handleChange("productLines", lines);
  };

  const addProductLine = () => {
    handleChange("productLines", [
      ...(currentForm.productLines || []),
      createProductLine({}, Date.now())
    ]);
  };

  const removeProductLine = index => {
    const lines = (currentForm.productLines || []).filter(
      (_, lineIndex) => lineIndex !== index
    );

    if (!lines.length) {
      setSavedMessage("At least one product line is required.");
      setMessageType("error");
      return;
    }

    handleChange("productLines", lines);
  };

  // ------------------------------------------
  // AUTOFILL
  // ------------------------------------------

  const handleAutofill = () => {
    const exporter = getExporterData();
    const broker = getSavedBroker();

    if (activeDocument.id === "E16") {
      setFormData(previous => ({
        ...previous,
        E16: {
          ...(previous.E16 || {}),
          ...exporter,
          ...broker
        }
      }));

      setSavedMessage(
        "Exporter and previously saved CHA details loaded."
      );
    }

    if (activeDocument.id === "E17") {
      setFormData(previous => ({
        ...previous,
        E17: {
          ...(previous.E17 || {}),
          ...exporter,
          buyerName:
            shipment?.buyerName ||
            shipment?.buyer ||
            "",
          destinationCountry: shipment?.country || "",
          portOfLoading: shipment?.portOfLoading || "",
          invoiceValue:
            shipment?.value ||
            shipment?.totalAmount ||
            "",
          invoiceNumber:
            shipment?.documents?.E10?.data?.invoiceNumber || "",
          productLines: getShipmentProductLines()
        }
      }));

      setSavedMessage(
        "Shipment, invoice and product details loaded. Review before saving."
      );
    }

    setMessageType("success");
  };

  // ------------------------------------------
  // SAVE DOCUMENT
  // ------------------------------------------

  const saveDocument = (documentId, data) => {
    if (!onUpdateDocument) {
      setSavedMessage(
        "Unable to save. Shipment connection is missing."
      );
      setMessageType("error");
      return false;
    }

    onUpdateDocument(documentId, data);
    return true;
  };

  // ------------------------------------------
  // VALIDATION
  // ------------------------------------------

  const validateFields = () => {
    const missing = activeDocument.fields.filter(field => {
      if (!field.required) return false;

      return !String(currentForm[field.name] ?? "").trim();
    });

    if (missing.length) {
      setSavedMessage(
        `Complete required fields: ${missing.map(field => field.label).join(", ")}.`
      );
      setMessageType("error");
      return false;
    }

    if (activeDocument.id === "E16") {
      if (
        currentForm.validFrom &&
        currentForm.validUntil &&
        currentForm.validUntil < currentForm.validFrom
      ) {
        setSavedMessage("Valid Until date cannot be earlier than Valid From.");
        setMessageType("error");
        return false;
      }
    }

    if (activeDocument.id === "E17") {
      const lines = currentForm.productLines || [];

      if (!lines.length) {
        setSavedMessage("Add at least one product line.");
        setMessageType("error");
        return false;
      }

      for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index];

        if (!String(line.productName || "").trim()) {
          setSavedMessage(`Enter product name for line ${index + 1}.`);
          setMessageType("error");
          return false;
        }

        if (!String(line.hsCode || "").trim()) {
          setSavedMessage(`Enter HS Code for product line ${index + 1}.`);
          setMessageType("error");
          return false;
        }

        if (
          !String(line.quantity || "").trim() ||
          Number(line.quantity) <= 0
        ) {
          setSavedMessage(`Enter a valid quantity for product line ${index + 1}.`);
          setMessageType("error");
          return false;
        }

        if (
          !String(line.fobValue || "").trim() ||
          Number(line.fobValue) < 0
        ) {
          setSavedMessage(`Enter a valid FOB value for product line ${index + 1}.`);
          setMessageType("error");
          return false;
        }
      }

      if (
        currentForm.leoStatus === "Granted" &&
        !currentForm.leoDate
      ) {
        setSavedMessage("Enter the LEO date when status is Granted.");
        setMessageType("error");
        return false;
      }

      if (
        currentForm.leoDate &&
        currentForm.shippingBillDate &&
        currentForm.leoDate < currentForm.shippingBillDate
      ) {
        setSavedMessage("LEO date cannot be earlier than Shipping Bill date.");
        setMessageType("error");
        return false;
      }
    }

    return true;
  };

  // ------------------------------------------
  // E16 GENERATE AND SAVE BROKER
  // ------------------------------------------

  const handleGenerate = event => {
    event.preventDefault();

    if (!validateFields()) return;

    const brokerData = {
      chaName: currentForm.chaName || "",
      chaLicenseNumber: currentForm.chaLicenseNumber || "",
      chaAddress: currentForm.chaAddress || "",
      portName: currentForm.portName || "",
      authorisedPerson: currentForm.authorisedPerson || "",
      validFrom: currentForm.validFrom || "",
      validUntil: currentForm.validUntil || ""
    };

    // Save broker details for future shipments.
    localStorage.setItem(
      BROKER_STORAGE_KEY,
      JSON.stringify(brokerData)
    );

    const saved = saveDocument("E16", {
      formData: currentForm,
      data: currentForm,
      status: "Generated",
      generatedAt: new Date().toISOString()
    });

    if (saved) {
      setSavedMessage(
        "CHA Authorisation Letter generated. Broker details saved for future shipments."
      );
      setMessageType("success");
    }
  };

  // ------------------------------------------
  // E17 UPLOAD
  // ------------------------------------------

  const handleAttachment = event => {
    const file = event.target.files?.[0];

    if (!file) return;

    const fileInfo = {
      name: file.name,
      size: file.size,
      type: file.type
    };

    setAttachments(previous => ({
      ...previous,
      E17: fileInfo
    }));

    setSavedMessage(
      `${file.name} selected. Save review details after checking the document.`
    );
    setMessageType("success");

    event.target.value = "";
  };

  // ------------------------------------------
  // SAVE E17 REVIEW
  // ------------------------------------------

  const handleSaveReview = event => {
    event.preventDefault();

    if (!currentAttachment) {
      setSavedMessage("Please upload the Shipping Bill first.");
      setMessageType("error");
      return;
    }

    if (!validateFields()) return;

    const saved = saveDocument("E17", {
      formData: currentForm,
      data: currentForm,
      attachment: currentAttachment,
      fileName: currentAttachment.name,
      fileSize: currentAttachment.size,
      fileType: currentAttachment.type,
      status: "Uploaded",
      uploadedAt: new Date().toISOString()
    });

    if (saved) {
      setSavedMessage(
        "Shipping Bill details saved. Review the information before confirming."
      );
      setMessageType("success");
    }
  };

  // ------------------------------------------
  // CONFIRM E17
  // ------------------------------------------

  const handleConfirm = () => {
    if (!currentAttachment) {
      setSavedMessage("Please upload the Shipping Bill first.");
      setMessageType("error");
      return;
    }

    if (!validateFields()) return;

    if (currentForm.leoStatus !== "Granted") {
      setSavedMessage(
        "Shipping Bill cannot be confirmed until LEO status is Granted."
      );
      setMessageType("error");
      return;
    }

    const saved = saveDocument("E17", {
      formData: currentForm,
      data: currentForm,
      attachment: currentAttachment,
      fileName: currentAttachment.name,
      fileSize: currentAttachment.size,
      fileType: currentAttachment.type,
      status: "Confirmed",
      confirmedAt: new Date().toISOString()
    });

    if (saved) {
      setSavedMessage(
        "Shipping Bill reviewed and confirmed successfully."
      );
      setMessageType("success");
    }
  };

  // ------------------------------------------
  // STATUS AND PROGRESS
  // ------------------------------------------

  const getStatus = id =>
    shipment?.documents?.[id]?.status || "Not Started";

  const completedCount = useMemo(
    () =>
      documents.filter(doc =>
        ["Generated", "Confirmed"].includes(getStatus(doc.id))
      ).length,
    [shipment]
  );

  const totalFobValue = (currentForm.productLines || []).reduce(
    (sum, line) => sum + Number(line.fobValue || 0),
    0
  );

  // ------------------------------------------
  // FIELD RENDERING
  // ------------------------------------------

  const renderField = field => {
    const value = currentForm[field.name] ?? "";

    const commonProps = {
      id: `${activeDocument.id}-${field.name}`,
      name: field.name,
      required: Boolean(field.required),
      value,
      onChange: event =>
        handleChange(field.name, event.target.value),
      placeholder: `Enter ${field.label.toLowerCase()}`
    };

    return (
      <div className="customs-field" key={field.name}>
        <label htmlFor={commonProps.id}>
          {field.label}
          {field.required && (
            <span className="customs-required"> *</span>
          )}
        </label>

        {field.type === "textarea" ? (
          <textarea {...commonProps} rows={3} />
        ) : field.type === "select" ? (
          <select {...commonProps}>
            <option value="">Select {field.label}</option>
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
  };

  // ------------------------------------------
  // PRODUCT-WISE SHIPPING BILL DETAILS
  // ------------------------------------------

  const renderProductLines = () => (
    <div className="customs-product-section">
      <div className="customs-product-heading">
        <div>
          <h4>Product-wise Shipping Bill Details</h4>
          <p>
            Verify HS Code, quantity and FOB value for every product.
          </p>
        </div>

        <button
          type="button"
          className="customs-save-btn"
          onClick={addProductLine}
        >
          <Plus size={15} />
          Add Product
        </button>
      </div>

      {(currentForm.productLines || []).map((line, index) => (
        <div className="customs-product-card" key={line.id || index}>
          <div className="customs-product-card-heading">
            <strong>Product Line {index + 1}</strong>

            <button
              type="button"
              className="customs-remove-btn"
              onClick={() => removeProductLine(index)}
            >
              <Trash2 size={15} />
              Remove
            </button>
          </div>

          <div className="customs-fields-grid">
            <div className="customs-field">
              <label>Product Name *</label>
              <input
                value={line.productName || ""}
                onChange={event =>
                  updateProductLine(index, "productName", event.target.value)
                }
                placeholder="Product name"
              />
            </div>

            <div className="customs-field">
              <label>HS Code *</label>
              <input
                value={line.hsCode || ""}
                onChange={event =>
                  updateProductLine(index, "hsCode", event.target.value)
                }
                placeholder="Enter HS Code"
              />
            </div>

            <div className="customs-field">
              <label>Quantity *</label>
              <input
                type="number"
                min="0"
                step="any"
                value={line.quantity || ""}
                onChange={event =>
                  updateProductLine(index, "quantity", event.target.value)
                }
              />
            </div>

            <div className="customs-field">
              <label>Unit</label>
              <input
                value={line.unit || ""}
                onChange={event =>
                  updateProductLine(index, "unit", event.target.value)
                }
                placeholder="KG / MT / Pieces"
              />
            </div>

            <div className="customs-field">
              <label>FOB Value *</label>
              <input
                type="number"
                min="0"
                step="any"
                value={line.fobValue || ""}
                onChange={event =>
                  updateProductLine(index, "fobValue", event.target.value)
                }
              />
            </div>

            <div className="customs-field">
              <label>Drawback Amount</label>
              <input
                type="number"
                min="0"
                step="any"
                value={line.drawback || ""}
                onChange={event =>
                  updateProductLine(index, "drawback", event.target.value)
                }
              />
            </div>

            <div className="customs-field">
              <label>RoDTEP Amount</label>
              <input
                type="number"
                min="0"
                step="any"
                value={line.rodtep || ""}
                onChange={event =>
                  updateProductLine(index, "rodtep", event.target.value)
                }
              />
            </div>

            <div className="customs-field">
              <label>IGST Amount</label>
              <input
                type="number"
                min="0"
                step="any"
                value={line.igst || ""}
                onChange={event =>
                  updateProductLine(index, "igst", event.target.value)
                }
              />
            </div>
          </div>
        </div>
      ))}

      <div className="customs-fob-total">
        <span>Total FOB Value</span>
        <strong>
          {currentForm.currency || "USD"} {totalFobValue.toFixed(2)}
        </strong>
      </div>
    </div>
  );

  if (!shipment) {
    return (
      <div className="customs-page">
        <div className="customs-form-card">
          <AlertCircle size={20} />
          Select an export shipment before opening Customs Clearance.
          <button
            type="button"
            className="customs-back-btn"
            onClick={onBack}
          >
            Back to Export Overview
          </button>
        </div>
      </div>
    );
  }

  // ------------------------------------------
  // MAIN UI
  // ------------------------------------------

  return (
    <div className="customs-page">
      <div className="customs-header">
        <div>
          <button
            type="button"
            className="customs-back-btn"
            onClick={onBack}
          >
            <ArrowLeft size={16} />
            Export Overview
          </button>

          <span className="customs-eyebrow">
            EXPORT DOCUMENTATION / CUSTOMS CLEARANCE
          </span>

          <h2>Customs Clearance</h2>

          <p>
            {shipment.buyerName || shipment.buyer || "Selected shipment"}
            {" · "}
            {shipment.id}
          </p>
        </div>

        <div className="customs-progress-info">
          <strong>{completedCount} of 2 completed</strong>

          <div className="customs-progress-track">
            <span
              style={{
                width: `${completedCount * 50}%`
              }}
            />
          </div>
        </div>
      </div>

      <div className="customs-layout">
        <aside className="customs-sidebar">
          <div className="customs-sidebar-heading">
            <span>DOCUMENT CHECKLIST</span>
            <strong>02 Documents</strong>
          </div>

          {documents.map((doc, index) => {
            const Icon = doc.icon;
            const status = getStatus(doc.id);

            return (
              <button
                type="button"
                key={doc.id}
                className={`customs-document-tab ${
                  activeIndex === index ? "active" : ""
                }`}
                onClick={() => {
                  setActiveIndex(index);
                  setSavedMessage("");
                }}
              >
                <span className="customs-tab-icon">
                  <Icon size={18} />
                </span>

                <span className="customs-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.name}</strong>
                  <small>{status}</small>
                </span>

                {["Generated", "Confirmed"].includes(status) && (
                  <CheckCircle2
                    size={17}
                    className="customs-tab-check"
                  />
                )}
              </button>
            );
          })}
        </aside>

        <main className="customs-form-card">
          <div className="customs-form-heading">
            <div className="customs-heading-icon">
              <ActiveIcon size={21} />
            </div>

            <div>
              <span>
                {activeDocument.id} DOCUMENT ·{" "}
                {activeDocument.action === "generate"
                  ? "CREATED BY EXPORTER"
                  : "RECEIVED DOCUMENT"}
              </span>

              <h3>{activeDocument.name}</h3>
              <p>{activeDocument.description}</p>
            </div>
          </div>

          {activeDocument.id === "E16" && (
            <div className="customs-attachment-section">
              <div>
                <strong>Exporter and Broker Details</strong>
                <p>
                  Exporter details are linked to Company Setup.
                  Previously saved CHA details can be reused.
                </p>
              </div>

              <button
                type="button"
                className="customs-save-btn"
                onClick={handleAutofill}
              >
                <RefreshCw size={15} />
                Autofill Details
              </button>
            </div>
          )}

          {activeDocument.id === "E17" && (
            <div className="customs-attachment-section">
              <div>
                <strong>Upload Shipping Bill</strong>
                <p>
                  Upload the Shipping Bill received from your CHA after customs filing.
                </p>
              </div>

              <label className="customs-upload-btn">
                <Upload size={15} />
                Upload File
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleAttachment}
                  hidden
                />
              </label>

              {currentAttachment && (
                <div className="customs-attached-file">
                  <Paperclip size={15} />
                  <span>{currentAttachment.name}</span>
                </div>
              )}
            </div>
          )}

          <form
            onSubmit={
              activeDocument.action === "generate"
                ? handleGenerate
                : handleSaveReview
            }
          >
            <div className="customs-fields-grid">
              {activeDocument.fields.map(renderField)}
            </div>

            {activeDocument.id === "E17" && renderProductLines()}

            {savedMessage && (
              <div
                className={`customs-success-message ${
                  messageType === "error" ? "customs-error-message" : ""
                }`}
                role="status"
              >
                {messageType === "error" ? (
                  <AlertCircle size={17} />
                ) : (
                  <CheckCircle2 size={17} />
                )}
                {savedMessage}
              </div>
            )}

            <div className="customs-form-actions">
              <span>
                <FileText size={15} />
                {activeDocument.id} · {activeDocument.name}
              </span>

              <button
                type="submit"
                className="customs-save-btn"
              >
                {activeDocument.action === "generate" ? (
                  <>
                    <FileCheck size={16} />
                    Generate Letter
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    Save Review Details
                  </>
                )}
              </button>
            </div>
          </form>

          {activeDocument.id === "E17" && (
            <div className="customs-form-actions">
              <span>
                {currentStatus === "Confirmed"
                  ? "Shipping Bill confirmed"
                  : "LEO must be Granted before confirmation"}
              </span>

              <button
                type="button"
                className="customs-save-btn"
                onClick={handleConfirm}
                disabled={
                  !currentAttachment ||
                  currentStatus === "Confirmed"
                }
              >
                <Check size={16} />
                Confirm Shipping Bill
              </button>
            </div>
          )}
        </main>
      </div>

      <div className="customs-footer">
        <button
          type="button"
          className="customs-nav-btn"
          onClick={onPrevious}
        >
          <ArrowLeft size={16} />
          Previous: Pre-Shipment
        </button>

        <button
          type="button"
          className="customs-nav-btn customs-next-btn"
          onClick={onNext}
        >
          Next: Transportation
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
