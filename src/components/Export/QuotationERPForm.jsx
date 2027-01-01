import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileText,
  UserRound,
  Building2,
  Package,
  Truck,
  Plus,
  Trash2
} from "lucide-react";
import SensitiveInput from "../common/SensitiveInput";
import {
  CURRENCIES,
  COUNTRIES,
  PORTS,
  INCOTERMS,
  withCurrentOption
} from "./exportConstants";

const PAYMENT_OPTIONS = [
  "Advance",
  "LC",
  "Advance + LC",
  "D/P",
  "D/A",
  "Open Account / Credit",
  "After Shipment (No LC)"
];

const QUOTATION_STATUS_OPTIONS = ["Draft", "Sent", "Accepted", "Expired"];
const UNITS = ["MT", "KG", "PCS", "BOX", "CTN", "SET", "LTR", "SQM", "Other"];

const loadSavedClients = () => {
  try {
    const raw = JSON.parse(localStorage.getItem("tradeflow-clients") || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
};

const makeProductRow = (fallback = {}) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  productName: fallback.productName || "",
  productDescription: fallback.productDescription || "",
  hsCode: fallback.hsCode || "",
  quantity: fallback.quantity ?? "",
  unit: fallback.unit || "MT",
  unitPrice: fallback.unitPrice ?? "",
  lineTotal:
    fallback.quantity && fallback.unitPrice
      ? (Number(fallback.quantity) * Number(fallback.unitPrice)).toFixed(2)
      : fallback.totalAmount || ""
});

function Section({ id, title, icon: Icon, isOpen, onToggle, children }) {
  return (
    <div className="qerp-section" data-section={id}>
      <button
        type="button"
        className="qerp-section-header"
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <span className="qerp-chevron">
          {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </span>
        <span className="qerp-section-icon">
          <Icon size={14} />
        </span>
        <span className="qerp-section-title">{title}</span>
      </button>

      {isOpen && <div className="qerp-section-body">{children}</div>}
    </div>
  );
}

export default function QuotationERPForm({
  formId = "E05",
  formData,
  setFormData,
  handleChange
}) {
  const isPO = formId === "E06";
  const isOC = formId === "E06OC";
  const showExporter = !isPO;
  const needsCreditPeriod = ["D/P", "D/A", "Open Account / Credit"].includes(
    formData.paymentTerms
  );
  const [open, setOpen] = useState({
    order: true,
    client: true,
    exporter: false,
    products: true,
    delivery: true
  });
  const [showNewClientHint, setShowNewClientHint] = useState(false);

  const clients = useMemo(() => loadSavedClients(), []);

  const toggle = (key) => {
    setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const productLines =
    Array.isArray(formData.productLines) && formData.productLines.length > 0
      ? formData.productLines
      : [makeProductRow(formData)];

  const syncProductsToForm = (rows) => {
    const total = rows.reduce((sum, r) => sum + Number(r.lineTotal || 0), 0);
    const first = rows[0] || {};
    setFormData((prev) => ({
      ...prev,
      productLines: rows,
      productName: first.productName || "",
      productDescription: first.productDescription || "",
      productSpecification: first.productDescription || prev.productSpecification || "",
      quantity: first.quantity ?? "",
      unit: first.unit || "",
      unitPrice: first.unitPrice ?? "",
      totalAmount: total > 0 ? total.toFixed(2) : ""
    }));
  };

  const updateProductRow = (id, field, value) => {
    const nextRows = productLines.map((row) => {
      if (row.id !== id) return row;
      const next = { ...row, [field]: value };
      if (field === "quantity" || field === "unitPrice") {
        const qty = Number(next.quantity);
        const price = Number(next.unitPrice);
        next.lineTotal =
          next.quantity !== "" &&
          next.unitPrice !== "" &&
          Number.isFinite(qty) &&
          Number.isFinite(price)
            ? (qty * price).toFixed(2)
            : "";
      }
      return next;
    });
    syncProductsToForm(nextRows);
  };

  const handleAddProduct = () => {
    syncProductsToForm([...productLines, makeProductRow()]);
  };

  const handleRemoveProduct = (id) => {
    if (productLines.length <= 1) return;
    syncProductsToForm(productLines.filter((r) => r.id !== id));
  };

  const handleClientSelect = (event) => {
    const selectedName = event.target.value;
    if (!selectedName) {
      setShowNewClientHint(false);
      return;
    }
    const client = clients.find((c) => c.company === selectedName);
    if (!client) return;
    setShowNewClientHint(false);
    setFormData((prev) => ({
      ...prev,
      selectedClient: client.company || "",
      buyerName: client.company || "",
      buyerEmail: client.email || "",
      buyerPhone: client.phone || "",
      buyerCountry: client.country || prev.buyerCountry || "",
      buyerAddress: prev.buyerAddress || client.address || ""
    }));
  };

  const grandTotal = productLines.reduce(
    (sum, r) => sum + Number(r.lineTotal || 0),
    0
  );

  return (
    <div className="qerp-wrap">
      {/* 1. ORDER INFORMATION */}
      <Section
        id="order"
        title="ORDER INFORMATION"
        icon={FileText}
        isOpen={open.order}
        onToggle={() => toggle("order")}
      >
        {isPO ? (
          <div className="qerp-grid qerp-grid-4">
            <div className="qerp-field">
              <label htmlFor="E06-poNumber">
                PURCHASE ORDER NUMBER <span className="order-required">*</span>
              </label>
              <input
                id="E06-poNumber"
                name="poNumber"
                value={formData.poNumber || ""}
                onChange={handleChange}
                required
                placeholder="PO-2026-0001"
              />
            </div>

            <div className="qerp-field">
              <label htmlFor="E06-poDate">
                PURCHASE ORDER DATE <span className="order-required">*</span>
              </label>
              <input
                id="E06-poDate"
                name="poDate"
                type="date"
                value={formData.poDate || ""}
                onChange={handleChange}
                required
              />
            </div>

            <div className="qerp-field">
              <label htmlFor="E06-currency">
                CURRENCY <span className="order-required">*</span>
              </label>
              <select
                id="E06-currency"
                name="currency"
                value={formData.currency || "USD"}
                onChange={handleChange}
                required
              >
                {withCurrentOption(CURRENCIES, formData.currency).map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>

            <div className="qerp-field">
              <label htmlFor="E06-shipByDate">
                SHIP BY DATE <span className="order-required">*</span>
              </label>
              <input
                id="E06-shipByDate"
                name="shipByDate"
                type="date"
                value={formData.shipByDate || ""}
                onChange={handleChange}
                required
              />
            </div>
          </div>
        ) : isOC ? (
          <div className="qerp-grid qerp-grid-4">
            <div className="qerp-field">
              <label htmlFor="E06OC-confirmationRef">
                CONFIRMATION REF <span className="order-required">*</span>
              </label>
              <input
                id="E06OC-confirmationRef"
                name="confirmationRef"
                value={formData.confirmationRef || ""}
                onChange={handleChange}
                required
                placeholder="OC-2026-0001"
              />
            </div>

            <div className="qerp-field">
              <label htmlFor="E06OC-confirmationDate">
                CONFIRMATION DATE <span className="order-required">*</span>
              </label>
              <input
                id="E06OC-confirmationDate"
                name="confirmationDate"
                type="date"
                value={formData.confirmationDate || ""}
                onChange={handleChange}
                required
              />
            </div>

            <div className="qerp-field">
              <label htmlFor="E06OC-poNumber">
                BUYER&apos;S PO NUMBER <span className="order-required">*</span>
              </label>
              <input
                id="E06OC-poNumber"
                name="poNumber"
                value={formData.poNumber || ""}
                onChange={handleChange}
                required
                placeholder="Buyer PO number"
              />
            </div>

            <div className="qerp-field">
              <label htmlFor="E06OC-poDate">BUYER&apos;S PO DATE</label>
              <input
                id="E06OC-poDate"
                name="poDate"
                type="date"
                value={formData.poDate || ""}
                onChange={handleChange}
              />
            </div>

            <div className="qerp-field">
              <label htmlFor="E06OC-currency">
                CURRENCY <span className="order-required">*</span>
              </label>
              <select
                id="E06OC-currency"
                name="currency"
                value={formData.currency || "USD"}
                onChange={handleChange}
                required
              >
                {withCurrentOption(CURRENCIES, formData.currency).map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>

            <div className="qerp-field">
              <label htmlFor="E06OC-shipByDate">
                LATEST SHIPMENT DATE <span className="order-required">*</span>
              </label>
              <input
                id="E06OC-shipByDate"
                name="shipByDate"
                type="date"
                value={formData.shipByDate || ""}
                onChange={handleChange}
                required
              />
            </div>

            <div className="qerp-field">
              <label htmlFor="E06OC-lcDeadline">LC DEADLINE (IF LC)</label>
              <input
                id="E06OC-lcDeadline"
                name="lcDeadline"
                type="date"
                value={formData.lcDeadline || ""}
                onChange={handleChange}
              />
            </div>
          </div>
        ) : (
        <div className="qerp-grid qerp-grid-4">
          <div className="qerp-field">
            <label htmlFor="E05-quotationNumber">
              QUOTATION NUMBER <span className="order-required">*</span>
            </label>
            <input
              id="E05-quotationNumber"
              name="quotationNumber"
              value={formData.quotationNumber || ""}
              onChange={handleChange}
              required
              placeholder="QTN/2026-27/0001"
            />
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-quotationDate">
              QUOTATION DATE <span className="order-required">*</span>
            </label>
            <input
              id="E05-quotationDate"
              name="quotationDate"
              type="date"
              value={formData.quotationDate || ""}
              onChange={handleChange}
              required
            />
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-validityDate">
              VALIDITY <span className="order-required">*</span>
            </label>
            <input
              id="E05-validityDate"
              name="validityDate"
              type="date"
              value={formData.validityDate || ""}
              onChange={handleChange}
              required
            />
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-quotationStatus">STATUS</label>
            <select
              id="E05-quotationStatus"
              name="quotationStatus"
              value={formData.quotationStatus || "Draft"}
              onChange={handleChange}
            >
              {QUOTATION_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-currency">
              CURRENCY <span className="order-required">*</span>
            </label>
            <select
              id="E05-currency"
              name="currency"
              value={formData.currency || "USD"}
              onChange={handleChange}
              required
            >
              {withCurrentOption(CURRENCIES, formData.currency).map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-exchangeRate">EXCHANGE RATE</label>
            <input
              id="E05-exchangeRate"
              name="exchangeRate"
              type="number"
              min="0"
              step="0.01"
              value={formData.exchangeRate || ""}
              onChange={handleChange}
              placeholder="e.g. 84.50"
            />
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-buyerOrderRef">BUYER ORDER REF</label>
            <input
              id="E05-buyerOrderRef"
              name="buyerOrderRef"
              value={formData.buyerOrderRef || ""}
              onChange={handleChange}
              placeholder="PO-2026-XXX"
            />
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-internalRef">INTERNAL REF</label>
            <input
              id="E05-internalRef"
              name="internalRef"
              value={formData.internalRef || ""}
              onChange={handleChange}
              placeholder="Internal reference"
            />
          </div>
        </div>
        )}
      </Section>

      {/* 2. CLIENT / BUYER DETAILS */}
      <Section
        id="client"
        title="CLIENT / BUYER"
        icon={UserRound}
        isOpen={open.client}
        onToggle={() => toggle("client")}
      >
        <div className="qerp-grid qerp-grid-4">
          <div className="qerp-field qerp-span-2">
            <label htmlFor="E05-selectClient">SELECT CLIENT</label>
            <select
              id="E05-selectClient"
              value={formData.selectedClient || ""}
              onChange={handleClientSelect}
            >
              <option value="">— Choose client —</option>
              {clients.map((c) => (
                <option key={c.id || c.company} value={c.company}>
                  {c.company}
                  {c.country ? ` (${c.country})` : ""}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="qerp-inline-link"
              onClick={() => {
                setShowNewClientHint(true);
                setFormData((prev) => ({
                  ...prev,
                  selectedClient: "",
                  buyerName: "",
                  buyerEmail: "",
                  buyerPhone: "",
                  buyerAddress: ""
                }));
              }}
            >
              + Create New Client
            </button>
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-buyerName">
              BUYER NAME <span className="order-required">*</span>
            </label>
            <input
              id="E05-buyerName"
              name="buyerName"
              value={formData.buyerName || ""}
              onChange={handleChange}
              required
              placeholder="Enter buyer name"
            />
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-buyerCountry">
              BUYER COUNTRY <span className="order-required">*</span>
            </label>
            <select
              id="E05-buyerCountry"
              name="buyerCountry"
              value={formData.buyerCountry || ""}
              onChange={handleChange}
              required
            >
              <option value="">Select country</option>
              {withCurrentOption(COUNTRIES, formData.buyerCountry).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-buyerEmail">BUYER EMAIL</label>
            <input
              id="E05-buyerEmail"
              name="buyerEmail"
              type="email"
              value={formData.buyerEmail || ""}
              onChange={handleChange}
              placeholder="buyer@company.com"
            />
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-buyerPhone">BUYER PHONE</label>
            <input
              id="E05-buyerPhone"
              name="buyerPhone"
              value={formData.buyerPhone || ""}
              onChange={handleChange}
              placeholder="+1 000 000 0000"
            />
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-buyerAddress">BILL TO</label>
            <input
              id="E05-buyerAddress"
              name="buyerAddress"
              value={formData.buyerAddress || ""}
              onChange={handleChange}
              placeholder="Bill To address"
            />
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-dispatchTo">DISPATCH TO</label>
            <input
              id="E05-dispatchTo"
              name="dispatchTo"
              value={formData.dispatchTo || ""}
              onChange={handleChange}
              placeholder="Dispatch To location"
            />
          </div>
        </div>

        {showNewClientHint && (
          <p className="qerp-hint">
            Enter the new client&apos;s name, country, email, phone, and address above.
          </p>
        )}
      </Section>

      {/* 3. EXPORTER DETAILS */}
      {showExporter && (
      <Section
        id="exporter"
        title="EXPORTER DETAILS"
        icon={Building2}
        isOpen={open.exporter}
        onToggle={() => toggle("exporter")}
      >
        <div className="qerp-grid qerp-grid-4">
          <div className="qerp-field">
            <label htmlFor={`${formId}-exporterName`}>EXPORTER COMPANY NAME</label>
            <input
              id={`${formId}-exporterName`}
              name="exporterName"
              value={formData.exporterName || ""}
              onChange={handleChange}
              placeholder="Company legal name"
            />
          </div>

          <div className="qerp-field">
            <label htmlFor={`${formId}-exporterEmail`}>EXPORTER EMAIL</label>
            <input
              id={`${formId}-exporterEmail`}
              name="exporterEmail"
              type="email"
              value={formData.exporterEmail || ""}
              onChange={handleChange}
              placeholder="sales@company.com"
            />
          </div>

          <div className="qerp-field">
            <label htmlFor={`${formId}-exporterPhone`}>EXPORTER PHONE</label>
            <input
              id={`${formId}-exporterPhone`}
              name="exporterPhone"
              value={formData.exporterPhone || ""}
              onChange={handleChange}
              placeholder="+91 00000 00000"
            />
          </div>

          <div className="qerp-field">
            <label htmlFor={`${formId}-exporterIEC`}>IEC NUMBER</label>
            <SensitiveInput
              id={`${formId}-exporterIEC`}
              name="exporterIEC"
              fieldName="exporterIEC"
              value={formData.exporterIEC || ""}
              onChange={handleChange}
              placeholder="IEC Number"
            />
          </div>

          {isOC && (
            <>
              <div className="qerp-field">
                <label htmlFor="E06OC-exporterGSTIN">GSTIN</label>
                <SensitiveInput
                  id="E06OC-exporterGSTIN"
                  name="exporterGSTIN"
                  fieldName="exporterGSTIN"
                  value={formData.exporterGSTIN || ""}
                  onChange={handleChange}
                  placeholder="GSTIN"
                />
              </div>

              <div className="qerp-field">
                <label htmlFor="E06OC-exporterPAN">PAN NUMBER</label>
                <SensitiveInput
                  id="E06OC-exporterPAN"
                  name="exporterPAN"
                  fieldName="exporterPAN"
                  value={formData.exporterPAN || ""}
                  onChange={handleChange}
                  placeholder="PAN Number"
                />
              </div>
            </>
          )}

          <div className="qerp-field qerp-span-4">
            <label htmlFor={`${formId}-exporterAddress`}>EXPORTER ADDRESS</label>
            <input
              id={`${formId}-exporterAddress`}
              name="exporterAddress"
              value={formData.exporterAddress || ""}
              onChange={handleChange}
              placeholder="Full registered exporter address"
            />
          </div>
        </div>
      </Section>
      )}

      {/* 4. PRODUCT / ORDER DETAILS */}
      <Section
        id="products"
        title="PRODUCT / ORDER DETAILS"
        icon={Package}
        isOpen={open.products}
        onToggle={() => toggle("products")}
      >
        <div className="tf-invoice-table-wrap" style={{ marginBottom: 10 }}>
          <table className="tf-invoice-table" style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th style={{ width: 34 }}>#</th>
                <th style={{ minWidth: 140 }}>Product Name *</th>
                <th style={{ minWidth: 150 }}>Description</th>
                <th style={{ width: 96 }}>HS Code</th>
                <th style={{ width: 84 }}>Qty *</th>
                <th style={{ width: 84 }}>Unit</th>
                <th style={{ width: 104 }}>Unit Price *</th>
                <th style={{ width: 112 }}>Total ({formData.currency || "USD"})</th>
                <th style={{ width: 44 }}></th>
              </tr>
            </thead>
            <tbody>
              {productLines.map((row, index) => (
                <tr key={row.id}>
                  <td><strong>{index + 1}</strong></td>
                  <td>
                    <input
                      required
                      value={row.productName || ""}
                      onChange={(e) =>
                        updateProductRow(row.id, "productName", e.target.value)
                      }
                      placeholder="Product name"
                    />
                  </td>
                  <td>
                    <input
                      value={row.productDescription || ""}
                      onChange={(e) =>
                        updateProductRow(row.id, "productDescription", e.target.value)
                      }
                      placeholder="Specs / grade"
                    />
                  </td>
                  <td>
                    <input
                      value={row.hsCode || ""}
                      onChange={(e) =>
                        updateProductRow(row.id, "hsCode", e.target.value)
                      }
                      placeholder="HS code"
                    />
                  </td>
                  <td>
                    <input
                      required
                      type="number"
                      min="0"
                      step="any"
                      value={row.quantity ?? ""}
                      onChange={(e) =>
                        updateProductRow(row.id, "quantity", e.target.value)
                      }
                      placeholder="Qty"
                    />
                  </td>
                  <td>
                    <select
                      value={row.unit || "MT"}
                      onChange={(e) =>
                        updateProductRow(row.id, "unit", e.target.value)
                      }
                    >
                      {withCurrentOption(UNITS, row.unit).map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      required
                      type="number"
                      min="0"
                      step="any"
                      value={row.unitPrice ?? ""}
                      onChange={(e) =>
                        updateProductRow(row.id, "unitPrice", e.target.value)
                      }
                      placeholder="0.00"
                    />
                  </td>
                  <td>
                    <input
                      readOnly
                      value={row.lineTotal || "0.00"}
                      style={{ fontWeight: 700 }}
                    />
                  </td>
                  <td style={{ textAlign: "center" }}>
                    {productLines.length > 1 && (
                      <button
                        type="button"
                        className="export-order-remove-btn"
                        style={{ padding: "5px" }}
                        onClick={() => handleRemoveProduct(row.id)}
                        title="Remove product"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="qerp-products-footer">
          <button
            type="button"
            className="qerp-add-btn"
            onClick={handleAddProduct}
          >
            <Plus size={14} /> Add Product
          </button>

          <div className="qerp-total-pill">
            <span>Total Amount</span>
            <strong>
              {formData.currency || "USD"}{" "}
              {grandTotal.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              })}
            </strong>
          </div>
        </div>
      </Section>

      {/* 5. DELIVERY & PAYMENT DETAILS */}
      <Section
        id="delivery"
        title="DELIVERY & PAYMENT DETAILS"
        icon={Truck}
        isOpen={open.delivery}
        onToggle={() => toggle("delivery")}
      >
        <div className="qerp-grid qerp-grid-4">
          <div className="qerp-field">
            <label htmlFor="E05-deliveryTerms">
              INCOTERMS <span className="order-required">*</span>
            </label>
            <select
              id="E05-deliveryTerms"
              name="deliveryTerms"
              value={formData.deliveryTerms || ""}
              onChange={handleChange}
              required
            >
              <option value="">Select Incoterm</option>
              {withCurrentOption(INCOTERMS, formData.deliveryTerms).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-portOfLoading">PORT OF LOADING</label>
            <select
              id="E05-portOfLoading"
              name="portOfLoading"
              value={formData.portOfLoading || ""}
              onChange={handleChange}
            >
              <option value="">Select port</option>
              {withCurrentOption(PORTS, formData.portOfLoading).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-destinationPort">PORT OF DISCHARGE</label>
            <select
              id="E05-destinationPort"
              name="destinationPort"
              value={formData.destinationPort || ""}
              onChange={handleChange}
            >
              <option value="">Select port</option>
              {withCurrentOption(PORTS, formData.destinationPort).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="qerp-field">
            <label htmlFor="E05-paymentTerms">
              PAYMENT TERMS <span className="order-required">*</span>
            </label>
            <select
              id="E05-paymentTerms"
              name="paymentTerms"
              value={formData.paymentTerms || ""}
              onChange={handleChange}
              required
            >
              <option value="">Select payment terms</option>
              {withCurrentOption(PAYMENT_OPTIONS, formData.paymentTerms).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="qerp-field qerp-span-2">
            <label htmlFor={`${formId}-shipmentTime`}>
              {isPO
                ? "CREDIT PERIOD (DAYS)"
                : isOC
                  ? "PACKING SUMMARY"
                  : "DELIVERY TERMS / SHIPMENT TIME"}
            </label>
            {isPO ? (
              <input
                id="E06-creditPeriodDays"
                name="creditPeriodDays"
                type="number"
                min="1"
                value={formData.creditPeriodDays || ""}
                onChange={handleChange}
                required={needsCreditPeriod}
                placeholder={
                  needsCreditPeriod ? "Required (e.g. 60)" : "Optional"
                }
              />
            ) : isOC ? (
              <input
                id="E06OC-packingSummary"
                name="packingSummary"
                value={formData.packingSummary || ""}
                onChange={handleChange}
                placeholder="Enter packing summary"
              />
            ) : (
              <input
                id="E05-shipmentTime"
                name="shipmentTime"
                value={formData.shipmentTime || ""}
                onChange={handleChange}
                placeholder="e.g. Within 30 days of receiving LC or advance"
              />
            )}
          </div>

          {isOC && (
            <div className="qerp-field qerp-span-2">
              <label htmlFor="E06OC-documentsToProvide">DOCUMENTS WE WILL PROVIDE</label>
              <input
                id="E06OC-documentsToProvide"
                name="documentsToProvide"
                value={formData.documentsToProvide || ""}
                onChange={handleChange}
                placeholder="e.g. Commercial Invoice, Packing List, B/L, COO"
              />
            </div>
          )}

          {isPO && (
            <div className="qerp-field qerp-span-2">
              <label htmlFor="E06-destinationCountry">
                DESTINATION COUNTRY <span className="order-required">*</span>
              </label>
              <select
                id="E06-destinationCountry"
                name="destinationCountry"
                value={formData.destinationCountry || ""}
                onChange={handleChange}
                required
              >
                <option value="">Select destination country</option>
                {withCurrentOption(COUNTRIES, formData.destinationCountry).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </Section>
    </div>
  );
}
