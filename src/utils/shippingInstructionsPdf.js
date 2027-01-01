import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const NAVY = [30, 58, 95]; // #1e3a5f
const HEADER_GRAY = [226, 232, 240]; // #e2e8f0
const BORDER = [148, 163, 184]; // #94a3b8
const TEXT_DARK = [15, 23, 42]; // #0f172a
const TEXT_MUTED = [71, 85, 105]; // #475569

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const buildDetailsRows = (data = {}, isSea = true) => [
  ["Shipper Name", data.shipperName || "—"],
  ["Shipper Address", data.shipperAddress || "—"],
  ["Consignee Name", data.consigneeName || "—"],
  ["Consignee Address", data.consigneeAddress || "—"],
  ["Notify Party", data.notifyParty || "—"],
  ["Notify Party Address", data.notifyPartyAddress || "—"],
  [isSea ? "Shipping Line" : "Airline / Forwarder", data.shippingCompany || "—"],
  [isSea ? "Port of Loading" : "Origin Airport", isSea ? data.portOfLoading || "—" : data.originAirport || "—"],
  [isSea ? "Port of Discharge" : "Destination Airport", isSea ? data.portOfDischarge || "—" : data.destinationAirport || "—"],
  ["Place of Delivery", data.placeOfDelivery || "—"],
  ["Description of Goods", data.productDescription || "—"],
  ["Number of Packages", data.numberOfPackages || "—"],
  ["Gross Weight", data.grossWeight || "—"],
  ["Freight Terms", data.freightTerms || "—"],
  ["Invoice Number (E10)", data.invoiceNumber || "—"],
  ["LC Number (E09)", data.lcNumber || "—"],
  ["Shipping Bill Number (E17)", data.shippingBillNumber || "—"],
  ["Shipping Bill Date", data.shippingBillDate || "—"],
  ...(isSea
    ? [
        ["B/L Type", data.blType || "—"],
        ["Originals / Copies", data.originalsCount || "—"],
        ["VGM Weight", data.vgmWeight || "—"],
        ["VGM Method", data.vgmMethod || "—"],
        ["Loading Location", data.loadingLocation || "—"],
        ["Loading Date", data.loadingDate || "—"],
        ["Port Gate-In Date", data.portGateInDate || "—"]
      ]
    : []),
  ["E-way Bill Number", data.ewayBillNumber || "—"],
  ["E-way Bill Date", data.ewayBillDate || "—"],
  ["E-way Bill Valid Until", data.ewayValidUntil || "—"],
  ["Place of Delivery (PIN)", data.ewayPlaceOfDelivery || "—"],
  ["Transporter Name", data.ewayTransporterName || "—"],
  ["Truck / Vehicle Number", data.vehicleNumber || "—"],
  ["Required LC Clauses", data.lcClauses || "—"],
  ["Special Instructions", data.specialInstructions || "—"]
];

export const downloadShippingInstructionsPdf = (
  instructionData = {},
  containers = [],
  shipment = {},
  isSea = true
) => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  let y = 12;

  // Dark navy banner
  doc.setFillColor(...NAVY);
  doc.rect(margin, y, contentWidth, 16, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.setTextColor(255, 255, 255);
  doc.text(
    isSea ? "SHIPPING INSTRUCTIONS (OCEAN BILL OF LADING)" : "SHIPPING INSTRUCTIONS (AIR WAYBILL)",
    margin + 4,
    y + 7.5
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(226, 232, 240);
  doc.text(
    `Shipment: ${shipment?.id || "—"}  |  Buyer: ${shipment?.buyer || "—"}  |  Mode: ${isSea ? "Sea" : "Air"}`,
    margin + 4,
    y + 12.8
  );
  y += 20;

  // Details table
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 16 },
    theme: "grid",
    head: [["Field", "Details"]],
    body: buildDetailsRows(instructionData, isSea),
    headStyles: {
      fillColor: HEADER_GRAY,
      textColor: TEXT_DARK,
      fontStyle: "bold",
      fontSize: 8,
      lineColor: BORDER,
      lineWidth: 0.2
    },
    styles: {
      fontSize: 7.8,
      cellPadding: 2.2,
      lineColor: BORDER,
      lineWidth: 0.2,
      textColor: TEXT_DARK,
      overflow: "linebreak"
    },
    columnStyles: {
      0: { cellWidth: 56, fontStyle: "bold", textColor: TEXT_MUTED },
      1: { cellWidth: "auto" }
    }
  });

  y = doc.lastAutoTable.finalY + 5;

  // Containers table for Sea shipments
  if (isSea && Array.isArray(containers) && containers.length > 0) {
    if (y + 28 > doc.internal.pageSize.getHeight() - 16) {
      doc.addPage();
      y = 14;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...NAVY);
    doc.text("Container Details", margin, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 16 },
      theme: "grid",
      head: [["#", "Container Number", "Seal Number", "Size", "Gross Weight"]],
      body: containers.map((c, idx) => [
        String(idx + 1),
        c.containerNumber || "—",
        c.sealNumber || "—",
        c.containerSize || "—",
        c.grossWeight || "—"
      ]),
      headStyles: {
        fillColor: HEADER_GRAY,
        textColor: TEXT_DARK,
        fontStyle: "bold",
        fontSize: 7.8,
        lineColor: BORDER,
        lineWidth: 0.2
      },
      styles: {
        fontSize: 7.8,
        cellPadding: 2.2,
        lineColor: BORDER,
        lineWidth: 0.2,
        textColor: TEXT_DARK
      },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" }
      }
    });

    y = doc.lastAutoTable.finalY + 6;
  }

  if (y + 24 > doc.internal.pageSize.getHeight() - 12) {
    doc.addPage();
    y = 16;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT_DARK);
  doc.text(`Prepared by: ${instructionData.shipperName || "Exporter"}`, margin, y + 6);
  doc.setFont("helvetica", "normal");
  doc.text("Authorised Signatory: __________________________", margin, y + 13);
  doc.text("Date: __________________________", margin, y + 19);

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(
      `Shipping Instructions (${shipment?.id || "Export"})  ·  Page ${i} of ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 7,
      { align: "center" }
    );
  }

  const safeId = String(shipment?.id || "Export").replace(/[^a-zA-Z0-9_-]/g, "_");
  doc.save(`Shipping_Instructions_${safeId}.pdf`);
};

export const printShippingInstructions = (
  instructionData = {},
  containers = [],
  shipment = {},
  isSea = true
) => {
  const printWindow = window.open("", "_blank", "width=920,height=720");
  if (!printWindow) {
    alert("Please allow pop-ups in your browser to print Shipping Instructions.");
    return;
  }

  const rowsHtml = buildDetailsRows(instructionData, isSea)
    .map(
      ([label, val]) => `
      <tr>
        <td class="lbl">${escapeHtml(label)}</td>
        <td>${escapeHtml(val)}</td>
      </tr>`
    )
    .join("");

  const containerHtml =
    isSea && Array.isArray(containers) && containers.length > 0
      ? `
      <h3>Container Details</h3>
      <table>
        <thead>
          <tr>
            <th style="width:36px">#</th>
            <th>Container Number</th>
            <th>Seal Number</th>
            <th>Size</th>
            <th>Gross Weight</th>
          </tr>
        </thead>
        <tbody>
          ${containers
            .map(
              (c, idx) => `
              <tr>
                <td style="text-align:center">${idx + 1}</td>
                <td>${escapeHtml(c.containerNumber || "—")}</td>
                <td>${escapeHtml(c.sealNumber || "—")}</td>
                <td>${escapeHtml(c.containerSize || "—")}</td>
                <td>${escapeHtml(c.grossWeight || "—")}</td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>`
      : "";

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Shipping Instructions - ${escapeHtml(shipment?.id || "")}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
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
    .banner { background: #1e3a5f; color: #ffffff; padding: 12px 14px; margin-bottom: 12px; }
    .banner h1 { margin: 0 0 3px; font-size: 15px; }
    .banner p { margin: 0; font-size: 10px; color: #e2e8f0; }
    h3 { font-size: 12px; color: #1e3a5f; margin: 14px 0 6px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th, td { border: 1px solid #94a3b8; padding: 5px 7px; font-size: 10px; text-align: left; vertical-align: top; }
    th { background: #e2e8f0; font-weight: 700; }
    td.lbl { width: 32%; font-weight: 700; color: #334155; background: #f8fafc; }
    .sig { margin-top: 18px; font-size: 10.5px; line-height: 1.8; }
    .foot { margin-top: 10px; font-size: 9px; color: #64748b; }
  </style>
</head>
<body>
  <div class="banner">
    <h1>${isSea ? "SHIPPING INSTRUCTIONS (OCEAN BILL OF LADING)" : "SHIPPING INSTRUCTIONS (AIR WAYBILL)"}</h1>
    <p>Shipment: ${escapeHtml(shipment?.id || "—")} | Buyer: ${escapeHtml(shipment?.buyer || "—")} | Mode: ${isSea ? "Sea" : "Air"}</p>
  </div>
  <table>
    <thead><tr><th>Field</th><th>Details</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  ${containerHtml}
  <div class="sig">
    <strong>Prepared by:</strong> ${escapeHtml(instructionData.shipperName || "Exporter")}<br />
    Authorised Signatory: __________________________<br />
    Date: __________________________
  </div>
  <p class="foot">This Shipping Instruction is prepared by the exporter for sharing with the carrier. It is not an AWB or Bill of Lading.</p>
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
