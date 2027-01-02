
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  FileOutput,
  FileInput,
  Ship,
  Wallet,
  Package,
  Users,
  Shield,
  ShieldCheck,
  Settings,
  Search,
  Bell,
  ChevronDown,
  ArrowUpRight,
  Plus,
  MoreHorizontal,
  Menu,
  X,
  CircleHelp,
  ClipboardList,
  ArrowRight,
  Globe2,
  Activity,
  Building2,
  FileText,
  ChevronRight,
  Sun,
  Moon
} from "lucide-react";

import Export from "./components/Export/Export.jsx";
import Import from "./components/Import/Import.jsx";
import Clients from "./components/Clients/Clients.jsx";
const navigation = [
  
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Export", icon: FileOutput },
  { name: "Import", icon: FileInput },
  { name: "Clients", icon: Users },
  { name: "Shipments", icon: Ship },
  { name: "Finance", icon: Wallet },
  { name: "Products", icon: Package },
  { name: "Partners", icon: Users },
  { name: "Compliance", icon: ShieldCheck }
];

const exportStages = [
  { id: "setup", name: "Company Setup", icon: Building2 },
  { id: "order", name: "Orders & Contracts", icon: ClipboardList },
  { id: "preshipment", name: "Pre-Shipment", icon: FileText },
  { id: "insurance", name: "Cargo Insurance", icon: Shield },
  { id: "customs", name: "Customs Clearance", icon: ShieldCheck },
  { id: "transport", name: "Transportation", icon: Ship },
  { id: "payment", name: "Payment & Closing", icon: Wallet }
];

const importStages = [
  { id: "setup", name: "Company Setup", icon: Building2 },
  { id: "order", name: "Purchase Orders & Contracts", icon: ClipboardList },
  { id: "preshipment", name: "Pre-Shipment", icon: FileText },
  { id: "customs", name: "Customs Clearance", icon: ShieldCheck },
  { id: "transport", name: "Transportation", icon: Ship },
  { id: "payment", name: "Payment & Closing", icon: Wallet }
];

const activities = [
  {
    title: "Export shipment created",
    description: "EXP-2026-001 · Global Foods LLC",
    time: "10 minutes ago",
    type: "export"
  },
  {
    title: "Import document uploaded",
    description: "IMP-2026-004 · Commercial Invoice",
    time: "45 minutes ago",
    type: "document"
  },
  {
    title: "Payment received",
    description: "INV-2026-018 · $12,500 USD",
    time: "2 hours ago",
    type: "payment"
  },
  {
    title: "Customs clearance updated",
    description: "EXP-2026-002 · Shipping Bill",
    time: "Yesterday",
    type: "customs"
  }
];

function Dashboard({ changePage }) {
  const cards = [
    {
      label: "Total Shipments",
      value: "128",
      change: "+12.8%",
      icon: Ship
    },
    {
      label: "Export Orders",
      value: "64",
      change: "+8.2%",
      icon: FileOutput
    },
    {
      label: "Import Orders",
      value: "42",
      change: "+5.4%",
      icon: FileInput
    },
    {
      label: "Pending Documents",
      value: "18",
      change: "-3.1%",
      icon: ClipboardList
    }
  ];

  const quickActions = [
    {
      title: "Create Export",
      description: "Start a new export shipment",
      icon: FileOutput,
      page: "Export"
    },
    {
      title: "Create Import",
      description: "Register a new import order",
      icon: FileInput,
      page: "Import"
    },
    {
      title: "Track Shipments",
      description: "View shipment progress",
      icon: Ship,
      page: "Shipments"
    }
  ];

  return (
    <div className="dashboard-page">

      <div className="page-heading">
        <div>
          <p className="breadcrumb">Workspace / Overview</p>
          <h1>Dashboard</h1>
          <p className="page-subtitle">
            Welcome back! Here's what's happening with your business.
          </p>
        </div>

        <button className="outline-button">
          Last 30 days <ChevronDown size={15} />
        </button>
      </div>

      <div className="welcome-banner">
        <div className="welcome-content">
          <span className="welcome-label">TRADEFLOW OVERVIEW</span>

          <h2>Manage your global trade with confidence.</h2>

          <p>
            Monitor exports, imports, shipments and documentation
            from one place.
          </p>

          <button
            className="welcome-button"
            onClick={() => changePage("Export")}
          >
            Explore exports <ArrowRight size={15} />
          </button>
        </div>

        <div className="welcome-graphic">
          <div className="globe-circle">
            <Globe2 size={75} strokeWidth={1.1} />
          </div>
          <div className="graphic-tag tag-one">EXPORT</div>
          <div className="graphic-tag tag-two">IMPORT</div>
        </div>
      </div>

      <div className="section-heading">
        <div>
          <h2>Business Overview</h2>
          <p>Your business performance at a glance.</p>
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="stat-card" key={card.label}>
              <div className="stat-card-top">
                <div className="stat-icon">
                  <Icon size={19} />
                </div>
                <button className="icon-button">
                  <MoreHorizontal size={18} />
                </button>
              </div>

              <p className="stat-label">{card.label}</p>

              <div className="stat-value-row">
                <h3>{card.value}</h3>
                <span className="stat-change">
                  <ArrowUpRight size={13} />
                  {card.change}
                </span>
              </div>

              <p className="stat-description">
                Compared to last month
              </p>
            </div>
          );
        })}
      </div>

      <div className="dashboard-content-grid">

        <div className="panel performance-panel">
          <div className="panel-heading">
            <div>
              <h2>Shipment Performance</h2>
              <p>Monthly shipment overview</p>
            </div>

            <button className="select-button">
              This year <ChevronDown size={14} />
            </button>
          </div>

          <div className="chart-legend">
            <span><i className="legend-export" /> Exports</span>
            <span><i className="legend-import" /> Imports</span>
          </div>

          <div className="chart-area">
            <div className="chart-y-labels">
              <span>80</span>
              <span>60</span>
              <span>40</span>
              <span>20</span>
              <span>0</span>
            </div>

            <div className="chart-main">
              <div className="chart-grid-lines">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>

              <div className="chart-bars">
                {[
                  [42, 30], [55, 39], [48, 35], [68, 46],
                  [59, 43], [76, 55], [65, 48], [82, 61],
                  [72, 53], [88, 67], [78, 58], [95, 72]
                ].map((values, index) => (
                  <div className="chart-column" key={index}>
                    <div className="bar-pair">
                      <span
                        className="bar export-bar"
                        style={{ height: `${values[0]}%` }}
                      />
                      <span
                        className="bar import-bar"
                        style={{ height: `${values[1]}%` }}
                      />
                    </div>

                    <small>
                      {[
                        "Jan", "Feb", "Mar", "Apr",
                        "May", "Jun", "Jul", "Aug",
                        "Sep", "Oct", "Nov", "Dec"
                      ][index]}
                    </small>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="panel quick-actions-panel">
          <div className="panel-heading">
            <div>
              <h2>Quick Actions</h2>
              <p>Common tasks and shortcuts</p>
            </div>
          </div>

          <div className="quick-actions-list">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <button
                  className="quick-action"
                  key={action.title}
                  onClick={() => changePage(action.page)}
                >
                  <span className="quick-action-icon">
                    <Icon size={19} />
                  </span>

                  <span className="quick-action-text">
                    <strong>{action.title}</strong>
                    <small>{action.description}</small>
                  </span>

                  <ArrowRight
                    size={16}
                    className="quick-action-arrow"
                  />
                </button>
              );
            })}
          </div>
        </div>

      </div>

      <div className="dashboard-bottom-grid">

        <div className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent Activity</h2>
              <p>Latest updates across your workspace</p>
            </div>
          </div>

          <div className="activity-list">
            {activities.map((activity, index) => (
              <div className="activity-item" key={index}>
                <div className={`activity-icon activity-${activity.type}`}>
                  {activity.type === "export" && <FileOutput size={16} />}
                  {activity.type === "document" && <FileInput size={16} />}
                  {activity.type === "payment" && <Wallet size={16} />}
                  {activity.type === "customs" && <ShieldCheck size={16} />}
                </div>

                <div className="activity-text">
                  <strong>{activity.title}</strong>
                  <span>{activity.description}</span>
                </div>

                <small>{activity.time}</small>
              </div>
            ))}
          </div>
        </div>

        <div className="panel shipment-status-panel">
          <div className="panel-heading">
            <div>
              <h2>Shipment Status</h2>
              <p>Current shipment distribution</p>
            </div>
          </div>

          <div className="status-total">
            <h3>128</h3>
            <span>Total shipments</span>
          </div>

          <div className="status-progress-list">
            {[
              ["In Transit", 48, "38%", "track-teal"],
              ["Processing", 35, "27%", "track-blue"],
              ["Delivered", 32, "25%", "track-green"],
              ["Pending", 13, "10%", "track-orange"]
            ].map(([label, count, width, color]) => (
              <div className="status-progress-item" key={label}>
                <div>
                  <span>{label}</span>
                  <strong>{count}</strong>
                </div>

                <div className="status-track">
                  <span
                    className={color}
                    style={{ width }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

function PlaceholderPage({ page, changePage }) {
  const pageInfo = {
    Shipments: {
      title: "Shipment Tracking",
      description: "Monitor your import and export shipments in one place.",
      icon: Ship
    },
    Finance: {
      title: "Finance Management",
      description: "Manage invoices, payments, bank records and trade transactions.",
      icon: Wallet
    },
    Products: {
      title: "Product Management",
      description: "Maintain your product catalogue and trade information.",
      icon: Package
    },
    Partners: {
      title: "Business Partners",
      description: "Manage buyers, suppliers, shipping agents and other partners.",
      icon: Users
    },
    Compliance: {
      title: "Compliance Management",
      description: "Manage certificates, registrations and trade compliance documents.",
      icon: ShieldCheck
    },
    Settings: {
      title: "Settings",
      description: "Manage your TradeFlow workspace settings.",
      icon: Settings
    }
  };

  const info = pageInfo[page];
  const Icon = info.icon;

  return (
    <div className="placeholder-page">
      <p className="breadcrumb">Workspace / {page}</p>

      <div className="placeholder-card">
        <div className="placeholder-icon">
          <Icon size={30} />
        </div>

        <h1>{info.title}</h1>
        <p>{info.description}</p>

        <span className="coming-soon">
          MODULE IN DEVELOPMENT
        </span>

        <button
          className="primary-button"
          onClick={() => changePage("Dashboard")}
        >
          Back to Dashboard <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [exportExpanded, setExportExpanded] = useState(false);
  const [importExpanded, setImportExpanded] = useState(false);

  const [exportStage, setExportStage] = useState(null);
  const [importStage, setImportStage] = useState(null);

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("tradeflow-theme") === "dark"
        ? "dark"
        : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("tradeflow-theme", theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const changePage = (page) => {
    setActivePage(page);
    setSidebarOpen(false);

    if (page === "Export") {
      setExportStage(null);
      setExportExpanded(true);
    }

    if (page === "Import") {
      setImportStage(null);
      setImportExpanded(true);
    }
  };

  const openExportStage = (stageId) => {
    setActivePage("Export");
    setExportStage(stageId);
    setExportExpanded(true);
    setSidebarOpen(false);
  };

  const openImportStage = (stageId) => {
    setActivePage("Import");
    setImportStage(stageId);
    setImportExpanded(true);
    setSidebarOpen(false);
  };

  const activeTitle =
    activePage === "Dashboard"
      ? "Overview"
      : activePage;

  return (
    <div className="app-shell">

      {sidebarOpen && (
        <button
          className="mobile-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

        <div className="brand">
          <div className="brand-logo">
            <Activity size={23} />
          </div>

          <div className="brand-name">
            <strong>TradeFlow</strong>
            <span>GLOBAL TRADE PLATFORM</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={19} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="sidebar-nav">

          {navigation.map((item) => {
            const Icon = item.icon;

            if (item.name === "Export") {
              return (
                <div className="export-nav-group" key="Export">

                  <div className={`export-nav-main ${activePage === "Export" ? "nav-active" : ""}`}>

                    <button
                      className="export-nav-title"
                      onClick={() => changePage("Export")}
                    >
                      <FileOutput size={18} strokeWidth={1.8} />
                      <span>Export</span>
                      <span className="nav-count">E</span>
                    </button>

                    <button
                      className="export-nav-toggle"
                      onClick={() => setExportExpanded(!exportExpanded)}
                      aria-label="Toggle export submenu"
                    >
                      <ChevronDown
                        size={16}
                        className={exportExpanded ? "export-chevron-open" : ""}
                      />
                    </button>

                  </div>

                  {exportExpanded && (
                    <div className="export-submenu">

                      <button
                        className={`export-submenu-item ${activePage === "Export" && exportStage === null ? "export-submenu-active" : ""}`}
                        onClick={() => {
                          setActivePage("Export");
                          setExportStage(null);
                          setSidebarOpen(false);
                        }}
                      >
                        <LayoutDashboard size={15} />
                        <span>Export Dashboard</span>
                      </button>

                      {exportStages.map((stage) => {
                        const StageIcon = stage.icon;

                        return (
                          <button
                            key={stage.id}
                            className={`export-submenu-item ${activePage === "Export" && exportStage === stage.id ? "export-submenu-active" : ""}`}
                            onClick={() => openExportStage(stage.id)}
                          >
                            <StageIcon size={15} />
                            <span>{stage.name}</span>
                          </button>
                        );
                      })}

                    </div>
                  )}

                </div>
              );
            }

            if (item.name === "Import") {
              return (
                <div className="export-nav-group" key="Import">

                  <div className={`export-nav-main ${activePage === "Import" ? "nav-active" : ""}`}>

                    <button
                      className="export-nav-title"
                      onClick={() => changePage("Import")}
                    >
                      <FileInput size={18} strokeWidth={1.8} />
                      <span>Import</span>
                      <span className="nav-count">I</span>
                    </button>
                    
                    <button
                      className="export-nav-toggle"
                      onClick={() => setImportExpanded(!importExpanded)}
                      aria-label="Toggle import submenu"
                    >
                      <ChevronDown
                        size={16}
                        className={importExpanded ? "export-chevron-open" : ""}
                      />
                    </button>

                  </div>

                  {importExpanded && (
                    <div className="export-submenu">

                      <button
                        className={`export-submenu-item ${activePage === "Import" && importStage === null ? "export-submenu-active" : ""}`}
                        onClick={() => {
                          setActivePage("Import");
                          setImportStage(null);
                          setSidebarOpen(false);
                        }}
                      >
                        <LayoutDashboard size={15} />
                        <span>Import Dashboard</span>
                      </button>

                      {importStages.map((stage) => {
                        const StageIcon = stage.icon;

                        return (
                          <button
                            key={stage.id}
                            className={`export-submenu-item ${activePage === "Import" && importStage === stage.id ? "export-submenu-active" : ""}`}
                            onClick={() => openImportStage(stage.id)}
                          >
                            <StageIcon size={15} />
                            <span>{stage.name}</span>
                          </button>
                        );
                      })}

                    </div>
                  )}

                </div>
              );
            }

            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? "nav-active" : ""}`}
                onClick={() => changePage(item.name)}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.name}</span>
              </button>
            );
          })}

        </nav>

        <div className="sidebar-bottom">
          <div className="workspace-label">PREFERENCES</div>

          <button
            className={`nav-item ${activePage === "Settings" ? "nav-active" : ""}`}
            onClick={() => changePage("Settings")}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>

          <button className="nav-item">
            <CircleHelp size={18} />
            <span>Help & Support</span>
          </button>

          <div className="sidebar-profile">
            <div className="profile-avatar">JS</div>

            <div className="profile-details">
              <strong>Admin User</strong>
              <span>Administrator</span>
            </div>

            <ChevronDown size={16} />
          </div>
        </div>

      </aside>

      <main className="main-area">

        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={21} />
            </button>

            <span className="topbar-title">
              {activeTitle}
            </span>
          </div>

          <div className="topbar-right">
            <div className="global-search">
              <Search size={16} />
              <input placeholder="Search anything..." />
              <kbd>Ctrl K</kbd>
            </div>

            <button
              type="button"
              className="theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              <span>{theme === "dark" ? "Light" : "Dark"}</span>
            </button>

            <button className="topbar-icon" aria-label="Notifications">
              <Bell size={19} />
              <i />
            </button>

            <div className="topbar-user">
              <div className="profile-avatar">JS</div>

              <div>
                <strong>Admin User</strong>
                <span>Admin</span>
              </div>

              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        <div className="page-container">

          {activePage === "Dashboard" ? (
            <Dashboard changePage={changePage} />

          ) : activePage === "Export" ? (
            <Export
              initialStage={exportStage}
              onStageChange={setExportStage}
            />

          ) : activePage === "Import" ? (
            <Import initialStage={importStage} />
            
          ) : activePage === "Clients" ? (
            <Clients />

          ) : (
            <PlaceholderPage
              page={activePage}
              changePage={changePage}
            />
          )}

        </div>

        <footer className="app-footer">
          <span>© 2026 TradeFlow. All rights reserved.</span>
          <span>Global Trade Management Platform</span>
        </footer>

      </main>
    </div>
  );
}
