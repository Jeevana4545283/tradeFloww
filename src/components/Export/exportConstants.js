// Shared Export module constants and workflow dependency helpers.

export const BROKER_STORAGE_KEY = "tradeflow_cha_details";
export const COMPANY_STORAGE_KEY = "tradeflow_company_details";

export const CURRENCIES = [
  "USD",
  "EUR",
  "INR",
  "GBP",
  "AED",
  "SGD",
  "JPY"
];

export const COUNTRIES = [
  "Australia",
  "Bangladesh",
  "Belgium",
  "Brazil",
  "Canada",
  "China",
  "Denmark",
  "Egypt",
  "France",
  "Germany",
  "Ghana",
  "India",
  "Indonesia",
  "Italy",
  "Japan",
  "Kenya",
  "Malaysia",
  "Mexico",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nigeria",
  "Oman",
  "Qatar",
  "Russia",
  "Saudi Arabia",
  "Singapore",
  "South Africa",
  "South Korea",
  "Sri Lanka",
  "Thailand",
  "Turkey",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Vietnam"
];

export const PORTS = [
  "Nhava Sheva (JNPT), India",
  "Mumbai Port, India",
  "Mundra Port, India",
  "Chennai Port, India",
  "Kolkata Port, India",
  "Visakhapatnam Port, India",
  "Cochin Port, India",
  "Kandla Port, India",
  "Tuticorin Port, India",
  "Singapore Port, Singapore",
  "Port Klang, Malaysia",
  "Tanjung Priok, Indonesia",
  "Shanghai Port, China",
  "Ningbo-Zhoushan Port, China",
  "Shenzhen Port, China",
  "Hong Kong Port, Hong Kong",
  "Jebel Ali Port, UAE",
  "Dammam Port, Saudi Arabia",
  "Port of Rotterdam, Netherlands",
  "Port of Hamburg, Germany",
  "Port of Antwerp, Belgium",
  "Port of Felixstowe, United Kingdom",
  "London Gateway, United Kingdom",
  "Port of Los Angeles, USA",
  "Port of New York and New Jersey, USA",
  "Port of Vancouver, Canada",
  "Port of Santos, Brazil",
  "Port of Durban, South Africa",
  "Port of Mombasa, Kenya",
  "Port of Colombo, Sri Lanka",
  "Port of Bangkok, Thailand",
  "Ho Chi Minh City, Vietnam",
  "Hyderabad Airport, India",
  "Delhi Airport, India",
  "Mumbai Airport, India",
  "Chennai Airport, India",
  "Other / Not listed"
];

export const AIRPORTS = [
  "Indira Gandhi International Airport (DEL), India",
  "Chhatrapati Shivaji Maharaj International Airport (BOM), India",
  "Rajiv Gandhi International Airport (HYD), India",
  "Kempegowda International Airport (BLR), India",
  "Chennai International Airport (MAA), India",
  "Netaji Subhas Chandra Bose International Airport (CCU), India",
  "Cochin International Airport (COK), India",
  "Dubai International Airport (DXB), UAE",
  "Singapore Changi Airport (SIN), Singapore",
  "Tan Son Nhat International Airport (SGN), Vietnam",
  "Suvarnabhumi Airport (BKK), Thailand",
  "London Heathrow Airport (LHR), United Kingdom",
  "Frankfurt Airport (FRA), Germany",
  "Amsterdam Airport Schiphol (AMS), Netherlands",
  "John F. Kennedy International Airport (JFK), USA",
  "Los Angeles International Airport (LAX), USA",
  "Tokyo Narita International Airport (NRT), Japan",
  "Sydney Airport (SYD), Australia",
  "Other / Not listed"
];

export const PAYMENT_OPTIONS = [
  "Advance",
  "LC",
  "Advance + LC",
  "D/P",
  "D/A",
  "After Shipment (No LC)"
];

export const INCOTERMS = [
  "EXW - Ex Works",
  "FCA - Free Carrier",
  "CPT - Carriage Paid To",
  "CIP - Carriage and Insurance Paid To",
  "DAP - Delivered at Place",
  "DPU - Delivered at Place Unloaded",
  "DDP - Delivered Duty Paid",
  "FAS - Free Alongside Ship",
  "FOB - Free on Board",
  "CFR - Cost and Freight",
  "CIF - Cost, Insurance and Freight"
];

// ICC Incoterms® 2020 matrix (matches TradeFlow Incoterms 2020 PDF, pages 1–2)
export const INCOTERM_RULES = {
  EXW: { seaOnly: false, freight: "Importer", insurance: "Optional", loadPickup: "Importer", exportCustoms: "Importer", goToPort: "Importer", loadShip: "Contract", transitCustoms: "Importer", importDuties: "Importer", unload: "Importer", riskTransfer: "Goods ready for pickup at agreed place" },
  FCA: { seaOnly: false, freight: "Importer", insurance: "Optional", loadPickup: "Exporter", exportCustoms: "Exporter", goToPort: "Importer", loadShip: "Contract", transitCustoms: "Importer", importDuties: "Importer", unload: "Importer", riskTransfer: "Handed to importer's carrier" },
  CPT: { seaOnly: false, freight: "Exporter", insurance: "Optional", loadPickup: "Exporter", exportCustoms: "Exporter", goToPort: "Exporter", loadShip: "Contract", transitCustoms: "Importer", importDuties: "Importer", unload: "Importer", riskTransfer: "Handed to exporter's carrier" },
  CIP: { seaOnly: false, freight: "Exporter", insurance: "Exporter", loadPickup: "Exporter", exportCustoms: "Exporter", goToPort: "Exporter", loadShip: "Contract", transitCustoms: "Importer", importDuties: "Importer", unload: "Importer", riskTransfer: "Handed to exporter's carrier" },
  DAP: { seaOnly: false, freight: "Exporter", insurance: "Optional", loadPickup: "Exporter", exportCustoms: "Exporter", goToPort: "Exporter", loadShip: "Contract", transitCustoms: "Exporter", importDuties: "Importer", unload: "Importer", riskTransfer: "Arrives at agreed place, ready to unload" },
  DPU: { seaOnly: false, freight: "Exporter", insurance: "Optional", loadPickup: "Exporter", exportCustoms: "Exporter", goToPort: "Exporter", loadShip: "Contract", transitCustoms: "Exporter", importDuties: "Importer", unload: "Exporter", riskTransfer: "Unloaded at agreed place" },
  DDP: { seaOnly: false, freight: "Exporter", insurance: "Optional", loadPickup: "Exporter", exportCustoms: "Exporter", goToPort: "Exporter", loadShip: "Contract", transitCustoms: "Exporter", importDuties: "Exporter", unload: "Importer", riskTransfer: "Arrives at agreed place, ready to unload (duties paid)" },
  FAS: { seaOnly: true, freight: "Importer", insurance: "Optional", loadPickup: "Exporter", exportCustoms: "Exporter", goToPort: "Exporter", loadShip: "Importer", transitCustoms: "Importer", importDuties: "Importer", unload: "Importer", riskTransfer: "Alongside ship at departure port" },
  FOB: { seaOnly: true, freight: "Importer", insurance: "Optional", loadPickup: "Exporter", exportCustoms: "Exporter", goToPort: "Exporter", loadShip: "Exporter", transitCustoms: "Importer", importDuties: "Importer", unload: "Importer", riskTransfer: "On board ship at departure port" },
  CFR: { seaOnly: true, freight: "Exporter", insurance: "Optional", loadPickup: "Exporter", exportCustoms: "Exporter", goToPort: "Exporter", loadShip: "Exporter", transitCustoms: "Importer", importDuties: "Importer", unload: "Importer", riskTransfer: "On board ship at departure port" },
  CIF: { seaOnly: true, freight: "Exporter", insurance: "Exporter", loadPickup: "Exporter", exportCustoms: "Exporter", goToPort: "Exporter", loadShip: "Exporter", transitCustoms: "Importer", importDuties: "Importer", unload: "Importer", riskTransfer: "On board ship at departure port" }
};

export const getIncotermCode = (value) => {
  const match = String(value || "").toUpperCase().match(/\b(EXW|FCA|CPT|CIP|DAP|DPU|DDP|FAS|FOB|CFR|CIF)\b/);
  return match ? match[1] : "";
};

export const getIncotermRule = (value) => {
  const code = getIncotermCode(value);
  return code ? INCOTERM_RULES[code] : null;
};

export const isSeaOnlyIncoterm = (value) => {
  return Boolean(getIncotermRule(value)?.seaOnly);
};

export const getAllowedIncoterms = (transportMode) => {
  const isAir = String(transportMode || "").toLowerCase().includes("air");
  if (!isAir) return INCOTERMS;
  return INCOTERMS.filter((term) => !isSeaOnlyIncoterm(term));
};

export const isInsuranceRequiredByExporter = (shipment) => {
  const contract = getDocumentData(shipment?.documents?.E08);
  const invoice = getDocumentData(shipment?.documents?.E10);
  const rule = getIncotermRule(
    shipment?.incoterm || contract.incoterm || invoice.deliveryTerms
  );
  return rule?.insurance === "Exporter";
};

export const isFreightByExporter = (shipment) => {
  const contract = getDocumentData(shipment?.documents?.E08);
  const rule = getIncotermRule(shipment?.incoterm || contract.incoterm);
  return rule?.freight === "Exporter";
};

export const isExportCustomsByExporter = (shipment) => {
  const contract = getDocumentData(shipment?.documents?.E08);
  const rule = getIncotermRule(shipment?.incoterm || contract.incoterm);
  if (!rule) return true;
  return rule.exportCustoms === "Exporter";
};

export const CONTAINER_SIZES = [
  "20 FT",
  "40 FT",
  "40 FT HC",
  "45 FT HC",
  "Other"
];

export const withCurrentOption = (options, currentValue) => {
  const value = String(currentValue || "").trim();
  if (!value || options.includes(value)) return options;
  return [value, ...options];
};

export const todayISO = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const addDaysToISO = (dateStr, days) => {
  const numDays = Number(days || 0);
  if (!dateStr || !Number.isFinite(numDays) || numDays <= 0) return "";
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + numDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const parseNumericValue = (value) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  const match = String(value ?? "").replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
};

export const readStorageJSON = (key, fallback = {}) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const getDocumentData = (record) => {
  if (!record) return {};
  return {
    ...(record.data || {}),
    ...(record.formData || {}),
    ...(record.reviewData || {})
  };
};

export const getPaymentMethodRaw = (shipmentOrTerms) => {
  if (typeof shipmentOrTerms === "string") {
    return shipmentOrTerms.trim();
  }
  return String(
    shipmentOrTerms?.payment ||
    shipmentOrTerms?.paymentTerms ||
    shipmentOrTerms?.paymentMethod ||
    shipmentOrTerms?.paymentType ||
    ""
  ).trim();
};

export const normalizePaymentMethod = (shipmentOrTerms) => {
  return getPaymentMethodRaw(shipmentOrTerms)
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
};

export const isLetterOfCredit = (shipmentOrTerms) => {
  const raw = getPaymentMethodRaw(shipmentOrTerms);
  const normalized = normalizePaymentMethod(shipmentOrTerms);
  if (
    !normalized ||
    normalized.includes("nolc") ||
    /\bno\s*lc\b/i.test(raw) ||
    normalized.includes("withoutlc")
  ) {
    return false;
  }
  return (
    normalized === "lc" ||
    normalized === "letterofcredit" ||
    normalized === "advance+lc" ||
    normalized === "advanceandlc" ||
    normalized === "advanceletterofcredit" ||
    normalized.includes("letterofcredit") ||
    /(^|[^a-z])lc([^a-z]|$)/i.test(raw)
  );
};

export const isAdvancePayment = (shipmentOrTerms) => {
  const normalized = normalizePaymentMethod(shipmentOrTerms);
  return normalized.includes("advance");
};

export const isBillOfExchangeRequired = (shipmentOrTerms) => {
  const normalized = normalizePaymentMethod(shipmentOrTerms);
  return (
    isLetterOfCredit(shipmentOrTerms) ||
    [
      "d/p",
      "dp",
      "documentsagainstpayment",
      "d/a",
      "da",
      "documentsagainstacceptance"
    ].includes(normalized)
  );
};

export const mapPaymentTypeForBill = (shipmentOrTerms) => {
  const normalized = normalizePaymentMethod(shipmentOrTerms);
  if (isLetterOfCredit(shipmentOrTerms)) return "LC";
  if (normalized === "d/p" || normalized === "dp" || normalized.includes("againstpayment")) {
    return "DP";
  }
  if (normalized === "d/a" || normalized === "da" || normalized.includes("againstacceptance")) {
    return "DA";
  }
  return "";
};

export const requiresCreditDays = (terms) => {
  return ["D/P", "D/A", "Open Account / Credit"].includes(terms);
};

export const getCreditDays = (shipment) => {
  const po = getDocumentData(shipment?.documents?.E06);
  const pi = getDocumentData(shipment?.documents?.E07);
  const sc = getDocumentData(shipment?.documents?.E08);
  return (
    shipment?.creditDays ||
    shipment?.creditPeriodDays ||
    po.creditPeriodDays ||
    pi.creditPeriodDays ||
    sc.creditPeriodDays ||
    ""
  );
};

export const isSeaTransport = (shipment) => {
  const mode = String(
    shipment?.transport ||
    shipment?.transportMode ||
    "Sea"
  ).toLowerCase();
  return !(mode.includes("air"));
};

export const isDestinationDelivery = (shipment) => {
  const contract = getDocumentData(shipment?.documents?.E08);
  const invoice = getDocumentData(shipment?.documents?.E10);
  const quotation = getDocumentData(shipment?.documents?.E05);
  const incoterm = String(
    shipment?.incoterm ||
    contract.incoterm ||
    invoice.deliveryTerms ||
    quotation.deliveryTerms ||
    ""
  ).toUpperCase();
  return /\b(DAP|DPU|DDP)\b/.test(incoterm);
};

export const getExpectedOrderTotal = (shipment) => {
  if (!shipment) return 0;
  const invoice = getDocumentData(shipment.documents?.E10);
  const proforma = getDocumentData(shipment.documents?.E07);
  const po = getDocumentData(shipment.documents?.E06);
  const candidate =
    invoice.invoiceTotal ||
    proforma.invoiceTotal ||
    po.totalAmount ||
    shipment.value ||
    shipment.totalAmount ||
    0;
  return parseNumericValue(candidate);
};

export const getExpectedCurrency = (shipment) => {
  if (!shipment) return "USD";
  const invoice = getDocumentData(shipment.documents?.E10);
  const proforma = getDocumentData(shipment.documents?.E07);
  const po = getDocumentData(shipment.documents?.E06);
  return (
    invoice.currency ||
    proforma.currency ||
    po.currency ||
    shipment.currency ||
    "USD"
  );
};

export const getPaymentRecords = (shipment) => {
  if (!shipment) return [];
  const list =
    shipment.paymentDetails?.payments ||
    shipment.paymentDetails?.records ||
    shipment.paymentRecords ||
    shipment.payments ||
    [];
  return Array.isArray(list) ? list : [];
};

export const getTotalPaidAmount = (shipment) => {
  const records = getPaymentRecords(shipment);
  return records.reduce(
    (sum, record) => sum + parseNumericValue(record.invoiceAmount),
    0
  );
};

export const hasAnyPaymentRecorded = (shipment) => {
  return getTotalPaidAmount(shipment) > 0;
};

export const isFullPaymentReceived = (shipment) => {
  if (!shipment) return false;
  const records = getPaymentRecords(shipment);
  if (!records.length) return false;
  const expected = getExpectedOrderTotal(shipment);
  const totalPaid = getTotalPaidAmount(shipment);
  if (expected > 0) {
    return totalPaid + 0.01 >= expected;
  }
  return totalPaid > 0;
};

export const isLCConfirmed = (shipment) => {
  if (!isLetterOfCredit(shipment)) return true;
  return shipment?.documents?.E09?.status === "Confirmed";
};

export const isLEOGranted = (shipment) => {
  const customsRecord = shipment?.documents?.E17 || {};
  const customsData = getDocumentData(customsRecord);
  const leoStatus =
    customsRecord.leoStatus ||
    customsData.leoStatus ||
    "Pending";
  return customsRecord.status === "Confirmed" && leoStatus === "Granted";
};

export const isBrokerAuthorisationSaved = () => {
  const broker = readStorageJSON(BROKER_STORAGE_KEY, {});
  return Boolean(
    String(broker.chaName || "").trim() &&
    String(broker.chaLicenseNumber || "").trim()
  );
};

export const getNextExportAction = (shipment) => {
  if (!shipment) return "";
  const docs = shipment.documents || {};

  if (docs.E06?.status !== "Confirmed") {
    return "Record and confirm the buyer's Purchase Order (E06)";
  }
  if (docs.E07?.status !== "Generated") {
    return "Generate the Proforma Invoice (E07)";
  }
  if (isAdvancePayment(shipment) && !hasAnyPaymentRecorded(shipment)) {
    return "Ask the buyer for the advance payment and record it";
  }
  if (isLetterOfCredit(shipment) && docs.E09?.status !== "Confirmed") {
    return "Receive, review and confirm the Letter of Credit (E09) before dispatching goods";
  }
  if (docs.E10?.status !== "Generated") {
    return "Generate the Commercial Invoice (E10)";
  }
  if (docs.E11?.status !== "Generated") {
    return "Generate the Packing List (E11)";
  }
  if (docs.E12?.status !== "Confirmed") {
    return "Confirm the carrier Booking Confirmation (E12)";
  }
  if (shipment.inspection && docs.E13?.status !== "Confirmed") {
    return "Confirm the Pre-shipment Inspection Certificate (E13)";
  }
  if (shipment.insurance && shipment.insuranceByExporter && docs.E14?.status !== "Confirmed") {
    return "Confirm the Marine Cargo Insurance Certificate (E14)";
  }
  if (docs.E15?.status !== "Confirmed") {
    return "Confirm the Certificate of Origin (E15)";
  }
  if (docs.E16?.status !== "Generated" && !isBrokerAuthorisationSaved()) {
    return "Save the one-time CHA Authorisation Letter (E16)";
  }
  if (docs.E17C?.status !== "Generated") {
    return "Complete compliance review and generate the Shipping Bill Checklist (E17C)";
  }
  if (!isLEOGranted(shipment)) {
    return "Upload and confirm the Shipping Bill (E17) with LEO Granted";
  }
  const transportId = isSeaTransport(shipment) ? "E19" : "E18";
  if (docs[transportId]?.status !== "Confirmed") {
    return isSeaTransport(shipment)
      ? "Complete VGM, loading details, and confirm the Ocean Bill of Lading (E19)"
      : "Confirm the Air Waybill (E18)";
  }
  if (isBillOfExchangeRequired(shipment) && docs.E20?.status !== "Generated") {
    return "Generate the Bill of Exchange (E20)";
  }
  if (!isFullPaymentReceived(shipment)) {
    const expected = getExpectedOrderTotal(shipment);
    const paid = getTotalPaidAmount(shipment);
    const currency = getExpectedCurrency(shipment);
    return `Record full buyer payment (${currency} ${paid.toFixed(2)} / ${currency} ${expected.toFixed(2)})`;
  }
  if (docs.E21?.status !== "Confirmed") {
    return "Upload and confirm payment-wise e-BRC certificates (E21)";
  }
  return "All export requirements are complete — ready to finish export";
};
