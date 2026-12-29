
import React, { useEffect, useMemo, useState } from "react";
import "./Clients.css";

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
    status: "Active",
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
    status: "Active",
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
    status: "Active",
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
    status: "Active",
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
    status: "Inactive",
  },
];

const emptyForm = {
  company: "",
  contact: "",
  email: "",
  phone: "",
  country: "",
  type: "Export",
};

const loadClients = () => {
  try {
    const saved = localStorage.getItem("tradeflow-clients");
    return saved ? JSON.parse(saved) : initialClients;
  } catch (error) {
    console.error("Unable to load clients:", error);
    return initialClients;
  }
};

const loadExportOrders = () => {
  try {
    return JSON.parse(localStorage.getItem("tradeflow-exports") || "[]");
  } catch {
    return [];
  }
};

// Normalize values to identify the same client.
const normalize = (value) =>
  String(value || "").trim().toLowerCase();

const getClientType = (oldType, newType) => {
  if (!oldType) return newType || "Export";
  if (!newType) return oldType;
  if (oldType === newType) return oldType;
  return "Both";
};

// Find an existing client by company name or email.
const findExistingClient = (clients, details) => {
  const company = normalize(details.company);
  const email = normalize(details.email);

  return clients.find((client) => {
    const sameCompany =
      company && normalize(client.company) === company;

    const sameEmail =
      email && normalize(client.email) === email;

    return sameCompany || sameEmail;
  });
};

// Convert an export order into client information.
const getBuyerDetails = (order) => ({
  company:
    order.buyer ||
    order.buyerName ||
    order.company ||
    order.clientName ||
    "",
  contact:
    order.buyerContact ||
    order.contact ||
    order.contactPerson ||
    "",
  email:
    order.buyerEmail ||
    order.email ||
    "",
  phone:
    order.buyerPhone ||
    order.phone ||
    "",
  country:
    order.buyerCountry ||
    order.country ||
    "",
  type: "Export",
});

// Automatically add or update buyers from export orders.
const syncExportClients = (existingClients, orders) => {
  let updatedClients = [...existingClients];

  orders.forEach((order) => {
    const details = getBuyerDetails(order);

    if (!details.company.trim()) return;

    const existing = findExistingClient(updatedClients, details);

    if (existing) {
      updatedClients = updatedClients.map((client) => {
        if (client.id !== existing.id) return client;

        return {
          ...client,
          contact: details.contact || client.contact,
          email: details.email || client.email,
          phone: details.phone || client.phone,
          country: details.country || client.country,
          type: getClientType(client.type, "Export"),
          status: "Active",
        };
      });
    } else {
      updatedClients.push({
        id: Date.now() + Math.random(),
        ...details,
        shipments: 0,
        status: "Active",
      });
    }
  });

  return updatedClients;
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function Clients() {
  const [clients, setClients] = useState(() => {
    const savedClients = loadClients();
    const exportOrders = loadExportOrders();

    return syncExportClients(savedClients, exportOrders);
  });

  const [exportOrders, setExportOrders] = useState(loadExportOrders);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [viewClient, setViewClient] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // Save the central client list.
  useEffect(() => {
    localStorage.setItem("tradeflow-clients", JSON.stringify(clients));
  }, [clients]);

  // Refresh export orders and synchronize buyers.
  useEffect(() => {
    const refreshData = () => {
      const orders = loadExportOrders();
      setExportOrders(orders);

      setClients((previous) =>
        syncExportClients(previous, orders)
      );
    };

    window.addEventListener("storage", refreshData);

    return () => {
      window.removeEventListener("storage", refreshData);
    };
  }, []);

  const getClientHistory = (client) => {
    const clientOrders = exportOrders.filter((order) => {
      const buyer =
        order.buyer ||
        order.buyerName ||
        order.company ||
        order.clientName ||
        "";

      return normalize(buyer) === normalize(client.company);
    });

    const sortedOrders = [...clientOrders].sort(
      (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
    );

    return {
      totalOrders: clientOrders.length,
      lastOrderDate:
        sortedOrders.length > 0
          ? formatDate(sortedOrders[0].date)
          : "—",
    };
  };

  const filteredClients = useMemo(() => {
    return clients.filter((client) => {
      const matchesSearch = [
        client.company,
        client.contact,
        client.email,
        client.country,
      ].some((value) =>
        normalize(value).includes(normalize(search))
      );

      const matchesFilter =
        filter === "All" || client.type === filter;

      return matchesSearch && matchesFilter;
    });
  }, [clients, search, filter]);

  const exportCount = clients.filter(
    (client) =>
      client.type === "Export" || client.type === "Both"
  ).length;

  const importCount = clients.filter(
    (client) =>
      client.type === "Import" || client.type === "Both"
  ).length;

  const openAddForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  };

  const openEditForm = (client) => {
    setForm({
      company: client.company || "",
      contact: client.contact || "",
      email: client.email || "",
      phone: client.phone || "",
      country: client.country || "",
      type: client.type || "Export",
    });

    setEditingId(client.id);
    setShowForm(true);
    setViewClient(null);
  };

  // Add or update without creating duplicate clients.
  const handleSubmit = (e) => {
    e.preventDefault();

    const company = normalize(form.company);
    const email = normalize(form.email);

    const duplicate = clients.find(
      (client) =>
        client.id !== editingId &&
        (
          normalize(client.company) === company ||
          (email && normalize(client.email) === email)
        )
    );

    if (duplicate) {
      alert(
        "This client already exists. Please edit the existing client instead."
      );
      return;
    }

    if (editingId !== null) {
      setClients((previous) =>
        previous.map((client) =>
          client.id === editingId
            ? { ...client, ...form }
            : client
        )
      );
    } else {
      const newClient = {
        id: Date.now(),
        ...form,
        shipments: 0,
        status: "Active",
      };

      setClients((previous) => [newClient, ...previous]);
    }

    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);
  };

  const deleteClient = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this client?"
    );

    if (confirmed) {
      setClients((previous) =>
        previous.filter((client) => client.id !== id)
      );
      setViewClient(null);
    }
  };

  return (
    <div className="clients-page">
      <div className="clients-heading">
        <div>
          <div className="clients-breadcrumb">
            Dashboard / Clients
          </div>

          <h1>Clients</h1>

          <p>
            Manage your export and import clients in one place.
          </p>
        </div>

        <button
          className="clients-primary-btn"
          onClick={openAddForm}
        >
          <span>＋</span> Add New Client
        </button>
      </div>

      {/* Summary Cards */}
      <div className="clients-stats">
        <div className="clients-stat-card">
          <div className="clients-stat-icon">♙</div>
          <p>Total Clients</p>
          <h2>{clients.length}</h2>
          <span>All registered clients</span>
        </div>

        <div className="clients-stat-card">
          <div className="clients-stat-icon">↗</div>
          <p>Export Clients</p>
          <h2>{exportCount}</h2>
          <span>Clients involved in exports</span>
        </div>

        <div className="clients-stat-card">
          <div className="clients-stat-icon">↙</div>
          <p>Import Clients</p>
          <h2>{importCount}</h2>
          <span>Clients involved in imports</span>
        </div>
      </div>

      {/* Client Table */}
      <div className="clients-table-panel">
        <div className="clients-table-header">
          <div>
            <h2>All Clients</h2>
            <p>View and manage your business relationships.</p>
          </div>

          <span className="clients-total">
            {filteredClients.length} Clients
          </span>
        </div>

        <div className="clients-toolbar">
          <div className="clients-search">
            <span>⌕</span>

            <input
              type="text"
              placeholder="Search company, contact or country..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="clients-filter"
          >
            <option value="All">All Clients</option>
            <option value="Export">Export</option>
            <option value="Import">Import</option>
            <option value="Both">Both</option>
          </select>
        </div>

        <div className="clients-table-scroll">
          <table className="clients-table">
            <thead>
              <tr>
                <th>COMPANY NAME</th>
                <th>CONTACT PERSON</th>
                <th>EMAIL ADDRESS</th>
                <th>COUNTRY</th>
                <th>CLIENT TYPE</th>
                <th>TOTAL ORDERS</th>
                <th>TOTAL SHIPMENTS</th>
                <th>LAST ORDER DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredClients.map((client) => {
                const history = getClientHistory(client);

                return (
                  <tr key={client.id}>
                    <td>
                      <strong className="clients-company">
                        {client.company}
                      </strong>
                    </td>

                    <td>{client.contact}</td>
                    <td>{client.email}</td>
                    <td>{client.country}</td>

                    <td>
                      <span
                        className={`clients-type clients-type-${(
                          client.type || "export"
                        ).toLowerCase()}`}
                      >
                        {client.type}
                      </span>
                    </td>

                    <td>{history.totalOrders}</td>
                    <td>{client.shipments || 0}</td>
                    <td>{history.lastOrderDate}</td>

                    <td>
                      <span
                        className={`clients-status clients-status-${(
                          client.status || "active"
                        ).toLowerCase()}`}
                      >
                        {client.status}
                      </span>
                    </td>

                    <td>
                      <div className="clients-actions">
                        <button
                          title="View"
                          onClick={() => setViewClient(client)}
                        >
                          View
                        </button>

                        <button
                          title="Edit"
                          onClick={() => openEditForm(client)}
                        >
                          Edit
                        </button>

                        <button
                          title="Delete"
                          className="clients-delete"
                          onClick={() => deleteClient(client.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan="10" className="clients-empty">
                    No clients found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Client Modal */}
      {showForm && (
        <div
          className="clients-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <div className="clients-modal">
            <div className="clients-modal-header">
              <div>
                <h2>
                  {editingId !== null
                    ? "Edit Client"
                    : "Add New Client"}
                </h2>

                <p>Enter the client company information below.</p>
              </div>

              <button onClick={() => setShowForm(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="clients-form-grid">
                <label>
                  Company Name *
                  <input
                    required
                    value={form.company}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        company: e.target.value,
                      })
                    }
                    placeholder="Enter company name"
                  />
                </label>

                <label>
                  Contact Person *
                  <input
                    required
                    value={form.contact}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        contact: e.target.value,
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
                    value={form.email}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        email: e.target.value,
                      })
                    }
                    placeholder="example@company.com"
                  />
                </label>

                <label>
                  Phone Number *
                  <input
                    required
                    value={form.phone}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        phone: e.target.value,
                      })
                    }
                    placeholder="Enter phone number"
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
                    placeholder="Enter country"
                  />
                </label>

                <label>
                  Client Type *
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        type: e.target.value,
                      })
                    }
                  >
                    <option value="Export">Export</option>
                    <option value="Import">Import</option>
                    <option value="Both">Both</option>
                  </select>
                </label>
              </div>

              <div className="clients-modal-footer">
                <button
                  type="button"
                  className="clients-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="clients-primary-btn"
                >
                  {editingId !== null
                    ? "Save Changes"
                    : "Add Client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Client Modal */}
      {viewClient && (
        <div
          className="clients-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setViewClient(null);
            }
          }}
        >
          <div className="clients-modal clients-view-modal">
            <div className="clients-modal-header">
              <div>
                <h2>Client Details</h2>
                <p>Complete company information.</p>
              </div>

              <button onClick={() => setViewClient(null)}>
                ×
              </button>
            </div>

            <div className="clients-details-grid">
              <div>
                <span>Company Name</span>
                <strong>{viewClient.company}</strong>
              </div>

              <div>
                <span>Contact Person</span>
                <strong>{viewClient.contact}</strong>
              </div>

              <div>
                <span>Email Address</span>
                <strong>{viewClient.email}</strong>
              </div>

              <div>
                <span>Phone Number</span>
                <strong>{viewClient.phone}</strong>
              </div>

              <div>
                <span>Country</span>
                <strong>{viewClient.country}</strong>
              </div>

              <div>
                <span>Client Type</span>
                <strong>{viewClient.type}</strong>
              </div>

              <div>
                <span>Total Orders</span>
                <strong>
                  {getClientHistory(viewClient).totalOrders}
                </strong>
              </div>

              <div>
                <span>Total Shipments</span>
                <strong>{viewClient.shipments || 0}</strong>
              </div>

              <div>
                <span>Last Order Date</span>
                <strong>
                  {getClientHistory(viewClient).lastOrderDate}
                </strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{viewClient.status}</strong>
              </div>
            </div>

            <div className="clients-modal-footer">
              <button
                className="clients-cancel-btn"
                onClick={() => setViewClient(null)}
              >
                Close
              </button>

              <button
                className="clients-primary-btn"
                onClick={() => openEditForm(viewClient)}
              >
                Edit Client
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Clients;
