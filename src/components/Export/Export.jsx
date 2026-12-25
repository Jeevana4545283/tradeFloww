
import React, { useEffect, useMemo, useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Search,
  FileText,
  Ship,
  Package,
  CircleDollarSign,
  Building2,
  ClipboardList,
  ShieldCheck,
  CheckCircle2,
  Clock,
  X,
  ChevronRight
} from "lucide-react";

import "../../index.css";

import ShipmentDetails from "./ShipmentDetails";
import CompanySetup from "./CompanySetup";
import OrdersContracts from "./OrdersContracts";
import PreShipment from "./PreShipment";
import CustomsClearance from "./CustomsClearance";
import Transportation from "./Transportation";
import PaymentClosing from "./PaymentClosing";

// --------------------------------------------------
// EXPORT WORKFLOW STAGES
// --------------------------------------------------

const stages = [
  {
    id: "setup",
    name: "Company Setup",
    range: "E01–E04",
    description: "Manage exporter registration and company certificates.",
    icon: Building2
  },
  {
    id: "order",
    name: "Orders & Contracts",
    range: "E05–E09",
    description: "Manage quotations, purchase orders and contracts.",
    icon: ClipboardList
  },
  {
    id: "preshipment",
    name: "Pre-Shipment",
    range: "E10–E15",
    description: "Prepare invoices, packing and shipment documents.",
    icon: Package
  },
  {
    id: "customs",
    name: "Customs Clearance",
    range: "E16–E17",
    description: "Manage customs authorization and Shipping Bill.",
    icon: ShieldCheck
  },
  {
    id: "transport",
    name: "Transportation",
    range: "E18–E19",
    description: "Manage Air Waybill or Ocean Bill of Lading.",
    icon: Ship
  },
  {
    id: "payment",
    name: "Payment & Closing",
    range: "E20–E21",
    description: "Manage export payment and realization documents.",
    icon: CircleDollarSign
  }
];

// --------------------------------------------------
// SAMPLE SHIPMENTS
// --------------------------------------------------

const initialShipments = [
  {
    id: "EXP-2026-001",
    buyer: "Global Foods LLC",
    buyerContact: "John Smith",
    buyerEmail: "john@globalfoods.com",
    buyerPhone: "+1 2345678901",
    country: "United States",
    product: "Basmati Rice",
    quantity: "20 MT",
    value: "45000",
    currency: "USD",
    payment: "LC",
    transport: "Sea",
    status: "In Progress",
    date: "2026-12-18",
    eic: false,
    inspection: false,
    insurance: true,
    insuranceByExporter: true,
    documents: {}
  },
  {
    id: "EXP-2026-002",
    buyer: "Mekong Trading Co.",
    buyerContact: "David Nguyen",
    buyerEmail: "david@mekong.com",
    buyerPhone: "+84 123456789",
    country: "Vietnam",
    product: "Spices",
    quantity: "5 MT",
    value: "12000",
    currency: "USD",
    payment: "Advance",
    transport: "Air",
    status: "Pending Documents",
    date: "2026-12-20",
    eic: true,
    inspection: true,
    insurance: true,
    insuranceByExporter: true,
    documents: {}
  }
];

// --------------------------------------------------
// SAMPLE CLIENTS
// --------------------------------------------------

const initialClients = [
  {
    id: 1,
    company: "Global Trade Solutions",
    contact: "Rahul Sharma",
    email: "rahul@globaltrade.com",
    phone: "+91 9876543210",
    country: "India",
    type: "Export",
    shipments: 12,
    status: "Active"
  },
  {
    id: 2,
    company: "Pacific Imports Ltd",
    contact: "John Miller",
    email: "john@pacific.com",
    phone: "+1 2345678901",
    country: "USA",
    type: "Import",
    shipments: 8,
    status: "Active"
  },
  {
    id: 3,
    company: "Sunrise Trading Co.",
    contact: "Priya Reddy",
    email: "priya@sunrise.com",
    phone: "+91 9123456780",
    country: "India",
    type: "Both",
    shipments: 21,
    status: "Active"
  },
  {
    id: 4,
    company: "Emirates Business Group",
    contact: "Ahmed Khan",
    email: "ahmed@emirates.com",
    phone: "+971 501234567",
    country: "UAE",
    type: "Export",
    shipments: 5,
    status: "Active"
  },
  {
    id: 5,
    company: "Euro Connect GmbH",
    contact: "Michael Weber",
    email: "michael@euroconnect.com",
    phone: "+49 123456789",
    country: "Germany",
    type: "Import",
    shipments: 14,
    status: "Inactive"
  }
];

// --------------------------------------------------
// LOAD SHIPMENTS FROM LOCAL STORAGE
// --------------------------------------------------

const loadShipments = () => {
  try {
    const saved = JSON.parse(
      localStorage.getItem("tradeflow-exports")
    );

    return Array.isArray(saved)
      ? saved
      : initialShipments;
  } catch {
    return initialShipments;
  }
};

// --------------------------------------------------
// EMPTY SHIPMENT FORM
// --------------------------------------------------

const emptyForm = {
  buyer: "",
  buyerContact: "",
  buyerEmail: "",
  buyerPhone: "",
  country: "",
  product: "",
  quantity: "",
  value: "",
  currency: "USD",
  payment: "Advance",
  transport: "Sea",
  date: "",
  eic: false,
  inspection: false,
  insurance: false,
  insuranceByExporter: false
};

// --------------------------------------------------
// MAIN EXPORT COMPONENT
// --------------------------------------------------

export default function Export({ initialStage = null }) {
  const [shipments, setShipments] = useState(loadShipments);

  const [activeStage, setActiveStage] = useState(initialStage);
  const [selectedId, setSelectedId] = useState("");

  const [search, setSearch] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const [showShipmentDetails, setShowShipmentDetails] = useState(false);

  // ------------------------------------------------
  // SYNC SIDEBAR SELECTION
  // ------------------------------------------------

  useEffect(() => {
    setActiveStage(initialStage);
    setSelectedId("");
    setShowShipmentDetails(false);
  }, [initialStage]);

  // ------------------------------------------------
  // SAVE SHIPMENTS
  // ------------------------------------------------

  useEffect(() => {
    localStorage.setItem(
      "tradeflow-exports",
      JSON.stringify(shipments)
    );
  }, [shipments]);

  // ------------------------------------------------
  // SELECTED SHIPMENT
  // ------------------------------------------------

  const selected = shipments.find(
    item => item.id === selectedId
  );

  // ------------------------------------------------
  // SEARCH SHIPMENTS
  // ------------------------------------------------

  const visibleShipments = useMemo(() => {
    const query = search.toLowerCase();

    return shipments.filter(item =>
      item.id.toLowerCase().includes(query) ||
      item.buyer.toLowerCase().includes(query) ||
      item.product.toLowerCase().includes(query)
    );
  }, [shipments, search]);

  // ------------------------------------------------
  // DOCUMENT PROGRESS
  // ------------------------------------------------

  const getProgress = shipment => {
    const uploaded = Object.values(
      shipment.documents || {}
    ).filter(doc => doc.status === "Uploaded").length;

    return Math.round((uploaded / 21) * 100);
  };

  // ------------------------------------------------
  // SAVE BUYER AS CLIENT
  // ------------------------------------------------

  const saveBuyerAsClient = buyerDetails => {
    let clients;

    try {
      const savedClients = localStorage.getItem(
        "tradeflow-clients"
      );

      clients = savedClients
        ? JSON.parse(savedClients)
        : initialClients;
    } catch {
      clients = initialClients;
    }

    if (!Array.isArray(clients)) {
      clients = initialClients;
    }

    const companyName = buyerDetails.buyer
      .trim()
      .toLowerCase();

    const existingClient = clients.find(
      client =>
        client.company?.trim().toLowerCase() === companyName
    );

    let updatedClients;

    if (existingClient) {
      updatedClients = clients.map(client => {
        if (client.id !== existingClient.id) {
          return client;
        }

        return {
          ...client,
          contact: buyerDetails.buyerContact,
          email: buyerDetails.buyerEmail,
          phone: buyerDetails.buyerPhone,
          country: buyerDetails.country,
          type: client.type === "Import" ? "Both" : client.type,
          shipments: Number(client.shipments || 0) + 1,
          status: "Active"
        };
      });
    } else {
      updatedClients = [
        {
          id: Date.now(),
          company: buyerDetails.buyer.trim(),
          contact: buyerDetails.buyerContact,
          email: buyerDetails.buyerEmail,
          phone: buyerDetails.buyerPhone,
          country: buyerDetails.country,
          type: "Export",
          shipments: 1,
          status: "Active"
        },
        ...clients
      ];
    }

    localStorage.setItem(
      "tradeflow-clients",
      JSON.stringify(updatedClients)
    );
  };

  // ------------------------------------------------
  // CREATE NEW SHIPMENT
  // ------------------------------------------------

  const createShipment = event => {
    event.preventDefault();

    const shipment = {
      ...form,
      id: `EXP-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      status: "Pending Documents",
      documents: {}
    };

    saveBuyerAsClient(form);

    setShipments(current => [
      shipment,
      ...current
    ]);

    setSelectedId(shipment.id);
    setActiveStage(null);
    setShowShipmentDetails(true);

    setForm(emptyForm);
    setShowCreate(false);
  };

  // ------------------------------------------------
  // BACK TO OVERVIEW
  // ------------------------------------------------

  const goToOverview = () => {
    setActiveStage(null);
    setSelectedId("");
    setShowShipmentDetails(false);
  };

  // ------------------------------------------------
  // EDIT SHIPMENT
  // ------------------------------------------------

  const handleEditShipment = () => {
    alert(
      "Edit Shipment functionality will be added in the next step."
    );
  };

  // ------------------------------------------------
  // ACTIVE STAGE INFORMATION
  // ------------------------------------------------

  const activeStageInfo = stages.find(
    stage => stage.id === activeStage
  );

  // ------------------------------------------------
  // OPEN STAGE
  // ------------------------------------------------

  const openStage = stageId => {
    setActiveStage(stageId);
    setSelectedId("");
    setShowShipmentDetails(false);
  };

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <>
      {/* ------------------------------------------ */}
      {/* SHIPMENT DETAILS */}
      {/* ------------------------------------------ */}

      {showShipmentDetails ? (
        <ShipmentDetails
          shipment={selected}
          onBack={() => setShowShipmentDetails(false)}
          onEdit={handleEditShipment}
        />
      ) : activeStage ? (

        /* ---------------------------------------- */
        /* SEPARATE WORKFLOW PAGES */
        /* ---------------------------------------- */

        <>

          {/* COMPANY SETUP */}
          {activeStage === "setup" && (
            <CompanySetup
              onBack={goToOverview}
            />
          )}

          {/* ORDERS & CONTRACTS */}
          {activeStage === "order" && (
            <OrdersContracts
              onBack={goToOverview}
              onPrevious={() => setActiveStage("setup")}
              onNext={() => setActiveStage("preshipment")}
            />
          )}

          {/* PRE-SHIPMENT */}
          {activeStage === "preshipment" && (
            <PreShipment
              onBack={goToOverview}
              onPrevious={() => setActiveStage("order")}
              onNext={() => setActiveStage("customs")}
            />
          )}

          {/* CUSTOMS CLEARANCE */}
          {activeStage === "customs" && (
            <CustomsClearance
              onBack={goToOverview}
              onPrevious={() => setActiveStage("preshipment")}
              onNext={() => setActiveStage("transport")}
            />
          )}

          {/* TRANSPORTATION */}
          {activeStage === "transport" && (
            <Transportation
              onBack={goToOverview}
              onPrevious={() => setActiveStage("customs")}
              onNext={() => setActiveStage("payment")}
            />
          )}

          {/* PAYMENT & CLOSING */}
          {activeStage === "payment" && (
            <PaymentClosing
              onBack={goToOverview}
              onPrevious={() => setActiveStage("transport")}
              onFinish={goToOverview}
            />
          )}

        </>

      ) : (

        /* ---------------------------------------- */
        /* EXPORT OVERVIEW */
        /* ---------------------------------------- */

        <div className="export-page">

          {/* HEADER */}
          <div className="export-header">
            <div>
              <div className="export-breadcrumb">
                TradeFlow
                <ChevronRight size={13} />
                Export
              </div>

              <h1>Export Management</h1>

              <p>
                Manage export orders, documents, customs clearance and payments.
              </p>
            </div>

            <div className="export-header-actions">
              <button
                className="export-primary-btn"
                onClick={() => setShowCreate(true)}
              >
                <Plus size={17} />
                Create Export
              </button>
            </div>
          </div>

          {/* -------------------------------------- */}
          {/* STATISTICS */}
          {/* -------------------------------------- */}

          <div className="export-stat-grid">

            {[
              {
                label: "Total Exports",
                value: shipments.length,
                icon: Package
              },
              {
                label: "In Progress",
                value: shipments.filter(
                  s => s.status === "In Progress"
                ).length,
                icon: Clock
              },
              {
                label: "Pending Documents",
                value: shipments.filter(
                  s => s.status === "Pending Documents"
                ).length,
                icon: FileText
              },
              {
                label: "Completed Documents",
                value: shipments.reduce(
                  (sum, shipment) =>
                    sum +
                    Object.values(
                      shipment.documents || {}
                    ).filter(
                      doc => doc.status === "Uploaded"
                    ).length,
                  0
                ),
                icon: CheckCircle2
              }
            ].map(stat => {
              const Icon = stat.icon;

              return (
                <div
                  className="export-stat-card"
                  key={stat.label}
                >
                  <div className="export-stat-icon">
                    <Icon size={19} />
                  </div>

                  <div>
                    <span>{stat.label}</span>
                    <strong>{stat.value}</strong>
                  </div>
                </div>
              );
            })}

          </div>

          {/* -------------------------------------- */}
          {/* EXPORT WORKFLOW */}
          {/* -------------------------------------- */}

          <div className="export-workflow">

            <div className="export-section-heading">
              <div>
                <h2>Export Workflow</h2>
                <p>
                  Select a stage to open its separate documentation page.
                </p>
              </div>
            </div>

            <div className="export-stage-grid">

              {stages.map((stage, index) => {
                const Icon = stage.icon;

                return (
                  <button
                    key={stage.id}
                    className="export-stage-card"
                    onClick={() => openStage(stage.id)}
                  >
                    <div className="export-stage-top">
                      <span className="export-stage-number">
                        0{index + 1}
                      </span>

                      <Icon size={20} />
                    </div>

                    <strong>{stage.name}</strong>

                    <span>{stage.range}</span>

                    <small className="export-stage-open">
                      Open Page
                      <ArrowRight size={14} />
                    </small>
                  </button>
                );
              })}

            </div>
          </div>

          {/* -------------------------------------- */}
          {/* SHIPMENT LIST */}
          {/* -------------------------------------- */}

          <div className="export-list-panel">

            <div className="export-section-heading">
              <div>
                <h2>Export Shipments</h2>
                <p>
                  View and manage your export shipments.
                </p>
              </div>
            </div>

            {/* SEARCH */}
            <div className="export-toolbar">

              <div className="export-search">
                <Search size={16} />

                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search shipment, buyer or product..."
                />
              </div>

              <span className="export-result-count">
                {visibleShipments.length} shipments
              </span>

            </div>

            {/* TABLE */}
            <div className="export-table-wrap">

              <table className="export-table">

                <thead>
                  <tr>
                    <th>Shipment ID</th>
                    <th>Buyer / Product</th>
                    <th>Destination</th>
                    <th>Order Value</th>
                    <th>Transport</th>
                    <th>Document Progress</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>

                <tbody>

                  {visibleShipments.map(shipment => {
                    const progress = getProgress(shipment);

                    return (
                      <tr key={shipment.id}>

                        <td>
                          <strong className="export-id">
                            {shipment.id}
                          </strong>

                          <small>
                            {shipment.date || "Date not set"}
                          </small>
                        </td>

                        <td>
                          <strong>{shipment.buyer}</strong>

                          <small>
                            {shipment.product} · {shipment.quantity}
                          </small>
                        </td>

                        <td>{shipment.country}</td>

                        <td>
                          {shipment.currency}{" "}
                          {Number(
                            shipment.value || 0
                          ).toLocaleString("en-IN")}
                        </td>

                        <td>{shipment.transport}</td>

                        <td>
                          <div className="export-progress-label">
                            {progress}%
                          </div>

                          <div className="export-progress">
                            <span
                              style={{
                                width: `${progress}%`
                              }}
                            />
                          </div>
                        </td>

                        <td>
                          <span
                            className={`export-status ${
                              shipment.status === "In Progress"
                                ? "status-progress"
                                : "status-pending"
                            }`}
                          >
                            {shipment.status}
                          </span>
                        </td>

                        <td>
                          <button
                            className="export-view-btn"
                            onClick={() => {
                              setSelectedId(shipment.id);
                              setShowShipmentDetails(true);
                            }}
                          >
                            Manage
                            <ChevronRight size={14} />
                          </button>
                        </td>

                      </tr>
                    );
                  })}

                  {visibleShipments.length === 0 && (
                    <tr>
                      <td colSpan="8" className="export-empty">
                        No shipments found.
                      </td>
                    </tr>
                  )}

                </tbody>
              </table>

            </div>
          </div>

          {/* -------------------------------------- */}
          {/* CREATE EXPORT MODAL */}
          {/* -------------------------------------- */}

          {showCreate && (

            <div
              className="export-modal-backdrop"
              onMouseDown={e => {
                if (e.target === e.currentTarget) {
                  setShowCreate(false);
                }
              }}
            >

              <form
                className="export-modal"
                onSubmit={createShipment}
              >

                {/* MODAL HEADER */}
                <div className="export-modal-heading">

                  <div>
                    <h2>Create Export Shipment</h2>
                    <p>
                      Enter buyer and shipment information.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                  >
                    <X size={19} />
                  </button>

                </div>

                {/* BUYER DETAILS */}
                <div className="export-form-section">
                  <h3>Buyer / Client Details</h3>

                  <p>
                    These details will automatically appear on the Clients page.
                  </p>
                </div>

                <div className="export-form-grid">

                  <label>
                    Buyer / Company Name *
                    <input
                      required
                      value={form.buyer}
                      onChange={e =>
                        setForm({
                          ...form,
                          buyer: e.target.value
                        })
                      }
                      placeholder="Enter buyer company name"
                    />
                  </label>

                  <label>
                    Contact Person *
                    <input
                      required
                      value={form.buyerContact}
                      onChange={e =>
                        setForm({
                          ...form,
                          buyerContact: e.target.value
                        })
                      }
                      placeholder="Enter contact person"
                    />
                  </label>

                  <label>
                    Email Address *
                    <input
                      required
                      type="email"
                      value={form.buyerEmail}
                      onChange={e =>
                        setForm({
                          ...form,
                          buyerEmail: e.target.value
                        })
                      }
                      placeholder="buyer@company.com"
                    />
                  </label>

                  <label>
                    Phone Number *
                    <input
                      required
                      type="tel"
                      value={form.buyerPhone}
                      onChange={e =>
                        setForm({
                          ...form,
                          buyerPhone: e.target.value
                        })
                      }
                      placeholder="Enter phone number"
                    />
                  </label>

                  <label>
                    Destination Country *
                    <input
                      required
                      value={form.country}
                      onChange={e =>
                        setForm({
                          ...form,
                          country: e.target.value
                        })
                      }
                      placeholder="Enter country"
                    />
                  </label>

                </div>

                {/* SHIPMENT DETAILS */}
                <div className="export-form-section">
                  <h3>Shipment Details</h3>
                  <p>
                    Enter product and order information.
                  </p>
                </div>

                <div className="export-form-grid">

                  <label>
                    Product Name *
                    <input
                      required
                      value={form.product}
                      onChange={e =>
                        setForm({
                          ...form,
                          product: e.target.value
                        })
                      }
                      placeholder="Enter product"
                    />
                  </label>

                  <label>
                    Quantity *
                    <input
                      required
                      value={form.quantity}
                      onChange={e =>
                        setForm({
                          ...form,
                          quantity: e.target.value
                        })
                      }
                      placeholder="e.g. 20 MT"
                    />
                  </label>

                  <label>
                    Order Value *
                    <input
                      required
                      type="number"
                      min="0"
                      value={form.value}
                      onChange={e =>
                        setForm({
                          ...form,
                          value: e.target.value
                        })
                      }
                      placeholder="Enter amount"
                    />
                  </label>

                  <label>
                    Currency
                    <select
                      value={form.currency}
                      onChange={e =>
                        setForm({
                          ...form,
                          currency: e.target.value
                        })
                      }
                    >
                      <option>USD</option>
                      <option>EUR</option>
                      <option>INR</option>
                      <option>GBP</option>
                    </select>
                  </label>

                  <label>
                    Payment Method
                    <select
                      value={form.payment}
                      onChange={e =>
                        setForm({
                          ...form,
                          payment: e.target.value
                        })
                      }
                    >
                      <option>Advance</option>
                      <option>LC</option>
                      <option>Open Account</option>
                    </select>
                  </label>

                  <label>
                    Transport Mode
                    <select
                      value={form.transport}
                      onChange={e =>
                        setForm({
                          ...form,
                          transport: e.target.value
                        })
                      }
                    >
                      <option>Sea</option>
                      <option>Air</option>
                    </select>
                  </label>

                  <label>
                    Expected Shipment Date
                    <input
                      type="date"
                      value={form.date}
                      onChange={e =>
                        setForm({
                          ...form,
                          date: e.target.value
                        })
                      }
                    />
                  </label>

                </div>

                {/* ADDITIONAL REQUIREMENTS */}
                <div className="export-conditions">

                  <strong>Additional Requirements</strong>

                  <label>
                    <input
                      type="checkbox"
                      checked={form.eic}
                      onChange={e =>
                        setForm({
                          ...form,
                          eic: e.target.checked
                        })
                      }
                    />
                    EIC Certificate Required
                  </label>

                  <label>
                    <input
                      type="checkbox"
                      checked={form.inspection}
                      onChange={e =>
                        setForm({
                          ...form,
                          inspection: e.target.checked
                        })
                      }
                    />
                    Pre-shipment Inspection Required
                  </label>

                  <label>
                    <input
                      type="checkbox"
                      checked={form.insurance}
                      onChange={e =>
                        setForm({
                          ...form,
                          insurance: e.target.checked,
                          insuranceByExporter: e.target.checked
                            ? form.insuranceByExporter
                            : false
                        })
                      }
                    />
                    Cargo Insurance Required
                  </label>

                  {form.insurance && (
                    <label>
                      <input
                        type="checkbox"
                        checked={form.insuranceByExporter}
                        onChange={e =>
                          setForm({
                            ...form,
                            insuranceByExporter: e.target.checked
                          })
                        }
                      />
                      Exporter Arranges Insurance
                    </label>
                  )}

                </div>

                {/* MODAL FOOTER */}
                <div className="export-modal-footer">

                  <button
                    type="button"
                    className="export-outline-btn"
                    onClick={() => setShowCreate(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="export-primary-btn"
                  >
                    <Plus size={16} />
                    Create Shipment
                  </button>

                </div>

              </form>
            </div>

          )}

        </div>
      )}
    </>
  );
}
