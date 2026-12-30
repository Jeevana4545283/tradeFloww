import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Landmark,
  Save,
  CheckCircle2,
  Plus,
  Trash2,
  Upload,
  AlertCircle,
  RefreshCw
} from "lucide-react";

import "../Export/PaymentClosing.css";
import {
  CURRENCIES,
  todayISO,
  getImportChainRefs,
  getImportPayments,
  getImportExpectedTotal,
  getImportTotalPaid,
  isImportFullPaymentDone
} from "./importConstants";

const emptyPayment = (refs) => ({
  paymentDate: "",
  paymentType: "Remittance Advice",
  invoiceCurrency: refs.currency || "USD",
  invoiceAmount: "",
  bankExchangeRate: "",
  inrAmount: "",
  bankCharges: "0",
  bankName: refs.bankName || "",
  bankReference: "",
  billOfEntryNumber: refs.billOfEntryNumber || "",
  lcNumber: refs.lcNumber || "",
  invoiceNumber: refs.invoiceNumber || "",
  remarks: ""
});

export default function PaymentClosing({
  importItem,
  selectedImportId,
  onUpdateImport,
  onUpdateDocument,
  onPrevious,
  onFinish
}) {
  const refs = getImportChainRefs(importItem);
  const payments = getImportPayments(importItem);
  const expectedTotal = getImportExpectedTotal(importItem);
  const totalPaid = getImportTotalPaid(importItem);
  const remaining = Math.max(0, expectedTotal - totalPaid);
  const fullPaid = isImportFullPaymentDone(importItem);

  const [form, setForm] = useState(() => emptyPayment(refs));
  const [adviceFile, setAdviceFile] = useState(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  useEffect(() => {
    setForm(emptyPayment(getImportChainRefs(importItem)));
    setAdviceFile(null);
    setMessage("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedImportId]);

  const handleChange = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setMessage("");
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAdviceFile({ name: file.name, size: file.size });
    setMessage(`${file.name} attached. Save the bank advice record.`);
    setMessageType("success");
    e.target.value = "";
  };

  const persistPayments = (nextPayments) => {
    onUpdateImport?.({
      paymentDetails: {
        payments: nextPayments,
        updatedAt: new Date().toISOString()
      }
    });

    const sum = nextPayments.reduce((s, p) => s + Number(p.invoiceAmount || 0), 0);
    const done = expectedTotal > 0 ? sum + 0.01 >= expectedTotal : nextPayments.length > 0;

    onUpdateDocument?.("I26", {
      status: done ? "Confirmed" : nextPayments.length > 0 ? "Uploaded" : "Pending",
      data: { records: nextPayments }
    });
  };

  const handleAddPayment = (e) => {
    e.preventDefault();

    if (!form.paymentDate || !form.invoiceAmount || !form.bankExchangeRate || !form.inrAmount || !form.bankReference) {
      setMessage("Fill payment date, invoice amount, bank exchange rate, INR amount, and bank reference.");
      setMessageType("error");
      return;
    }

    if (form.paymentDate > todayISO()) {
      setMessage("Payment date cannot be in the future.");
      setMessageType("error");
      return;
    }

    if (Number(form.invoiceAmount) <= 0 || Number(form.inrAmount) <= 0 || Number(form.bankExchangeRate) <= 0) {
      setMessage("Amounts and exchange rate must be greater than zero.");
      setMessageType("error");
      return;
    }

    const record = {
      ...form,
      id: `IPAY-${Date.now()}`,
      bankAdvice: adviceFile || null,
      recordedAt: new Date().toISOString()
    };

    const nextPayments = [...payments, record];
    persistPayments(nextPayments);
    setForm(emptyPayment(refs));
    setAdviceFile(null);
    setMessage("Bank advice recorded successfully.");
    setMessageType("success");
  };

  const handleDelete = (id) => {
    persistPayments(payments.filter((p) => p.id !== id));
    setMessage("Bank advice record removed.");
    setMessageType("success");
  };

  return (
    <div className="payment-closing-container">
      <div className="payment-header">
        <div className="payment-header-left">
          <div>
            <div className="payment-breadcrumb">Import / Payment &amp; Closing</div>
            <h2>I26 · Bank Advices &amp; IDPMS Closing</h2>
            <p>
              Record each remittance or LC payment advice using the bank's exchange rate
              (distinct from the customs notified rate on I19).
            </p>
          </div>
        </div>
        <div className="payment-header-icon">
          <Landmark size={25} />
        </div>
      </div>

      <div className="payment-progress-card">
        <div className="payment-progress-top">
          <div>
            <h3>Supplier Payment Progress</h3>
            <p>
              Paid {refs.currency} {totalPaid.toFixed(2)} of {refs.currency} {expectedTotal.toFixed(2)}
              {remaining > 0.01 ? ` · Remaining ${refs.currency} ${remaining.toFixed(2)}` : ""}
            </p>
          </div>
          <strong>{expectedTotal > 0 ? Math.min(100, Math.round((totalPaid / expectedTotal) * 100)) : 0}%</strong>
        </div>
        <div className="payment-progress-track">
          <div
            className="payment-progress-fill"
            style={{ width: `${expectedTotal > 0 ? Math.min(100, (totalPaid / expectedTotal) * 100) : 0}%` }}
          />
        </div>
      </div>

      <div className="payment-main-panel">
        <div className="payment-list-heading">
          <div>
            <h3>Recorded Bank Advices ({payments.length})</h3>
            <p>Each payment links to Bill of Entry (IDPMS) {refs.billOfEntryNumber || "—"}.</p>
          </div>
        </div>

        {payments.length > 0 && (
          <div className="payment-table-wrap">
            <table className="payment-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Bank Rate</th>
                  <th>INR Paid</th>
                  <th>BE No.</th>
                  <th>Reference</th>
                  <th>Advice</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{p.paymentDate}</td>
                    <td>{p.paymentType}</td>
                    <td>{p.invoiceCurrency} {p.invoiceAmount}</td>
                    <td>{p.bankExchangeRate}</td>
                    <td>₹{p.inrAmount}</td>
                    <td>{p.billOfEntryNumber || "—"}</td>
                    <td>{p.bankReference}</td>
                    <td>{p.bankAdvice?.name || "—"}</td>
                    <td>
                      <button
                        type="button"
                        className="payment-delete-btn"
                        onClick={() => handleDelete(p.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="payment-divider" />

        <form onSubmit={handleAddPayment}>
          <div className="payment-form-heading">
            <div>
              <h3>Add Bank Advice (I26)</h3>
              <p>Fields autofill from Company Setup, LC (I10), Invoice (I11) &amp; Bill of Entry (I19).</p>
            </div>
            <button
              type="button"
              className="payment-secondary-btn"
              onClick={() => setForm(emptyPayment(getImportChainRefs(importItem)))}
            >
              <RefreshCw size={15} /> Autofill
            </button>
          </div>

          <div className="payment-form-grid">
            <div className="payment-form-group">
              <label>Payment Date *</label>
              <input
                type="date"
                max={todayISO()}
                value={form.paymentDate}
                onChange={(e) => handleChange("paymentDate", e.target.value)}
              />
            </div>

            <div className="payment-form-group">
              <label>Advice Type *</label>
              <select
                value={form.paymentType}
                onChange={(e) => handleChange("paymentType", e.target.value)}
              >
                <option value="Remittance Advice">Remittance Advice</option>
                <option value="LC Payment Advice">LC Payment Advice</option>
              </select>
            </div>

            <div className="payment-form-group">
              <label>Invoice Currency *</label>
              <select
                value={form.invoiceCurrency}
                onChange={(e) => handleChange("invoiceCurrency", e.target.value)}
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>{cur}</option>
                ))}
              </select>
            </div>

            <div className="payment-form-group">
              <label>Invoice Currency Amount *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.invoiceAmount}
                onChange={(e) => handleChange("invoiceAmount", e.target.value)}
              />
            </div>

            <div className="payment-form-group">
              <label>Bank Exchange Rate (INR) *</label>
              <input
                type="number"
                min="0"
                step="0.0001"
                value={form.bankExchangeRate}
                onChange={(e) => handleChange("bankExchangeRate", e.target.value)}
              />
            </div>

            <div className="payment-form-group">
              <label>Total INR Debited *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.inrAmount}
                onChange={(e) => handleChange("inrAmount", e.target.value)}
              />
            </div>

            <div className="payment-form-group">
              <label>Bank Charges (INR)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.bankCharges}
                onChange={(e) => handleChange("bankCharges", e.target.value)}
              />
            </div>

            <div className="payment-form-group">
              <label>Bank Name</label>
              <input
                value={form.bankName}
                onChange={(e) => handleChange("bankName", e.target.value)}
              />
            </div>

            <div className="payment-form-group">
              <label>Bank Reference / UTR *</label>
              <input
                value={form.bankReference}
                onChange={(e) => handleChange("bankReference", e.target.value)}
              />
            </div>

            <div className="payment-form-group">
              <label>Bill of Entry No. (IDPMS)</label>
              <input
                value={form.billOfEntryNumber}
                onChange={(e) => handleChange("billOfEntryNumber", e.target.value)}
              />
            </div>

            <div className="payment-form-group">
              <label>LC Number (I10)</label>
              <input
                value={form.lcNumber}
                onChange={(e) => handleChange("lcNumber", e.target.value)}
              />
            </div>

            <div className="payment-form-group">
              <label>Invoice Number (I11)</label>
              <input
                value={form.invoiceNumber}
                onChange={(e) => handleChange("invoiceNumber", e.target.value)}
              />
            </div>
          </div>

          <div className="payment-form-section" style={{ marginTop: 14 }}>
            <label className="payment-upload-box" style={{ cursor: "pointer" }}>
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={handleFile} hidden />
              <Upload size={20} />
              <strong>{adviceFile ? adviceFile.name : "Attach Bank Advice (PDF / JPG / PNG)"}</strong>
            </label>
          </div>

          {message && (
            <div className={`payment-alert ${messageType === "error" ? "payment-alert-error" : "payment-alert-success"}`} style={{ marginTop: 12 }}>
              {messageType === "error" ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
              <span>{message}</span>
            </div>
          )}

          <div className="payment-form-actions">
            <button type="submit" className="payment-primary-btn">
              <Plus size={16} /> <Save size={16} /> Save Bank Advice
            </button>
          </div>
        </form>
      </div>

      <div className="payment-finish-card">
        <div className="payment-finish-info">
          <div>
            <h3>{fullPaid ? "Import payment complete" : "Waiting for full supplier payment"}</h3>
            <p>
              {fullPaid
                ? "Payments match the invoice value. Import can be closed."
                : `Remaining ${refs.currency} ${remaining.toFixed(2)} before closing (IDPMS).`}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" className="payment-secondary-btn" onClick={onPrevious}>
            <ArrowLeft size={16} /> Previous
          </button>
          <button
            type="button"
            className="payment-finish-btn"
            disabled={!fullPaid}
            onClick={onFinish}
          >
            <CheckCircle2 size={17} /> Finish Import
          </button>
        </div>
      </div>
    </div>
  );
}
