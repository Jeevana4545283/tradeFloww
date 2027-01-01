import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const NAVY = [26, 54, 93]; // #1a365d
const SLATE_BG = [241, 245, 249]; // #f1f5f9
const BORDER = [203, 213, 225]; // #cbd5e1
const TEXT_DARK = [30, 41, 59]; // #1e293b
const TEXT_MUTED = [71, 85, 105]; // #475569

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

const buildLineItems = (formData = {}, shipment = {}) => {
  if (Array.isArray(formData.productLines) && formData.productLines.length > 0) {
    return formData.productLines.map((line) => {
      const qty = Number(line.quantity || 0);
      const rate = Number(line.unitPrice || 0);
      const amount = Number.isFinite(Number(line.lineTotal)) && line.lineTotal !== ""
        ? Number(line.lineTotal)
        : qty * rate;
      return {
        hsCode: line.hsCode || formData.hsCode || "—",
        description: [line.productName || line.product, line.description || line.productDescription]
          .filter(Boolean)
          .join(" — "),
        quantity: line.quantity || 0,
        unit: line.unit || "PCS",
        unitPrice: rate,
        amount: Number.isFinite(amount) ? amount : 0
      };
    });
  }

  if (Array.isArray(shipment?.orders) && shipment.orders.length > 0) {
    return shipment.orders.map((order) => {
      const qty = Number(order.quantity || 0);
      const rate = Number(order.unitPrice || 0);
      const amount = qty * rate;
      return {
        hsCode: order.hsCode || formData.hsCode || "—",
        description: [order.product || order.productName, order.description]
          .filter(Boolean)
          .join(" — "),
        quantity: order.quantity || 0,
        unit: order.unit || "MT",
        unitPrice: rate,
        amount: Number.isFinite(amount) ? amount : 0
      };
    });
  }

  const qty = Number(formData.quantity || 0);
  const rate = Number(formData.unitPrice || 0);
  const amount =
    formData.totalAmount !== "" && formData.totalAmount !== undefined
      ? Number(formData.totalAmount)
      : qty * rate;

  return [
    {
      hsCode: formData.hsCode || "—",
      description: [formData.productName, formData.productDescription]
        .filter(Boolean)
        .join(" — ") || "—",
      quantity: formData.quantity || 0,
      unit: formData.unit || "PCS",
      unitPrice: rate,
      amount: Number.isFinite(amount) ? amount : 0
    }
  ];
};

const extractInvoiceData = (formData = {}, shipment = {}) => {
  const poDoc = shipment?.documents?.E06?.data || {};
  const contractDoc = shipment?.documents?.E08?.data || {};
  const company = shipment?.companyDetails || {};

  const currency = formData.currency || shipment?.currency || "USD";
  const lineItems = buildLineItems(formData, shipment);
  const subtotal = lineItems.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const shippingCharges = Number(formData.shippingCharges || 0);
  const insuranceCharges = Number(formData.insuranceCharges || 0);
  const total = subtotal + shippingCharges + insuranceCharges;

  const exporterName = formData.exporterName || company.companyName || "EXPORTER";
  const exporterAddress =
    formData.exporterAddress ||
    [company.addressLine1, company.addressLine2, company.city, company.state, company.pinCode, company.country]
      .filter(Boolean)
      .join(", ");

  const poContractRef =
    formData.poNumber ||
    poDoc.poNumber ||
    contractDoc.contractNumber ||
    shipment?.id ||
    "—";

  const paymentTermsText = [
    formData.paymentTerms || shipment?.payment || "—",
    formData.creditPeriodDays ? `(${formData.creditPeriodDays} days)` : ""
  ]
    .filter(Boolean)
    .join(" ");

  return {
    piNumber: formData.invoiceNumber || `PI-${String(shipment?.id || "").slice(-6)}`,
    piDate: formatDateDisplay(formData.invoiceDate),
    validUntil: formatDateDisplay(formData.validityDate),
    poContractRef,
    currency,
    exporter: {
      name: exporterName,
      address: exporterAddress || "—",
      phone: formData.exporterPhone || company.phone || "",
      email: formData.exporterEmail || company.email || "",
      iec: formData.exporterIEC || company.iecNumber || ""
    },
    buyer: {
      name: formData.buyerName || shipment?.buyer || "—",
      address: formData.buyerAddress || "—",
      phone: formData.buyerPhone || shipment?.buyerPhone || "",
      email: formData.buyerEmail || shipment?.buyerEmail || "",
      country: formData.destinationCountry || shipment?.country || ""
    },
    notifyParty: {
      name: formData.notifyPartyName || formData.buyerName || shipment?.buyer || "Same as Buyer / Consignee",
      address: formData.notifyPartyAddress || formData.buyerAddress || "",
      phone: formData.notifyPartyPhone || shipment?.buyerPhone || "",
      email: formData.notifyPartyEmail || shipment?.buyerEmail || ""
    },
    shipmentDetails: [
      ["Incoterms 2020", formData.deliveryTerms || shipment?.incoterm || "—"],
      ["Port of Loading", formData.portOfLoading || "—"],
      ["Port of Discharge", formData.destinationPort || shipment?.destinationPort || "—"],
      ["Country of Origin", formData.countryOfOrigin || company.country || "India"],
      ["Mode of Transport", formData.transportMode || shipment?.transport || "Sea"],
      ["Lead Time / Ship By", formatDateDisplay(formData.shipByDate || shipment?.shipByDate)],
      ["Payment Terms", paymentTermsText],
      ["Currency", currency]
    ],
    lineItems,
    subtotal,
    shippingCharges,
    insuranceCharges,
    total,
    bank: {
      bankName: formData.bankName || company.bankName || "",
      accountNumber: formData.accountNumber || company.accountNumber || "",
      swiftCode: formData.swiftCode || company.swiftCode || ""
    }
  };
};

export const downloadProformaInvoicePdf = (formData = {}, shipment = {}) => {
  const data = extractInvoiceData(formData, shipment);
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const colGap = 4;
  const halfWidth = (contentWidth - colGap) / 2;

  let y = 16;

  // --- HEADER ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...NAVY);
  doc.text(data.exporter.name.toUpperCase(), margin, y);

  doc.setFontSize(18);
  doc.text("PROFORMA INVOICE", pageWidth - margin, y, { align: "right" });

  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT_MUTED);
  const addrLines = doc.splitTextToSize(data.exporter.address, contentWidth * 0.56);
  doc.text(addrLines, margin, y);
  y += addrLines.length * 3.8;

  const contactParts = [
    data.exporter.phone ? `Tel: ${data.exporter.phone}` : "",
    data.exporter.email || ""
  ].filter(Boolean);
  if (contactParts.length) {
    doc.text(contactParts.join("  |  "), margin, y);
    y += 4;
  }

  y = Math.max(y, 28);
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.9);
  doc.line(margin, y, pageWidth - margin, y);
  y += 4;

  // --- 4-COLUMN METADATA BAR ---
  const metaHeight = 14;
  doc.setFillColor(...SLATE_BG);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.rect(margin, y, contentWidth, metaHeight, "FD");

  const metaCols = [
    ["PI NO.", data.piNumber],
    ["PI DATE", data.piDate],
    ["VALID UNTIL", data.validUntil],
    ["PO / CONTRACT REF.", data.poContractRef]
  ];
  const metaColWidth = contentWidth / 4;
  metaCols.forEach(([label, val], idx) => {
    const x = margin + idx * metaColWidth;
    if (idx > 0) {
      doc.line(x, y, x, y + metaHeight);
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(label, x + 3, y + 4.8);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...TEXT_DARK);
    doc.text(String(val || "—"), x + 3, y + 10.5);
  });

  y += metaHeight + 5;

  // Helper to draw a dark navy section header + content box
  const drawPartyBox = (x, startY, width, title, lines) => {
    const headerH = 6.5;
    doc.setFillColor(...NAVY);
    doc.rect(x, startY, width, headerH, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text(title, x + 3, startY + 4.5);

    const wrapped = [];
    lines.forEach((line, idx) => {
      if (!line) return;
      doc.setFont("helvetica", idx === 0 ? "bold" : "normal");
      doc.setFontSize(idx === 0 ? 9 : 8.2);
      const chunks = doc.splitTextToSize(String(line), width - 6);
      chunks.forEach((chunk) => wrapped.push({ text: chunk, bold: idx === 0 }));
    });

    const bodyH = Math.max(22, wrapped.length * 4 + 6);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.rect(x, startY + headerH, width, bodyH, "S");

    let textY = startY + headerH + 4.8;
    wrapped.forEach(({ text, bold }) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(bold ? 9 : 8.2);
      doc.setTextColor(...(bold ? TEXT_DARK : TEXT_MUTED));
      doc.text(text, x + 3, textY);
      textY += 4;
    });

    return headerH + bodyH;
  };

  // --- ROW 1: SELLER / EXPORTER  |  BUYER / CONSIGNEE ---
  const sellerH = drawPartyBox(margin, y, halfWidth, "SELLER / EXPORTER", [
    data.exporter.name.toUpperCase(),
    data.exporter.address,
    data.exporter.phone ? `Tel: ${data.exporter.phone}` : "",
    data.exporter.email ? `Email: ${data.exporter.email}` : "",
    data.exporter.iec ? `IEC / Reg. No.: ${data.exporter.iec}` : ""
  ]);

  const buyerH = drawPartyBox(margin + halfWidth + colGap, y, halfWidth, "BUYER / CONSIGNEE", [
    data.buyer.name.toUpperCase(),
    data.buyer.address,
    data.buyer.country,
    data.buyer.phone ? `Tel: ${data.buyer.phone}` : "",
    data.buyer.email ? `Email: ${data.buyer.email}` : ""
  ]);

  y += Math.max(sellerH, buyerH) + 5;

  // --- ROW 2: NOTIFY PARTY  |  SHIPMENT DETAILS ---
  const notifyStartY = y;
  const shipX = margin + halfWidth + colGap;
  const shipHeaderH = 6.5;

  doc.setFillColor(...NAVY);
  doc.rect(shipX, notifyStartY, halfWidth, shipHeaderH, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text("SHIPMENT DETAILS", shipX + 3, notifyStartY + 4.5);

  autoTable(doc, {
    startY: notifyStartY + shipHeaderH,
    margin: { left: shipX, right: margin },
    tableWidth: halfWidth,
    theme: "grid",
    styles: {
      fontSize: 7.8,
      cellPadding: 1.8,
      lineColor: BORDER,
      lineWidth: 0.2,
      textColor: TEXT_DARK
    },
    columnStyles: {
      0: { cellWidth: halfWidth * 0.42, fontStyle: "bold", fillColor: SLATE_BG, textColor: TEXT_MUTED },
      1: { cellWidth: halfWidth * 0.58 }
    },
    body: data.shipmentDetails
  });

  const shipEndY = doc.lastAutoTable.finalY;
  const notifyHeight = shipEndY - notifyStartY;

  // Draw Notify Party matching the height of Shipment Details
  const headerH = 6.5;
  doc.setFillColor(...NAVY);
  doc.rect(margin, notifyStartY, halfWidth, headerH, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text("NOTIFY PARTY", margin + 3, notifyStartY + 4.5);

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.rect(margin, notifyStartY + headerH, halfWidth, notifyHeight - headerH, "S");

  const notifyLines = [
    data.notifyParty.name,
    data.notifyParty.address,
    data.notifyParty.phone ? `Tel: ${data.notifyParty.phone}` : "",
    data.notifyParty.email ? `Email: ${data.notifyParty.email}` : ""
  ].filter(Boolean);

  let ny = notifyStartY + headerH + 5;
  notifyLines.forEach((line, idx) => {
    doc.setFont("helvetica", idx === 0 ? "bold" : "normal");
    doc.setFontSize(idx === 0 ? 8.8 : 8.2);
    doc.setTextColor(...(idx === 0 ? TEXT_DARK : TEXT_MUTED));
    const chunks = doc.splitTextToSize(String(line), halfWidth - 6);
    doc.text(chunks, margin + 3, ny);
    ny += chunks.length * 4;
  });

  y = shipEndY + 6;

  // --- GOODS TABLE (multi-page aware) ---
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 18 },
    theme: "grid",
    head: [[
      "NO.",
      "HS CODE",
      "DESCRIPTION OF GOODS",
      "QUANTITY",
      "UNIT",
      `UNIT PRICE (${data.currency})`,
      `AMOUNT (${data.currency})`
    ]],
    body: data.lineItems.map((item, idx) => [
      String(idx + 1),
      item.hsCode || "—",
      item.description || "—",
      formatQty(item.quantity),
      item.unit || "—",
      formatMoney(item.unitPrice),
      formatMoney(item.amount)
    ]),
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 7.5,
      halign: "left",
      cellPadding: 2.8
    },
    styles: {
      fontSize: 8.2,
      cellPadding: 2.6,
      lineColor: BORDER,
      lineWidth: 0.2,
      textColor: TEXT_DARK,
      overflow: "linebreak",
      valign: "middle"
    },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 22, halign: "center" },
      2: { cellWidth: "auto" },
      3: { cellWidth: 20, halign: "right" },
      4: { cellWidth: 14, halign: "center" },
      5: { cellWidth: 26, halign: "right" },
      6: { cellWidth: 28, halign: "right", fontStyle: "bold" }
    }
  });

  y = doc.lastAutoTable.finalY + 5;

  // Check space for Totals + Bank Details
  if (y + 42 > doc.internal.pageSize.getHeight() - 12) {
    doc.addPage();
    y = 18;
  }

  // --- TOTALS SUMMARY ---
  const totalsWidth = 76;
  const totalsX = pageWidth - margin - totalsWidth;
  const totalRows = [
    ["Subtotal", `${data.currency} ${formatMoney(data.subtotal)}`]
  ];
  if (data.shippingCharges > 0) {
    totalRows.push(["Shipping / Freight Charges", `${data.currency} ${formatMoney(data.shippingCharges)}`]);
  }
  if (data.insuranceCharges > 0) {
    totalRows.push(["Insurance Charges", `${data.currency} ${formatMoney(data.insuranceCharges)}`]);
  }

  autoTable(doc, {
    startY: y,
    margin: { left: totalsX, right: margin },
    tableWidth: totalsWidth,
    theme: "grid",
    styles: {
      fontSize: 8.5,
      cellPadding: 2.4,
      lineColor: BORDER,
      lineWidth: 0.2,
      textColor: TEXT_DARK
    },
    columnStyles: {
      0: { cellWidth: totalsWidth * 0.56, fontStyle: "bold" },
      1: { cellWidth: totalsWidth * 0.44, halign: "right" }
    },
    body: [
      ...totalRows,
      [
        { content: `TOTAL (${data.currency})`, styles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: "bold" } },
        { content: `${data.currency} ${formatMoney(data.total)}`, styles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: "bold", halign: "right" } }
      ]
    ]
  });

  // --- BANK DETAILS (left of totals or below) ---
  if (data.bank.bankName || data.bank.accountNumber || data.bank.swiftCode) {
    const bankWidth = contentWidth - totalsWidth - 6;
    drawPartyBox(margin, y, bankWidth, "BANK DETAILS", [
      data.bank.bankName ? `Bank: ${data.bank.bankName}` : "",
      data.bank.accountNumber ? `Account No.: ${data.bank.accountNumber}` : "",
      data.bank.swiftCode ? `SWIFT Code: ${data.bank.swiftCode}` : ""
    ]);
  }

  // Page numbers
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(
      `Proforma Invoice ${data.piNumber}  ·  Page ${i} of ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: "center" }
    );
  }

  const safeName = String(data.piNumber || "PI").replace(/[^a-zA-Z0-9_-]/g, "_");
  doc.save(`Proforma_Invoice_${safeName}.pdf`);
};

export const printProformaInvoice = (formData = {}, shipment = {}) => {
  const data = extractInvoiceData(formData, shipment);
  const printWindow = window.open("", "_blank", "width=920,height=720");
  if (!printWindow) {
    alert("Please allow pop-ups in your browser to print the Proforma Invoice.");
    return;
  }

  const rowsHtml = data.lineItems
    .map(
      (item, idx) => `
      <tr>
        <td style="text-align:center">${idx + 1}</td>
        <td style="text-align:center">${escapeHtml(item.hsCode)}</td>
        <td>${escapeHtml(item.description)}</td>
        <td style="text-align:right">${escapeHtml(formatQty(item.quantity))}</td>
        <td style="text-align:center">${escapeHtml(item.unit)}</td>
        <td style="text-align:right">${escapeHtml(formatMoney(item.unitPrice))}</td>
        <td style="text-align:right;font-weight:700">${escapeHtml(formatMoney(item.amount))}</td>
      </tr>`
    )
    .join("");

  const shipmentRowsHtml = data.shipmentDetails
    .map(
      ([label, val]) => `
      <tr>
        <td class="label-cell">${escapeHtml(label)}</td>
        <td>${escapeHtml(val)}</td>
      </tr>`
    )
    .join("");

  const bankHtml =
    data.bank.bankName || data.bank.accountNumber || data.bank.swiftCode
      ? `
      <div class="box" style="flex:1">
        <div class="box-header">BANK DETAILS</div>
        <div class="box-body">
          ${data.bank.bankName ? `<div><strong>Bank:</strong> ${escapeHtml(data.bank.bankName)}</div>` : ""}
          ${data.bank.accountNumber ? `<div><strong>Account No.:</strong> ${escapeHtml(data.bank.accountNumber)}</div>` : ""}
          ${data.bank.swiftCode ? `<div><strong>SWIFT Code:</strong> ${escapeHtml(data.bank.swiftCode)}</div>` : ""}
        </div>
      </div>`
      : `<div style="flex:1"></div>`;

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Proforma Invoice - ${escapeHtml(data.piNumber)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      color: #1e293b;
      margin: 0;
      padding: 0;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page { width: 100%; max-width: 190mm; margin: 0 auto; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding-bottom: 10px;
      border-bottom: 3px solid #1a365d;
      margin-bottom: 12px;
    }
    .company-name { font-size: 16px; font-weight: 800; color: #1a365d; margin: 0 0 4px; text-transform: uppercase; }
    .company-meta { font-size: 10.5px; color: #475569; line-height: 1.4; }
    .doc-title { font-size: 22px; font-weight: 800; color: #1a365d; letter-spacing: 0.5px; margin: 0; }
    .meta-bar {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      margin-bottom: 12px;
    }
    .meta-cell { padding: 8px 10px; border-right: 1px solid #cbd5e1; }
    .meta-cell:last-child { border-right: none; }
    .meta-label { font-size: 9px; font-weight: 700; color: #475569; text-transform: uppercase; }
    .meta-value { font-size: 11.5px; font-weight: 700; color: #0f172a; margin-top: 2px; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px; }
    .box { border: 1px solid #cbd5e1; }
    .box-header {
      background: #1a365d;
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      padding: 5px 9px;
      letter-spacing: 0.4px;
      text-transform: uppercase;
    }
    .box-body { padding: 8px 10px; font-size: 10.5px; color: #334155; line-height: 1.45; }
    .box-body strong { color: #0f172a; }
    table { width: 100%; border-collapse: collapse; }
    .ship-table td { border: 1px solid #cbd5e1; padding: 4px 7px; font-size: 10px; }
    .ship-table td.label-cell { background: #f1f5f9; font-weight: 700; color: #334155; width: 42%; }
    .goods-table { margin-bottom: 12px; }
    .goods-table thead { display: table-header-group; }
    .goods-table tr { break-inside: avoid; page-break-inside: avoid; }
    .goods-table th {
      background: #1a365d;
      color: #ffffff;
      font-size: 9.5px;
      font-weight: 700;
      padding: 7px 6px;
      border: 1px solid #1a365d;
      text-transform: uppercase;
    }
    .goods-table td {
      font-size: 10.5px;
      padding: 7px 6px;
      border: 1px solid #cbd5e1;
      vertical-align: top;
      word-break: break-word;
    }
    .bottom-row { display: flex; gap: 12px; align-items: flex-start; break-inside: avoid; page-break-inside: avoid; }
    .totals-table { width: 250px; }
    .totals-table td { border: 1px solid #cbd5e1; padding: 6px 8px; font-size: 10.5px; }
    .totals-table tr.grand td {
      background: #1a365d;
      color: #ffffff;
      font-weight: 800;
      border-color: #1a365d;
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div>
        <h1 class="company-name">${escapeHtml(data.exporter.name)}</h1>
        <div class="company-meta">
          ${escapeHtml(data.exporter.address)}<br />
          ${[data.exporter.phone ? `Tel: ${escapeHtml(data.exporter.phone)}` : "", escapeHtml(data.exporter.email)].filter(Boolean).join(" | ")}
        </div>
      </div>
      <h2 class="doc-title">PROFORMA INVOICE</h2>
    </div>

    <div class="meta-bar">
      <div class="meta-cell"><div class="meta-label">PI NO.</div><div class="meta-value">${escapeHtml(data.piNumber)}</div></div>
      <div class="meta-cell"><div class="meta-label">PI DATE</div><div class="meta-value">${escapeHtml(data.piDate)}</div></div>
      <div class="meta-cell"><div class="meta-label">VALID UNTIL</div><div class="meta-value">${escapeHtml(data.validUntil)}</div></div>
      <div class="meta-cell"><div class="meta-label">PO / CONTRACT REF.</div><div class="meta-value">${escapeHtml(data.poContractRef)}</div></div>
    </div>

    <div class="two-col">
      <div class="box">
        <div class="box-header">SELLER / EXPORTER</div>
        <div class="box-body">
          <strong>${escapeHtml(data.exporter.name.toUpperCase())}</strong><br />
          ${escapeHtml(data.exporter.address)}<br />
          ${data.exporter.phone ? `Tel: ${escapeHtml(data.exporter.phone)}<br />` : ""}
          ${data.exporter.email ? `Email: ${escapeHtml(data.exporter.email)}<br />` : ""}
          ${data.exporter.iec ? `IEC / Reg. No.: ${escapeHtml(data.exporter.iec)}` : ""}
        </div>
      </div>

      <div class="box">
        <div class="box-header">BUYER / CONSIGNEE</div>
        <div class="box-body">
          <strong>${escapeHtml(data.buyer.name.toUpperCase())}</strong><br />
          ${escapeHtml(data.buyer.address)}<br />
          ${data.buyer.country ? `${escapeHtml(data.buyer.country)}<br />` : ""}
          ${data.buyer.phone ? `Tel: ${escapeHtml(data.buyer.phone)}<br />` : ""}
          ${data.buyer.email ? `Email: ${escapeHtml(data.buyer.email)}` : ""}
        </div>
      </div>
    </div>

    <div class="two-col">
      <div class="box">
        <div class="box-header">NOTIFY PARTY</div>
        <div class="box-body">
          <strong>${escapeHtml(data.notifyParty.name)}</strong><br />
          ${data.notifyParty.address ? `${escapeHtml(data.notifyParty.address)}<br />` : ""}
          ${data.notifyParty.phone ? `Tel: ${escapeHtml(data.notifyParty.phone)}<br />` : ""}
          ${data.notifyParty.email ? `Email: ${escapeHtml(data.notifyParty.email)}` : ""}
        </div>
      </div>

      <div class="box" style="border:none">
        <div class="box-header">SHIPMENT DETAILS</div>
        <table class="ship-table">
          <tbody>${shipmentRowsHtml}</tbody>
        </table>
      </div>
    </div>

    <table class="goods-table">
      <thead>
        <tr>
          <th style="width:36px">NO.</th>
          <th style="width:78px">HS CODE</th>
          <th>DESCRIPTION OF GOODS</th>
          <th style="width:72px;text-align:right">QUANTITY</th>
          <th style="width:52px">UNIT</th>
          <th style="width:94px;text-align:right">UNIT PRICE (${escapeHtml(data.currency)})</th>
          <th style="width:96px;text-align:right">AMOUNT (${escapeHtml(data.currency)})</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="bottom-row">
      ${bankHtml}
      <table class="totals-table">
        <tbody>
          <tr>
            <td><strong>Subtotal</strong></td>
            <td style="text-align:right">${escapeHtml(data.currency)} ${escapeHtml(formatMoney(data.subtotal))}</td>
          </tr>
          ${data.shippingCharges > 0 ? `<tr><td><strong>Shipping / Freight</strong></td><td style="text-align:right">${escapeHtml(data.currency)} ${escapeHtml(formatMoney(data.shippingCharges))}</td></tr>` : ""}
          ${data.insuranceCharges > 0 ? `<tr><td><strong>Insurance Charges</strong></td><td style="text-align:right">${escapeHtml(data.currency)} ${escapeHtml(formatMoney(data.insuranceCharges))}</td></tr>` : ""}
          <tr class="grand">
            <td>TOTAL (${escapeHtml(data.currency)})</td>
            <td style="text-align:right">${escapeHtml(data.currency)} ${escapeHtml(formatMoney(data.total))}</td>
          </tr>
        </tbody>
      </table>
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
