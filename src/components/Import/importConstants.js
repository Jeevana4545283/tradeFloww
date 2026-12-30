// Shared Import module constants, client sync, and autofill/dependency helpers (I01–I26).

export const IMPORTS_STORAGE_KEY = "tradeflow-imports";
export const CLIENTS_STORAGE_KEY = "tradeflow-clients";
export const COMPANY_STORAGE_KEY = "tradeflow_company_details";
export const IMPORT_BROKER_STORAGE_KEY = "tradeflow_import_cha_details";

export const CURRENCIES = [
  "USD",
  "EUR",
  "INR",
  "GBP",
  "AED",
  "CNY",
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
  "Hong Kong",
  "India",
  "Indonesia",
  "Italy",
  "Japan",
  "Malaysia",
  "Mexico",
  "Netherlands",
  "New Zealand",
  "Oman",
  "Qatar",
  "Saudi Arabia",
  "Singapore",
  "South Africa",
  "South Korea",
  "Spain",
  "Sri Lanka",
  "Switzerland",
  "Taiwan",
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
  "Shanghai Port, China",
  "Ningbo-Zhoushan Port, China",
  "Shenzhen Port, China",
  "Qingdao Port, China",
  "Hong Kong Port, Hong Kong",
  "Singapore Port, Singapore",
  "Port Klang, Malaysia",
  "Tanjung Priok, Indonesia",
  "Busan Port, South Korea",
  "Tokyo Port, Japan",
  "Jebel Ali Port, UAE",
  "Port of Hamburg, Germany",
  "Port of Rotterdam, Netherlands",
  "Port of Antwerp, Belgium",
  "Port of Felixstowe, United Kingdom",
  "Port of Los Angeles, USA",
  "Port of New York and New Jersey, USA",
  "Port of Bangkok, Thailand",
  "Ho Chi Minh City, Vietnam",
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
  "Shanghai Pudong International Airport (PVG), China",
  "Shenzhen Bao'an International Airport (SZX), China",
  "Hong Kong International Airport (HKG), Hong Kong",
  "Frankfurt Airport (FRA), Germany",
  "Munich Airport (MUC), Germany",
  "Amsterdam Airport Schiphol (AMS), Netherlands",
  "London Heathrow Airport (LHR), United Kingdom",
  "Dubai International Airport (DXB), UAE",
  "Singapore Changi Airport (SIN), Singapore",
  "Tokyo Narita International Airport (NRT), Japan",
  "Incheon International Airport (ICN), South Korea",
  "John F. Kennedy International Airport (JFK), USA",
  "Los Angeles International Airport (LAX), USA",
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

export const isInsuranceBySupplier = (value) => {
  return getIncotermRule(value)?.insurance === "Exporter";
};

export const UNITS = [
  "Pieces",
  "Kg",
  "MT",
  "Litres",
  "Boxes",
  "Units",
  "Sets"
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

export const writeStorageJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Unable to save ${key}:`, error);
    return false;
  }
};

export const loadClients = () => {
  const saved = readStorageJSON(CLIENTS_STORAGE_KEY, []);
  return Array.isArray(saved) ? saved : [];
};

export const saveSupplierAsClient = (supplierDetails) => {
  const clients = loadClients();
  const normalize = (value) => String(value || "").trim().toLowerCase();

  const companyName = normalize(supplierDetails.supplier);
  const email = normalize(supplierDetails.supplierEmail);

  const existing = clients.find(
    (client) =>
      normalize(client.company) === companyName ||
      (email && normalize(client.email) === email)
  );

  let updatedClients;
  let clientId;

  if (existing) {
    clientId = existing.id;
    updatedClients = clients.map((client) => {
      if (client.id !== existing.id) return client;
      return {
        ...client,
        company: String(supplierDetails.supplier || "").trim() || client.company,
        contact: supplierDetails.supplierContact || client.contact || "",
        email: supplierDetails.supplierEmail || client.email || "",
        phone: supplierDetails.supplierPhone || client.phone || "",
        country: supplierDetails.country || client.country || "",
        type:
          client.type === "Export" || client.type === "Both"
            ? "Both"
            : "Import",
        shipments: Number(client.shipments || 0) + 1,
        status: "Active"
      };
    });
  } else {
    clientId = Date.now();
    updatedClients = [
      {
        id: clientId,
        company: String(supplierDetails.supplier || "").trim(),
        contact: supplierDetails.supplierContact || "",
        email: supplierDetails.supplierEmail || "",
        phone: supplierDetails.supplierPhone || "",
        country: supplierDetails.country || "",
        type: "Import",
        shipments: 1,
        status: "Active"
      },
      ...clients
    ];
  }

  writeStorageJSON(CLIENTS_STORAGE_KEY, updatedClients);
  return clientId;
};

export const getDocumentData = (record) => {
  if (!record) return {};
  return {
    ...(record.data || {}),
    ...(record.formData || {})
  };
};

export const getPaymentRaw = (imp) => {
  return String(
    imp?.payment || imp?.paymentTerms || imp?.paymentMethod || ""
  ).trim();
};

export const normalizePayment = (imp) => {
  return getPaymentRaw(imp).toLowerCase().replace(/[\s_-]+/g, "");
};

export const isLetterOfCredit = (imp) => {
  const raw = getPaymentRaw(imp);
  const normalized = normalizePayment(imp);
  if (!normalized || normalized.includes("nolc") || /\bno\s*lc\b/i.test(raw)) {
    return false;
  }
  return (
    normalized === "lc" ||
    normalized === "letterofcredit" ||
    normalized === "advance+lc" ||
    normalized === "advanceandlc" ||
    normalized.includes("letterofcredit") ||
    /(^|[^a-z])lc([^a-z]|$)/i.test(raw)
  );
};

export const isRemittanceRequired = (imp) => {
  const normalized = normalizePayment(imp);
  return (
    normalized.includes("advance") ||
    normalized.includes("aftershipment") ||
    normalized.includes("nolc") ||
    normalized === "d/p" ||
    normalized === "dp" ||
    normalized === "d/a" ||
    normalized === "da"
  );
};

export const isSeaTransport = (imp) => {
  const mode = String(imp?.transport || "Sea").toLowerCase();
  return !mode.includes("air");
};

export const getCompanyProfile = (imp) => {
  const globalCompany = readStorageJSON(COMPANY_STORAGE_KEY, {});
  return {
    ...globalCompany,
    ...(imp?.companyDetails || {})
  };
};

export const getCompanyAddress = (company) => {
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

export const getSavedImportBroker = () => {
  return readStorageJSON(IMPORT_BROKER_STORAGE_KEY, {});
};

export const isImportBrokerSaved = () => {
  const broker = getSavedImportBroker();
  return Boolean(
    String(broker.chaName || "").trim() &&
    String(broker.chaLicenseNumber || "").trim()
  );
};

// Single source of truth for PDF page 3 reference numbers ("entered once and reused").
export const getImportChainRefs = (imp) => {
  const docs = imp?.documents || {};
  const company = getCompanyProfile(imp);
  const broker = getSavedImportBroker();

  const po = getDocumentData(docs.I05);
  const pi = getDocumentData(docs.I06);
  const lc = getDocumentData(docs.I10);
  const ci = getDocumentData(docs.I11);
  const pl = getDocumentData(docs.I12);
  const coo = getDocumentData(docs.I13);
  const awb = getDocumentData(docs.I15);
  const bl = getDocumentData(docs.I16);
  const an = getDocumentData(docs.I17);
  const igm = getDocumentData(docs.I18);
  const be = getDocumentData(docs.I19);
  const dOrder = getDocumentData(docs.I23);

  const isSea = isSeaTransport(imp);
  const transport = isSea ? bl : awb;

  return {
    // Company & Bank (I01, I02, I03)
    importerName: company.companyName || "",
    importerAddress: getCompanyAddress(company),
    importerEmail: company.email || "",
    importerPhone: company.phone || "",
    iecNumber: company.iecNumber || "",
    gstin: company.gstin || "",
    panNumber: company.panNumber || "",
    adCode: company.adCode || "",
    bankName: company.bankName || "",
    chaName: broker.chaName || "",
    chaLicenseNumber: broker.chaLicenseNumber || "",

    // Order / Supplier
    supplierName: imp?.supplier || "",
    supplierContact: imp?.supplierContact || "",
    supplierEmail: imp?.supplierEmail || "",
    supplierPhone: imp?.supplierPhone || "",
    supplierCountry: imp?.country || "",
    productName: imp?.product || "",
    quantity: parseNumericValue(imp?.quantity) || "",
    unit: String(imp?.quantity || "").replace(/[\d.,\s]/g, "") || "",
    currency: ci.currency || pi.currency || po.currency || imp?.currency || "USD",
    incoterm: imp?.incoterm || po.deliveryTerms || "",
    portOfLoading: imp?.portOfLoading || pi.portOfLoading || "",
    destinationPort: imp?.destinationPort || pi.destinationPort || "",

    // Reference numbers chain (PDF page 3)
    poNumber: po.poNumber || "",
    poDate: po.poDate || "",
    proformaNumber: pi.invoiceNumber || "",
    proformaDate: pi.invoiceDate || "",
    lcNumber: lc.lcNumber || "",
    lcDate: lc.lcDate || "",
    invoiceNumber: ci.invoiceNumber || "",
    invoiceDate: ci.invoiceDate || "",
    invoiceValue: ci.totalValue || pi.totalAmount || po.totalAmount || imp?.value || "",
    numberOfPackages: pl.numberOfPackages || "",
    grossWeight: pl.grossWeight || transport.grossWeight || "",
    netWeight: pl.netWeight || "",
    cooNumber: coo.certificateNumber || "",
    transportDocNumber: transport.documentNumber || "",
    transportDocDate: transport.issueDate || "",
    containerNumber: transport.containerNumber || pl.containerNumber || "",
    sealNumber: transport.sealNumber || "",
    vesselFlight: transport.vesselFlight || an.vesselFlight || "",
    igmNumber: igm.igmNumber || an.igmNumber || "",
    igmDate: igm.igmDate || an.igmDate || "",
    igmLineNumber: igm.igmLineNumber || an.igmLineNumber || "",
    billOfEntryNumber: be.billOfEntryNumber || "",
    billOfEntryDate: be.filingDate || "",
    beType: be.beType || "Home Consumption",
    oocNumber: be.outOfChargeNumber || "",
    oocDate: be.outOfChargeDate || "",
    oocStatus: be.outOfChargeStatus || "Pending",
    deliveryOrderNumber: dOrder.deliveryOrderNumber || "",
    deliveryOrderDate: dOrder.issueDate || ""
  };
};

export const isIGMRecorded = (imp) => {
  const refs = getImportChainRefs(imp);
  return Boolean(
    String(refs.igmNumber || "").trim() &&
    String(refs.igmDate || "").trim()
  );
};

export const isOOCGranted = (imp) => {
  const be = getDocumentData(imp?.documents?.I19);
  return (
    be.outOfChargeStatus === "Granted" &&
    Boolean(String(be.outOfChargeNumber || "").trim()) &&
    Boolean(String(be.outOfChargeDate || "").trim())
  );
};

export const isDeliveryOrderConfirmed = (imp) => {
  return imp?.documents?.I23?.status === "Confirmed";
};

export const getImportPayments = (imp) => {
  const list = imp?.paymentDetails?.payments || [];
  return Array.isArray(list) ? list : [];
};

export const getImportExpectedTotal = (imp) => {
  const refs = getImportChainRefs(imp);
  return parseNumericValue(refs.invoiceValue);
};

export const getImportTotalPaid = (imp) => {
  return getImportPayments(imp).reduce(
    (sum, p) => sum + parseNumericValue(p.invoiceAmount),
    0
  );
};

export const isImportFullPaymentDone = (imp) => {
  const payments = getImportPayments(imp);
  if (!payments.length) return false;
  const expected = getImportExpectedTotal(imp);
  const paid = getImportTotalPaid(imp);
  if (expected > 0) return paid + 0.01 >= expected;
  return paid > 0;
};
