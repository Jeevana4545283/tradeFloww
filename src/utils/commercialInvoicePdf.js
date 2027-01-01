import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const NAVY = [30, 58, 95]; // #1e3a5f
const HEADER_GRAY = [226, 232, 240]; // #e2e8f0
const TOTAL_BG = [241, 245, 249]; // #f1f5f9
const BORDER = [148, 163, 184]; // #94a3b8
const TEXT_DARK = [15, 23, 42]; // #0f172a
const TEXT_MUTED = [71, 85, 105]; // #475569

const CURRENCY_NAMES = {
  USD: ["US Dollars", "Cents"],
  EUR: ["Euros", "Cents"],
  INR: ["Indian Rupees", "Paise"],
  GBP: ["British Pounds", "Pence"],
  AED: ["UAE Dirhams", "Fils"],
  SGD: ["Singapore Dollars", "Cents"],
  JPY: ["Japanese Yen", ""]
};

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen"
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const chunkToWords = (num) => {
  if (num === 0) return "";
  if (num < 20) return ONES[num];
  if (num < 100) return `${TENS[Math.floor(num / 10)]}${num % 10 ? " " + ONES[num % 10] : ""}`;
  return `${ONES[Math.floor(num / 100)]} Hundred${num % 100 ? " " + chunkToWords(num % 100) : ""}`;
};

const numberToWords = (amount) => {
  const num = Math.floor(Math.abs(Number(amount || 0)));
  if (!Number.isFinite(num) || num === 0) return "Zero";
  const units = ["", "Thousand", "Million", "Billion"];
  let n = num;
  let i = 0;
  const parts = [];
  while (n > 0 && i < units.length) {
    const rem = n % 1000;
    if (rem > 0) {
      parts.unshift(`${chunkToWords(rem)}${units[i] ? " " + units[i] : ""}`);
    }
    n = Math.floor(n / 1000);
    i += 1;
  }
  return parts.join(" ").trim();
};

const amountInWords = (value, currency = "USD") => {
  const num = Number(value || 0);
  if (!Number.isFinite(num) || num <= 0) return "—";
  const whole = Math.floor(num);
  const cents = Math.round((num - whole) * 100);
  const [majorName, minorName] = CURRENCY_NAMES[currency] || [currency, "Cents"];
  const majorWords = numberToWords(whole);
  if (cents > 0 && minorName) {
    return `${majorName} ${majorWords} and ${minorName} ${numberToWords(cents)} Only`;
  }
  return `${majorName} ${majorWords} Only`;
};

const formatDateDisplay = (value) => {
  const str = String(value || "").trim();
  if (!str) return "—";
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return str;
  const date = new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00`);
  if (Number.isNaN(date.getTime())) return str;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

const formatMoney = (value) => {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return "0.00";
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

const formatQty = (value) => {
  const num = Number(value || 0);
  if (!Number.isFinite(num) || value === "" || value === null || value === undefined) {
    return String(value || "0");
  }
  return num.toLocaleString("en-US", { maximumFractionDigits: 3 });
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const parseNumeric = (value) => {
  const match = String(value ?? "").replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
};

const getCompanyDetails = (shipment) => {
  try {
    const stored = JSON.parse(localStorage.getItem("tradeflow_company_details") || "{}");
    return { ...stored, ...(shipment?.companyDetails || {}) };
  } catch {
    return shipment?.companyDetails || {};
  }
};

const extractCommercialInvoiceData = (draftData = {}, shipment = {}) => {
  const company = getCompanyDetails(shipment);
  const packingDoc = shipment?.documents?.E11?.data || {};
  const bookingDoc = shipment?.documents?.E12?.data || {};
  const blRecord = shipment?.documents?.E19 || shipment?.documents?.E18 || {};
  const blData = blRecord.reviewData || blRecord.data || {};
  const containers = Array.isArray(blRecord.containers) ? blRecord.containers : [];

  const currency = draftData.currency || shipment?.currency || "USD";
  const incotermFull = draftData.deliveryTerms || shipment?.incoterm || "—";
  const incotermCodeMatch = String(incotermFull).toUpperCase().match(/\b(EXW|FCA|CPT|CIP|DAP|DPU|DDP|FAS|FOB|CFR|CIF)\b/);
  const incotermCode = incotermCodeMatch ? incotermCodeMatch[1] : "TOTAL";

  const rawLines =
    Array.isArray(draftData.productLines) && draftData.productLines.length > 0
      ? draftData.productLines
      : Array.isArray(shipment?.orders) && shipment.orders.length > 0
        ? shipment.orders.map((o) => ({
            productName: [o.product, o.description].filter(Boolean).join(" — "),
            hsCode: o.hsCode || "",
            quantity: o.quantity,
            unit: o.unit,
            unitPrice: o.unitPrice,
            lineTotal: Number(o.quantity || 0) * Number(o.unitPrice || 0)
          }))
        : [
            {
              productName: shipment?.product || "—",
              hsCode: "",
              quantity: parseNumeric(shipment?.quantity) || 0,
              unit: String(shipment?.quantity || "").replace(/[\d.\s,]/g, "").trim() || "PCS",
              unitPrice: 0,
              lineTotal: Number(shipment?.value || 0)
            }
          ];

  const productLines = rawLines.map((line) => {
    const qty = Number(line.quantity || 0);
    const rate = Number(line.unitPrice || 0);
    const amount =
      line.lineTotal !== undefined && line.lineTotal !== "" && Number.isFinite(Number(line.lineTotal))
        ? Number(line.lineTotal)
        : qty * rate;
    return {
      description: line.productName || line.product || "—",
      hsCode: line.hsCode || "—",
      quantity: qty,
      unit: line.unit || "PCS",
      rate,
      amount: Number.isFinite(amount) ? amount : 0
    };
  });

  const totalQty = productLines.reduce((sum, l) => sum + Number(l.quantity || 0), 0);
  const goodsTotal = productLines.reduce((sum, l) => sum + Number(l.amount || 0), 0);
  const freight = Number(draftData.freightCharges || 0);
  const insurance = Number(draftData.insuranceCharges || 0);
  const grandTotal = goodsTotal + freight + insurance;
  const fobValue = incotermCode === "FOB" ? goodsTotal : Math.max(0, goodsTotal);

  // Packing weights summary from E11
  const packingLines = Array.isArray(packingDoc.productLines) ? packingDoc.productLines : [];
  const totalNet = packingLines.reduce((sum, l) => sum + parseNumeric(l.netWeight), 0);
  const totalGross = packingLines.reduce((sum, l) => sum + parseNumeric(l.grossWeight), 0);
  const totalPkgs = packingLines.reduce((sum, l) => sum + parseNumeric(l.packageCount), 0);
  const totalCbm = packingLines.reduce((sum, l) => sum + parseNumeric(l.volume), 0);

  const firstContainer = containers[0];
  const containerSeal = firstContainer
    ? `${firstContainer.containerNumber || ""}${firstContainer.containerSize ? ` (${firstContainer.containerSize})` : ""}${firstContainer.sealNumber ? ` / ${firstContainer.sealNumber}` : ""}`
    : draftData.containerSeal || "—";

  const exporterAddress =
    draftData.exporterAddress ||
    [company.addressLine1, company.addressLine2, company.city, company.state, company.pinCode, company.country]
      .filter(Boolean)
      .join(", ");

  const declarations = [];
  if (draftData.gstExportType === "With Payment of IGST") {
    declarations.push(
      `1. SUPPLY MEANT FOR EXPORT ON PAYMENT OF IGST.${draftData.igstRate ? ` IGST Rate: ${draftData.igstRate}%.` : ""}${draftData.igstAmount ? ` IGST Amount: ${draftData.igstAmount}.` : ""}`
    );
  } else {
    declarations.push(
      `1. SUPPLY MEANT FOR EXPORT UNDER LETTER OF UNDERTAKING (LUT) WITHOUT PAYMENT OF IGST.${draftData.lutArn ? ` LUT ARN: ${draftData.lutArn}.` : ""}`
    );
  }
  if (draftData.rodtepDeclaration === "Yes" || draftData.drawbackClaim === "Yes") {
    const schemes = [
      draftData.rodtepDeclaration === "Yes" ? "RoDTEP" : "",
      draftData.drawbackClaim === "Yes" ? "Duty Drawback" : ""
    ].filter(Boolean);
    declarations.push(`2. We intend to claim rewards under the ${schemes.join(" and ")} scheme.`);
  }
  declarations.push(
    `${declarations.length + 1}. We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.`
  );

  return {
    invoiceNumber: draftData.invoiceNumber || `INV-${String(shipment?.id || "").slice(-6)}`,
    invoiceDate: formatDateDisplay(draftData.invoiceDate),
    buyerOrderNo: draftData.buyerOrderNo || shipment?.documents?.E06?.data?.poNumber || "—",
    lcNumber: draftData.lcNumber || shipment?.documents?.E09?.data?.lcNumber || "—",
    exporter: {
      name: draftData.exporterName || company.companyName || "EXPORTER",
      address: exporterAddress || "—",
      phone: draftData.exporterPhone || company.phone || "",
      email: draftData.exporterEmail || company.email || "",
      iec: draftData.exporterIEC || company.iecNumber || "",
      gstin: draftData.exporterGSTIN || company.gstin || "",
      adCode: company.adCode || ""
    },
    consignee: draftData.consignee || draftData.buyerName || shipment?.buyer || "—",
    buyerName: draftData.buyerName || shipment?.buyer || "—",
    buyerAddress: draftData.buyerAddress || "—",
    preCarriageBy: draftData.preCarriageBy || "Road",
    placeOfReceipt: draftData.placeOfReceipt || company.city || "—",
    countryOfOrigin: draftData.countryOfOrigin || company.country || "India",
    destinationCountry: draftData.destinationCountry || shipment?.country || "—",
    vesselVoyage:
      draftData.vesselVoyage ||
      [blData.vesselName, blData.voyageNumber].filter(Boolean).join(" / ") ||
      bookingDoc.vesselName ||
      "—",
    portOfLoading: draftData.portOfLoading || blData.portOfLoading || bookingDoc.portOfLoading || "—",
    portOfDischarge: draftData.destinationPort || blData.portOfDischarge || shipment?.destinationPort || "—",
    finalDestination: draftData.destinationPort || shipment?.destinationPort || draftData.destinationCountry || "—",
    incotermFull,
    incotermCode,
    paymentTerms: draftData.paymentTerms || shipment?.payment || "—",
    containerSeal,
    currency,
    productLines,
    totalQty,
    marksAndNumbers: draftData.marksAndNumbers || "",
    fobValue,
    freight,
    insurance,
    grandTotal,
    amountWords: amountInWords(grandTotal, currency),
    netWeight: totalNet > 0 ? `${totalNet.toLocaleString("en-US", { maximumFractionDigits: 2 })} kg` : "—",
    grossWeight: totalGross > 0 ? `${totalGross.toLocaleString("en-US", { maximumFractionDigits: 2 })} kg` : "—",
    numPackages: totalPkgs > 0 ? `${totalPkgs} packages` : "—",
    measurement: totalCbm > 0 ? `${totalCbm.toFixed(2)} CBM` : "—",
    declarations,
    bank: {
      bankName: company.bankName || "",
      bankBranch: company.bankBranch || "",
      accountNumber: company.accountNumber || "",
      swiftCode: company.swiftCode || ""
    },
    shipmentId: shipment?.id || ""
  };
};

export const downloadCommercialInvoicePdf = (draftData = {}, shipment = {}) => {
  const data = extractCommercialInvoiceData(draftData, shipment);
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  let y = 12;

  // --- DARK BLUE BANNER ---
  doc.setFillColor(...NAVY);
  doc.rect(margin, y, contentWidth, 16, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.setTextColor(255, 255, 255);
  doc.text("COMMERCIAL INVOICE (EXPORT)", margin + 4, y + 7.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(226, 232, 240);
  const sub = [
    data.shipmentId ? `Shipment: ${data.shipmentId}` : "",
    data.lcNumber && data.lcNumber !== "—" ? `LC: ${data.lcNumber}` : "",
    data.buyerOrderNo && data.buyerOrderNo !== "—" ? `Order Ref: ${data.buyerOrderNo}` : ""
  ].filter(Boolean).join("  |  ") || "Export Commercial Invoice";
  doc.text(sub, margin + 4, y + 12.8);
  y += 16;

  // Helper for bordered info cell
  const cell = (x, cy, w, h, label, lines, opts = {}) => {
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.2);
    doc.rect(x, cy, w, h, "S");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.2);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(label.toUpperCase(), x + 2, cy + 3.4);
    let ty = cy + 7.2;
    lines.filter(Boolean).forEach((ln, idx) => {
      doc.setFont("helvetica", opts.boldFirst && idx === 0 ? "bold" : opts.boldAll ? "bold" : "normal");
      doc.setFontSize(opts.fontSize || 7.6);
      doc.setTextColor(...TEXT_DARK);
      const wrapped = doc.splitTextToSize(String(ln), w - 4);
      doc.text(wrapped, x + 2, ty);
      ty += wrapped.length * 3.4;
    });
  };

  // --- BLOCK 1: EXPORTER | INVOICE/ORDER/LC ---
  const half = contentWidth / 2;
  const qtr = contentWidth / 4;
  const b1h = 26;
  const exporterLines = [
    data.exporter.name.toUpperCase(),
    data.exporter.address,
    [data.exporter.phone ? `Tel: ${data.exporter.phone}` : "", data.exporter.email].filter(Boolean).join("  "),
    [
      data.exporter.iec ? `IEC: ${data.exporter.iec}` : "",
      data.exporter.gstin ? `GSTIN: ${data.exporter.gstin}` : "",
      data.exporter.adCode ? `AD Code: ${data.exporter.adCode}` : ""
    ].filter(Boolean).join("  ")
  ];
  cell(margin, y, half, b1h, "Exporter", exporterLines, { boldFirst: true, fontSize: 7.4 });
  cell(margin + half, y, qtr, b1h / 2, "Invoice No.", [data.invoiceNumber], { boldAll: true, fontSize: 7.8 });
  cell(margin + half + qtr, y, qtr, b1h / 2, "Date", [data.invoiceDate], { fontSize: 7.8 });
  cell(margin + half, y + b1h / 2, qtr, b1h / 2, "Buyer's Order No. & Date", [data.buyerOrderNo], { fontSize: 7.2 });
  cell(margin + half + qtr, y + b1h / 2, qtr, b1h / 2, "LC No. & Date", [data.lcNumber], { fontSize: 7.2 });
  y += b1h;

  // --- BLOCK 2: CONSIGNEE | BUYER / NOTIFY ---
  const b2h = 20;
  cell(margin, y, half, b2h, "Consignee", [data.consignee], { boldFirst: true });
  cell(margin + half, y, half, b2h, "Buyer (If Other Than Consignee) / Notify", [
    data.buyerName.toUpperCase(),
    data.buyerAddress
  ], { boldFirst: true, fontSize: 7.4 });
  y += b2h;

  // --- BLOCK 3: 4-COL ROUTING ---
  const b3h = 11.5;
  cell(margin, y, qtr, b3h, "Pre-Carriage By", [data.preCarriageBy]);
  cell(margin + qtr, y, qtr, b3h, "Place of Receipt", [data.placeOfReceipt]);
  cell(margin + qtr * 2, y, qtr, b3h, "Country of Origin of Goods", [data.countryOfOrigin]);
  cell(margin + qtr * 3, y, qtr, b3h, "Country of Final Destination", [data.destinationCountry]);
  y += b3h;

  // --- BLOCK 4: VESSEL | POL | TERMS ---
  const b4h = 13.5;
  cell(margin, y, qtr, b4h, "Vessel / Voyage", [data.vesselVoyage]);
  cell(margin + qtr, y, qtr, b4h, "Port of Loading", [data.portOfLoading]);
  cell(margin + qtr * 2, y, half, b4h, "Terms of Delivery & Payment", [
    `${data.incotermFull} (Incoterms 2020)`,
    data.paymentTerms
  ], { fontSize: 7.3 });
  y += b4h;

  // --- BLOCK 5: POD | FINAL DEST | CONTAINER | CURRENCY ---
  const b5h = 11.5;
  cell(margin, y, qtr, b5h, "Port of Discharge", [data.portOfDischarge]);
  cell(margin + qtr, y, qtr, b5h, "Final Destination", [data.finalDestination]);
  cell(margin + qtr * 2, y, qtr, b5h, "Container / Seal", [data.containerSeal], { fontSize: 7 });
  cell(margin + qtr * 3, y, qtr, b5h, "Currency", [data.currency], { boldAll: true });
  y += b5h;

  // --- GOODS TABLE ---
  const marksLine = [
    data.marksAndNumbers ? `Marks & Nos: ${data.marksAndNumbers}` : "",
    data.numPackages !== "—" ? `Total ${data.numPackages}` : ""
  ].filter(Boolean).join(". ") || "Total";

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 16 },
    theme: "grid",
    head: [[
      "S.No",
      "Description of Goods",
      "ITC-HS Code",
      "Qty",
      "Unit",
      `Rate (${data.currency})`,
      `Amount (${data.currency})`
    ]],
    body: [
      ...data.productLines.map((l, idx) => [
        String(idx + 1),
        l.description,
        l.hsCode,
        formatQty(l.quantity),
        l.unit,
        formatMoney(l.rate),
        formatMoney(l.amount)
      ]),
      [
        { content: "", styles: { fillColor: TOTAL_BG } },
        { content: marksLine, styles: { fillColor: TOTAL_BG, fontStyle: "bold" } },
        { content: "", styles: { fillColor: TOTAL_BG } },
        { content: formatQty(data.totalQty), styles: { fillColor: TOTAL_BG, fontStyle: "bold", halign: "right" } },
        { content: "", styles: { fillColor: TOTAL_BG } },
        { content: data.incotermCode, styles: { fillColor: TOTAL_BG, fontStyle: "bold", halign: "center" } },
        { content: formatMoney(data.grandTotal), styles: { fillColor: TOTAL_BG, fontStyle: "bold", halign: "right" } }
      ]
    ],
    headStyles: {
      fillColor: HEADER_GRAY,
      textColor: TEXT_DARK,
      fontStyle: "bold",
      fontSize: 7.4,
      lineColor: BORDER,
      lineWidth: 0.2,
      cellPadding: 2.3
    },
    styles: {
      fontSize: 7.6,
      cellPadding: 2.3,
      lineColor: BORDER,
      lineWidth: 0.2,
      textColor: TEXT_DARK,
      overflow: "linebreak",
      valign: "top"
    },
    columnStyles: {
      0: { cellWidth: 11, halign: "center" },
      1: { cellWidth: "auto" },
      2: { cellWidth: 22, halign: "center" },
      3: { cellWidth: 19, halign: "right" },
      4: { cellWidth: 13, halign: "center" },
      5: { cellWidth: 23, halign: "right" },
      6: { cellWidth: 25, halign: "right" }
    }
  });

  y = doc.lastAutoTable.finalY;

  if (y + 82 > doc.internal.pageSize.getHeight() - 10) {
    doc.addPage();
    y = 14;
  }

  // --- FINANCIAL ROW ---
  const fh = 12;
  cell(margin, y, qtr, fh, "FOB Value", [`${data.currency} ${formatMoney(data.fobValue)}`]);
  cell(margin + qtr, y, qtr, fh, "Freight", [`${data.currency} ${formatMoney(data.freight)}`]);
  cell(margin + qtr * 2, y, qtr, fh, "Insurance", [`${data.currency} ${formatMoney(data.insurance)}`]);
  cell(margin + qtr * 3, y, qtr, fh, `Total ${data.incotermCode} Value`, [`${data.currency} ${formatMoney(data.grandTotal)}`], { boldAll: true });
  y += fh;

  // --- AMOUNT IN WORDS ---
  const awh = 11.5;
  cell(margin, y, contentWidth, awh, "Amount in Words", [data.amountWords], { fontSize: 7.8 });
  y += awh;

  // --- WEIGHTS / PACKAGES ---
  const wh = 12;
  cell(margin, y, qtr, wh, "Net Weight", [data.netWeight]);
  cell(margin + qtr, y, qtr, wh, "Gross Weight", [data.grossWeight]);
  cell(margin + qtr * 2, y, qtr, wh, "No. of Packages", [data.numPackages]);
  cell(margin + qtr * 3, y, qtr, wh, "Measurement", [data.measurement]);
  y += wh;

  // --- DECLARATIONS ---
  const declText = data.declarations.join("\n");
  const declLines = doc.splitTextToSize(declText, contentWidth - 4);
  const dh = Math.max(18, declLines.length * 3.6 + 7);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.2);
  doc.rect(margin, y, contentWidth, dh, "S");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.2);
  doc.setTextColor(...TEXT_MUTED);
  doc.text("DECLARATIONS", margin + 2, y + 3.4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...TEXT_DARK);
  doc.text(declLines, margin + 2, y + 7.4);
  y += dh;

  // --- BANK DETAILS & SIGNATORY ---
  const sh = 24;
  const bankLine = [
    data.bank.bankName ? `${data.bank.bankName}` : "",
    data.bank.bankBranch ? `${data.bank.bankBranch}` : "",
    data.bank.accountNumber ? `A/c No. ${data.bank.accountNumber}` : "",
    data.bank.swiftCode ? `SWIFT ${data.bank.swiftCode}` : ""
  ].filter(Boolean).join(", ");

  doc.rect(margin, y, half, sh, "S");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...TEXT_DARK);
  const bLines = doc.splitTextToSize(
    `Bank details for remittance: ${bankLine || "As per exporter company setup."}`,
    half - 4
  );
  doc.text(bLines, margin + 2, y + 5.5);

  doc.rect(margin + half, y, half, sh, "S");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.text(`For ${data.exporter.name.toUpperCase()}`, margin + half + 3, y + 5.5);
  doc.setFont("helvetica", "normal");
  doc.text("Authorised Signatory", margin + half + 3, y + sh - 4.5);

  const pageCount = doc.internal.getNumberOfPages();
  if (pageCount > 1) {
    for (let i = 1; i <= pageCount; i += 1) {
      doc.setPage(i);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...TEXT_MUTED);
      doc.text(
        `Commercial Invoice ${data.invoiceNumber}  ·  Page ${i} of ${pageCount}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 6,
        { align: "center" }
      );
    }
  }

  const safeName = String(data.invoiceNumber || "INV").replace(/[^a-zA-Z0-9_-]/g, "_");
  doc.save(`Commercial_Invoice_${safeName}.pdf`);
};

export const printCommercialInvoice = (draftData = {}, shipment = {}) => {
  const data = extractCommercialInvoiceData(draftData, shipment);
  const printWindow = window.open("", "_blank", "width=940,height=740");
  if (!printWindow) {
    alert("Please allow pop-ups in your browser to print the Commercial Invoice.");
    return;
  }

  const rowsHtml = data.productLines
    .map(
      (l, idx) => `
      <tr>
        <td style="text-align:center">${idx + 1}</td>
        <td>${escapeHtml(l.description)}</td>
        <td style="text-align:center">${escapeHtml(l.hsCode)}</td>
        <td style="text-align:right">${escapeHtml(formatQty(l.quantity))}</td>
        <td style="text-align:center">${escapeHtml(l.unit)}</td>
        <td style="text-align:right">${escapeHtml(formatMoney(l.rate))}</td>
        <td style="text-align:right">${escapeHtml(formatMoney(l.amount))}</td>
      </tr>`
    )
    .join("");

  const marksLine = [
    data.marksAndNumbers ? `Marks & Nos: ${data.marksAndNumbers}` : "",
    data.numPackages !== "—" ? `Total ${data.numPackages}` : ""
  ].filter(Boolean).join(". ") || "Total";

  const bankLine = [
    data.bank.bankName,
    data.bank.bankBranch,
    data.bank.accountNumber ? `A/c No. ${data.bank.accountNumber}` : "",
    data.bank.swiftCode ? `SWIFT ${data.bank.swiftCode}` : ""
  ].filter(Boolean).join(", ");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Commercial Invoice - ${escapeHtml(data.invoiceNumber)}</title>
  <style>
    @page { size: A4 portrait; margin: 11mm; }
    * { box-sizing: border-box; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .banner {
      background: #1e3a5f;
      color: #ffffff;
      padding: 12px 14px;
    }
    .banner h1 { margin: 0 0 3px; font-size: 16px; letter-spacing: 0.4px; }
    .banner p { margin: 0; font-size: 10px; color: #e2e8f0; }
    .grid { display: grid; width: 100%; }
    .g-2 { grid-template-columns: 1fr 1fr; }
    .g-4 { grid-template-columns: repeat(4, 1fr); }
    .g-1-1-2 { grid-template-columns: 1fr 1fr 2fr; }
    .cell {
      border: 1px solid #94a3b8;
      border-top: none;
      border-left: none;
      padding: 6px 8px;
      font-size: 10.2px;
      line-height: 1.38;
    }
    .cell-left { border-left: 1px solid #94a3b8; }
    .lbl {
      display: block;
      font-size: 8.2px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    .nested-2x2 { display: grid; grid-template-columns: 1fr 1fr; }
    .nested-2x2 .cell { border-bottom: 1px solid #94a3b8; }
    table.goods { width: 100%; border-collapse: collapse; }
    table.goods thead { display: table-header-group; }
    table.goods tr { break-inside: avoid; page-break-inside: avoid; }
    table.goods th {
      background: #e2e8f0;
      color: #0f172a;
      font-size: 9.2px;
      font-weight: 700;
      padding: 6px 5px;
      border: 1px solid #94a3b8;
      border-top: none;
      text-align: left;
    }
    table.goods td {
      font-size: 10px;
      padding: 6px 5px;
      border: 1px solid #94a3b8;
      vertical-align: top;
      word-break: break-word;
    }
    table.goods tr.sum td { background: #f1f5f9; font-weight: 700; }
    .keep { break-inside: avoid; page-break-inside: avoid; }
  </style>
</head>
<body>
  <div class="banner">
    <h1>COMMERCIAL INVOICE (EXPORT)</h1>
    <p>${escapeHtml([
      data.shipmentId ? `Shipment: ${data.shipmentId}` : "",
      data.lcNumber && data.lcNumber !== "—" ? `LC: ${data.lcNumber}` : "",
      data.buyerOrderNo && data.buyerOrderNo !== "—" ? `Order Ref: ${data.buyerOrderNo}` : ""
    ].filter(Boolean).join("  |  ") || "Export Commercial Invoice")}</p>
  </div>

  <div class="grid g-2">
    <div class="cell cell-left">
      <span class="lbl">Exporter</span>
      <strong>${escapeHtml(data.exporter.name.toUpperCase())}</strong><br />
      ${escapeHtml(data.exporter.address)}<br />
      ${escapeHtml([data.exporter.phone ? `Tel: ${data.exporter.phone}` : "", data.exporter.email].filter(Boolean).join("  "))}<br />
      ${escapeHtml([
        data.exporter.iec ? `IEC: ${data.exporter.iec}` : "",
        data.exporter.gstin ? `GSTIN: ${data.exporter.gstin}` : "",
        data.exporter.adCode ? `AD Code: ${data.exporter.adCode}` : ""
      ].filter(Boolean).join("  "))}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;">
      <div class="cell"><span class="lbl">Invoice No.</span><strong>${escapeHtml(data.invoiceNumber)}</strong></div>
      <div class="cell"><span class="lbl">Date</span>${escapeHtml(data.invoiceDate)}</div>
      <div class="cell"><span class="lbl">Buyer's Order No. & Date</span>${escapeHtml(data.buyerOrderNo)}</div>
      <div class="cell"><span class="lbl">LC No. & Date</span>${escapeHtml(data.lcNumber)}</div>
    </div>
  </div>

  <div class="grid g-2">
    <div class="cell cell-left" style="min-height:52px">
      <span class="lbl">Consignee</span>
      <strong>${escapeHtml(data.consignee)}</strong>
    </div>
    <div class="cell" style="min-height:52px">
      <span class="lbl">Buyer (If Other Than Consignee) / Notify</span>
      <strong>${escapeHtml(data.buyerName.toUpperCase())}</strong><br />
      ${escapeHtml(data.buyerAddress)}
    </div>
  </div>

  <div class="grid g-4">
    <div class="cell cell-left"><span class="lbl">Pre-Carriage By</span>${escapeHtml(data.preCarriageBy)}</div>
    <div class="cell"><span class="lbl">Place of Receipt</span>${escapeHtml(data.placeOfReceipt)}</div>
    <div class="cell"><span class="lbl">Country of Origin of Goods</span>${escapeHtml(data.countryOfOrigin)}</div>
    <div class="cell"><span class="lbl">Country of Final Destination</span>${escapeHtml(data.destinationCountry)}</div>
  </div>

  <div class="grid g-1-1-2">
    <div class="cell cell-left"><span class="lbl">Vessel / Voyage</span>${escapeHtml(data.vesselVoyage)}</div>
    <div class="cell"><span class="lbl">Port of Loading</span>${escapeHtml(data.portOfLoading)}</div>
    <div class="cell"><span class="lbl">Terms of Delivery & Payment</span>${escapeHtml(data.incotermFull)} (Incoterms 2020)<br />${escapeHtml(data.paymentTerms)}</div>
  </div>

  <div class="grid g-4">
    <div class="cell cell-left"><span class="lbl">Port of Discharge</span>${escapeHtml(data.portOfDischarge)}</div>
    <div class="cell"><span class="lbl">Final Destination</span>${escapeHtml(data.finalDestination)}</div>
    <div class="cell"><span class="lbl">Container / Seal</span>${escapeHtml(data.containerSeal)}</div>
    <div class="cell"><span class="lbl">Currency</span><strong>${escapeHtml(data.currency)}</strong></div>
  </div>

  <table class="goods">
    <thead>
      <tr>
        <th style="width:36px;text-align:center">S.No</th>
        <th>Description of Goods</th>
        <th style="width:76px;text-align:center">ITC-HS Code</th>
        <th style="width:66px;text-align:right">Qty</th>
        <th style="width:48px;text-align:center">Unit</th>
        <th style="width:82px;text-align:right">Rate (${escapeHtml(data.currency)})</th>
        <th style="width:86px;text-align:right">Amount (${escapeHtml(data.currency)})</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
      <tr class="sum">
        <td></td>
        <td>${escapeHtml(marksLine)}</td>
        <td></td>
        <td style="text-align:right">${escapeHtml(formatQty(data.totalQty))}</td>
        <td></td>
        <td style="text-align:center">${escapeHtml(data.incotermCode)}</td>
        <td style="text-align:right">${escapeHtml(formatMoney(data.grandTotal))}</td>
      </tr>
    </tbody>
  </table>

  <div class="keep">
    <div class="grid g-4">
      <div class="cell cell-left"><span class="lbl">FOB Value</span>${escapeHtml(data.currency)} ${escapeHtml(formatMoney(data.fobValue))}</div>
      <div class="cell"><span class="lbl">Freight</span>${escapeHtml(data.currency)} ${escapeHtml(formatMoney(data.freight))}</div>
      <div class="cell"><span class="lbl">Insurance</span>${escapeHtml(data.currency)} ${escapeHtml(formatMoney(data.insurance))}</div>
      <div class="cell"><span class="lbl">Total ${escapeHtml(data.incotermCode)} Value</span><strong>${escapeHtml(data.currency)} ${escapeHtml(formatMoney(data.grandTotal))}</strong></div>
    </div>

    <div class="cell cell-left">
      <span class="lbl">Amount in Words</span>
      ${escapeHtml(data.amountWords)}
    </div>

    <div class="grid g-4">
      <div class="cell cell-left"><span class="lbl">Net Weight</span>${escapeHtml(data.netWeight)}</div>
      <div class="cell"><span class="lbl">Gross Weight</span>${escapeHtml(data.grossWeight)}</div>
      <div class="cell"><span class="lbl">No. of Packages</span>${escapeHtml(data.numPackages)}</div>
      <div class="cell"><span class="lbl">Measurement</span>${escapeHtml(data.measurement)}</div>
    </div>

    <div class="cell cell-left">
      <span class="lbl">Declarations</span>
      ${data.declarations.map(d => escapeHtml(d)).join("<br />")}
    </div>

    <div class="grid g-2">
      <div class="cell cell-left" style="min-height:76px">
        Bank details for remittance: ${escapeHtml(bankLine || "As per exporter company setup.")}
      </div>
      <div class="cell" style="min-height:76px;display:flex;flex-direction:column;justify-content:space-between">
        <strong>For ${escapeHtml(data.exporter.name.toUpperCase())}</strong>
        <span>Authorised Signatory</span>
      </div>
    </div>
  </div>

  <script>
    window.onload = function() {
      window.focus();
      window.print();
    };
  </script>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
};
