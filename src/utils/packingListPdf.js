import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const NAVY = [30, 58, 95]; // #1e3a5f
const HEADER_GRAY = [226, 232, 240]; // #e2e8f0
const TOTAL_BG = [241, 245, 249]; // #f1f5f9
const BORDER = [148, 163, 184]; // #94a3b8
const TEXT_DARK = [15, 23, 42]; // #0f172a
const TEXT_MUTED = [71, 85, 105]; // #475569

const parseNumeric = (value) => {
  const match = String(value ?? "").replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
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

const formatNum = (value, decimals = 0) => {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const getCompanyDetails = (shipment) => {
  try {
    const stored = JSON.parse(localStorage.getItem("tradeflow_company_details") || "{}");
    return { ...stored, ...(shipment?.companyDetails || {}) };
  } catch {
    return shipment?.companyDetails || {};
  }
};

const extractPackingListData = (draftData = {}, shipment = {}) => {
  const company = getCompanyDetails(shipment);
  const invoiceDoc = shipment?.documents?.E10?.data || {};
  const bookingDoc = shipment?.documents?.E12?.data || {};
  const blRecord = shipment?.documents?.E19 || shipment?.documents?.E18 || {};
  const blData = blRecord.reviewData || blRecord.data || {};
  const containers = Array.isArray(blRecord.containers) ? blRecord.containers : [];

  const exporterAddress =
    draftData.exporterAddress ||
    [company.addressLine1, company.addressLine2, company.city, company.state, company.pinCode, company.country]
      .filter(Boolean)
      .join(", ");

  const firstContainer = containers[0];
  const containerSeal = firstContainer
    ? `${firstContainer.containerNumber || ""}${firstContainer.containerSize ? ` (${firstContainer.containerSize})` : ""}${firstContainer.sealNumber ? ` / ${firstContainer.sealNumber}` : ""}`
    : draftData.containerSeal || "—";

  const rawLines =
    Array.isArray(draftData.productLines) && draftData.productLines.length > 0
      ? draftData.productLines
      : Array.isArray(shipment?.orders) && shipment.orders.length > 0
        ? shipment.orders.map((o) => ({
            productName: [o.product, o.description].filter(Boolean).join(" — "),
            packageCount: 1,
            pcsPerCarton: o.quantity || 0,
            netWeight: "",
            grossWeight: "",
            length: "",
            width: "",
            height: "",
            volume: 0
          }))
        : [
            {
              productName: shipment?.product || "—",
              packageCount: 0,
              pcsPerCarton: parseNumeric(shipment?.quantity),
              netWeight: "",
              grossWeight: "",
              length: "",
              width: "",
              height: "",
              volume: 0
            }
          ];

  const rows = rawLines.map((line) => {
    const ctns = parseNumeric(line.packageCount);
    const pcsPerCtn = parseNumeric(line.pcsPerCarton);
    const qtyFallback = parseNumeric(line.quantity);
    const totalPcs =
      ctns > 0 && pcsPerCtn > 0
        ? ctns * pcsPerCtn
        : qtyFallback > 0
          ? qtyFallback
          : 0;

    const totalNet = parseNumeric(line.netWeight);
    const totalGross = parseNumeric(line.grossWeight);
    const netPerCtn = ctns > 0 && totalNet > 0 ? totalNet / ctns : 0;
    const grossPerCtn = ctns > 0 && totalGross > 0 ? totalGross / ctns : 0;

    const dims = [line.length, line.width, line.height].filter(
      (v) => v !== "" && v !== undefined && v !== null && Number(v) > 0
    );
    const ctnSize = dims.length === 3 ? dims.join("×") : "—";

    const vol =
      parseNumeric(line.volume) ||
      (dims.length === 3 && ctns > 0
        ? (Number(line.length) * Number(line.width) * Number(line.height) * ctns) / 1000000
        : 0);

    return {
      cartonNos: line.cartonRange || "—",
      description: line.productName || line.product || "—",
      ctns,
      pcsPerCtn,
      totalPcs,
      netPerCtn,
      grossPerCtn,
      totalNet,
      totalGross,
      ctnSize,
      volume: vol
    };
  });

  const totals = rows.reduce(
    (acc, r) => {
      acc.ctns += r.ctns;
      acc.totalPcs += r.totalPcs;
      acc.totalNet += r.totalNet;
      acc.totalGross += r.totalGross;
      acc.totalVolume += r.volume;
      return acc;
    },
    { ctns: 0, totalPcs: 0, totalNet: 0, totalGross: 0, totalVolume: 0 }
  );

  const pkgType = rawLines[0]?.packageType || "cartons";

  return {
    packingListNumber: draftData.packingListNumber || `PL-${String(shipment?.id || "").slice(-6)}`,
    invoiceNumber: draftData.invoiceNumber || invoiceDoc.invoiceNumber || "—",
    invoiceDate: formatDateDisplay(draftData.invoiceDate || invoiceDoc.invoiceDate || draftData.packingDate),
    buyerOrderNo: draftData.buyerOrderNo || invoiceDoc.buyerOrderNo || shipment?.documents?.E06?.data?.poNumber || "—",
    lcNumber: draftData.lcNumber || invoiceDoc.lcNumber || shipment?.documents?.E09?.data?.lcNumber || "—",
    exporter: {
      name: draftData.exporterName || company.companyName || "EXPORTER",
      address: exporterAddress || "—",
      phone: draftData.exporterPhone || company.phone || "",
      email: draftData.exporterEmail || company.email || "",
      iec: draftData.exporterIEC || company.iecNumber || "",
      gstin: company.gstin || "",
      adCode: company.adCode || ""
    },
    consignee: draftData.consignee || draftData.buyerName || shipment?.buyer || "—",
    buyerName: draftData.buyerName || shipment?.buyer || "—",
    buyerAddress: draftData.buyerAddress || invoiceDoc.buyerAddress || "—",
    preCarriageBy: draftData.preCarriageBy || invoiceDoc.preCarriageBy || "Road",
    placeOfReceipt: draftData.placeOfReceipt || invoiceDoc.placeOfReceipt || company.city || "—",
    countryOfOrigin: invoiceDoc.countryOfOrigin || company.country || "India",
    destinationCountry: invoiceDoc.destinationCountry || shipment?.country || "—",
    vesselVoyage:
      draftData.vesselVoyage ||
      invoiceDoc.vesselVoyage ||
      [blData.vesselName, blData.voyageNumber].filter(Boolean).join(" / ") ||
      bookingDoc.vesselName ||
      "—",
    portOfLoading: draftData.portOfLoading || invoiceDoc.portOfLoading || blData.portOfLoading || "—",
    portOfDischarge: draftData.destinationPort || invoiceDoc.destinationPort || blData.portOfDischarge || shipment?.destinationPort || "—",
    finalDestination: draftData.destinationPort || shipment?.destinationPort || invoiceDoc.destinationCountry || shipment?.country || "—",
    incoterms: invoiceDoc.deliveryTerms || shipment?.incoterm || "—",
    paymentTerms: invoiceDoc.paymentTerms || shipment?.payment || "—",
    containerSeal,
    currency: invoiceDoc.currency || shipment?.currency || "USD",
    rows,
    totals,
    totalPackagesText: totals.ctns > 0 ? `${formatNum(totals.ctns)} ${pkgType}` : "—",
    totalVolumeText: totals.totalVolume > 0 ? `${totals.totalVolume.toFixed(2)} CBM` : "—",
    marksAndNumbers: draftData.marks || invoiceDoc.marksAndNumbers || "—",
    packingDetailsText: [
      draftData.packingDetails || "",
      `Cartons palletised: ${String(draftData.palletised || "No").toUpperCase()}.`
    ].filter(Boolean).join(" ")
  };
};

export const downloadPackingListPdf = (draftData = {}, shipment = {}) => {
  const data = extractPackingListData(draftData, shipment);
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  const half = contentWidth / 2;
  const qtr = contentWidth / 4;
  let y = 12;

  // --- DARK BLUE BANNER ---
  doc.setFillColor(...NAVY);
  doc.rect(margin, y, contentWidth, 16, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.setTextColor(255, 255, 255);
  doc.text("PACKING LIST (EXPORT)", margin + 4, y + 7.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(226, 232, 240);
  doc.text(
    [
      data.invoiceNumber && data.invoiceNumber !== "—" ? `Ref Invoice: ${data.invoiceNumber}` : "",
      data.packingListNumber ? `Packing List: ${data.packingListNumber}` : ""
    ].filter(Boolean).join("  |  ") || "Export Packing List",
    margin + 4,
    y + 12.8
  );
  y += 16;

  const cell = (x, cy, w, h, label, lines, opts = {}) => {
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.2);
    doc.rect(x, cy, w, h, "S");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.1);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(label.toUpperCase(), x + 2, cy + 3.4);
    let ty = cy + 7.1;
    lines.filter(Boolean).forEach((ln, idx) => {
      doc.setFont("helvetica", opts.boldFirst && idx === 0 ? "bold" : opts.boldAll ? "bold" : "normal");
      doc.setFontSize(opts.fontSize || 7.4);
      doc.setTextColor(...TEXT_DARK);
      const wrapped = doc.splitTextToSize(String(ln), w - 4);
      doc.text(wrapped, x + 2, ty);
      ty += wrapped.length * 3.3;
    });
  };

  // --- BLOCK 1 ---
  const b1h = 25;
  cell(margin, y, half, b1h, "Exporter", [
    data.exporter.name.toUpperCase(),
    data.exporter.address,
    [data.exporter.phone ? `Tel: ${data.exporter.phone}` : "", data.exporter.email].filter(Boolean).join("  "),
    [
      data.exporter.iec ? `IEC: ${data.exporter.iec}` : "",
      data.exporter.gstin ? `GSTIN: ${data.exporter.gstin}` : "",
      data.exporter.adCode ? `AD Code: ${data.exporter.adCode}` : ""
    ].filter(Boolean).join("  ")
  ], { boldFirst: true, fontSize: 7.2 });
  cell(margin + half, y, qtr, b1h / 2, "Invoice No.", [data.invoiceNumber], { boldAll: true });
  cell(margin + half + qtr, y, qtr, b1h / 2, "Date", [data.invoiceDate]);
  cell(margin + half, y + b1h / 2, qtr, b1h / 2, "Buyer's Order No. & Date", [data.buyerOrderNo], { fontSize: 7 });
  cell(margin + half + qtr, y + b1h / 2, qtr, b1h / 2, "LC No. & Date", [data.lcNumber], { fontSize: 7 });
  y += b1h;

  // --- BLOCK 2 ---
  const b2h = 19;
  cell(margin, y, half, b2h, "Consignee", [data.consignee], { boldFirst: true });
  cell(margin + half, y, half, b2h, "Buyer (If Other Than Consignee) / Notify", [
    data.buyerName.toUpperCase(),
    data.buyerAddress
  ], { boldFirst: true, fontSize: 7.2 });
  y += b2h;

  // --- BLOCK 3 ---
  const b3h = 11.5;
  cell(margin, y, qtr, b3h, "Pre-Carriage By", [data.preCarriageBy]);
  cell(margin + qtr, y, qtr, b3h, "Place of Receipt", [data.placeOfReceipt]);
  cell(margin + qtr * 2, y, qtr, b3h, "Country of Origin of Goods", [data.countryOfOrigin]);
  cell(margin + qtr * 3, y, qtr, b3h, "Country of Final Destination", [data.destinationCountry]);
  y += b3h;

  // --- BLOCK 4 ---
  const b4h = 13.5;
  cell(margin, y, qtr, b4h, "Vessel / Voyage", [data.vesselVoyage]);
  cell(margin + qtr, y, qtr, b4h, "Port of Loading", [data.portOfLoading]);
  cell(margin + qtr * 2, y, half, b4h, "Terms of Delivery & Payment", [
    `${data.incoterms} (Incoterms 2020)`,
    data.paymentTerms
  ], { fontSize: 7.1 });
  y += b4h;

  // --- BLOCK 5 ---
  const b5h = 11.5;
  cell(margin, y, qtr, b5h, "Port of Discharge", [data.portOfDischarge]);
  cell(margin + qtr, y, qtr, b5h, "Final Destination", [data.finalDestination]);
  cell(margin + qtr * 2, y, qtr, b5h, "Container / Seal", [data.containerSeal], { fontSize: 6.8 });
  cell(margin + qtr * 3, y, qtr, b5h, "Currency", [data.currency], { boldAll: true });
  y += b5h;

  // --- 10-COLUMN PACKING DETAILS TABLE ---
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 16 },
    theme: "grid",
    head: [[
      "Carton Nos",
      "Description",
      "Ctns",
      "Pcs/Ctn",
      "Total Pcs",
      "Net/Ctn kg",
      "Gross/Ctn kg",
      "Total Net kg",
      "Total Gross kg",
      "Ctn Size cm"
    ]],
    body: [
      ...data.rows.map((r) => [
        r.cartonNos,
        r.description,
        r.ctns ? formatNum(r.ctns) : "—",
        r.pcsPerCtn ? formatNum(r.pcsPerCtn) : "—",
        r.totalPcs ? formatNum(r.totalPcs) : "—",
        r.netPerCtn ? r.netPerCtn.toFixed(1) : "—",
        r.grossPerCtn ? r.grossPerCtn.toFixed(1) : "—",
        r.totalNet ? formatNum(r.totalNet, 0) : "—",
        r.totalGross ? formatNum(r.totalGross, 0) : "—",
        r.ctnSize
      ]),
      [
        { content: "TOTAL", styles: { fillColor: TOTAL_BG, fontStyle: "bold" } },
        { content: "", styles: { fillColor: TOTAL_BG } },
        { content: formatNum(data.totals.ctns), styles: { fillColor: TOTAL_BG, fontStyle: "bold", halign: "right" } },
        { content: "", styles: { fillColor: TOTAL_BG } },
        { content: formatNum(data.totals.totalPcs), styles: { fillColor: TOTAL_BG, fontStyle: "bold", halign: "right" } },
        { content: "", styles: { fillColor: TOTAL_BG } },
        { content: "", styles: { fillColor: TOTAL_BG } },
        { content: formatNum(data.totals.totalNet, 0), styles: { fillColor: TOTAL_BG, fontStyle: "bold", halign: "right" } },
        { content: formatNum(data.totals.totalGross, 0), styles: { fillColor: TOTAL_BG, fontStyle: "bold", halign: "right" } },
        { content: "", styles: { fillColor: TOTAL_BG } }
      ]
    ],
    headStyles: {
      fillColor: HEADER_GRAY,
      textColor: TEXT_DARK,
      fontStyle: "bold",
      fontSize: 6.5,
      lineColor: BORDER,
      lineWidth: 0.2,
      cellPadding: 1.8
    },
    styles: {
      fontSize: 6.9,
      cellPadding: 1.9,
      lineColor: BORDER,
      lineWidth: 0.2,
      textColor: TEXT_DARK,
      overflow: "linebreak",
      valign: "top"
    },
    columnStyles: {
      0: { cellWidth: 16 },
      1: { cellWidth: "auto" },
      2: { cellWidth: 11, halign: "right" },
      3: { cellWidth: 13, halign: "right" },
      4: { cellWidth: 14, halign: "right" },
      5: { cellWidth: 14, halign: "right" },
      6: { cellWidth: 16, halign: "right" },
      7: { cellWidth: 16, halign: "right" },
      8: { cellWidth: 17, halign: "right" },
      9: { cellWidth: 17, halign: "center" }
    }
  });

  y = doc.lastAutoTable.finalY;

  if (y + 56 > doc.internal.pageSize.getHeight() - 10) {
    doc.addPage();
    y = 14;
  }

  // --- SUMMARY 4-COL ---
  const sh = 18;
  cell(margin, y, qtr, sh, "Marks & Numbers", [data.marksAndNumbers], { fontSize: 7 });
  cell(margin + qtr, y, qtr, sh, "Total Packages", [data.totalPackagesText]);
  cell(margin + qtr * 2, y, qtr, sh, "Total Volume", [data.totalVolumeText]);
  cell(margin + qtr * 3, y, qtr, sh, "Container / Seal", [data.containerSeal], { fontSize: 6.8 });
  y += sh;

  // --- PACKING DETAILS ---
  const pdLines = doc.splitTextToSize(data.packingDetailsText, contentWidth - 4);
  const pdh = Math.max(12, pdLines.length * 3.5 + 6);
  doc.rect(margin, y, contentWidth, pdh, "S");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.1);
  doc.setTextColor(...TEXT_MUTED);
  doc.text("PACKING DETAILS", margin + 2, y + 3.4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...TEXT_DARK);
  doc.text(pdLines, margin + 2, y + 7.2);
  y += pdh;

  // --- SIGNATURE BOX ---
  const sigh = 24;
  doc.rect(margin, y, half, sigh, "S");
  doc.rect(margin + half, y, half, sigh, "S");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  doc.text(`For ${data.exporter.name.toUpperCase()}`, margin + half + 3, y + 5.5);
  doc.setFont("helvetica", "normal");
  doc.text("Authorised Signatory", margin + half + 3, y + sigh - 4.5);

  const pageCount = doc.internal.getNumberOfPages();
  if (pageCount > 1) {
    for (let i = 1; i <= pageCount; i += 1) {
      doc.setPage(i);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(...TEXT_MUTED);
      doc.text(
        `Packing List ${data.packingListNumber}  ·  Page ${i} of ${pageCount}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 6,
        { align: "center" }
      );
    }
  }

  const safeName = String(data.packingListNumber || "PL").replace(/[^a-zA-Z0-9_-]/g, "_");
  doc.save(`Packing_List_${safeName}.pdf`);
};

export const printPackingList = (draftData = {}, shipment = {}) => {
  const data = extractPackingListData(draftData, shipment);
  const printWindow = window.open("", "_blank", "width=980,height=740");
  if (!printWindow) {
    alert("Please allow pop-ups in your browser to print the Packing List.");
    return;
  }

  const rowsHtml = data.rows
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.cartonNos)}</td>
        <td>${escapeHtml(r.description)}</td>
        <td style="text-align:right">${r.ctns ? escapeHtml(formatNum(r.ctns)) : "—"}</td>
        <td style="text-align:right">${r.pcsPerCtn ? escapeHtml(formatNum(r.pcsPerCtn)) : "—"}</td>
        <td style="text-align:right">${r.totalPcs ? escapeHtml(formatNum(r.totalPcs)) : "—"}</td>
        <td style="text-align:right">${r.netPerCtn ? escapeHtml(r.netPerCtn.toFixed(1)) : "—"}</td>
        <td style="text-align:right">${r.grossPerCtn ? escapeHtml(r.grossPerCtn.toFixed(1)) : "—"}</td>
        <td style="text-align:right">${r.totalNet ? escapeHtml(formatNum(r.totalNet, 0)) : "—"}</td>
        <td style="text-align:right">${r.totalGross ? escapeHtml(formatNum(r.totalGross, 0)) : "—"}</td>
        <td style="text-align:center">${escapeHtml(r.ctnSize)}</td>
      </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Packing List - ${escapeHtml(data.packingListNumber)}</title>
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
    .banner { background: #1e3a5f; color: #ffffff; padding: 12px 14px; }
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
      font-size: 10px;
      line-height: 1.38;
    }
    .cell-left { border-left: 1px solid #94a3b8; }
    .lbl {
      display: block;
      font-size: 8px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    table.pl { width: 100%; border-collapse: collapse; }
    table.pl thead { display: table-header-group; }
    table.pl tr { break-inside: avoid; page-break-inside: avoid; }
    table.pl th {
      background: #e2e8f0;
      color: #0f172a;
      font-size: 8.5px;
      font-weight: 700;
      padding: 5px 4px;
      border: 1px solid #94a3b8;
      border-top: none;
      text-align: left;
    }
    table.pl td {
      font-size: 9.2px;
      padding: 5px 4px;
      border: 1px solid #94a3b8;
      vertical-align: top;
      word-break: break-word;
    }
    table.pl tr.tot td { background: #f1f5f9; font-weight: 700; }
    .keep { break-inside: avoid; page-break-inside: avoid; }
  </style>
</head>
<body>
  <div class="banner">
    <h1>PACKING LIST (EXPORT)</h1>
    <p>${escapeHtml([
      data.invoiceNumber && data.invoiceNumber !== "—" ? `Ref Invoice: ${data.invoiceNumber}` : "",
      data.packingListNumber ? `Packing List: ${data.packingListNumber}` : ""
    ].filter(Boolean).join("  |  ") || "Export Packing List")}</p>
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
    <div class="cell cell-left" style="min-height:48px">
      <span class="lbl">Consignee</span>
      <strong>${escapeHtml(data.consignee)}</strong>
    </div>
    <div class="cell" style="min-height:48px">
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
    <div class="cell"><span class="lbl">Terms of Delivery & Payment</span>${escapeHtml(data.incoterms)} (Incoterms 2020)<br />${escapeHtml(data.paymentTerms)}</div>
  </div>

  <div class="grid g-4">
    <div class="cell cell-left"><span class="lbl">Port of Discharge</span>${escapeHtml(data.portOfDischarge)}</div>
    <div class="cell"><span class="lbl">Final Destination</span>${escapeHtml(data.finalDestination)}</div>
    <div class="cell"><span class="lbl">Container / Seal</span>${escapeHtml(data.containerSeal)}</div>
    <div class="cell"><span class="lbl">Currency</span><strong>${escapeHtml(data.currency)}</strong></div>
  </div>

  <table class="pl">
    <thead>
      <tr>
        <th style="width:52px">Carton Nos</th>
        <th>Description</th>
        <th style="width:40px;text-align:right">Ctns</th>
        <th style="width:46px;text-align:right">Pcs/Ctn</th>
        <th style="width:50px;text-align:right">Total Pcs</th>
        <th style="width:48px;text-align:right">Net/Ctn kg</th>
        <th style="width:52px;text-align:right">Gross/Ctn kg</th>
        <th style="width:54px;text-align:right">Total Net kg</th>
        <th style="width:58px;text-align:right">Total Gross kg</th>
        <th style="width:58px;text-align:center">Ctn Size cm</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
      <tr class="tot">
        <td>TOTAL</td>
        <td></td>
        <td style="text-align:right">${escapeHtml(formatNum(data.totals.ctns))}</td>
        <td></td>
        <td style="text-align:right">${escapeHtml(formatNum(data.totals.totalPcs))}</td>
        <td></td>
        <td></td>
        <td style="text-align:right">${escapeHtml(formatNum(data.totals.totalNet, 0))}</td>
        <td style="text-align:right">${escapeHtml(formatNum(data.totals.totalGross, 0))}</td>
        <td></td>
      </tr>
    </tbody>
  </table>

  <div class="keep">
    <div class="grid g-4">
      <div class="cell cell-left" style="min-height:54px"><span class="lbl">Marks & Numbers</span>${escapeHtml(data.marksAndNumbers)}</div>
      <div class="cell"><span class="lbl">Total Packages</span>${escapeHtml(data.totalPackagesText)}</div>
      <div class="cell"><span class="lbl">Total Volume</span>${escapeHtml(data.totalVolumeText)}</div>
      <div class="cell"><span class="lbl">Container / Seal</span>${escapeHtml(data.containerSeal)}</div>
    </div>

    <div class="cell cell-left">
      <span class="lbl">Packing Details</span>
      ${escapeHtml(data.packingDetailsText)}
    </div>

    <div class="grid g-2">
      <div class="cell cell-left" style="min-height:76px"></div>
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
