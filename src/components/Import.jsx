
import { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, Upload, FileText, Ship, Package,
  Building2, ClipboardList, ShieldCheck, CheckCircle2,
  Clock, AlertCircle, X, Trash2, ChevronRight,
  ArrowLeft, ArrowRight, Plane, CircleDollarSign
} from "lucide-react";
import "../../src/index.css";

const stages = [
  { id: "setup", name: "Company Setup", range: "I01–I04", icon: Building2 },
  { id: "order", name: "Purchase Orders & Contracts", range: "I05–I09", icon: ClipboardList },
  { id: "preshipment", name: "Pre-Shipment", range: "I10–I15", icon: Package },
  { id: "customs", name: "Customs Clearance", range: "I16–I18", icon: ShieldCheck },
  { id: "transport", name: "Transportation", range: "I19–I20", icon: Ship },
  { id: "payment", name: "Payment & Closing", range: "I21–I23", icon: CircleDollarSign }
];

const documents = [
  { id: "I01", name: "IEC Certificate", stage: "setup", required: true },
  { id: "I02", name: "GST Registration Certificate", stage: "setup", required: true },
  { id: "I03", name: "AD Code Registration", stage: "setup", required: true },
  { id: "I04", name: "Importer KYC Documents", stage: "setup", required: true },

  { id: "I05", name: "Purchase Order", stage: "order", required: true },
  { id: "I06", name: "Proforma Invoice", stage: "order", required: true },
  { id: "I07", name: "Sales Contract", stage: "order", required: true },
  { id: "I08", name: "Letter of Credit", stage: "order", conditional: "LC" },
  { id: "I09", name: "Supplier Details", stage: "order", required: true },

  { id: "I10", name: "Commercial Invoice", stage: "preshipment", required: true },
  { id: "I11", name: "Packing List", stage: "preshipment", required: true },
  { id: "I12", name: "Certificate of Origin", stage: "preshipment", required: true },
  { id: "I13", name: "Insurance Certificate", stage: "preshipment", required: true },
  { id: "I14", name: "Inspection Certificate", stage: "preshipment", conditional: "inspection" },
  { id: "I15", name: "Product Specification", stage: "preshipment", required: true },

  { id: "I16", name: "Bill of Entry", stage: "customs", required: true },
  { id: "I17", name: "Customs Duty Payment Receipt", stage: "customs", required: true },
  { id: "I18", name: "Customs Assessment / Out of Charge", stage: "customs", required: true },

  { id: "I19", name: "Bill of Lading / Airway Bill", stage: "transport", required: true },
  { id: "I20", name: "Delivery Order", stage: "transport", required: true },

  { id: "I21", name: "Payment Proof", stage: "payment", required: true },
  { id: "I22", name: "Bank Remittance Documents", stage: "payment", required: true },
  { id: "I23", name: "Import Closure Documents", stage: "payment", required: true }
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
    documents: {}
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
    documents: {}
  }
];

const emptyForm = {
  supplier: "",
  country: "",
  product: "",
  transport: "Sea",
  payment: "LC",
  date: "",
  inspection: false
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
    return imports.filter(item =>
      `${item.id} ${item.supplier} ${item.product} ${item.country}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [imports, search]);

  const selectedImport = imports.find(item => item.id === selectedId);

  const applicableDocs = (item) => {
    return documents.filter(doc => {
      if (doc.conditional === "LC") return item.payment === "LC";
      if (doc.conditional === "inspection") return item.inspection;
      return true;
    });
  };

  const progress = (item) => {
    const docs = applicableDocs(item);
    if (!docs.length) return 0;
    const completed = docs.filter(doc => item.documents?.[doc.id]?.status === "Uploaded").length;
    return Math.round((completed / docs.length) * 100);
  };

  const updateImport = (id, updates) => {
    setImports(prev => prev.map(item =>
      item.id === id ? { ...item, ...updates } : item
    ));
  };

  const createImport = (e) => {
    e.preventDefault();

    const newImport = {
      ...form,
      id: `IMP-${Date.now().toString().slice(-6)}`,
      status: "In Progress",
      documents: {}
    };

    setImports(prev => [newImport, ...prev]);
    setSelectedId(newImport.id);
    setActiveStage("setup");
    setShowModal(false);
    setForm(emptyForm);
  };

  const uploadDocument = (doc, file) => {
    if (!file || !selectedImport) return;

    const updatedDocs = {
      ...selectedImport.documents,
      [doc.id]: {
        name: file.name,
        size: file.size,
        date: new Date().toLocaleDateString(),
        status: "Uploaded"
      }
    };

    updateImport(selectedImport.id, { documents: updatedDocs });
  };

  const removeDocument = (docId) => {
    if (!selectedImport) return;

    const updatedDocs = { ...selectedImport.documents };
    delete updatedDocs[docId];

    updateImport(selectedImport.id, { documents: updatedDocs });
  };

  const stageIndex = stages.findIndex(stage => stage.id === activeStage);
  const stageDocs = documents.filter(doc => doc.stage === activeStage);

  const visibleDocs = selectedImport
    ? stageDocs.filter(doc => applicableDocs(selectedImport).some(d => d.id === doc.id))
    : stageDocs;

  const totalDocuments = selectedImport
    ? applicableDocs(selectedImport).length
    : 0;

  const uploadedDocuments = selectedImport
    ? applicableDocs(selectedImport).filter(
        doc => selectedImport.documents?.[doc.id]?.status === "Uploaded"
      ).length
    : 0;

  return (
    <div className="export-module">
      {!activeStage ? (
        <>
          <div className="export-page-header">
            <div>
              <span className="export-eyebrow">TRADEFLOW / IMPORT</span>
              <h1>Import Management</h1>
              <p>Manage your import shipments, documentation and clearance process.</p>
            </div>

            <button className="export-primary-btn" onClick={() => setShowModal(true)}>
              <Plus size={17} /> Create Import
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
              <h2>{imports.filter(i => i.status === "In Progress").length}</h2>
              <Clock size={21} />
            </div>
            <div className="export-stat-card">
              <span>Pending Documents</span>
              <h2>{imports.reduce((sum, item) => sum + applicableDocs(item).filter(d => item.documents?.[d.id]?.status !== "Uploaded").length, 0)}</h2>
              <AlertCircle size={21} />
            </div>
            <div className="export-stat-card">
              <span>Completed</span>
              <h2>{imports.filter(i => progress(i) === 100).length}</h2>
              <CheckCircle2 size={21} />
            </div>
          </div>

          <div className="export-section-heading">
            <div>
              <h2>Import Process</h2>
              <p>Complete each stage to manage your import shipment.</p>
            </div>
          </div>

          <div className="export-stage-grid">
            {stages.map((stage, index) => {
              const Icon = stage.icon;
              return (
                <button
                  className="export-stage-card"
                  key={stage.id}
                  onClick={() => {
                    setActiveStage(stage.id);
                    setSelectedId("");
                  }}
                >
                  <div className="export-stage-top">
                    <span className="export-stage-icon"><Icon size={21} /></span>
                    <span className="export-stage-number">0{index + 1}</span>
                  </div>
                  <h3>{stage.name}</h3>
                  <p>{stage.range}</p>
                  <span className="export-stage-link">Open stage <ChevronRight size={15} /></span>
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
                  onChange={e => setSearch(e.target.value)}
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
                    <th>Progress</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredImports.map(item => (
                    <tr key={item.id}>
                      <td><strong>{item.id}</strong></td>
                      <td>{item.supplier}</td>
                      <td>{item.product}</td>
                      <td>{item.country}</td>
                      <td>{item.transport}</td>
                      <td>
                        <div className="export-progress-cell">
                          <div className="export-progress-bar">
                            <span style={{ width: `${progress(item)}%` }} />
                          </div>
                          <small>{progress(item)}%</small>
                        </div>
                      </td>
                      <td>
                        <span className="export-status">{progress(item) === 100 ? "Completed" : item.status}</span>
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
                    <tr><td colSpan="8">No import shipments found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="export-detail-header">
            <button className="export-back-btn" onClick={() => {
              setActiveStage(null);
              setSelectedId("");
            }}>
              <ArrowLeft size={16} /> Back to Import Dashboard
            </button>

            <div className="export-page-header">
              <div>
                <span className="export-eyebrow">IMPORT PROCESS / {stages[stageIndex]?.range}</span>
                <h1>{stages[stageIndex]?.name}</h1>
                <p>Manage documents and details for this import stage.</p>
              </div>
            </div>
          </div>

          <div className="export-stage-detail-card">
            <div className="export-stage-detail-heading">
              <div>
                <h2>Select Import Shipment</h2>
                <p>Choose a shipment to manage its documents.</p>
              </div>
              <select
                value={selectedId}
                onChange={e => setSelectedId(e.target.value)}
                className="export-select"
              >
                <option value="">Select shipment</option>
                {imports.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.id} - {item.supplier}
                  </option>
                ))}
              </select>
            </div>

            {selectedImport ? (
              <>
                <div className="export-shipment-summary">
                  <div><span>Import ID</span><strong>{selectedImport.id}</strong></div>
                  <div><span>Supplier</span><strong>{selectedImport.supplier}</strong></div>
                  <div><span>Product</span><strong>{selectedImport.product}</strong></div>
                  <div><span>Country</span><strong>{selectedImport.country}</strong></div>
                  <div><span>Transport</span><strong>{selectedImport.transport}</strong></div>
                  <div><span>Payment</span><strong>{selectedImport.payment}</strong></div>
                </div>

                <div className="export-document-heading">
                  <div>
                    <h2>Required Documents</h2>
                    <p>Upload the required documents for this stage.</p>
                  </div>
                  <span>{uploadedDocuments} / {totalDocuments} Uploaded</span>
                </div>

                <div className="export-document-list">
                  {visibleDocs.map(doc => {
                    const uploaded = selectedImport.documents?.[doc.id];

                    return (
                      <div className="export-document-row" key={doc.id}>
                        <div className="export-document-icon"><FileText size={20} /></div>
                        <div className="export-document-info">
                          <strong>{doc.id} - {doc.name}</strong>
                          <span>{doc.required ? "Required document" : "Conditional document"}</span>
                          {uploaded && (
                            <small>{uploaded.name} · {Math.max(1, Math.round(uploaded.size / 1024))} KB</small>
                          )}
                        </div>

                        {uploaded ? (
                          <div className="export-upload-actions">
                            <span className="export-uploaded-label"><CheckCircle2 size={14} /> Uploaded</span>
                            <button onClick={() => removeDocument(doc.id)} title="Remove document">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ) : (
                          <label className="export-upload-btn">
                            <Upload size={15} /> Upload
                            <input
                              type="file"
                              hidden
                              onChange={e => uploadDocument(doc, e.target.files?.[0])}
                            />
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="export-stage-navigation">
                  <button
                    className="export-secondary-btn"
                    disabled={stageIndex <= 0}
                    onClick={() => setActiveStage(stages[stageIndex - 1].id)}
                  >
                    <ArrowLeft size={16} /> Previous Stage
                  </button>
                  <button
                    className="export-primary-btn"
                    disabled={stageIndex >= stages.length - 1}
                    onClick={() => setActiveStage(stages[stageIndex + 1].id)}
                  >
                    Next Stage <ArrowRight size={16} />
                  </button>
                </div>
              </>
            ) : (
              <div className="export-empty-state">
                <Package size={32} />
                <h3>Select an import shipment</h3>
                <p>Select a shipment above to view and upload its documents.</p>
              </div>
            )}
          </div>
        </>
      )}

      {showModal && (
        <div className="export-modal-overlay" onClick={() => setShowModal(false)}>
          <form className="export-modal" onSubmit={createImport} onClick={e => e.stopPropagation()}>
            <div className="export-modal-header">
              <div>
                <h2>Create Import Shipment</h2>
                <p>Enter supplier and shipment information.</p>
              </div>
              <button type="button" onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>

            <div className="export-form-grid">
              <label>
                Supplier Name *
                <input required value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} placeholder="Enter supplier name" />
              </label>
              <label>
                Country *
                <input required value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} placeholder="Supplier country" />
              </label>
              <label>
                Product *
                <input required value={form.product} onChange={e => setForm({ ...form, product: e.target.value })} placeholder="Product name" />
              </label>
              <label>
                Expected Arrival Date *
                <input required type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              </label>
              <label>
                Transport Mode
                <select value={form.transport} onChange={e => setForm({ ...form, transport: e.target.value })}>
                  <option value="Sea">Sea</option>
                  <option value="Air">Air</option>
                </select>
              </label>
              <label>
                Payment Method
                <select value={form.payment} onChange={e => setForm({ ...form, payment: e.target.value })}>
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
                onChange={e => setForm({ ...form, inspection: e.target.checked })}
              />
              Inspection certificate required
            </label>

            <div className="export-modal-footer">
              <button type="button" className="export-secondary-btn" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="export-primary-btn"><Plus size={16} /> Create Import</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
