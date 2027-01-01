
import React, { useEffect, useMemo, useState } from "react";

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
  Upload,
  FileUp,
  RefreshCw,
  Download,
  Printer
} from "lucide-react";

import "./OrdersContracts.css";
import SensitiveInput from "../common/SensitiveInput";
import QuotationERPForm from "./QuotationERPForm";
import { isSensitiveField } from "../../utils/maskSensitive";
import {
  downloadProformaInvoicePdf,
  printProformaInvoice
} from "../../utils/proformaInvoicePdf";
import {
  CURRENCIES,
  COUNTRIES,
  PORTS,
  INCOTERMS,
  withCurrentOption,
  todayISO,
  getCreditDays,
  isLetterOfCredit as hasLetterOfCredit,
  isAdvancePayment,
  hasAnyPaymentRecorded,
  requiresCreditDays as requiresCreditPeriod,
  isSeaOnlyIncoterm,
  getIncotermCode
} from "./exportConstants";

// ==========================================
// CONSTANTS
// ==========================================

const PAYMENT_OPTIONS = [
  "Advance",
  "LC",
  "Advance + LC",
  "D/P",
  "D/A",
  "Open Account / Credit",
  "After Shipment (No LC)"
];

// ==========================================
// EXPORTER FIELDS
// ==========================================

const exporterFields = [
  {
    name: "exporterName",
    label: "Exporter Company Name"
  },
  {
    name: "exporterAddress",
    label: "Exporter Address",
    full: true
  },
  {
    name: "exporterEmail",
    label: "Exporter Email",
    type: "email"
  },
  {
    name: "exporterPhone",
    label: "Exporter Phone"
  },
  {
    name: "exporterIEC",
    label: "IEC Number"
  },
  {
    name: "exporterGSTIN",
    label: "GSTIN"
  },
  {
    name: "exporterPAN",
    label: "PAN Number"
  }
];

// Quotation & Proforma Invoice omit PAN and GSTIN per form field review.
const exporterFieldsNoTax = exporterFields.filter(
  field => field.name !== "exporterPAN" && field.name !== "exporterGSTIN"
);

// ==========================================
// DOCUMENT CONFIGURATION
// ==========================================

const documentForms = [
  {
    id: "E05",
    name: "Quotation (Optional)",
    icon: FileText,
    kind: "created",
    optional: true,
    description:
      "Optional price quotation sent to the importer before a Purchase Order is issued.",

    fields: [
      {
        name: "quotationNumber",
        label: "Quotation Number",
        required: true
      },
      {
        name: "quotationDate",
        label: "Quotation Date",
        type: "date",
        required: true
      },
      {
        name: "validityDate",
        label: "Valid Until",
        type: "date",
        required: true
      },
      ...exporterFieldsNoTax,
      {
        name: "buyerName",
        label: "Client / Importer Name",
        required: true
      },
      {
        name: "buyerEmail",
        label: "Client Email",
        type: "email"
      },
      {
        name: "buyerCountry",
        label: "Buyer Country",
        type: "select",
        options: COUNTRIES,
        required: true
      },
      {
        name: "buyerAddress",
        label: "Client Address",
        full: true
      },
      {
        name: "productName",
        label: "Product Name",
        required: true
      },
      {
        name: "productDescription",
        label: "Product Description",
        full: true
      },
      {
        name: "quantity",
        label: "Quantity",
        type: "number",
        required: true
      },
      {
        name: "unit",
        label: "Unit",
        placeholder: "e.g. KG, MT, Pieces"
      },
      {
        name: "unitPrice",
        label: "Unit Price",
        type: "number",
        required: true
      },
      {
        name: "currency",
        label: "Currency",
        type: "select",
        options: CURRENCIES,
        required: true
      },
      {
        name: "totalAmount",
        label: "Total Amount",
        type: "number",
        required: true
      },
      {
        name: "paymentTerms",
        label: "Payment Terms",
        type: "select",
        options: PAYMENT_OPTIONS,
        required: true
      },
      {
        name: "deliveryTerms",
        label: "Incoterm (with named port or place)",
        type: "select",
        options: INCOTERMS,
        required: true
      },
      {
        name: "shipmentTime",
        label: "Shipment Time",
        placeholder: "e.g. Within 30 days of receiving LC or advance"
      }
    ]
  },

  {
    id: "E06",
    name: "Purchase Order",
    icon: ShoppingCart,
    kind: "received",
    source: "Buyer / Importer",
    description:
      "Upload the purchase order received from the importer, review its details and confirm them.",

    fields: [
      {
        name: "poNumber",
        label: "Purchase Order Number",
        required: true
      },
      {
        name: "poDate",
        label: "Purchase Order Date",
        type: "date",
        required: true
      },
      {
        name: "buyerName",
        label: "Client / Importer Name",
        required: true
      },
      {
        name: "buyerEmail",
        label: "Client Email",
        type: "email"
      },
      {
        name: "buyerAddress",
        label: "Client Address",
        full: true
      },
      {
        name: "productName",
        label: "Product Name",
        required: true
      },
      {
        name: "productSpecification",
        label: "Product Specification",
        full: true
      },
      {
        name: "quantity",
        label: "Order Quantity",
        type: "number",
        required: true
      },
      {
        name: "unit",
        label: "Unit"
      },
      {
        name: "unitPrice",
        label: "Agreed Unit Price",
        type: "number"
      },
      {
        name: "totalAmount",
        label: "Total Order Value",
        type: "number",
        required: true
      },
      {
        name: "currency",
        label: "Currency",
        type: "select",
        options: CURRENCIES,
        required: true
      },
      {
        name: "shipByDate",
        label: "Ship By Date",
        type: "date",
        required: true
      },
      {
        name: "destinationCountry",
        label: "Destination Country",
        type: "select",
        options: COUNTRIES,
        required: true
      },
      {
        name: "destinationPort",
        label: "Destination Port",
        type: "select",
        options: PORTS,
        required: true
      },
      {
        name: "paymentTerms",
        label: "Payment Terms",
        type: "select",
        options: PAYMENT_OPTIONS,
        required: true,
        full: true
      },
      {
        name: "creditPeriodDays",
        label: "Credit Period (Days)",
        type: "number"
      }
    ]
  },

  {
    id: "E06OC",
    name: "Order Confirmation",
    icon: FileCheck,
    kind: "created",
    description:
      "Exporter's written acceptance of the buyer's Purchase Order (1-01).",

    fields: [
      { name: "confirmationRef", label: "Confirmation Ref", required: true },
      { name: "confirmationDate", label: "Confirmation Date", type: "date", required: true },
      { name: "poNumber", label: "Buyer's PO Number", required: true },
      { name: "poDate", label: "Buyer's PO Date", type: "date" },
      ...exporterFields,
      { name: "buyerName", label: "Buyer Name", required: true },
      { name: "buyerAddress", label: "Buyer Address", full: true },
      { name: "productName", label: "Product Description", required: true },
      { name: "quantity", label: "Quantity", type: "number", required: true },
      { name: "unit", label: "Unit" },
      { name: "unitPrice", label: "Unit Price", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true },
      { name: "totalAmount", label: "Total Amount", type: "number", required: true },
      { name: "deliveryTerms", label: "Incoterms", type: "select", options: INCOTERMS },
      { name: "paymentTerms", label: "Payment Terms", type: "select", options: PAYMENT_OPTIONS },
      { name: "lcDeadline", label: "LC Deadline (if LC)", type: "date" },
      { name: "shipByDate", label: "Latest Shipment Date", type: "date", required: true },
      { name: "portOfLoading", label: "Port of Loading", type: "select", options: PORTS },
      { name: "destinationPort", label: "Destination Port", type: "select", options: PORTS },
      { name: "packingSummary", label: "Packing Summary" },
      { name: "documentsToProvide", label: "Documents We Will Provide", full: true }
    ]
  },

  {
    id: "E07",
    name: "Proforma Invoice",
    icon: Receipt,
    kind: "created",
    description:
      "Create a preliminary invoice using the confirmed order information.",

    fields: [
      {
        name: "invoiceNumber",
        label: "Proforma Invoice Number",
        required: true
      },
      {
        name: "invoiceDate",
        label: "Invoice Date",
        type: "date",
        required: true
      },
      {
        name: "validityDate",
        label: "Valid Until",
        type: "date",
        required: true
      },
      ...exporterFieldsNoTax,
      {
        name: "buyerName",
        label: "Client / Importer Name",
        required: true
      },
      {
        name: "buyerAddress",
        label: "Buyer Address",
        full: true
      },
      {
        name: "productName",
        label: "Product Name",
        required: true
      },
      {
        name: "hsCode",
        label: "HS Code",
        placeholder: "e.g. 10063020"
      },
      {
        name: "productDescription",
        label: "Product Description (grade, specification, packing)",
        full: true
      },
      {
        name: "quantity",
        label: "Quantity",
        type: "number",
        required: true
      },
      {
        name: "unit",
        label: "Unit"
      },
      {
        name: "unitPrice",
        label: "Unit Price",
        type: "number",
        required: true
      },
      {
        name: "currency",
        label: "Currency",
        type: "select",
        options: CURRENCIES,
        required: true
      },
      {
        name: "totalAmount",
        label: "Goods Total",
        type: "number",
        required: true
      },
      {
        name: "shippingCharges",
        label: "Shipping Charges",
        type: "number"
      },
      {
        name: "insuranceCharges",
        label: "Insurance Charges",
        type: "number"
      },
      {
        name: "invoiceTotal",
        label: "Invoice Total",
        type: "number",
        required: true
      },
      {
        name: "shipByDate",
        label: "Ship By Date",
        type: "date",
        required: true
      },
      {
        name: "destinationCountry",
        label: "Destination Country",
        type: "select",
        options: COUNTRIES,
        required: true
      },
      {
        name: "destinationPort",
        label: "Destination Port",
        type: "select",
        options: PORTS,
        required: true
      },
      {
        name: "paymentTerms",
        label: "Payment Terms",
        type: "select",
        options: PAYMENT_OPTIONS,
        full: true
      },
      {
        name: "creditPeriodDays",
        label: "Credit Period (Days)",
        type: "number"
      },
      {
        name: "deliveryTerms",
        label: "Incoterm",
        type: "select",
        options: INCOTERMS,
        required: true
      },
      {
        name: "portOfLoading",
        label: "Port of Loading",
        type: "select",
        options: PORTS
      },
      {
        name: "bankName",
        label: "Exporter Bank Name"
      },
      {
        name: "accountNumber",
        label: "Exporter Bank Account Number"
      },
      {
        name: "swiftCode",
        label: "Exporter Bank SWIFT Code"
      }
    ]
  },

  {
    id: "E08",
    name: "Export Sales Contract (Optional)",
    icon: FileCheck,
    kind: "created",
    optional: true,
    description:
      "Optional agreement containing the commercial terms agreed by exporter and importer.",

    fields: [
      {
        name: "contractNumber",
        label: "Contract Number",
        required: true
      },
      {
        name: "contractDate",
        label: "Contract Date",
        type: "date",
        required: true
      },
      ...exporterFields,
      {
        name: "buyerName",
        label: "Client / Importer Name",
        required: true
      },
      {
        name: "buyerAddress",
        label: "Importer Address",
        full: true
      },
      {
        name: "productName",
        label: "Product Name",
        required: true
      },
      {
        name: "qualitySpecification",
        label: "Quality / Specification",
        full: true
      },
      {
        name: "quantity",
        label: "Contract Quantity",
        type: "number",
        required: true
      },
      {
        name: "unit",
        label: "Unit"
      },
      {
        name: "unitPrice",
        label: "Unit Price",
        type: "number"
      },
      {
        name: "totalAmount",
        label: "Contract Value",
        type: "number",
        required: true
      },
      {
        name: "currency",
        label: "Currency",
        type: "select",
        options: CURRENCIES
      },
      {
        name: "paymentTerms",
        label: "Payment Terms",
        type: "select",
        options: PAYMENT_OPTIONS,
        full: true
      },
      {
        name: "creditPeriodDays",
        label: "Credit Period (Days)",
        type: "number"
      },
      {
        name: "incoterm",
        label: "Incoterms",
        type: "select",
        options: INCOTERMS,
        required: true
      },
      {
        name: "namedPlace",
        label: "Named Place / Port",
        placeholder: "e.g. Port of Mumbai, India",
        required: true
      },
      {
        name: "incotermsVersion",
        label: "Incoterms Version",
        type: "select",
        options: ["Incoterms 2020"],
        required: true
      },
      {
        name: "shipmentDate",
        label: "Expected Shipment Date",
        type: "date"
      },
      {
        name: "additionalTerms",
        label: "Additional Terms & Conditions",
        type: "textarea",
        full: true
      }
    ]
  },

  {
    id: "E09",
    name: "Letter of Credit",
    icon: Landmark,
    kind: "received",
    source: "Buyer's Bank (received through exporter's bank)",
    description:
      "Upload the LC received through your bank, review its terms and confirm the details.",

    fields: [
      {
        name: "lcNumber",
        label: "LC Number",
        required: true
      },
      {
        name: "lcDate",
        label: "LC Issue Date",
        type: "date",
        required: true
      },
      {
        name: "issuingBank",
        label: "Issuing Bank",
        required: true
      },
      {
        name: "advisingBank",
        label: "Advising Bank"
      },
      {
        name: "applicant",
        label: "Applicant / Importer Name",
        required: true
      },
      {
        name: "beneficiary",
        label: "Beneficiary / Exporter Name",
        required: true
      },
      {
        name: "lcAmount",
        label: "LC Amount",
        type: "number",
        required: true
      },
      {
        name: "currency",
        label: "Currency",
        type: "select",
        options: CURRENCIES,
        required: true
      },
      {
        name: "expiryDate",
        label: "Expiry Date",
        type: "date",
        required: true
      },
      {
        name: "expiryPlace",
        label: "Place of Expiry"
      },
      {
        name: "paymentType",
        label: "Payment Type",
        type: "select",
        options: [
          "At Sight",
          "Deferred Payment",
          "Usance"
        ]
      },
      {
        name: "shipmentDate",
        label: "Latest Shipment Date",
        type: "date",
        required: true
      },
      {
        name: "portOfLoading",
        label: "Port of Loading",
        type: "select",
        options: PORTS
      },
      {
        name: "portOfDestination",
        label: "Port of Destination",
        type: "select",
        options: PORTS
      },
      {
        name: "documentaryRequirements",
        label: "Documents Required Under LC",
        type: "textarea",
        full: true
      }
    ]
  }
];

// ==========================================
// HELPERS
// ==========================================

const today = todayISO;

const makeDocumentNumber = (prefix, shipmentId) => {
  const suffix = String(shipmentId || "SHIPMENT")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-6)
    .toUpperCase();

  return `${prefix}-${suffix || "NEW"}`;
};

const getCompanyDetails = () => {
  try {
    const saved = localStorage.getItem(
      "tradeflow_company_details"
    );

    return saved ? JSON.parse(saved) : {};
  } catch (error) {
    console.error("Unable to read company details:", error);
    return {};
  }
};

const getCompanyAddress = company => {
  return [
    company.addressLine1,
    company.addressLine2,
    company.city,
    company.state,
    company.pinCode,
    company.country
  ]
    .filter(Boolean)
    .join(", ");
};

const getExporterData = () => {
  const company = getCompanyDetails();

  return {
    exporterName: company.companyName || "",
    exporterAddress: getCompanyAddress(company),
    exporterEmail: company.email || "",
    exporterPhone: company.phone || "",
    exporterIEC: company.iecNumber || "",
    exporterGSTIN: company.gstin || "",
    exporterPAN: company.panNumber || "",
    bankName: company.bankName || "",
    accountNumber: company.accountNumber || "",
    swiftCode: company.swiftCode || ""
  };
};

const getNumberFromQuantity = quantity => {
  return String(quantity || "").match(/[\d.]+/)?.[0] || "";
};

const getUnitFromQuantity = quantity => {
  return String(quantity || "").replace(/[\d.\s,]/g, "") || "";
};

// ==========================================
// INITIAL DOCUMENT DATA
// ==========================================

const getInitialData = (
  documentId,
  shipment,
  documents
) => {
  const existing = documents?.[documentId]?.data || {};

  const quotation = documents?.E05?.data || {};
  const purchaseOrder = documents?.E06?.data || {};
  const proforma = documents?.E07?.data || {};
  const contract = documents?.E08?.data || {};

  const exporter = getExporterData();

  const purchaseOrderConfirmed =
    documents?.E06?.status === "Confirmed";

  const proformaGenerated =
    documents?.E07?.status === "Generated";

  const orderSource = purchaseOrderConfirmed
    ? purchaseOrder
    : quotation;

  const base = {
    ...exporter,

    buyerName: shipment?.buyer || "",
    buyerEmail: shipment?.buyerEmail || "",
    buyerAddress: shipment?.buyerAddress || "",

    productName: shipment?.product || "",

    quantity: getNumberFromQuantity(
      shipment?.quantity
    ),

    unit: getUnitFromQuantity(
      shipment?.quantity
    ),

    currency: shipment?.currency || "USD",

    paymentTerms: shipment?.payment || "",

    shipmentDate:
      shipment?.shipByDate ||
      shipment?.date ||
      "",

    shipByDate:
      shipment?.shipByDate ||
      shipment?.date ||
      "",

    destinationCountry: shipment?.country || "",

    destinationPort:
      shipment?.destinationPort ||
      shipment?.portOfDestination ||
      "",

    portOfLoading: shipment?.portOfLoading || "",

    portOfDestination:
      shipment?.destinationPort ||
      shipment?.portOfDestination ||
      shipment?.country ||
      "",

    creditPeriodDays: getCreditDays(shipment)
  };

  // E05 - QUOTATION

  if (documentId === "E05") {
    return {
      ...base,

      quotationNumber:
        makeDocumentNumber("QT", shipment?.id),

      quotationDate: today(),

      validityDate: "",

      unitPrice:
        shipment?.value && Number(base.quantity)
          ? (
              Number(shipment.value) /
              Number(base.quantity)
            ).toFixed(2)
          : "",

      totalAmount: shipment?.value || "",

      ...existing
    };
  }

  // E06 - PURCHASE ORDER

  if (documentId === "E06") {
    return {
      ...base,

      poNumber: existing.poNumber || "",
      poDate: existing.poDate || "",

      buyerName:
        existing.buyerName ||
        quotation.buyerName ||
        base.buyerName,

      buyerEmail:
        existing.buyerEmail ||
        quotation.buyerEmail ||
        base.buyerEmail,

      buyerAddress:
        existing.buyerAddress ||
        quotation.buyerAddress ||
        base.buyerAddress,

      productName:
        existing.productName ||
        quotation.productName ||
        base.productName,

      productSpecification:
        existing.productSpecification ||
        quotation.productDescription ||
        "",

      quantity:
        existing.quantity ||
        quotation.quantity ||
        base.quantity,

      unit:
        existing.unit ||
        quotation.unit ||
        base.unit,

      unitPrice:
        existing.unitPrice ||
        quotation.unitPrice ||
        "",

      totalAmount:
        existing.totalAmount ||
        quotation.totalAmount ||
        shipment?.value ||
        "",

      currency:
        existing.currency ||
        quotation.currency ||
        base.currency,

      shipByDate:
        existing.shipByDate ||
        quotation.shipByDate ||
        base.shipByDate,

      destinationCountry:
        existing.destinationCountry ||
        quotation.destinationCountry ||
        base.destinationCountry,

      destinationPort:
        existing.destinationPort ||
        quotation.destinationPort ||
        base.destinationPort,

      paymentTerms:
        existing.paymentTerms ||
        quotation.paymentTerms ||
        base.paymentTerms,

      creditPeriodDays:
        existing.creditPeriodDays ||
        quotation.creditPeriodDays ||
        base.creditPeriodDays
    };
  }

  // E06OC - ORDER CONFIRMATION

  if (documentId === "E06OC") {
    const source = purchaseOrderConfirmed ? purchaseOrder : quotation;
    return {
      ...base,
      ...exporter,
      confirmationRef: makeDocumentNumber("OC", shipment?.id),
      confirmationDate: today(),
      poNumber: purchaseOrder.poNumber || "",
      poDate: purchaseOrder.poDate || "",
      buyerName: source.buyerName || base.buyerName,
      buyerAddress: source.buyerAddress || base.buyerAddress,
      productName: source.productName || base.productName,
      quantity: source.quantity || base.quantity,
      unit: source.unit || base.unit,
      unitPrice: source.unitPrice || "",
      totalAmount: source.totalAmount || shipment?.value || "",
      deliveryTerms: shipment?.incoterm || quotation.deliveryTerms || "",
      packingSummary: "",
      documentsToProvide: "Commercial Invoice, Packing List, B/L or AWB, Insurance Certificate, Certificate of Origin, Inspection Certificate",
      ...existing
    };
  }

  // E07 - PROFORMA INVOICE

  if (documentId === "E07") {
    const source = purchaseOrderConfirmed
      ? purchaseOrder
      : quotation;

    const goodsTotal =
      source.totalAmount ||
      shipment?.value ||
      "";

    return {
      ...base,
      ...exporter,

      invoiceNumber:
        makeDocumentNumber("PI", shipment?.id),

      invoiceDate: today(),

      validityDate: quotation.validityDate || "",

      buyerName:
        source.buyerName ||
        base.buyerName,

      buyerAddress:
        source.buyerAddress ||
        base.buyerAddress,

      productName:
        source.productName ||
        base.productName,

      quantity:
        source.quantity ||
        base.quantity,

      unit:
        source.unit ||
        base.unit,

      unitPrice:
        source.unitPrice ||
        "",

      totalAmount: goodsTotal,

      shippingCharges: "0",

      insuranceCharges: "0",

      invoiceTotal: goodsTotal,

      shipByDate:
        source.shipByDate ||
        base.shipByDate,

      destinationCountry:
        source.destinationCountry ||
        base.destinationCountry,

      destinationPort:
        source.destinationPort ||
        base.destinationPort,

      paymentTerms:
        source.paymentTerms ||
        base.paymentTerms,

      creditPeriodDays:
        source.creditPeriodDays ||
        base.creditPeriodDays,

      deliveryTerms:
        quotation.deliveryTerms ||
        contract.incoterm ||
        "",

      ...existing
    };
  }

  // E08 - EXPORT SALES CONTRACT

  if (documentId === "E08") {
    const source = proformaGenerated
      ? proforma
      : orderSource;

    return {
      ...base,
      ...exporter,

      contractNumber:
        makeDocumentNumber("SC", shipment?.id),

      contractDate: today(),

      buyerName:
        source.buyerName ||
        base.buyerName,

      buyerAddress:
        source.buyerAddress ||
        base.buyerAddress,

      productName:
        source.productName ||
        base.productName,

      qualitySpecification:
        source.productSpecification ||
        source.productDescription ||
        "",

      quantity:
        source.quantity ||
        base.quantity,

      unit:
        source.unit ||
        base.unit,

      unitPrice:
        source.unitPrice ||
        "",

      totalAmount:
        source.totalAmount ||
        shipment?.value ||
        "",

      currency:
        source.currency ||
        base.currency,

      paymentTerms:
        source.paymentTerms ||
        base.paymentTerms,

      creditPeriodDays:
        source.creditPeriodDays ||
        base.creditPeriodDays,

      incoterm:
        existing.incoterm || "",

      namedPlace:
        existing.namedPlace ||
        base.destinationPort,

      incotermsVersion:
        existing.incotermsVersion ||
        "Incoterms 2020",

      ...existing
    };
  }

  // E09 - LETTER OF CREDIT

  return {
    ...base,

    lcNumber: "",
    lcDate: "",

    issuingBank: "",
    advisingBank: "",

    applicant: shipment?.buyer || "",

    beneficiary: exporter.exporterName,

    lcAmount: shipment?.value || "",

    currency: shipment?.currency || "USD",

    expiryDate: "",
    expiryPlace: "",

    paymentType: "At Sight",

    shipmentDate:
      shipment?.shipByDate ||
      shipment?.date ||
      "",

    ...existing
  };
};

// ==========================================
// MAIN COMPONENT
// ==========================================

function OrdersContracts({
  shipment,
  shipmentId,
  onUpdateDocument,
  onPrevious,
  onNext,
  onBack
}) {
  const availableForms = useMemo(() => {
    const hasLC = hasLetterOfCredit(
      shipment?.payment
    );

    return documentForms.filter(
      form => form.id !== "E09" || hasLC
    );
  }, [shipment?.payment]);

  const [activeForm, setActiveForm] = useState("E05");
  const [formData, setFormData] = useState({});
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState("");

  const documents = shipment?.documents || {};

  const currentForm =
    availableForms.find(
      form => form.id === activeForm
    ) || availableForms[0];

  const currentDocument =
    documents?.[currentForm?.id] || {};

  const isReceived =
    currentForm?.kind === "received";

  const isConfirmed =
    currentDocument.status === "Confirmed";

  const isGenerated =
    currentDocument.status === "Generated";

  // ==========================================
  // HANDLE PAYMENT TERM CHANGES
  // ==========================================

  useEffect(() => {
    if (
      !availableForms.some(
        form => form.id === activeForm
      )
    ) {
      setActiveForm("E05");
    }
  }, [availableForms, activeForm]);

  // ==========================================
  // LOAD DOCUMENT DATA
  // ==========================================

  useEffect(() => {
    if (!currentForm) return;

    setFormData(
      getInitialData(
        currentForm.id,
        shipment,
        documents
      )
    );

    setSaved(false);
    setNotice("");

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shipmentId, activeForm]);

  // ==========================================
  // COMPLETION COUNT
  // ==========================================

  const requiredForms = availableForms.filter(
    form => !form.optional
  );

  const completedCount = requiredForms.filter(form => {
    const status = documents?.[form.id]?.status;

    if (form.kind === "created") {
      return status === "Generated";
    }

    return status === "Confirmed";
  }).length;

  const getOrderReferenceValue = () => {
    const po = documents?.E06?.data || {};
    const pi = documents?.E07?.data || {};
    return Number(
      po.totalAmount ||
      pi.invoiceTotal ||
      shipment?.value ||
      0
    );
  };

  const getOrderReferenceCurrency = () => {
    const po = documents?.E06?.data || {};
    const pi = documents?.E07?.data || {};
    return (
      po.currency ||
      pi.currency ||
      shipment?.currency ||
      "USD"
    );
  };

  const getLCWarnings = data => {
    const warnings = [];
    const expectedValue = getOrderReferenceValue();
    const expectedCurrency = getOrderReferenceCurrency();

    if (data.lcDate && data.lcDate > today()) {
      warnings.push("LC issue date cannot be in the future.");
    }
    if (
      data.expiryDate &&
      data.shipmentDate &&
      data.expiryDate < data.shipmentDate
    ) {
      warnings.push(
        "LC expiry date is earlier than the latest shipment date."
      );
    }
    if (
      data.lcDate &&
      data.shipmentDate &&
      data.shipmentDate < data.lcDate
    ) {
      warnings.push(
        "Latest shipment date is earlier than the LC issue date."
      );
    }
    if (
      data.lcDate &&
      data.expiryDate &&
      data.expiryDate < data.lcDate
    ) {
      warnings.push(
        "LC expiry date is earlier than the LC issue date."
      );
    }
    if (
      data.currency &&
      expectedCurrency &&
      data.currency !== expectedCurrency
    ) {
      warnings.push(
        `LC currency (${data.currency}) does not match order currency (${expectedCurrency}).`
      );
    }
    if (
      data.lcAmount !== "" &&
      data.lcAmount !== undefined &&
      expectedValue > 0 &&
      Number(data.lcAmount || 0) < expectedValue
    ) {
      warnings.push(
        `LC amount (${data.currency || expectedCurrency} ${data.lcAmount}) is lower than the order value (${expectedCurrency} ${expectedValue}).`
      );
    }
    return warnings;
  };

  const lcWarnings =
    currentForm?.id === "E09" ? getLCWarnings(formData) : [];

  const needsAdvanceNotice =
    isAdvancePayment(shipment) && !hasAnyPaymentRecorded(shipment);

  const lcRequiredNotConfirmed =
    hasLetterOfCredit(shipment) &&
    documents?.E09?.status !== "Confirmed";

  // ==========================================
  // TAB CHANGE
  // ==========================================

  const handleTabChange = formId => {
    setActiveForm(formId);
    setSaved(false);
    setNotice("");
  };

  // ==========================================
  // FORM CHANGE
  // ==========================================

  const handleChange = event => {
    const { name, value } = event.target;

    setFormData(previous => {
      const updated = {
        ...previous,
        [name]: value
      };

      const numericFields = [
        "quantity",
        "unitPrice",
        "shippingCharges",
        "insuranceCharges",
        "totalAmount"
      ];

      if (numericFields.includes(name)) {
        if (
          name === "quantity" ||
          name === "unitPrice"
        ) {
          updated.totalAmount = (
            Number(updated.quantity || 0) *
            Number(updated.unitPrice || 0)
          ).toFixed(2);
        }

        if (currentForm.id === "E07") {
          const goodsTotal = Number(
            updated.totalAmount || 0
          );

          const freight = Number(
            updated.shippingCharges || 0
          );

          const insurance = Number(
            updated.insuranceCharges || 0
          );

          updated.invoiceTotal = (
            goodsTotal +
            freight +
            insurance
          ).toFixed(2);
        }
      }

      return updated;
    });

    setSaved(false);
    setNotice("");
  };

  // ==========================================
  // PERSIST DOCUMENT
  // ==========================================

  const persistDocument = (status, extra = {}) => {
    if (!shipmentId || !onUpdateDocument) {
      setNotice(
        "Shipment connection is missing. Return to Export and select a shipment."
      );

      return false;
    }

    onUpdateDocument(currentForm.id, {
      status,
      data: {
        ...formData
      },
      ...extra
    });

    setSaved(true);

    setNotice(
      status === "Generated"
        ? `${currentForm.name} generated and saved.`
        : status === "Confirmed"
          ? `${currentForm.name} details confirmed and saved.`
          : `${currentForm.name} details saved.`
    );

    if (status === "Generated" || status === "Confirmed") {
      const nextStatusFor = (docId) =>
        docId === currentForm.id ? status : documents?.[docId]?.status;

      const allRequiredComplete = requiredForms.every((form) => {
        const docStatus = nextStatusFor(form.id);
        if (form.kind === "created") {
          return docStatus === "Generated" || docStatus === "Confirmed";
        }
        return docStatus === "Confirmed";
      });

      const e06Confirmed = nextStatusFor("E06") === "Confirmed";
      const lcReady =
        !hasLetterOfCredit(shipment?.payment) ||
        nextStatusFor("E09") === "Confirmed";

      if (allRequiredComplete && e06Confirmed && lcReady) {
        onNext?.();
      }
    }

    return true;
  };

  // ==========================================
  // VALIDATE REQUIRED FIELDS
  // ==========================================

  const validateFields = () => {
    const requiredFields = currentForm.fields.filter(field => {
      if (field.name === "creditPeriodDays") {
        return requiresCreditPeriod(formData.paymentTerms);
      }

      return field.required;
    });

    const missing = requiredFields.filter(
      field =>
        !String(formData[field.name] ?? "").trim()
    );

    if (missing.length) {
      setNotice(
        `Please complete required fields: ${missing
          .map(field => field.label)
          .join(", ")}.`
      );

      return false;
    }

    const numberFields = currentForm.fields.filter(
      field => field.type === "number"
    );

    for (const field of numberFields) {
      const value = formData[field.name];

      if (
        value !== "" &&
        value !== undefined &&
        value !== null &&
        Number(value) < 0
      ) {
        setNotice(`${field.label} cannot be negative.`);
        return false;
      }
    }

    if (
      requiresCreditPeriod(formData.paymentTerms) &&
      Number(formData.creditPeriodDays) <= 0
    ) {
      setNotice("Enter a valid credit period in days.");
      return false;
    }

    return true;
  };

  // ==========================================
  // GENERATE CREATED DOCUMENT
  // ==========================================

  const handleGenerate = event => {
    event.preventDefault();

    if (!validateFields()) return;

    if (
      currentForm.id === "E05" &&
      formData.validityDate < formData.quotationDate
    ) {
      setNotice(
        "Quotation validity date cannot be earlier than quotation date."
      );
      return;
    }

    if (
      currentForm.id === "E07" &&
      formData.validityDate &&
      formData.invoiceDate &&
      formData.validityDate < formData.invoiceDate
    ) {
      setNotice(
        "Proforma Invoice validity date cannot be earlier than invoice date."
      );
      return;
    }

    if (
      currentForm.id === "E07" &&
      Number(formData.invoiceTotal) <= 0
    ) {
      setNotice("Invoice total must be greater than zero.");
      return;
    }

    if (
      currentForm.id === "E08" &&
      String(shipment?.transport || "").toLowerCase().includes("air") &&
      isSeaOnlyIncoterm(formData.incoterm)
    ) {
      setNotice(
        `${getIncotermCode(formData.incoterm)} is only valid for Sea & Inland Waterways. Use EXW, FCA, CPT, CIP, DAP, DPU, or DDP for Air shipments.`
      );
      return;
    }

    if (
      currentForm.id === "E08" &&
      requiresCreditPeriod(formData.paymentTerms) &&
      Number(formData.creditPeriodDays) <= 0
    ) {
      setNotice("Enter a valid credit period in days.");
      return;
    }

    persistDocument("Generated", {
      generatedAt: new Date().toISOString()
    });
  };

  // ==========================================
  // SAVE RECEIVED DOCUMENT REVIEW
  // ==========================================

  const handleSaveReview = event => {
    event.preventDefault();

    if (!validateFields()) return;

    if (!currentDocument.file) {
      setNotice(
        `Upload the received ${currentForm.name} before saving the review.`
      );
      return;
    }

    persistDocument("Uploaded", {
      file: currentDocument.file
    });
  };

  // ==========================================
  // UPLOAD RECEIVED DOCUMENT
  // ==========================================

  const handleFileUpload = event => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/webp"
    ];

    const validExtension =
      /\.(pdf|png|jpe?g|webp)$/i.test(file.name);

    if (
      !allowedTypes.includes(file.type) &&
      !validExtension
    ) {
      setNotice(
        "Only PDF, PNG, JPG and WEBP files are allowed."
      );
      event.target.value = "";
      return;
    }

    const maxSize = 10 * 1024 * 1024;

    if (file.size > maxSize) {
      setNotice("File size must be 10 MB or less.");
      event.target.value = "";
      return;
    }

    if (!shipmentId || !onUpdateDocument) {
      setNotice(
        "Shipment connection is missing. Return to Export and select a shipment."
      );
      event.target.value = "";
      return;
    }

    const fileInfo = {
      name: file.name,
      size: file.size,
      type: file.type || "application/octet-stream",
      uploadedAt: new Date().toISOString()
    };

    onUpdateDocument(currentForm.id, {
      status: "Uploaded",
      data: {
        ...formData
      },
      file: fileInfo
    });

    setSaved(true);

    setNotice(
      `${file.name} added. Review the details below and confirm them.`
    );

    event.target.value = "";
  };

  // ==========================================
  // CONFIRM RECEIVED DOCUMENT
  // ==========================================

  const handleConfirm = () => {
    if (!currentDocument.file) {
      setNotice(
        "Upload the original document before confirming."
      );
      return;
    }

    if (!validateFields()) return;

    if (currentForm.id === "E06") {
      if (formData.poDate && formData.poDate > today()) {
        setNotice("Purchase Order Date cannot be in the future.");
        return;
      }

      if (
        formData.poDate &&
        formData.shipByDate &&
        formData.shipByDate < formData.poDate
      ) {
        setNotice(
          "Ship By Date cannot be earlier than Purchase Order Date."
        );
        return;
      }

      const orderValue = Number(formData.totalAmount || 0);

      if (orderValue <= 0) {
        setNotice(
          "Purchase Order value must be greater than zero."
        );
        return;
      }
    }

    if (currentForm.id === "E09") {
      const warnings = getLCWarnings(formData);
      if (warnings.length) {
        setNotice(warnings[0]);
        return;
      }
    }

    persistDocument("Confirmed", {
      confirmedAt: new Date().toISOString(),
      confirmedBy: "Exporter",
      file: currentDocument.file
    });
  };

  // ==========================================
  // AUTOFILL
  // ==========================================

  const handleResetFromShipment = () => {
    setFormData(
      getInitialData(
        currentForm.id,
        shipment,
        documents
      )
    );

    setSaved(false);

    setNotice(
      "Available shipment, previous document and Company Setup details have been filled again. Review before saving."
    );
  };

  // ==========================================
  // NO SHIPMENT
  // ==========================================

  if (!shipment) {
    return (
      <div className="order-page">
        <div className="order-form-section">
          <h2>No shipment selected</h2>

          <p>
            Please select an export shipment before
            managing order documents.
          </p>

          <button
            type="button"
            className="order-navigation-btn secondary"
            onClick={onBack}
          >
            <ArrowLeft size={17} />
            Back to Export
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="order-page">

      <div className="order-form-header">
        <div>
          <span className="order-eyebrow">
            EXPORT MANAGEMENT · {shipmentId}
          </span>

          <h1>Orders &amp; Contracts</h1>

          <p>
            Create exporter documents and review
            documents received from the buyer or bank.
          </p>
        </div>

        <div className="order-header-icon">
          <ClipboardList size={25} />
        </div>
      </div>

      <div className="order-form-summary">
        <div className="order-summary-icon">
          <FileCheck size={22} />
        </div>

        <div>
          <strong>
            {completedCount} / {requiredForms.length}
            {" "}Required Documents Completed
          </strong>

          <p>
            Shipment: {shipment.buyer} ·{" "}
            {shipment.product} · {shipment.transport}
          </p>

          {needsAdvanceNotice && (
            <p style={{ color: "#b45309", marginTop: 4 }}>
              <strong>Next Action:</strong> Ask the buyer for the advance payment and record it in Payment &amp; Closing.
            </p>
          )}

          {lcRequiredNotConfirmed && (
            <p style={{ color: "#b45309", marginTop: 4 }}>
              <strong>LC Hold:</strong> Receive, review and confirm the Letter of Credit (E09) before dispatching goods.
            </p>
          )}
        </div>
      </div>

      <div className="order-form-tabs">
        {availableForms.map(form => {
          const Icon = form.icon;

          const status = documents?.[form.id]?.status;

          const isDone =
            form.kind === "created"
              ? status === "Generated"
              : status === "Confirmed";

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

              {isDone && (
                <CheckCircle2
                  size={16}
                  className="order-tab-check"
                />
              )}
            </button>
          );
        })}
      </div>

      {currentForm && (
        <form
          className="order-form-section"
          onSubmit={
            isReceived
              ? handleSaveReview
              : handleGenerate
          }
        >
          <div className="order-form-section-heading">
            <div>
              <span className="order-eyebrow">
                {currentForm.id} ·{" "}
                {isReceived
                  ? "RECEIVED DOCUMENT"
                  : "CREATED BY EXPORTER"}
              </span>

              <h2>{currentForm.name}</h2>

              <p>{currentForm.description}</p>

              {isReceived && (
                <p>
                  <strong>Document source:</strong>{" "}
                  {currentForm.source}
                </p>
              )}
            </div>

            <button
              type="button"
              className="order-navigation-btn secondary"
              onClick={handleResetFromShipment}
            >
              <RefreshCw size={15} />
              Autofill available details
            </button>
          </div>

          {isReceived && (
            <div
              className="order-form-summary"
              style={{ marginBottom: 20 }}
            >
              <div className="order-summary-icon">
                <FileUp size={21} />
              </div>

              <div style={{ flex: 1 }}>
                <strong>
                  Upload received {currentForm.name}
                </strong>

                <p>
                  Choose the original PDF or scanned
                  image. Then review and correct its
                  details in the fields below.
                </p>

                <label
                  className="order-navigation-btn secondary"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    marginTop: 8,
                    cursor: "pointer"
                  }}
                >
                  <Upload size={16} />
                  Upload document

                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    onChange={handleFileUpload}
                    style={{ display: "none" }}
                  />
                </label>

                {currentDocument.file?.name && (
                  <p style={{ marginTop: 9 }}>
                    <strong>Uploaded file:</strong>{" "}
                    {currentDocument.file.name}
                    {" "}(
                    {Math.ceil(
                      (currentDocument.file.size || 0) / 1024
                    )} KB)
                  </p>
                )}

                <p className="order-prototype-note">
                  Prototype note: only file metadata is
                  currently recorded. Permanent file
                  storage and OCR extraction require
                  backend integration.
                </p>
              </div>
            </div>
          )}

          {["E05", "E06", "E06OC"].includes(currentForm.id) ? (
            <QuotationERPForm
              formId={currentForm.id}
              formData={formData}
              setFormData={setFormData}
              handleChange={handleChange}
            />
          ) : (
          <div className="order-form-grid">
            {currentForm.fields
              .filter(field => {
                if (field.name === "creditPeriodDays") {
                  return requiresCreditPeriod(
                    formData.paymentTerms
                  );
                }

                return true;
              })
              .map(field => (
                <div
                  key={field.name}
                  className={`order-form-field ${
                    field.full ? "order-field-full" : ""
                  }`}
                >
                  <label
                    htmlFor={`${currentForm.id}-${field.name}`}
                  >
                    {field.label}

                    {(field.required ||
                      (
                        field.name === "creditPeriodDays" &&
                        requiresCreditPeriod(formData.paymentTerms)
                      )) && (
                      <span className="order-required">*</span>
                    )}
                  </label>

                  {field.type === "select" ? (
                    <select
                      id={`${currentForm.id}-${field.name}`}
                      name={field.name}
                      value={formData[field.name] || ""}
                      onChange={handleChange}
                      required={field.required}
                    >
                      <option value="">
                        Select {field.label}
                      </option>

                      {withCurrentOption(
                        field.options,
                        formData[field.name]
                      ).map(option => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : field.type === "textarea" ? (
                    <textarea
                      id={`${currentForm.id}-${field.name}`}
                      name={field.name}
                      value={formData[field.name] || ""}
                      onChange={handleChange}
                      placeholder={
                        field.placeholder ||
                        `Enter ${field.label.toLowerCase()}`
                      }
                      rows={4}
                      required={field.required}
                    />
                  ) : isSensitiveField(field.name) ? (
                    <SensitiveInput
                      id={`${currentForm.id}-${field.name}`}
                      name={field.name}
                      fieldName={field.name}
                      value={formData[field.name] ?? ""}
                      onChange={handleChange}
                      placeholder={
                        field.placeholder ||
                        `Enter ${field.label.toLowerCase()}`
                      }
                      required={
                        field.required ||
                        (
                          field.name === "creditPeriodDays" &&
                          requiresCreditPeriod(formData.paymentTerms)
                        )
                      }
                    />
                  ) : (
                    <input
                      id={`${currentForm.id}-${field.name}`}
                      name={field.name}
                      type={field.type || "text"}
                      value={formData[field.name] ?? ""}
                      onChange={handleChange}
                      placeholder={
                        field.placeholder ||
                        `Enter ${field.label.toLowerCase()}`
                      }
                      required={
                        field.required ||
                        (
                          field.name === "creditPeriodDays" &&
                          requiresCreditPeriod(formData.paymentTerms)
                        )
                      }
                      min={
                        field.type === "number" ? "0" : undefined
                      }
                      step={
                        field.type === "number" ? "any" : undefined
                      }
                    />
                  )}
                </div>
              ))}
          </div>
          )}

          {lcWarnings.length > 0 && (
            <div
              className="order-form-summary"
              style={{
                marginTop: 16,
                borderColor: "#f59e0b",
                background: "#fffbeb"
              }}
            >
              <div>
                <strong style={{ color: "#b45309" }}>
                  Letter of Credit discrepancies detected
                </strong>
                <ul style={{ margin: "6px 0 0 18px", color: "#92400e", fontSize: 13 }}>
                  {lcWarnings.map(warning => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="order-form-footer">
            <span
              className="order-save-message"
              role="status"
              style={notice && !saved ? { color: "#dc2626" } : undefined}
            >
              {notice && (
                <>
                  {saved && <CheckCircle2 size={16} />}
                  {notice}
                </>
              )}

              {!notice && isConfirmed && (
                <>
                  <CheckCircle2 size={16} />
                  Confirmed
                </>
              )}

              {!notice && isGenerated && (
                <>
                  <CheckCircle2 size={16} />
                  Generated
                </>
              )}
            </span>

            {isReceived ? (
              <div className="order-action-buttons">
                <button
                  type="submit"
                  className="order-save-button"
                  disabled={!currentDocument.file}
                >
                  <Save size={17} />
                  Save reviewed details
                </button>

                <button
                  type="button"
                  className="order-save-button"
                  onClick={handleConfirm}
                  disabled={!currentDocument.file}
                >
                  <CheckCircle2 size={17} />
                  Confirm {currentForm.name}
                </button>
              </div>
            ) : currentForm.id === "E07" ? (
              <div className="order-action-buttons" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="submit"
                  className="order-save-button"
                >
                  <Save size={17} />
                  Save
                </button>

                <button
                  type="button"
                  className="order-save-button"
                  onClick={() => {
                    if (!validateFields()) return;
                    if (Number(formData.invoiceTotal) <= 0) {
                      setNotice("Invoice total must be greater than zero.");
                      return;
                    }
                    downloadProformaInvoicePdf(formData, shipment);
                    setNotice("Proforma Invoice PDF downloaded.");
                    setSaved(true);
                  }}
                >
                  <Download size={17} />
                  Download PDF
                </button>

                <button
                  type="button"
                  className="order-save-button"
                  onClick={() => {
                    if (!validateFields()) return;
                    if (Number(formData.invoiceTotal) <= 0) {
                      setNotice("Invoice total must be greater than zero.");
                      return;
                    }
                    printProformaInvoice(formData, shipment);
                  }}
                >
                  <Printer size={17} />
                  Print
                </button>
              </div>
            ) : (
              <button
                type="submit"
                className="order-save-button"
              >
                <FileText size={17} />
                Generate {currentForm.name}
              </button>
            )}
          </div>
        </form>
      )}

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
          onClick={() => {
            if (documents?.E06?.status !== "Confirmed") {
              setNotice(
                "Confirm the buyer's Purchase Order (E06) before moving to Pre-Shipment."
              );
              return;
            }
            if (lcRequiredNotConfirmed) {
              setNotice(
                "Receive, review and confirm the Letter of Credit (E09) before moving to Pre-Shipment."
              );
              return;
            }
            onNext?.();
          }}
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
