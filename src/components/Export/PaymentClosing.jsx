
import React, { useEffect, useState } from "react";

import {
  ArrowLeft,
  FileText,
  Save,
  CheckCircle2,
  Receipt,
  Landmark,
  Upload,
  Building2,
  ShieldCheck,
  AlertCircle,
  X,
  Plus,
  Trash2,
  Printer,
  CreditCard
} from "lucide-react";

import "./PaymentClosing.css";
import {
  COMPANY_STORAGE_KEY,
  CURRENCIES,
  todayISO,
  addDaysToISO,
  mapPaymentTypeForBill,
  isBillOfExchangeRequired,
  getCreditDays,
  getExpectedOrderTotal,
  getExpectedCurrency,
  getDocumentData as getData
} from "./exportConstants";

const COMPANY_KEY = COMPANY_STORAGE_KEY;

const initialBill = {
  billNumber: "",
  billDate: "",
  exporterName: "",
  exporterAddress: "",
  exporterIEC: "",
  buyerName: "",
  buyerAddress: "",
  bankName: "",
  invoiceNumber: "",
  billAmount: "",
  currency: "USD",
  paymentType: "",
  dueDate: "",
  acceptanceStatus: "Pending",
  remarks: ""
};

const initialPayment = {
  paymentDate: "",
  invoiceCurrency: "USD",
  invoiceAmount: "",
  inrAmount: "",
  exchangeRate: "",
  bankCharges: "0",
  bankName: "",
  bankReference: "",
  remarks: ""
};

const initialEbrc = {
  ebrcNumber: "",
  certificateDate: "",
  bankName: "",
  shippingBillNumber: "",
  realisedAmount: "",
  currency: "USD",
  realisationDate: "",
  remarks: ""
};

const today = todayISO;

const isFutureDate = (value) => {
  return Boolean(value && value > today());
};

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN");
};

const makeId = (prefix = "REC") =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const readCompany = () => {
  try {
    return JSON.parse(localStorage.getItem(COMPANY_KEY) || "{}");
  } catch {
    return {};
  }
};

const isBillRequired = (shipment) => isBillOfExchangeRequired(shipment);

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () =>
      reject(new Error("Unable to read the selected file."));

    reader.readAsDataURL(file);
  });

const validateFile = (file, documentName) => {
  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png"
  ];

  if (!allowedTypes.includes(file.type)) {
    return `${documentName} must be a PDF, JPG, or PNG file.`;
  }

  if (file.size > 2 * 1024 * 1024) {
    return "Please select a file smaller than 2 MB.";
  }

  return "";
};

export default function PaymentClosing({
  shipment,
  shipmentId,
  canFinish = true,
  onUpdateShipment,
  onUpdateDocument,
  onBack,
  onPrevious,
  onFinish
}) {
  const [activeTab, setActiveTab] = useState("payments");

  const [billData, setBillData] = useState(initialBill);
  const [billStatus, setBillStatus] = useState("Pending");

  const [payments, setPayments] = useState([]);
  const [ebrcRecords, setEbrcRecords] = useState([]);

  const [activePaymentId, setActivePaymentId] = useState("");

  const [paymentForm, setPaymentForm] = useState(initialPayment);
  const [ebrcForm, setEbrcForm] = useState(initialEbrc);

  const [bankAdvice, setBankAdvice] = useState(null);
  const [ebrcFile, setEbrcFile] = useState(null);

  const [removeBankAdvice, setRemoveBankAdvice] = useState(false);
  const [removeEbrcFile, setRemoveEbrcFile] = useState(false);

  const [savedMessage, setSavedMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const billRequired = isBillRequired(shipment);

  // Load saved shipment information
  useEffect(() => {
    if (!shipment) return;

    const company = {
      ...readCompany(),
      ...(shipment.companyDetails || {})
    };

    const savedBill = getData(shipment.documents?.E20);

    const savedPayments =
      shipment.paymentDetails?.payments ||
      shipment.paymentDetails?.records ||
      [];

    const savedEbrcs =
      getData(shipment.documents?.E21).records || [];

    const exporterAddress =
      company.address ||
      [
        company.addressLine1,
        company.addressLine2,
        company.city,
        company.state,
        company.pinCode
      ]
        .filter(Boolean)
        .join(", ");

    const invoice = getData(shipment.documents?.E10);
    const po = getData(shipment.documents?.E06);
    const expectedCurrency = getExpectedCurrency(shipment);
    const expectedAmount = getExpectedOrderTotal(shipment);
    const creditDays = getCreditDays(shipment);
    const defaultBillDate = savedBill.billDate || today();
    const defaultDueDate =
      savedBill.dueDate ||
      (creditDays ? addDaysToISO(defaultBillDate, creditDays) : "");

    setBillData({
      ...initialBill,
      billDate: defaultBillDate,
      exporterName: company.companyName || company.name || "",
      exporterAddress,
      exporterIEC: company.iecNumber || company.iec || "",
      buyerName:
        shipment.buyerName ||
        shipment.buyer ||
        shipment.companyName ||
        shipment.clientName ||
        "",
      buyerAddress:
        invoice.buyerAddress ||
        po.buyerAddress ||
        shipment.buyerAddress ||
        "",
      bankName: company.bankName || "",
      invoiceNumber: invoice.invoiceNumber || "",
      billAmount: expectedAmount > 0 ? String(expectedAmount) : "",
      currency: expectedCurrency,
      paymentType: mapPaymentTypeForBill(shipment),
      dueDate: defaultDueDate,
      ...savedBill
    });

    setBillStatus(shipment.documents?.E20?.status || "Pending");

    setPayments(
      Array.isArray(savedPayments) ? savedPayments : []
    );

    setEbrcRecords(
      Array.isArray(savedEbrcs) ? savedEbrcs : []
    );

    setActivePaymentId("");
    setPaymentForm({
      ...initialPayment,
      invoiceCurrency: expectedCurrency
    });
    setEbrcForm({
      ...initialEbrc,
      currency: expectedCurrency
    });

    setBankAdvice(null);
    setEbrcFile(null);

    setRemoveBankAdvice(false);
    setRemoveEbrcFile(false);

    setActiveTab("payments");
    setErrorMessage("");
    setSavedMessage("");
  }, [shipment?.id, shipmentId]);

  const activePayment = payments.find(
    (payment) => payment.id === activePaymentId
  );

  const activeEbrc = ebrcRecords.find(
    (record) => record.paymentId === activePaymentId
  );

  const expectedOrderTotal = getExpectedOrderTotal(shipment);
  const expectedCurrency = getExpectedCurrency(shipment);
  const totalPaidAmount = payments.reduce(
    (sum, payment) => sum + Number(payment.invoiceAmount || 0),
    0
  );
  const remainingAmount = Math.max(0, expectedOrderTotal - totalPaidAmount);
  const fullPaymentReceived =
    expectedOrderTotal > 0
      ? totalPaidAmount + 0.01 >= expectedOrderTotal
      : payments.length > 0;

  const confirmedEbrcCount = ebrcRecords.filter(
    (record) => record.status === "Confirmed"
  ).length;

  const allPaymentsHaveEbrc =
    payments.length > 0 &&
    payments.every((payment) =>
      ebrcRecords.some(
        (record) =>
          record.paymentId === payment.id &&
          record.status === "Confirmed"
      )
    );

  const billComplete =
    !billRequired ||
    ["Generated", "Confirmed"].includes(billStatus);

  const paymentComplete =
    fullPaymentReceived && allPaymentsHaveEbrc;

  const allRequiredCompleted =
    billComplete && paymentComplete;

  const completedCount =
    (billRequired && billComplete ? 1 : 0) +
    (fullPaymentReceived ? 1 : 0) +
    (paymentComplete ? 1 : 0);

  const requiredCount = (billRequired ? 1 : 0) + 2;

  const progress = Math.round(
    (completedCount / requiredCount) * 100
  );

  const showMessage = (message) => {
    setSavedMessage(message);
    setErrorMessage("");
  };

  const showError = (message) => {
    setErrorMessage(message);
    setSavedMessage("");
  };

  // Save payment records in shipment
  const persistPayments = (nextPayments) => {
    setPayments(nextPayments);

    if (typeof onUpdateShipment === "function") {
      onUpdateShipment({
        paymentDetails: {
          payments: nextPayments,
          totalPayments: nextPayments.length,
          updatedAt: new Date().toISOString()
        }
      });
    }
  };

  // Save payment-wise e-BRC records
  const persistEbrcs = (
    nextRecords,
    paymentList = payments
  ) => {
    setEbrcRecords(nextRecords);

    const paidSum = paymentList.reduce(
      (sum, payment) => sum + Number(payment.invoiceAmount || 0),
      0
    );
    const fullPaid =
      expectedOrderTotal > 0
        ? paidSum + 0.01 >= expectedOrderTotal
        : paymentList.length > 0;

    const allConfirmed =
      fullPaid &&
      paymentList.length > 0 &&
      paymentList.every((payment) =>
        nextRecords.some(
          (record) =>
            record.paymentId === payment.id &&
            record.status === "Confirmed"
        )
      );

    const payload = {
      status: allConfirmed
        ? "Confirmed"
        : nextRecords.length > 0
          ? "Uploaded"
          : "Pending",
      type: "received",
      data: {
        records: nextRecords
      },
      reviewData: {
        records: nextRecords
      },
      updatedAt: new Date().toISOString()
    };

    if (typeof onUpdateDocument === "function") {
      onUpdateDocument("E21", payload);
    }
  };

  // Bill of Exchange
  const handleBillChange = (field, value) => {
    setBillData((previous) => ({
      ...previous,
      [field]: value
    }));

    setSavedMessage("");
    setErrorMessage("");
  };

  const validateBill = () => {
    const requiredFields = [
      ["billNumber", "Bill number"],
      ["billDate", "Bill date"],
      ["exporterName", "Exporter name"],
      ["invoiceNumber", "Invoice number"],
      ["buyerName", "Buyer name"],
      ["bankName", "Bank name"],
      ["billAmount", "Bill amount"],
      ["currency", "Currency"],
      ["paymentType", "Payment type"],
      ["dueDate", "Due date"]
    ];

    for (const [field, label] of requiredFields) {
      if (!String(billData[field] || "").trim()) {
        return `${label} is required.`;
      }
    }

    if (Number(billData.billAmount) <= 0) {
      return "Bill amount must be greater than zero.";
    }

    if (isFutureDate(billData.billDate)) {
      return "Bill date cannot be in the future.";
    }

    if (
      billData.dueDate &&
      billData.billDate &&
      billData.dueDate < billData.billDate
    ) {
      return "Due date cannot be earlier than the bill date.";
    }

    // Due date can be in the future.
    return "";
  };

  const handleGenerateBill = () => {
    const error = validateBill();

    if (error) {
      showError(error);
      return;
    }

    const payload = {
      status: "Generated",
      type: "created",
      data: { ...billData },
      formData: { ...billData },
      generatedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (typeof onUpdateDocument === "function") {
      onUpdateDocument("E20", payload);
    }

    setBillStatus("Generated");

    showMessage(
      "Bill of Exchange details saved. Use Print to save it as PDF."
    );
  };

  const handlePrintBill = () => {
    const error = validateBill();

    if (error) {
      showError(error);
      return;
    }

    if (billStatus !== "Generated") {
      showError("Generate the Bill of Exchange before printing.");
      return;
    }

    window.print();
  };

  // Payment form
  const handlePaymentChange = (field, value) => {
    setPaymentForm((previous) => ({
      ...previous,
      [field]: value
    }));

    setSavedMessage("");
    setErrorMessage("");
  };

  const validatePayment = () => {
    const requiredFields = [
      ["paymentDate", "Payment date"],
      ["invoiceCurrency", "Invoice currency"],
      ["invoiceAmount", "Invoice currency amount"],
      ["inrAmount", "INR amount"],
      ["exchangeRate", "Exchange rate"],
      ["bankName", "Bank name"],
      ["bankReference", "Bank payment reference"]
    ];

    for (const [field, label] of requiredFields) {
      if (!String(paymentForm[field] || "").trim()) {
        return `${label} is required.`;
      }
    }

    if (isFutureDate(paymentForm.paymentDate)) {
      return "Payment date cannot be in the future.";
    }

    if (Number(paymentForm.invoiceAmount) <= 0) {
      return "Invoice currency amount must be greater than zero.";
    }

    if (Number(paymentForm.inrAmount) <= 0) {
      return "INR amount must be greater than zero.";
    }

    if (Number(paymentForm.exchangeRate) <= 0) {
      return "Exchange rate must be greater than zero.";
    }

    if (Number(paymentForm.bankCharges || 0) < 0) {
      return "Bank charges cannot be negative.";
    }

    return "";
  };

  const handleBankAdvice = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const fileError = validateFile(file, "Bank Payment Advice");

    if (fileError) {
      showError(fileError);
      event.target.value = "";
      return;
    }

    try {
      const fileData = await readFileAsDataUrl(file);

      setBankAdvice({
        name: file.name,
        size: file.size,
        type: file.type,
        fileData,
        uploadedAt: new Date().toISOString()
      });

      setRemoveBankAdvice(false);

      showMessage(
        "Bank Payment Advice attached. Save the payment record."
      );
    } catch {
      showError("Unable to read the selected file.");
    }

    event.target.value = "";
  };

  const handleSavePayment = () => {
    const error = validatePayment();

    if (error) {
      showError(error);
      return;
    }

    setSaving(true);

    const paymentId = activePaymentId || makeId("PAY");

    const existingPayment = payments.find(
      (payment) => payment.id === paymentId
    );

    const payment = {
      ...paymentForm,
      id: paymentId,
      bankCharges: paymentForm.bankCharges || "0",
      bankAdvice: removeBankAdvice
        ? null
        : bankAdvice || existingPayment?.bankAdvice || null,
      status: "Recorded",
      recordedAt:
        existingPayment?.recordedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const exists = payments.some(
      (item) => item.id === paymentId
    );

    const nextPayments = exists
      ? payments.map((item) =>
          item.id === paymentId ? payment : item
        )
      : [...payments, payment];

    persistPayments(nextPayments);
    persistEbrcs(ebrcRecords, nextPayments);

    setActivePaymentId(paymentId);
    setBankAdvice(payment.bankAdvice);
    setRemoveBankAdvice(false);
    setSaving(false);

    showMessage(
      "Payment record saved successfully. You can now add its e-BRC."
    );
  };

  const handleNewPayment = () => {
    setActivePaymentId("");
    setPaymentForm({
      ...initialPayment,
      invoiceCurrency: expectedCurrency
    });
    setBankAdvice(null);
    setRemoveBankAdvice(false);

    setActiveTab("payments");
    setErrorMessage("");
    setSavedMessage("");
  };

  const handleEditPayment = (payment) => {
    setActivePaymentId(payment.id);

    setPaymentForm({
      ...initialPayment,
      ...payment
    });

    setBankAdvice(payment.bankAdvice || null);
    setRemoveBankAdvice(false);

    setActiveTab("payments");
    setErrorMessage("");
    setSavedMessage("");
  };

  const handleDeletePayment = (paymentId) => {
    const nextPayments = payments.filter(
      (payment) => payment.id !== paymentId
    );

    const nextEbrcs = ebrcRecords.filter(
      (record) => record.paymentId !== paymentId
    );

    persistPayments(nextPayments);
    persistEbrcs(nextEbrcs, nextPayments);

    if (activePaymentId === paymentId) {
      handleNewPayment();
    }

    showMessage(
      "Payment record and its linked e-BRC record removed."
    );
  };

  // e-BRC
  const handleEbrcChange = (field, value) => {
    setEbrcForm((previous) => ({
      ...previous,
      [field]: value
    }));

    setSavedMessage("");
    setErrorMessage("");
  };

  const validateEbrc = () => {
    if (!activePayment) {
      return "Select a saved payment record before adding an e-BRC.";
    }

    const requiredFields = [
      ["ebrcNumber", "e-BRC number"],
      ["certificateDate", "Certificate date"],
      ["bankName", "Bank name"],
      ["shippingBillNumber", "Shipping Bill number"],
      ["realisedAmount", "Realised amount"],
      ["currency", "Currency"],
      ["realisationDate", "Realisation date"]
    ];

    for (const [field, label] of requiredFields) {
      if (!String(ebrcForm[field] || "").trim()) {
        return `${label} is required.`;
      }
    }

    if (Number(ebrcForm.realisedAmount) <= 0) {
      return "Realised amount must be greater than zero.";
    }

    if (
      ebrcForm.currency &&
      activePayment.invoiceCurrency &&
      ebrcForm.currency !== activePayment.invoiceCurrency
    ) {
      return `e-BRC currency (${ebrcForm.currency}) must match the linked payment currency (${activePayment.invoiceCurrency}).`;
    }

    if (
      Number(ebrcForm.realisedAmount) >
      Number(activePayment.invoiceAmount || 0) + 0.01
    ) {
      return "e-BRC realised amount cannot exceed the linked payment amount.";
    }

    if (
      isFutureDate(ebrcForm.certificateDate) ||
      isFutureDate(ebrcForm.realisationDate)
    ) {
      return "e-BRC dates cannot be in the future.";
    }

    if (
      ebrcForm.certificateDate &&
      ebrcForm.realisationDate &&
      ebrcForm.certificateDate < ebrcForm.realisationDate
    ) {
      return "e-BRC certificate date cannot be earlier than the realisation date.";
    }

    return "";
  };

  const handleEbrcFile = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const fileError = validateFile(file, "e-BRC");

    if (fileError) {
      showError(fileError);
      event.target.value = "";
      return;
    }

    try {
      const fileData = await readFileAsDataUrl(file);

      setEbrcFile({
        name: file.name,
        size: file.size,
        type: file.type,
        fileData,
        uploadedAt: new Date().toISOString()
      });

      setRemoveEbrcFile(false);

      showMessage(
        "e-BRC file attached. Save and confirm after verification."
      );
    } catch {
      showError("Unable to read the selected file.");
    }

    event.target.value = "";
  };

  const handleSaveEbrc = (confirm = false) => {
    const error = validateEbrc();

    if (error) {
      showError(error);
      return;
    }

    const attachment = removeEbrcFile
      ? null
      : ebrcFile || activeEbrc?.attachment || null;

    if (!attachment) {
      showError("Attach the actual e-BRC document before saving.");
      return;
    }

    const record = {
      id: activeEbrc?.id || makeId("EBRC"),
      paymentId: activePayment.id,
      paymentDate: activePayment.paymentDate,
      ...ebrcForm,
      attachment,
      status: confirm ? "Confirmed" : "Uploaded",
      uploadedAt:
        activeEbrc?.uploadedAt || new Date().toISOString(),
      confirmedAt: confirm
        ? new Date().toISOString()
        : null
    };

    const exists = ebrcRecords.some(
      (item) => item.paymentId === activePayment.id
    );

    const nextRecords = exists
      ? ebrcRecords.map((item) =>
          item.paymentId === activePayment.id ? record : item
        )
      : [...ebrcRecords, record];

    persistEbrcs(nextRecords);

    setEbrcFile(attachment);
    setRemoveEbrcFile(false);

    showMessage(
      confirm
        ? "e-BRC confirmed for this payment."
        : "e-BRC details saved. Verify and confirm the record."
    );
  };

  const openEbrcForPayment = (payment) => {
    setActivePaymentId(payment.id);

    const record = ebrcRecords.find(
      (item) => item.paymentId === payment.id
    );
    const shippingBill = getData(shipment?.documents?.E17);

    setEbrcForm({
      ...initialEbrc,
      bankName: payment.bankName || "",
      shippingBillNumber: shippingBill.shippingBillNumber || "",
      realisedAmount: payment.invoiceAmount || "",
      currency: payment.invoiceCurrency || expectedCurrency,
      realisationDate: payment.paymentDate || "",
      ...(record || {})
    });

    setEbrcFile(record?.attachment || null);
    setRemoveEbrcFile(false);

    setActiveTab("ebrc");
    setErrorMessage("");
    setSavedMessage("");
  };

  // Finish export
  const handleFinish = () => {
    if (!fullPaymentReceived) {
      showError(
        `Full payment is required before closing this export. Received ${expectedCurrency} ${totalPaidAmount.toFixed(2)} of ${expectedCurrency} ${expectedOrderTotal.toFixed(2)} (remaining ${expectedCurrency} ${remainingAmount.toFixed(2)}).`
      );
      return;
    }

    if (!allRequiredCompleted) {
      showError(
        "Record full payment and confirm an e-BRC for every payment. Generate the required Bill of Exchange as well."
      );
      return;
    }

    if (!canFinish) {
      showError(
        "Please complete all previous export stages before finishing."
      );
      return;
    }

    if (typeof onFinish === "function") {
      onFinish();
    }
  };

  const handleBack = () => {
    if (typeof onBack === "function") {
      onBack();
    } else if (typeof onPrevious === "function") {
      onPrevious();
    }
  };

  // Reusable form field
  const renderField = (
    label,
    value,
    onChange,
    options = {}
  ) => {
    const {
      type = "text",
      required = false,
      placeholder = "",
      choices = [],
      min,
      step,
      maxDate = false
    } = options;

    return (
      <div className="payment-form-group" key={label}>
        <label>
          {label}
          {required && (
            <span className="payment-required">*</span>
          )}
        </label>

        {type === "select" ? (
          <select
            value={value || ""}
            onChange={(event) => onChange(event.target.value)}
          >
            <option value="">Select {label}</option>

            {choices.map((choice) => (
              <option
                key={choice.value}
                value={choice.value}
              >
                {choice.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            value={value ?? ""}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            min={min}
            step={step}
            max={type === "date" && maxDate ? today() : undefined}
          />
        )}
      </div>
    );
  };

  // Bill of Exchange form
  const renderBill = () => (
    <>
      <div className="payment-form-heading">
        <div>
          <h3>Bill of Exchange</h3>
          <p>
            Enter the bill details and generate the exporter document.
          </p>
        </div>

        <span className="payment-created-label">
          Created by Exporter
        </span>
      </div>

      <div className="payment-form-section">
        <h4>
          <Receipt size={17} /> Bill Information
        </h4>

        <div className="payment-form-grid">
          {renderField(
            "Bill Number",
            billData.billNumber,
            (v) => handleBillChange("billNumber", v),
            { required: true }
          )}

          {renderField(
            "Bill Date",
            billData.billDate,
            (v) => handleBillChange("billDate", v),
            { type: "date", required: true, maxDate: true }
          )}

          {renderField(
            "Invoice Number",
            billData.invoiceNumber,
            (v) => handleBillChange("invoiceNumber", v),
            { required: true }
          )}

          {renderField(
            "Payment Type",
            billData.paymentType,
            (v) => handleBillChange("paymentType", v),
            {
              type: "select",
              required: true,
              choices: [
                { value: "LC", label: "Letter of Credit (LC)" },
                { value: "DP", label: "Documents against Payment (D/P)" },
                { value: "DA", label: "Documents against Acceptance (D/A)" }
              ]
            }
          )}

          {renderField(
            "Bill Amount",
            billData.billAmount,
            (v) => handleBillChange("billAmount", v),
            {
              type: "number",
              required: true,
              min: "0",
              step: "0.01"
            }
          )}

          {renderField(
            "Currency",
            billData.currency,
            (v) => handleBillChange("currency", v),
            {
              type: "select",
              required: true,
              choices: CURRENCIES.map(
                (v) => ({ value: v, label: v })
              )
            }
          )}

          {renderField(
            "Due Date",
            billData.dueDate,
            (v) => handleBillChange("dueDate", v),
            { type: "date", required: true }
          )}

          {renderField(
            "Acceptance Status",
            billData.acceptanceStatus,
            (v) => handleBillChange("acceptanceStatus", v),
            {
              type: "select",
              choices: ["Pending", "Accepted", "Rejected"].map(
                (v) => ({ value: v, label: v })
              )
            }
          )}
        </div>
      </div>

      <div className="payment-form-section">
        <h4>
          <Building2 size={17} /> Exporter & Buyer Details
        </h4>

        <div className="payment-form-grid">
          {renderField(
            "Exporter Name",
            billData.exporterName,
            (v) => handleBillChange("exporterName", v),
            { required: true }
          )}

          {renderField(
            "IEC Number",
            billData.exporterIEC,
            (v) => handleBillChange("exporterIEC", v)
          )}

          {renderField(
            "Exporter Address",
            billData.exporterAddress,
            (v) => handleBillChange("exporterAddress", v)
          )}

          {renderField(
            "Buyer Name",
            billData.buyerName,
            (v) => handleBillChange("buyerName", v),
            { required: true }
          )}

          {renderField(
            "Buyer Address",
            billData.buyerAddress,
            (v) => handleBillChange("buyerAddress", v)
          )}

          {renderField(
            "Bank Name",
            billData.bankName,
            (v) => handleBillChange("bankName", v),
            { required: true }
          )}
        </div>
      </div>

      <div className="payment-form-section">
        <h4>
          <FileText size={17} /> Remarks
        </h4>

        <textarea
          className="payment-wide-textarea"
          value={billData.remarks}
          onChange={(event) =>
            handleBillChange("remarks", event.target.value)
          }
          placeholder="Enter remarks"
          rows={3}
        />
      </div>

      <div className="payment-form-actions">
        <button
          className="payment-primary-btn"
          onClick={handleGenerateBill}
          disabled={saving}
        >
          <Save size={16} /> Generate Bill of Exchange
        </button>

        <button
          className="payment-secondary-btn"
          onClick={handlePrintBill}
        >
          <Printer size={16} /> Print / Save as PDF
        </button>
      </div>

      <div className="payment-print-document">
        <h2>BILL OF EXCHANGE</h2>

        <p>
          <strong>Bill Number:</strong> {billData.billNumber}
        </p>
        <p>
          <strong>Date:</strong> {formatDate(billData.billDate)}
        </p>
        <p>
          <strong>Exporter:</strong> {billData.exporterName}
        </p>
        <p>
          <strong>Exporter Address:</strong> {billData.exporterAddress}
        </p>
        <p>
          <strong>IEC:</strong> {billData.exporterIEC}
        </p>
        <p>
          <strong>Buyer:</strong> {billData.buyerName}
        </p>
        <p>
          <strong>Buyer Address:</strong> {billData.buyerAddress}
        </p>
        <p>
          <strong>Invoice Number:</strong> {billData.invoiceNumber}
        </p>
        <p>
          <strong>Amount:</strong> {billData.currency} {billData.billAmount}
        </p>
        <p>
          <strong>Payment Type:</strong> {billData.paymentType}
        </p>
        <p>
          <strong>Due Date:</strong> {formatDate(billData.dueDate)}
        </p>
        <p>
          <strong>Bank:</strong> {billData.bankName}
        </p>
        <p>
          <strong>Acceptance Status:</strong> {billData.acceptanceStatus}
        </p>
        <p>
          <strong>Remarks:</strong> {billData.remarks}
        </p>

        <br />

        <p>Authorised Signatory: ____________________</p>
      </div>
    </>
  );

  // Payment entry form
  const renderPaymentForm = () => (
    <>
      <div className="payment-form-heading">
        <div>
          <h3>Record Payment Received</h3>
          <p>
            Record each payment received from the buyer separately.
          </p>
        </div>

        <span className="payment-received-label">
          Payment Record
        </span>
      </div>

      <div className="payment-info-note">
        <AlertCircle size={18} />
        <p>
          Save each payment with its bank advice details. An e-BRC
          record can be added separately for every saved payment.
        </p>
      </div>

      <div className="payment-form-section">
        <h4>
          <CreditCard size={17} /> Payment Details
        </h4>

        <div className="payment-form-grid">
          {renderField(
            "Payment Date",
            paymentForm.paymentDate,
            (v) => handlePaymentChange("paymentDate", v),
            { type: "date", required: true, maxDate: true }
          )}

          {renderField(
            "Invoice Currency",
            paymentForm.invoiceCurrency,
            (v) => handlePaymentChange("invoiceCurrency", v),
            {
              type: "select",
              required: true,
              choices: CURRENCIES.map(
                (v) => ({ value: v, label: v })
              )
            }
          )}

          {renderField(
            "Invoice Currency Amount",
            paymentForm.invoiceAmount,
            (v) => handlePaymentChange("invoiceAmount", v),
            {
              type: "number",
              required: true,
              min: "0",
              step: "0.01"
            }
          )}

          {renderField(
            "Amount Received (INR)",
            paymentForm.inrAmount,
            (v) => handlePaymentChange("inrAmount", v),
            {
              type: "number",
              required: true,
              min: "0",
              step: "0.01"
            }
          )}

          {renderField(
            "Exchange Rate",
            paymentForm.exchangeRate,
            (v) => handlePaymentChange("exchangeRate", v),
            {
              type: "number",
              required: true,
              min: "0",
              step: "0.0001"
            }
          )}

          {renderField(
            "Bank Charges (INR)",
            paymentForm.bankCharges,
            (v) => handlePaymentChange("bankCharges", v),
            {
              type: "number",
              min: "0",
              step: "0.01"
            }
          )}

          {renderField(
            "Bank Name",
            paymentForm.bankName,
            (v) => handlePaymentChange("bankName", v),
            { required: true }
          )}

          {renderField(
            "Bank Payment Reference",
            paymentForm.bankReference,
            (v) => handlePaymentChange("bankReference", v),
            { required: true }
          )}
        </div>
      </div>

      <div className="payment-form-section">
        <h4>
          <Landmark size={17} /> Bank Payment Advice
        </h4>

        <p className="payment-helper-text">
          Attach the bank payment advice received for this particular payment.
        </p>

        {bankAdvice && !removeBankAdvice ? (
          <div className="payment-file-preview">
            <FileText size={20} />

            <div className="payment-file-info">
              <strong>{bankAdvice.name}</strong>
              <span>
                {bankAdvice.size
                  ? `${(bankAdvice.size / 1024).toFixed(1)} KB`
                  : "Attached"}
              </span>
            </div>

            <button
              type="button"
              className="payment-icon-btn"
              onClick={() => {
                setBankAdvice(null);
                setRemoveBankAdvice(true);
              }}
            >
              <X size={17} />
            </button>
          </div>
        ) : (
          <label className="payment-upload-box">
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleBankAdvice}
            />

            <Upload size={22} />
            <strong>Upload Bank Payment Advice</strong>
            <span>PDF, JPG or PNG · Maximum 2 MB</span>
          </label>
        )}
      </div>

      <div className="payment-form-section">
        <h4>Remarks</h4>

        <textarea
          className="payment-wide-textarea"
          rows={3}
          value={paymentForm.remarks}
          onChange={(event) =>
            handlePaymentChange("remarks", event.target.value)
          }
          placeholder="Optional payment remarks"
        />
      </div>

      <div className="payment-form-actions">
        <button
          className="payment-primary-btn"
          onClick={handleSavePayment}
          disabled={saving}
        >
          <Save size={16} /> Save Payment Record
        </button>

        <button
          className="payment-secondary-btn"
          onClick={handleNewPayment}
        >
          <Plus size={16} /> New Payment
        </button>
      </div>
    </>
  );

  // Saved payment records
  const renderPaymentsList = () => (
    <div className="payment-list-section">
      <div className="payment-list-heading">
        <div>
          <h3>Payments Received</h3>
          <p>Each payment is stored as a separate record.</p>
        </div>

        <button
          className="payment-primary-btn"
          onClick={handleNewPayment}
        >
          <Plus size={16} /> Add Payment
        </button>
      </div>

      {payments.length === 0 ? (
        <div className="payment-empty-state">
          <CreditCard size={30} />
          <strong>No payment records yet</strong>
          <p>
            Record the payment received from the buyer to continue.
          </p>
        </div>
      ) : (
        <div className="payment-table-wrap">
          <table className="payment-table">
            <thead>
              <tr>
                <th>Payment Date</th>
                <th>Invoice Amount</th>
                <th>INR Amount</th>
                <th>Bank Reference</th>
                <th>Advice</th>
                <th>e-BRC</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment) => {
                const ebrc = ebrcRecords.find(
                  (record) => record.paymentId === payment.id
                );

                return (
                  <tr key={payment.id}>
                    <td>{formatDate(payment.paymentDate)}</td>

                    <td>
                      {payment.invoiceCurrency} {payment.invoiceAmount}
                    </td>

                    <td>₹{payment.inrAmount}</td>

                    <td>{payment.bankReference}</td>

                    <td>
                      <span
                        className={`payment-mini-status ${
                          payment.bankAdvice ? "is-done" : ""
                        }`}
                      >
                        {payment.bankAdvice ? "Attached" : "Missing"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`payment-mini-status ${
                          ebrc?.status === "Confirmed" ? "is-done" : ""
                        }`}
                      >
                        {ebrc?.status || "Pending"}
                      </span>
                    </td>

                    <td>
                      <div className="payment-row-actions">
                        <button
                          onClick={() => handleEditPayment(payment)}
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => openEbrcForPayment(payment)}
                        >
                          e-BRC
                        </button>

                        <button
                          className="payment-delete-btn"
                          onClick={() =>
                            handleDeletePayment(payment.id)
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  // e-BRC form
  const renderEbrcForm = () => (
    <>
      <div className="payment-form-heading">
        <div>
          <h3>e-BRC Details</h3>
          <p>
            Record the e-BRC received for the selected payment.
          </p>
        </div>

        <span className="payment-received-label">
          Received from Bank / DGFT
        </span>
      </div>

      {!activePayment ? (
        <div className="payment-empty-state">
          <AlertCircle size={28} />

          <strong>Select a payment first</strong>

          <p>
            Save a payment record, then select it to add its e-BRC.
          </p>

          <button
            className="payment-primary-btn"
            onClick={() => setActiveTab("payments")}
          >
            Go to Payments
          </button>
        </div>
      ) : (
        <>
          <div className="payment-linked-record">
            <strong>Linked Payment</strong>

            <span>
              {formatDate(activePayment.paymentDate)} ·{" "}
              {activePayment.invoiceCurrency} {activePayment.invoiceAmount}
            </span>

            <small>
              Bank reference: {activePayment.bankReference}
            </small>
          </div>

          {activeEbrc?.status === "Confirmed" && (
            <div className="payment-info-note">
              <CheckCircle2 size={18} />

              <p>
                An e-BRC is already confirmed for this payment.
                Editing and saving again will update this payment's record.
              </p>
            </div>
          )}

          <div className="payment-form-section">
            <h4>
              <FileText size={17} /> Certificate Information
            </h4>

            <div className="payment-form-grid">
              {renderField(
                "e-BRC Number",
                ebrcForm.ebrcNumber,
                (v) => handleEbrcChange("ebrcNumber", v),
                { required: true }
              )}

              {renderField(
                "Certificate Date",
                ebrcForm.certificateDate,
                (v) => handleEbrcChange("certificateDate", v),
                { type: "date", required: true, maxDate: true }
              )}

              {renderField(
                "Bank Name",
                ebrcForm.bankName,
                (v) => handleEbrcChange("bankName", v),
                { required: true }
              )}

              {renderField(
                "Shipping Bill Number",
                ebrcForm.shippingBillNumber,
                (v) => handleEbrcChange("shippingBillNumber", v),
                { required: true }
              )}

              {renderField(
                "Realised Amount",
                ebrcForm.realisedAmount,
                (v) => handleEbrcChange("realisedAmount", v),
                {
                  type: "number",
                  required: true,
                  min: "0",
                  step: "0.01"
                }
              )}

              {renderField(
                "Currency",
                ebrcForm.currency,
                (v) => handleEbrcChange("currency", v),
                {
                  type: "select",
                  required: true,
                  choices: ["USD", "INR", "EUR", "GBP", "AED", "JPY"].map(
                    (v) => ({ value: v, label: v })
                  )
                }
              )}

              {renderField(
                "Realisation Date",
                ebrcForm.realisationDate,
                (v) => handleEbrcChange("realisationDate", v),
                { type: "date", required: true, maxDate: true }
              )}
            </div>
          </div>

          <div className="payment-form-section">
            <h4>e-BRC File</h4>

            {ebrcFile && !removeEbrcFile ? (
              <div className="payment-file-preview">
                <FileText size={20} />

                <div className="payment-file-info">
                  <strong>{ebrcFile.name}</strong>

                  <span>
                    {ebrcFile.size
                      ? `${(ebrcFile.size / 1024).toFixed(1)} KB`
                      : "Attached"}
                  </span>
                </div>

                <button
                  type="button"
                  className="payment-icon-btn"
                  onClick={() => {
                    setEbrcFile(null);
                    setRemoveEbrcFile(true);
                  }}
                >
                  <X size={17} />
                </button>
              </div>
            ) : (
              <label className="payment-upload-box">
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleEbrcFile}
                />

                <Upload size={22} />
                <strong>Upload actual e-BRC document</strong>
                <span>PDF, JPG or PNG · Maximum 2 MB</span>
              </label>
            )}
          </div>

          <div className="payment-form-section">
            <h4>Remarks</h4>

            <textarea
              className="payment-wide-textarea"
              rows={3}
              value={ebrcForm.remarks}
              onChange={(event) =>
                handleEbrcChange("remarks", event.target.value)
              }
              placeholder="Optional remarks"
            />
          </div>

          <div className="payment-form-actions">
            <button
              className="payment-secondary-btn"
              onClick={() => handleSaveEbrc(false)}
            >
              <Save size={16} /> Save e-BRC Review
            </button>

            <button
              className="payment-primary-btn"
              onClick={() => handleSaveEbrc(true)}
            >
              <ShieldCheck size={16} /> Confirm e-BRC
            </button>
          </div>
        </>
      )}
    </>
  );

  // Section status
  const statusOf = (id) => {
    if (id === "E20") {
      return billStatus;
    }

    if (id === "PAYMENTS") {
      if (fullPaymentReceived) return "Received in Full";
      if (payments.length > 0) return "Partial";
      return "Pending";
    }

    if (id === "E21") {
      if (fullPaymentReceived && allPaymentsHaveEbrc) {
        return "Confirmed";
      }

      if (ebrcRecords.length > 0) {
        return "Uploaded";
      }

      return "Pending";
    }

    return "Pending";
  };

  const getStatusClass = (status) => {
    if (
      ["Generated", "Confirmed", "Recorded", "Received in Full"].includes(status)
    ) {
      return "is-done";
    }

    if (status === "Uploaded" || status === "Partial") {
      return "is-uploaded";
    }

    return "is-pending";
  };

  const tabs = [
    ...(billRequired
      ? [
          {
            id: "bill",
            label: "Bill of Exchange",
            code: "E20",
            status: statusOf("E20")
          }
        ]
      : []),

    {
      id: "payments",
      label: "Payment Records",
      code: "Payments",
      status: statusOf("PAYMENTS")
    },

    {
      id: "ebrc",
      label: "e-BRC Records",
      code: "E21",
      status: statusOf("E21")
    }
  ];

  return (
    <div className="payment-closing-container">

      {/* Header */}
      <div className="payment-header">
        <div className="payment-header-left">
          <button
            className="payment-back-btn"
            onClick={handleBack}
          >
            <ArrowLeft size={18} /> Back
          </button>

          <div>
            <div className="payment-breadcrumb">
              Export <span>/</span> Payment & Closing
            </div>

            <h2>Payment & Closing</h2>

            <p>
              Record payments, manage bank advice and confirm e-BRC records.
            </p>
          </div>
        </div>

        <div className="payment-header-icon">
          <Landmark size={25} />
        </div>
      </div>

      {/* Shipment Summary */}
      <div className="payment-shipment-summary">
        <div className="payment-summary-left">
          <div className="payment-summary-icon">
            <Building2 size={20} />
          </div>

          <div>
            <span>Current Shipment</span>

            <strong>
              {shipment?.buyerName ||
                shipment?.buyer ||
                shipment?.companyName ||
                shipment?.clientName ||
                "Selected Export Shipment"}
            </strong>

            <small>
              Shipment ID: {shipment?.id || shipmentId || "—"}
            </small>
          </div>
        </div>

        <div className="payment-summary-right">
          <span>Payment Method</span>

          <strong>
            {shipment?.payment ||
              shipment?.paymentTerms ||
              shipment?.paymentMethod ||
              "Not specified"}
          </strong>
        </div>
      </div>

      {/* Progress */}
      <div className="payment-progress-card">
        <div className="payment-progress-top">
          <div>
            <h3>Payment Completion</h3>

            <p>
              {completedCount} of {requiredCount} required items completed
            </p>
          </div>

          <strong>{progress}%</strong>
        </div>

        <div className="payment-progress-track">
          <div
            className="payment-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="payment-progress-caption">
          <span>
            {allRequiredCompleted
              ? "Full payment received and e-BRC requirements completed."
              : `Received ${expectedCurrency} ${totalPaidAmount.toFixed(2)} of ${expectedCurrency} ${expectedOrderTotal.toFixed(2)}${
                  remainingAmount > 0.01
                    ? ` — remaining ${expectedCurrency} ${remainingAmount.toFixed(2)}`
                    : ""
                }`}
          </span>

          <span>{requiredCount} required</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="payment-content">

        {/* Sidebar */}
        <aside className="payment-sidebar">
          <div className="payment-sidebar-heading">
            <h3>Payment Sections</h3>
            <span>{tabs.length}</span>
          </div>

          <div className="payment-document-list">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                className={`payment-document-item ${
                  activeTab === tab.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setErrorMessage("");
                  setSavedMessage("");
                }}
              >
                <div className="payment-document-icon">
                  {tab.id === "bill" ? (
                    <Receipt size={19} />
                  ) : tab.id === "payments" ? (
                    <CreditCard size={19} />
                  ) : (
                    <Landmark size={19} />
                  )}
                </div>

                <div className="payment-document-info">
                  <strong>{tab.label}</strong>

                  <span>{tab.code}</span>

                  <small
                    className={`payment-mini-status ${getStatusClass(
                      tab.status
                    )}`}
                  >
                    {tab.status}
                  </small>
                </div>

                {["Generated", "Confirmed", "Recorded", "Received in Full"].includes(
                  tab.status
                ) && (
                  <CheckCircle2
                    size={18}
                    className="payment-document-check"
                  />
                )}
              </button>
            ))}
          </div>
        </aside>

        {/* Main Panel */}
        <main className="payment-main-panel">

          {errorMessage && (
            <div className="payment-alert payment-alert-error">
              <AlertCircle size={18} />
              <span>{errorMessage}</span>
            </div>
          )}

          {savedMessage && (
            <div className="payment-alert payment-alert-success">
              <CheckCircle2 size={18} />
              <span>{savedMessage}</span>
            </div>
          )}

          {activeTab === "bill" && renderBill()}

          {activeTab === "payments" && (
            <>
              {renderPaymentsList()}

              <div className="payment-divider" />

              {renderPaymentForm()}
            </>
          )}

          {activeTab === "ebrc" && (
            <>
              <div className="payment-list-heading">
                <div>
                  <h3>Payment-wise e-BRC</h3>

                  <p>
                    One e-BRC record for each payment received.
                  </p>
                </div>

                <span className="payment-count-label">
                  {confirmedEbrcCount} confirmed / {payments.length} payments
                </span>
              </div>

              {renderEbrcForm()}
            </>
          )}
        </main>
      </div>

      {/* Finish Section */}
      <div className="payment-finish-card">
        <div className="payment-finish-info">
          <div className="payment-finish-icon">
            {allRequiredCompleted ? (
              <CheckCircle2 size={22} />
            ) : (
              <ShieldCheck size={22} />
            )}
          </div>

          <div>
            <h3>
              {allRequiredCompleted
                ? "Payment records completed"
                : "Complete Payment & Closing"}
            </h3>

            <p>
              {allRequiredCompleted
                ? "Full payment is recorded and every payment has a confirmed e-BRC."
                : !fullPaymentReceived
                  ? `Waiting for full payment (${expectedCurrency} ${totalPaidAmount.toFixed(2)} / ${expectedCurrency} ${expectedOrderTotal.toFixed(2)}).`
                  : "Confirm one e-BRC for each payment. Previous stages must also be complete."}
            </p>
          </div>
        </div>

        <button
          className="payment-finish-btn"
          onClick={handleFinish}
          disabled={!allRequiredCompleted || !canFinish}
        >
          <CheckCircle2 size={18} /> Finish Export
        </button>
      </div>
    </div>
  );
}
