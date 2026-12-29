
import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Save,
  CheckCircle2,
  Receipt,
  Landmark,
  Upload,
  Paperclip,
  Building2,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Download,
  X,
  ClipboardCheck
} from "lucide-react";

import "./PaymentClosing.css";

const COMPANY_KEY = "tradeflow_company_details";

const documents = [
  {
    id: "E20",
    name: "Bill of Exchange",
    description: "Create and maintain the export payment bill.",
    type: "created",
    icon: Receipt
  },
  {
    id: "E21",
    name: "e-BRC",
    description: "Upload and confirm the electronic Bank Realisation Certificate.",
    type: "received",
    icon: Landmark
  }
];

const initialBillData = {
  billNumber: "",
  billDate: "",
  exporterName: "",
  exporterAddress: "",
  exporterIEC: "",
  exporterGSTIN: "",
  exporterEmail: "",
  exporterPhone: "",
  buyerName: "",
  buyerAddress: "",
  bankName: "",
  bankReference: "",
  invoiceNumber: "",
  billAmount: "",
  currency: "USD",
  paymentType: "",
  dueDate: "",
  acceptanceStatus: "Pending",
  paymentStatus: "Pending",
  remarks: ""
};

const initialEbrcData = {
  ebrcNumber: "",
  certificateDate: "",
  bankName: "",
  shippingBillNumber: "",
  realisedAmount: "",
  currency: "USD",
  realisationDate: "",
  remarks: ""
};

const getCompanyDetails = () => {
  try {
    return JSON.parse(localStorage.getItem(COMPANY_KEY) || "{}");
  } catch {
    return {};
  }
};

const getExporterData = (shipment) => {
  const company = {
    ...getCompanyDetails(),
    ...(shipment?.companyDetails || {})
  };

  return {
    exporterName: company.companyName || company.name || "",
    exporterAddress: company.address || "",
    exporterIEC: company.iecNumber || company.iec || "",
    exporterGSTIN: company.gstin || company.gstNumber || "",
    exporterEmail: company.email || "",
    exporterPhone: company.phone || company.mobile || ""
  };
};

const getDocumentData = (document) => {
  if (!document) return {};
  return (
    document.formData ||
    document.data ||
    document.reviewData ||
    {}
  );
};

const getPaymentMethod = (shipment) => {
  return String(
    shipment?.payment ||
    shipment?.paymentTerms ||
    shipment?.paymentMethod ||
    ""
  )
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
};

const isBillRequired = (shipment) => {
  const payment = getPaymentMethod(shipment);

  return (
    payment === "lc" ||
    payment === "advance + lc" ||
    payment === "advance+lc" ||
    payment.includes("letter of credit") ||
    payment.includes("lc")
  );
};

const isFutureDate = (date) => {
  if (!date) return false;

  const selected = new Date(`${date}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return selected > today;
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

const getStatus = (document) => document?.status || "Pending";

const getAttachmentName = (attachment) => {
  if (!attachment) return "";
  return attachment.name || attachment.fileName || "Attached document";
};

export default function PaymentClosing({
  shipment,
  shipmentId,
  canFinish = true,
  onUpdateShipment,
  onUpdateDocument,
  onBack,
  onPrevious,
  onFinish
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  const [billData, setBillData] = useState(initialBillData);
  const [ebrcData, setEbrcData] = useState(initialEbrcData);

  const [attachments, setAttachments] = useState({
    E20: null,
    E21: null
  });

  const [localDocuments, setLocalDocuments] = useState({});
  const [savedMessage, setSavedMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const currentDocument = documents[activeIndex];
  const currentId = currentDocument.id;

  const billRequired = isBillRequired(shipment);

  useEffect(() => {
    if (!shipment) return;

    const savedDocuments = shipment.documents || {};
    const savedBill = getDocumentData(savedDocuments.E20);
    const savedEbrc = getDocumentData(savedDocuments.E21);

    const exporter = getExporterData(shipment);

    setBillData({
      ...initialBillData,
      ...exporter,
      ...savedBill
    });

    setEbrcData({
      ...initialEbrcData,
      ...savedEbrc
    });

    setAttachments({
      E20: savedDocuments.E20?.attachment || null,
      E21: savedDocuments.E21?.attachment || null
    });

    setLocalDocuments(savedDocuments);
    setSavedMessage("");
    setErrorMessage("");
  }, [shipment?.id, shipmentId]);

  const updateBillField = (field, value) => {
    setBillData((previous) => ({
      ...previous,
      [field]: value
    }));
    setErrorMessage("");
    setSavedMessage("");
  };

  const updateEbrcField = (field, value) => {
    setEbrcData((previous) => ({
      ...previous,
      [field]: value
    }));
    setErrorMessage("");
    setSavedMessage("");
  };

  const updateLocalDocument = (documentId, payload) => {
    setLocalDocuments((previous) => ({
      ...previous,
      [documentId]: {
        ...(previous[documentId] || {}),
        ...payload
      }
    }));

    if (typeof onUpdateDocument === "function") {
      onUpdateDocument(documentId, payload);
    }
  };

  const updateShipmentPaymentDetails = (payload) => {
    if (typeof onUpdateShipment === "function") {
      onUpdateShipment({
        paymentDetails: payload
      });
    }
  };

  const handleAttachment = (documentId, event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png"
    ];

    if (!allowedTypes.includes(file.type)) {
      setErrorMessage("Please upload a PDF, JPG, or PNG file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage("File size must be less than 10 MB.");
      event.target.value = "";
      return;
    }

    const fileInfo = {
      name: file.name,
      fileName: file.name,
      size: file.size,
      type: file.type,
      uploadedAt: new Date().toISOString()
    };

    setAttachments((previous) => ({
      ...previous,
      [documentId]: fileInfo
    }));

    setErrorMessage("");
    setSavedMessage(
      "File selected. Save the document to update its record."
    );
  };

  const removeAttachment = (documentId) => {
    setAttachments((previous) => ({
      ...previous,
      [documentId]: null
    }));

    setSavedMessage("");
    setErrorMessage("");
  };

  const validateBill = () => {
    const requiredFields = [
      ["billNumber", "Bill number"],
      ["billDate", "Bill date"],
      ["exporterName", "Exporter name"],
      ["buyerName", "Buyer name"],
      ["bankName", "Bank name"],
      ["invoiceNumber", "Invoice number"],
      ["billAmount", "Bill amount"],
      ["currency", "Currency"],
      ["paymentType", "Payment type"],
      ["dueDate", "Due date"]
    ];

    for (const [field, label] of requiredFields) {
      if (!String(billData[field] || "").trim()) {
        return `${label} is required.`;
      }
    }

    if (Number(billData.billAmount) <= 0) {
      return "Bill amount must be greater than zero.";
    }

    if (isFutureDate(billData.billDate)) {
      return "Bill date cannot be in the future.";
    }

    if (isFutureDate(billData.dueDate)) {
      return "Due date cannot be in the future.";
    }

    return "";
  };

  const validateEbrc = () => {
    const requiredFields = [
      ["ebrcNumber", "e-BRC number"],
      ["certificateDate", "Certificate date"],
      ["bankName", "Bank name"],
      ["shippingBillNumber", "Shipping Bill number"],
      ["realisedAmount", "Realised amount"],
      ["currency", "Currency"],
      ["realisationDate", "Realisation date"]
    ];

    for (const [field, label] of requiredFields) {
      if (!String(ebrcData[field] || "").trim()) {
        return `${label} is required.`;
      }
    }

    if (Number(ebrcData.realisedAmount) <= 0) {
      return "Realised amount must be greater than zero.";
    }

    if (isFutureDate(ebrcData.certificateDate)) {
      return "Certificate date cannot be in the future.";
    }

    if (isFutureDate(ebrcData.realisationDate)) {
      return "Realisation date cannot be in the future.";
    }

    return "";
  };

  const handleSaveBill = () => {
    const validationError = validateBill();

    if (validationError) {
      setErrorMessage(validationError);
      setSavedMessage("");
      return;
    }

    setSaving(true);

    const payload = {
      status: "Generated",
      type: "created",
      data: { ...billData },
      formData: { ...billData },
      attachment: attachments.E20,
      generatedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    updateLocalDocument("E20", payload);

    updateShipmentPaymentDetails({
      billNumber: billData.billNumber,
      billAmount: billData.billAmount,
      currency: billData.currency,
      paymentStatus: billData.paymentStatus
    });

    setSaving(false);
    setErrorMessage("");
    setSavedMessage("Bill of Exchange generated successfully.");
  };

  const handleSaveEbrcReview = () => {
    const validationError = validateEbrc();

    if (validationError) {
      setErrorMessage(validationError);
      setSavedMessage("");
      return;
    }

    setSaving(true);

    const payload = {
      status: "Uploaded",
      type: "received",
      data: { ...ebrcData },
      reviewData: { ...ebrcData },
      attachment: attachments.E21,
      uploadedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    updateLocalDocument("E21", payload);

    setSaving(false);
    setErrorMessage("");
    setSavedMessage(
      "e-BRC details saved. Confirm the document after verification."
    );
  };

  const handleConfirmEbrc = () => {
    const validationError = validateEbrc();

    if (validationError) {
      setErrorMessage(validationError);
      setSavedMessage("");
      return;
    }

    if (!attachments.E21) {
      setErrorMessage("Please attach the e-BRC file before confirming.");
      setSavedMessage("");
      return;
    }

    setSaving(true);

    const payload = {
      status: "Confirmed",
      type: "received",
      data: { ...ebrcData },
      reviewData: { ...ebrcData },
      attachment: attachments.E21,
      confirmedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    updateLocalDocument("E21", payload);

    setSaving(false);
    setErrorMessage("");
    setSavedMessage("e-BRC confirmed successfully.");
  };

  const getDocumentRecord = (documentId) => {
    return (
      localDocuments[documentId] ||
      shipment?.documents?.[documentId] ||
      {}
    );
  };

  const isDocumentComplete = (documentId) => {
    const status = getStatus(getDocumentRecord(documentId));

    if (documentId === "E20") {
      return ["Generated", "Confirmed"].includes(status);
    }

    if (documentId === "E21") {
      return status === "Confirmed";
    }

    return false;
  };

  const requiredDocuments = useMemo(() => {
    return billRequired ? ["E20", "E21"] : ["E21"];
  }, [billRequired]);

  const completedCount = requiredDocuments.filter(
    (id) => isDocumentComplete(id)
  ).length;

  const allRequiredCompleted =
    requiredDocuments.length > 0 &&
    completedCount === requiredDocuments.length;

  const canFinishExport = allRequiredCompleted && canFinish;

  const progress = requiredDocuments.length
    ? Math.round((completedCount / requiredDocuments.length) * 100)
    : 0;

  const getStatusClass = (status) => {
    if (status === "Confirmed" || status === "Generated") {
      return "status-completed";
    }

    if (status === "Uploaded") {
      return "status-uploaded";
    }

    return "status-pending";
  };

  const handleFinish = () => {
    if (!canFinishExport) {
      setErrorMessage(
        "Complete all required payment documents and previous export stages before finishing."
      );
      setSavedMessage("");
      return;
    }

    if (typeof onFinish === "function") {
      onFinish();
    }
  };

  const goToDocument = (index) => {
    setActiveIndex(index);
    setSavedMessage("");
    setErrorMessage("");
  };

  const handleBack = () => {
    if (typeof onBack === "function") {
      onBack();
    } else if (typeof onPrevious === "function") {
      onPrevious();
    }
  };

  const renderField = (
    label,
    field,
    value,
    onChange,
    options = {}
  ) => {
    const {
      type = "text",
      required = false,
      placeholder = "",
      disabled = false,
      rows = 3,
      choices = null,
      min = undefined,
      step = undefined
    } = options;

    return (
      <div className="payment-form-group" key={field}>
        <label htmlFor={field}>
          {label}
          {required && <span className="payment-required">*</span>}
        </label>

        {type === "textarea" ? (
          <textarea
            id={field}
            value={value || ""}
            onChange={(event) => onChange(field, event.target.value)}
            placeholder={placeholder}
            rows={rows}
            disabled={disabled}
          />
        ) : type === "select" ? (
          <select
            id={field}
            value={value || ""}
            onChange={(event) => onChange(field, event.target.value)}
            disabled={disabled}
          >
            <option value="">Select {label}</option>
            {choices?.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={field}
            type={type}
            value={value ?? ""}
            onChange={(event) => onChange(field, event.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            min={min}
            step={step}
          />
        )}
      </div>
    );
  };

  const renderAttachment = (documentId) => {
    const attachment = attachments[documentId];

    return (
      <div className="payment-upload-section">
        <label className="payment-section-label">
          Supporting Document
        </label>

        {attachment ? (
          <div className="payment-file-preview">
            <div className="payment-file-icon">
              <FileText size={20} />
            </div>

            <div className="payment-file-info">
              <strong>{getAttachmentName(attachment)}</strong>
              <span>
                {attachment.size
                  ? `${(attachment.size / 1024).toFixed(1)} KB`
                  : "File selected"}
              </span>
            </div>

            <button
              type="button"
              className="payment-icon-btn payment-remove-file"
              onClick={() => removeAttachment(documentId)}
              title="Remove attachment"
            >
              <X size={17} />
            </button>
          </div>
        ) : (
          <label className="payment-upload-box">
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(event) =>
                handleAttachment(documentId, event)
              }
            />
            <Upload size={22} />
            <strong>Click to upload a file</strong>
            <span>PDF, JPG or PNG · Maximum 10 MB</span>
          </label>
        )}
      </div>
    );
  };

  const renderBillForm = () => (
    <>
      <div className="payment-form-heading">
        <div>
          <h3>Bill of Exchange Details</h3>
          <p>
            Enter the payment bill information for this export shipment.
          </p>
        </div>
        <span className="payment-created-label">
          <FileText size={14} />
          Created by Exporter
        </span>
      </div>

      <div className="payment-form-section">
        <h4>
          <Receipt size={17} />
          Bill Information
        </h4>

        <div className="payment-form-grid">
          {renderField(
            "Bill Number",
            "billNumber",
            billData.billNumber,
            updateBillField,
            { required: true, placeholder: "Enter bill number" }
          )}

          {renderField(
            "Bill Date",
            "billDate",
            billData.billDate,
            updateBillField,
            { type: "date", required: true }
          )}

          {renderField(
            "Invoice Number",
            "invoiceNumber",
            billData.invoiceNumber,
            updateBillField,
            { required: true, placeholder: "Enter invoice number" }
          )}

          {renderField(
            "Payment Type",
            "paymentType",
            billData.paymentType,
            updateBillField,
            {
              type: "select",
              required: true,
              choices: [
                { value: "LC", label: "Letter of Credit (LC)" },
                { value: "DP", label: "Documents against Payment (DP)" },
                { value: "DA", label: "Documents against Acceptance (DA)" },
                { value: "Advance", label: "Advance Payment" },
                { value: "Other", label: "Other" }
              ]
            }
          )}

          {renderField(
            "Bill Amount",
            "billAmount",
            billData.billAmount,
            updateBillField,
            {
              type: "number",
              required: true,
              placeholder: "Enter amount",
              min: "0",
              step: "0.01"
            }
          )}

          {renderField(
            "Currency",
            "currency",
            billData.currency,
            updateBillField,
            {
              type: "select",
              required: true,
              choices: [
                { value: "USD", label: "USD - US Dollar" },
                { value: "INR", label: "INR - Indian Rupee" },
                { value: "EUR", label: "EUR - Euro" },
                { value: "GBP", label: "GBP - Pound Sterling" },
                { value: "AED", label: "AED - UAE Dirham" },
                { value: "JPY", label: "JPY - Japanese Yen" }
              ]
            }
          )}

          {renderField(
            "Due Date",
            "dueDate",
            billData.dueDate,
            updateBillField,
            { type: "date", required: true }
          )}
        </div>
      </div>

      <div className="payment-form-section">
        <h4>
          <Building2 size={17} />
          Exporter Information
        </h4>

        <div className="payment-form-grid">
          {renderField(
            "Exporter Name",
            "exporterName",
            billData.exporterName,
            updateBillField,
            { required: true }
          )}

          {renderField(
            "IEC Number",
            "exporterIEC",
            billData.exporterIEC,
            updateBillField
          )}

          {renderField(
            "GSTIN",
            "exporterGSTIN",
            billData.exporterGSTIN,
            updateBillField
          )}

          {renderField(
            "Email",
            "exporterEmail",
            billData.exporterEmail,
            updateBillField,
            { type: "email" }
          )}

          {renderField(
            "Phone",
            "exporterPhone",
            billData.exporterPhone,
            updateBillField,
            { type: "tel" }
          )}

          {renderField(
            "Exporter Address",
            "exporterAddress",
            billData.exporterAddress,
            updateBillField,
            { type: "textarea", rows: 2 }
          )}
        </div>
      </div>

      <div className="payment-form-section">
        <h4>
          <Building2 size={17} />
          Buyer & Bank Information
        </h4>

        <div className="payment-form-grid">
          {renderField(
            "Buyer Name",
            "buyerName",
            billData.buyerName,
            updateBillField,
            { required: true, placeholder: "Enter buyer name" }
          )}

          {renderField(
            "Bank Name",
            "bankName",
            billData.bankName,
            updateBillField,
            { required: true, placeholder: "Enter bank name" }
          )}

          {renderField(
            "Bank Reference",
            "bankReference",
            billData.bankReference,
            updateBillField,
            { placeholder: "Enter bank reference" }
          )}

          {renderField(
            "Buyer Address",
            "buyerAddress",
            billData.buyerAddress,
            updateBillField,
            { type: "textarea", rows: 2 }
          )}
        </div>
      </div>

      <div className="payment-form-section">
        <h4>
          <ClipboardCheck size={17} />
          Payment Status
        </h4>

        <div className="payment-form-grid">
          {renderField(
            "Acceptance Status",
            "acceptanceStatus",
            billData.acceptanceStatus,
            updateBillField,
            {
              type: "select",
              choices: [
                { value: "Pending", label: "Pending" },
                { value: "Accepted", label: "Accepted" },
                { value: "Rejected", label: "Rejected" }
              ]
            }
          )}

          {renderField(
            "Payment Status",
            "paymentStatus",
            billData.paymentStatus,
            updateBillField,
            {
              type: "select",
              choices: [
                { value: "Pending", label: "Pending" },
                { value: "Partially Paid", label: "Partially Paid" },
                { value: "Paid", label: "Paid" },
                { value: "Overdue", label: "Overdue" }
              ]
            }
          )}

          {renderField(
            "Remarks",
            "remarks",
            billData.remarks,
            updateBillField,
            { type: "textarea", rows: 3 }
          )}
        </div>
      </div>

      {renderAttachment("E20")}

      <div className="payment-form-actions">
        <button
          type="button"
          className="payment-primary-btn"
          onClick={handleSaveBill}
          disabled={saving}
        >
          <Save size={17} />
          {saving ? "Saving..." : "Generate Bill of Exchange"}
        </button>
      </div>
    </>
  );

  const renderEbrcForm = () => (
    <>
      <div className="payment-form-heading">
        <div>
          <h3>Electronic Bank Realisation Certificate</h3>
          <p>
            Enter the e-BRC details received from the authorised bank.
          </p>
        </div>
        <span className="payment-received-label">
          <Landmark size={14} />
          Received Document
        </span>
      </div>

      <div className="payment-info-note">
        <AlertCircle size={18} />
        <p>
          Upload the e-BRC issued by the bank and verify the details
          before confirming this document.
        </p>
      </div>

      <div className="payment-form-section">
        <h4>
          <FileText size={17} />
          e-BRC Information
        </h4>

        <div className="payment-form-grid">
          {renderField(
            "e-BRC Number",
            "ebrcNumber",
            ebrcData.ebrcNumber,
            updateEbrcField,
            { required: true, placeholder: "Enter e-BRC number" }
          )}

          {renderField(
            "Certificate Date",
            "certificateDate",
            ebrcData.certificateDate,
            updateEbrcField,
            { type: "date", required: true }
          )}

          {renderField(
            "Bank Name",
            "bankName",
            ebrcData.bankName,
            updateEbrcField,
            { required: true, placeholder: "Enter issuing bank name" }
          )}

          {renderField(
            "Shipping Bill Number",
            "shippingBillNumber",
            ebrcData.shippingBillNumber,
            updateEbrcField,
            { required: true, placeholder: "Enter Shipping Bill number" }
          )}

          {renderField(
            "Realised Amount",
            "realisedAmount",
            ebrcData.realisedAmount,
            updateEbrcField,
            {
              type: "number",
              required: true,
              placeholder: "Enter realised amount",
              min: "0",
              step: "0.01"
            }
          )}

          {renderField(
            "Currency",
            "currency",
            ebrcData.currency,
            updateEbrcField,
            {
              type: "select",
              required: true,
              choices: [
                { value: "USD", label: "USD - US Dollar" },
                { value: "INR", label: "INR - Indian Rupee" },
                { value: "EUR", label: "EUR - Euro" },
                { value: "GBP", label: "GBP - Pound Sterling" },
                { value: "AED", label: "AED - UAE Dirham" },
                { value: "JPY", label: "JPY - Japanese Yen" }
              ]
            }
          )}

          {renderField(
            "Realisation Date",
            "realisationDate",
            ebrcData.realisationDate,
            updateEbrcField,
            { type: "date", required: true }
          )}

          {renderField(
            "Remarks",
            "remarks",
            ebrcData.remarks,
            updateEbrcField,
            { type: "textarea", rows: 3 }
          )}
        </div>
      </div>

      {renderAttachment("E21")}

      <div className="payment-form-actions payment-form-actions-wrap">
        <button
          type="button"
          className="payment-secondary-btn"
          onClick={handleSaveEbrcReview}
          disabled={saving}
        >
          <Save size={17} />
          Save Review
        </button>

        <button
          type="button"
          className="payment-primary-btn"
          onClick={handleConfirmEbrc}
          disabled={saving}
        >
          <ShieldCheck size={17} />
          Confirm e-BRC
        </button>
      </div>
    </>
  );

  return (
    <div className="payment-closing-container">
      <div className="payment-header">
        <div className="payment-header-left">
          <button
            type="button"
            className="payment-back-btn"
            onClick={handleBack}
          >
            <ArrowLeft size={18} />
            Back
          </button>

          <div>
            <div className="payment-breadcrumb">
              Export <span>/</span> Payment & Closing
            </div>
            <h2>Payment & Closing</h2>
            <p>
              Manage payment documents and complete your export shipment.
            </p>
          </div>
        </div>

        <div className="payment-header-icon">
          <Landmark size={25} />
        </div>
      </div>

      <div className="payment-shipment-summary">
        <div className="payment-summary-left">
          <div className="payment-summary-icon">
            <Building2 size={20} />
          </div>
          <div>
            <span>Current Shipment</span>
            <strong>
              {shipment?.buyerName ||
                shipment?.companyName ||
                shipment?.clientName ||
                "Selected Export Shipment"}
            </strong>
            <small>
              Shipment ID: {shipment?.id || shipmentId || "—"}
            </small>
          </div>
        </div>

        <div className="payment-summary-right">
          <span>Payment Method</span>
          <strong>
            {shipment?.payment ||
              shipment?.paymentTerms ||
              shipment?.paymentMethod ||
              "Not specified"}
          </strong>
        </div>
      </div>

      <div className="payment-progress-card">
        <div className="payment-progress-top">
          <div>
            <h3>Payment Completion</h3>
            <p>
              {completedCount} of {requiredDocuments.length} required
              documents completed
            </p>
          </div>
          <strong>{progress}%</strong>
        </div>

        <div className="payment-progress-track">
          <div
            className="payment-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="payment-progress-caption">
          <span>
            {allRequiredCompleted
              ? "All required payment documents are complete."
              : "Complete the pending payment documents to continue."}
          </span>
          <span>{requiredDocuments.length} required</span>
        </div>
      </div>

      <div className="payment-content">
        <aside className="payment-sidebar">
          <div className="payment-sidebar-heading">
            <h3>Payment Documents</h3>
            <span>{documents.length}</span>
          </div>

          <div className="payment-document-list">
            {documents.map((document, index) => {
              const Icon = document.icon;
              const record = getDocumentRecord(document.id);
              const status = getStatus(record);
              const isComplete = isDocumentComplete(document.id);
              const isRequired = requiredDocuments.includes(document.id);

              return (
                <button
                  type="button"
                  key={document.id}
                  className={`payment-document-item ${
                    activeIndex === index ? "active" : ""
                  }`}
                  onClick={() => goToDocument(index)}
                >
                  <div className="payment-document-icon">
                    <Icon size={19} />
                  </div>

                  <div className="payment-document-info">
                    <strong>{document.name}</strong>
                    <span>
                      {document.id}
                      {isRequired ? " · Required" : " · Optional"}
                    </span>
                    <small className={getStatusClass(status)}>
                      {isComplete ? "Completed" : status}
                    </small>
                  </div>

                  {isComplete && (
                    <CheckCircle2
                      className="payment-document-check"
                      size={18}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {!billRequired && (
            <div className="payment-optional-note">
              <AlertCircle size={16} />
              <p>
                Bill of Exchange is optional for this payment method.
              </p>
            </div>
          )}
        </aside>

        <main className="payment-main-panel">
          <div className="payment-main-top">
            <div>
              <span className="payment-document-id">
                {currentDocument.id}
              </span>
              <h3>{currentDocument.name}</h3>
              <p>{currentDocument.description}</p>
            </div>

            <span
              className={`payment-status-badge ${getStatusClass(
                getStatus(getDocumentRecord(currentId))
              )}`}
            >
              {isDocumentComplete(currentId)
                ? "Completed"
                : getStatus(getDocumentRecord(currentId))}
            </span>
          </div>

          {errorMessage && (
            <div className="payment-alert payment-alert-error">
              <AlertCircle size={18} />
              <span>{errorMessage}</span>
            </div>
          )}

          {savedMessage && (
            <div className="payment-alert payment-alert-success">
              <CheckCircle2 size={18} />
              <span>{savedMessage}</span>
            </div>
          )}

          {currentId === "E20" && renderBillForm()}
          {currentId === "E21" && renderEbrcForm()}

          <div className="payment-document-footer">
            <button
              type="button"
              className="payment-secondary-btn"
              onClick={() =>
                goToDocument(Math.max(0, activeIndex - 1))
              }
              disabled={activeIndex === 0}
            >
              <ArrowLeft size={16} />
              Previous Document
            </button>

            <button
              type="button"
              className="payment-secondary-btn"
              onClick={() =>
                goToDocument(
                  Math.min(documents.length - 1, activeIndex + 1)
                )
              }
              disabled={activeIndex === documents.length - 1}
            >
              Next Document
              <ArrowRight size={16} />
            </button>
          </div>
        </main>
      </div>

      <div className="payment-finish-card">
        <div className="payment-finish-info">
          <div className="payment-finish-icon">
            {canFinishExport ? (
              <CheckCircle2 size={22} />
            ) : (
              <ShieldCheck size={22} />
            )}
          </div>
          <div>
            <h3>
              {canFinishExport
                ? "Payment documents completed"
                : "Complete payment & closing"}
            </h3>
            <p>
              {canFinishExport
                ? "Required payment documents are complete. You can finish this export."
                : "Complete the required documents and ensure previous export stages are ready."}
            </p>
          </div>
        </div>

        <button
          type="button"
          className="payment-finish-btn"
          onClick={handleFinish}
          disabled={!canFinishExport}
        >
          <CheckCircle2 size={18} />
          Finish Export
        </button>
      </div>
    </div>
  );
}
