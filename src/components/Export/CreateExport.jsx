
import React, { useEffect, useMemo, useState } from "react";
import { Plus, X, Search, UserRoundCheck } from "lucide-react";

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

const countries = [
  "Australia", "Bangladesh", "Belgium", "Brazil", "Canada",
  "China", "Denmark", "Egypt", "France", "Germany", "Ghana",
  "India", "Indonesia", "Italy", "Japan", "Kenya", "Malaysia",
  "Mexico", "Nepal", "Netherlands", "New Zealand", "Nigeria",
  "Oman", "Qatar", "Russia", "Saudi Arabia", "Singapore",
  "South Africa", "South Korea", "Sri Lanka", "Thailand",
  "Turkey", "United Arab Emirates", "United Kingdom",
  "United States", "Vietnam"
];

const ports = [
  "Nhava Sheva (JNPT), India",
  "Mumbai Port, India",
  "Mundra Port, India",
  "Chennai Port, India",
  "Kolkata Port, India",
  "Visakhapatnam Port, India",
  "Cochin Port, India",
  "Kandla Port, India",
  "Singapore Port, Singapore",
  "Port Klang, Malaysia",
  "Tanjung Priok, Indonesia",
  "Shanghai Port, China",
  "Ningbo-Zhoushan Port, China",
  "Shenzhen Port, China",
  "Hong Kong Port, Hong Kong",
  "Jebel Ali Port, UAE",
  "Dammam Port, Saudi Arabia",
  "Port of Rotterdam, Netherlands",
  "Port of Hamburg, Germany",
  "Port of Antwerp, Belgium",
  "Port of Felixstowe, United Kingdom",
  "Port of Los Angeles, USA",
  "Port of New York and New Jersey, USA",
  "Port of Vancouver, Canada",
  "Port of Santos, Brazil",
  "Port of Durban, South Africa",
  "Port of Mombasa, Kenya",
  "Port of Colombo, Sri Lanka",
  "Port of Bangkok, Thailand",
  "Other / Not listed"
];

const paymentMethods = [
  "Advance",
  "LC",
  "Advance + LC",
  "D/P",
  "D/A",
  "After Shipment (No LC)"
];

export default function CreateExport({
  form,
  setForm,
  onClose,
  onSubmit
}) {
  const [clients, setClients] = useState(loadClients);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);

  useEffect(() => {
    setClients(loadClients());
  }, []);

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

  const needsCreditPeriod =
    form.payment === "D/P" || form.payment === "D/A";

  const needsOtherPort = form.destinationPort === "Other / Not listed";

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

    if (needsCreditPeriod && !Number(form.creditDays)) {
      alert("Please enter the credit period in days.");
      return;
    }

    onSubmit(event);
  };

  return (
    <div
      className="export-modal-backdrop"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form className="export-modal" onSubmit={handleSubmit}>
        {/* HEADER */}
        <div className="export-modal-heading">
          <div>
            <h2>Create Export Shipment</h2>
            <p>Enter buyer, order and shipment information.</p>
          </div>

          <button type="button" onClick={onClose}>
            <X size={19} />
          </button>
        </div>

        {/* BUYER DETAILS */}
        <div className="export-form-section">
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
              {countries.map(country => (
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
              {ports.map(port => (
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
            shipment is created.
          </p>
        )}

        {/* ORDER DETAILS */}
        <div className="export-form-section">
          <h3>Order Details</h3>
          <p>Enter product, quantity and order value.</p>
        </div>

        <div className="export-form-grid">
          <label>
            Product Name *
            <input
              required
              value={form.product || ""}
              onChange={event => updateField("product", event.target.value)}
              placeholder="Enter product"
            />
          </label>

          <label>
            Quantity *
            <input
              required
              value={form.quantity || ""}
              onChange={event => updateField("quantity", event.target.value)}
              placeholder="e.g. 20 MT"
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
              onChange={event => updateField("value", event.target.value)}
              placeholder="Enter amount"
            />
          </label>

          <label>
            Currency *
            <select
              required
              value={form.currency || "USD"}
              onChange={event => updateField("currency", event.target.value)}
            >
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="INR">INR</option>
              <option value="GBP">GBP</option>
              <option value="AED">AED</option>
              <option value="SGD">SGD</option>
              <option value="JPY">JPY</option>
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
              {paymentMethods.map(method => (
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
              onChange={event => updateField("transport", event.target.value)}
            >
              <option value="Sea">Sea</option>
              <option value="Air">Air</option>
            </select>
          </label>
        </div>

        {/* ADDITIONAL REQUIREMENTS */}
        <div className="export-conditions">
          <strong>Additional Requirements</strong>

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
              checked={!!form.insurance}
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
          </label>

          {form.insurance && (
            <label>
              <input
                type="checkbox"
                checked={!!form.insuranceByExporter}
                onChange={event =>
                  updateField("insuranceByExporter", event.target.checked)
                }
              />
              Exporter Arranges Insurance
            </label>
          )}
        </div>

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
            Create Shipment
          </button>
        </div>
      </form>
    </div>
  );
}
