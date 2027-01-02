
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
  AlertCircle,
  Printer,
  Download,
  Building2,
  ClipboardList,
  Mail,
  Eye,
  X
} from "lucide-react";

import "./CustomsClearance.css";
import SensitiveInput from "../common/SensitiveInput";
import EmailComposeModal from "../common/EmailComposeModal";
import { isSensitiveField } from "../../utils/maskSensitive";
import {
  BROKER_STORAGE_KEY,
  COMPANY_STORAGE_KEY,
  COUNTRIES,
  PORTS,
  CURRENCIES,
  withCurrentOption,
  todayISO,
  parseNumericValue,
  isLetterOfCredit,
  isLCConfirmed,
  isBrokerAuthorisationSaved
} from "./exportConstants";

const MAX_FILE_SIZE = 3 * 1024 * 1024;

const today = todayISO;

const readJSON = (key, fallback = {}) => {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
};

const getCompanyDetails = () =>
  readJSON(COMPANY_STORAGE_KEY, {});

const getExporterData = () => {
  const company = getCompanyDetails();

  return {
    exporterName: company.companyName || "",
    iecNumber: company.iecNumber || "",
    gstin: company.gstin || "",
    authorisedPerson: company.contactPerson || "",
    exporterAddress: [
      company.addressLine1,
      company.addressLine2,
      company.city,
      company.state,
      company.pinCode,
      company.country
    ].filter(Boolean).join(", ")
  };
};

const getSavedBroker = () =>
  readJSON(BROKER_STORAGE_KEY, {});

const getBuyerName = shipment =>
  shipment?.buyerName || shipment?.buyer || "";

const getInvoiceData = shipment =>
  shipment?.documents?.E10?.data ||
  shipment?.documents?.E10?.formData ||
  {};

const getPackingData = shipment =>
  shipment?.documents?.E11?.data ||
  shipment?.documents?.E11?.formData ||
  {};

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

const getShipmentProductLines = shipment => {
  const invoiceLines = getInvoiceData(shipment).productLines || [];
  const packingLines = getPackingData(shipment).productLines || [];

  const sourceLines = invoiceLines.length ? invoiceLines : packingLines;

  if (sourceLines.length) {
    return sourceLines.map((line, index) => {
      const packedLine = packingLines.find(
        item =>
          item.productName &&
          item.productName === line.productName
      );

      return createProductLine({
        ...line,
        hsCode: line.hsCode || packedLine?.hsCode || "",
        quantity: line.quantity || packedLine?.quantity || "",
        unit: line.unit || packedLine?.unit || ""
      }, index);
    });
  }

  return [
    createProductLine({
      productName: shipment?.product || shipment?.productName || "",
      quantity: shipment?.quantity || "",
      fobValue: shipment?.value || shipment?.totalAmount || ""
    })
  ];
};

// ==========================================
// DOCUMENT DEFINITIONS
// ==========================================

const DOCUMENTS = [
  {
    id: "E16",
    name: "CHA Authorisation Letter",
    category: "generated",
    icon: ShieldCheck,
    description:
      "Authorise your Customs House Agent to handle export customs procedures. This is a one-time authorisation per broker and can be reused for future shipments."
  },
  {
    id: "E17C",
    name: "Shipping Bill Checklist",
    category: "generated",
    icon: ClipboardList,
    description:
      "Generate a checklist for your CHA with shipment, invoice and product details. Complete the compliance checks before giving it to the CHA."
  },
  {
    id: "E17",
    name: "Shipping Bill",
    category: "received",
    icon: ClipboardCheck,
    description:
      "Upload the actual Shipping Bill filed by your CHA. Verify the document and record LEO and EGM details."
  }
];

// ==========================================
// INITIAL DATA
// ==========================================

const getInitialData = (docId, shipment) => {
  const exporter = getExporterData();
  const broker = getSavedBroker();
  const invoice = getInvoiceData(shipment);
  const products = getShipmentProductLines(shipment);

  if (docId === "E16") {
    return {
      letterNumber: broker.letterNumber || "",
      letterDate: broker.letterDate || today(),
      ...exporter,
      chaName: broker.chaName || "",
      chaLicenseNumber: broker.chaLicenseNumber || "",
      chaAddress: broker.chaAddress || "",
      portName: broker.portName || "",
      validFrom: broker.validFrom || "",
      validUntil: broker.validUntil || "",
      authorisedPerson:
        broker.authorisedPerson || exporter.authorisedPerson,
      remarks: broker.remarks || ""
    };
  }

  if (docId === "E17C") {
    return {
      ...exporter,
      jobNumber: "",
      checklistDate: today(),
      stateOfOrigin: "",
      buyerName: getBuyerName(shipment),
      destinationCountry: shipment?.country || "",
      portOfLoading: shipment?.portOfLoading || "",
      portOfDischarge:
        shipment?.portOfDestination ||
        shipment?.destinationPort ||
        "",
      invoiceNumber: invoice.invoiceNumber || "",
      invoiceDate: invoice.invoiceDate || "",
      invoiceValue:
        invoice.invoiceTotal ||
        shipment?.value ||
        shipment?.totalAmount ||
        "",
      fobValue:
        invoice.productLines?.reduce((s, l) => s + Number(l.lineTotal || 0), 0) ||
        shipment?.value ||
        "",
      freightCharges: invoice.freightCharges || "0",
      insuranceCharges: invoice.insuranceCharges || "0",
      customsExchangeRate: "",
      fobValueINR: "",
      stuffingType: "Factory stuffed, self-sealed with e-seal",
      lutArn: invoice.lutArn || "",
      incentiveBankAccount: getCompanyDetails().accountNumber || "",
      schemeDeclarations: "Drawback and RoDTEP claimed; no Advance Authorisation or EPCG",
      docsGivenToBroker: "Commercial invoice; packing list; purchase order; LC copy; booking confirmation; authorisation letter",
      currency: invoice.currency || shipment?.currency || "USD",
      productLines: products,
      hsCodeVerified: false,
      quantityVerified: false,
      fobValueVerified: false,
      exportComplianceChecked: false,
      invoicePackingMatched: false,
      consigneePortsMatchedLC: false,
      checklistRemarks: ""
    };
  }

  if (docId === "E17") {
    const packingLines = getPackingData(shipment).productLines || [];
    const totalPackages = packingLines.reduce(
      (sum, line) => sum + parseNumericValue(line.packageCount),
      0
    );
    const totalNetWeight = packingLines.reduce(
      (sum, line) => sum + parseNumericValue(line.netWeight),
      0
    );
    const totalGrossWeight = packingLines.reduce(
      (sum, line) => sum + parseNumericValue(line.grossWeight),
      0
    );

    return {
      ...exporter,
      buyerName: getBuyerName(shipment),
      destinationCountry: shipment?.country || "",
      portOfLoading: shipment?.portOfLoading || "",
      invoiceNumber: invoice.invoiceNumber || "",
      invoiceValue:
        invoice.invoiceTotal ||
        shipment?.value ||
        shipment?.totalAmount ||
        "",
      currency: invoice.currency || shipment?.currency || "USD",
      exchangeRate: "",
      fobValueINR: "",
      numberOfPackages: totalPackages > 0 ? String(totalPackages) : "",
      netWeight: totalNetWeight > 0 ? String(totalNetWeight) : "",
      grossWeight: totalGrossWeight > 0 ? String(totalGrossWeight) : "",
      chaName: broker.chaName || "",
      shippingBillType: "Free Shipping Bill",
      leoStatus: "Pending",
      productLines: products,
      egmNumber: "",
      egmDate: ""
    };
  }

  return {};
};

// ==========================================
// COMPONENT
// ==========================================

export default function CustomsClearance({
  shipment,
  onUpdateShipment,
  onUpdateDocument,
  onBack,
  onPrevious,
  onNext
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [forms, setForms] = useState({});
  const [attachments, setAttachments] = useState({});
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [emailModal, setEmailModal] = useState(null);
  const [previewE17, setPreviewE17] = useState(false);

  const activeDocument = DOCUMENTS[activeIndex];
  const ActiveIcon = activeDocument.icon;

  const currentForm = forms[activeDocument.id] || {};
  const currentRecord = shipment?.documents?.[activeDocument.id] || {};
  const currentStatus = currentRecord.status || "Not Started";
  const currentAttachment = attachments.E17 || null;
  const lcBlocked = isLetterOfCredit(shipment) && !isLCConfirmed(shipment);
  const brokerSaved = isBrokerAuthorisationSaved();
  const e17cRecord = shipment?.documents?.E17C || {};
  const e17cData = e17cRecord.data || e17cRecord.formData || {};
  const requiredComplianceKeys = [
    "hsCodeVerified",
    "quantityVerified",
    "fobValueVerified",
    "exportComplianceChecked",
    "invoicePackingMatched",
    "consigneePortsMatchedLC"
  ];
  const e17cComplianceComplete = requiredComplianceKeys.every(
    key => Boolean(e17cData[key])
  );
  const checklistReady =
    e17cRecord.status === "Generated" && e17cComplianceComplete;
  const e17UploadDisabled = lcBlocked;

  const invoice = getInvoiceData(shipment);
  const packing = getPackingData(shipment);

  useEffect(() => {
    if (!shipment) return;

    const savedDocuments = shipment.documents || {};
    const initialForms = {};
    const initialAttachments = {};

    DOCUMENTS.forEach(doc => {
      const record = savedDocuments[doc.id] || {};
      const savedData = record.data || record.formData || {};

      initialForms[doc.id] = {
        ...getInitialData(doc.id, shipment),
        ...savedData
      };

      if (record.fileDataUrl) {
        initialAttachments.E17 = {
          name: record.fileName || "Shipping Bill",
          size: record.fileSize || 0,
          type: record.fileType || "",
          dataUrl: record.fileDataUrl
        };
      } else if (record.attachment?.dataUrl) {
        initialAttachments.E17 = record.attachment;
      } else if (record.fileName) {
        initialAttachments.E17 = {
          name: record.fileName,
          size: record.fileSize || 0,
          type: record.fileType || "",
          dataUrl: ""
        };
      }
    });

    setForms(initialForms);
    setAttachments(initialAttachments);
    setMessage("");
  }, [shipment?.id]);

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const updateField = (field, value) => {
    setForms(previous => {
      const current = {
        ...(previous[activeDocument.id] || {}),
        [field]: value
      };
      if (
        activeDocument.id === "E17C" &&
        (field === "fobValue" || field === "customsExchangeRate")
      ) {
        const fob = Number(current.fobValue || 0);
        const rate = Number(current.customsExchangeRate || 0);
        if (fob > 0 && rate > 0) {
          current.fobValueINR = (fob * rate).toFixed(2);
        }
      }
      return {
        ...previous,
        [activeDocument.id]: current
      };
    });

    setMessage("");
  };

  // ==========================================
  // PRODUCT LINES
  // ==========================================

  const updateProductLine = (index, field, value) => {
    const lines = [...(currentForm.productLines || [])];

    lines[index] = {
      ...lines[index],
      [field]: value
    };

    updateField("productLines", lines);
  };

  const addProductLine = () => {
    updateField("productLines", [
      ...(currentForm.productLines || []),
      createProductLine({}, Date.now())
    ]);
  };

  const removeProductLine = index => {
    const lines = (currentForm.productLines || []).filter(
      (_, lineIndex) => lineIndex !== index
    );

    if (!lines.length) {
      showMessage("At least one product line is required.", "error");
      return;
    }

    updateField("productLines", lines);
  };

  // ==========================================
  // AUTOFILL
  // ==========================================

  const handleAutofill = () => {
    const fresh = getInitialData(activeDocument.id, shipment);

    setForms(previous => ({
      ...previous,
      [activeDocument.id]: {
        ...fresh,
        ...(previous[activeDocument.id] || {})
      }
    }));

    showMessage("Available company, broker and shipment details loaded.");
  };

  // ==========================================
  // SAVE HELPER
  // ==========================================

  const saveRecord = (id, payload) => {
    if (!onUpdateDocument) {
      showMessage("Shipment save connection is missing.", "error");
      return false;
    }

    onUpdateDocument(id, payload);
    return true;
  };

  // ==========================================
  // VALIDATION
  // ==========================================

  const validateCHA = () => {
    const required = [
      ["exporterName", "Exporter name"],
      ["iecNumber", "IEC number"],
      ["chaName", "CHA name"],
      ["chaLicenseNumber", "CHA licence number"],
      ["portName", "Customs port"],
      ["authorisedPerson", "Authorised signatory"]
    ];

    for (const [key, label] of required) {
      if (!String(currentForm[key] || "").trim()) {
        showMessage(`${label} is required.`, "error");
        return false;
      }
    }

    if (
      currentForm.validFrom &&
      currentForm.validUntil &&
      currentForm.validUntil < currentForm.validFrom
    ) {
      showMessage("Valid Until cannot be earlier than Valid From.", "error");
      return false;
    }

    return true;
  };

  const validateProductLines = () => {
    const lines = currentForm.productLines || [];

    if (!lines.length) {
      showMessage("At least one product line is required.", "error");
      return false;
    }

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];

      if (!String(line.productName || "").trim()) {
        showMessage(`Product name is required for line ${i + 1}.`, "error");
        return false;
      }

      if (!String(line.hsCode || "").trim()) {
        showMessage(`HS Code is required for product line ${i + 1}.`, "error");
        return false;
      }

      if (!String(line.quantity || "").trim() || Number(line.quantity) <= 0) {
        showMessage(`Enter a valid quantity for line ${i + 1}.`, "error");
        return false;
      }

      if (
        line.fobValue === "" ||
        line.fobValue === undefined ||
        Number(line.fobValue) < 0
      ) {
        showMessage(`Enter a valid FOB value for line ${i + 1}.`, "error");
        return false;
      }

      for (const [key, label] of [
        ["drawback", "Drawback amount"],
        ["rodtep", "RoDTEP amount"],
        ["igst", "IGST amount"]
      ]) {
        if (line[key] !== "" && line[key] !== undefined && Number(line[key]) < 0) {
          showMessage(`${label} cannot be negative for line ${i + 1}.`, "error");
          return false;
        }
      }
    }

    return true;
  };

  const validateChecklist = () => {
    if (!currentForm.exporterName || !currentForm.iecNumber) {
      showMessage("Complete exporter name and IEC details first.", "error");
      return false;
    }

    if (!currentForm.buyerName || !currentForm.destinationCountry) {
      showMessage("Buyer and destination country are required.", "error");
      return false;
    }

    if (!currentForm.invoiceNumber || !currentForm.invoiceValue) {
      showMessage("Commercial Invoice number and value are required.", "error");
      return false;
    }

    if (!validateProductLines()) return false;

    const checks = [
      ["hsCodeVerified", "HS Code verification"],
      ["quantityVerified", "Quantity verification"],
      ["fobValueVerified", "FOB value verification"],
      ["exportComplianceChecked", "Export compliance review"],
      ["invoicePackingMatched", "Invoice and Packing List matching"],
      ["consigneePortsMatchedLC", "Consignee and ports match LC / order"]
    ];

    const unchecked = checks.filter(([key]) => !currentForm[key]);

    if (unchecked.length) {
      showMessage(
        `Complete compliance checks: ${unchecked.map(([, label]) => label).join(", ")}.`,
        "error"
      );
      return false;
    }

    return true;
  };

  const validateShippingBill = () => {
    const required = [
      ["shippingBillNumber", "Shipping Bill number"],
      ["shippingBillDate", "Shipping Bill date"],
      ["exporterName", "Exporter name"],
      ["iecNumber", "IEC number"],
      ["buyerName", "Buyer name"],
      ["portOfLoading", "Port of loading"],
      ["destinationCountry", "Destination country"]
    ];

    for (const [key, label] of required) {
      if (!String(currentForm[key] || "").trim()) {
        showMessage(`${label} is required.`, "error");
        return false;
      }
    }

    if (!validateProductLines()) return false;

    if (
      currentForm.leoStatus === "Granted" &&
      !currentForm.leoDate
    ) {
      showMessage("Enter the LEO date when LEO is Granted.", "error");
      return false;
    }

    if (
      currentForm.shippingBillDate &&
      currentForm.shippingBillDate > today()
    ) {
      showMessage("Shipping Bill date cannot be in the future.", "error");
      return false;
    }

    if (
      currentForm.leoDate &&
      currentForm.leoDate > today()
    ) {
      showMessage("LEO date cannot be in the future.", "error");
      return false;
    }

    if (
      currentForm.egmDate &&
      currentForm.egmDate > today()
    ) {
      showMessage("EGM date cannot be in the future.", "error");
      return false;
    }

    if (
      currentForm.leoDate &&
      currentForm.shippingBillDate &&
      currentForm.leoDate < currentForm.shippingBillDate
    ) {
      showMessage("LEO date cannot be earlier than Shipping Bill date.", "error");
      return false;
    }

    if (
      currentForm.egmDate &&
      currentForm.shippingBillDate &&
      currentForm.egmDate < currentForm.shippingBillDate
    ) {
      showMessage("EGM date cannot be earlier than Shipping Bill date.", "error");
      return false;
    }

    return true;
  };

  // ==========================================
  // E16: CHA AUTHORISATION
  // ==========================================

  const handleGenerateCHA = event => {
    event.preventDefault();

    if (!validateCHA()) return;

    const brokerData = {
      letterNumber: currentForm.letterNumber,
      letterDate: currentForm.letterDate,
      chaName: currentForm.chaName,
      chaLicenseNumber: currentForm.chaLicenseNumber,
      chaAddress: currentForm.chaAddress,
      portName: currentForm.portName,
      validFrom: currentForm.validFrom,
      validUntil: currentForm.validUntil,
      authorisedPerson: currentForm.authorisedPerson,
      remarks: currentForm.remarks,
      generatedAt: new Date().toISOString()
    };

    try {
      localStorage.setItem(
        BROKER_STORAGE_KEY,
        JSON.stringify(brokerData)
      );
    } catch (error) {
      console.error("Unable to save broker details:", error);
    }

    const saved = saveRecord("E16", {
      status: "Generated",
      data: currentForm,
      generatedAt: new Date().toISOString(),
      oneTimeAuthorisation: true
    });

    if (saved) {
      showMessage(
        "CHA authorisation details saved. Print the letter and reuse this broker authorisation for future shipments."
      );

      setTimeout(() => window.print(), 400);
    }
  };

  // ==========================================
  // E17C: SHIPPING BILL CHECKLIST
  // ==========================================

  const handleGenerateChecklist = event => {
    event.preventDefault();

    if (lcBlocked) {
      showMessage(
        "Receive, review and confirm the Letter of Credit (E09) before generating the Shipping Bill Checklist.",
        "error"
      );
      return;
    }

    if (!validateChecklist()) return;

    const saved = saveRecord("E17C", {
      status: "Generated",
      data: currentForm,
      generatedAt: new Date().toISOString()
    });

    if (saved) {
      showMessage(
        "Shipping Bill Checklist generated. Print it and share it with your CHA."
      );

      setTimeout(() => window.print(), 400);
    }
  };

  // ==========================================
  // E17: SHIPPING BILL FILE UPLOAD
  // ==========================================

  const handleUpload = event => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (lcBlocked) {
      showMessage(
        "Receive, review and confirm the Letter of Credit (E09) before uploading the Shipping Bill.",
        "error"
      );
      event.target.value = "";
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg"
    ];

    const validExtension = /\.(pdf|png|jpe?g)$/i.test(file.name);

    if (!allowedTypes.includes(file.type) && !validExtension) {
      showMessage("Only PDF, JPG and PNG files are allowed.", "error");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      showMessage("File size must be 3 MB or less for browser storage.", "error");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const fileInfo = {
        name: file.name,
        size: file.size,
        type: file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg"),
        dataUrl: reader.result
      };

      setAttachments(previous => ({
        ...previous,
        E17: fileInfo
      }));

      const existingRecord = shipment?.documents?.E17 || {};
      const nextStatus =
        existingRecord.status === "Confirmed" ? "Confirmed" : "Uploaded";

      const saved = saveRecord("E17", {
        ...existingRecord,
        status: nextStatus,
        data: existingRecord.data || {},
        fileName: fileInfo.name,
        fileSize: fileInfo.size,
        fileType: fileInfo.type,
        fileDataUrl: fileInfo.dataUrl,
        uploadedAt: new Date().toISOString()
      });

      if (saved) {
        showMessage("Shipping Bill uploaded successfully.");
      }
    };

    reader.onerror = () => {
      showMessage("Unable to read the selected file.", "error");
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleRemoveShippingBill = () => {
    setAttachments(previous => {
      const next = { ...previous };
      delete next.E17;
      return next;
    });
    setPreviewE17(false);

    const existingRecord = shipment?.documents?.E17 || {};
    saveRecord("E17", {
      ...existingRecord,
      status: "Not Started",
      fileName: "",
      fileSize: 0,
      fileType: "",
      fileDataUrl: "",
      uploadedAt: "",
      data: existingRecord.data || {}
    });

    showMessage("Shipping Bill removed.");
  };

  const formatFileSize = bytes => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleSaveShippingBill = event => {
    event.preventDefault();

    if (lcBlocked) {
      showMessage(
        "Receive, review and confirm the Letter of Credit (E09) before saving the Shipping Bill.",
        "error"
      );
      return;
    }

    if (!checklistReady) {
      showMessage(
        "Complete the compliance review and generate the Shipping Bill Checklist (E17C) first.",
        "error"
      );
      return;
    }

    if (!attachments.E17?.dataUrl) {
      showMessage("Upload the actual Shipping Bill file first.", "error");
      return;
    }

    if (!validateShippingBill()) return;

    // Preserve Confirmed status if user is updating EGM details after LEO was already confirmed.
    const nextStatus =
      currentRecord.status === "Confirmed" &&
      currentForm.leoStatus === "Granted"
        ? "Confirmed"
        : "Uploaded";

    const saved = saveRecord("E17", {
      status: nextStatus,
      data: currentForm,
      fileName: attachments.E17.name,
      fileSize: attachments.E17.size,
      fileType: attachments.E17.type,
      fileDataUrl: attachments.E17.dataUrl,
      uploadedAt: currentRecord.uploadedAt || new Date().toISOString(),
      ...(nextStatus === "Confirmed"
        ? { confirmedAt: currentRecord.confirmedAt || new Date().toISOString() }
        : {})
    });

    if (saved) {
      showMessage(
        nextStatus === "Confirmed"
          ? "Shipping Bill and EGM details updated. Confirmed LEO status preserved."
          : "Shipping Bill and its review details saved. Confirm only after verifying LEO."
      );
    }
  };

  const handleConfirmShippingBill = () => {
    if (lcBlocked) {
      showMessage(
        "Receive, review and confirm the Letter of Credit (E09) before confirming the Shipping Bill.",
        "error"
      );
      return;
    }

    if (!checklistReady) {
      showMessage(
        "Complete the compliance review and generate the Shipping Bill Checklist (E17C) first.",
        "error"
      );
      return;
    }

    if (!attachments.E17?.dataUrl) {
      showMessage("Upload the Shipping Bill before confirmation.", "error");
      return;
    }

    if (!validateShippingBill()) return;

    if (currentForm.leoStatus !== "Granted") {
      showMessage(
        "LEO is not Granted. Shipping Bill cannot be confirmed for the next workflow step.",
        "error"
      );
      return;
    }

    const saved = saveRecord("E17", {
      status: "Confirmed",
      data: currentForm,
      fileName: attachments.E17.name,
      fileSize: attachments.E17.size,
      fileType: attachments.E17.type,
      fileDataUrl: attachments.E17.dataUrl,
      confirmedAt: new Date().toISOString()
    });

    if (saved) {
      showMessage("Shipping Bill confirmed. LEO is recorded as Granted.");
      onNext?.();
    }
  };

  // ==========================================
  // FIELD RENDERER
  // ==========================================

  const renderField = field => {
    const value = currentForm[field.name] ?? "";
    const fieldId = `${activeDocument.id}-${field.name}`;

    return (
      <div className="customs-field" key={field.name}>
        <label htmlFor={fieldId}>
          {field.label}
          {field.required && <span className="customs-required"> *</span>}
        </label>

        {field.type === "textarea" ? (
          <textarea
            id={fieldId}
            value={value}
            rows={3}
            onChange={event => updateField(field.name, event.target.value)}
            placeholder={`Enter ${field.label.toLowerCase()}`}
          />
        ) : field.type === "select" ? (
          <select
            id={fieldId}
            value={value}
            onChange={event => updateField(field.name, event.target.value)}
          >
            <option value="">Select {field.label}</option>
            {field.options.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        ) : (
          <input
            id={fieldId}
            type={field.type || "text"}
            value={value}
            min={field.type === "number" ? "0" : undefined}
            onChange={event => updateField(field.name, event.target.value)}
            placeholder={`Enter ${field.label.toLowerCase()}`}
          />
        )}
      </div>
    );
  };

  // ==========================================
  // PRODUCT-WISE DETAILS
  // ==========================================

  const renderProductLines = () => (
    <section className="customs-product-section">
      <div className="customs-product-heading">
        <div>
          <h4>Product-wise Shipping Bill Details</h4>
          <p>
            Verify each product's HS code, quantity, FOB value and applicable incentives.
            Use the actual values from the export documents.
          </p>
        </div>

        <button
          type="button"
          className="customs-secondary-btn"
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
            {[
              ["productName", "Product Name", "text"],
              ["hsCode", "HS Code", "text"],
              ["quantity", "Quantity", "number"],
              ["unit", "Unit", "text"],
              ["fobValue", "FOB Value", "number"],
              ["drawback", "Drawback Amount", "number"],
              ["rodtep", "RoDTEP Amount", "number"],
              ["igst", "IGST Amount", "number"]
            ].map(([field, label, type]) => (
              <div className="customs-field" key={field}>
                <label>
                  {label}
                  {["productName", "hsCode", "quantity", "fobValue"].includes(field) && (
                    <span className="customs-required"> *</span>
                  )}
                </label>

                <input
                  type={type}
                  min={type === "number" ? "0" : undefined}
                  step={type === "number" ? "any" : undefined}
                  value={line[field] || ""}
                  onChange={event =>
                    updateProductLine(index, field, event.target.value)
                  }
                  placeholder={`Enter ${label.toLowerCase()}`}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );

  // ==========================================
  // COMPLIANCE CHECKS
  // ==========================================

  const complianceChecks = [
    {
      name: "hsCodeVerified",
      label: "HS Code verified against the correct product classification."
    },
    {
      name: "quantityVerified",
      label: "Product quantities verified against the Commercial Invoice and Packing List."
    },
    {
      name: "fobValueVerified",
      label: "FOB values verified against the export invoice and applicable valuation."
    },
    {
      name: "exportComplianceChecked",
      label: "Export restrictions, licences and applicable compliance requirements checked."
    },
    {
      name: "invoicePackingMatched",
      label: "Commercial Invoice and Packing List details cross-checked."
    },
    {
      name: "consigneePortsMatchedLC",
      label: "Consignee, destination country and ports match the LC / order."
    }
  ];

  const renderComplianceChecks = () => (
    <section className="customs-compliance-section">
      <div className="customs-product-heading">
        <div>
          <h4>Pre-filing Compliance Review</h4>
          <p>
            Complete these checks before generating the checklist for the CHA.
            Do not mark a check complete unless it has actually been verified.
          </p>
        </div>
      </div>

      <div className="customs-check-list">
        {complianceChecks.map(check => (
          <label className="customs-check-row" key={check.name}>
            <input
              type="checkbox"
              checked={Boolean(currentForm[check.name])}
              onChange={event => updateField(check.name, event.target.checked)}
            />
            <span>{check.label}</span>
          </label>
        ))}
      </div>

      <div className="customs-field customs-check-remarks">
        <label>Compliance Review Remarks</label>
        <textarea
          rows={3}
          value={currentForm.checklistRemarks || ""}
          onChange={event => updateField("checklistRemarks", event.target.value)}
          placeholder="Enter any observations or pending clarifications"
        />
      </div>
    </section>
  );

  // ==========================================
  // STATUS / PROGRESS
  // ==========================================

  const getStatus = id => {
    const raw = shipment?.documents?.[id]?.status;
    if (id === "E16" && !raw && brokerSaved) {
      return "Generated";
    }
    return raw || "Not Started";
  };

  const completedCount = DOCUMENTS.filter(doc =>
    doc.id === "E17"
      ? ["Uploaded", "Confirmed"].includes(getStatus(doc.id))
      : ["Generated", "Confirmed"].includes(getStatus(doc.id))
  ).length;

  const totalFobValue = (currentForm.productLines || []).reduce(
    (sum, line) => sum + Number(line.fobValue || 0),
    0
  );
  const totalDrawback = (currentForm.productLines || []).reduce(
    (sum, line) => sum + Number(line.drawback || 0),
    0
  );
  const totalRodtep = (currentForm.productLines || []).reduce(
    (sum, line) => sum + Number(line.rodtep || 0),
    0
  );
  const totalIgst = (currentForm.productLines || []).reduce(
    (sum, line) => sum + Number(line.igst || 0),
    0
  );

  // ==========================================
  // PRINT DOCUMENT
  // ==========================================

  const isGeneratedDocument =
    activeDocument.id === "E16" || activeDocument.id === "E17C";

  const printRows = Object.entries(currentForm).filter(
    ([key, value]) =>
      ![
        "productLines",
        "hsCodeVerified",
        "quantityVerified",
        "fobValueVerified",
        "exportComplianceChecked",
        "invoicePackingMatched"
      ].includes(key) &&
      value !== "" &&
      value !== null &&
      value !== undefined
  );

  if (!shipment) {
    return (
      <div className="customs-page">
        <div className="customs-form-card customs-empty-state">
          <AlertCircle size={22} />
          <h3>No export shipment selected</h3>
          <p>Select a shipment before opening Customs Clearance.</p>
          <button type="button" className="customs-nav-btn" onClick={onBack}>
            Back to Export Overview
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="customs-page">
      <header className="customs-header">
        <div>
          <button type="button" className="customs-back-btn" onClick={onBack}>
            <ArrowLeft size={16} />
            Export Overview
          </button>

          <span className="customs-eyebrow">
            EXPORT DOCUMENTATION / CUSTOMS CLEARANCE
          </span>

          <h2>Customs Clearance</h2>

          <p>
            {getBuyerName(shipment) || "Selected shipment"}
            {" · "}
            {shipment.id}
          </p>
        </div>

        <div className="customs-progress-info">
          <strong>{completedCount} of {DOCUMENTS.length} completed</strong>
          <div className="customs-progress-track">
            <span style={{ width: `${(completedCount / DOCUMENTS.length) * 100}%` }} />
          </div>
        </div>
      </header>

      <div className="customs-layout">
        <aside className="customs-sidebar">
          <div className="customs-sidebar-heading">
            <span>DOCUMENT CHECKLIST</span>
            <strong>{String(DOCUMENTS.length).padStart(2, "0")} Records</strong>
          </div>

          {DOCUMENTS.map((doc, index) => {
            const Icon = doc.icon;
            const status = getStatus(doc.id);

            return (
              <button
                type="button"
                key={doc.id}
                className={`customs-document-tab ${activeIndex === index ? "active" : ""}`}
                onClick={() => {
                  setActiveIndex(index);
                  setMessage("");
                }}
              >
                <span className="customs-tab-icon"><Icon size={18} /></span>

                <span className="customs-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.name}</strong>
                  <small>{status}</small>
                </span>

                {(doc.id === "E17"
                  ? ["Uploaded", "Confirmed"].includes(status)
                  : ["Generated", "Confirmed"].includes(status)) && (
                  <CheckCircle2 size={17} className="customs-tab-check" />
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
                {activeDocument.category === "generated"
                  ? "CREATED BY TRADEFLOW"
                  : "RECEIVED FROM CHA"}
              </span>
              <h3>{activeDocument.name}</h3>
              <p>{activeDocument.description}</p>
            </div>
          </div>

          <div className="customs-status-row">
            <span>Status: <strong>{currentStatus}</strong></span>
            {activeDocument.id === "E16" && getSavedBroker().chaName && (
              <span className="customs-reuse-note">
                <CheckCircle2 size={14} />
                Saved broker details available
              </span>
            )}
          </div>

          <div className="record-summary-strip">
            <div className="record-summary-title">Already on record</div>
            <div className="record-summary-grid">
              <div><span>Buyer</span><strong>{getBuyerName(shipment) || "—"}</strong></div>
              <div><span>Goods</span><strong>{shipment.product || "—"}</strong></div>
              <div><span>Value</span><strong>{shipment.currency || "USD"} {Number(shipment.value || 0).toLocaleString("en-IN")}</strong></div>
              <div><span>Incoterm</span><strong>{shipment.incoterm ? shipment.incoterm.split(" - ")[0] : "—"}</strong></div>
              <div><span>Payment</span><strong>{shipment.payment || "—"}</strong></div>
              <div><span>Destination</span><strong>{shipment.country || "—"}</strong></div>
              <div><span>Invoice No.</span><strong>{shipment.documents?.E10?.data?.invoiceNumber || "—"}</strong></div>
              <div><span>CHA</span><strong>{getSavedBroker().chaName || "—"}</strong></div>
            </div>
          </div>

          {lcBlocked && (
            <div className="customs-message error" style={{ marginBottom: 14 }}>
              <AlertCircle size={17} />
              <span>
                <strong>LC Hold:</strong> Receive, review and confirm the Letter of Credit (E09)
                before generating the Shipping Bill Checklist or uploading the Shipping Bill.
              </span>
            </div>
          )}

          {activeDocument.id === "E16" && (
            <div className="customs-info-note">
              <Building2 size={17} />
              CHA authorisation is a one-time letter per broker. Save the broker details
              once and reuse them for future export shipments.
            </div>
          )}

          {activeDocument.id === "E17C" && (
            <div className="customs-info-note">
              <ClipboardList size={17} />
              This checklist is generated by TradeFlow and shared with the CHA.
              It is not the official Shipping Bill.
            </div>
          )}

          {activeDocument.id === "E17" && (
            <section className="customs-upload-panel">
              <div>
                <h4><Paperclip size={17} /> Upload Shipping Bill</h4>
                <p>Upload the Shipping Bill received from your CHA (PDF, JPG or PNG · Max 3 MB).</p>
              </div>

              {!currentAttachment?.name ? (
                e17UploadDisabled ? (
                  <button
                    type="button"
                    className="customs-upload-btn"
                    disabled
                    aria-disabled="true"
                    style={{ opacity: 0.55, cursor: "not-allowed" }}
                    title={
                      lcBlocked
                        ? "Confirm Letter of Credit (E09) first"
                        : "Complete and generate Shipping Bill Checklist (E17C) first"
                    }
                  >
                    <Upload size={15} />
                    Upload Shipping Bill
                  </button>
                ) : (
                  <label className="customs-upload-btn">
                    <Upload size={15} />
                    Upload Shipping Bill
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/jpeg,image/png"
                      onChange={handleUpload}
                      hidden
                    />
                  </label>
                )
              ) : (
                <div className="export-uploaded-item" style={{ marginTop: 12 }}>
                  <div className="export-uploaded-info">
                    <FileCheck size={18} />
                    <div>
                      <strong>{currentAttachment.name}</strong>
                      <small>
                        Status: {currentStatus === "Confirmed" ? "Confirmed" : "Uploaded"}
                        {currentAttachment.size ? ` · ${formatFileSize(currentAttachment.size)}` : ""}
                        {currentRecord.uploadedAt
                          ? ` · ${new Date(currentRecord.uploadedAt).toLocaleString()}`
                          : ""}
                      </small>
                    </div>
                  </div>

                  <div className="export-uploaded-actions" style={{ flexWrap: "wrap" }}>
                    <span
                      className={`export-status ${
                        currentStatus === "Confirmed" ? "status-completed" : "status-progress"
                      }`}
                    >
                      {currentStatus === "Confirmed" ? "Confirmed" : "Uploaded"}
                    </span>

                    <button
                      type="button"
                      className="customs-secondary-btn"
                      onClick={() => setPreviewE17(prev => !prev)}
                      disabled={!currentAttachment.dataUrl}
                      title={
                        currentAttachment.dataUrl
                          ? "Preview uploaded Shipping Bill"
                          : "Preview unavailable — please re-upload the file"
                      }
                    >
                      <Eye size={14} />
                      {previewE17 ? "Hide Preview" : "View"}
                    </button>

                    {e17UploadDisabled ? (
                      <button
                        type="button"
                        className="customs-secondary-btn"
                        disabled
                        aria-disabled="true"
                        style={{ opacity: 0.55, cursor: "not-allowed" }}
                      >
                        <Upload size={14} />
                        Replace
                      </button>
                    ) : (
                      <label className="customs-secondary-btn" style={{ cursor: "pointer", margin: 0 }}>
                        <Upload size={14} />
                        Replace
                        <input
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/jpeg,image/png"
                          onChange={handleUpload}
                          hidden
                        />
                      </label>
                    )}

                    <button
                      type="button"
                      className="customs-remove-btn"
                      onClick={handleRemoveShippingBill}
                    >
                      <Trash2 size={14} />
                      Remove
                    </button>
                  </div>
                </div>
              )}

              {previewE17 && currentAttachment?.dataUrl && (
                <div className="export-doc-preview">
                  <div className="export-doc-preview-header">
                    <strong>{currentAttachment.name}</strong>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <a
                        href={currentAttachment.dataUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="customs-secondary-btn"
                        style={{ padding: "5px 10px", fontSize: 12 }}
                      >
                        Open in New Tab
                      </a>
                      <button
                        type="button"
                        className="customs-secondary-btn"
                        style={{ padding: "5px 8px" }}
                        onClick={() => setPreviewE17(false)}
                        aria-label="Close preview"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                  {(currentAttachment.type || "").includes("pdf") ||
                  currentAttachment.name.toLowerCase().endsWith(".pdf") ? (
                    <iframe
                      src={currentAttachment.dataUrl}
                      title="Shipping Bill Preview"
                    />
                  ) : (
                    <img
                      src={currentAttachment.dataUrl}
                      alt={currentAttachment.name}
                    />
                  )}
                </div>
              )}
            </section>
          )}

          {activeDocument.id !== "E17" && (
          <form
            onSubmit={
              activeDocument.id === "E16"
                ? handleGenerateCHA
                : handleGenerateChecklist
            }
          >
            {activeDocument.id === "E16" && (
              <>
                <div className="customs-section-heading">
                  <h4>Exporter Details</h4>
                  <p>Linked from Company Setup.</p>
                </div>

                <div className="customs-fields-grid">
                  {[
                    ["letterNumber", "Authorisation Letter Number"],
                    ["letterDate", "Letter Date", "date"],
                    ["exporterName", "Exporter / Company Name"],
                    ["iecNumber", "IEC Number"],
                    ["exporterAddress", "Exporter Address", "textarea"],
                    ["authorisedPerson", "Authorised Signatory"]
                  ].map(([name, label, type]) => (
                    <div className="customs-field" key={name}>
                      <label>{label}{name === "exporterName" || name === "iecNumber" || name === "authorisedPerson" ? <span className="customs-required"> *</span> : null}</label>
                      {type === "textarea" ? (
                        <textarea rows={2} value={currentForm[name] || ""} onChange={event => updateField(name, event.target.value)} />
                      ) : isSensitiveField(name) ? (
                        <SensitiveInput
                          fieldName={name}
                          value={currentForm[name] || ""}
                          onChange={event => updateField(name, event.target.value)}
                        />
                      ) : (
                        <input type={type || "text"} value={currentForm[name] || ""} onChange={event => updateField(name, event.target.value)} />
                      )}
                    </div>
                  ))}
                </div>

                <div className="customs-section-heading">
                  <h4>Customs Broker Details</h4>
                  <p>Enter the CHA details that can be reused for future shipments.</p>
                </div>

                <div className="customs-fields-grid">
                  {[
                    ["chaName", "CHA / Customs Broker Name"],
                    ["chaLicenseNumber", "CHA Licence Number"],
                    ["chaAddress", "CHA Address", "textarea"],
                    ["portName", "Customs Port", "port"],
                    ["validFrom", "Valid From", "date"],
                    ["validUntil", "Valid Until", "date"],
                    ["remarks", "Additional Instructions", "textarea"]
                  ].map(([name, label, type]) => (
                    <div className="customs-field" key={name}>
                      <label>{label}{["chaName", "chaLicenseNumber", "portName"].includes(name) ? <span className="customs-required"> *</span> : null}</label>
                      {type === "textarea" ? (
                        <textarea rows={2} value={currentForm[name] || ""} onChange={event => updateField(name, event.target.value)} />
                      ) : type === "port" ? (
                        <select value={currentForm[name] || ""} onChange={event => updateField(name, event.target.value)}>
                          <option value="">Select customs port</option>
                          {withCurrentOption(PORTS, currentForm[name]).map(port => <option key={port}>{port}</option>)}
                        </select>
                      ) : (
                        <input type={type || "text"} value={currentForm[name] || ""} onChange={event => updateField(name, event.target.value)} />
                      )}
                    </div>
                  ))}
                </div>

                <div className="customs-form-actions">
                  <button type="button" className="customs-secondary-btn" onClick={handleAutofill}>
                    <RefreshCw size={15} /> Load Saved Broker
                  </button>
                  <button type="submit" className="customs-primary-btn">
                    <Printer size={16} /> Generate & Print Letter
                  </button>
                </div>
              </>
            )}

            {activeDocument.id === "E17C" && (
              <>
                <div className="customs-section-heading">
                  <h4>Shipment and Invoice Details</h4>
                  <p>Verify details before preparing the checklist for the CHA.</p>
                </div>

                <div className="customs-fields-grid">
                  {[
                    ["jobNumber", "Broker Job Number"],
                    ["checklistDate", "Checklist Date", "date"],
                    ["stateOfOrigin", "State of Origin (with Code)"],
                    ["exporterName", "Exporter Name"],
                    ["iecNumber", "IEC Number"],
                    ["buyerName", "Buyer / Consignee"],
                    ["destinationCountry", "Destination Country", "country"],
                    ["portOfLoading", "Port of Loading", "port"],
                    ["portOfDischarge", "Port of Discharge", "port"],
                    ["invoiceNumber", "Commercial Invoice Number"],
                    ["invoiceDate", "Invoice Date", "date"],
                    ["invoiceValue", "Invoice Value", "number"],
                    ["fobValue", "FOB Value", "number"],
                    ["freightCharges", "Freight Charges", "number"],
                    ["insuranceCharges", "Insurance Charges", "number"],
                    ["customsExchangeRate", "Customs Exchange Rate (INR)", "number"],
                    ["fobValueINR", "FOB Value (INR)", "number"],
                    ["stuffingType", "Stuffing Type"],
                    ["lutArn", "LUT ARN"],
                    ["incentiveBankAccount", "Bank A/c for Incentives"],
                    ["schemeDeclarations", "Scheme Declarations"],
                    ["docsGivenToBroker", "Documents Given to Broker"],
                    ["currency", "Currency", "currency"]
                  ].map(([name, label, type]) => (
                    <div className="customs-field" key={name}>
                      <label>{label}</label>
                      {type === "country" || type === "port" || type === "currency" ? (
                        <select value={currentForm[name] || ""} onChange={event => updateField(name, event.target.value)}>
                          <option value="">Select {label}</option>
                          {withCurrentOption(
                            type === "country" ? COUNTRIES : type === "port" ? PORTS : CURRENCIES,
                            currentForm[name]
                          ).map(option => (
                            <option key={option}>{option}</option>
                          ))}
                        </select>
                      ) : isSensitiveField(name) ? (
                        <SensitiveInput
                          fieldName={name}
                          value={currentForm[name] || ""}
                          onChange={event => updateField(name, event.target.value)}
                        />
                      ) : (
                        <input type={type || "text"} value={currentForm[name] || ""} onChange={event => updateField(name, event.target.value)} />
                      )}
                    </div>
                  ))}
                </div>

                {renderProductLines()}
                {renderComplianceChecks()}

                <div className="customs-form-actions">
                  <button type="button" className="customs-secondary-btn" onClick={handleAutofill}>
                    <RefreshCw size={15} /> Reload Shipment Details
                  </button>
                  <button type="submit" className="customs-primary-btn">
                    <Printer size={16} /> Generate Checklist
                  </button>
                </div>
              </>
            )}

            {activeDocument.id === "E17" && (
              <>
                <div className="customs-section-heading">
                  <h4>Shipping Bill Details</h4>
                  <p>Enter the details exactly as shown on the CHA-issued Shipping Bill.</p>
                </div>

                <div className="customs-fields-grid">
                  {[
                    ["shippingBillNumber", "Shipping Bill Number"],
                    ["shippingBillDate", "Shipping Bill Date", "date"],
                    ["shippingBillType", "Shipping Bill Type", "billType"],
                    ["exporterName", "Exporter Name"],
                    ["iecNumber", "IEC Number"],
                    ["buyerName", "Buyer / Consignee Name"],
                    ["portOfLoading", "Port of Loading", "port"],
                    ["destinationCountry", "Destination Country", "country"],
                    ["customsLocation", "Customs Location / Port Code"],
                    ["invoiceNumber", "Commercial Invoice Number"],
                    ["invoiceValue", "Invoice Value", "number"],
                    ["currency", "Currency", "currency"],
                    ["exchangeRate", "Exchange Rate (INR)", "number"],
                    ["fobValueINR", "Total FOB Value (INR)", "number"],
                    ["grossWeight", "Gross Weight"],
                    ["netWeight", "Net Weight"],
                    ["numberOfPackages", "Number of Packages", "number"],
                    ["chaName", "CHA / Customs Broker"],
                    ["leoStatus", "LEO Status", "leo"],
                    ["leoDate", "LEO Date", "date"],
                    ["egmNumber", "EGM Number"],
                    ["egmDate", "EGM Date", "date"],
                    ["remarks", "Customs Remarks", "textarea"]
                  ].map(([name, label, type]) => (
                    <div className="customs-field" key={name}>
                      <label>{label}</label>
                      {type === "textarea" ? (
                        <textarea rows={2} value={currentForm[name] || ""} onChange={event => updateField(name, event.target.value)} />
                      ) : type === "port" || type === "country" || type === "currency" || type === "billType" || type === "leo" ? (
                        <select value={currentForm[name] || ""} onChange={event => updateField(name, event.target.value)}>
                          <option value="">Select {label}</option>
                          {withCurrentOption(
                            type === "port" ? PORTS :
                              type === "country" ? COUNTRIES :
                              type === "currency" ? CURRENCIES :
                              type === "billType" ? ["Free Shipping Bill", "Drawback Shipping Bill", "Export Promotion Shipping Bill", "Other"] :
                              ["Pending", "Granted", "On Hold", "Rejected"],
                            currentForm[name]
                          ).map(option => <option key={option}>{option}</option>)}
                        </select>
                      ) : isSensitiveField(name) ? (
                        <SensitiveInput
                          fieldName={name}
                          value={currentForm[name] || ""}
                          onChange={event => updateField(name, event.target.value)}
                        />
                      ) : (
                        <input type={type || "text"} min={type === "number" ? "0" : undefined} value={currentForm[name] || ""} onChange={event => updateField(name, event.target.value)} />
                      )}
                    </div>
                  ))}
                </div>

                {renderProductLines()}

                <div className="customs-info-note">
                  <FileText size={17} />
                  <span>
                    Totals — FOB: <strong>{currentForm.currency || "USD"} {totalFobValue.toFixed(2)}</strong> ·
                    Drawback: <strong>{totalDrawback.toFixed(2)}</strong> ·
                    RoDTEP: <strong>{totalRodtep.toFixed(2)}</strong> ·
                    IGST: <strong>{totalIgst.toFixed(2)}</strong>
                  </span>
                </div>

                <div className="customs-leo-note">
                  <AlertCircle size={17} />
                  LEO (Let Export Order) must be Granted before the Shipping Bill can be confirmed
                  and the shipment can proceed to the next workflow stage. EGM details can be
                  entered later when received.
                </div>

                <div className="customs-form-actions">
                  <button type="button" className="customs-secondary-btn" onClick={handleAutofill}>
                    <RefreshCw size={15} /> Load Shipment Details
                  </button>
                  <button type="submit" className="customs-primary-btn">
                    <Save size={16} /> Save Shipping Bill Review
                  </button>
                </div>
              </>
            )}
          </form>
          )}

          {message &&
            !(
              activeDocument.id === "E17" &&
              messageType === "error" &&
              e17UploadDisabled
            ) && (
            <div className={`customs-message ${messageType === "error" ? "error" : "success"}`}>
              {messageType === "error" ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
              <span>{message}</span>
            </div>
          )}

          {/* AI DOCUMENT VALIDATION / COMPARISON CHECK (E17C) */}
          {activeDocument.id === "E17C" && (() => {
            const norm = v => String(v ?? "").trim().toLowerCase();
            const checks = [
              { label: "Buyer / Consignee", ref: shipment?.buyer || "", curr: currentForm.buyerName || "" },
              { label: "Destination Country", ref: shipment?.country || "", curr: currentForm.destinationCountry || "" },
              { label: "Invoice Number", ref: invoice?.invoiceNumber || "", curr: currentForm.invoiceNumber || "" },
              { label: "Invoice Value", ref: String(invoice?.invoiceTotal || shipment?.value || ""), curr: String(currentForm.invoiceValue || "") },
              { label: "Currency", ref: invoice?.currency || shipment?.currency || "", curr: currentForm.currency || "" }
            ].filter(row => row.ref || row.curr);
            const mismatchCount = checks.filter(row => norm(row.ref) !== norm(row.curr)).length;

            return (
              <div className="tf-comm-panel">
                <h4>Document Comparison Check (AI Validation Preview)</h4>
                <p>
                  Compares this {activeDocument.name} against earlier Commercial Invoice (E10) and shipment details.
                  {mismatchCount > 0
                    ? ` ${mismatchCount} difference(s) found — review before approving.`
                    : " All checked fields match."}
                </p>
                <table className="tf-diff-table">
                  <thead>
                    <tr>
                      <th>Field</th>
                      <th>Invoice / Shipment</th>
                      <th>Current Document</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checks.map(row => {
                      const matches = norm(row.ref) === norm(row.curr);
                      return (
                        <tr key={row.label}>
                          <td><strong>{row.label}</strong></td>
                          <td>{row.ref || "—"}</td>
                          <td>{row.curr || "—"}</td>
                          <td>
                            <span className={`tf-diff-badge ${matches ? "tf-diff-match" : "tf-diff-mismatch"}`}>
                              {matches ? "Match" : "Difference"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })()}

          {/* CHA COMMUNICATION PANEL */}
          <div className="tf-comm-panel">
            <h4>CHA (Customs Broker) Communication</h4>
            <p>
              Request quotations or share the authorisation letter and export document package with your customs broker.
            </p>
            <div className="tf-comm-actions">
              <button
                type="button"
                className="customs-secondary-btn"
                onClick={() =>
                  setEmailModal({
                    title: "Request CHA Quotation",
                    defaultSubject: `Customs Clearance Quotation Request — ${shipment?.id || ""}`,
                    defaultBody: `Dear CHA Team,\n\nPlease share your customs clearance quotation for export shipment ${shipment?.id || ""}.\n\nProduct: ${shipment?.product || "—"}\nQuantity: ${shipment?.quantity || "—"}\nPort: ${currentForm.portName || currentForm.portOfLoading || "—"}\nDestination: ${shipment?.country || "—"}\nIncoterm: ${shipment?.incoterm || "—"}\n\nThank you.`,
                    attachments: []
                  })
                }
              >
                <Mail size={15} /> Request CHA Quote
              </button>

              <button
                type="button"
                className="customs-primary-btn"
                onClick={() =>
                  setEmailModal({
                    title: "Share Authorisation & Export Package with CHA",
                    defaultSubject: `Export Clearance Package — ${shipment?.id || ""}`,
                    defaultBody: `Dear ${currentForm.chaName || "CHA Team"},\n\nPlease find the export clearance package for shipment ${shipment?.id || ""}. Kindly prepare and share the Shipping Bill Checklist (E17C) for our approval.\n\nBuyer: ${shipment?.buyer || "—"}\nInvoice: ${invoice?.invoiceNumber || "—"}\nDestination: ${shipment?.country || "—"}\n\nThank you.`,
                    attachments: [
                      "CHA Authorisation Letter (E16)",
                      "Commercial Invoice (E10)",
                      "Packing List (E11)",
                      ...(shipment?.cooRequired !== false ? ["Certificate of Origin (E15)"] : [])
                    ]
                  })
                }
              >
                <Mail size={15} /> Share Export Package
              </button>
            </div>

            {Array.isArray(shipment?.communications) &&
              shipment.communications.filter(c => /cha|customs|clearance/i.test(c.subject)).length > 0 && (
                <div className="tf-comm-history">
                  {shipment.communications
                    .filter(c => /cha|customs|clearance/i.test(c.subject))
                    .slice(0, 3)
                    .map(comm => (
                      <div className="tf-comm-history-item" key={comm.id}>
                        <span><strong>{comm.subject}</strong> → {comm.to}</span>
                        <small>{new Date(comm.sentAt).toLocaleString()}</small>
                      </div>
                    ))}
                </div>
              )}
          </div>
        </main>
      </div>

      {emailModal && (
        <EmailComposeModal
          title={emailModal.title}
          defaultSubject={emailModal.defaultSubject}
          defaultBody={emailModal.defaultBody}
          attachments={emailModal.attachments}
          onClose={() => setEmailModal(null)}
          onSend={(log) => {
            onUpdateShipment?.({
              communications: [log, ...(shipment?.communications || [])]
            });
            showMessage("CHA email logged to shipment communication history.");
          }}
        />
      )}

      <footer className="customs-footer">
        <button type="button" className="customs-nav-btn" onClick={onPrevious}>
          <ArrowLeft size={16} />
          Previous: Pre-Shipment
        </button>

        <button type="button" className="customs-nav-btn customs-next-btn" onClick={() => {
          if (!["Uploaded", "Confirmed"].includes(getStatus("E17"))) {
            showMessage("Upload the Shipping Bill (E17) before proceeding to Transportation.", "error");
            return;
          }
          onNext?.();
        }}>
          Next: Transportation
          <ArrowRight size={16} />
        </button>
      </footer>

      {/* Printable generated document */}
      {isGeneratedDocument && (
        <div className="customs-print-document">
          <div className="customs-print-header">
            <h1>{activeDocument.name}</h1>
            <p>TradeFlow · Export Customs Documentation</p>
          </div>

          {activeDocument.id === "E16" ? (
            <>
              <h3>Authorisation</h3>
              <p>
                We hereby authorise the Customs House Agent named below to handle
                customs clearance procedures for our export consignments, subject
                to the details and validity stated in this letter.
              </p>
            </>
          ) : (
            <>
              <h3>CHA Filing Checklist</h3>
              <p>
                This checklist is provided to assist the CHA with preparation
                and filing of the Shipping Bill. Verify all details against
                original export documents.
              </p>
            </>
          )}

          <table>
            <tbody>
              {printRows.map(([key, value]) => (
                <tr key={key}>
                  <th>{key.replace(/([A-Z])/g, " $1").replace(/^./, char => char.toUpperCase())}</th>
                  <td>{String(value)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {activeDocument.id === "E17C" && (
            <>
              <h3>Product Details</h3>
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>HS Code</th>
                    <th>Quantity</th>
                    <th>FOB Value</th>
                    <th>Drawback</th>
                    <th>RoDTEP</th>
                    <th>IGST</th>
                  </tr>
                </thead>
                <tbody>
                  {(currentForm.productLines || []).map((line, index) => (
                    <tr key={line.id || index}>
                      <td>{line.productName}</td>
                      <td>{line.hsCode}</td>
                      <td>{line.quantity} {line.unit}</td>
                      <td>{line.fobValue}</td>
                      <td>{line.drawback}</td>
                      <td>{line.rodtep}</td>
                      <td>{line.igst}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <p><strong>Total FOB Value:</strong> {currentForm.currency} {totalFobValue.toFixed(2)}</p>
              <h3>Compliance Checks</h3>
              <ul>
                {complianceChecks.map(check => (
                  <li key={check.name}>
                    {currentForm[check.name] ? "Completed: " : "Not completed: "}
                    {check.label}
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="customs-print-signature">
            <p>Authorised Signatory: __________________________</p>
            <p>Date: __________________________</p>
          </div>
        </div>
      )}
    </div>
  );
}
