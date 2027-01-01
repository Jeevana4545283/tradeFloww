import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { maskSensitiveValue } from "../../utils/maskSensitive";

/**
 * Drop-in masked input with a Show/Hide eye icon toggle.
 * - Saved values start masked by default.
 * - Masking is strictly for display; parent state/localStorage keeps the real value.
 * - Empty fields remain editable right away and mask automatically after blur.
 */
export default function SensitiveInput({
  fieldName,
  value = "",
  onChange,
  onBlur,
  style,
  readOnly = false,
  ...rest
}) {
  const [visible, setVisible] = useState(false);
  const [editingNew, setEditingNew] = useState(false);

  const hasValue = String(value ?? "").length > 0;
  const isMasked = !visible && !editingNew && hasValue;

  const handleFocus = (event) => {
    if (!hasValue && !readOnly) {
      setEditingNew(true);
    }
    rest.onFocus?.(event);
  };

  const handleBlur = (event) => {
    setEditingNew(false);
    onBlur?.(event);
  };

  return (
    <div style={{ position: "relative", width: "100%", display: "flex", alignItems: "center" }}>
      <input
        {...rest}
        type="text"
        value={isMasked ? maskSensitiveValue(value, fieldName) : (value ?? "")}
        readOnly={readOnly || isMasked}
        onChange={isMasked ? undefined : onChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        autoComplete="off"
        style={{
          width: "100%",
          paddingRight: "38px",
          ...style
        }}
      />
      <button
        type="button"
        onClick={() => {
          setVisible((prev) => !prev);
          setEditingNew(false);
        }}
        aria-label={visible ? "Hide sensitive value" : "Show sensitive value"}
        title={visible ? "Hide" : "Show"}
        style={{
          position: "absolute",
          right: "8px",
          top: "50%",
          transform: "translateY(-50%)",
          background: "transparent",
          border: "none",
          padding: "4px",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          color: "var(--muted, #64748b)",
          lineHeight: 1
        }}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
