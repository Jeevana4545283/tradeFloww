import React, { useEffect, useMemo, useState } from "react";
import { Plus, X, Search, UserRoundCheck } from "lucide-react";
import {
  COUNTRIES,
  PORTS,
  CURRENCIES,
  PAYMENT_OPTIONS,
  getAllowedIncoterms,
  getIncotermCode,
  getIncotermRule,
  isSeaOnlyIncoterm,
  loadClients
} from "./importConstants";

export default function CreateImport({ form, setForm, onClose, onSubmit }) {
  const [clients, setClients] = useState(loadClients);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);

  useEffect(() => {
    setClients(loadClients());
  }, []);

  const normalize = (value) => String(value || "").trim().toLowerCase();

  const matchingClients = useMemo(() => {
    const query = normalize(form.supplier);
    if (!query) return [];
    return clients.filter((client) =>
      normalize(client.company).includes(query)
    );
  }, [clients, form.supplier]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const selectClient = (client) => {
    setSelectedClient(client);
    setForm((prev) => ({
      ...prev,
      supplier: client.company || "",
      supplierContact: client.contact || "",
      supplierEmail: client.email || "",
      supplierPhone: client.phone || "",
      country: client.country || ""
    }));
    setShowSuggestions(false);
  };

  const handleSupplierChange = (value) => {
    setSelectedClient(null);
    setForm((prev) => ({
      ...prev,
      supplier: value,
      supplierContact: "",
      supplierEmail: "",
      supplierPhone: "",
      country: ""
    }));
    setShowSuggestions(true);

    const exact = clients.find(
      (client) => normalize(client.company) === normalize(value)
    );
    if (exact) selectClient(exact);
  };

  const needsCreditDays = ["D/P", "D/A"].includes(form.payment);
  const allowedIncoterms = getAllowedIncoterms(form.transport);
  const selectedRule = getIncotermRule(form.incoterm);
  const selectedCode = getIncotermCode(form.incoterm);
  const insuranceMandatory = selectedRule?.insurance === "Exporter";

  const handleTransportChange = (value) => {
    setForm((prev) => {
      const next = { ...prev, transport: value };
      if (value === "Air" && isSeaOnlyIncoterm(prev.incoterm)) {
        next.incoterm = "FCA - Free Carrier";
      }
      return next;
    });
  };

  const handleIncotermChange = (value) => {
    const rule = getIncotermRule(value);
    setForm((prev) => ({
      ...prev,
      incoterm: value,
      ...(rule?.insurance === "Exporter" ? { insurance: true } : {})
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.country) {
      alert("Please select supplier country.");
      return;
    }
    if (form.transport === "Air" && isSeaOnlyIncoterm(form.incoterm)) {
      alert(
        `${selectedCode} is only valid for Sea & Inland Waterways. Choose EXW, FCA, CPT, CIP, DAP, DPU, or DDP for Air.`
      );
      return;
    }
    if (needsCreditDays && !Number(form.creditDays)) {
      alert("Please enter credit period in days.");
      return;
    }
    onSubmit(event);
  };

  return (
    <div
      className="export-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form className="export-modal" onSubmit={handleSubmit}>
        <div className="export-modal-heading">
          <div>
            <h2>Create Import Shipment</h2>
            <p>Search an existing supplier to autofill or enter a new supplier.</p>
          </div>
          <button type="button" onClick={onClose}>
            <X size={19} />
          </button>
        </div>

        <div className="export-form-section">
          <h3>Supplier Details</h3>
          <p>Repeat suppliers autofill automatically from the Clients page.</p>
        </div>

        <div className="export-form-grid">
          <label className="export-buyer-search-field">
            Supplier / Company Name *
            <div style={{ position: "relative" }}>
              <input
                required
                value={form.supplier || ""}
                onChange={(e) => handleSupplierChange(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                placeholder="Search existing supplier or enter name"
                autoComplete="off"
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
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    boxShadow: "0 8px 20px rgba(0,0,0,0.14)",
                    maxHeight: "190px",
                    overflowY: "auto"
                  }}
                >
                  {matchingClients.map((client) => (
                    <button
                      key={client.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => selectClient(client)}
                      style={{
                        width: "100%",
                        padding: "11px 13px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        gap: "3px",
                        border: "none",
                        borderBottom: "1px solid var(--border)",
                        background: "transparent",
                        cursor: "pointer",
                        textAlign: "left"
                      }}
                    >
                      <strong>{client.company}</strong>
                      <small style={{ color: "var(--muted)" }}>
                        {client.contact || "No contact"}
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
              value={form.supplierContact || ""}
              onChange={(e) => updateField("supplierContact", e.target.value)}
              placeholder="Enter contact person"
            />
          </label>

          <label>
            Email Address *
            <input
              required
              type="email"
              value={form.supplierEmail || ""}
              onChange={(e) => updateField("supplierEmail", e.target.value)}
              placeholder="supplier@company.com"
            />
          </label>

          <label>
            Phone Number *
            <input
              required
              type="tel"
              value={form.supplierPhone || ""}
              onChange={(e) => updateField("supplierPhone", e.target.value)}
              placeholder="Enter phone number"
            />
          </label>

          <label>
            Origin Country *
            <select
              required
              value={form.country || ""}
              onChange={(e) => updateField("country", e.target.value)}
            >
              <option value="">Select origin country</option>
              {COUNTRIES.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </label>

          <label>
            Port of Loading *
            <select
              required
              value={form.portOfLoading || ""}
              onChange={(e) => updateField("portOfLoading", e.target.value)}
            >
              <option value="">Select port of loading</option>
              {PORTS.map((port) => (
                <option key={port} value={port}>
                  {port}
                </option>
              ))}
            </select>
          </label>

          <label>
            Destination Port (India) *
            <select
              required
              value={form.destinationPort || ""}
              onChange={(e) => updateField("destinationPort", e.target.value)}
            >
              <option value="">Select destination port</option>
              {PORTS.map((port) => (
                <option key={port} value={port}>
                  {port}
                </option>
              ))}
            </select>
          </label>

          <label>
            Incoterm (2020) *
            <select
              required
              value={form.incoterm || (form.transport === "Air" ? "FCA - Free Carrier" : "FOB - Free on Board")}
              onChange={(e) => handleIncotermChange(e.target.value)}
            >
              {allowedIncoterms.map((term) => (
                <option key={term} value={term}>
                  {term}
                </option>
              ))}
            </select>
          </label>
        </div>

        {selectedRule && (
          <p style={{ color: "var(--muted)", fontSize: "12px", marginTop: "10px" }}>
            <strong>{selectedCode}:</strong>{" "}
            Risk transfers: {selectedRule.riskTransfer}.{" "}
            Freight: {selectedRule.freight} ·{" "}
            Insurance: {selectedRule.insurance} ·{" "}
            Export customs: {selectedRule.exportCustoms} ·{" "}
            Import duties: {selectedRule.importDuties} ·{" "}
            Unloading: {selectedRule.unload}.
          </p>
        )}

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
            Existing supplier selected. Saved details have been autofilled.
          </div>
        )}

        {!selectedClient && form.supplier?.trim() && (
          <p style={{ color: "var(--muted)", fontSize: "12px", marginTop: "8px" }}>
            New supplier details will be saved to the Clients page when created.
          </p>
        )}

        <div className="export-form-section">
          <h3>Order & Shipment Details</h3>
          <p>Enter product, value, payment and transport information.</p>
        </div>

        <div className="export-form-grid">
          <label>
            Product Name *
            <input
              required
              value={form.product || ""}
              onChange={(e) => updateField("product", e.target.value)}
              placeholder="Enter product name"
            />
          </label>

          <label>
            Quantity *
            <input
              required
              value={form.quantity || ""}
              onChange={(e) => updateField("quantity", e.target.value)}
              placeholder="e.g. 100 Units"
            />
          </label>

          <label>
            Order Value *
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={form.value || ""}
              onChange={(e) => updateField("value", e.target.value)}
              placeholder="Enter order amount"
            />
          </label>

          <label>
            Currency *
            <select
              required
              value={form.currency || "USD"}
              onChange={(e) => updateField("currency", e.target.value)}
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </label>

          <label>
            Expected Arrival / Ship Date *
            <input
              required
              type="date"
              value={form.date || ""}
              onChange={(e) => updateField("date", e.target.value)}
            />
          </label>

          <label>
            Payment Terms *
            <select
              required
              value={form.payment || "LC"}
              onChange={(e) => {
                updateField("payment", e.target.value);
                if (!["D/P", "D/A"].includes(e.target.value)) {
                  updateField("creditDays", "");
                }
              }}
            >
              {PAYMENT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          {needsCreditDays && (
            <label>
              Credit Period (Days) *
              <input
                required
                type="number"
                min="1"
                max="365"
                value={form.creditDays || ""}
                onChange={(e) => updateField("creditDays", e.target.value)}
                placeholder="Example: 60"
              />
            </label>
          )}

          <label>
            Transport Mode *
            <select
              required
              value={form.transport || "Sea"}
              onChange={(e) => handleTransportChange(e.target.value)}
            >
              <option value="Sea">Sea</option>
              <option value="Air">Air</option>
            </select>
          </label>
        </div>

        <div className="export-conditions">
          <strong>Additional Requirements</strong>

          <label>
            <input
              type="checkbox"
              checked={!!form.preferentialCoo}
              onChange={(e) => updateField("preferentialCoo", e.target.checked)}
            />
            Preferential Certificate of Origin (I13)
          </label>

          <label>
            <input
              type="checkbox"
              checked={insuranceMandatory || !!form.insurance}
              disabled={insuranceMandatory}
              onChange={(e) => updateField("insurance", e.target.checked)}
            />
            Cargo Insurance Applicable (I14){insuranceMandatory ? ` (Mandatory for ${selectedCode})` : ""}
          </label>

          <label>
            <input
              type="checkbox"
              checked={!!form.inspection}
              onChange={(e) => updateField("inspection", e.target.checked)}
            />
            Pre-shipment Inspection Required
          </label>
        </div>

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
            Create Import
          </button>
        </div>
      </form>
    </div>
  );
}
