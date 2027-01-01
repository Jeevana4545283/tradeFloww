import React, { useState } from "react";
import { Mail, Paperclip, Send, X, CheckCircle2 } from "lucide-react";

/**
 * Prototype Email Compose screen shown whenever users click Send / Request.
 * Displays recipients, CC, subject, message, and attachments, and logs the
 * sent communication into the shipment record before live email integrations.
 */
export default function EmailComposeModal({
  title = "Send Email",
  defaultTo = "",
  defaultCc = "",
  defaultSubject = "",
  defaultBody = "",
  attachments = [],
  onSend,
  onClose
}) {
  const [to, setTo] = useState(defaultTo);
  const [cc, setCc] = useState(defaultCc);
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState(defaultBody);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!String(to || "").trim()) {
      setError("Please enter at least one recipient email address.");
      return;
    }
    if (!String(subject || "").trim()) {
      setError("Please enter a subject.");
      return;
    }

    setError("");
    const payload = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      to: to.trim(),
      cc: cc.trim(),
      subject: subject.trim(),
      body: body.trim(),
      attachments: Array.isArray(attachments) ? attachments : [],
      sentAt: new Date().toISOString(),
      mode: "Prototype Preview"
    };

    onSend?.(payload);
    setSent(true);
    setTimeout(() => {
      onClose?.();
    }, 650);
  };

  return (
    <div
      className="export-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <form className="export-modal tf-email-modal" onSubmit={handleSubmit}>
        <div className="export-modal-heading">
          <div>
            <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Mail size={19} />
              {title}
            </h2>
            <p>
              Preview recipients, message and attachments before sending.
              (Prototype mode — logged to shipment communications.)
            </p>
          </div>

          <button type="button" onClick={onClose} aria-label="Close email window">
            <X size={18} />
          </button>
        </div>

        <div className="tf-email-fields">
          <label>
            To (Recipient) *
            <input
              type="text"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              placeholder="recipient@company.com"
              required
            />
          </label>

          <label>
            CC (Optional)
            <input
              type="text"
              value={cc}
              onChange={(event) => setCc(event.target.value)}
              placeholder="team@company.com"
            />
          </label>

          <label>
            Subject *
            <input
              type="text"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="Enter email subject"
              required
            />
          </label>

          <label>
            Message *
            <textarea
              rows={6}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Write your message..."
              required
            />
          </label>

          <div className="tf-email-attachments">
            <strong>
              <Paperclip size={14} /> Attachments ({attachments.length})
            </strong>
            {attachments.length > 0 ? (
              <div className="tf-attachment-chips">
                {attachments.map((file, idx) => (
                  <span className="tf-attachment-chip" key={`${file}-${idx}`}>
                    {typeof file === "string" ? file : file?.name || "Attachment"}
                  </span>
                ))}
              </div>
            ) : (
              <small>No files attached to this email.</small>
            )}
          </div>
        </div>

        {error && (
          <p style={{ color: "#dc2626", fontSize: 12.5, marginTop: 10 }}>
            {error}
          </p>
        )}

        {sent && (
          <div className="tf-email-sent-banner">
            <CheckCircle2 size={16} />
            Email logged to shipment communication history.
          </div>
        )}

        <div className="export-modal-footer">
          <button
            type="button"
            className="export-outline-btn"
            onClick={onClose}
          >
            Cancel
          </button>

          <button type="submit" className="export-primary-btn" disabled={sent}>
            <Send size={15} />
            {sent ? "Sent" : "Send Email"}
          </button>
        </div>
      </form>
    </div>
  );
}
