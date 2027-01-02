
import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Save,
  CheckCircle2,
  Receipt,
  Package,
  Ship,
  ShieldCheck,
  ClipboardCheck,
  Globe,
  Upload,
  Send,
  FileCheck,
  FileText,
  Clock,
  AlertCircle,
  RefreshCw,
  Plus,
  Trash2,
  Printer,
  Mail,
  Download,
  Eye,
  X
} from "lucide-react";

import "./PreShipment.css";
import CargoInsurance from "./CargoInsurance";
import SensitiveInput from "../common/SensitiveInput";
import EmailComposeModal from "../common/EmailComposeModal";
import { isSensitiveField } from "../../utils/maskSensitive";
import {
  downloadCommercialInvoicePdf,
  printCommercialInvoice
} from "../../utils/commercialInvoicePdf";
import {
  downloadPackingListPdf,
  printPackingList
} from "../../utils/packingListPdf";
import {
  CURRENCIES,
  COUNTRIES,
  PORTS,
  INCOTERMS,
  CONTAINER_SIZES,
  withCurrentOption,
  todayISO,
  parseNumericValue,
  isSeaTransport,
  isLetterOfCredit,
  isLCConfirmed,
  isAdvancePayment,
  hasAnyPaymentRecorded
} from "./exportConstants";

// ==========================================
// CONSTANTS
// ==========================================

const today = todayISO;

const MAX_FILE_SIZE = 3 * 1024 * 1024;

// ==========================================
// HELPERS
// ==========================================

const firstValue = (...values) =>
  values.find(
    value =>
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
  ) ?? "";

const getCompanyDetails = () => {
  try {
    return JSON.parse(
      localStorage.getItem("tradeflow_company_details") || "{}"
    );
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

const getExporterData = shipment => {
  const company = {
    ...getCompanyDetails(),
    ...(shipment?.companyDetails || {})
  };

  return {
    exporterName: company.companyName || "",
    exporterAddress: getCompanyAddress(company),
    exporterEmail: company.email || "",
    exporterPhone: company.phone || "",
    exporterIEC: company.iecNumber || "",
    exporterGSTIN: company.gstin || "",
    exporterPAN: company.panNumber || ""
  };
};

const getDocumentData = (documents, id) =>
  documents?.[id]?.data || {};

const getShipmentBuyer = shipment =>
  firstValue(shipment?.buyerName, shipment?.buyer, shipment?.companyName);

const getShipmentIdText = shipment =>
  String(shipment?.id || "").slice(-6) || "NEW";

// ==========================================
// FIELD CONFIGURATION
// ==========================================

const exporterFields = [
  { name: "exporterName", label: "Exporter Company Name", required: true },
  { name: "exporterAddress", label: "Exporter Address", type: "textarea" },
  { name: "exporterEmail", label: "Exporter Email", type: "email" },
  { name: "exporterPhone", label: "Exporter Phone" },
  { name: "exporterIEC", label: "IEC Number" },
  { name: "exporterGSTIN", label: "GSTIN" },
  { name: "exporterPAN", label: "PAN Number" }
];

// Commercial Invoice keeps GSTIN but drops PAN; Packing List drops both PAN and GSTIN.
const exporterFieldsInvoice = exporterFields.filter(
  field => field.name !== "exporterPAN"
);
const exporterFieldsPacking = exporterFields.filter(
  field => field.name !== "exporterPAN" && field.name !== "exporterGSTIN"
);

const createdDocuments = [
  {
    id: "E10",
    name: "Commercial Invoice",
    description:
      "Prepare the final commercial invoice using confirmed order details and product-wise values.",
    icon: Receipt,
    action: "generate",
    fields: [
      { name: "invoiceNumber", label: "Invoice Number", required: true },
      { name: "invoiceDate", label: "Invoice Date", type: "date", required: true },
      { name: "buyerOrderNo", label: "Buyer's Order No. & Date" },
      { name: "lcNumber", label: "LC No. & Date" },
      ...exporterFieldsInvoice,
      { name: "consignee", label: "Consignee (To Order Of)" },
      { name: "buyerName", label: "Buyer / Notify Party Name", required: true },
      { name: "buyerAddress", label: "Buyer Address", type: "textarea" },
      { name: "preCarriageBy", label: "Pre-Carriage By", type: "select", options: ["Road", "Rail", "Air", "Sea"] },
      { name: "placeOfReceipt", label: "Place of Receipt" },
      { name: "portOfLoading", label: "Port of Loading", type: "select", options: PORTS, required: true },
      { name: "vesselVoyage", label: "Vessel / Voyage No." },
      {
        name: "currency",
        label: "Invoice Currency",
        type: "select",
        options: CURRENCIES,
        required: true
      },
      { name: "paymentTerms", label: "Payment Terms" },
      {
        name: "deliveryTerms",
        label: "Incoterms / Delivery Terms",
        type: "select",
        options: INCOTERMS,
        required: true
      },
      {
        name: "countryOfOrigin",
        label: "Country of Origin",
        type: "select",
        options: COUNTRIES,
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
      { name: "freightCharges", label: "Freight Charges", type: "number" },
      { name: "insuranceCharges", label: "Insurance Charges", type: "number" },
      {
        name: "gstExportType",
        label: "GST Export Type",
        type: "select",
        options: ["Under LUT (without IGST)", "With Payment of IGST"]
      },
      { name: "lutArn", label: "LUT ARN (IGST-free export)" },
      { name: "igstRate", label: "IGST Rate (%)", type: "number" },
      { name: "igstAmount", label: "IGST Amount", type: "number" },
      { name: "drawbackClaim", label: "Claim Duty Drawback?", type: "select", options: ["Yes", "No"] },
      { name: "rodtepDeclaration", label: "Claim RoDTEP Rewards?", type: "select", options: ["Yes", "No"] },
      { name: "marksAndNumbers", label: "Marks & Numbers", type: "textarea" }
    ]
  },
  {
    id: "E11",
    name: "Packing List",
    description:
      "Prepare the packing list with package count, weights and dimensions for every product line.",
    icon: Package,
    action: "generate",
    fields: [
      { name: "packingListNumber", label: "Packing List Number", required: true },
      { name: "packingDate", label: "Packing Date", type: "date", required: true },
      { name: "invoiceNumber", label: "Commercial Invoice Number" },
      { name: "invoiceDate", label: "Commercial Invoice Date", type: "date" },
      { name: "buyerOrderNo", label: "Buyer's Order No. & Date" },
      { name: "lcNumber", label: "LC No. & Date" },
      ...exporterFieldsPacking,
      { name: "consignee", label: "Consignee (To Order Of)" },
      { name: "buyerName", label: "Buyer / Notify Party Name", required: true },
      { name: "buyerAddress", label: "Buyer Address", type: "textarea" },
      { name: "preCarriageBy", label: "Pre-Carriage By", type: "select", options: ["Road", "Rail", "Air", "Sea"] },
      { name: "placeOfReceipt", label: "Place of Receipt" },
      { name: "portOfLoading", label: "Port of Loading", type: "select", options: PORTS },
      { name: "destinationPort", label: "Destination Port", type: "select", options: PORTS },
      { name: "vesselVoyage", label: "Vessel / Voyage No." },
      { name: "palletised", label: "Cartons Palletised?", type: "select", options: ["No", "Yes"] },
      { name: "marks", label: "Shipping Marks & Numbers", type: "textarea" },
      { name: "packingDetails", label: "Inner Packing Details", type: "textarea" }
    ]
  }
];

const receivedDocuments = [
  {
    id: "E12",
    name: "Booking Confirmation",
    description:
      "Record booking request details and attach the confirmation received from the shipping company or freight forwarder.",
    icon: Ship,
    requestTitle: "Booking Request Details",
    requestFields: [
      { name: "shippingCompany", label: "Preferred Shipping Company / Forwarder", required: true },
      { name: "portOfLoading", label: "Port of Loading", type: "select", options: PORTS, required: true },
      { name: "portOfDischarge", label: "Port of Discharge", type: "select", options: PORTS, required: true },
      { name: "requestedDeparture", label: "Preferred Departure Date", type: "date" },
      { name: "cargoReadyDate", label: "Cargo Ready Date", type: "date" },
      { name: "documentCutoff", label: "Document Cut-off Date", type: "date", required: true },
      { name: "cargoCutoff", label: "Cargo Cut-off Date", type: "date", required: true },
      { name: "containerSize", label: "Container Size", type: "select", options: CONTAINER_SIZES, required: true },
      { name: "containerCount", label: "Number of Containers", type: "number", required: true },
      { name: "bookingNotes", label: "Additional Booking Instructions", type: "textarea" }
    ],
    reviewFields: [
      { name: "bookingNumber", label: "Booking Number", required: true },
      { name: "shippingCompany", label: "Shipping Company", required: true },
      { name: "vesselName", label: "Vessel / Flight Name" },
      { name: "portOfLoading", label: "Port of Loading", type: "select", options: PORTS },
      { name: "portOfDischarge", label: "Port of Discharge", type: "select", options: PORTS },
      { name: "departureDate", label: "Expected Departure Date", type: "date" },
      { name: "arrivalDate", label: "Expected Arrival Date", type: "date" },
      { name: "documentCutoff", label: "Document Cut-off Date", type: "date", required: true },
      { name: "cargoCutoff", label: "Cargo Cut-off Date", type: "date", required: true },
      { name: "containerSize", label: "Container Size", type: "select", options: CONTAINER_SIZES },
      { name: "containerCount", label: "Number of Containers", type: "number" }
    ]
  },
  {
    id: "E13",
    name: "Pre-shipment Inspection Certificate",
    description:
      "Record inspection details and attach the certificate issued by the inspection agency.",
    icon: ClipboardCheck,
    requestTitle: "Inspection Request Details",
    requestFields: [
      { name: "inspectionAgency", label: "Inspection Agency", required: true },
      { name: "inspectionLocation", label: "Inspection Location" },
      { name: "requestedInspectionDate", label: "Requested Inspection Date", type: "date" },
      { name: "inspectionNotes", label: "Inspection Requirements", type: "textarea" }
    ],
    reviewFields: [
      { name: "inspectionNumber", label: "Certificate Number", required: true },
      { name: "inspectionAgency", label: "Inspection Agency" },
      { name: "inspectionDate", label: "Inspection Date", type: "date" },
      { name: "inspectionLocation", label: "Inspection Location" },
      {
        name: "result",
        label: "Inspection Result",
        type: "select",
        options: ["Passed", "Failed", "Pending"],
        required: true
      },
      { name: "remarks", label: "Remarks", type: "textarea" }
    ]
  },
  {
    id: "E14",
    name: "Marine Cargo Insurance Certificate",
    description:
      "Record insurance details and attach the policy issued by the insurance company.",
    icon: ShieldCheck,
    requestTitle: "Insurance Request Details",
    requestFields: [
      { name: "insuranceCompany", label: "Insurance Company", required: true },
      { name: "insuredName", label: "Insured Name" },
      { name: "insuredValue", label: "Insured Value", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES },
      { name: "coverageType", label: "Coverage Type" },
      { name: "voyageDetails", label: "Voyage / Shipment Details", type: "textarea" }
    ],
    reviewFields: [
      { name: "policyNumber", label: "Insurance Policy Number", required: true },
      { name: "insuranceCompany", label: "Insurance Company" },
      { name: "policyDate", label: "Policy Date", type: "date" },
      { name: "insuredName", label: "Insured Name" },
      { name: "insuredValue", label: "Insured Value", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES },
      { name: "coverageType", label: "Coverage Type" }
    ]
  },
  {
    id: "E10E",
    name: "E-invoice (IRN)",
    description:
      "Record GST e-invoice IRN and acknowledgement generated on the GST portal (3B-02).",
    icon: FileText,
    requestTitle: "GST E-invoice Details",
    requestFields: [
      { name: "invoiceNumber", label: "Commercial Invoice Number", required: true },
      { name: "gstin", label: "Exporter GSTIN", required: true },
      { name: "invoiceValue", label: "Invoice Value", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES }
    ],
    reviewFields: [
      { name: "irn", label: "Invoice Reference Number (IRN)", required: true },
      { name: "ackNumber", label: "Acknowledgement Number", required: true },
      { name: "ackDate", label: "Acknowledgement Date", type: "date", required: true },
      { name: "invoiceNumber", label: "Commercial Invoice Number" },
      { name: "gstin", label: "Exporter GSTIN" },
      { name: "portalStatus", label: "Portal Status", type: "select", options: ["Active", "Cancelled"], required: true }
    ]
  },
  {
    id: "E15P",
    name: "Product-specific Certificates",
    description:
      "Attach test reports, fumigation, phytosanitary or health certificates for regulated goods (3B-04).",
    icon: ShieldCheck,
    requestTitle: "Certificate Request Details",
    requestFields: [
      { name: "certificateType", label: "Certificate Type", type: "select", options: ["Test Report", "Fumigation Certificate", "Phytosanitary Certificate", "Health Certificate", "Other"], required: true },
      { name: "issuingAgency", label: "Laboratory / Government Agency", required: true },
      { name: "applicationNotes", label: "Notes", type: "textarea" }
    ],
    reviewFields: [
      { name: "certificateType", label: "Certificate Type", type: "select", options: ["Test Report", "Fumigation Certificate", "Phytosanitary Certificate", "Health Certificate", "Other"], required: true },
      { name: "certificateNumber", label: "Certificate Number", required: true },
      { name: "issueDate", label: "Issue Date", type: "date", required: true },
      { name: "issuingAgency", label: "Issuing Lab / Agency", required: true },
      { name: "remarks", label: "Remarks", type: "textarea" }
    ]
  },
  {
    id: "E15",
    name: "Certificate of Origin",
    description:
      "Record the application details and attach the certificate received from the authorised issuing agency.",
    icon: Globe,
    requestTitle: "Certificate of Origin Application Details",
    requestFields: [
      { name: "issuingAuthority", label: "Issuing Authority", required: true },
      { name: "countryOfOrigin", label: "Country of Origin", type: "select", options: COUNTRIES, required: true },
      { name: "hsCode", label: "HS Code" },
      { name: "applicationNotes", label: "Application Notes", type: "textarea" }
    ],
    reviewFields: [
      { name: "certificateNumber", label: "Certificate Number", required: true },
      { name: "issueDate", label: "Issue Date", type: "date" },
      { name: "issuingAuthority", label: "Issuing Authority" },
      { name: "countryOfOrigin", label: "Country of Origin", type: "select", options: COUNTRIES },
      { name: "exporterName", label: "Exporter Name" },
      { name: "buyerName", label: "Buyer Name" },
      { name: "productDescription", label: "Product Description" },
      { name: "hsCode", label: "HS Code" }
    ]
  }
];

// ==========================================
// PRODUCT LINE HELPERS
// ==========================================

const createProductLine = (source = {}, index = 0) => ({
  id: source.id || `line-${Date.now()}-${index}`,
  productName: firstValue(source.productName, source.product, ""),
  hsCode: firstValue(source.hsCode, source.hsnCode, ""),
  quantity: firstValue(source.quantity, ""),
  unit: firstValue(source.unit, ""),
  unitPrice: firstValue(source.unitPrice, ""),
  lineTotal: firstValue(
    source.lineTotal,
    source.totalAmount,
    ""
  ),
  packageCount: firstValue(source.packageCount, ""),
  cartonRange: firstValue(source.cartonRange, ""),
  pcsPerCarton: firstValue(source.pcsPerCarton, ""),
  packageType: firstValue(source.packageType, ""),
  netWeight: firstValue(source.netWeight, ""),
  grossWeight: firstValue(source.grossWeight, ""),
  length: firstValue(source.length, ""),
  width: firstValue(source.width, ""),
  height: firstValue(source.height, ""),
  volume: firstValue(source.volume, "")
});

const getInitialProductLine = shipment => {
  const quantityText = String(shipment?.quantity || "");
  const quantity = quantityText.match(/[\d.]+/)?.[0] || "";
  const unit = quantityText.replace(/[\d.,\s]/g, "");
  const total = Number(shipment?.value || shipment?.totalAmount || "");
  const unitPrice =
    quantity && Number(quantity) > 0
      ? (total / Number(quantity)).toFixed(2)
      : "";

  return createProductLine({
    productName: shipment?.product || shipment?.productName || "",
    quantity,
    unit,
    unitPrice,
    lineTotal: total ? total.toFixed(2) : ""
  });
};

// ==========================================
// INITIAL FORM DATA
// ==========================================

function makeInitialData(document, shipment, documents = {}) {
  const exporter = getExporterData(shipment);
  const invoice = getDocumentData(documents, "E10");
  const packing = getDocumentData(documents, "E11");
  const quotation = getDocumentData(documents, "E05");
  const purchaseOrder = getDocumentData(documents, "E06");
  const proforma = getDocumentData(documents, "E07");
  const contract = getDocumentData(documents, "E08");

  const source = {
    ...quotation,
    ...purchaseOrder,
    ...proforma,
    ...contract
  };

  const buyer = firstValue(
    invoice.buyerName,
    source.buyerName,
    getShipmentBuyer(shipment)
  );

  const buyerAddress = firstValue(
    invoice.buyerAddress,
    source.buyerAddress,
    shipment?.buyerAddress
  );

  const productLines =
    invoice.productLines?.length
      ? invoice.productLines.map(createProductLine)
      : [getInitialProductLine(shipment)];

  const firstProduct = productLines[0] || {};

  const currency = firstValue(
    invoice.currency,
    source.currency,
    shipment?.currency,
    "USD"
  );

  const amount = firstValue(
    invoice.invoiceTotal,
    shipment?.value,
    shipment?.totalAmount,
    ""
  );

  if (document.id === "E10") {
    const lc = getDocumentData(documents, "E09");
    const booking = getDocumentData(documents, "E12");
    return {
      ...exporter,
      invoiceNumber: invoice.invoiceNumber || `CI-${getShipmentIdText(shipment)}`,
      invoiceDate: invoice.invoiceDate || today(),
      buyerOrderNo: firstValue(invoice.buyerOrderNo, purchaseOrder.poNumber),
      lcNumber: firstValue(invoice.lcNumber, lc.lcNumber),
      consignee: firstValue(invoice.consignee, buyer),
      buyerName: buyer,
      buyerAddress,
      preCarriageBy: firstValue(invoice.preCarriageBy, "Road"),
      placeOfReceipt: firstValue(invoice.placeOfReceipt, ""),
      vesselVoyage: firstValue(invoice.vesselVoyage, booking.vesselName),
      currency,
      paymentTerms: firstValue(invoice.paymentTerms, source.paymentTerms, shipment?.paymentTerms, shipment?.payment),
      deliveryTerms: firstValue(invoice.deliveryTerms, shipment?.incoterm, contract.incoterm, contract.incoterms),
      shipByDate: firstValue(invoice.shipByDate, source.shipByDate, shipment?.shipByDate, shipment?.date),
      destinationCountry: firstValue(invoice.destinationCountry, source.destinationCountry, shipment?.country),
      destinationPort: firstValue(invoice.destinationPort, source.destinationPort, shipment?.destinationPort, shipment?.portOfDestination),
      freightCharges: firstValue(invoice.freightCharges, proforma.shippingCharges, "0"),
      insuranceCharges: firstValue(invoice.insuranceCharges, proforma.insuranceCharges, "0"),
      lutArn: firstValue(invoice.lutArn, ""),
      rodtepDeclaration: firstValue(invoice.rodtepDeclaration, "Yes"),
      marksAndNumbers: firstValue(invoice.marksAndNumbers, ""),
      productLines,
      invoiceTotal: amount
    };
  }

  if (document.id === "E11") {
    const lc = getDocumentData(documents, "E09");
    const booking = getDocumentData(documents, "E12");
    const invoiceLines = invoice.productLines?.length
      ? invoice.productLines
      : [getInitialProductLine(shipment)];

    return {
      ...exporter,
      packingListNumber: packing.packingListNumber || `PL-${getShipmentIdText(shipment)}`,
      packingDate: packing.packingDate || today(),
      buyerOrderNo: firstValue(packing.buyerOrderNo, invoice.buyerOrderNo, purchaseOrder.poNumber),
      lcNumber: firstValue(packing.lcNumber, invoice.lcNumber, lc.lcNumber),
      consignee: firstValue(packing.consignee, invoice.consignee, buyer),
      buyerName: firstValue(packing.buyerName, buyer),
      buyerAddress: firstValue(packing.buyerAddress, buyerAddress),
      preCarriageBy: firstValue(packing.preCarriageBy, invoice.preCarriageBy, "Road"),
      placeOfReceipt: firstValue(packing.placeOfReceipt, invoice.placeOfReceipt, ""),
      vesselVoyage: firstValue(packing.vesselVoyage, invoice.vesselVoyage, booking.vesselName),
      palletised: firstValue(packing.palletised, "No"),
      marks: firstValue(packing.marks, invoice.marksAndNumbers, ""),
      packingDetails: firstValue(packing.packingDetails, ""),
      productLines: packing.productLines?.length
        ? packing.productLines.map(createProductLine)
        : invoiceLines.map((line, index) => createProductLine(line, index))
    };
  }

  if (document.id === "E12") {
    return {
      portOfLoading: shipment?.portOfLoading || "",
      portOfDischarge: firstValue(shipment?.portOfDestination, shipment?.destinationPort, shipment?.destination),
      containerSize: "",
      containerCount: "",
      documentCutoff: "",
      cargoCutoff: "",
      bookingNotes: shipment?.transport ? `Transport mode: ${shipment.transport}` : ""
    };
  }

  if (document.id === "E13") {
    return {
      inspectionNotes: firstProduct.productName
        ? `Product: ${firstProduct.productName}`
        : ""
    };
  }

  if (document.id === "E14") {
    return {
      insuredName: exporter.exporterName,
      insuredValue: amount,
      currency,
      voyageDetails: firstProduct.productName || ""
    };
  }

  if (document.id === "E10E") {
    return {
      invoiceNumber: invoice.invoiceNumber || "",
      gstin: exporter.exporterGSTIN || "",
      invoiceValue: amount,
      currency,
      portalStatus: "Active"
    };
  }

  if (document.id === "E15") {
    return {
      exporterName: exporter.exporterName,
      buyerName: buyer,
      productDescription: productLines.map(line => line.productName).filter(Boolean).join(", "),
      hsCode: firstProduct.hsCode || ""
    };
  }

  return {};
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function PreShipment({
  shipment,
  shipmentId,
  onUpdateShipment,
  onUpdateDocument,
  onBack,
  onPrevious,
  onNext
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [emailModal, setEmailModal] = useState(null);
  const [previewDocId, setPreviewDocId] = useState(null);

  const visibleDocuments = useMemo(() => {
    const docs = [...createdDocuments];

    receivedDocuments.forEach(doc => {
      if (doc.id === "E13" && !shipment?.inspection) return;

      // Always show E14 (Cargo Insurance) so users can manage required (CIF/CIP),
      // recommended (DAP/DPU/DDP), and buyer-arranged (EXW/FCA/FAS/FOB/CFR/CPT) flows.
      if (doc.id === "E15" && shipment?.cooRequired === false) return;
      if (doc.id === "E10E" && !shipment?.eInvoiceRequired) return;
      if (doc.id === "E15P" && !shipment?.productCertRequired) return;

      docs.push(doc);
    });

    return docs;
  }, [
    shipment?.inspection,
    shipment?.cooRequired,
    shipment?.eInvoiceRequired,
    shipment?.productCertRequired
  ]);

  const safeIndex = Math.min(activeIndex, visibleDocuments.length - 1);
  const activeDocument = visibleDocuments[safeIndex];
  const ActiveIcon = activeDocument?.icon;

  const activeRecord =
    shipment?.documents?.[activeDocument?.id] || {};

  const isCreated = activeDocument?.action === "generate";
  const status = activeRecord.status || "Not Started";
  const isSea = isSeaTransport(shipment);
  const lcBlocked = isLetterOfCredit(shipment) && !isLCConfirmed(shipment);
  const advancePending =
    isAdvancePayment(shipment) && !hasAnyPaymentRecorded(shipment);

  const rawActiveFields = isCreated
    ? activeDocument.fields
    : status === "Uploaded" || status === "Confirmed"
      ? activeDocument.reviewFields
      : activeDocument.requestFields;

  const activeFields = rawActiveFields.filter(field => {
    if (
      activeDocument?.id === "E12" &&
      !isSea &&
      (field.name === "containerSize" || field.name === "containerCount")
    ) {
      return false;
    }
    return true;
  });

  const currentDraft = {
    ...makeInitialData(
      activeDocument || {},
      shipment,
      shipment?.documents || {}
    ),
    ...(activeRecord.data || {}),
    ...(drafts[activeDocument?.id] || {})
  };

  useEffect(() => {
    setActiveIndex(0);
    setDrafts({});
    setMessage("");
  }, [shipmentId]);

  useEffect(() => {
    if (activeIndex >= visibleDocuments.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, visibleDocuments.length]);

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const updateDraft = (name, value) => {
    setDrafts(previous => ({
      ...previous,
      [activeDocument.id]: {
        ...currentDraft,
        [name]: value
      }
    }));

    setMessage("");
  };

  // ==========================================
  // PRODUCT LINE ACTIONS
  // ==========================================

  const updateProductLine = (index, field, value) => {
    const lines = [...(currentDraft.productLines || [])];
    const updated = { ...lines[index], [field]: value };

    if (field === "quantity" || field === "unitPrice") {
      updated.lineTotal = (
        Number(updated.quantity || 0) *
        Number(updated.unitPrice || 0)
      ).toFixed(2);
    }

    if (["length", "width", "height"].includes(field)) {
      const volume =
        Number(updated.length || 0) *
        Number(updated.width || 0) *
        Number(updated.height || 0);

      updated.volume = volume
        ? (volume / 1000000).toFixed(3)
        : "";
    }

    lines[index] = updated;

    const total = lines.reduce(
      (sum, line) => sum + Number(line.lineTotal || 0),
      0
    );

    setDrafts(previous => ({
      ...previous,
      [activeDocument.id]: {
        ...currentDraft,
        productLines: lines,
        ...(activeDocument.id === "E10"
          ? { invoiceTotal: total.toFixed(2) }
          : {})
      }
    }));

    setMessage("");
  };

  const addProductLine = () => {
    setDrafts(previous => ({
      ...previous,
      [activeDocument.id]: {
        ...currentDraft,
        productLines: [
          ...(currentDraft.productLines || []),
          createProductLine({}, Date.now())
        ]
      }
    }));
  };

  const removeProductLine = index => {
    const oldLines = currentDraft.productLines || [];

    if (oldLines.length <= 1) {
      showMessage("At least one product line is required.", "error");
      return;
    }

    const lines = oldLines.filter((_, i) => i !== index);
    const total = lines.reduce(
      (sum, line) => sum + Number(line.lineTotal || 0),
      0
    );

    setDrafts(previous => ({
      ...previous,
      [activeDocument.id]: {
        ...currentDraft,
        productLines: lines,
        ...(activeDocument.id === "E10"
          ? { invoiceTotal: total.toFixed(2) }
          : {})
      }
    }));

    setMessage("");
  };

  // ==========================================
  // VALIDATION
  // ==========================================

  const validateProductLines = () => {
    const lines = currentDraft.productLines || [];

    if (!lines.length) {
      showMessage("Add at least one product line.", "error");
      return false;
    }

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];

      if (!String(line.productName || "").trim()) {
        showMessage(`Enter product name for line ${i + 1}.`, "error");
        return false;
      }

      if (!String(line.quantity || "").trim() || Number(line.quantity) <= 0) {
        showMessage(`Enter a valid quantity for line ${i + 1}.`, "error");
        return false;
      }

      if (activeDocument.id === "E10") {
        if (
          line.unitPrice === "" ||
          line.unitPrice === undefined ||
          Number(line.unitPrice) < 0
        ) {
          showMessage(`Enter a valid unit price for line ${i + 1}.`, "error");
          return false;
        }
      }

      if (activeDocument.id === "E11") {
        if (
          !String(line.packageCount || "").trim() ||
          Number(line.packageCount) <= 0
        ) {
          showMessage(`Enter a valid package count for line ${i + 1}.`, "error");
          return false;
        }

        const net = parseNumericValue(line.netWeight);
        const gross = parseNumericValue(line.grossWeight);
        if (net > 0 && gross > 0 && gross < net) {
          showMessage(
            `Gross weight cannot be lower than net weight for line ${i + 1}.`,
            "error"
          );
          return false;
        }
      }
    }

    return true;
  };

  const validateFields = () => {
    const missing = activeFields.filter(field =>
      field.required &&
      !String(currentDraft[field.name] ?? "").trim()
    );

    if (missing.length) {
      showMessage(
        `Complete required fields: ${missing.map(field => field.label).join(", ")}.`,
        "error"
      );
      return false;
    }

    if (activeDocument.id === "E10" || activeDocument.id === "E11") {
      return validateProductLines();
    }

    if (activeDocument.id === "E12") {
      if (
        currentDraft.documentCutoff &&
        currentDraft.cargoCutoff &&
        currentDraft.documentCutoff > currentDraft.cargoCutoff
      ) {
        showMessage(
          "Document cut-off should not be later than cargo cut-off.",
          "error"
        );
        return false;
      }

      if (
        currentDraft.departureDate &&
        currentDraft.arrivalDate &&
        currentDraft.arrivalDate < currentDraft.departureDate
      ) {
        showMessage(
          "Expected arrival date cannot be earlier than expected departure date.",
          "error"
        );
        return false;
      }

      if (
        isSea &&
        Number(currentDraft.containerCount) <= 0
      ) {
        showMessage("Enter a valid number of containers.", "error");
        return false;
      }
    }

    if (
      activeDocument.id === "E13" &&
      currentDraft.result === "Failed"
    ) {
      showMessage(
        "Inspection result is Failed. It cannot be confirmed as passed.",
        "error"
      );
      return false;
    }

    return true;
  };

  // ==========================================
  // SAVE DOCUMENT RECORD
  // ==========================================

  const saveDocument = (newStatus, extra = {}) => {
    if (!shipmentId || !onUpdateDocument) {
      showMessage(
        "Shipment connection is missing. Return to Export and select a shipment.",
        "error"
      );
      return false;
    }

    onUpdateDocument(activeDocument.id, {
      status: newStatus,
      data: currentDraft,
      updatedAt: new Date().toISOString(),
      ...extra
    });

    return true;
  };

  // ==========================================
  // GENERATE DOCUMENT
  // ==========================================

  const handleGenerate = event => {
    event.preventDefault();

    if (!validateFields()) return;

    const success = saveDocument("Generated", {
      generatedAt: new Date().toISOString()
    });

    if (success) {
      const allComplete = visibleDocuments.every((doc) => {
        const docStatus =
          doc.id === activeDocument.id
            ? "Generated"
            : shipment?.documents?.[doc.id]?.status;
        return docStatus === "Generated" || docStatus === "Confirmed";
      });

      showMessage(
        `${activeDocument.name} details saved. Use the print dialog to save it as PDF.`
      );

      // Browser print dialog provides "Save as PDF".
      setTimeout(() => {
        window.print();
        if (allComplete && !lcBlocked) {
          onNext?.();
        }
      }, 400);
    }
  };

  // ==========================================
  // SAVE EXTERNAL REQUEST DETAILS
  // ==========================================

  const handleRequest = event => {
    event.preventDefault();

    if (!validateFields()) return;

    if (saveDocument("Requested", {
      requestedAt: new Date().toISOString()
    })) {
      showMessage(
        `${activeDocument.name} request details saved. Contact the issuing party separately.`
      );
    }
  };

  // ==========================================
  // FILE UPLOAD
  // ==========================================

  const handleUpload = event => {
    const file = event.target.files?.[0];
    if (!file) return;

    const isCoo = activeDocument.id === "E15";
    const isBooking = activeDocument.id === "E12";
    const isUploadOnlyDoc = isCoo || isBooking;

    if (isCoo) {
      const isPdf =
        file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      if (!isPdf) {
        showMessage("Only PDF files are allowed for Certificate of Origin.", "error");
        event.target.value = "";
        return;
      }
    } else if (isBooking) {
      const allowedTypes = ["application/pdf", "image/png", "image/jpeg"];
      const validExtension = /\.(pdf|png|jpe?g)$/i.test(file.name);
      if (!allowedTypes.includes(file.type) && !validExtension) {
        showMessage("Only PDF, JPG and PNG files are allowed for Booking Confirmation.", "error");
        event.target.value = "";
        return;
      }
    } else {
      const allowedTypes = [
        "application/pdf",
        "image/png",
        "image/jpeg",
        "image/webp"
      ];

      const validExtension = /\.(pdf|png|jpe?g|webp)$/i.test(file.name);

      if (!allowedTypes.includes(file.type) && !validExtension) {
        showMessage("Only PDF, PNG, JPG and WEBP files are allowed.", "error");
        event.target.value = "";
        return;
      }
    }

    if (file.size > MAX_FILE_SIZE) {
      showMessage("File size must be 3 MB or less for browser storage.", "error");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      try {
        onUpdateDocument(activeDocument.id, {
          ...(isUploadOnlyDoc ? activeRecord : {}),
          status:
            isUploadOnlyDoc && activeRecord.status === "Confirmed"
              ? "Confirmed"
              : "Uploaded",
          data: isUploadOnlyDoc ? activeRecord.data || {} : currentDraft,
          fileName: file.name,
          fileSize: file.size,
          fileType: isCoo
            ? "application/pdf"
            : file.type ||
              (file.name.toLowerCase().endsWith(".pdf")
                ? "application/pdf"
                : "application/octet-stream"),
          fileDataUrl: reader.result,
          uploadedAt: new Date().toISOString(),
          ...(isUploadOnlyDoc
            ? {}
            : {
                reviewNote:
                  "Review the attached document and verify its details before confirming."
              })
        });

        showMessage(
          isUploadOnlyDoc
            ? `${activeDocument.name} uploaded successfully.`
            : `${file.name} attached. Review the details and confirm when correct.`
        );
      } catch (error) {
        showMessage(
          "Unable to save this file. The browser storage limit may have been reached.",
          "error"
        );
      }
    };

    reader.onerror = () => {
      showMessage("Unable to read the selected file.", "error");
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleRemoveUploadedDoc = (docId, docName) => {
    setPreviewDocId(prev => (prev === docId ? null : prev));
    onUpdateDocument(docId, {
      ...activeRecord,
      status: "Not Started",
      fileName: "",
      fileSize: 0,
      fileType: "",
      fileDataUrl: "",
      uploadedAt: "",
      data: activeRecord.data || {}
    });
    showMessage(`${docName} deleted.`);
  };

  const formatCooFileSize = bytes => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // ==========================================
  // CONFIRM RECEIVED DOCUMENT
  // ==========================================

  const handleConfirm = () => {
    if (!validateFields()) return;

    if (!activeRecord.fileDataUrl) {
      showMessage(
        "Attach the original received document before confirming.",
        "error"
      );
      return;
    }

    if (activeDocument.id === "E13" && currentDraft.result !== "Passed") {
      showMessage(
        "Only an inspection certificate with Passed result can be confirmed.",
        "error"
      );
      return;
    }

    if (saveDocument("Confirmed", {
      confirmedAt: new Date().toISOString(),
      confirmedBy: "Exporter"
    })) {
      const allComplete = visibleDocuments.every((doc) => {
        const docStatus =
          doc.id === activeDocument.id
            ? "Confirmed"
            : shipment?.documents?.[doc.id]?.status;
        return docStatus === "Generated" || docStatus === "Confirmed";
      });

      showMessage(`${activeDocument.name} confirmed successfully.`);

      if (allComplete && !lcBlocked) {
        onNext?.();
      }
    }
  };

  // ==========================================
  // AUTOFILL FROM ORDER / INVOICE
  // ==========================================

  const handleAutofill = () => {
    const freshData = makeInitialData(
      activeDocument,
      shipment,
      shipment?.documents || {}
    );

    const savedData = activeRecord.data || {};
    const merged = { ...freshData };

    Object.entries(savedData).forEach(([key, value]) => {
      if (value !== "" && value !== null && value !== undefined) {
        merged[key] = value;
      }
    });

    setDrafts(previous => ({
      ...previous,
      [activeDocument.id]: {
        ...merged,
        ...(previous[activeDocument.id] || {})
      }
    }));

    showMessage("Available order details loaded. Review before generating.");
  };

  // ==========================================
  // COMPLETION
  // ==========================================

  const completedCount = visibleDocuments.filter(doc => {
    const docStatus = shipment?.documents?.[doc.id]?.status;

    return docStatus === "Generated" || docStatus === "Confirmed";
  }).length;

  // ==========================================
  // FIELD RENDERING
  // ==========================================

  const renderField = field => {
    const value = currentDraft[field.name] ?? "";
    const id = `${activeDocument.id}-${field.name}`;

    const commonProps = {
      id,
      name: field.name,
      value,
      required: Boolean(field.required),
      placeholder: `Enter ${field.label.toLowerCase()}`,
      onChange: event => updateDraft(field.name, event.target.value)
    };

    return (
      <div className="pre-field" key={field.name}>
        <label htmlFor={id}>
          {field.label}
          {field.required && <span className="required-star"> *</span>}
        </label>

        {field.type === "textarea" ? (
          <textarea {...commonProps} rows={3} />
        ) : field.type === "select" ? (
          <select {...commonProps}>
            <option value="">Select {field.label}</option>
            {withCurrentOption(field.options || [], value).map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        ) : isSensitiveField(field.name) ? (
          <SensitiveInput
            {...commonProps}
            fieldName={field.name}
          />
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

  // ==========================================
  // PRODUCT LINE RENDERING
  // ==========================================

  const renderProductLines = () => {
    const lines = currentDraft.productLines || [];
    const isInvoice = activeDocument.id === "E10";

    return (
      <section className="pre-product-lines">
        <div className="pre-product-lines-heading">
          <div>
            <h4>{isInvoice ? "Invoice Product Lines" : "Product-wise Packing Details"}</h4>
            <p>
              {isInvoice
                ? "Enter quantity, HS code and price separately for each product."
                : "Enter package count, weights and dimensions separately for each product."}
            </p>
          </div>

          <button
            type="button"
            className="pre-add-line-btn"
            onClick={addProductLine}
          >
            <Plus size={15} />
            Add Product
          </button>
        </div>

        {lines.map((line, index) => (
          <div className="pre-product-line-card" key={line.id || index}>
            <div className="pre-product-line-title">
              <strong>Product Line {index + 1}</strong>

              <button
                type="button"
                className="pre-remove-line-btn"
                onClick={() => removeProductLine(index)}
              >
                <Trash2 size={15} />
                Remove
              </button>
            </div>

            <div className="pre-fields-grid">
              <div className="pre-field">
                <label>Product Name / Description *</label>
                <input
                  value={line.productName || ""}
                  onChange={event => updateProductLine(index, "productName", event.target.value)}
                  placeholder="Enter product name"
                />
              </div>

              <div className="pre-field">
                <label>HS Code{isInvoice ? " *" : ""}</label>
                <input
                  required={isInvoice}
                  value={line.hsCode || ""}
                  onChange={event => updateProductLine(index, "hsCode", event.target.value)}
                  placeholder="Enter verified HS code"
                />
              </div>

              <div className="pre-field">
                <label>Quantity *</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={line.quantity || ""}
                  onChange={event => updateProductLine(index, "quantity", event.target.value)}
                />
              </div>

              <div className="pre-field">
                <label>Unit</label>
                <input
                  value={line.unit || ""}
                  onChange={event => updateProductLine(index, "unit", event.target.value)}
                  placeholder="KG / MT / Pieces"
                />
              </div>

              {isInvoice ? (
                <>
                  <div className="pre-field">
                    <label>Unit Price</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={line.unitPrice || ""}
                      onChange={event => updateProductLine(index, "unitPrice", event.target.value)}
                    />
                  </div>

                  <div className="pre-field">
                    <label>Line Total</label>
                    <input value={line.lineTotal || ""} readOnly />
                  </div>
                </>
              ) : (
                <>
                  <div className="pre-field">
                    <label>Number of Packages *</label>
                    <input
                      type="number"
                      min="1"
                      value={line.packageCount || ""}
                      onChange={event => updateProductLine(index, "packageCount", event.target.value)}
                    />
                  </div>

                  <div className="pre-field">
                    <label>Carton Nos. Range</label>
                    <input
                      value={line.cartonRange || ""}
                      onChange={event => updateProductLine(index, "cartonRange", event.target.value)}
                      placeholder="e.g. 1-240"
                    />
                  </div>

                  <div className="pre-field">
                    <label>Pcs per Carton</label>
                    <input
                      type="number"
                      min="0"
                      value={line.pcsPerCarton || ""}
                      onChange={event => updateProductLine(index, "pcsPerCarton", event.target.value)}
                      placeholder="e.g. 50"
                    />
                  </div>

                  <div className="pre-field">
                    <label>Package Type</label>
                    <input
                      value={line.packageType || ""}
                      onChange={event => updateProductLine(index, "packageType", event.target.value)}
                      placeholder="Cartons / Bags / Pallets"
                    />
                  </div>

                  <div className="pre-field">
                    <label>Net Weight *</label>
                    <input
                      required
                      value={line.netWeight || ""}
                      onChange={event => updateProductLine(index, "netWeight", event.target.value)}
                      placeholder="e.g. 950 KG"
                    />
                  </div>

                  <div className="pre-field">
                    <label>Gross Weight *</label>
                    <input
                      required
                      value={line.grossWeight || ""}
                      onChange={event => updateProductLine(index, "grossWeight", event.target.value)}
                      placeholder="e.g. 1000 KG"
                    />
                  </div>

                  <div className="pre-field">
                    <label>Length (cm)</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={line.length || ""}
                      onChange={event => updateProductLine(index, "length", event.target.value)}
                    />
                  </div>

                  <div className="pre-field">
                    <label>Width (cm)</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={line.width || ""}
                      onChange={event => updateProductLine(index, "width", event.target.value)}
                    />
                  </div>

                  <div className="pre-field">
                    <label>Height (cm)</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={line.height || ""}
                      onChange={event => updateProductLine(index, "height", event.target.value)}
                    />
                  </div>

                  <div className="pre-field">
                    <label>Volume (CBM)</label>
                    <input value={line.volume || ""} readOnly />
                  </div>
                </>
              )}
            </div>
          </div>
        ))}

        {isInvoice ? (
          <div className="pre-invoice-total">
            <span>
              FOB {currentDraft.currency || "USD"}{" "}
              {lines.reduce((sum, line) => sum + Number(line.lineTotal || 0), 0).toFixed(2)} ·{" "}
              Freight {Number(currentDraft.freightCharges || 0).toFixed(2)} ·{" "}
              Insurance {Number(currentDraft.insuranceCharges || 0).toFixed(2)}
            </span>
            <strong>
              Total: {currentDraft.currency || "USD"}{" "}
              {(
                lines.reduce((sum, line) => sum + Number(line.lineTotal || 0), 0) +
                Number(currentDraft.freightCharges || 0) +
                Number(currentDraft.insuranceCharges || 0)
              ).toFixed(2)}
            </strong>
          </div>
        ) : (
          <div className="pre-invoice-total">
            <span>Packing Totals</span>
            <strong>
              {lines.reduce((sum, line) => sum + Number(line.packageCount || 0), 0)} pkgs ·{" "}
              Net {lines.reduce((sum, line) => sum + parseNumericValue(line.netWeight), 0).toFixed(2)} ·{" "}
              Gross {lines.reduce((sum, line) => sum + parseNumericValue(line.grossWeight), 0).toFixed(2)} ·{" "}
              {lines.reduce((sum, line) => sum + Number(line.volume || 0), 0).toFixed(3)} CBM
            </strong>
          </div>
        )}
      </section>
    );
  };

  // ==========================================
  // NO SHIPMENT SELECTED
  // ==========================================

  if (!shipment) {
    return (
      <div className="pre-shipment-page">
        <div className="pre-form-card pre-empty-state">
          <AlertCircle size={22} />
          <h3>No export shipment selected</h3>
          <p>Select a shipment before opening Pre-Shipment.</p>
          <button type="button" className="pre-nav-btn" onClick={onBack}>
            Back to Export Overview
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  const currentStatus = activeRecord.status || "Not Started";

  return (
    <div className="pre-shipment-page">
      <header className="pre-shipment-header">
        <div className="pre-header-left">
          <button type="button" className="pre-back-btn" onClick={onBack}>
            <ArrowLeft size={16} />
            Export Overview
          </button>

          <span className="pre-eyebrow">EXPORT DOCUMENTATION / PRE-SHIPMENT</span>
          <h2>Pre-Shipment Documents</h2>

          <p>
            {getShipmentBuyer(shipment) || "Selected shipment"}
            {" · "}
            {shipment.id || shipmentId}
          </p>
        </div>

        <div className="pre-progress-info">
          <strong>{completedCount} of {visibleDocuments.length} completed</strong>
          <div className="pre-progress-track">
            <span
              style={{
                width: `${visibleDocuments.length
                  ? (completedCount / visibleDocuments.length) * 100
                  : 0}%`
              }}
            />
          </div>
        </div>
      </header>

      <div className="pre-layout">
        <aside className="pre-sidebar">
          <div className="pre-sidebar-heading">
            <span>DOCUMENT CHECKLIST</span>
            <strong>{String(visibleDocuments.length).padStart(2, "0")} Documents</strong>
          </div>

          {visibleDocuments.map((doc, index) => {
            const Icon = doc.icon;
            const docRecord = shipment.documents?.[doc.id];
            const docStatus =
              doc.id === "E14"
                ? docRecord?.insuranceStatus || docRecord?.status || "Not Started"
                : docRecord?.status || "Not Started";
            const isComplete =
              docRecord?.status === "Generated" ||
              docRecord?.status === "Confirmed";

            return (
              <button
                type="button"
                key={doc.id}
                className={`pre-document-tab ${safeIndex === index ? "active" : ""}`}
                onClick={() => {
                  setActiveIndex(index);
                  setMessage("");
                }}
              >
                <span className="pre-tab-icon"><Icon size={18} /></span>

                <span className="pre-tab-text">
                  <small>{doc.id}</small>
                  <strong>{doc.name}</strong>
                  <small>{docStatus}</small>
                </span>

                {isComplete && <CheckCircle2 className="pre-tab-check" size={17} />}
              </button>
            );
          })}
        </aside>

        <main className="pre-form-card">
          {activeDocument?.id === "E14" ? (
            <CargoInsurance
              key={shipmentId}
              shipment={shipment}
              shipmentId={shipmentId}
              onUpdateDocument={onUpdateDocument}
              onUpdateShipment={onUpdateShipment}
            />
          ) : (
            <>
          <div className="pre-form-heading">
            <div className="pre-heading-icon">
              {ActiveIcon && <ActiveIcon size={21} />}
            </div>

            <div>
              <span>
                {activeDocument.id} DOCUMENT · {isCreated ? "CREATED BY EXPORTER" : "RECEIVED DOCUMENT"}
              </span>
              <h3>{activeDocument.name}</h3>
              <p>{activeDocument.description}</p>
            </div>

            {(activeDocument.id === "E10" || activeDocument.id === "E11") && (
              <button type="button" className="pre-autofill-btn" onClick={handleAutofill}>
                <RefreshCw size={15} />
                Autofill Details
              </button>
            )}
          </div>

          <div className="pre-status-row">
            <span><Clock size={15} /> Status: <strong>{currentStatus}</strong></span>

            {activeRecord.fileName && (
              <span><FileText size={15} /> {activeRecord.fileName}</span>
            )}
          </div>

          <div className="record-summary-strip">
            <div className="record-summary-title">Already on record</div>
            <div className="record-summary-grid">
              <div><span>Buyer</span><strong>{getShipmentBuyer(shipment) || "—"}</strong></div>
              <div><span>Goods</span><strong>{shipment.product || "—"}</strong></div>
              <div><span>Value</span><strong>{shipment.currency || "USD"} {Number(shipment.value || 0).toLocaleString("en-IN")}</strong></div>
              <div><span>Incoterm</span><strong>{shipment.incoterm ? shipment.incoterm.split(" - ")[0] : "—"}</strong></div>
              <div><span>Payment</span><strong>{shipment.payment || "—"}</strong></div>
              <div><span>Destination</span><strong>{shipment.country || "—"}</strong></div>
              <div><span>Route</span><strong>{shipment.transport || "Sea"}</strong></div>
              <div><span>Invoice No.</span><strong>{shipment.documents?.E10?.data?.invoiceNumber || "—"}</strong></div>
            </div>
          </div>

          {lcBlocked && (
            <div className="pre-message error" style={{ marginBottom: 14 }}>
              <AlertCircle size={17} />
              <span>
                <strong>LC Hold:</strong> Receive, review and confirm the Letter of Credit (E09)
                in Orders &amp; Contracts before dispatching or booking this export.
              </span>
            </div>
          )}

          {advancePending && (
            <div className="pre-workflow-note" style={{ marginBottom: 14 }}>
              <AlertCircle size={17} />
              <span>
                <strong>Advance Order:</strong> Next action is to ask the buyer for the advance
                payment and record it before shipping the goods.
              </span>
            </div>
          )}

          {["E12", "E15"].includes(activeDocument.id) ? (
            (() => {
              const isCooDoc = activeDocument.id === "E15";
              const acceptAttr = isCooDoc
                ? ".pdf,application/pdf"
                : ".pdf,.png,.jpg,.jpeg,application/pdf,image/jpeg,image/png";
              const isPreviewOpen = previewDocId === activeDocument.id;
              const isPdfFile =
                (activeRecord.fileType || "").includes("pdf") ||
                (activeRecord.fileName || "").toLowerCase().endsWith(".pdf");

              return (
                <>
                  <section className="pre-upload-section">
                    <h4><Upload size={17} /> Upload {activeDocument.name}</h4>
                    <p>
                      {isCooDoc
                        ? "Upload the Certificate of Origin PDF received from the Chamber of Commerce or issuing authority (PDF only · Max 3 MB)."
                        : "Upload the Booking Confirmation received from the shipping line or freight forwarder (PDF, JPG or PNG · Max 3 MB)."}
                    </p>

                    {!activeRecord.fileName ? (
                      <label className="pre-save-btn pre-upload-label">
                        <Upload size={16} />
                        {isCooDoc
                          ? "Upload Certificate of Origin (PDF)"
                          : "Upload Booking Confirmation"}
                        <input
                          type="file"
                          accept={acceptAttr}
                          onChange={handleUpload}
                          hidden
                        />
                      </label>
                    ) : (
                      <div className="export-uploaded-item" style={{ marginTop: 12 }}>
                        <div className="export-uploaded-info">
                          <FileCheck size={18} />
                          <div>
                            <strong>{activeRecord.fileName}</strong>
                            <small>
                              Status: {currentStatus === "Confirmed" ? "Confirmed" : "Uploaded"}
                              {activeRecord.fileSize ? ` · ${formatCooFileSize(activeRecord.fileSize)}` : ""}
                              {activeRecord.uploadedAt
                                ? ` · ${new Date(activeRecord.uploadedAt).toLocaleString()}`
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
                            className="pre-nav-btn"
                            onClick={() =>
                              setPreviewDocId(prev =>
                                prev === activeDocument.id ? null : activeDocument.id
                              )
                            }
                            disabled={!activeRecord.fileDataUrl}
                            title={
                              activeRecord.fileDataUrl
                                ? `Preview uploaded ${activeDocument.name}`
                                : "Preview unavailable — please re-upload the file"
                            }
                          >
                            <Eye size={14} />
                            {isPreviewOpen ? "Hide Preview" : "View"}
                          </button>

                          <label className="pre-nav-btn" style={{ cursor: "pointer", margin: 0 }}>
                            <Upload size={14} />
                            Replace
                            <input
                              type="file"
                              accept={acceptAttr}
                              onChange={handleUpload}
                              hidden
                            />
                          </label>

                          <button
                            type="button"
                            className="pre-remove-btn"
                            onClick={() =>
                              handleRemoveUploadedDoc(activeDocument.id, activeDocument.name)
                            }
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      </div>
                    )}

                    {isPreviewOpen && activeRecord.fileDataUrl && (
                      <div className="export-doc-preview">
                        <div className="export-doc-preview-header">
                          <strong>{activeRecord.fileName}</strong>
                          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <a
                              href={activeRecord.fileDataUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="pre-nav-btn"
                              style={{ padding: "5px 10px", fontSize: 12 }}
                            >
                              Open in New Tab
                            </a>
                            <button
                              type="button"
                              className="pre-nav-btn"
                              style={{ padding: "5px 8px" }}
                              onClick={() => setPreviewDocId(null)}
                              aria-label="Close preview"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                        {isPdfFile ? (
                          <iframe
                            src={activeRecord.fileDataUrl}
                            title={`${activeDocument.name} Preview`}
                          />
                        ) : (
                          <img
                            src={activeRecord.fileDataUrl}
                            alt={activeRecord.name}
                          />
                        )}
                      </div>
                    )}
                  </section>

                  {message && (
                    <div className={`pre-message ${messageType === "error" ? "error" : "success"}`}>
                      {messageType === "error"
                        ? <AlertCircle size={17} />
                        : <CheckCircle2 size={17} />}
                      <span>{message}</span>
                    </div>
                  )}
                </>
              );
            })()
          ) : (
            <>
          {!isCreated && currentStatus === "Not Started" && (
            <div className="pre-workflow-note">
              <AlertCircle size={17} />
              Enter the request details here. Contact the relevant external party separately.
              Upload the issued document after receiving it.
            </div>
          )}

          {!isCreated && currentStatus === "Requested" && (
            <div className="pre-workflow-note">
              <Clock size={17} />
              Request details saved. Wait for the external party to issue the document,
              then attach the received file.
            </div>
          )}

          {!isCreated && (currentStatus === "Uploaded" || currentStatus === "Confirmed") && (
            <div className="pre-workflow-note">
              <FileCheck size={17} />
              The received file is attached. Verify the document details before confirming.
            </div>
          )}

          <form
            onSubmit={
              isCreated
                ? handleGenerate
                : currentStatus === "Not Started"
                  ? handleRequest
                  : event => {
                      event.preventDefault();
                      if (validateFields()) {
                        saveDocument(currentStatus);
                        showMessage("Review details saved.");
                      }
                    }
            }
          >
            <div className="pre-fields-grid">
              {activeFields.map(renderField)}
            </div>

            {(activeDocument.id === "E10" || activeDocument.id === "E11") &&
              renderProductLines()}

            {message && (
              <div className={`pre-message ${messageType === "error" ? "error" : "success"}`}>
                {messageType === "error"
                  ? <AlertCircle size={17} />
                  : <CheckCircle2 size={17} />}
                <span>{message}</span>
              </div>
            )}

            <div className="pre-form-actions">
              <span><FileText size={15} /> {activeDocument.id} · {activeDocument.name}</span>

              {isCreated && activeDocument.id === "E10" ? (
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="pre-save-btn"
                    onClick={() => {
                      if (!validateFields()) return;
                      if (saveDocument("Generated", { generatedAt: new Date().toISOString() })) {
                        showMessage("Commercial Invoice saved successfully.");
                      }
                    }}
                  >
                    <Save size={16} />
                    Save
                  </button>

                  <button
                    type="button"
                    className="pre-save-btn"
                    onClick={() => {
                      if (!validateFields()) return;
                      downloadCommercialInvoicePdf(currentDraft, shipment);
                      showMessage("Commercial Invoice PDF downloaded.");
                    }}
                  >
                    <Download size={16} />
                    Download PDF
                  </button>

                  <button
                    type="button"
                    className="pre-save-btn"
                    onClick={() => {
                      if (!validateFields()) return;
                      printCommercialInvoice(currentDraft, shipment);
                    }}
                  >
                    <Printer size={16} />
                    Print
                  </button>
                </div>
              ) : isCreated && activeDocument.id === "E11" ? (
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="pre-save-btn"
                    onClick={() => {
                      if (!validateFields()) return;
                      if (saveDocument("Generated", { generatedAt: new Date().toISOString() })) {
                        showMessage("Packing List saved successfully.");
                      }
                    }}
                  >
                    <Save size={16} />
                    Save
                  </button>

                  <button
                    type="button"
                    className="pre-save-btn"
                    onClick={() => {
                      if (!validateFields()) return;
                      downloadPackingListPdf(currentDraft, shipment);
                      showMessage("Packing List PDF downloaded.");
                    }}
                  >
                    <Download size={16} />
                    Download PDF
                  </button>

                  <button
                    type="button"
                    className="pre-save-btn"
                    onClick={() => {
                      if (!validateFields()) return;
                      printPackingList(currentDraft, shipment);
                    }}
                  >
                    <Printer size={16} />
                    Print
                  </button>
                </div>
              ) : isCreated ? (
                <button type="submit" className="pre-save-btn">
                  <Printer size={16} />
                  Generate & Save as PDF
                </button>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  {currentStatus === "Not Started" ? (
                    <button type="submit" className="pre-save-btn">
                      <Send size={16} />
                      Save Request Details
                    </button>
                  ) : (
                    <>
                      <button type="submit" className="pre-save-btn">
                        <Save size={16} />
                        Save Review Details
                      </button>
                      {currentStatus === "Uploaded" && (
                        <button type="button" className="pre-save-btn" onClick={handleConfirm}>
                          <CheckCircle2 size={16} />
                          Confirm Document
                        </button>
                      )}
                    </>
                  )}

                  {!["E12", "E15"].includes(activeDocument.id) && (
                    <button
                      type="button"
                      className="pre-nav-btn"
                      onClick={() =>
                        setEmailModal({
                          title: `Request ${activeDocument.name} (${activeDocument.id})`,
                          defaultSubject: `Request for ${activeDocument.name} — Shipment ${shipment?.id || ""}`,
                          defaultBody: `Dear Issuing Team,\n\nPlease issue and share the ${activeDocument.name} (${activeDocument.id}) for export shipment ${shipment?.id || ""}.\n\nBuyer: ${getShipmentBuyer(shipment) || "—"}\nProduct: ${shipment?.product || "—"}\nQuantity: ${shipment?.quantity || "—"}\nDestination: ${shipment?.country || "—"}${shipment?.destinationPort ? ` (${shipment.destinationPort})` : ""}\nIncoterm: ${shipment?.incoterm || "—"}\n\nThank you.`,
                          attachments: [
                            shipment?.documents?.E10?.data?.invoiceNumber
                              ? `Commercial Invoice (${shipment.documents.E10.data.invoiceNumber})`
                              : "Commercial Invoice (E10)"
                          ]
                        })
                      }
                    >
                      <Mail size={15} />
                      Request via Email
                    </button>
                  )}
                </div>
              )}
            </div>
          </form>

          {!isCreated && currentStatus !== "Confirmed" && (
            <section className="pre-upload-section">
              <h4><Upload size={17} /> Attach Received Document</h4>
              <p>
                Attach the actual PDF or image received from the shipping company,
                inspection agency, insurance company or issuing authority.
              </p>

              <label className="pre-save-btn pre-upload-label">
                <Upload size={16} />
                {activeRecord.fileName ? "Replace Attached File" : "Choose File"}
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  onChange={handleUpload}
                  hidden
                />
              </label>

              <small className="pre-file-hint">PDF, PNG, JPG or WEBP · Maximum 3 MB</small>
            </section>
          )}

          {!isCreated && currentStatus === "Uploaded" && (
            <section className="pre-confirm-section">
              <h4><CheckCircle2 size={17} /> Review and Confirm</h4>
              <p>Check the uploaded document against the entered details.</p>

              <button type="button" className="pre-save-btn" onClick={handleConfirm}>
                <CheckCircle2 size={16} />
                Confirm Document
              </button>
            </section>
          )}

          {!isCreated && currentStatus === "Confirmed" && (
            <div className="pre-confirmed-note">
              <CheckCircle2 size={17} />
              This received document has been confirmed.
            </div>
          )}
            </>
          )}
            </>
          )}
        </main>
      </div>

      <footer className="pre-footer">
        <button type="button" className="pre-nav-btn" onClick={onPrevious}>
          <ArrowLeft size={16} />
          Previous: Orders & Contracts
        </button>

        <button
          type="button"
          className="pre-nav-btn pre-next-btn"
          onClick={() => {
            if (lcBlocked) {
              showMessage(
                "Receive, review and confirm the Letter of Credit (E09) before proceeding to Customs Clearance.",
                "error"
              );
              return;
            }
            onNext?.();
          }}
        >
          Next: Cargo Insurance
          <ArrowRight size={16} />
        </button>
      </footer>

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
            showMessage(`Email request for ${activeDocument.name} logged.`);
          }}
        />
      )}
    </div>
  );
}
