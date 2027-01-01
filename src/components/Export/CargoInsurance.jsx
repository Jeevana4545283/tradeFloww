import React, { useMemo, useState } from "react";
import {
  ShieldCheck,
  Mail,
  Copy,
  Save,
  Send,
  Download,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Clock,
  Info,
  Plus,
  ChevronDown,
  ChevronUp,
  Sparkles,
  History,
  UserCheck,
  ExternalLink
} from "lucide-react";
import "./CargoInsurance.css";
import {
  DEFAULT_COVERAGES,
  downloadTextFile,
  extractTextFromUploadedFile,
  formatDisplayDate,
  formatMoney,
  formatMoneyFixed,
  gatherShipmentInsuranceContext,
  generateCorrectionRequestEmail,
  generateInsuranceRequestEmail,
  getEmailIntegrationStatus,
  loadSavedInsurers,
  mapInsuranceToDocStatus,
  parseCertificateText,
  saveInsurers,
  validateInsuranceCertificate
} from "../../utils/insuranceUtils";
import { parseNumericValue, todayISO } from "./exportConstants";

const MAX_FILE_SIZE = 3 * 1024 * 1024;

const STATUS_BADGE_CLASS = {
  "Not Started": "ci-badge-neutral",
  "Request Draft": "ci-badge-neutral",
  "Request Sent": "ci-badge-info",
  "Awaiting Certificate": "ci-badge-info",
  "Certificate Received": "ci-badge-info",
  "Verification Failed": "ci-badge-danger",
  "Correction Requested": "ci-badge-warn",
  "Verified": "ci-badge-success",
  "Completed": "ci-badge-success"
};

export default function CargoInsurance({
  shipment,
  shipmentId,
  onUpdateDocument,
  onUpdateShipment
}) {
  const existingRecord = shipment?.documents?.E14 || {};
  const existingData = existingRecord.data || {};
  const existingReq = existingData.request || {};
  const existingCert = existingData.certificate || {};
  const existingBuyerIns = existingData.buyerInsurance || {};

  const context = useMemo(
    () => gatherShipmentInsuranceContext(shipment),
    [shipment]
  );

  const emailIntegration = useMemo(() => getEmailIntegrationStatus(), []);

  const [insurers, setInsurers] = useState(loadSavedInsurers);
  const [showAddInsurer, setShowAddInsurer] = useState(false);
  const [newInsurer, setNewInsurer] = useState({
    name: "",
    email: "",
    openPolicyNumber: "",
    defaultCover: DEFAULT_COVERAGES[0]
  });

  // Step 1: Request state
  const [selectedInsurerId, setSelectedInsurerId] = useState(() => {
    const saved = loadSavedInsurers();
    if (existingReq.insurerId) return existingReq.insurerId;
    if (existingReq.insurerName) {
      const match = saved.find(
        (i) => i.name.toLowerCase() === existingReq.insurerName.toLowerCase()
      );
      if (match) return match.id;
    }
    return saved[0]?.id || "";
  });

  const activeInsurer = insurers.find((i) => i.id === selectedInsurerId) || null;

  const [requestForm, setRequestForm] = useState(() => ({
    insurerName: existingReq.insurerName || activeInsurer?.name || "",
    insurerEmail: existingReq.insurerEmail || activeInsurer?.email || "",
    openPolicyNumber: existingReq.openPolicyNumber || activeInsurer?.openPolicyNumber || "",
    sumInsured:
      existingReq.sumInsured !== undefined && existingReq.sumInsured !== ""
        ? String(existingReq.sumInsured)
        : context.requiredSumInsured
          ? String(context.requiredSumInsured)
          : "",
    coverage:
      existingReq.coverage ||
      activeInsurer?.defaultCover ||
      DEFAULT_COVERAGES[0],
    followUpDate: existingReq.followUpDate || "",
    emailSubject: existingReq.emailSubject || "",
    emailBody: existingReq.emailBody || "",
    isBodyEdited: Boolean(existingReq.isBodyEdited)
  }));

  // Step 2: Certificate state
  const [certForm, setCertForm] = useState(() => ({
    insurerName: existingCert.insurerName || existingData.insuranceCompany || "",
    policyNumber: existingCert.policyNumber || existingData.policyNumber || "",
    coverageAgreed: existingCert.coverageAgreed || existingData.coverageType || "",
    insuredValue:
      existingCert.insuredValue !== undefined && existingCert.insuredValue !== ""
        ? String(existingCert.insuredValue)
        : existingData.insuredValue
          ? String(existingData.insuredValue)
          : "",
    premium:
      existingCert.premium !== undefined && existingCert.premium !== ""
        ? String(existingCert.premium)
        : "",
    coverStartDate: existingCert.coverStartDate || existingData.policyDate || ""
  }));

  // Buyer-arranged optional record
  const [buyerForm, setBuyerForm] = useState(() => ({
    insurerName: existingBuyerIns.insurerName || "",
    policyNumber: existingBuyerIns.policyNumber || "",
    coverage: existingBuyerIns.coverage || "",
    notes: existingBuyerIns.notes || ""
  }));

  const [showBuyerFormOverride, setShowBuyerFormOverride] = useState(
    context.responsibility.mode !== "buyer" || Boolean(existingRecord.insuranceStatus && existingRecord.insuranceStatus !== "Not Started")
  );

  // Active view mode: "both" sequential sections, with quick focus jump
  const [showPasteOcr, setShowPasteOcr] = useState(false);
  const [pastedOcrText, setPastedOcrText] = useState("");
  const [ocrStatus, setOcrStatus] = useState(existingRecord.ocrNote || "");
  const [showHistory, setShowHistory] = useState(false);
  const [showEmailWarning, setShowEmailWarning] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState({ text: "", type: "success" });

  // Auto-generate email body when order / insurer / sum insured / cover changes (unless manually edited)
  const generatedEmail = useMemo(
    () =>
      generateInsuranceRequestEmail({
        context,
        insurerName: requestForm.insurerName,
        openPolicyNumber: requestForm.openPolicyNumber,
        sumInsured: requestForm.sumInsured,
        coverage: requestForm.coverage,
        followUpDate: requestForm.followUpDate
      }),
    [
      context,
      requestForm.insurerName,
      requestForm.openPolicyNumber,
      requestForm.sumInsured,
      requestForm.coverage,
      requestForm.followUpDate
    ]
  );

  const effectiveEmailSubject = requestForm.isBodyEdited
    ? requestForm.emailSubject || generatedEmail.subject
    : generatedEmail.subject;

  const effectiveEmailBody = requestForm.isBodyEdited
    ? requestForm.emailBody
    : generatedEmail.body;

  // Live validation checks for Step 2
  const validation = useMemo(
    () =>
      validateInsuranceCertificate({
        context,
        request: requestForm,
        certificate: certForm
      }),
    [context, requestForm, certForm]
  );

  const hasAnyCertData = Boolean(
    existingRecord.fileName ||
      certForm.insurerName ||
      certForm.policyNumber ||
      certForm.coverageAgreed ||
      certForm.insuredValue ||
      certForm.premium ||
      certForm.coverStartDate
  );

  const insuranceStatus = existingRecord.insuranceStatus || (() => {
    if (existingRecord.status === "Confirmed") return "Completed";
    if (existingRecord.status === "Uploaded") return "Certificate Received";
    if (existingRecord.status === "Requested") return "Request Sent";
    return "Not Started";
  })();

  const history = Array.isArray(existingRecord.insuranceHistory)
    ? existingRecord.insuranceHistory
    : [];

  const notify = (text, type = "success") => {
    setFeedback({ text, type });
  };

  // Persist E14 updates + append history entry tied to shipment.id
  const persistInsurance = (nextStatus, historyNote, extra = {}) => {
    if (!shipmentId || !onUpdateDocument) {
      notify("Shipment connection is missing. Select an export shipment first.", "error");
      return false;
    }

    const now = new Date().toISOString();
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      exportRef: shipmentId,
      status: nextStatus,
      note: historyNote,
      at: now
    };

    const nextRequest = {
      ...requestForm,
      insurerId: selectedInsurerId,
      emailSubject: effectiveEmailSubject,
      emailBody: effectiveEmailBody
    };

    const nextData = {
      ...existingData,
      // Mirror core fields for compatibility with existing ShipmentDetails / exports
      insuranceCompany: certForm.insurerName || requestForm.insurerName,
      policyNumber: certForm.policyNumber || buyerForm.policyNumber || "",
      policyDate: certForm.coverStartDate || "",
      insuredName: context.exporterName,
      insuredValue:
        parseNumericValue(certForm.insuredValue) ||
        parseNumericValue(requestForm.sumInsured) ||
        context.requiredSumInsured,
      currency: context.currency,
      coverageType: certForm.coverageAgreed || requestForm.coverage,
      request: nextRequest,
      certificate: certForm,
      buyerInsurance: buyerForm
    };

    onUpdateDocument("E14", {
      status: mapInsuranceToDocStatus(nextStatus),
      insuranceStatus: nextStatus,
      exportRef: shipmentId,
      data: nextData,
      insuranceHistory: [entry, ...history],
      updatedAt: now,
      ...extra
    });

    return true;
  };

  // Insurer selection & adding new saved insurer
  const handleSelectInsurer = (id) => {
    setSelectedInsurerId(id);
    const chosen = insurers.find((item) => item.id === id);
    if (!chosen) return;
    setRequestForm((prev) => ({
      ...prev,
      insurerName: chosen.name,
      insurerEmail: chosen.email,
      openPolicyNumber: chosen.openPolicyNumber || "",
      coverage: chosen.defaultCover || prev.coverage
    }));
  };

  const handleSaveNewInsurer = () => {
    const name = newInsurer.name.trim();
    const email = newInsurer.email.trim();
    if (!name || !email) {
      notify("Enter both insurer name and email address to save.", "error");
      return;
    }
    const created = {
      id: `ins-${Date.now()}`,
      name,
      email,
      openPolicyNumber: newInsurer.openPolicyNumber.trim(),
      defaultCover: newInsurer.defaultCover.trim() || DEFAULT_COVERAGES[0],
      validUntil: ""
    };
    const nextList = [created, ...insurers];
    setInsurers(nextList);
    saveInsurers(nextList);
    setSelectedInsurerId(created.id);
    setRequestForm((prev) => ({
      ...prev,
      insurerName: created.name,
      insurerEmail: created.email,
      openPolicyNumber: created.openPolicyNumber,
      coverage: created.defaultCover
    }));
    setNewInsurer({ name: "", email: "", openPolicyNumber: "", defaultCover: DEFAULT_COVERAGES[0] });
    setShowAddInsurer(false);
    notify(`${created.name} saved and selected for reuse on future orders.`);
  };

  // Step 1 actions
  const handleCopyEmail = async () => {
    const text = `To: ${requestForm.insurerEmail || ""}\nSubject: ${effectiveEmailSubject}\n\n${effectiveEmailBody}`;
    try {
      await navigator.clipboard.writeText(text);
      notify("Insurance request email copied to clipboard.");
    } catch {
      notify("Unable to access clipboard automatically. Please select and copy the message.", "error");
    }
  };

  const handleDownloadRequest = () => {
    const content = [
      `To: ${requestForm.insurerEmail || ""}`,
      `Subject: ${effectiveEmailSubject}`,
      `Reference: ${context.exportRef || "—"}`,
      "",
      effectiveEmailBody
    ].join("\n");
    downloadTextFile(
      `Cargo-Insurance-Request-${context.exportRef || "Export"}.txt`,
      content
    );
    notify("Generated insurance request downloaded.");
  };

  const handleSaveRequestDraft = () => {
    const nextStatus =
      insuranceStatus === "Not Started" ? "Request Draft" : insuranceStatus;
    if (
      persistInsurance(
        nextStatus,
        `Saved insurance request draft for ${requestForm.insurerName || "insurer"}.`
      )
    ) {
      notify("Insurance request draft saved.");
    }
  };

  const handleSendToInsurer = async () => {
    if (!requestForm.insurerName.trim()) {
      notify("Select or enter an Insurance Company / Broker first.", "error");
      return;
    }
    if (!requestForm.insurerEmail.trim()) {
      notify("Enter the insurance company email address before sending.", "error");
      return;
    }

    // Real send ONLY when email integration is configured
    if (!emailIntegration.connected) {
      setShowEmailWarning(true);
      persistInsurance(
        insuranceStatus === "Not Started" ? "Request Draft" : insuranceStatus,
        "Attempted Send to Insurer — email integration not connected; saved as draft."
      );
      notify(
        "Email integration is not configured, so no email was sent. Copy or download the request below to send it manually.",
        "error"
      );
      return;
    }

    setIsSending(true);
    try {
      const response = await fetch(emailIntegration.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: requestForm.insurerEmail.trim(),
          subject: effectiveEmailSubject,
          body: effectiveEmailBody,
          exportRef: context.exportRef
        })
      });

      if (!response.ok) {
        throw new Error(`Email service responded with status ${response.status}`);
      }

      const commLog = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        to: requestForm.insurerEmail.trim(),
        subject: effectiveEmailSubject,
        body: effectiveEmailBody,
        sentAt: new Date().toISOString(),
        mode: emailIntegration.provider
      };

      onUpdateShipment?.({
        communications: [commLog, ...(shipment?.communications || [])]
      });

      persistInsurance(
        "Request Sent",
        `Insurance request sent to ${requestForm.insurerEmail.trim()} via ${emailIntegration.provider}.`,
        { requestedAt: new Date().toISOString() }
      );
      notify(`Insurance request sent to ${requestForm.insurerEmail.trim()}.`);
    } catch (error) {
      notify(
        `Could not send email via configured integration: ${error.message}. Request was NOT marked as sent.`,
        "error"
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleMarkSentExternally = () => {
    if (
      persistInsurance(
        "Awaiting Certificate",
        `Request marked as sent externally to ${requestForm.insurerEmail || requestForm.insurerName || "insurer"}. Awaiting certificate.`,
        { requestedAt: new Date().toISOString() }
      )
    ) {
      setShowEmailWarning(false);
      notify("Marked as Awaiting Certificate. Upload the certificate once received.");
    }
  };

  // Step 2: Upload & OCR extraction
  const handleCertificateUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/webp"
    ];
    const validExt = /\.(pdf|png|jpe?g|webp)$/i.test(file.name);
    if (!allowedTypes.includes(file.type) && !validExt) {
      notify("Only PDF, PNG, JPG and WEBP files are allowed.", "error");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      notify("File size must be 3 MB or less for browser storage.", "error");
      event.target.value = "";
      return;
    }

    const extraction = await extractTextFromUploadedFile(file);
    const parsed = parseCertificateText(extraction.text);

    const updatedCert = {
      ...certForm,
      ...parsed.fields
    };
    setCertForm(updatedCert);

    let note = "";
    if (parsed.matchedCount > 0) {
      note = `Extracted ${parsed.matchedCount} of 6 fields from ${file.name}. Review and confirm accuracy.`;
    } else if (extraction.method === "image") {
      note = `${file.name} uploaded. Image OCR requires an active AI/OCR service; enter or paste certificate text below to auto-fill.`;
    } else {
      note = `${file.name} uploaded. No machine-readable text found (scanned PDF). Enter details manually or paste text below to extract.`;
    }
    setOcrStatus(note);

    const reader = new FileReader();
    reader.onload = () => {
      const nextCheck = validateInsuranceCertificate({
        context,
        request: requestForm,
        certificate: updatedCert
      });
      const nextStatus =
        parsed.matchedCount > 0 && nextCheck.failedCount > 0
          ? "Verification Failed"
          : parsed.matchedCount === 6 && nextCheck.allPassed
            ? "Verified"
            : "Certificate Received";

      onUpdateDocument?.("E14", {
        status: mapInsuranceToDocStatus(nextStatus),
        insuranceStatus: nextStatus,
        exportRef: shipmentId,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type || "application/octet-stream",
        fileDataUrl: reader.result,
        uploadedAt: new Date().toISOString(),
        ocrNote: note,
        data: {
          ...existingData,
          insuranceCompany: updatedCert.insurerName || requestForm.insurerName,
          policyNumber: updatedCert.policyNumber || "",
          policyDate: updatedCert.coverStartDate || "",
          insuredValue:
            parseNumericValue(updatedCert.insuredValue) ||
            parseNumericValue(requestForm.sumInsured),
          coverageType: updatedCert.coverageAgreed || "",
          request: {
            ...requestForm,
            insurerId: selectedInsurerId,
            emailSubject: effectiveEmailSubject,
            emailBody: effectiveEmailBody
          },
          certificate: updatedCert,
          buyerInsurance: buyerForm
        },
        insuranceHistory: [
          {
            id: `${Date.now()}-upload`,
            exportRef: shipmentId,
            status: nextStatus,
            note: `Uploaded ${file.name}. ${note}`,
            at: new Date().toISOString()
          },
          ...history
        ]
      });

      notify(note, parsed.matchedCount > 0 ? "success" : "info");
    };
    reader.onerror = () => notify("Unable to read the selected file.", "error");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleExtractFromPastedText = () => {
    const parsed = parseCertificateText(pastedOcrText);
    if (!parsed.matchedCount) {
      notify("No certificate fields matched the pasted text. Check labels like Policy No, Insured Value, Premium, Cover, Cover Start Date.", "error");
      return;
    }
    setCertForm((prev) => ({ ...prev, ...parsed.fields }));
    setOcrStatus(`Extracted ${parsed.matchedCount} of 6 fields from pasted certificate text.`);
    notify(`Extracted ${parsed.matchedCount} of 6 fields. Review the checks below.`);
    setShowPasteOcr(false);
  };

  // Step 2 actions
  const handleAskInsurerForCorrection = () => {
    const correction = generateCorrectionRequestEmail({
      context,
      insurerName: certForm.insurerName || requestForm.insurerName,
      policyNumber: certForm.policyNumber,
      failedChecks: validation.failedChecks
    });

    setRequestForm((prev) => ({
      ...prev,
      emailSubject: correction.subject,
      emailBody: correction.body,
      isBodyEdited: true
    }));

    persistInsurance(
      "Correction Requested",
      validation.failedCount > 0
        ? `Correction request prepared for ${validation.failedCount} failed check(s).`
        : "Correction request prepared for insurer."
    );

    const step1El = document.getElementById("ci-step-1");
    if (step1El) {
      step1El.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    notify("Correction request loaded into Step 1. Review and copy, download, or send to the insurer.");
  };

  const handleSaveCertDraft = () => {
    let nextStatus = insuranceStatus;
    if (hasAnyCertData) {
      if (validation.allPassed && certForm.policyNumber && certForm.insurerName) {
        nextStatus = "Verified";
      } else if (validation.failedCount > 0 && existingRecord.fileName) {
        nextStatus = "Verification Failed";
      } else {
        nextStatus = "Certificate Received";
      }
    }
    if (
      persistInsurance(
        nextStatus,
        `Saved certificate verification draft (${validation.passedCount}/${validation.checks.length} checks passing).`
      )
    ) {
      notify(
        nextStatus === "Verified"
          ? "All verification checks passed — status updated to Verified."
          : "Certificate draft saved."
      );
    }
  };

  const handleMarkCompleted = () => {
    if (!certForm.insurerName.trim() || !certForm.policyNumber.trim()) {
      notify("Enter the Insurer Name and Policy / Certificate Number before completing.", "error");
      return;
    }
    if (!certForm.coverageAgreed.trim() || !certForm.insuredValue.trim() || !certForm.coverStartDate.trim()) {
      notify("Complete Coverage Agreed, Insured Value, and Cover Start Date before completing.", "error");
      return;
    }
    if (!validation.allPassed) {
      notify(
        `${validation.failedCount} check(s) failed. Fix the discrepancy or click "Ask the insurer" before marking as Completed.`,
        "error"
      );
      return;
    }
    if (
      persistInsurance(
        "Completed",
        `Certificate ${certForm.policyNumber} verified (${validation.passedCount}/${validation.checks.length} checks passed) and marked Completed.`,
        { confirmedAt: new Date().toISOString(), confirmedBy: "Exporter" }
      )
    ) {
      notify("Cargo Insurance certificate verified and marked as Completed.");
    }
  };

  const handleSaveBuyerInsurance = () => {
    if (
      persistInsurance(
        "Completed",
        `Recorded buyer-arranged insurance (${buyerForm.insurerName || "Buyer insurer"}${buyerForm.policyNumber ? `, Policy ${buyerForm.policyNumber}` : ""}).`,
        { confirmedAt: new Date().toISOString(), confirmedBy: "Buyer-arranged" }
      )
    ) {
      notify("Buyer-arranged insurance details saved.");
    }
  };

  const isBuyerMode = context.responsibility.mode === "buyer";
  const pctDisplay =
    context.invoiceTotal > 0 && parseNumericValue(requestForm.sumInsured) > 0
      ? Math.round((parseNumericValue(requestForm.sumInsured) / context.invoiceTotal) * 100)
      : 110;

  return (
    <div className="ci-page">
      {/* HEADER */}
      <div className="ci-header">
        <div className="ci-header-left">
          <div className="ci-header-icon">
            <ShieldCheck size={21} />
          </div>
          <div>
            <div className="ci-eyebrow">E14 · PRE-SHIPMENT · CARGO INSURANCE</div>
            <h3 className="ci-title">Cargo Insurance</h3>
            <p className="ci-subtitle">
              {context.exportRef || "Export"}
              {context.buyerName ? ` · ${context.buyerName}` : ""}
              {context.incotermCode ? ` · ${context.incotermCode}` : ""}
            </p>
          </div>
        </div>

        <div className="ci-header-badges">
          <span className={`ci-resp-badge ${context.responsibility.badgeClass}`}>
            {context.responsibility.shortLabel}
          </span>
          <span className={`ci-status-badge ${STATUS_BADGE_CLASS[insuranceStatus] || "ci-badge-neutral"}`}>
            {insuranceStatus}
          </span>
        </div>
      </div>

      {/* INCOTERM RESPONSIBILITY BANNER */}
      <div className={`ci-responsibility-banner ${context.responsibility.badgeClass}`}>
        {isBuyerMode ? <UserCheck size={17} /> : context.responsibility.mode === "required" ? <ShieldCheck size={17} /> : <Info size={17} />}
        <div className="ci-resp-text">
          <strong>{context.responsibility.headline}</strong>
          <span>{context.responsibility.description}</span>
        </div>
      </div>

      {/* ALREADY ON RECORD COMPACT STRIP */}
      <div className="ci-summary-strip">
        <div>
          <span>Exporter</span>
          <strong>{context.exporterName || "—"}</strong>
        </div>
        <div>
          <span>Buyer</span>
          <strong>{context.buyerName || "—"}</strong>
        </div>
        <div>
          <span>Goods</span>
          <strong>{context.goods || "—"}</strong>
        </div>
        <div>
          <span>Invoice Value</span>
          <strong>
            {context.invoiceTotal > 0 ? formatMoney(context.invoiceTotal, context.currency) : "—"}
          </strong>
        </div>
        <div>
          <span>Route / Vessel</span>
          <strong>
            {[
              context.portOfLoading && context.portOfDischarge
                ? `${context.portOfLoading.split(",")[0]} → ${context.portOfDischarge.split(",")[0]}`
                : context.destinationCountry || "—",
              context.vesselName || ""
            ].filter(Boolean).join(" · ")}
          </strong>
        </div>
        <div>
          <span>Sailing Date</span>
          <strong>{context.sailingDate ? formatDisplayDate(context.sailingDate) : "—"}</strong>
        </div>
      </div>

      {/* FEEDBACK BANNER */}
      {feedback.text && (
        <div className={`ci-feedback ci-feedback-${feedback.type}`}>
          {feedback.type === "error" ? (
            <AlertCircle size={15} />
          ) : feedback.type === "info" ? (
            <Info size={15} />
          ) : (
            <CheckCircle2 size={15} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* BUYER-ARRANGED OPTIONAL CARD */}
      {isBuyerMode && (
        <section className="ci-card ci-buyer-card">
          <div className="ci-card-head">
            <div>
              <h4>Buyer-Arranged Insurance Record (Optional)</h4>
              <p>
                No insurance request is required for {context.incotermCode}. Record the buyer&apos;s policy details if shared.
              </p>
            </div>
            <button
              type="button"
              className="ci-btn-ghost"
              onClick={() => setShowBuyerFormOverride((prev) => !prev)}
            >
              {showBuyerFormOverride ? "Hide Exporter Request" : "Arrange Insurance Anyway"}
            </button>
          </div>

          <div className="ci-grid-3">
            <div className="ci-field">
              <label>Buyer&apos;s Insurer</label>
              <input
                value={buyerForm.insurerName}
                onChange={(e) => setBuyerForm((p) => ({ ...p, insurerName: e.target.value }))}
                placeholder="Insurance company name"
              />
            </div>
            <div className="ci-field">
              <label>Policy / Certificate No.</label>
              <input
                value={buyerForm.policyNumber}
                onChange={(e) => setBuyerForm((p) => ({ ...p, policyNumber: e.target.value }))}
                placeholder="Policy reference"
              />
            </div>
            <div className="ci-field">
              <label>Coverage / Clauses</label>
              <input
                value={buyerForm.coverage}
                onChange={(e) => setBuyerForm((p) => ({ ...p, coverage: e.target.value }))}
                placeholder="e.g. ICC A"
              />
            </div>
          </div>

          <div className="ci-buyer-actions">
            <button type="button" className="ci-btn-primary" onClick={handleSaveBuyerInsurance}>
              <Save size={14} />
              Save Buyer Insurance Record
            </button>
          </div>
        </section>
      )}

      {/* STEP 1 & STEP 2 (ALWAYS SHOWN FOR CIF/CIP/DAP/DPU/DDP; TOGGLEABLE FOR BUYER-ARRANGED) */}
      {showBuyerFormOverride && (
        <>
          {/* ================= STEP 1: INSURANCE REQUEST (Screen 1) ================= */}
          <section className="ci-card" id="ci-step-1">
            <div className="ci-card-head">
              <div className="ci-step-title">
                <span className="ci-step-num">1</span>
                <div>
                  <h4>
                    Request {requestForm.insurerName || "the Insurer"}
                  </h4>
                  <p>
                    A message that asks the insurer for the certificate. TradeFlow fills it from the order. You only check it and send it.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="ci-btn-link"
                onClick={() => setShowAddInsurer((v) => !v)}
              >
                <Plus size={14} />
                {showAddInsurer ? "Cancel" : "Add Insurer"}
              </button>
            </div>

            {showAddInsurer && (
              <div className="ci-inline-add">
                <div className="ci-grid-4">
                  <div className="ci-field">
                    <label>Insurer / Broker Name *</label>
                    <input
                      value={newInsurer.name}
                      onChange={(e) => setNewInsurer((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Meridian Marine Underwriting"
                    />
                  </div>
                  <div className="ci-field">
                    <label>Email Address *</label>
                    <input
                      type="email"
                      value={newInsurer.email}
                      onChange={(e) => setNewInsurer((p) => ({ ...p, email: e.target.value }))}
                      placeholder="cargo@insurer.com"
                    />
                  </div>
                  <div className="ci-field">
                    <label>Open Policy No.</label>
                    <input
                      value={newInsurer.openPolicyNumber}
                      onChange={(e) => setNewInsurer((p) => ({ ...p, openPolicyNumber: e.target.value }))}
                      placeholder="OPEN-2026"
                    />
                  </div>
                  <div className="ci-field ci-field-end">
                    <button type="button" className="ci-btn-primary" onClick={handleSaveNewInsurer}>
                      Save &amp; Select
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="ci-grid-3">
              <div className="ci-field">
                <label>Insurance Company / Broker</label>
                <select
                  value={selectedInsurerId}
                  onChange={(e) => handleSelectInsurer(e.target.value)}
                >
                  {insurers.map((ins) => (
                    <option key={ins.id} value={ins.id}>
                      {ins.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ci-field">
                <label>Insurer Email Address</label>
                <input
                  type="email"
                  value={requestForm.insurerEmail}
                  onChange={(e) =>
                    setRequestForm((p) => ({ ...p, insurerEmail: e.target.value }))
                  }
                  placeholder="cargo@insurer.com"
                />
              </div>

              <div className="ci-field">
                <label>
                  Sum Insured ({context.currency}) · {pctDisplay}% of invoice
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={requestForm.sumInsured}
                  onChange={(e) =>
                    setRequestForm((p) => ({ ...p, sumInsured: e.target.value }))
                  }
                  placeholder={String(context.requiredSumInsured || "")}
                />
              </div>
            </div>

            <div className="ci-grid-3 ci-mt-12">
              <div className="ci-field ci-col-span-2">
                <label>Insurance Coverage Details</label>
                <input
                  list="ci-coverage-options"
                  value={requestForm.coverage}
                  onChange={(e) =>
                    setRequestForm((p) => ({ ...p, coverage: e.target.value }))
                  }
                  placeholder="Institute Cargo Clauses A, war and strikes"
                />
                <datalist id="ci-coverage-options">
                  {DEFAULT_COVERAGES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div className="ci-field">
                <label>Follow up by</label>
                <input
                  type="date"
                  value={requestForm.followUpDate}
                  onChange={(e) =>
                    setRequestForm((p) => ({ ...p, followUpDate: e.target.value }))
                  }
                />
              </div>
            </div>

            {/* Editable email box matching Screen 1 */}
            <div className="ci-email-box">
              <div className="ci-email-box-head">
                <span>
                  <Mail size={13} />
                  Message to <strong>{requestForm.insurerEmail || "insurer email"}</strong>
                </span>
                {requestForm.isBodyEdited && (
                  <button
                    type="button"
                    className="ci-btn-link"
                    onClick={() =>
                      setRequestForm((p) => ({
                        ...p,
                        isBodyEdited: false,
                        emailBody: "",
                        emailSubject: ""
                      }))
                    }
                  >
                    Reset from order
                  </button>
                )}
              </div>
              <input
                className="ci-email-subject"
                value={effectiveEmailSubject}
                onChange={(e) =>
                  setRequestForm((p) => ({
                    ...p,
                    emailSubject: e.target.value,
                    emailBody: p.isBodyEdited ? p.emailBody : generatedEmail.body,
                    isBodyEdited: true
                  }))
                }
                aria-label="Email subject"
              />
              <textarea
                className="ci-email-textarea"
                rows={9}
                value={effectiveEmailBody}
                onChange={(e) =>
                  setRequestForm((p) => ({
                    ...p,
                    emailSubject: p.isBodyEdited ? p.emailSubject : generatedEmail.subject,
                    emailBody: e.target.value,
                    isBodyEdited: true
                  }))
                }
              />
            </div>

            {/* Honest Email Integration Notice */}
            {showEmailWarning && !emailIntegration.connected && (
              <div className="ci-integration-alert">
                <AlertCircle size={15} />
                <div>
                  <strong>Email not sent — no email integration connected.</strong>
                  <p>
                    Use <strong>Copy</strong> or <strong>Download Request</strong> to send this from your email client, then mark it as sent to track certificate receipt.
                  </p>
                  <div className="ci-alert-actions">
                    <button type="button" className="ci-btn-ghost-sm" onClick={handleDownloadRequest}>
                      <Download size={13} />
                      Download Request (.txt)
                    </button>
                    <button type="button" className="ci-btn-ghost-sm" onClick={handleMarkSentExternally}>
                      <Clock size={13} />
                      Mark as Sent Externally
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="ci-card-footer">
              <span className="ci-footer-note">
                {emailIntegration.connected
                  ? emailIntegration.message
                  : "Email plugin not connected — Copy or download the request, or configure integration."}
              </span>

              <div className="ci-btn-group">
                {!emailIntegration.connected && (
                  <button
                    type="button"
                    className="ci-btn-ghost"
                    onClick={handleDownloadRequest}
                    title="Download generated request"
                  >
                    <Download size={14} />
                    Download
                  </button>
                )}
                <button type="button" className="ci-btn-ghost" onClick={handleCopyEmail}>
                  <Copy size={14} />
                  Copy
                </button>
                <button type="button" className="ci-btn-ghost" onClick={handleSaveRequestDraft}>
                  <Save size={14} />
                  Save Draft
                </button>
                <button
                  type="button"
                  className="ci-btn-primary"
                  onClick={handleSendToInsurer}
                  disabled={isSending}
                >
                  <Send size={14} />
                  {isSending ? "Sending..." : "Send to Insurer"}
                </button>
              </div>
            </div>
          </section>

          {/* ================= STEP 2: CERTIFICATE VERIFICATION (Screen 2) ================= */}
          <section className="ci-card" id="ci-step-2">
            <div className="ci-card-head">
              <div className="ci-step-title">
                <span className="ci-step-num">2</span>
                <div>
                  <h4>Certificate Received &amp; Checked</h4>
                  <p>
                    Upload the insurer&apos;s policy or certificate. TradeFlow reads the details, validates them against the order, and highlights any mismatch.
                  </p>
                </div>
              </div>

              <div className="ci-upload-group">
                <label className="ci-btn-ghost ci-upload-trigger">
                  <Upload size={14} />
                  {existingRecord.fileName ? "Replace File" : "Upload Certificate"}
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    onChange={handleCertificateUpload}
                    hidden
                  />
                </label>
              </div>
            </div>

            {/* Attached file strip matching Screen 2 */}
            {existingRecord.fileName ? (
              <div className="ci-file-strip">
                <div className="ci-file-meta">
                  <FileText size={16} />
                  <strong>{existingRecord.fileName}</strong>
                  <span>
                    Uploaded{" "}
                    {existingRecord.uploadedAt
                      ? formatDisplayDate(existingRecord.uploadedAt.slice(0, 10))
                      : formatDisplayDate(todayISO())}
                  </span>
                </div>
                <div className="ci-file-right">
                  {existingRecord.fileDataUrl && (
                    <a
                      href={existingRecord.fileDataUrl}
                      download={existingRecord.fileName}
                      className="ci-btn-link"
                    >
                      <ExternalLink size={12} />
                      Open
                    </a>
                  )}
                  <span className="ci-read-tag">Details read by TradeFlow</span>
                </div>
              </div>
            ) : (
              <div className="ci-upload-empty">
                <Upload size={17} />
                <span>Attach the received PDF, PNG, JPG or WEBP certificate (max 3 MB).</span>
                <label className="ci-btn-link ci-cursor">
                  Choose file
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    onChange={handleCertificateUpload}
                    hidden
                  />
                </label>
              </div>
            )}

            {ocrStatus && (
              <div className="ci-ocr-note">
                <Sparkles size={13} />
                <span>{ocrStatus}</span>
                <button
                  type="button"
                  className="ci-btn-link"
                  onClick={() => setShowPasteOcr((v) => !v)}
                >
                  {showPasteOcr ? "Hide text extractor" : "Paste text to extract"}
                </button>
              </div>
            )}

            {!ocrStatus && (
              <div className="ci-ocr-toggle-row">
                <button
                  type="button"
                  className="ci-btn-link"
                  onClick={() => setShowPasteOcr((v) => !v)}
                >
                  <Sparkles size={13} />
                  {showPasteOcr ? "Hide text extractor" : "Have scanned text? Paste to auto-extract"}
                </button>
              </div>
            )}

            {showPasteOcr && (
              <div className="ci-paste-ocr">
                <textarea
                  rows={4}
                  value={pastedOcrText}
                  onChange={(e) => setPastedOcrText(e.target.value)}
                  placeholder="Paste text from the insurance certificate (e.g., Insurer: ..., Policy No: ..., Cover: ..., Insured Value: ..., Premium: ..., Cover Start Date: ...)"
                />
                <button
                  type="button"
                  className="ci-btn-ghost-sm"
                  onClick={handleExtractFromPastedText}
                >
                  <Sparkles size={13} />
                  Extract Fields
                </button>
              </div>
            )}

            {/* What the system checked */}
            <div className="ci-checks-box">
              <div className="ci-checks-title">
                <strong>What the system checked</strong>
                <span>
                  {validation.passedCount} passed · {validation.failedCount} failed
                </span>
              </div>
              <ul className="ci-checks-list">
                {validation.checks.map((check) => (
                  <li
                    key={check.id}
                    className={check.passed ? "ci-check-pass" : "ci-check-fail"}
                  >
                    <span className="ci-check-dot" />
                    <span>{check.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Extracted certificate fields matching Screen 2 */}
            <div className="ci-grid-2">
              <div className="ci-field">
                <label>
                  Insurer <span className="required-star">*</span>
                </label>
                <input
                  value={certForm.insurerName}
                  onChange={(e) =>
                    setCertForm((p) => ({ ...p, insurerName: e.target.value }))
                  }
                  placeholder="Meridian Marine Underwriting"
                />
              </div>

              <div className="ci-field">
                <label>
                  Policy or certificate number <span className="required-star">*</span>
                </label>
                <input
                  value={certForm.policyNumber}
                  onChange={(e) =>
                    setCertForm((p) => ({ ...p, policyNumber: e.target.value }))
                  }
                  placeholder="MC-26-147052"
                />
              </div>
            </div>

            <div className="ci-field ci-mt-12">
              <label>
                Cover agreed <span className="required-star">*</span>
              </label>
              <input
                value={certForm.coverageAgreed}
                onChange={(e) =>
                  setCertForm((p) => ({ ...p, coverageAgreed: e.target.value }))
                }
                placeholder="Institute Cargo Clauses A, war and strikes"
              />
            </div>

            <div className="ci-grid-3 ci-mt-12">
              <div className="ci-field">
                <label>
                  Insured value <span className="required-star">*</span>
                </label>
                <input
                  value={certForm.insuredValue}
                  onChange={(e) =>
                    setCertForm((p) => ({ ...p, insuredValue: e.target.value }))
                  }
                  placeholder={formatMoneyFixed(context.requiredSumInsured, context.currency)}
                />
              </div>

              <div className="ci-field">
                <label>
                  Premium <span className="required-star">*</span>
                </label>
                <input
                  value={certForm.premium}
                  onChange={(e) =>
                    setCertForm((p) => ({ ...p, premium: e.target.value }))
                  }
                  placeholder={`${context.currency} 0.00`}
                />
              </div>

              <div className="ci-field">
                <label>
                  Cover starts <span className="required-star">*</span>
                </label>
                <input
                  type="date"
                  value={certForm.coverStartDate}
                  onChange={(e) =>
                    setCertForm((p) => ({ ...p, coverStartDate: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="ci-card-footer">
              <span className="ci-footer-note">
                If a check fails, it shows in red here and &quot;Ask the insurer&quot; prepares the correction request.
              </span>

              <div className="ci-btn-group">
                <button
                  type="button"
                  className="ci-btn-ghost"
                  onClick={handleAskInsurerForCorrection}
                >
                  Ask the Insurer
                </button>
                <button
                  type="button"
                  className="ci-btn-ghost"
                  onClick={handleSaveCertDraft}
                >
                  <Save size={14} />
                  Save Draft
                </button>
                <button
                  type="button"
                  className="ci-btn-primary"
                  onClick={handleMarkCompleted}
                >
                  <CheckCircle2 size={14} />
                  Mark as Completed
                </button>
              </div>
            </div>
          </section>
        </>
      )}

      {/* HISTORY LOG */}
      <section className="ci-history-wrap">
        <button
          type="button"
          className="ci-history-toggle"
          onClick={() => setShowHistory((v) => !v)}
        >
          <span>
            <History size={14} />
            Insurance History · {context.exportRef} ({history.length})
          </span>
          {showHistory ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {showHistory && (
          <div className="ci-history-list">
            {history.length === 0 ? (
              <p className="ci-history-empty">No insurance activity recorded yet for {context.exportRef}.</p>
            ) : (
              history.map((item) => (
                <div className="ci-history-item" key={item.id}>
                  <span className={`ci-status-badge ${STATUS_BADGE_CLASS[item.status] || "ci-badge-neutral"}`}>
                    {item.status}
                  </span>
                  <span className="ci-history-note">{item.note}</span>
                  <small>
                    {new Date(item.at).toLocaleString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
                  </small>
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </div>
  );
}
