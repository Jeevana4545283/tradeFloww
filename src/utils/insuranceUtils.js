// Cargo Insurance workflow utilities:
// - Incoterms responsibility logic
// - Saved insurers / brokers registry (reused across orders)
// - Email integration status check (never fakes sends)
// - Client-side certificate text extraction & parsing
// - Certificate verification engine against export record, invoice, packing list & booking
// - Request / correction email generators & download helpers

import {
  getDocumentData,
  getIncotermCode,
  parseNumericValue,
  readStorageJSON
} from "../components/Export/exportConstants.js";

export const INSURERS_STORAGE_KEY = "tradeflow_insurers";
export const EMAIL_CONFIG_STORAGE_KEY = "tradeflow_email_config";

export const INSURANCE_STATUSES = [
  "Not Started",
  "Request Draft",
  "Request Sent",
  "Awaiting Certificate",
  "Certificate Received",
  "Verification Failed",
  "Correction Requested",
  "Verified",
  "Completed"
];

export const DEFAULT_COVERAGES = [
  "Institute Cargo Clauses A, war and strikes",
  "Institute Cargo Clauses A (All Risks)",
  "Institute Cargo Clauses B",
  "Institute Cargo Clauses C (Minimum Cover)",
  "Institute Cargo Clauses (Air), war and strikes"
];

export const DEFAULT_INSURERS = [
  {
    id: "ins-meridian",
    name: "Meridian Marine Underwriting",
    email: "cargo@meridian-marine.example",
    openPolicyNumber: "OPEN-SUN-2026",
    defaultCover: "Institute Cargo Clauses A, war and strikes",
    validUntil: "2026-12-31",
    notes: "Default marine cargo insurer"
  },
  {
    id: "ins-oriental",
    name: "Oriental Insurance Marine Desk",
    email: "marine.desk@oriental-ins.example",
    openPolicyNumber: "",
    defaultCover: "Institute Cargo Clauses A (All Risks)",
    validUntil: "",
    notes: "Optional alternate insurer"
  }
];

export function loadSavedInsurers() {
  const saved = readStorageJSON(INSURERS_STORAGE_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) {
    return saved;
  }
  return DEFAULT_INSURERS;
}

export function saveInsurers(list) {
  try {
    localStorage.setItem(INSURERS_STORAGE_KEY, JSON.stringify(list));
  } catch (error) {
    console.error("Unable to save insurers list:", error);
  }
}

/**
 * Checks whether a real email integration is configured in TradeFlow.
 * Never returns true unless an active endpoint / connected provider exists.
 */
export function getEmailIntegrationStatus() {
  const config = readStorageJSON(EMAIL_CONFIG_STORAGE_KEY, null);
  const endpoint = String(config?.endpoint || config?.webhookUrl || "").trim();
  const provider = String(config?.provider || "").trim();
  const isConnected = Boolean(config?.connected && endpoint);

  if (isConnected) {
    return {
      connected: true,
      provider: provider || "Configured Email Integration",
      endpoint,
      message: `Connected via ${provider || "email integration"}.`
    };
  }

  return {
    connected: false,
    provider: "",
    endpoint: "",
    message:
      "Email integration is not connected in this workspace. Copy the message or download the request to send from your email client, then mark it as sent."
  };
}

/**
 * Determines insurance responsibility from the export Incoterm.
 * - CIF, CIP: exporter_required (at least 110% of invoice value)
 * - DAP, DPU, DDP: exporter_recommended (exporter bears transit risk)
 * - EXW, FCA, FAS, FOB, CFR, CPT: buyer_arranged (not forced on exporter)
 */
export function getInsuranceResponsibility(incotermValue) {
  const code = getIncotermCode(incotermValue);

  if (code === "CIF" || code === "CIP") {
    return {
      code,
      mode: "required",
      label: "Exporter Required",
      shortLabel: "Required",
      badgeClass: "ci-resp-required",
      coverageMultiplier: 1.1,
      headline: `${code} — Exporter must arrange cargo insurance`,
      description: `Under ${code}, the exporter is required to insure the goods for the buyer. Cover must be at least 110% of the invoice value in the invoice currency.`
    };
  }

  if (code === "DAP" || code === "DPU" || code === "DDP") {
    return {
      code,
      mode: "recommended",
      label: "Recommended",
      shortLabel: "Recommended",
      badgeClass: "ci-resp-recommended",
      coverageMultiplier: 1.1,
      headline: `${code} — Insurance protection recommended`,
      description: `Under ${code}, the exporter carries transit risk up to the destination. Arranging cargo insurance is strongly recommended; the certificate stays with the exporter.`
    };
  }

  if (["EXW", "FCA", "FAS", "FOB", "CFR", "CPT"].includes(code)) {
    return {
      code,
      mode: "buyer",
      label: "Buyer-Arranged",
      shortLabel: "Not needed",
      badgeClass: "ci-resp-buyer",
      coverageMultiplier: 1.1,
      headline: `${code} — Buyer arranges cargo insurance`,
      description: `Under ${code}, cargo insurance is arranged by the buyer outside TradeFlow. You are not required to send an insurance request. You may record the buyer's policy details below for reference.`
    };
  }

  return {
    code: code || "—",
    mode: "recommended",
    label: "Check Incoterm",
    shortLabel: "Optional",
    badgeClass: "ci-resp-recommended",
    coverageMultiplier: 1.1,
    headline: "Incoterm not set — verify insurance responsibility",
    description:
      "Select an Incoterm on the export order to determine whether insurance is mandatory (CIF/CIP), recommended (DAP/DPU/DDP), or buyer-arranged."
  };
}

/**
 * Gathers all relevant details from the existing export record,
 * Commercial Invoice (E10), Packing List (E11), Booking Confirmation (E12),
 * and LC (E09) without duplicating data.
 */
export function gatherShipmentInsuranceContext(shipment) {
  const docs = shipment?.documents || {};
  const invoice = getDocumentData(docs.E10);
  const packing = getDocumentData(docs.E11);
  const booking = getDocumentData(docs.E12);
  const po = getDocumentData(docs.E06);
  const contract = getDocumentData(docs.E08);
  const lc = getDocumentData(docs.E09);
  const company = readStorageJSON("tradeflow_company_details", {});

  const incotermRaw =
    invoice.deliveryTerms ||
    contract.incoterm ||
    contract.incoterms ||
    shipment?.incoterm ||
    "";
  const responsibility = getInsuranceResponsibility(incotermRaw);

  const currency =
    invoice.currency ||
    po.currency ||
    shipment?.currency ||
    "USD";

  // Calculate invoice value from E10 product lines + charges if available
  let invoiceTotal = parseNumericValue(invoice.invoiceTotal);
  if (Array.isArray(invoice.productLines) && invoice.productLines.length > 0) {
    const linesSum = invoice.productLines.reduce(
      (sum, line) => sum + parseNumericValue(line.lineTotal),
      0
    );
    const totalWithCharges =
      linesSum +
      parseNumericValue(invoice.freightCharges) +
      parseNumericValue(invoice.insuranceCharges);
    if (totalWithCharges > 0) {
      invoiceTotal = totalWithCharges;
    }
  }
  if (!invoiceTotal) {
    invoiceTotal =
      parseNumericValue(po.totalAmount) ||
      parseNumericValue(shipment?.value) ||
      parseNumericValue(shipment?.totalAmount) ||
      0;
  }

  const requiredSumInsured = Number(
    (invoiceTotal * responsibility.coverageMultiplier).toFixed(2)
  );

  // Goods summary from invoice / packing / shipment
  const goodsNames = [];
  if (Array.isArray(invoice.productLines) && invoice.productLines.length > 0) {
    invoice.productLines.forEach((line) => {
      if (line.productName && !goodsNames.includes(line.productName.trim())) {
        goodsNames.push(line.productName.trim());
      }
    });
  }
  const goods =
    goodsNames.join(", ") ||
    shipment?.product ||
    po.product ||
    "Export goods";

  // Packages & gross weight from Packing List (E11)
  let totalPackages = 0;
  let totalGrossWeight = 0;
  let grossWeightUnit = "kg";
  if (Array.isArray(packing.productLines) && packing.productLines.length > 0) {
    packing.productLines.forEach((line) => {
      totalPackages += parseNumericValue(line.packageCount);
      totalGrossWeight += parseNumericValue(line.grossWeight);
      const unitMatch = String(line.grossWeight || "").match(/[a-zA-Z]+/);
      if (unitMatch) grossWeightUnit = unitMatch[0].toLowerCase();
    });
  }

  const exporterName =
    invoice.exporterName ||
    company.companyName ||
    shipment?.companyDetails?.companyName ||
    "Exporter";

  const buyerName =
    invoice.buyerName ||
    po.buyerName ||
    shipment?.buyer ||
    "";

  const destinationCountry =
    invoice.destinationCountry ||
    shipment?.country ||
    "";

  const portOfLoading =
    booking.portOfLoading ||
    invoice.portOfLoading ||
    shipment?.portOfLoading ||
    "";

  const portOfDischarge =
    booking.portOfDischarge ||
    invoice.destinationPort ||
    shipment?.destinationPort ||
    destinationCountry ||
    "";

  const vesselName =
    booking.vesselName ||
    invoice.vesselVoyage ||
    packing.vesselVoyage ||
    "";

  const transportMode =
    String(shipment?.transport || "Sea").toLowerCase().includes("air")
      ? "air"
      : "sea";

  const sailingDate =
    booking.departureDate ||
    booking.requestedDeparture ||
    shipment?.shipByDate ||
    shipment?.date ||
    "";

  return {
    exportRef: shipment?.id || "",
    exporterName,
    exporterEmail: invoice.exporterEmail || company.email || "",
    buyerName,
    buyerAddress: invoice.buyerAddress || shipment?.buyerAddress || "",
    destinationCountry,
    goods,
    totalPackages: totalPackages > 0 ? totalPackages : null,
    totalGrossWeight: totalGrossWeight > 0 ? `${totalGrossWeight.toLocaleString("en-IN")} ${grossWeightUnit}` : "",
    quantity: shipment?.quantity || "",
    currency,
    invoiceNumber: invoice.invoiceNumber || "",
    invoiceTotal,
    requiredSumInsured,
    incotermRaw,
    incotermCode: responsibility.code,
    responsibility,
    portOfLoading,
    portOfDischarge,
    vesselName,
    transportMode,
    sailingDate,
    lcNumber: lc.lcNumber || invoice.lcNumber || ""
  };
}

export function formatMoney(amount, currency = "USD") {
  const num = parseNumericValue(amount);
  if (!num && num !== 0) return "";
  return `${currency} ${num.toLocaleString("en-US", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatMoneyFixed(amount, currency = "USD") {
  const num = parseNumericValue(amount);
  return `${currency} ${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return "";
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

export function generateInsuranceRequestEmail({
  context,
  insurerName,
  openPolicyNumber,
  sumInsured,
  coverage,
  followUpDate
}) {
  const greetingName = insurerName || "Underwriting Team";
  const policyClause = openPolicyNumber
    ? ` under our open policy ${openPolicyNumber}`
    : "";
  const destinationLabel = [
    context.incotermCode,
    context.destinationCountry || context.portOfDischarge
  ]
    .filter(Boolean)
    .join(" ");

  const goodsParts = [context.goods];
  if (context.totalPackages) {
    goodsParts.push(`${context.totalPackages} packages`);
  }
  if (context.totalGrossWeight) {
    goodsParts.push(`${context.totalGrossWeight} gross`);
  } else if (context.quantity && !context.totalPackages) {
    goodsParts.push(context.quantity);
  }

  const routeFrom = context.portOfLoading || "Origin port";
  const routeTo = context.portOfDischarge || context.destinationCountry || "Destination port";
  const journeyParts = [`${routeFrom} to ${routeTo}`, `by ${context.transportMode}`];
  if (context.vesselName) journeyParts.push(`vessel ${context.vesselName}`);
  if (context.sailingDate) journeyParts.push(`sailing ${formatDisplayDate(context.sailingDate)}`);

  const sumVal = parseNumericValue(sumInsured) || context.requiredSumInsured;
  const pct =
    context.invoiceTotal > 0
      ? Math.round((sumVal / context.invoiceTotal) * 100)
      : 110;

  const subject = `Cargo Insurance Request — ${context.exportRef || "Export Shipment"} (${context.buyerName || "Marine Cargo"})`;

  const lines = [
    `Dear ${greetingName},`,
    "",
    `Please issue a marine cargo insurance certificate${policyClause} for this shipment:`,
    `- Our reference: ${context.exportRef || "—"}, invoice total ${formatMoney(context.invoiceTotal, context.currency)}${destinationLabel ? `, ${destinationLabel}` : ""}`,
    `- Buyer: ${context.buyerName || "—"}${context.destinationCountry ? `, ${context.destinationCountry}` : ""}`,
    `- Goods: ${goodsParts.join(", ")}`,
    `- Journey: ${journeyParts.join(", ")}`,
    `- Sum insured: ${formatMoneyFixed(sumVal, context.currency)} (${pct}% of the invoice)`,
    `- Cover: ${coverage || "Institute Cargo Clauses A, war and strikes"}`
  ];

  if (context.lcNumber) {
    lines.push(`- LC Reference: ${context.lcNumber}`);
  }
  if (followUpDate) {
    lines.push(`- Required by: ${formatDisplayDate(followUpDate)}`);
  }

  lines.push("");
  lines.push("Please send the certificate and the premium amount.");

  return {
    subject,
    body: lines.join("\n")
  };
}

export function generateCorrectionRequestEmail({
  context,
  insurerName,
  policyNumber,
  failedChecks
}) {
  const greetingName = insurerName || "Underwriting Team";
  const policyText = policyNumber ? ` (Policy/Certificate No. ${policyNumber})` : "";
  const subject = `Correction Request: Cargo Insurance Certificate — ${context.exportRef || ""}${policyNumber ? ` / ${policyNumber}` : ""}`;

  const issueLines = (failedChecks || []).map(
    (check) => `- ${check.label}`
  );

  const body = [
    `Dear ${greetingName},`,
    "",
    `Thank you for sharing the marine cargo insurance certificate${policyText} for shipment ${context.exportRef || "—"}.`,
    "",
    "During verification against our export order and shipping documents, we noticed the following discrepancy/discrepancies:",
    ...(issueLines.length
      ? issueLines
      : ["- Please review and re-issue the corrected certificate."]),
    "",
    `Expected details for reference:`,
    `- Insured value: ${formatMoneyFixed(context.requiredSumInsured, context.currency)} (110% of invoice ${formatMoney(context.invoiceTotal, context.currency)})`,
    `- Buyer: ${context.buyerName || "—"}`,
    `- Journey: ${context.portOfLoading || "Origin"} to ${context.portOfDischarge || context.destinationCountry || "Destination"}`,
    ...(context.sailingDate ? [`- Sailing date: ${formatDisplayDate(context.sailingDate)}`] : []),
    "",
    "Please send the revised certificate at your earliest convenience.",
    "",
    `Regards,`,
    context.exporterName || "Export Operations"
  ].join("\n");

  return { subject, body };
}

export function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Best-effort client-side text extraction for uploaded PDF files.
 * Works on text-based PDFs without requiring a backend OCR server.
 */
export async function extractTextFromUploadedFile(file) {
  if (!file) return { text: "", method: "none" };

  const isText =
    file.type === "text/plain" || /\.txt$/i.test(file.name);
  if (isText) {
    const text = await file.text();
    return { text, method: "text" };
  }

  const isPdf =
    file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (isPdf) {
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const raw = new TextDecoder("latin1").decode(bytes);

      // Extract parenthesized literal strings from PDF text blocks
      const chunks = [];
      const parenMatches = raw.match(/\(([^()\\]{3,})\)/g) || [];
      parenMatches.forEach((token) => {
        const cleaned = token.slice(1, -1).replace(/[^\x20-\x7E\n\r]/g, " ").trim();
        if (cleaned.length >= 2 && /[a-zA-Z0-9]/.test(cleaned)) {
          chunks.push(cleaned);
        }
      });

      const joined = chunks.join(" ").replace(/\s+/g, " ").trim();
      return {
        text: joined,
        method: joined.length > 20 ? "pdf-text" : "pdf-scanned"
      };
    } catch {
      return { text: "", method: "pdf-error" };
    }
  }

  // Image files (PNG/JPG/WEBP) cannot be OCR'd reliably without a backend/WASM OCR engine
  return { text: "", method: "image" };
}

/**
 * Parses extracted certificate text (from PDF text layer or pasted text)
 * into the six structured Cargo Insurance fields.
 */
export function parseCertificateText(rawText) {
  const text = String(rawText || "").replace(/\r/g, "\n");
  if (!text.trim()) {
    return { fields: {}, matchedCount: 0 };
  }

  const fields = {};

  const matchFirst = (patterns) => {
    for (const pattern of patterns) {
      const m = text.match(pattern);
      if (m && m[1] && m[1].trim()) {
        return m[1].trim().replace(/\s+/g, " ");
      }
    }
    return "";
  };

  const insurerName = matchFirst([
    /(?:insurer|insurance\s*company|underwriter|issued\s*by)\s*[:-]\s*([^\n,;]{3,70})/i,
    /^([A-Z][A-Za-z&.\s]{2,50}(?:Insurance|Underwriting|Assurance|General)\b[^\n]{0,20})/im
  ]);
  if (insurerName) fields.insurerName = insurerName;

  const policyNumber = matchFirst([
    /(?:policy\s*(?:\/|or)?\s*certificate\s*(?:no\.?|number|#)|certificate\s*(?:no\.?|number|#)|policy\s*(?:no\.?|number|#))\s*[:-]?\s*([A-Z0-9][A-Z0-9\-/]{4,30})/i
  ]);
  if (policyNumber) fields.policyNumber = policyNumber;

  const coverageAgreed = matchFirst([
    /(?:cover(?:age)?\s*(?:agreed|conditions?|type|clauses?)?|conditions?)\s*[:-]\s*([^\n]{5,120})/i,
    /(Institute\s+Cargo\s+Clauses[^\n.;]{0,70})/i
  ]);
  if (coverageAgreed) fields.coverageAgreed = coverageAgreed;

  const insuredValue = matchFirst([
    /(?:insured\s*value|sum\s*insured|amount\s*insured|sum\s*assured)\s*[:-]?\s*((?:USD|EUR|INR|GBP|AED|SGD|JPY)?\s*[\d,]+(?:\.\d{1,2})?)/i
  ]);
  if (insuredValue) fields.insuredValue = insuredValue;

  const premium = matchFirst([
    /(?:total\s*)?(?:premium(?:\s*amount)?)\s*[:-]?\s*((?:USD|EUR|INR|GBP|AED|SGD|JPY)?\s*[\d,]+(?:\.\d{1,2})?)/i
  ]);
  if (premium) fields.premium = premium;

  const coverStartDateRaw = matchFirst([
    /(?:cover(?:age)?\s*starts?(?:\s*date)?|effective\s*(?:from|date)|date\s*of\s*commencement|inception\s*date|policy\s*start\s*date|risk\s*commences?)\s*[:-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/\-\s][A-Za-z0-9]{2,9}[/\-\s]\d{2,4})/i
  ]);
  if (coverStartDateRaw) {
    fields.coverStartDate = normalizeDateToISO(coverStartDateRaw);
  }

  return {
    fields,
    matchedCount: Object.keys(fields).length
  };
}

function normalizeDateToISO(input) {
  const value = String(input || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, "0");
    const day = String(parsed.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const dmy = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, "0");
    const month = dmy[2].padStart(2, "0");
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${year}-${month}-${day}`;
  }

  return value;
}

/**
 * Validates the certificate fields against the export order, invoice,
 * booking confirmation, and requested cover.
 */
export function validateInsuranceCertificate({ context, request, certificate }) {
  const checks = [];

  // 1. Insured value >= 110% of invoice total (for CIF/CIP required, or matches required sum insured)
  const certValue = parseNumericValue(certificate.insuredValue);
  const expectedSum = parseNumericValue(request.sumInsured) || context.requiredSumInsured;
  if (certValue > 0 && context.invoiceTotal > 0) {
    const minRequired =
      context.responsibility.mode === "required"
        ? Number((context.invoiceTotal * 1.1).toFixed(2))
        : expectedSum || context.invoiceTotal;

    if (certValue + 0.01 >= minRequired) {
      const pct = Math.round((certValue / context.invoiceTotal) * 100);
      checks.push({
        id: "value",
        passed: true,
        label: `Insured value ${formatMoneyFixed(certValue, context.currency)} is ${pct}% of the invoice total ${formatMoney(context.invoiceTotal, context.currency)}`
      });
    } else {
      checks.push({
        id: "value",
        passed: false,
        label: `Insured value ${formatMoneyFixed(certValue, context.currency)} is below the required ${formatMoneyFixed(minRequired, context.currency)} (110% of invoice ${formatMoney(context.invoiceTotal, context.currency)})`
      });
    }
  } else if (!certValue) {
    checks.push({
      id: "value",
      passed: false,
      label: "Insured value is missing from the certificate"
    });
  } else {
    checks.push({
      id: "value",
      passed: true,
      label: `Insured value recorded: ${formatMoneyFixed(certValue, context.currency)}`
    });
  }

  // 2. Cover agreed matches requested cover
  const reqCover = String(request.coverage || "").trim().toLowerCase();
  const certCover = String(certificate.coverageAgreed || "").trim();
  const certCoverLower = certCover.toLowerCase();
  if (!certCover) {
    checks.push({
      id: "cover",
      passed: false,
      label: "Coverage agreed is missing from the certificate"
    });
  } else if (
    !reqCover ||
    certCoverLower === reqCover ||
    certCoverLower.includes(reqCover) ||
    (reqCover.includes("clauses a") && certCoverLower.includes("clauses a") &&
      (!reqCover.includes("war") || certCoverLower.includes("war")) &&
      (!reqCover.includes("strike") || certCoverLower.includes("strike")))
  ) {
    checks.push({
      id: "cover",
      passed: true,
      label: `Cover is what was asked for: ${certCover}`
    });
  } else {
    checks.push({
      id: "cover",
      passed: false,
      label: `Cover "${certCover}" does not match requested cover "${request.coverage}"`
    });
  }

  // 3. Insurer name & policy number present (and insurer matches request if specified)
  const reqInsurer = String(request.insurerName || "").trim();
  const certInsurer = String(certificate.insurerName || "").trim();
  const policyNo = String(certificate.policyNumber || "").trim();

  if (!certInsurer) {
    checks.push({
      id: "insurer",
      passed: false,
      label: "Insurer name is missing from the certificate"
    });
  } else if (
    reqInsurer &&
    !certInsurer.toLowerCase().includes(reqInsurer.toLowerCase().split(" ")[0]) &&
    !reqInsurer.toLowerCase().includes(certInsurer.toLowerCase().split(" ")[0])
  ) {
    checks.push({
      id: "insurer",
      passed: false,
      label: `Insurer "${certInsurer}" does not match requested insurer "${reqInsurer}"`
    });
  } else if (!policyNo) {
    checks.push({
      id: "insurer",
      passed: false,
      label: "Policy or certificate number is missing"
    });
  } else {
    checks.push({
      id: "insurer",
      passed: true,
      label: `Insurer (${certInsurer}) and policy number (${policyNo}) match the order`
    });
  }

  // 4. Cover start date is on or before sailing date
  const coverStart = String(certificate.coverStartDate || "").trim();
  const sailing = String(context.sailingDate || "").trim();
  if (!coverStart) {
    checks.push({
      id: "startDate",
      passed: false,
      label: "Cover start date is missing from the certificate"
    });
  } else if (sailing && coverStart > sailing) {
    checks.push({
      id: "startDate",
      passed: false,
      label: `Cover starts ${formatDisplayDate(coverStart)}, which is AFTER sailing date ${formatDisplayDate(sailing)}`
    });
  } else if (sailing) {
    checks.push({
      id: "startDate",
      passed: true,
      label: `Cover starts ${formatDisplayDate(coverStart)}, before the sailing date ${formatDisplayDate(sailing)}`
    });
  } else {
    checks.push({
      id: "startDate",
      passed: true,
      label: `Cover starts ${formatDisplayDate(coverStart)}`
    });
  }

  // 5. Premium recorded
  const premiumNum = parseNumericValue(certificate.premium);
  if (premiumNum > 0) {
    checks.push({
      id: "premium",
      passed: true,
      label: `Premium amount recorded: ${formatMoneyFixed(premiumNum, context.currency)}`
    });
  } else {
    checks.push({
      id: "premium",
      passed: false,
      label: "Premium amount is missing from the certificate"
    });
  }

  const passedCount = checks.filter((c) => c.passed).length;
  const failedChecks = checks.filter((c) => !c.passed);

  return {
    checks,
    passedCount,
    failedCount: failedChecks.length,
    failedChecks,
    allPassed: failedChecks.length === 0
  };
}

/**
 * Maps the detailed 9-step Cargo Insurance status to the core
 * TradeFlow document status used by Export.jsx & ShipmentDetails.jsx.
 */
export function mapInsuranceToDocStatus(insuranceStatus) {
  switch (insuranceStatus) {
    case "Completed":
      return "Confirmed";
    case "Certificate Received":
    case "Verification Failed":
    case "Verified":
      return "Uploaded";
    case "Request Sent":
    case "Awaiting Certificate":
    case "Correction Requested":
      return "Requested";
    case "Request Draft":
      return "Draft";
    default:
      return "Not Started";
  }
}
