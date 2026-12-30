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
  CircleDollarSign
} from "lucide-react";

import "../../index.css";

import CreateImport from "./CreateImport";
import CompanySetup from "./CompanySetup";
import OrdersContracts from "./OrdersContracts";
import PreShipment from "./PreShipment";
import CustomsClearance from "./CustomsClearance";
import Transportation from "./Transportation";
import PaymentClosing from "./PaymentClosing";
import {
  IMPORTS_STORAGE_KEY,
  readStorageJSON,
  writeStorageJSON,
  saveSupplierAsClient,
  isImportFullPaymentDone,
  isOOCGranted,
  isDeliveryOrderConfirmed
} from "./importConstants";

const stages = [
  {
    id: "setup",
    name: "Company Setup",
    range: "I01–I03",
    icon: Building2
  },
  {
    id: "order",
    name: "Purchase Orders & Contracts",
    range: "I04–I07",
    icon: ClipboardList
  },
  {
    id: "preshipment",
    name: "Payment & Supplier Docs",
    range: "I08–I14",
    icon: Package
  },
  {
    id: "customs",
    name: "Customs Clearance",
    range: "I19–I21",
    icon: ShieldCheck
  },
  {
    id: "transport",
    name: "Arrival, Release & Delivery",
    range: "I15–I18, I22–I25",
    icon: Ship
  },
  {
    id: "payment",
    name: "Payment & Closing",
    range: "I26",
    icon: CircleDollarSign
  }
];

const initialImports = [
  {
    id: "IMP-2026-001",
    supplier: "Global Electronics Ltd",
    supplierContact: "Wei Zhang",
    supplierEmail: "wei@globalelectronics.cn",
    supplierPhone: "+86 755 12345678",
    country: "China",
    portOfLoading: "Shanghai Port, China",
    destinationPort: "Nhava Sheva (JNPT), India",
    incoterm: "CIF - Cost, Insurance and Freight",
    product: "Electronic Components",
    quantity: "500 Units",
    value: "28000",
    currency: "USD",
    transport: "Sea",
    payment: "LC",
    creditDays: "",
    status: "In Progress",
    date: "2026-12-15",
    inspection: true,
    insurance: true,
    preferentialCoo: true,
    documents: {},
    paymentDetails: { payments: [] }
  },
  {
    id: "IMP-2026-002",
    supplier: "Tech Solutions GmbH",
    supplierContact: "Lukas Meyer",
    supplierEmail: "lukas@techsolutions.de",
    supplierPhone: "+49 40 98765432",
    country: "Germany",
    portOfLoading: "Port of Hamburg, Germany",
    destinationPort: "Mumbai Port, India",
    incoterm: "FOB - Free on Board",
    product: "Industrial Machinery",
    quantity: "2 Sets",
    value: "45000",
    currency: "EUR",
    transport: "Air",
    payment: "Advance",
    creditDays: "",
    status: "Pending",
    date: "2026-12-18",
    inspection: false,
    insurance: true,
    preferentialCoo: false,
    documents: {},
    paymentDetails: { payments: [] }
  }
];

const emptyForm = {
  supplier: "",
  supplierContact: "",
  supplierEmail: "",
  supplierPhone: "",
  country: "",
  portOfLoading: "",
  destinationPort: "",
  incoterm: "FOB - Free on Board",
  product: "",
  quantity: "",
  value: "",
  currency: "USD",
  transport: "Sea",
  payment: "LC",
  creditDays: "",
  date: "",
  inspection: false,
  insurance: false,
  preferentialCoo: false
};

function loadImports() {
  const saved = readStorageJSON(IMPORTS_STORAGE_KEY, null);
  return Array.isArray(saved) ? saved : initialImports;
}

const computeImportStatus = (imp) => {
  if (!imp) return "Pending";
  const docs = imp.documents || {};
  const hasAnyDoc = Object.keys(docs).length > 0;
  const fullPaid = isImportFullPaymentDone(imp);
  const ooc = isOOCGranted(imp);
  const doDone = isDeliveryOrderConfirmed(imp);

  if (fullPaid && ooc && (doDone || docs.I26?.status === "Confirmed")) {
    return "Completed";
  }
  if (hasAnyDoc || (imp.paymentDetails?.payments?.length || 0) > 0) {
    return "In Progress";
  }
  return imp.status || "Pending";
};

export default function Import({ initialStage = null }) {
  const [imports, setImports] = useState(loadImports);
  const [activeStage, setActiveStage] = useState(initialStage);
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    setActiveStage(initialStage);
    setSelectedId(initialStage && imports.length > 0 ? imports[0].id : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialStage]);

  useEffect(() => {
    writeStorageJSON(IMPORTS_STORAGE_KEY, imports);
  }, [imports]);

  const filteredImports = useMemo(() => {
    const query = search.toLowerCase().trim();
    return imports.filter((item) =>
      `${item.id} ${item.supplier} ${item.product} ${item.country}`
        .toLowerCase()
        .includes(query)
    );
  }, [imports, search]);

  const selectedImport = imports.find((item) => item.id === selectedId);

  const updateImport = (id, updates) => {
    setImports((previous) =>
      previous.map((item) => {
        if (item.id !== id) return item;
        const next = {
          ...item,
          ...updates,
          documents: updates.documents
            ? { ...(item.documents || {}), ...updates.documents }
            : item.documents || {}
        };
        next.status = computeImportStatus(next);
        return next;
      })
    );
  };

  const updateImportDocument = (id, docId, docData) => {
    setImports((previous) =>
      previous.map((item) => {
        if (item.id !== id) return item;
        const updatedDocuments = {
          ...(item.documents || {}),
          [docId]: {
            ...(item.documents?.[docId] || {}),
            ...docData,
            updatedAt: new Date().toISOString()
          }
        };
        const next = { ...item, documents: updatedDocuments };
        next.status = computeImportStatus(next);
        return next;
      })
    );
  };

  const createImport = (e) => {
    e.preventDefault();

    const clientId = saveSupplierAsClient(form);

    const newImport = {
      ...form,
      clientId,
      id: `IMP-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      status: "In Progress",
      documents: {},
      paymentDetails: { payments: [] }
    };

    setImports((previous) => [newImport, ...previous]);
    setSelectedId(newImport.id);
    setActiveStage("setup");
    setShowModal(false);
    setForm(emptyForm);
  };

  const openStage = (stageId) => {
    if (!selectedId && imports.length > 0) {
      setSelectedId(imports[0].id);
    }
    setActiveStage(stageId);
  };

  const backToDashboard = () => {
    setActiveStage(null);
    setSelectedId("");
  };

  const stageIndex = stages.findIndex((stage) => stage.id === activeStage);

  const renderStage = () => {
    if (!selectedImport) {
      return (
        <div className="export-empty-state">
          <Package size={32} />
          <h3>Select an import shipment</h3>
          <p>Select a shipment above to manage its details.</p>
        </div>
      );
    }

    const commonProps = {
      importItem: selectedImport,
      selectedImportId: selectedImport.id,
      onUpdateImport: (updates) => updateImport(selectedImport.id, updates),
      onUpdateDocument: (docId, data) =>
        updateImportDocument(selectedImport.id, docId, data),
      onBack: backToDashboard
    };

    switch (activeStage) {
      case "setup":
        return (
          <CompanySetup
            {...commonProps}
            onPrevious={backToDashboard}
            onNext={() => setActiveStage("order")}
          />
        );

      case "order":
        return (
          <OrdersContracts
            {...commonProps}
            onPrevious={() => setActiveStage("setup")}
            onNext={() => setActiveStage("preshipment")}
          />
        );

      case "preshipment":
        return (
          <PreShipment
            {...commonProps}
            inspectionRequired={selectedImport.inspection}
            onPrevious={() => setActiveStage("order")}
            onNext={() => setActiveStage("transport")}
          />
        );

      case "transport":
        return (
          <Transportation
            {...commonProps}
            onPrevious={() => setActiveStage("preshipment")}
            onNext={() => setActiveStage("customs")}
          />
        );

      case "customs":
        return (
          <CustomsClearance
            {...commonProps}
            onPrevious={() => setActiveStage("transport")}
            onNext={() => setActiveStage("payment")}
          />
        );

      case "payment":
        return (
          <PaymentClosing
            {...commonProps}
            onPrevious={() => setActiveStage("customs")}
            onFinish={backToDashboard}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="export-module">
      {!activeStage ? (
        <>
          <div className="export-page-header">
            <div>
              <span className="export-eyebrow">TRADEFLOW / IMPORT</span>
              <h1>Import Management</h1>
              <p>
                Manage your import shipments, documentation and clearance process.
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

          <div className="export-stats-grid">
            <div className="export-stat-card">
              <span>Total Imports</span>
              <h2>{imports.length}</h2>
              <Package size={21} />
            </div>

            <div className="export-stat-card">
              <span>In Progress</span>
              <h2>
                {imports.filter((item) => item.status === "In Progress").length}
              </h2>
              <Clock size={21} />
            </div>

            <div className="export-stat-card">
              <span>Pending Imports</span>
              <h2>
                {imports.filter((item) => item.status === "Pending").length}
              </h2>
              <AlertCircle size={21} />
            </div>

            <div className="export-stat-card">
              <span>Completed</span>
              <h2>
                {imports.filter((item) => item.status === "Completed").length}
              </h2>
              <CheckCircle2 size={21} />
            </div>
          </div>

          <div className="export-section-heading">
            <div>
              <h2>Import Process</h2>
              <p>Select a stage to manage your import shipment.</p>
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
                    <span className="export-stage-number">0{index + 1}</span>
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

          <div className="export-table-section">
            <div className="export-table-header">
              <div>
                <h2>Import Shipments</h2>
                <p>Track all your import orders in one place.</p>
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
                    <th>Value</th>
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
                      <td>
                        {item.currency || "USD"}{" "}
                        {Number(item.value || 0).toLocaleString("en-IN")}
                      </td>
                      <td>{item.transport}</td>
                      <td>{item.date || "—"}</td>
                      <td>
                        <span className="export-status">{item.status}</span>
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
                      <td colSpan="9">No import shipments found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="export-detail-header">
            <button className="export-back-btn" onClick={backToDashboard}>
              <ArrowLeft size={16} />
              Back to Import Dashboard
            </button>

            <div className="export-page-header">
              <div>
                <span className="export-eyebrow">
                  IMPORT PROCESS / {stages[stageIndex]?.range}
                </span>
                <h1>{stages[stageIndex]?.name}</h1>
                <p>Manage details for this import stage.</p>
              </div>
            </div>
          </div>

          <div className="export-stage-detail-card">
            <div className="export-stage-detail-heading">
              <div>
                <h2>Select Import Shipment</h2>
                <p>Choose a shipment to manage its details.</p>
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
                  <span>Payment</span>
                  <strong>{selectedImport.payment || "—"}</strong>
                </div>
                <div>
                  <span>Transport</span>
                  <strong>{selectedImport.transport}</strong>
                </div>
              </div>
            )}
          </div>

          {renderStage()}
        </>
      )}

      {showModal && (
        <CreateImport
          form={form}
          setForm={setForm}
          onClose={() => setShowModal(false)}
          onSubmit={createImport}
        />
      )}
    </div>
  );
}
