import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ClipboardList,
  Package,
  ShieldCheck,
  Ship,
  CircleDollarSign,
  CheckCircle2,
  Clock,
  FileText,
  AlertCircle
} from "lucide-react";
import "./ShipmentDetails.css";
import {
  getDocumentData,
  getCreditDays,
  isLetterOfCredit,
  isBillOfExchangeRequired,
  isBrokerAuthorisationSaved,
  isDestinationDelivery,
  isSeaTransport,
  isInsuranceRequiredByExporter
} from "./exportConstants";

const DOC_META = [
  { id: "E05", name: "Quotation (Optional)", stage: "order", action: "Create", numberKey: "quotationNumber", dateKey: "quotationDate", valueKey: "totalAmount" },
  { id: "E06", name: "Purchase Order", stage: "order", action: "Receive", numberKey: "poNumber", dateKey: "poDate", valueKey: "totalAmount" },
  { id: "E06OC", name: "Order Confirmation", stage: "order", action: "Create", numberKey: "confirmationRef", dateKey: "confirmationDate", valueKey: "totalAmount" },
  { id: "E07", name: "Proforma Invoice", stage: "order", action: "Create", numberKey: "invoiceNumber", dateKey: "invoiceDate", valueKey: "invoiceTotal" },
  { id: "E08", name: "Export Sales Contract (Optional)", stage: "order", action: "Create", numberKey: "contractNumber", dateKey: "contractDate", valueKey: "totalAmount" },
  { id: "E09", name: "Letter of Credit", stage: "order", action: "Receive", numberKey: "lcNumber", dateKey: "lcDate", valueKey: "lcAmount" },
  { id: "E10", name: "Commercial Invoice", stage: "preshipment", action: "Create", numberKey: "invoiceNumber", dateKey: "invoiceDate", valueKey: "invoiceTotal" },
  { id: "E10E", name: "E-invoice (IRN)", stage: "preshipment", action: "Receive", numberKey: "irn", dateKey: "ackDate", valueKey: "" },
  { id: "E11", name: "Packing List", stage: "preshipment", action: "Create", numberKey: "packingListNumber", dateKey: "packingDate", valueKey: "" },
  { id: "E12", name: "Booking Confirmation", stage: "preshipment", action: "Receive", numberKey: "bookingNumber", dateKey: "departureDate", valueKey: "" },
  { id: "E13", name: "Pre-shipment Inspection Certificate", stage: "preshipment", action: "Receive", numberKey: "inspectionNumber", dateKey: "inspectionDate", valueKey: "" },
  { id: "E14", name: "Marine Cargo Insurance Certificate", stage: "preshipment", action: "Receive", numberKey: "policyNumber", dateKey: "policyDate", valueKey: "insuredValue" },
  { id: "E15", name: "Certificate of Origin", stage: "preshipment", action: "Receive", numberKey: "certificateNumber", dateKey: "issueDate", valueKey: "" },
  { id: "E15P", name: "Product-specific Certificates", stage: "preshipment", action: "Receive", numberKey: "certificateNumber", dateKey: "issueDate", valueKey: "" },
  { id: "E16", name: "CHA Authorisation Letter", stage: "customs", action: "Send", numberKey: "letterNumber", dateKey: "letterDate", valueKey: "" },
  { id: "E17C", name: "Shipping Bill Checklist", stage: "customs", action: "Create", numberKey: "invoiceNumber", dateKey: "invoiceDate", valueKey: "invoiceValue" },
  { id: "E17", name: "Shipping Bill", stage: "customs", action: "Receive", numberKey: "shippingBillNumber", dateKey: "shippingBillDate", valueKey: "invoiceValue" },
  { id: "E18", name: "Air Waybill (AWB)", stage: "transport", action: "Receive", numberKey: "awbNumber", dateKey: "awbDate", valueKey: "" },
  { id: "E19", name: "Ocean Bill of Lading", stage: "transport", action: "Receive", numberKey: "blNumber", dateKey: "blDate", valueKey: "" },
  { id: "E20", name: "Bill of Exchange", stage: "payment", action: "Create", numberKey: "billNumber", dateKey: "billDate", valueKey: "billAmount" },
  { id: "E21", name: "e-BRC (Payment Realisation)", stage: "payment", action: "Receive", numberKey: "ebrcNumber", dateKey: "realisationDate", valueKey: "realisedAmount" }
];

const WORKFLOW_STAGES = [
  { id: "setup", name: "Company Setup", icon: Building2 },
  { id: "order", name: "Orders & Contracts", icon: ClipboardList },
  { id: "preshipment", name: "Pre-Shipment", icon: Package },
  { id: "customs", name: "Customs Clearance", icon: ShieldCheck },
  { id: "transport", name: "Transportation", icon: Ship },
  { id: "payment", name: "Payment & Closing", icon: CircleDollarSign }
];

function ShipmentDetails({
  shipment,
  onBack,
  onOpenStage,
  nextAction,
  paymentSummary
}) {
  if (!shipment) {
    return (
      <div className="pre-shipment-page">
        <div className="pre-form-card">
          <button className="pre-back-btn" onClick={onBack}>
            <ArrowLeft size={16} /> Back to Export
          </button>
          <h2>No shipment selected</h2>
          <p>Return to the Export overview and select a shipment.</p>
        </div>
      </div>
    );
  }

  const docs = shipment.documents || {};
  const isSea = isSeaTransport(shipment);
  const needsLC = isLetterOfCredit(shipment);
  const needsBill = isBillOfExchangeRequired(shipment);
  const creditDays = getCreditDays(shipment);
  const brokerSaved = isBrokerAuthorisationSaved();
  const destDelivery = isDestinationDelivery(shipment);

  const visibleDocs = DOC_META.filter((doc) => {
    if (doc.id === "E09" && !needsLC) return false;
    if (doc.id === "E13" && !shipment.inspection) return false;
    if (doc.id === "E15" && shipment.cooRequired === false) return false;
    if (doc.id === "E10E" && !shipment.eInvoiceRequired) return false;
    if (doc.id === "E15P" && !shipment.productCertRequired) return false;
    if (
      doc.id === "E14" &&
      !(
        (shipment.insurance && shipment.insuranceByExporter) ||
        isInsuranceRequiredByExporter(shipment)
      )
    ) return false;
    if (doc.id === "E18" && isSea) return false;
    if (doc.id === "E19" && !isSea) return false;
    if (doc.id === "E20" && !needsBill) return false;
    return true;
  });

  const getDocStatus = (docId) => {
    if (docId === "E16" && !docs.E16?.status && brokerSaved) {
      return "Reused (Broker Record)";
    }
    return docs[docId]?.status || "Not Started";
  };

  const currency = paymentSummary?.currency || shipment.currency || "USD";
  const expected = Number(paymentSummary?.expected || shipment.value || 0);
  const paid = Number(paymentSummary?.paid || 0);

  return (
    <div className="pre-shipment-page">
      <div className="pre-shipment-header">
        <div>
          <button className="pre-back-btn" onClick={onBack}>
            <ArrowLeft size={16} /> Back to Export
          </button>
          <span className="pre-eyebrow">EXPORT SHIPMENT / DETAILS</span>
          <h1>{shipment.id} — {shipment.buyer}</h1>
          <p>
            {shipment.product} · {shipment.quantity} · {shipment.country}
            {shipment.destinationPort ? ` (${shipment.destinationPort})` : ""}
          </p>
        </div>

        <div className="pre-progress-info">
          <strong>{shipment.status || "Pending Documents"}</strong>
          <span>Ship-by: {shipment.shipByDate || shipment.date || "Not set"}</span>
        </div>
      </div>

      {nextAction && (
        <div className="pre-success-message" style={{ marginBottom: 20 }}>
          {paymentSummary?.fullPaid && shipment.status === "Completed" ? (
            <CheckCircle2 size={17} />
          ) : (
            <AlertCircle size={17} />
          )}
          <span><strong>Next Action:</strong> {nextAction}</span>
        </div>
      )}

      <div className="pre-layout">
        <aside className="pre-sidebar">
          <h3>WORKFLOW STAGES</h3>

          {WORKFLOW_STAGES.map((stage) => {
            const Icon = stage.icon;
            return (
              <button
                key={stage.id}
                type="button"
                className="pre-document-tab"
                onClick={() => onOpenStage?.(stage.id)}
              >
                <span className="pre-tab-icon"><Icon size={18} /></span>
                <span className="pre-tab-text">
                  <strong>{stage.name}</strong>
                  <small>Open stage</small>
                </span>
                <ArrowRight size={15} />
              </button>
            );
          })}
        </aside>

        <main className="pre-form-card">
          <div className="pre-form-heading">
            <div className="pre-main-icon"><FileText size={22} /></div>
            <div>
              <span>SHIPMENT SUMMARY</span>
              <h2>Order & Payment Overview</h2>
              <p>
                {destDelivery
                  ? "Destination delivery Incoterm (DAP/DPU/DDP): destination steps apply."
                  : "Shipment does not use DAP/DPU/DDP: buyer-end destination steps are not required."}
              </p>
            </div>
          </div>

          <div className="pre-fields-grid">
            <div className="pre-field">
              <label>Buyer / Contact</label>
              <input readOnly value={`${shipment.buyer || "—"} (${shipment.buyerContact || "—"})`} />
            </div>
            <div className="pre-field">
              <label>Destination</label>
              <input readOnly value={`${shipment.country || "—"} · ${shipment.destinationPort || "—"}`} />
            </div>
            <div className="pre-field">
              <label>Order Value</label>
              <input readOnly value={`${currency} ${expected.toLocaleString("en-IN")}`} />
            </div>
            <div className="pre-field">
              <label>Payment Terms</label>
              <input
                readOnly
                value={`${shipment.payment || "—"}${creditDays ? ` (${creditDays} days)` : ""}`}
              />
            </div>
            <div className="pre-field">
              <label>Transport Mode</label>
              <input readOnly value={shipment.transport || "Sea"} />
            </div>
            <div className="pre-field">
              <label>Payment Recorded</label>
              <input readOnly value={`${currency} ${paid.toLocaleString("en-IN")} / ${currency} ${expected.toLocaleString("en-IN")}`} />
            </div>
          </div>

          <div className="pre-form-heading" style={{ marginTop: 28 }}>
            <div className="pre-main-icon"><ClipboardList size={22} /></div>
            <div>
              <span>DOCUMENT REGISTER</span>
              <h2>Export Documents ({visibleDocs.length})</h2>
              <p>Actual document numbers, dates, values and statuses for this shipment.</p>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>
                  <th style={{ padding: "10px 8px" }}>Code</th>
                  <th style={{ padding: "10px 8px" }}>Document</th>
                  <th style={{ padding: "10px 8px" }}>Action</th>
                  <th style={{ padding: "10px 8px" }}>Number</th>
                  <th style={{ padding: "10px 8px" }}>Date</th>
                  <th style={{ padding: "10px 8px" }}>Value</th>
                  <th style={{ padding: "10px 8px" }}>Status</th>
                  <th style={{ padding: "10px 8px" }}></th>
                </tr>
              </thead>
              <tbody>
                {visibleDocs.map((doc) => {
                  const record = docs[doc.id] || {};
                  const data = getDocumentData(record);
                  const status = getDocStatus(doc.id);
                  const docNo = doc.numberKey ? data[doc.numberKey] : "";
                  const docDate = doc.dateKey ? data[doc.dateKey] : "";
                  const ebrcRecords = doc.id === "E21" ? data.records || [] : [];
                  const ebrcCount = Array.isArray(ebrcRecords) ? ebrcRecords.length : 0;
                  const displayNo =
                    doc.id === "E21" && ebrcCount > 0
                      ? `${ebrcCount} e-BRC record(s)`
                      : docNo || "—";
                  const docVal =
                    doc.valueKey && data[doc.valueKey]
                      ? `${data.currency || currency} ${data[doc.valueKey]}`
                      : "—";
                  const isDone = ["Generated", "Confirmed", "Reused (Broker Record)"].includes(status);

                  return (
                    <tr key={doc.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "10px 8px" }}><strong>{doc.id}</strong></td>
                      <td style={{ padding: "10px 8px" }}>{doc.name}</td>
                      <td style={{ padding: "10px 8px" }}>
                        <span className={`tf-action-badge tf-action-${(doc.action || "receive").toLowerCase()}`}>
                          {doc.action || "Receive"}
                        </span>
                      </td>
                      <td style={{ padding: "10px 8px" }}>{displayNo}</td>
                      <td style={{ padding: "10px 8px" }}>{docDate || "—"}</td>
                      <td style={{ padding: "10px 8px" }}>{docVal}</td>
                      <td style={{ padding: "10px 8px" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          {isDone ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                          {status}
                        </span>
                      </td>
                      <td style={{ padding: "10px 8px", textAlign: "right" }}>
                        <button
                          type="button"
                          className="pre-back-btn"
                          style={{ marginBottom: 0 }}
                          onClick={() => onOpenStage?.(doc.stage)}
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </div>
  );
}

export default ShipmentDetails;
