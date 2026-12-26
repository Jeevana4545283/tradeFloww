
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Package,
  Building2,
  ClipboardList,
  ShieldCheck,
  Clock,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  ArrowLeft,
  Ship,
  CircleDollarSign,
  X,
} from "lucide-react";

import "../../index.css";

import CompanySetup from "./CompanySetup";
import OrdersContracts from "./OrdersContracts";
import PreShipment from "./PreShipment";
import CustomsClearance from "./CustomsClearance";
import Transportation from "./Transportation";

const stages = [
  {
    id: "setup",
    name: "Company Setup",
    range: "I01–I04",
    icon: Building2,
  },
  {
    id: "order",
    name: "Purchase Orders & Contracts",
    range: "I05–I09",
    icon: ClipboardList,
  },
  {
    id: "preshipment",
    name: "Pre-Shipment",
    range: "I10–I15",
    icon: Package,
  },
  {
    id: "customs",
    name: "Customs Clearance",
    range: "I16–I18",
    icon: ShieldCheck,
  },
  {
    id: "transport",
    name: "Transportation",
    range: "I19–I20",
    icon: Ship,
  },
  {
    id: "payment",
    name: "Payment & Closing",
    range: "I21–I23",
    icon: CircleDollarSign,
  },
];

const initialImports = [
  {
    id: "IMP-2026-001",
    supplier: "Global Electronics Ltd",
    country: "China",
    product: "Electronic Components",
    transport: "Sea",
    payment: "LC",
    status: "In Progress",
    date: "2026-12-15",
    inspection: true,
  },
  {
    id: "IMP-2026-002",
    supplier: "Tech Solutions GmbH",
    country: "Germany",
    product: "Industrial Machinery",
    transport: "Air",
    payment: "Advance",
    status: "Pending",
    date: "2026-12-18",
    inspection: false,
  },
];

const emptyForm = {
  supplier: "",
  country: "",
  product: "",
  transport: "Sea",
  payment: "LC",
  date: "",
  inspection: false,
};

function loadImports() {
  try {
    const saved = localStorage.getItem("tradeflow-imports");
    return saved ? JSON.parse(saved) : initialImports;
  } catch {
    return initialImports;
  }
}

export default function Import({ initialStage = null }) {
  const [imports, setImports] = useState(loadImports);
  const [activeStage, setActiveStage] = useState(initialStage);
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    setActiveStage(initialStage);
    setSelectedId("");
  }, [initialStage]);

  useEffect(() => {
    localStorage.setItem("tradeflow-imports", JSON.stringify(imports));
  }, [imports]);

  const filteredImports = useMemo(() => {
    return imports.filter((item) =>
      `${item.id} ${item.supplier} ${item.product} ${item.country}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [imports, search]);

  const selectedImport = imports.find((item) => item.id === selectedId);

  const updateImport = (id, updates) => {
    setImports((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      )
    );
  };

  const createImport = (e) => {
    e.preventDefault();

    const newImport = {
      ...form,
      id: `IMP-${Date.now().toString().slice(-6)}`,
      status: "In Progress",
    };

    setImports((previous) => [newImport, ...previous]);
    setSelectedId(newImport.id);
    setActiveStage("setup");
    setShowModal(false);
    setForm(emptyForm);
  };

  const openStage = (stageId) => {
    setActiveStage(stageId);
    setSelectedId("");
  };

  const backToDashboard = () => {
    setActiveStage(null);
    setSelectedId("");
  };

  const stageIndex = stages.findIndex(
    (stage) => stage.id === activeStage
  );

  const renderStage = () => {
    if (!selectedImport) {
      return (
        <div className="export-empty-state">
          <Package size={32} />
          <h3>Select an import shipment</h3>
          <p>
            Select a shipment above to manage its details.
          </p>
        </div>
      );
    }

    switch (activeStage) {
      case "setup":
        return (
          <CompanySetup
            selectedImportId={selectedImport.id}
            onBack={backToDashboard}
            onPrevious={backToDashboard}
            onNext={() => setActiveStage("order")}
          />
        );

      case "order":
        return (
          <OrdersContracts
            selectedImportId={selectedImport.id}
            onBack={backToDashboard}
            onPrevious={() => setActiveStage("setup")}
            onNext={() => setActiveStage("preshipment")}
          />
        );

      case "preshipment":
        return (
          <PreShipment
            selectedImportId={selectedImport.id}
            inspectionRequired={selectedImport.inspection}
            onBack={backToDashboard}
            onPrevious={() => setActiveStage("order")}
            onNext={() => setActiveStage("customs")}
          />
        );

      case "customs":
        return (
          <CustomsClearance
            selectedImportId={selectedImport.id}
            onBack={backToDashboard}
            onPrevious={() => setActiveStage("preshipment")}
            onNext={() => setActiveStage("transport")}
          />
        );

      case "transport":
        return (
          <Transportation
            selectedImportId={selectedImport.id}
            onBack={backToDashboard}
            onPrevious={() => setActiveStage("customs")}
            onNext={() => setActiveStage("payment")}
          />
        );

      case "payment":
        return (
          <div className="export-empty-state">
            <CircleDollarSign size={32} />
            <h3>Payment &amp; Closing</h3>
            <p>
              Payment &amp; Closing page will be added next.
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="export-module">
      {!activeStage ? (
        <>
          {/* Dashboard Header */}
          <div className="export-page-header">
            <div>
              <span className="export-eyebrow">
                TRADEFLOW / IMPORT
              </span>
              <h1>Import Management</h1>
              <p>
                Manage your import shipments, documentation and
                clearance process.
              </p>
            </div>

            <button
              className="export-primary-btn"
              onClick={() => setShowModal(true)}
            >
              <Plus size={17} />
              Create Import
            </button>
          </div>

          {/* Dashboard Statistics */}
          <div className="export-stats-grid">
            <div className="export-stat-card">
              <span>Total Imports</span>
              <h2>{imports.length}</h2>
              <Package size={21} />
            </div>

            <div className="export-stat-card">
              <span>In Progress</span>
              <h2>
                {
                  imports.filter(
                    (item) => item.status === "In Progress"
                  ).length
                }
              </h2>
              <Clock size={21} />
            </div>

            <div className="export-stat-card">
              <span>Pending Imports</span>
              <h2>
                {
                  imports.filter(
                    (item) => item.status === "Pending"
                  ).length
                }
              </h2>
              <AlertCircle size={21} />
            </div>

            <div className="export-stat-card">
              <span>Completed</span>
              <h2>
                {
                  imports.filter(
                    (item) => item.status === "Completed"
                  ).length
                }
              </h2>
              <CheckCircle2 size={21} />
            </div>
          </div>

          {/* Import Stages */}
          <div className="export-section-heading">
            <div>
              <h2>Import Process</h2>
              <p>
                Select a stage to manage your import shipment.
              </p>
            </div>
          </div>

          <div className="export-stage-grid">
            {stages.map((stage, index) => {
              const Icon = stage.icon;

              return (
                <button
                  className="export-stage-card"
                  key={stage.id}
                  onClick={() => openStage(stage.id)}
                >
                  <div className="export-stage-top">
                    <span className="export-stage-icon">
                      <Icon size={21} />
                    </span>
                    <span className="export-stage-number">
                      0{index + 1}
                    </span>
                  </div>

                  <h3>{stage.name}</h3>
                  <p>{stage.range}</p>

                  <span className="export-stage-link">
                    Open stage <ChevronRight size={15} />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Import Shipment Table */}
          <div className="export-table-section">
            <div className="export-table-header">
              <div>
                <h2>Import Shipments</h2>
                <p>
                  Track all your import orders in one place.
                </p>
              </div>

              <div className="export-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search imports..."
                />
              </div>
            </div>

            <div className="export-table-wrap">
              <table className="export-table">
                <thead>
                  <tr>
                    <th>Import ID</th>
                    <th>Supplier</th>
                    <th>Product</th>
                    <th>Country</th>
                    <th>Transport</th>
                    <th>Expected Arrival</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredImports.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.id}</strong>
                      </td>
                      <td>{item.supplier}</td>
                      <td>{item.product}</td>
                      <td>{item.country}</td>
                      <td>{item.transport}</td>
                      <td>{item.date || "—"}</td>
                      <td>
                        <span className="export-status">
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="export-view-btn"
                          onClick={() => {
                            setSelectedId(item.id);
                            setActiveStage("setup");
                          }}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredImports.length === 0 && (
                    <tr>
                      <td colSpan="8">
                        No import shipments found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Stage Header */}
          <div className="export-detail-header">
            <button
              className="export-back-btn"
              onClick={backToDashboard}
            >
              <ArrowLeft size={16} />
              Back to Import Dashboard
            </button>

            <div className="export-page-header">
              <div>
                <span className="export-eyebrow">
                  IMPORT PROCESS / {stages[stageIndex]?.range}
                </span>
                <h1>{stages[stageIndex]?.name}</h1>
                <p>
                  Manage details for this import stage.
                </p>
              </div>
            </div>
          </div>

          {/* Shipment Selection */}
          <div className="export-stage-detail-card">
            <div className="export-stage-detail-heading">
              <div>
                <h2>Select Import Shipment</h2>
                <p>
                  Choose a shipment to manage its details.
                </p>
              </div>

              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="export-select"
              >
                <option value="">Select shipment</option>

                {imports.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id} - {item.supplier}
                  </option>
                ))}
              </select>
            </div>

            {selectedImport && (
              <div className="export-shipment-summary">
                <div>
                  <span>Import ID</span>
                  <strong>{selectedImport.id}</strong>
                </div>

                <div>
                  <span>Supplier</span>
                  <strong>{selectedImport.supplier}</strong>
                </div>

                <div>
                  <span>Product</span>
                  <strong>{selectedImport.product}</strong>
                </div>

                <div>
                  <span>Country</span>
                  <strong>{selectedImport.country}</strong>
                </div>

                <div>
                  <span>Transport</span>
                  <strong>{selectedImport.transport}</strong>
                </div>

                <div>
                  <span>Payment</span>
                  <strong>{selectedImport.payment}</strong>
                </div>
              </div>
            )}

            {/* Render the selected stage component */}
            {renderStage()}

            {/* Stage Navigation */}
            {selectedImport && (
              <div className="export-stage-navigation">
                <button
                  className="export-secondary-btn"
                  disabled={stageIndex <= 0}
                  onClick={() => {
                    if (stageIndex > 0) {
                      setActiveStage(stages[stageIndex - 1].id);
                    }
                  }}
                >
                  <ArrowLeft size={16} />
                  Previous Stage
                </button>

                <button
                  className="export-primary-btn"
                  disabled={stageIndex >= stages.length - 1}
                  onClick={() => {
                    if (stageIndex < stages.length - 1) {
                      setActiveStage(stages[stageIndex + 1].id);
                    }
                  }}
                >
                  Next Stage
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Create Import Modal */}
      {showModal && (
        <div
          className="export-modal-overlay"
          onClick={() => setShowModal(false)}
        >
          <form
            className="export-modal"
            onSubmit={createImport}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="export-modal-header">
              <div>
                <h2>Create Import Shipment</h2>
                <p>
                  Enter supplier and shipment information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="export-form-grid">
              <label>
                Supplier Name *
                <input
                  required
                  value={form.supplier}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      supplier: e.target.value,
                    })
                  }
                  placeholder="Enter supplier name"
                />
              </label>

              <label>
                Country *
                <input
                  required
                  value={form.country}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      country: e.target.value,
                    })
                  }
                  placeholder="Supplier country"
                />
              </label>

              <label>
                Product *
                <input
                  required
                  value={form.product}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      product: e.target.value,
                    })
                  }
                  placeholder="Product name"
                />
              </label>

              <label>
                Expected Arrival Date *
                <input
                  required
                  type="date"
                  value={form.date}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      date: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                Transport Mode
                <select
                  value={form.transport}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      transport: e.target.value,
                    })
                  }
                >
                  <option value="Sea">Sea</option>
                  <option value="Air">Air</option>
                </select>
              </label>

              <label>
                Payment Method
                <select
                  value={form.payment}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      payment: e.target.value,
                    })
                  }
                >
                  <option value="LC">Letter of Credit</option>
                  <option value="Advance">Advance Payment</option>
                  <option value="DP">Documents Against Payment</option>
                  <option value="DA">Documents Against Acceptance</option>
                </select>
              </label>
            </div>

            <label className="export-checkbox-label">
              <input
                type="checkbox"
                checked={form.inspection}
                onChange={(e) =>
                  setForm({
                    ...form,
                    inspection: e.target.checked,
                  })
                }
              />
              Inspection certificate required
            </label>

            <div className="export-modal-footer">
              <button
                type="button"
                className="export-secondary-btn"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="export-primary-btn"
              >
                <Plus size={16} />
                Create Import
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
