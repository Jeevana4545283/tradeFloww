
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
  Printer,
  Check,
  RefreshCw,
  Plus,
  Trash2,
  AlertCircle,
  ShieldCheck,
  PackageCheck,
  Mail,
  Download
} from "lucide-react";

import "./Transportation.css";
import EmailComposeModal from "../common/EmailComposeModal";
import {
  downloadShippingInstructionsPdf,
  printShippingInstructions
} from "../../utils/shippingInstructionsPdf";
import {
  COMPANY_STORAGE_KEY,
  PORTS,
  AIRPORTS,
  CURRENCIES,
  CONTAINER_SIZES,
  withCurrentOption,
  todayISO,
  parseNumericValue,
  isSeaTransport,
  isLetterOfCredit,
  isLCConfirmed,
  isLEOGranted,
  isFullPaymentReceived,
  isDestinationDelivery,
  getExpectedOrderTotal,
  getTotalPaidAmount,
  getExpectedCurrency,
  getDocumentData
} from "./exportConstants";

const MAX_FILE_SIZE = 2 * 1024 * 1024;

const getCompanyDetails = () => {
  try {
    return JSON.parse(
      localStorage.getItem(COMPANY_STORAGE_KEY) || "{}"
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

const getTransportMode = shipment =>
  isSeaTransport(shipment) ? "Sea" : "Air";

const createContainer = size => ({
  id: `${Date.now()}-${Math.random()}`,
  containerNumber: "",
  sealNumber: "",
  containerSize: size || "20 FT",
  grossWeight: ""
});

const getTransportDefaults = shipment => {
  const company = {
    ...getCompanyDetails(),
    ...(shipment?.companyDetails || {})
  };

  const invoice = getDocumentData(shipment?.documents?.E10);
  const packing = getDocumentData(shipment?.documents?.E11);
  const booking = getDocumentData(shipment?.documents?.E12);
  const lc = getDocumentData(shipment?.documents?.E09);
  const sb = getDocumentData(shipment?.documents?.E17);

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
      (total, line) => total + parseNumericValue(line.packageCount),
      0
    ) ||
    packing.numberOfPackages ||
    packing.totalPackages ||
    shipment?.numberOfPackages ||
    "";

  const grossWeight =
    packing.productLines?.reduce(
      (total, line) => total + parseNumericValue(line.grossWeight),
      0
    ) ||
    packing.grossWeight ||
    packing.totalGrossWeight ||
    shipment?.grossWeight ||
    "";

  return {
    shipperName: company.companyName || "",
    shipperAddress: getCompanyAddress(company),
    consigneeName: shipment?.buyerName || shipment?.buyer || "",
    notifyParty: shipment?.buyerName || shipment?.buyer || "",
    productDescription,
    numberOfPackages: packages,
    grossWeight,
    shippingCompany: booking.shippingCompany || "",
    bookingNumber: booking.bookingNumber || "",
    vesselName: booking.vesselName || "",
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
    arrivalDate: booking.arrivalDate || "",
    documentCutoff: booking.documentCutoff || "",
    cargoCutoff: booking.cargoCutoff || "",
    containerSize: booking.containerSize || "20 FT",
    containerCount: booking.containerCount || "",
    originAirport: shipment?.originAirport || "",
    destinationAirport: shipment?.destinationAirport || "",
    invoiceNumber: invoice.invoiceNumber || "",
    lcNumber: lc.lcNumber || "",
    shippingBillNumber: sb.shippingBillNumber || "",
    shippingBillDate: sb.shippingBillDate || "",
    blType: "Original, negotiable",
    originalsCount: "3 originals / 3 copies",
    lcClauses: "",
    weighbridgeSlip: "",
    tareWeight: "",
    blReleaseInstruction: "",
    draftApprovalEmail: company.email || "",
    ewayBillNumber: "",
    ewayBillDate: "",
    vehicleNumber: "",
    ewayValidUntil: "",
    ewayPlaceOfDelivery: "",
    ewayTransporterName: "",
    ewayTransportMode: "Road",
    ewayTransportDocNo: "",
    consigneeAddress: invoice.buyerAddress || "",
    notifyPartyAddress: invoice.buyerAddress || "",
    iataCode: "",
    shipperRef: "",
    volumeWeight: "",
    chargeableWeight: "",
    declaredValueCustoms: invoice.invoiceTotal || shipment?.value || "",
    declaredValueCarriage: "NVD (no value declared)",
    dangerousGoods: "No",
    documentsEnclosed: "Commercial invoice (3), packing list (3), Shipping Bill copy"
  };
};

const airDocument = {
  id: "E18",
  name: "Air Waybill (AWB)",
  mode: "Air",
  icon: Plane,
  description:
    "Transport document issued by the airline or air freight forwarder.",

  fields: [
    { name: "shipperName", label: "Shipper Name", required: true },
    { name: "shipperAddress", label: "Shipper Address", type: "textarea" },
    { name: "consigneeName", label: "Consignee Name", required: true },
    { name: "consigneeAddress", label: "Consignee Address", type: "textarea", required: true },
    { name: "notifyParty", label: "Notify Party" },
    { name: "notifyPartyAddress", label: "Notify Party Address", type: "textarea", required: true },
    { name: "shippingCompany", label: "Airline / Freight Forwarder" },
    { name: "originAirport", label: "Airport of Departure", type: "select", options: AIRPORTS, required: true },
    { name: "destinationAirport", label: "Airport of Destination", type: "select", options: AIRPORTS, required: true },
    { name: "productDescription", label: "Description of Goods", type: "textarea", required: true },
    { name: "numberOfPackages", label: "Number of Packages", type: "number", required: true },
    { name: "grossWeight", label: "Gross Weight" },
    { name: "dimensions", label: "Package Dimensions (cm)" },
    { name: "volumeWeight", label: "Volume Weight (kg)", type: "number" },
    { name: "chargeableWeight", label: "Chargeable Weight (kg)", type: "number" },
    { name: "iataCode", label: "Air Freight Agent IATA Code" },
    { name: "shipperRef", label: "Shipper's Ref" },
    { name: "invoiceNumber", label: "Invoice Number (E10)" },
    { name: "shippingBillNumber", label: "Shipping Bill Number (E17)" },
    { name: "declaredValueCustoms", label: "Declared Value for Customs", type: "number" },
    { name: "declaredValueCarriage", label: "Declared Value for Carriage" },
    { name: "dangerousGoods", label: "Dangerous Goods?", type: "select", options: ["No", "Yes"] },
    { name: "documentsEnclosed", label: "Documents Enclosed", type: "textarea" },
    { name: "handlingInstructions", label: "Special Handling Instructions", type: "textarea" },
    { name: "departureDate", label: "Requested Departure Date", type: "date" }
  ],

  reviewFields: [
    { name: "awbNumber", label: "AWB Number", required: true },
    { name: "awbDate", label: "AWB Issue Date", type: "date", required: true },
    { name: "airlineName", label: "Airline Name", required: true },
    { name: "flightNumber", label: "Flight Number" },
    { name: "originAirport", label: "Airport of Departure", type: "select", options: AIRPORTS },
    { name: "destinationAirport", label: "Airport of Destination", type: "select", options: AIRPORTS },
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
      options: CURRENCIES
    }
  ]
};

const seaDocument = {
  id: "E19",
  name: "Ocean Bill of Lading",
  mode: "Sea",
  icon: Ship,
  description:
    "Bill of Lading issued by the shipping line or freight forwarder.",

  fields: [
    { name: "shipperName", label: "Shipper Name", required: true },
    { name: "shipperAddress", label: "Shipper Address", type: "textarea" },
    { name: "consigneeName", label: "Consignee Name", required: true },
    { name: "consigneeAddress", label: "Consignee Address", type: "textarea", required: true },
    { name: "notifyParty", label: "Notify Party" },
    { name: "notifyPartyAddress", label: "Notify Party Address", type: "textarea", required: true },
    { name: "shippingCompany", label: "Shipping Line", required: true },
    { name: "portOfLoading", label: "Port of Loading", type: "select", options: PORTS, required: true },
    { name: "portOfDischarge", label: "Port of Discharge", type: "select", options: PORTS, required: true },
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
    { name: "invoiceNumber", label: "Invoice Number (E10)" },
    { name: "lcNumber", label: "LC Number (E09)" },
    { name: "shippingBillNumber", label: "Shipping Bill Number (E17)" },
    { name: "shippingBillDate", label: "Shipping Bill Date", type: "date" },
    { name: "blType", label: "B/L Type", type: "select", options: ["Original, negotiable", "Express / Sea Waybill", "Telex Release"] },
    { name: "originalsCount", label: "No. of Originals / Copies" },
    { name: "lcClauses", label: "Required B/L Clauses (from LC)", type: "textarea" },
    { name: "weighbridgeSlip", label: "Weighbridge Slip Ref" },
    { name: "tareWeight", label: "Container Tare Weight (kg)", type: "number" },
    { name: "blReleaseInstruction", label: "B/L Release Instruction" },
    { name: "ewayBillNumber", label: "E-way Bill Number (2-03)" },
    { name: "ewayBillDate", label: "E-way Bill Date", type: "date" },
    { name: "ewayValidUntil", label: "E-way Bill Valid Until", type: "date" },
    { name: "ewayPlaceOfDelivery", label: "Place of Delivery (PIN Code)" },
    { name: "ewayTransporterName", label: "Transporter Name" },
    { name: "vehicleNumber", label: "Truck / Vehicle Number" },
    { name: "ewayTransportMode", label: "Mode of Transport", type: "select", options: ["Road", "Rail", "Air", "Ship"] },
    { name: "ewayTransportDocNo", label: "Transport Document No." },
    { name: "draftApprovalEmail", label: "Draft B/L Approval Email", type: "email" },
    { name: "specialInstructions", label: "Special Shipping Instructions", type: "textarea" },
    { name: "departureDate", label: "Requested Departure Date", type: "date" }
  ],

  reviewFields: [
    { name: "blNumber", label: "Bill of Lading Number", required: true },
    { name: "blDate", label: "B/L Issue Date", type: "date", required: true },
    { name: "shippingCompany", label: "Shipping Line", required: true },
    { name: "bookingNumber", label: "Booking Number" },
    { name: "vesselName", label: "Vessel Name" },
    { name: "voyageNumber", label: "Voyage Number" },
    { name: "portOfLoading", label: "Port of Loading", type: "select", options: PORTS },
    { name: "portOfDischarge", label: "Port of Discharge", type: "select", options: PORTS },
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

export default function Transportation({
  shipment,
  onUpdateShipment,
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

  const savedDocument = shipment?.documents?.[documentId] || {};
  const status = savedDocument.status || "Pending";

  const bookingRecord = shipment?.documents?.E12 || {};
  const bookingData = getDocumentData(bookingRecord);

  const customsRecord = shipment?.documents?.E17 || {};
  const customsData = getDocumentData(customsRecord);

  const leoStatus =
    customsRecord.leoStatus ||
    customsData.leoStatus ||
    customsData.formData?.leoStatus ||
    "Pending";

  const leoGranted = isLEOGranted(shipment);
  const leoDate = customsData.leoDate || "";

  const [showDocument, setShowDocument] = useState(false);
  const [activeTab, setActiveTab] = useState("instructions");
  const [instructionData, setInstructionData] = useState({});
  const [reviewData, setReviewData] = useState({});
  const [containers, setContainers] = useState([]);
  const [attachment, setAttachment] = useState(null);
  const [savedMessage, setSavedMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [emailModal, setEmailModal] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    forwarder: "",
    rate: "",
    currency: shipment?.currency || "USD",
    transitDays: "",
    validUntil: "",
    remarks: ""
  });

  const freightQuotes = Array.isArray(shipment?.freightQuotes)
    ? shipment.freightQuotes
    : [];

  const lowestQuoteId = freightQuotes.reduce((best, q) => {
    const rate = Number(q.rate);
    if (!Number.isFinite(rate) || rate <= 0) return best;
    if (!best) return q.id;
    const bestRate = Number(
      freightQuotes.find(item => item.id === best)?.rate || Infinity
    );
    return rate < bestRate ? q.id : best;
  }, null);

  const handleAddQuote = () => {
    if (!quoteForm.forwarder.trim() || !Number(quoteForm.rate)) {
      showMessage("Enter forwarder name and freight rate to add a quote.", "error");
      return;
    }
    const newQuote = {
      ...quoteForm,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      selected: false
    };
    onUpdateShipment?.({
      freightQuotes: [...freightQuotes, newQuote]
    });
    setQuoteForm({
      forwarder: "",
      rate: "",
      currency: shipment?.currency || "USD",
      transitDays: "",
      validUntil: "",
      remarks: ""
    });
    showMessage("Freight forwarder quotation added.");
  };

  const handleSelectQuote = quoteId => {
    onUpdateShipment?.({
      freightQuotes: freightQuotes.map(q => ({
        ...q,
        selected: q.id === quoteId
      }))
    });
    showMessage("Selected freight forwarder quote saved.");
  };

  const handleRemoveQuote = quoteId => {
    onUpdateShipment?.({
      freightQuotes: freightQuotes.filter(q => q.id !== quoteId)
    });
  };

  const expectedOrderTotal = getExpectedOrderTotal(shipment);
  const totalPaid = getTotalPaidAmount(shipment);
  const orderCurrency = getExpectedCurrency(shipment);
  const paymentReceived = isFullPaymentReceived(shipment);

  const isLC = isLetterOfCredit(shipment);
  const lcBlocked = isLC && !isLCConfirmed(shipment);
  const destDelivery = isDestinationDelivery(shipment);

  const vgmCompleted =
    Boolean(instructionData.vgmVerified) &&
    Number(instructionData.vgmWeight) > 0 &&
    Boolean(String(instructionData.vgmMethod || "").trim());

  const loadingAtCFS = instructionData.loadingLocation === "CFS";

  const cfsLoadingReady = !loadingAtCFS || leoGranted;
  const portEntryReady = !lcBlocked && leoGranted && vgmCompleted;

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
        : isSea
          ? [createContainer(bookingSize)]
          : [];

    setInstructionData({
      ...defaults,
      loadingLocation: "Factory",
      loadingDate: "",
      cfsName: "",
      vgmWeight: "",
      vgmMethod: "",
      vgmDate: "",
      vgmVerified: false,
      gateInDate: "",
      ...(saved.instructionData || {})
    });

    setReviewData({
      originalBLReleaseStatus: isLC ? "Submitted to Bank" : "Hold",
      ...(saved.reviewData || {})
    });

    setContainers(initialContainers);
    setAttachment(saved.attachment || null);
    setShowDocument(false);
    setActiveTab("instructions");
    setSavedMessage("");
  }, [shipment?.id, documentId]);

  const showMessage = (message, type = "success") => {
    setSavedMessage(message);
    setMessageType(type);
  };

  const updateDocument = data => {
    if (!onUpdateDocument) {
      showMessage("Shipment connection is missing. Unable to save.", "error");
      return false;
    }

    onUpdateDocument(documentId, data);
    return true;
  };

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

  const handleAutofill = () => {
    const defaults = getTransportDefaults(shipment);

    setInstructionData(previous => ({
      ...previous,
      ...defaults
    }));

    if (isSea && Number(defaults.containerCount) > 0) {
      setContainers(previous => {
        const hasEnteredData = previous.some(container =>
          container.containerNumber ||
          container.sealNumber ||
          container.grossWeight
        );

        if (hasEnteredData) return previous;

        return Array.from(
          { length: Math.min(Number(defaults.containerCount), 50) },
          () => createContainer(defaults.containerSize || "20 FT")
        );
      });
    }

    showMessage("Company, shipment and booking details refreshed.");
  };

  const handleAttachment = event => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png"
    ];

    if (!allowedTypes.includes(file.type)) {
      showMessage("Upload only PDF, JPG or PNG files.", "error");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      showMessage("File size must be 2 MB or less for this prototype.", "error");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setAttachment({
        name: file.name,
        size: file.size,
        type: file.type,
        dataUrl: reader.result
      });
      setSavedMessage("File attached. Save the review details to keep it.");
    };

    reader.onerror = () => {
      showMessage("Unable to read this file. Please try again.", "error");
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const validateInstructionFields = () => {
    const requiredFields = activeDocument.fields.filter(field => field.required);

    const missingField = requiredFields.find(field =>
      !String(instructionData[field.name] ?? "").trim()
    );

    if (missingField) {
      showMessage(`Please enter ${missingField.label}.`, "error");
      return false;
    }

    if (isSea) {
      const expectedCount = Number(bookingData.containerCount || 0);

      if (expectedCount > 0 && containers.length !== expectedCount) {
        showMessage(
          `Booking confirmation has ${expectedCount} container(s). Please enter exactly ${expectedCount} container row(s).`,
          "error"
        );
        return false;
      }

      const invalidContainer = containers.some(container =>
        !String(container.containerNumber || "").trim() ||
        !String(container.sealNumber || "").trim() ||
        !String(container.containerSize || "").trim() ||
        !container.grossWeight ||
        Number(container.grossWeight) <= 0
      );

      if (invalidContainer) {
        showMessage(
          "Enter container number, seal number, size and valid gross weight for every container.",
          "error"
        );
        return false;
      }

      const containerNumbers = containers.map(c =>
        String(c.containerNumber || "").trim().toUpperCase()
      );
      if (new Set(containerNumbers).size !== containerNumbers.length) {
        showMessage("Container numbers must be unique across rows.", "error");
        return false;
      }

      const sealNumbers = containers.map(c =>
        String(c.sealNumber || "").trim().toUpperCase()
      );
      if (new Set(sealNumbers).size !== sealNumbers.length) {
        showMessage("Seal numbers must be unique across rows.", "error");
        return false;
      }
    }

    return true;
  };

  const handleSaveInstructions = event => {
    event.preventDefault();

    if (lcBlocked) {
      showMessage(
        "Receive, review and confirm the Letter of Credit (E09) before preparing Shipping Instructions or loading goods.",
        "error"
      );
      return;
    }

    if (!validateInstructionFields()) return;

    if (isSea && loadingAtCFS && !leoGranted) {
      showMessage(
        "CFS loading cannot proceed until Customs LEO is granted.",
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
      instructionStatus: "Prepared",
      instructionsPreparedAt: new Date().toISOString()
    });

    if (success) {
      showMessage(
        "Shipping Instructions saved. Use Print / Save as PDF, then share them with the carrier manually."
      );
    }
  };

  const handleDownloadInstructionsPdf = () => {
    if (lcBlocked) {
      showMessage(
        "Receive, review and confirm the Letter of Credit (E09) before downloading Shipping Instructions.",
        "error"
      );
      return;
    }

    if (!validateInstructionFields()) return;

    if (isSea && loadingAtCFS && !leoGranted) {
      showMessage(
        "CFS loading instructions cannot proceed until LEO is granted.",
        "error"
      );
      return;
    }

    downloadShippingInstructionsPdf(instructionData, containers, shipment, isSea);
    showMessage("Shipping Instructions PDF downloaded.");
  };

  const handlePrintInstructions = () => {
    if (lcBlocked) {
      showMessage(
        "Receive, review and confirm the Letter of Credit (E09) before printing Shipping Instructions.",
        "error"
      );
      return;
    }

    if (!validateInstructionFields()) return;

    if (isSea && loadingAtCFS && !leoGranted) {
      showMessage(
        "CFS loading instructions cannot proceed until LEO is granted.",
        "error"
      );
      return;
    }

    printShippingInstructions(instructionData, containers, shipment, isSea);
  };

  const handleSaveReview = event => {
    event.preventDefault();

    if (!attachment?.dataUrl) {
      showMessage(
        `Please upload the issued ${activeDocument.name} file.`,
        "error"
      );
      return;
    }

    const requiredFields = activeDocument.reviewFields.filter(field => field.required);

    const missingField = requiredFields.find(field =>
      !String(reviewData[field.name] ?? "").trim()
    );

    if (missingField) {
      showMessage(`Please enter ${missingField.label}.`, "error");
      return;
    }

    const issueDate = isSea ? reviewData.blDate : reviewData.awbDate;
    const today = todayISO();

    if (issueDate && issueDate > today) {
      showMessage("Document issue date cannot be in the future.", "error");
      return;
    }

    if (
      reviewData.departureDate &&
      reviewData.arrivalDate &&
      reviewData.arrivalDate < reviewData.departureDate
    ) {
      showMessage("Expected arrival date cannot be earlier than departure date.", "error");
      return;
    }

    if (
      reviewData.departureDate &&
      leoDate &&
      reviewData.departureDate < leoDate
    ) {
      showMessage("Departure date cannot be earlier than the Customs LEO date.", "error");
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
      showMessage("Received transport document details saved. Review before confirmation.");
    }
  };

  const handleConfirm = () => {
    if (lcBlocked) {
      showMessage(
        "Receive, review and confirm the Letter of Credit (E09) before confirming the transport document.",
        "error"
      );
      return;
    }

    if (!leoGranted) {
      showMessage(
        "Customs LEO must be Granted (E17 confirmed) before confirming the transport document.",
        "error"
      );
      return;
    }

    if (isSea && !vgmCompleted) {
      showMessage(
        "Verified Gross Mass (VGM) must be completed on Shipping Instructions before confirming the Bill of Lading.",
        "error"
      );
      return;
    }

    if (!attachment?.dataUrl) {
      showMessage("Please upload the issued transport document first.", "error");
      return;
    }

    const requiredFields = activeDocument.reviewFields.filter(field => field.required);
    const missingField = requiredFields.find(field =>
      !String(reviewData[field.name] ?? "").trim()
    );

    if (missingField) {
      showMessage(`Please enter ${missingField.label}.`, "error");
      return;
    }

    const issueDate = isSea ? reviewData.blDate : reviewData.awbDate;
    const today = todayISO();

    if (issueDate && issueDate > today) {
      showMessage("Document issue date cannot be in the future.", "error");
      return;
    }

    if (
      reviewData.departureDate &&
      reviewData.arrivalDate &&
      reviewData.arrivalDate < reviewData.departureDate
    ) {
      showMessage("Expected arrival date cannot be earlier than departure date.", "error");
      return;
    }

    if (
      reviewData.departureDate &&
      leoDate &&
      reviewData.departureDate < leoDate
    ) {
      showMessage("Departure date cannot be earlier than the Customs LEO date.", "error");
      return;
    }

    if (isSea && !isLC && reviewData.originalBLReleaseStatus === "Released") {
      if (!paymentReceived) {
        showMessage(
          `Original Bill of Lading must remain on hold until full payment is recorded (${orderCurrency} ${totalPaid.toFixed(2)} / ${orderCurrency} ${expectedOrderTotal.toFixed(2)}).`,
          "error"
        );
        return;
      }

      if (!reviewData.originalBLReleaseDate) {
        showMessage("Enter the original B/L release date.", "error");
        return;
      }

      if (reviewData.originalBLReleaseDate > today) {
        showMessage("B/L release date cannot be in the future.", "error");
        return;
      }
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
      showMessage(`${activeDocument.name} confirmed successfully.`);
      onNext?.();
    }
  };

  const renderFields = (fields, values, changeHandler) =>
    fields.map(field => {
      const fieldId = `${documentId}-${field.name}-${activeTab}`;

      const commonProps = {
        id: fieldId,
        name: field.name,
        required: Boolean(field.required),
        value: values[field.name] ?? "",
        placeholder: `Enter ${field.label.toLowerCase()}`,
        onChange: event => changeHandler(field.name, event.target.value)
      };

      return (
        <div className="transport-field" key={field.name}>
          <label htmlFor={fieldId}>
            {field.label}
            {field.required && <span className="transport-required"> *</span>}
          </label>

          {field.type === "textarea" ? (
            <textarea {...commonProps} rows={3} />
          ) : field.type === "select" ? (
            <select {...commonProps}>
              <option value="">Select {field.label}</option>
              {withCurrentOption(field.options, values[field.name]).map(option => (
                <option value={option} key={option}>{option}</option>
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

  const renderBookingInformation = () => (
    <div className="transport-instruction-note">
      <Ship size={18} />
      <div>
        <strong>E12 Booking Confirmation Details</strong>
        <p>
          These details are loaded from the booking confirmation recorded in Pre-Shipment.
          Update E12 if the carrier changes the booking.
        </p>

        <div className="transport-booking-summary">
          <p><strong>Booking Number:</strong> {bookingData.bookingNumber || "Not available"}</p>
          <p><strong>Shipping Line:</strong> {bookingData.shippingCompany || "Not available"}</p>
          <p><strong>Vessel:</strong> {bookingData.vesselName || "Not available"}</p>
          <p><strong>Document Cut-off:</strong> {bookingData.documentCutoff || "Not available"}</p>
          <p><strong>Cargo Cut-off:</strong> {bookingData.cargoCutoff || "Not available"}</p>
          <p><strong>Booked Containers:</strong> {bookingData.containerCount || "Not specified"}</p>
        </div>
      </div>
    </div>
  );

  const renderContainers = () => (
    <div className="transport-container-section">
      <div className="transport-container-heading">
        <div>
          <h4>Container Details</h4>
          <p>
            Record each container separately. Booking count:{" "}
            {bookingData.containerCount || "Not specified"}.
          </p>
        </div>

        <button type="button" className="transport-add-container-btn" onClick={addContainer}>
          <Plus size={15} /> Add Container
        </button>
      </div>

      {containers.map((container, index) => (
        <div className="transport-container-card" key={container.id}>
          <div className="transport-container-card-heading">
            <strong>Container {index + 1}</strong>

            {containers.length > 1 && (
              <button
                type="button"
                className="transport-remove-container-btn"
                onClick={() => removeContainer(container.id)}
              >
                <Trash2 size={15} /> Remove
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
                  handleContainerChange(container.id, "containerNumber", event.target.value)
                }
              />
            </div>

            <div className="transport-field">
              <label>Seal Number *</label>
              <input
                value={container.sealNumber}
                placeholder="Enter seal number"
                onChange={event =>
                  handleContainerChange(container.id, "sealNumber", event.target.value)
                }
              />
            </div>

            <div className="transport-field">
              <label>Container Size *</label>
              <select
                value={container.containerSize}
                onChange={event =>
                  handleContainerChange(container.id, "containerSize", event.target.value)
                }
              >
                {CONTAINER_SIZES.map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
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
                  handleContainerChange(container.id, "grossWeight", event.target.value)
                }
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  const renderLoadingAndVgm = () => (
    <>
      <div className="transport-container-section">
        <div className="transport-container-heading">
          <div>
            <h4>Loading Location</h4>
            <p>
              Choose where the cargo is loaded. CFS loading must wait for Customs LEO.
            </p>
          </div>
        </div>

        <div className="transport-fields-grid">
          <div className="transport-field">
            <label>Loading Location *</label>
            <select
              value={instructionData.loadingLocation || "Factory"}
              onChange={event =>
                handleInstructionChange("loadingLocation", event.target.value)
              }
            >
              <option value="Factory">Factory Loading</option>
              <option value="CFS">CFS Loading</option>
            </select>
          </div>

          <div className="transport-field">
            <label>Loading Date</label>
            <input
              type="date"
              max={todayISO()}
              value={instructionData.loadingDate || ""}
              onChange={event =>
                handleInstructionChange("loadingDate", event.target.value)
              }
            />
          </div>

          {loadingAtCFS && (
            <div className="transport-field">
              <label>CFS Name / Location</label>
              <input
                value={instructionData.cfsName || ""}
                placeholder="Enter freight station name"
                onChange={event =>
                  handleInstructionChange("cfsName", event.target.value)
                }
              />
            </div>
          )}

          <div className="transport-field">
            <label>Port Gate-In Date</label>
            <input
              type="date"
              max={todayISO()}
              disabled={!portEntryReady}
              value={instructionData.gateInDate || ""}
              onChange={event =>
                handleInstructionChange("gateInDate", event.target.value)
              }
            />
          </div>
        </div>

        {loadingAtCFS && !leoGranted && (
          <div className="transport-warning">
            <AlertCircle size={17} />
            CFS loading is blocked until the Customs LEO is granted.
          </div>
        )}
      </div>

      <div className="transport-container-section">
        <div className="transport-container-heading">
          <div>
            <h4>Verified Gross Mass (VGM)</h4>
            <p>VGM verification is required before sea cargo port entry.</p>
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
                handleInstructionChange("vgmWeight", event.target.value)
              }
            />
          </div>

          <div className="transport-field">
            <label>VGM Method *</label>
            <select
              value={instructionData.vgmMethod || ""}
              onChange={event =>
                handleInstructionChange("vgmMethod", event.target.value)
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

          <div className="transport-field">
            <label>VGM Submission Date</label>
            <input
              type="date"
              max={todayISO()}
              value={instructionData.vgmDate || ""}
              onChange={event =>
                handleInstructionChange("vgmDate", event.target.value)
              }
            />
          </div>
        </div>

        <label className="transport-vgm-check">
          <input
            type="checkbox"
            checked={Boolean(instructionData.vgmVerified)}
            onChange={event =>
              handleInstructionChange("vgmVerified", event.target.checked)
            }
          />
          I confirm that the VGM details have been verified.
        </label>
      </div>
    </>
  );

  const renderReadiness = () => (
    <div className="transport-container-section">
      <div className="transport-container-heading">
        <div>
          <h4><ShieldCheck size={18} /> Customs & Port Entry Readiness</h4>
          <p>Readiness depends on confirmed LEO and verified VGM.</p>
        </div>
      </div>

      <div className="transport-readiness-list">
        <div className="transport-readiness-item">
          {leoGranted ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <div>
            <strong>Customs LEO</strong>
            <p>
              {leoGranted
                ? "LEO Granted — Shipping Bill is confirmed."
                : `Not ready. E17 status: ${customsRecord.status || "Not Started"}; LEO: ${leoStatus}.`}
            </p>
          </div>
        </div>

        <div className="transport-readiness-item">
          {vgmCompleted ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <div>
            <strong>VGM Verification</strong>
            <p>
              {vgmCompleted
                ? `VGM verified: ${instructionData.vgmWeight}`
                : "Enter VGM weight, method and verification."}
            </p>
          </div>
        </div>

        <div className="transport-readiness-item">
          {cfsLoadingReady ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <div>
            <strong>Cargo Loading Readiness</strong>
            <p>
              {cfsLoadingReady
                ? loadingAtCFS
                  ? "CFS loading can proceed because LEO is granted."
                  : "Factory loading selected."
                : "CFS loading is waiting for Customs LEO."}
            </p>
          </div>
        </div>

        <div className="transport-readiness-item">
          {portEntryReady ? <PackageCheck size={18} /> : <AlertCircle size={18} />}
          <div>
            <strong>Port Entry Readiness</strong>
            <p>
              {portEntryReady
                ? "LEO and VGM requirements are complete."
                : "Port entry is blocked until both LEO and VGM are complete."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderOriginalBLRelease = () => {
    if (isLC) {
      return (
        <div className="transport-container-section">
          <div className="transport-container-heading">
            <div>
              <h4>Original Bill of Lading — Letter of Credit</h4>
              <p>
                Under a Letter of Credit, original Bills of Lading are submitted
                to the bank, not released directly to the carrier or buyer.
              </p>
            </div>
          </div>

          <div className="transport-payment-status waiting">
            <ShieldCheck size={17} />
            Original B/L release to carrier is disabled for LC exports. Present
            originals through the bank under LC terms.
          </div>
        </div>
      );
    }

    return (
      <div className="transport-container-section">
        <div className="transport-container-heading">
          <div>
            <h4>Original Bill of Lading Release</h4>
            <p>
              Keep the original B/L on hold until full payment is recorded.
            </p>
          </div>
        </div>

        <div className="transport-fields-grid">
          <div className="transport-field">
            <label>Original B/L Status</label>
            <select
              value={reviewData.originalBLReleaseStatus || "Hold"}
              onChange={event =>
                handleReviewChange("originalBLReleaseStatus", event.target.value)
              }
            >
              <option value="Hold">Hold — Do not release</option>
              <option value="Released" disabled={!paymentReceived}>
                Released
              </option>
            </select>
          </div>

          {reviewData.originalBLReleaseStatus === "Released" && (
            <div className="transport-field">
              <label>Original B/L Release Date *</label>
              <input
                type="date"
                max={todayISO()}
                value={reviewData.originalBLReleaseDate || ""}
                onChange={event =>
                  handleReviewChange("originalBLReleaseDate", event.target.value)
                }
              />
            </div>
          )}
        </div>

        <div className={`transport-payment-status ${paymentReceived ? "ready" : "waiting"}`}>
          {paymentReceived ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
          {paymentReceived
            ? `Full payment recorded (${orderCurrency} ${totalPaid.toFixed(2)} / ${orderCurrency} ${expectedOrderTotal.toFixed(2)}).`
            : `Full payment not yet recorded (${orderCurrency} ${totalPaid.toFixed(2)} / ${orderCurrency} ${expectedOrderTotal.toFixed(2)}). Original B/L must remain on hold.`}
        </div>
      </div>
    );
  };

  const renderDestinationDelivery = () => {
    if (!destDelivery) return null;

    return (
      <div className="transport-container-section">
        <div className="transport-container-heading">
          <div>
            <h4>Destination Delivery / Arrival Notice (DAP / DPU / DDP)</h4>
            <p>
              Shown only because this shipment uses a destination delivery Incoterm.
            </p>
          </div>
        </div>

        <div className="transport-fields-grid">
          <div className="transport-field">
            <label>Arrival Notice Reference</label>
            <input
              value={reviewData.arrivalNoticeRef || ""}
              placeholder="Enter arrival notice number"
              onChange={event =>
                handleReviewChange("arrivalNoticeRef", event.target.value)
              }
            />
          </div>
          <div className="transport-field">
            <label>Arrival Notice Date</label>
            <input
              type="date"
              max={todayISO()}
              value={reviewData.arrivalNoticeDate || ""}
              onChange={event =>
                handleReviewChange("arrivalNoticeDate", event.target.value)
              }
            />
          </div>
        </div>
      </div>
    );
  };

  const renderPrintDocument = () => (
    <div className="transport-print-document">
      <h1>SHIPPING INSTRUCTIONS</h1>
      <p className="print-subtitle">TradeFlow Export Documentation</p>
      <hr />

      <h3>Shipment Information</h3>
      <table>
        <tbody>
          <tr><td>Shipment ID</td><td>{shipment?.shipmentId || shipment?.id || "—"}</td></tr>
          <tr><td>Transport Mode</td><td>{activeDocument.mode}</td></tr>
          <tr><td>Booking Number</td><td>{instructionData.bookingNumber || "—"}</td></tr>
          <tr><td>Shipping Line / Airline</td><td>{instructionData.shippingCompany || "—"}</td></tr>
        </tbody>
      </table>

      <h3>Parties</h3>
      <table>
        <tbody>
          <tr><td>Shipper</td><td>{instructionData.shipperName || "—"}</td></tr>
          <tr><td>Shipper Address</td><td>{instructionData.shipperAddress || "—"}</td></tr>
          <tr><td>Consignee</td><td>{instructionData.consigneeName || "—"}</td></tr>
          <tr><td>Notify Party</td><td>{instructionData.notifyParty || "—"}</td></tr>
        </tbody>
      </table>

      <h3>Cargo & Route</h3>
      <table>
        <tbody>
          <tr><td>Description of Goods</td><td>{instructionData.productDescription || "—"}</td></tr>
          <tr><td>Packages</td><td>{instructionData.numberOfPackages || "—"}</td></tr>
          <tr><td>Gross Weight</td><td>{instructionData.grossWeight || "—"}</td></tr>
          <tr><td>Port / Airport of Loading</td><td>{instructionData.portOfLoading || instructionData.originAirport || "—"}</td></tr>
          <tr><td>Port / Airport of Discharge</td><td>{instructionData.portOfDischarge || instructionData.destinationAirport || "—"}</td></tr>
          <tr><td>Departure Date</td><td>{instructionData.departureDate || "—"}</td></tr>
          <tr><td>Arrival Date</td><td>{instructionData.arrivalDate || "—"}</td></tr>
          <tr><td>Special Instructions</td><td>{instructionData.specialInstructions || instructionData.handlingInstructions || "—"}</td></tr>
        </tbody>
      </table>

      {isSea && (
        <>
          <h3>Container Details</h3>
          <table>
            <thead>
              <tr>
                <th>Container No.</th>
                <th>Seal No.</th>
                <th>Size</th>
                <th>Gross Weight</th>
              </tr>
            </thead>
            <tbody>
              {containers.map(container => (
                <tr key={container.id}>
                  <td>{container.containerNumber || "—"}</td>
                  <td>{container.sealNumber || "—"}</td>
                  <td>{container.containerSize || "—"}</td>
                  <td>{container.grossWeight || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Loading Location: {instructionData.loadingLocation || "Factory"}</p>
          <p>VGM Weight: {instructionData.vgmWeight || "—"}</p>
          <p>VGM Method: {instructionData.vgmMethod || "—"}</p>
        </>
      )}

      <div className="print-signature">
        <p>Prepared by: {instructionData.shipperName || "Exporter"}</p>
        <p>Authorised Signatory: __________________________</p>
        <p>Date: __________________________</p>
      </div>

      <p className="print-footer">
        This Shipping Instruction is prepared by the exporter for sharing with the carrier.
        It is not an AWB or Bill of Lading.
      </p>
    </div>
  );

  return (
    <div className="transport-page">
      {renderPrintDocument()}

      {!showDocument ? (
        <>
          <div className="transport-header">
            <div>
              <button type="button" className="transport-back-btn" onClick={onBack}>
                <ArrowLeft size={16} /> Export Overview
              </button>

              <span className="transport-eyebrow">
                EXPORT DOCUMENTATION / TRANSPORTATION
              </span>

              <h2>{isSea ? "Sea Shipment" : "Air Shipment"}</h2>
              <p>Manage shipping instructions and the received transport document.</p>
            </div>
          </div>

          <div className="shipment-overview-card">
            <div className="shipment-overview-heading">
              <div className="transport-heading-icon"><ActiveIcon size={22} /></div>
              <div>
                <span>TRANSPORTATION / {activeDocument.mode.toUpperCase()}</span>
                <h3>{activeDocument.name}</h3>
                <p>{activeDocument.description}</p>
              </div>
            </div>

            {lcBlocked && (
              <div className="transport-warning" style={{ marginBottom: 16 }}>
                <AlertCircle size={17} />
                LC Hold: Receive, review and confirm the Letter of Credit (E09) before
                loading cargo or proceeding with shipment dispatch.
              </div>
            )}

            <div className="shipment-details-grid">
              <div><span>Shipment ID</span><strong>{shipment?.shipmentId || shipment?.id || "—"}</strong></div>
              <div><span>Transport Mode</span><strong>{activeDocument.mode}</strong></div>
              <div><span>Buyer</span><strong>{shipment?.buyerName || shipment?.buyer || "—"}</strong></div>
              <div><span>Product</span><strong>{shipment?.product || "—"}</strong></div>
              <div><span>Quantity</span><strong>{shipment?.quantity || "—"}</strong></div>
              <div><span>Transport Document Status</span><strong>{status}</strong></div>
            </div>

            {isSea && (
              <div className="shipment-document-section">
                <div>
                  <span className="transport-eyebrow">CUSTOMS & PORT ENTRY</span>
                  <h3>{portEntryReady ? "Port Entry Ready" : "Port Entry Pending"}</h3>
                  <p>
                    LEO: {leoGranted ? "Granted" : "Pending"} · VGM: {vgmCompleted ? "Verified" : "Pending"}
                  </p>
                </div>
              </div>
            )}

            <div className="shipment-document-section">
              <div>
                <span className="transport-eyebrow">{documentId} TRANSPORT DOCUMENT</span>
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
                Open Transportation <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <div className="transport-footer">
            <button type="button" className="transport-nav-btn" onClick={onPrevious}>
              <ArrowLeft size={16} /> Previous: Customs Clearance
            </button>
            <button
              type="button"
              className="transport-nav-btn transport-next-btn"
              onClick={() => {
                if (status !== "Confirmed") {
                  showMessage(
                    `Confirm the ${activeDocument.name} (${documentId}) before proceeding to Payment & Closing.`,
                    "error"
                  );
                  return;
                }
                onNext?.();
              }}
            >
              Next: Payment & Closing <ArrowRight size={16} />
            </button>
          </div>
          <div className="tf-comm-panel">
            <h4>Freight Forwarder Quotations & Communication</h4>
            <p>
              Request quotes, compare forwarder rates side-by-side, select the best option, and send shipping instructions.
            </p>
            <div className="tf-comm-actions" style={{ marginBottom: 12 }}>
              <button
                type="button"
                className="transport-nav-btn"
                onClick={() =>
                  setEmailModal({
                    title: "Request Freight Forwarder Quotation",
                    defaultSubject: `Freight Quotation Request (${transportMode}) — ${shipment?.id || ""}`,
                    defaultBody: `Dear Freight Team,\n\nPlease share your best ${transportMode} freight quotation for export shipment ${shipment?.id || ""}.\n\nProduct: ${shipment?.product || "—"}\nQuantity: ${shipment?.quantity || "—"}\nDestination: ${shipment?.country || "—"}${shipment?.destinationPort ? ` (${shipment.destinationPort})` : ""}\nIncoterm: ${shipment?.incoterm || "—"}\n\nThank you.`,
                    attachments: ["Packing List (E11)"]
                  })
                }
              >
                <Mail size={15} /> Request Quote via Email
              </button>

              <button
                type="button"
                className="transport-save-btn"
                onClick={() =>
                  setEmailModal({
                    title: "Send Shipping Instructions",
                    defaultSubject: `Shipping Instructions — ${shipment?.id || ""}`,
                    defaultBody: `Dear Freight Forwarder,\n\nPlease find the shipping instructions and booking references for export shipment ${shipment?.id || ""}.\n\nBuyer: ${shipment?.buyer || "—"}\nDestination: ${shipment?.destinationPort || shipment?.country || "—"}\nMode: ${transportMode}\n\nThank you.`,
                    attachments: [
                      "Shipping Instructions",
                      "Commercial Invoice (E10)",
                      "Packing List (E11)",
                      "Shipping Bill (E17)"
                    ]
                  })
                }
              >
                <Mail size={15} /> Send Shipping Instructions
              </button>
            </div>

            <div className="tf-invoice-table-wrap" style={{ marginBottom: 10 }}>
              <table className="tf-invoice-table" style={{ minWidth: 660 }}>
                <thead>
                  <tr>
                    <th>Forwarder Name</th>
                    <th>Rate</th>
                    <th>Currency</th>
                    <th>Transit Days</th>
                    <th>Valid Until</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <input
                        placeholder="Forwarder name"
                        value={quoteForm.forwarder}
                        onChange={e => setQuoteForm(p => ({ ...p, forwarder: e.target.value }))}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={quoteForm.rate}
                        onChange={e => setQuoteForm(p => ({ ...p, rate: e.target.value }))}
                      />
                    </td>
                    <td>
                      <select
                        value={quoteForm.currency}
                        onChange={e => setQuoteForm(p => ({ ...p, currency: e.target.value }))}
                      >
                        {CURRENCIES.map(c => <option key={c}>{c}</option>)}
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        placeholder="Days"
                        value={quoteForm.transitDays}
                        onChange={e => setQuoteForm(p => ({ ...p, transitDays: e.target.value }))}
                      />
                    </td>
                    <td>
                      <input
                        type="date"
                        value={quoteForm.validUntil}
                        onChange={e => setQuoteForm(p => ({ ...p, validUntil: e.target.value }))}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="transport-save-btn"
                        style={{ padding: "6px 10px", fontSize: 12 }}
                        onClick={handleAddQuote}
                      >
                        <Plus size={14} /> Add
                      </button>
                    </td>
                  </tr>
                  {freightQuotes.map(q => (
                    <tr key={q.id}>
                      <td>
                        <strong>{q.forwarder}</strong>{" "}
                        {q.id === lowestQuoteId && (
                          <span className="tf-diff-badge tf-diff-match">Lowest</span>
                        )}
                      </td>
                      <td>{Number(q.rate || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                      <td>{q.currency}</td>
                      <td>{q.transitDays ? `${q.transitDays} days` : "—"}</td>
                      <td>{q.validUntil || "—"}</td>
                      <td style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="transport-nav-btn"
                          style={{ padding: "4px 8px", fontSize: 11.5 }}
                          onClick={() => handleSelectQuote(q.id)}
                        >
                          {q.selected ? "Selected" : "Select"}
                        </button>
                        <button
                          type="button"
                          className="export-order-remove-btn"
                          style={{ padding: "4px 7px" }}
                          onClick={() => handleRemoveQuote(q.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
                showMessage("Freight forwarder email logged.");
              }}
            />
          )}
          {savedMessage && (
            <div className={`transport-success-message ${messageType === "error" ? "transport-error-message" : ""}`}>
              {messageType === "error" ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
              {savedMessage}
            </div>
          )}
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
                <ArrowLeft size={16} /> Back to Transportation
              </button>

              <span className="transport-eyebrow">
                EXPORT DOCUMENTATION / TRANSPORTATION / {documentId}
              </span>
              <h2>{activeDocument.name}</h2>
              <p>Prepare Shipping Instructions and record the carrier-issued document.</p>
            </div>

            <div className="transport-progress-info">
              <strong>{status === "Confirmed" ? "1 of 1 completed" : "0 of 1 completed"}</strong>
              <div className="transport-progress-track">
                <span style={{ width: status === "Confirmed" ? "100%" : "0%" }} />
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
                <span className="transport-tab-icon"><ActiveIcon size={18} /></span>
                <span className="transport-tab-text">
                  <small>{documentId}</small>
                  <strong>{activeDocument.name}</strong>
                  <small>{status}</small>
                </span>
                {status === "Confirmed" && <CheckCircle2 size={17} className="transport-tab-check" />}
              </div>
            </aside>

            <main className="transport-form-card">
              <div className="transport-form-heading">
                <div className="transport-heading-icon"><ActiveIcon size={21} /></div>
                <div>
                  <span>{documentId} DOCUMENT · {activeDocument.mode.toUpperCase()}</span>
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
                  <FileText size={15} /> Shipping Instructions
                </button>

                <button
                  type="button"
                  className={activeTab === "received" ? "active" : ""}
                  onClick={() => {
                    setActiveTab("received");
                    setSavedMessage("");
                  }}
                >
                  <Upload size={15} /> Received Document
                </button>
              </div>

              {activeTab === "instructions" ? (
                <form onSubmit={handleSaveInstructions}>
                  {isSea && renderBookingInformation()}

                  <div className="transport-instruction-note">
                    <FileText size={17} />
                    <div>
                      <strong>Shipping Instructions — Exporter Prepared</strong>
                      <p>
                        Enter shipment details, save the instructions, print them as PDF
                        and share them with the airline or shipping line manually.
                        This does not create an AWB or Bill of Lading.
                      </p>
                    </div>
                  </div>

                  <div className="transport-attachment-section">
                    <div>
                      <strong>Company & Shipment Details</strong>
                      <p>Company and shipment details are prefilled. Refresh if the profile changes.</p>
                    </div>
                    <button type="button" className="transport-secondary-btn" onClick={handleAutofill}>
                      <RefreshCw size={15} /> Autofill Details
                    </button>
                  </div>

                  <div className="transport-fields-grid">
                    {renderFields(activeDocument.fields, instructionData, handleInstructionChange)}
                  </div>

                  {isSea && (
                    <>
                      {renderContainers()}
                      {renderLoadingAndVgm()}
                      {renderReadiness()}
                    </>
                  )}

                  {savedMessage && (
                    <div className={`transport-success-message ${messageType === "error" ? "transport-error-message" : ""}`}>
                      {messageType === "error" ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
                      {savedMessage}
                    </div>
                  )}

                  <div className="transport-form-actions">
                    <span><FileText size={15} /> {documentId} · Shipping Instructions</span>
                    <div className="transport-action-group">
                      <button type="submit" className="transport-secondary-btn">
                        <Save size={16} /> Save Instructions
                      </button>
                      <button type="button" className="transport-save-btn" onClick={handleDownloadInstructionsPdf}>
                        <Download size={16} /> Download PDF
                      </button>
                      <button type="button" className="transport-save-btn" onClick={handlePrintInstructions}>
                        <Printer size={16} /> Print
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div>
                  <div className="transport-attachment-section">
                    <div>
                      <strong>Upload {activeDocument.name}</strong>
                      <p>
                        Upload the actual document issued by the airline, shipping line
                        or freight forwarder. TradeFlow does not generate this document.
                      </p>
                    </div>

                    <label className="transport-upload-btn">
                      <Upload size={15} /> Upload File
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleAttachment} />
                    </label>

                    {attachment && (
                      <div className="transport-attached-file">
                        <Paperclip size={15} />
                        <span>{attachment.name}</span>
                        <small>{(attachment.size / 1024).toFixed(1)} KB</small>
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSaveReview}>
                    <div className="transport-instruction-note">
                      <FileText size={17} />
                      <div>
                        <strong>Review Carrier-Issued Document</strong>
                        <p>Compare these details with the uploaded AWB or Bill of Lading.</p>
                      </div>
                    </div>

                    <div className="transport-fields-grid">
                      {renderFields(activeDocument.reviewFields, reviewData, handleReviewChange)}
                    </div>

                    {isSea && renderOriginalBLRelease()}
                    {renderDestinationDelivery()}

                    {savedMessage && (
                      <div className={`transport-success-message ${messageType === "error" ? "transport-error-message" : ""}`}>
                        {messageType === "error" ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
                        {savedMessage}
                      </div>
                    )}

                    <div className="transport-form-actions">
                      <span><FileText size={15} /> {documentId} · Received Document</span>
                      <button type="submit" className="transport-save-btn">
                        <Save size={16} /> Save Review Details
                      </button>
                    </div>
                  </form>

                  <div className="transport-form-actions">
                    <span>
                      {status === "Confirmed"
                        ? "Document confirmed"
                        : "Confirm only after checking the uploaded document"}
                    </span>
                    <button
                      type="button"
                      className="transport-save-btn"
                      onClick={handleConfirm}
                      disabled={!attachment?.dataUrl || status === "Confirmed"}
                    >
                      <Check size={16} /> Confirm Document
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
