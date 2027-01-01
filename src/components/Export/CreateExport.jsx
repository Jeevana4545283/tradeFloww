import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Plus,
  Search,
  UserRoundCheck,
  Trash2,
  Upload,
  FileText,
  Eye,
  X
} from "lucide-react";
import {
  COUNTRIES,
  PORTS,
  CURRENCIES,
  PAYMENT_OPTIONS,
  getAllowedIncoterms,
  getIncotermCode,
  getIncotermRule,
  isSeaOnlyIncoterm
} from "./exportConstants";

const UNITS = ["MT", "KG", "PCS", "BOX", "CTN", "SET", "LTR", "SQM", "Other"];
const MAX_UPLOAD_SIZE = 3 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png"
];

const createEmptyOrder = () => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  product: "",
  description: "",
  quantity: "",
  unit: "MT",
  unitPrice: "",
  taxRate: "0",
  taxAmount: "0.00",
  totalAmount: ""
});

const loadClients = () => {
  try {
    const saved = JSON.parse(
      localStorage.getItem("tradeflow-clients") || "[]"
    );
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const formatFileSize = bytes => {
  const num = Number(bytes || 0);
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
};

const calcOrderLine = (quantity, unitPrice, taxRate = 0) => {
  const qty = Number(quantity);
  const price = Number(unitPrice);
  const taxPct = Number(taxRate || 0);
  if (!Number.isFinite(qty) || !Number.isFinite(price) || qty < 0 || price < 0) {
    return { base: 0, taxAmount: "", totalAmount: "" };
  }
  if (quantity === "" || unitPrice === "") {
    return { base: 0, taxAmount: "", totalAmount: "" };
  }
  const base = qty * price;
  const tax = Number.isFinite(taxPct) && taxPct > 0 ? (base * taxPct) / 100 : 0;
  return {
    base,
    taxAmount: tax.toFixed(2),
    totalAmount: (base + tax).toFixed(2)
  };
};

export default function CreateExport({
  form,
  setForm,
  onClose,
  onSubmit
}) {
  const [clients, setClients] = useState(loadClients);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [uploadError, setUploadError] = useState("");
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    setClients(loadClients());
  }, []);

  const orders = Array.isArray(form.orders) && form.orders.length > 0
    ? form.orders
    : [createEmptyOrder()];

  const uploadedDocuments = Array.isArray(form.uploadedDocuments)
    ? form.uploadedDocuments
    : [];

  const { subtotal, taxTotal, totalExportValue } = useMemo(() => {
    return orders.reduce(
      (acc, item) => {
        const qty = Number(item.quantity || 0);
        const price = Number(item.unitPrice || 0);
        const taxPct = Number(item.taxRate || 0);
        if (Number.isFinite(qty) && Number.isFinite(price) && qty > 0 && price >= 0) {
          const base = qty * price;
          const tax = Number.isFinite(taxPct) && taxPct > 0 ? (base * taxPct) / 100 : 0;
          acc.subtotal += base;
          acc.taxTotal += tax;
          acc.totalExportValue += base + tax;
        }
        return acc;
      },
      { subtotal: 0, taxTotal: 0, totalExportValue: 0 }
    );
  }, [orders]);

  useEffect(() => {
    const formatted = totalExportValue > 0 ? totalExportValue.toFixed(2) : "";
    if (String(form.value || "") !== formatted) {
      setForm(previous => ({
        ...previous,
        value: formatted
      }));
    }
  }, [totalExportValue]);

  const normalize = value =>
    String(value || "").trim().toLowerCase();

  const matchingClients = useMemo(() => {
    const query = normalize(form.buyer);
    if (!query) return [];

    return clients.filter(client =>
      normalize(client.company).includes(query)
    );
  }, [clients, form.buyer]);

  const updateField = (field, value) => {
    setForm(previous => ({
      ...previous,
      [field]: value
    }));
  };

  const selectClient = client => {
    setSelectedClient(client);

    setForm(previous => ({
      ...previous,
      buyer: client.company || "",
      buyerContact: client.contact || "",
      buyerEmail: client.email || "",
      buyerPhone: client.phone || "",
      country: client.country || ""
    }));

    setShowSuggestions(false);
  };

  const handleBuyerChange = value => {
    setSelectedClient(null);

    setForm(previous => ({
      ...previous,
      buyer: value,
      buyerContact: "",
      buyerEmail: "",
      buyerPhone: "",
      country: ""
    }));

    setShowSuggestions(true);

    const exactMatch = clients.find(
      client => normalize(client.company) === normalize(value)
    );

    if (exactMatch) selectClient(exactMatch);
  };

  // Multiple orders handlers
  const updateOrderField = (orderId, field, value) => {
    setForm(previous => {
      const currentOrders =
        Array.isArray(previous.orders) && previous.orders.length > 0
          ? previous.orders
          : [createEmptyOrder()];

      const updatedOrders = currentOrders.map(order => {
        if (order.id !== orderId) return order;
        const next = { ...order, [field]: value };
        if (field === "quantity" || field === "unitPrice" || field === "taxRate") {
          const calc = calcOrderLine(next.quantity, next.unitPrice, next.taxRate);
          next.taxAmount = calc.taxAmount;
          next.totalAmount = calc.totalAmount;
        }
        return next;
      });

      const total = updatedOrders.reduce((sum, item) => {
        const val = Number(item.totalAmount);
        return sum + (Number.isFinite(val) ? val : 0);
      }, 0);

      return {
        ...previous,
        orders: updatedOrders,
        value: total > 0 ? total.toFixed(2) : ""
      };
    });
  };

  const handleAddOrder = () => {
    setForm(previous => {
      const currentOrders =
        Array.isArray(previous.orders) && previous.orders.length > 0
          ? previous.orders
          : [createEmptyOrder()];

      return {
        ...previous,
        orders: [...currentOrders, createEmptyOrder()]
      };
    });
  };

  const handleRemoveOrder = orderId => {
    setForm(previous => {
      const currentOrders = Array.isArray(previous.orders)
        ? previous.orders
        : [];
      if (currentOrders.length <= 1) return previous;

      const updatedOrders = currentOrders.filter(
        order => order.id !== orderId
      );

      const total = updatedOrders.reduce((sum, item) => {
        const val = Number(item.totalAmount);
        return sum + (Number.isFinite(val) ? val : 0);
      }, 0);

      return {
        ...previous,
        orders: updatedOrders,
        value: total > 0 ? total.toFixed(2) : ""
      };
    });
  };

  // Document upload handlers
  const handleFileChange = event => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    setUploadError("");

    files.forEach(file => {
      const validExt = /\.(pdf|jpe?g|png)$/i.test(file.name);
      if (!ALLOWED_UPLOAD_TYPES.includes(file.type) && !validExt) {
        setUploadError(
          `Unsupported file "${file.name}". Only PDF, JPG, JPEG, and PNG files are allowed.`
        );
        return;
      }

      if (file.size > MAX_UPLOAD_SIZE) {
        setUploadError(
          `File "${file.name}" exceeds the 3 MB limit for browser storage.`
        );
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const docRecord = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          type: file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/png"),
          size: file.size,
          dataUrl: reader.result,
          uploadedAt: new Date().toISOString()
        };

        setForm(previous => ({
          ...previous,
          uploadedDocuments: [
            ...(Array.isArray(previous.uploadedDocuments)
              ? previous.uploadedDocuments
              : []),
            docRecord
          ]
        }));
      };
      reader.onerror = () => {
        setUploadError(`Unable to read "${file.name}".`);
      };
      reader.readAsDataURL(file);
    });

    event.target.value = "";
  };

  const handleRemoveDocument = docId => {
    setForm(previous => ({
      ...previous,
      uploadedDocuments: (previous.uploadedDocuments || []).filter(
        doc => doc.id !== docId
      )
    }));
    if (previewDoc?.id === docId) {
      setPreviewDoc(null);
    }
  };

  const needsCreditPeriod =
    form.payment === "D/P" || form.payment === "D/A";

  const needsOtherPort = form.destinationPort === "Other / Not listed";
  const allowedIncoterms = getAllowedIncoterms(form.transport);
  const selectedIncotermRule = getIncotermRule(form.incoterm);
  const selectedIncotermCode = getIncotermCode(form.incoterm);
  const insuranceMandatory = selectedIncotermRule?.insurance === "Exporter";

  const handleTransportChange = value => {
    setForm(previous => {
      const next = { ...previous, transport: value };
      if (value === "Air" && isSeaOnlyIncoterm(previous.incoterm)) {
        next.incoterm = "FCA - Free Carrier";
      }
      return next;
    });
  };

  const handleIncotermChange = value => {
    const rule = getIncotermRule(value);
    setForm(previous => ({
      ...previous,
      incoterm: value,
      ...(rule?.insurance === "Exporter"
        ? { insurance: true, insuranceByExporter: true }
        : {})
    }));
  };

  const handleSubmit = event => {
    event.preventDefault();

    if (!form.destinationPort) {
      alert("Please select a destination port.");
      return;
    }

    if (needsOtherPort && !String(form.otherDestinationPort || "").trim()) {
      alert("Please enter the destination port.");
      return;
    }

    const invalidOrder = orders.find(
      order =>
        !String(order.product || "").trim() ||
        !Number(order.quantity) ||
        Number(order.quantity) <= 0 ||
        !String(order.unit || "").trim() ||
        order.unitPrice === "" ||
        Number(order.unitPrice) < 0
    );

    if (invalidOrder) {
      alert(
        "Please complete Product Name, Quantity, Unit, and Unit Price for every order."
      );
      return;
    }

    if (totalExportValue <= 0) {
      alert("Total export value must be greater than zero.");
      return;
    }

    if (form.transport === "Air" && isSeaOnlyIncoterm(form.incoterm)) {
      alert(
        `${selectedIncotermCode} is only valid for Sea & Inland Waterways. Choose EXW, FCA, CPT, CIP, DAP, DPU, or DDP for Air.`
      );
      return;
    }

    if (needsCreditPeriod && !Number(form.creditDays)) {
      alert("Please enter the credit period in days.");
      return;
    }

    onSubmit(event);
  };

  return (
    <div className="export-page">
      {/* HEADER */}
      <div className="export-header">
        <div>
          <button
            type="button"
            className="company-back-button"
            onClick={onClose}
            style={{ marginBottom: "10px" }}
          >
            <ArrowLeft size={16} />
            Back to Export
          </button>

          <div className="export-breadcrumb">
            TradeFlow
            <ChevronRight size={13} />
            Export
            <ChevronRight size={13} />
            Create Export
          </div>

          <h1>Create Export Shipment</h1>
          <p>
            Enter buyer details, add one or more product orders, and upload
            export documents.
          </p>
        </div>
      </div>

      <form className="export-create-card" onSubmit={handleSubmit}>
        {/* BUYER DETAILS */}
        <div className="export-form-section" style={{ marginTop: 0, paddingTop: 0, borderTop: "none" }}>
          <h3>Buyer / Client Details</h3>
          <p>Search for an existing client or enter a new buyer.</p>
        </div>

        <div className="export-form-grid">
          <label className="export-buyer-search-field">
            Buyer / Company Name *
            <div style={{ position: "relative" }}>
              <input
                required
                value={form.buyer || ""}
                onChange={event => handleBuyerChange(event.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() =>
                  setTimeout(() => setShowSuggestions(false), 150)
                }
                placeholder="Search existing client or enter company name"
                autoComplete="off"
                style={{ width: "100%" }}
              />

              <Search
                size={16}
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#64748b",
                  pointerEvents: "none"
                }}
              />

              {showSuggestions && matchingClients.length > 0 && (
                <div
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    zIndex: 20,
                    background: "#fff",
                    border: "1px solid #dbe3eb",
                    borderRadius: "8px",
                    boxShadow: "0 8px 20px rgba(0,0,0,0.10)",
                    maxHeight: "190px",
                    overflowY: "auto"
                  }}
                >
                  {matchingClients.map(client => (
                    <button
                      key={client.id}
                      type="button"
                      onMouseDown={event => event.preventDefault()}
                      onClick={() => selectClient(client)}
                      style={{
                        width: "100%",
                        padding: "11px 13px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        gap: "3px",
                        border: "none",
                        borderBottom: "1px solid #eef2f6",
                        background: "#fff",
                        cursor: "pointer",
                        textAlign: "left"
                      }}
                    >
                      <strong style={{ color: "#172b4d" }}>
                        {client.company}
                      </strong>
                      <small style={{ color: "#64748b" }}>
                        {client.contact || "Contact not available"}
                        {client.country ? ` · ${client.country}` : ""}
                      </small>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </label>

          <label>
            Contact Person *
            <input
              required
              value={form.buyerContact || ""}
              onChange={event =>
                updateField("buyerContact", event.target.value)
              }
              placeholder="Enter contact person"
            />
          </label>

          <label>
            Email Address *
            <input
              required
              type="email"
              value={form.buyerEmail || ""}
              onChange={event =>
                updateField("buyerEmail", event.target.value)
              }
              placeholder="buyer@company.com"
            />
          </label>

          <label>
            Phone Number *
            <input
              required
              type="tel"
              value={form.buyerPhone || ""}
              onChange={event =>
                updateField("buyerPhone", event.target.value)
              }
              placeholder="Enter phone number"
            />
          </label>

          <label>
            Destination Country *
            <select
              required
              value={form.country || ""}
              onChange={event => updateField("country", event.target.value)}
            >
              <option value="">Select destination country</option>
              {COUNTRIES.map(country => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </label>

          <label>
            Destination Port *
            <select
              required
              value={form.destinationPort || ""}
              onChange={event => {
                updateField("destinationPort", event.target.value);
                if (event.target.value !== "Other / Not listed") {
                  updateField("otherDestinationPort", "");
                }
              }}
            >
              <option value="">Select destination port</option>
              {PORTS.map(port => (
                <option key={port} value={port}>
                  {port}
                </option>
              ))}
            </select>
          </label>

          {needsOtherPort && (
            <label>
              Enter Destination Port *
              <input
                required
                value={form.otherDestinationPort || ""}
                onChange={event =>
                  updateField("otherDestinationPort", event.target.value)
                }
                placeholder="Enter port name and country"
              />
            </label>
          )}
        </div>

        {selectedClient && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "9px",
              padding: "11px 13px",
              marginTop: "12px",
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              borderRadius: "8px",
              color: "#047857",
              fontSize: "13px"
            }}
          >
            <UserRoundCheck size={18} />
            Existing client selected. Saved details have been filled in.
          </div>
        )}

        {!selectedClient && form.buyer?.trim() && (
          <p style={{ color: "#64748b", fontSize: "12px", marginTop: "8px" }}>
            New buyer details will be saved to the Clients page when the
            export is created.
          </p>
        )}

        {/* ORDER DETAILS (INVOICE-STYLE MULTIPLE PRODUCTS TABLE) */}
        <div className="export-form-section export-order-section-header">
          <div>
            <h3>Order Details</h3>
            <p>Add multiple products using the invoice table. Taxes and total export value update automatically.</p>
          </div>

          <button
            type="button"
            className="export-outline-btn"
            onClick={handleAddOrder}
          >
            <Plus size={16} />
            Add Order
          </button>
        </div>

        <div className="tf-invoice-table-wrap">
          <table className="tf-invoice-table">
            <thead>
              <tr>
                <th style={{ width: 38 }}>#</th>
                <th style={{ minWidth: 150 }}>Product Name *</th>
                <th style={{ minWidth: 160 }}>Description</th>
                <th style={{ width: 90 }}>Qty *</th>
                <th style={{ width: 90 }}>Unit *</th>
                <th style={{ width: 110 }}>Rate *</th>
                <th style={{ width: 82 }}>Tax %</th>
                <th style={{ width: 96 }}>Tax Amt</th>
                <th style={{ width: 112 }}>Total ({form.currency || "USD"})</th>
                <th style={{ width: 52 }}></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order, index) => (
                <tr key={order.id}>
                  <td><strong>{index + 1}</strong></td>
                  <td>
                    <input
                      required
                      value={order.product || ""}
                      onChange={event =>
                        updateOrderField(order.id, "product", event.target.value)
                      }
                      placeholder="Product name"
                    />
                  </td>
                  <td>
                    <input
                      value={order.description || ""}
                      onChange={event =>
                        updateOrderField(order.id, "description", event.target.value)
                      }
                      placeholder="Specification"
                    />
                  </td>
                  <td>
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="any"
                      value={order.quantity ?? ""}
                      onChange={event =>
                        updateOrderField(order.id, "quantity", event.target.value)
                      }
                      placeholder="Qty"
                    />
                  </td>
                  <td>
                    <select
                      required
                      value={order.unit || "MT"}
                      onChange={event =>
                        updateOrderField(order.id, "unit", event.target.value)
                      }
                    >
                      {UNITS.map(unit => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={order.unitPrice ?? ""}
                      onChange={event =>
                        updateOrderField(order.id, "unitPrice", event.target.value)
                      }
                      placeholder="0.00"
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={order.taxRate ?? "0"}
                      onChange={event =>
                        updateOrderField(order.id, "taxRate", event.target.value)
                      }
                      placeholder="0"
                    />
                  </td>
                  <td>
                    <input
                      readOnly
                      value={order.taxAmount || "0.00"}
                    />
                  </td>
                  <td>
                    <input
                      readOnly
                      value={order.totalAmount || "0.00"}
                      style={{ fontWeight: 700 }}
                    />
                  </td>
                  <td style={{ textAlign: "center" }}>
                    {orders.length > 1 && (
                      <button
                        type="button"
                        className="export-order-remove-btn"
                        onClick={() => handleRemoveOrder(order.id)}
                        title="Remove product"
                        style={{ padding: "6px" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="tf-invoice-totals">
          <div className="tf-invoice-totals-box">
            <div>
              <span>Subtotal ({orders.length} {orders.length === 1 ? "item" : "items"})</span>
              <strong>
                {form.currency || "USD"} {subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>
            </div>
            <div>
              <span>Total Tax</span>
              <strong>
                {form.currency || "USD"} {taxTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>
            </div>
            <div className="tf-invoice-totals-grand">
              <span>Total Export Value</span>
              <strong>
                {form.currency || "USD"} {totalExportValue.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>
            </div>
          </div>
        </div>

        {/* SHIPMENT TERMS */}
        <div className="export-form-grid">
          <label>
            Currency *
            <select
              required
              value={form.currency || "USD"}
              onChange={event => updateField("currency", event.target.value)}
            >
              {CURRENCIES.map(currency => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
          </label>

          <label>
            Ship-by Date *
            <input
              required
              type="date"
              value={form.shipByDate || form.date || ""}
              onChange={event => {
                updateField("shipByDate", event.target.value);
                updateField("date", event.target.value);
              }}
            />
          </label>

          <label>
            Payment Terms *
            <select
              required
              value={form.payment || "Advance"}
              onChange={event => {
                updateField("payment", event.target.value);
                if (!["D/P", "D/A"].includes(event.target.value)) {
                  updateField("creditDays", "");
                }
              }}
            >
              {PAYMENT_OPTIONS.map(method => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </label>

          {needsCreditPeriod && (
            <label>
              Credit Period (Days) *
              <input
                required
                type="number"
                min="1"
                max="365"
                value={form.creditDays || ""}
                onChange={event =>
                  updateField("creditDays", event.target.value)
                }
                placeholder="Example: 60"
              />
            </label>
          )}

          <label>
            Transport Mode *
            <select
              required
              value={form.transport || "Sea"}
              onChange={event => handleTransportChange(event.target.value)}
            >
              <option value="Sea">Sea</option>
              <option value="Air">Air</option>
            </select>
          </label>

          <label>
            Incoterm (2020) *
            <select
              required
              value={
                form.incoterm ||
                (form.transport === "Air"
                  ? "FCA - Free Carrier"
                  : "FOB - Free on Board")
              }
              onChange={event => handleIncotermChange(event.target.value)}
            >
              {allowedIncoterms.map(term => (
                <option key={term} value={term}>
                  {term}
                </option>
              ))}
            </select>
          </label>
        </div>

        {selectedIncotermRule && (
          <div className="tf-incoterm-panel">
            <strong style={{ fontSize: 13 }}>
              {selectedIncotermCode} Responsibilities — Risk transfers: {selectedIncotermRule.riskTransfer}
            </strong>
            <div className="tf-incoterm-grid">
              <div className="tf-incoterm-chip">
                <span>Freight</span>
                <strong>{selectedIncotermRule.freight}</strong>
              </div>
              <div className="tf-incoterm-chip">
                <span>Export Customs</span>
                <strong>{selectedIncotermRule.exportCustoms}</strong>
              </div>
              <div className="tf-incoterm-chip">
                <span>Insurance</span>
                <strong>{selectedIncotermRule.insurance}</strong>
              </div>
              <div className="tf-incoterm-chip">
                <span>Import Duties</span>
                <strong>{selectedIncotermRule.importDuties}</strong>
              </div>
              <div className="tf-incoterm-chip">
                <span>Unloading</span>
                <strong>{selectedIncotermRule.unload}</strong>
              </div>
            </div>
          </div>
        )}

        {/* ADDITIONAL REQUIREMENTS */}
        <div className="export-conditions">
          <strong>Additional Requirements</strong>

          <label>
            <input
              type="checkbox"
              checked={form.cooRequired !== false}
              onChange={event => updateField("cooRequired", event.target.checked)}
            />
            Certificate of Origin Required (3B-06)
          </label>

          <label>
            <input
              type="checkbox"
              checked={!!form.productCertRequired}
              onChange={event =>
                updateField("productCertRequired", event.target.checked)
              }
            />
            Product-specific Certificates (3B-04)
          </label>

          <label>
            <input
              type="checkbox"
              checked={!!form.eInvoiceRequired}
              onChange={event =>
                updateField("eInvoiceRequired", event.target.checked)
              }
            />
            GST E-invoice / IRN Required (3B-02)
          </label>

          <label>
            <input
              type="checkbox"
              checked={!!form.eic}
              onChange={event => updateField("eic", event.target.checked)}
            />
            EIC Certificate Required
          </label>

          <label>
            <input
              type="checkbox"
              checked={!!form.inspection}
              onChange={event =>
                updateField("inspection", event.target.checked)
              }
            />
            Pre-shipment Inspection Required
          </label>

          <label>
            <input
              type="checkbox"
              checked={insuranceMandatory || !!form.insurance}
              disabled={insuranceMandatory}
              onChange={event =>
                setForm(previous => ({
                  ...previous,
                  insurance: event.target.checked,
                  insuranceByExporter: event.target.checked
                    ? previous.insuranceByExporter
                    : false
                }))
              }
            />
            Cargo Insurance Required
            {insuranceMandatory
              ? ` (Mandatory for ${selectedIncotermCode})`
              : ""}
          </label>

          {(insuranceMandatory || form.insurance) && (
            <label>
              <input
                type="checkbox"
                checked={insuranceMandatory || !!form.insuranceByExporter}
                disabled={insuranceMandatory}
                onChange={event =>
                  updateField("insuranceByExporter", event.target.checked)
                }
              />
              Exporter Arranges Insurance
            </label>
          )}
        </div>

        {/* UPLOAD DOCUMENTS */}
        <div className="export-form-section">
          <h3>Upload Export Documents</h3>
          <p>
            Attach relevant export-related documents (PDF, JPG, JPEG, or PNG —
            up to 3 MB per file).
          </p>
        </div>

        <div className="export-upload-box">
          <div>
            <strong>Select files to upload</strong>
            <p>Supported formats: PDF, JPG, JPEG, PNG</p>
          </div>

          <label
            className="export-outline-btn"
            style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "8px" }}
          >
            <Upload size={16} />
            Choose Documents
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              multiple
              onChange={handleFileChange}
              hidden
            />
          </label>
        </div>

        {uploadError && (
          <p style={{ color: "#dc2626", fontSize: "12.5px", marginTop: "8px" }}>
            {uploadError}
          </p>
        )}

        {uploadedDocuments.length > 0 && (
          <div className="export-uploaded-list">
            {uploadedDocuments.map(doc => (
              <div className="export-uploaded-item" key={doc.id}>
                <div className="export-uploaded-info">
                  <FileText size={18} />
                  <div>
                    <strong>{doc.name}</strong>
                    <small>
                      {doc.type?.includes("pdf") ? "PDF" : "Image"} ·{" "}
                      {formatFileSize(doc.size)}
                    </small>
                  </div>
                </div>

                <div className="export-uploaded-actions">
                  <button
                    type="button"
                    className="export-outline-btn"
                    onClick={() =>
                      setPreviewDoc(prev => (prev?.id === doc.id ? null : doc))
                    }
                  >
                    <Eye size={14} />
                    {previewDoc?.id === doc.id ? "Hide Preview" : "Preview"}
                  </button>

                  <button
                    type="button"
                    className="export-order-remove-btn"
                    onClick={() => handleRemoveDocument(doc.id)}
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {previewDoc && (
          <div className="export-doc-preview">
            <div className="export-doc-preview-header">
              <strong>Preview: {previewDoc.name}</strong>
              <button
                type="button"
                className="export-outline-btn"
                onClick={() => setPreviewDoc(null)}
              >
                <X size={14} />
                Close
              </button>
            </div>

            {previewDoc.type?.includes("pdf") ? (
              <iframe
                src={previewDoc.dataUrl}
                title={previewDoc.name}
              />
            ) : (
              <img
                src={previewDoc.dataUrl}
                alt={previewDoc.name}
              />
            )}
          </div>
        )}

        {/* FOOTER */}
        <div className="export-modal-footer">
          <button
            type="button"
            className="export-outline-btn"
            onClick={onClose}
          >
            Cancel
          </button>

          <button type="submit" className="export-primary-btn">
            <Plus size={16} />
            Create Export
          </button>
        </div>
      </form>
    </div>
  );
}
