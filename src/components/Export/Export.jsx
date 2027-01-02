
import React, { useEffect, useMemo, useState } from "react";

import {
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
  ChevronRight,
  ArrowLeft,
  ArrowRight
} from "lucide-react";

import "../../index.css";
import CreateExport from "./CreateExport";

import ShipmentDetails from "./ShipmentDetails";
import CompanySetup from "./CompanySetup";
import OrdersContracts from "./OrdersContracts";
import PreShipment from "./PreShipment";
import CargoInsurance from "./CargoInsurance";
import CustomsClearance from "./CustomsClearance";
import Transportation from "./Transportation";
import PaymentClosing from "./PaymentClosing";
import {
  isLetterOfCredit,
  isBillOfExchangeRequired,
  isBrokerAuthorisationSaved,
  isFullPaymentReceived,
  isSeaTransport,
  getDocumentData,
  getExpectedOrderTotal,
  getTotalPaidAmount,
  getExpectedCurrency,
  getNextExportAction,
  getPaymentRecords,
  isInsuranceRequiredByExporter
} from "./exportConstants";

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
    id: "insurance",
    name: "Cargo Insurance",
    range: "E14",
    description: "Request, verify and track marine cargo insurance.",
    icon: ShieldCheck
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
// REQUIRED EXPORT DOCUMENTS
// --------------------------------------------------

const getRequiredExportDocuments = (shipment) => {
  if (!shipment) return [];

  // E05 (Quotation) and E08 (Export Sales Contract) are optional per workflow rules.
  const required = [
    "E06",
    "E07",
    "E10",
    "E11",
    "E12",
    "E17C",
    "E17"
  ];

  // E15: Certificate of Origin (3B-06) — default true for legacy shipments
  if (shipment.cooRequired !== false) {
    required.push("E15");
  }

  // E10E: GST E-invoice IRN (3B-02)
  if (shipment.eInvoiceRequired) {
    required.push("E10E");
  }

  // E15P: Product-specific certificates (3B-04)
  if (shipment.productCertRequired) {
    required.push("E15P");
  }

  // E16: One-time CHA Authorisation Letter — only required if not already saved on broker record.
  if (
    shipment.documents?.E16?.status === "Generated" ||
    !isBrokerAuthorisationSaved()
  ) {
    required.push("E16");
  }

  // E09: Letter of Credit document
  if (isLetterOfCredit(shipment)) {
    required.push("E09");
  }

  // E20: Bill of Exchange for LC, D/P and D/A
  if (isBillOfExchangeRequired(shipment)) {
    required.push("E20");
  }

  // E13: Inspection certificate only when applicable
  if (shipment.inspection) {
    required.push("E13");
  }

  // E14: Insurance certificate when exporter arranges insurance or Incoterm is CIP/CIF
  if (
    (shipment.insurance && shipment.insuranceByExporter) ||
    isInsuranceRequiredByExporter(shipment)
  ) {
    required.push("E14");
  }

  // E18: Air Waybill
  // E19: Bill of Lading
  required.push(isSeaTransport(shipment) ? "E19" : "E18");

  // E21: e-BRC required for every export
  required.push("E21");

  return [...new Set(required)];
};

// --------------------------------------------------
// CREATED DOCUMENTS
// --------------------------------------------------

// Exporter creates these documents (Quotation E05 & Sales Contract E08 are optional).

const CREATED_EXPORT_DOCUMENTS = [
  "E05",
  "E07",
  "E08",
  "E10",
  "E11",
  "E16",
  "E17C",
  "E20"
];

// Created documents:
// Generated or Confirmed = Complete
//
// Received documents:
// Only Confirmed = Complete
//
// Uploaded alone is not complete.

const isDocumentComplete = (document, documentId, shipment = null) => {
  if (documentId === "E16" && isBrokerAuthorisationSaved()) {
    return true;
  }

  if (!document || !document.status) {
    return false;
  }

  if (documentId === "E21" && shipment) {
    if (document.status !== "Confirmed") return false;
    if (!isFullPaymentReceived(shipment)) return false;

    const payments = getPaymentRecords(shipment);
    const ebrcRecords = getDocumentData(document).records || [];
    if (payments.length > 0 && Array.isArray(ebrcRecords)) {
      return payments.every((payment) =>
        ebrcRecords.some(
          (record) =>
            record.paymentId === payment.id &&
            record.status === "Confirmed"
        )
      );
    }
    return true;
  }

  if (CREATED_EXPORT_DOCUMENTS.includes(documentId)) {
    return ["Generated", "Confirmed"].includes(
      document.status
    );
  }

  return document.status === "Confirmed";
};

// --------------------------------------------------
// COMPLETED DOCUMENT COUNT
// --------------------------------------------------

const getCompletedDocumentCount = (shipment) => {
  const requiredDocuments =
    getRequiredExportDocuments(shipment);

  return requiredDocuments.filter((documentId) =>
    isDocumentComplete(
      shipment.documents?.[documentId],
      documentId,
      shipment
    )
  ).length;
};

// --------------------------------------------------
// SHIPMENT STATUS
// --------------------------------------------------

const getShipmentStatus = (shipment) => {
  const requiredDocuments =
    getRequiredExportDocuments(shipment);

  if (!requiredDocuments.length) {
    return "Pending Documents";
  }

  const completedCount =
    getCompletedDocumentCount(shipment);

  if (
    completedCount === requiredDocuments.length &&
    isFullPaymentReceived(shipment)
  ) {
    return "Completed";
  }

  if (completedCount > 0 || getPaymentRecords(shipment).length > 0) {
    return "In Progress";
  }

  return "Pending Documents";
};

// --------------------------------------------------
// INITIAL SHIPMENTS
// --------------------------------------------------

const initialShipments = [
  {
    id: "EXP-2026-001",
    buyer: "Global Foods LLC",
    buyerContact: "John Smith",
    buyerEmail: "john@globalfoods.com",
    buyerPhone: "+1 2345678901",
    country: "United States",
    destinationPort: "Port of New York and New Jersey, USA",
    product: "Basmati Rice",
    quantity: "20 MT",
    value: "45000",
    currency: "USD",
    payment: "LC",
    transport: "Sea",
    status: "In Progress",
    date: "2026-12-18",
    shipByDate: "2026-12-18",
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
    destinationPort: "Ho Chi Minh City, Vietnam",
    product: "Spices",
    quantity: "5 MT",
    value: "12000",
    currency: "USD",
    payment: "Advance",
    transport: "Air",
    status: "Pending Documents",
    date: "2026-12-20",
    shipByDate: "2026-12-20",
    eic: true,
    inspection: true,
    insurance: true,
    insuranceByExporter: true,
    documents: {}
  }
];

// --------------------------------------------------
// INITIAL CLIENTS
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
// LOAD SHIPMENTS
// --------------------------------------------------

const loadShipments = () => {
  try {
    const saved = JSON.parse(
      localStorage.getItem("tradeflow-exports") || "null"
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

const emptyForm = {
  buyer: "",
  buyerContact: "",
  buyerEmail: "",
  buyerPhone: "",
  country: "",
  destinationPort: "",
  otherDestinationPort: "",
  product: "",
  quantity: "",
  value: "",
  currency: "USD",
  payment: "Advance",
  creditDays: "",
  transport: "Sea",
  incoterm: "FOB - Free on Board",
  date: "",
  shipByDate: "",
  eic: false,
  inspection: false,
  insurance: false,
  insuranceByExporter: false,
  cooRequired: true,
  eInvoiceRequired: false,
  productCertRequired: false,
  orders: [createEmptyOrder()],
  uploadedDocuments: []
};

// --------------------------------------------------
// MAIN EXPORT COMPONENT
// --------------------------------------------------

export default function Export({ initialStage = null, onStageChange }) {
  const [shipments, setShipments] = useState(loadShipments);

  const [activeStage, setActiveStage] = useState(initialStage);
  const [selectedId, setSelectedId] = useState("");

  const [search, setSearch] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    orders: [createEmptyOrder()],
    uploadedDocuments: []
  }));

  const [showShipmentDetails, setShowShipmentDetails] =
    useState(false);

  // ------------------------------------------------
  // SYNC SIDEBAR SELECTION
  // ------------------------------------------------

  useEffect(() => {
    setActiveStage(initialStage);

    if (initialStage) {
      setSelectedId((currentId) =>
        currentId && shipments.some((item) => item.id === currentId)
          ? currentId
          : shipments[0]?.id || ""
      );
    } else {
      setSelectedId("");
    }

    setShowShipmentDetails(false);
    setShowCreate(false);
  }, [initialStage]);

  // ------------------------------------------------
  // SAVE SHIPMENTS
  // ------------------------------------------------

  useEffect(() => {
    try {
      localStorage.setItem(
        "tradeflow-exports",
        JSON.stringify(shipments)
      );
    } catch (error) {
      console.error("Unable to save shipments to localStorage:", error);
    }
  }, [shipments]);

  // ------------------------------------------------
  // SELECTED SHIPMENT
  // ------------------------------------------------

  const selected = shipments.find(
    (item) => item.id === selectedId
  );

  // ------------------------------------------------
  // SEARCH SHIPMENTS
  // ------------------------------------------------

  const visibleShipments = useMemo(() => {
    const query = search.toLowerCase().trim();

    return shipments.filter((item) =>
      String(item.id || "").toLowerCase().includes(query) ||
      String(item.buyer || "").toLowerCase().includes(query) ||
      String(item.product || "").toLowerCase().includes(query)
    );
  }, [shipments, search]);

  // ------------------------------------------------
  // DOCUMENT PROGRESS
  // ------------------------------------------------

  const getProgress = (shipment) => {
    const requiredDocuments =
      getRequiredExportDocuments(shipment);

    if (!requiredDocuments.length) return 0;

    const completed = getCompletedDocumentCount(shipment);

    return Math.round(
      (completed / requiredDocuments.length) * 100
    );
  };

  // ------------------------------------------------
  // UPDATE SHIPMENT
  // ------------------------------------------------

  const updateShipment = (shipmentId, updates) => {
    setShipments((current) =>
      current.map((item) => {
        if (item.id !== shipmentId) return item;

        const updatedShipment = {
          ...item,
          ...updates,
          documents: updates.documents
            ? {
                ...(item.documents || {}),
                ...updates.documents
              }
            : item.documents || {}
        };

        updatedShipment.status =
          getShipmentStatus(updatedShipment);

        return updatedShipment;
      })
    );
  };

  // ------------------------------------------------
  // UPDATE SHIPMENT DOCUMENT
  // ------------------------------------------------

  const updateShipmentDocument = (
    shipmentId,
    documentId,
    documentData
  ) => {
    setShipments((current) =>
      current.map((item) => {
        if (item.id !== shipmentId) return item;

        const updatedDocuments = {
          ...(item.documents || {}),
          [documentId]: {
            ...(item.documents?.[documentId] || {}),
            ...documentData,
            updatedAt: new Date().toISOString()
          }
        };

        const updatedShipment = {
          ...item,
          documents: updatedDocuments
        };

        updatedShipment.status =
          getShipmentStatus(updatedShipment);

        return updatedShipment;
      })
    );
  };

  // ------------------------------------------------
  // SAVE / UPDATE BUYER IN CLIENTS
  // ------------------------------------------------

  const saveBuyerAsClient = (buyerDetails) => {
    let clients = [];

    try {
      const saved = localStorage.getItem(
        "tradeflow-clients"
      );

      clients = saved
        ? JSON.parse(saved)
        : initialClients;
    } catch {
      clients = initialClients;
    }

    if (!Array.isArray(clients)) {
      clients = initialClients;
    }

    const normalize = (value) =>
      String(value || "").trim().toLowerCase();

    const companyName = normalize(buyerDetails.buyer);
    const buyerEmail = normalize(buyerDetails.buyerEmail);

    const existingClient = clients.find((client) =>
      normalize(client.company) === companyName ||
      (
        buyerEmail &&
        normalize(client.email) === buyerEmail
      )
    );

    let updatedClients;
    let clientId;

    if (existingClient) {
      clientId = existingClient.id;

      updatedClients = clients.map((client) => {
        if (client.id !== existingClient.id) {
          return client;
        }

        return {
          ...client,

          company:
            buyerDetails.buyer.trim() ||
            client.company,

          contact:
            buyerDetails.buyerContact ||
            client.contact,

          email:
            buyerDetails.buyerEmail ||
            client.email,

          phone:
            buyerDetails.buyerPhone ||
            client.phone,

          country:
            buyerDetails.country ||
            client.country,

          type:
            client.type === "Import" ||
            client.type === "Both"
              ? "Both"
              : "Export",

          shipments:
            Number(client.shipments || 0) + 1,

          status: "Active"
        };
      });
    } else {
      clientId = Date.now();

      updatedClients = [
        {
          id: clientId,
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

    return clientId;
  };

  // ------------------------------------------------
  // CREATE NEW SHIPMENT
  // ------------------------------------------------

  const createShipment = (event) => {
    event.preventDefault();

    const shipmentDate =
      form.shipByDate || form.date;

    const finalDestinationPort =
      form.destinationPort === "Other / Not listed"
        ? String(
            form.otherDestinationPort || ""
          ).trim()
        : form.destinationPort;

    const normalizedOrders = (Array.isArray(form.orders) ? form.orders : [])
      .filter((order) => String(order.product || "").trim())
      .map((order) => {
        const qty = Number(order.quantity || 0);
        const price = Number(order.unitPrice || 0);
        const taxPct = Number(order.taxRate || 0);
        const base = Number.isFinite(qty * price) ? qty * price : 0;
        const tax = Number.isFinite(taxPct) && taxPct > 0 ? (base * taxPct) / 100 : 0;
        return {
          ...order,
          taxAmount: tax.toFixed(2),
          totalAmount: (base + tax).toFixed(2)
        };
      });

    const computedSubtotal = normalizedOrders.reduce(
      (sum, order) => sum + (Number(order.quantity || 0) * Number(order.unitPrice || 0)),
      0
    );
    const computedTaxTotal = normalizedOrders.reduce(
      (sum, order) => sum + Number(order.taxAmount || 0),
      0
    );
    const computedTotal = normalizedOrders.reduce(
      (sum, order) => sum + Number(order.totalAmount || 0),
      0
    );

    const summaryProduct =
      normalizedOrders.length > 0
        ? normalizedOrders.map((order) => order.product.trim()).join(", ")
        : form.product;

    const summaryQuantity =
      normalizedOrders.length === 1
        ? `${normalizedOrders[0].quantity} ${normalizedOrders[0].unit}`.trim()
        : normalizedOrders.length > 1
          ? normalizedOrders
              .map((order) => `${order.quantity} ${order.unit}`.trim())
              .join(", ")
          : form.quantity;

    const finalValue =
      computedTotal > 0 ? computedTotal.toFixed(2) : form.value;

    const shipmentData = {
      ...form,
      product: summaryProduct,
      quantity: summaryQuantity,
      subtotal: computedSubtotal.toFixed(2),
      taxTotal: computedTaxTotal.toFixed(2),
      value: finalValue,
      orders: normalizedOrders,
      uploadedDocuments: Array.isArray(form.uploadedDocuments)
        ? form.uploadedDocuments
        : [],
      date: shipmentDate,
      shipByDate: shipmentDate,
      destinationPort: finalDestinationPort
    };

    const clientId = saveBuyerAsClient(shipmentData);

    const shipment = {
      ...shipmentData,

      clientId,

      id: `EXP-${new Date().getFullYear()}-${String(
        Date.now()
      ).slice(-6)}`,

      status: "Pending Documents",
      documents: {}
    };

    setShipments((current) => {
      const updated = [shipment, ...current];
      try {
        localStorage.setItem(
          "tradeflow-exports",
          JSON.stringify(updated)
        );
      } catch (error) {
        console.error("Unable to save shipments to localStorage:", error);
        alert(
          "Export created, but browser storage limit was reached while saving attached files. Try removing large files."
        );
      }
      return updated;
    });

    setSelectedId(shipment.id);
    setActiveStage("setup");
    onStageChange?.("setup");
    setShowShipmentDetails(false);

    setForm({
      ...emptyForm,
      orders: [createEmptyOrder()],
      uploadedDocuments: []
    });
    setShowCreate(false);
  };

  // ------------------------------------------------
  // BACK TO OVERVIEW
  // ------------------------------------------------

  const goToOverview = () => {
    setActiveStage(null);
    onStageChange?.(null);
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
  // OPEN STAGE
  // ------------------------------------------------

  const openStage = (stageId) => {
    if (!selectedId && shipments.length > 0) {
      setSelectedId(shipments[0].id);
    }

    setActiveStage(stageId);
    onStageChange?.(stageId);
    setShowShipmentDetails(false);
  };

  // ------------------------------------------------
  // SELECT SHIPMENT
  // ------------------------------------------------

  const handleShipmentChange = (event) => {
    setSelectedId(event.target.value);
    setShowShipmentDetails(false);
  };

  // ------------------------------------------------
  // FINISH EXPORT VALIDATION
  // ------------------------------------------------

  const canFinishExport = (shipment) => {
    if (!shipment) return false;

    return (
      getShipmentStatus(shipment) === "Completed" &&
      getProgress(shipment) === 100
    );
  };

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <>
      {showCreate ? (
        <CreateExport
          form={form}
          setForm={setForm}
          onClose={() => setShowCreate(false)}
          onSubmit={createShipment}
        />
      ) : showShipmentDetails ? (
        <ShipmentDetails
          shipment={selected}
          onBack={() => setShowShipmentDetails(false)}
          onEdit={handleEditShipment}
          onOpenStage={openStage}
          nextAction={getNextExportAction(selected)}
          paymentSummary={{
            expected: getExpectedOrderTotal(selected),
            paid: getTotalPaidAmount(selected),
            currency: getExpectedCurrency(selected),
            fullPaid: isFullPaymentReceived(selected)
          }}
        />
      ) : activeStage ? (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "16px",
              flexWrap: "wrap",
              padding: "14px 24px",
              margin: "0 0 16px",
              background: "#ffffff",
              border: "1px solid #e5eaf0",
              borderRadius: "12px"
            }}
          >
            <div>
              <strong
                style={{
                  display: "block",
                  color: "#172b4d"
                }}
              >
                Current shipment
              </strong>

              <span
                style={{
                  color: "#64748b",
                  fontSize: "13px"
                }}
              >
                Select the shipment whose export documents
                you are managing.
              </span>
            </div>

            {shipments.length > 0 ? (
              <select
                value={selectedId || shipments[0].id}
                onChange={handleShipmentChange}
                style={{
                  minWidth: "260px",
                  maxWidth: "100%",
                  padding: "10px 12px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  background: "#fff",
                  color: "#172b4d"
                }}
              >
                {shipments.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.id} — {item.buyer}
                  </option>
                ))}
              </select>
            ) : (
              <span
                style={{
                  color: "#b45309",
                  fontSize: "13px"
                }}
              >
                Create an export shipment before adding
                documents.
              </span>
            )}
          </div>

          {selected ? (
            <>
              {activeStage === "setup" && (
                <CompanySetup
                  shipment={selected}
                  shipmentId={selected.id}
                  onUpdateShipment={(updates) =>
                    updateShipment(selected.id, updates)
                  }
                  onUpdateDocument={(documentId, data) =>
                    updateShipmentDocument(
                      selected.id,
                      documentId,
                      data
                    )
                  }
                  onBack={goToOverview}
                  onNext={() => openStage("order")}
                />
              )}

              {activeStage === "order" && (
                <OrdersContracts
                  shipment={selected}
                  shipmentId={selected.id}
                  onUpdateShipment={(updates) =>
                    updateShipment(selected.id, updates)
                  }
                  onUpdateDocument={(documentId, data) =>
                    updateShipmentDocument(
                      selected.id,
                      documentId,
                      data
                    )
                  }
                  onBack={goToOverview}
                  onPrevious={() => openStage("setup")}
                  onNext={() => openStage("preshipment")}
                />
              )}

              {activeStage === "preshipment" && (
                <PreShipment
                  shipment={selected}
                  shipmentId={selected.id}
                  onUpdateShipment={(updates) =>
                    updateShipment(selected.id, updates)
                  }
                  onUpdateDocument={(documentId, data) =>
                    updateShipmentDocument(
                      selected.id,
                      documentId,
                      data
                    )
                  }
                  onBack={goToOverview}
                  onPrevious={() => openStage("order")}
                  onNext={() => openStage("insurance")}
                />
              )}

              {activeStage === "insurance" && (
                <div className="pre-shipment-page">
                  <div style={{ marginBottom: 14 }}>
                    <button
                      type="button"
                      className="pre-back-btn"
                      onClick={goToOverview}
                    >
                      <ArrowLeft size={16} />
                      Export Overview
                    </button>
                  </div>

                  <main className="pre-form-card">
                    <CargoInsurance
                      key={selected.id}
                      shipment={selected}
                      shipmentId={selected.id}
                      onUpdateShipment={(updates) =>
                        updateShipment(selected.id, updates)
                      }
                      onUpdateDocument={(documentId, data) =>
                        updateShipmentDocument(
                          selected.id,
                          documentId,
                          data
                        )
                      }
                    />
                  </main>

                  <footer className="pre-footer">
                    <button
                      type="button"
                      className="pre-nav-btn"
                      onClick={() => openStage("preshipment")}
                    >
                      <ArrowLeft size={16} />
                      Previous: Pre-Shipment
                    </button>

                    <button
                      type="button"
                      className="pre-nav-btn pre-next-btn"
                      onClick={() => openStage("customs")}
                    >
                      Next: Customs Clearance
                      <ArrowRight size={16} />
                    </button>
                  </footer>
                </div>
              )}

              {activeStage === "customs" && (
                <CustomsClearance
                  shipment={selected}
                  shipmentId={selected.id}
                  onUpdateShipment={(updates) =>
                    updateShipment(selected.id, updates)
                  }
                  onUpdateDocument={(documentId, data) =>
                    updateShipmentDocument(
                      selected.id,
                      documentId,
                      data
                    )
                  }
                  onBack={goToOverview}
                  onPrevious={() => openStage("insurance")}
                  onNext={() => openStage("transport")}
                />
              )}

              {activeStage === "transport" && (
                <Transportation
                  shipment={selected}
                  shipmentId={selected.id}
                  onUpdateShipment={(updates) =>
                    updateShipment(selected.id, updates)
                  }
                  onUpdateDocument={(documentId, data) =>
                    updateShipmentDocument(
                      selected.id,
                      documentId,
                      data
                    )
                  }
                  onBack={goToOverview}
                  onPrevious={() => openStage("customs")}
                  onNext={() => openStage("payment")}
                />
              )}

              {activeStage === "payment" && (
                <PaymentClosing
                  shipment={selected}
                  shipmentId={selected.id}
                  canFinish={canFinishExport(selected)}
                  onUpdateShipment={(updates) =>
                    updateShipment(selected.id, updates)
                  }
                  onUpdateDocument={(documentId, data) =>
                    updateShipmentDocument(
                      selected.id,
                      documentId,
                      data
                    )
                  }
                  onBack={goToOverview}
                  onPrevious={() => openStage("transport")}
                  onFinish={() => {
                    if (canFinishExport(selected)) {
                      goToOverview();
                    }
                  }}
                />
              )}
            </>
          ) : (
            <div
              style={{
                padding: "48px 24px",
                textAlign: "center",
                background: "#fff",
                border: "1px solid #e5eaf0",
                borderRadius: "12px"
              }}
            >
              <h2
                style={{
                  margin: "0 0 8px",
                  color: "#172b4d"
                }}
              >
                No export shipment selected
              </h2>

              <p style={{ color: "#64748b" }}>
                Create an export shipment first, then return
                to this stage to manage its documents.
              </p>

              <button
                className="export-primary-btn"
                onClick={() => {
                  setActiveStage(null);
                  setShowCreate(true);
                }}
              >
                <Plus size={16} />
                Create Export
              </button>

              <button
                className="export-outline-btn"
                onClick={goToOverview}
                style={{ marginLeft: "8px" }}
              >
                Back to Overview
              </button>
            </div>
          )}
        </>
      ) : (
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
                Manage export orders, documents, customs
                clearance and payments.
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

          {/* STATISTICS */}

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
                  (shipment) =>
                    shipment.status === "In Progress"
                ).length,
                icon: Clock
              },
              {
                label: "Pending Documents",
                value: shipments.filter(
                  (shipment) =>
                    shipment.status === "Pending Documents"
                ).length,
                icon: FileText
              },
              {
                label: "Completed Documents",
                value: shipments.reduce(
                  (sum, shipment) =>
                    sum + getCompletedDocumentCount(shipment),
                  0
                ),
                icon: CheckCircle2
              }
            ].map((stat) => {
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

          {/* EXPORT WORKFLOW */}

          <div className="export-workflow">
            <div className="export-section-heading">
              <div>
                <h2>Export Workflow</h2>

                <p>
                  Select a stage to open its separate
                  documentation page.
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
                      <ChevronRight size={14} />
                    </small>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SHIPMENT LIST */}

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
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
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
                    <th>Payment</th>
                    <th>Transport</th>
                    <th>Document Progress</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>

                <tbody>
                  {visibleShipments.map((shipment) => {
                    const progress = getProgress(shipment);

                    return (
                      <tr key={shipment.id}>
                        <td>
                          <strong className="export-id">
                            {shipment.id}
                          </strong>

                          <small>
                            {shipment.shipByDate ||
                              shipment.date ||
                              "Date not set"}
                          </small>
                        </td>

                        <td>
                          <strong>{shipment.buyer}</strong>

                          <small>
                            {shipment.product} ·{" "}
                            {shipment.quantity}
                          </small>
                        </td>

                        <td>
                          <strong>{shipment.country}</strong>

                          <small>
                            {shipment.destinationPort ||
                              "Port not added"}
                          </small>
                        </td>

                        <td>
                          {shipment.currency}{" "}
                          {Number(
                            shipment.value || 0
                          ).toLocaleString("en-IN")}
                        </td>

                        <td>{shipment.payment || "—"}</td>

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
                              shipment.status === "Completed"
                                ? "status-completed"
                                : shipment.status === "In Progress"
                                  ? "status-progress"
                                  : "status-pending"
                            }`}
                          >
                            {getShipmentStatus(shipment)}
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
                      <td
                        colSpan="9"
                        className="export-empty"
                      >
                        No shipments found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
