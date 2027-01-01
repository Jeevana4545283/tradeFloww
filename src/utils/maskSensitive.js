// Display-only masking helpers for confidential identification numbers.
// Original saved values in state and localStorage are never modified.

const SENSITIVE_FIELD_TYPES = {
  panNumber: "pan",
  exporterPAN: "pan",
  pan: "pan",
  aadhaarNumber: "aadhaar",
  aadharNumber: "aadhaar",
  aadhaar: "aadhaar",
  aadhar: "aadhaar",
  accountNumber: "account",
  bankAccount: "account",
  creditAccount: "account",
  incentiveBankAccount: "account",
  ifscCode: "ifsc",
  ifsc: "ifsc",
  swiftCode: "swift",
  swift: "swift",
  gstin: "gstin",
  exporterGSTIN: "gstin",
  iecNumber: "iec",
  exporterIEC: "iec",
  adCode: "adcode"
};

export const getSensitiveType = (fieldNameOrType) => {
  if (!fieldNameOrType) return null;
  if (SENSITIVE_FIELD_TYPES[fieldNameOrType]) {
    return SENSITIVE_FIELD_TYPES[fieldNameOrType];
  }
  const key = String(fieldNameOrType).toLowerCase();
  if (key.includes("aadhaar") || key.includes("aadhar")) return "aadhaar";
  if (/(^|[^a-z])pan([^a-z]|$)/.test(key) && !key.includes("legal")) return "pan";
  if (key.includes("ifsc")) return "ifsc";
  if (key.includes("swift")) return "swift";
  if (/(^|[^a-z])account([^a-z]|$)/.test(key) && !key.includes("holder") && !key.includes("name")) return "account";
  if (key.includes("gstin")) return "gstin";
  if (/(^|[^a-z])iec([^a-z]|$)/.test(key)) return "iec";
  if (key.includes("adcode") || key.includes("ad code")) return "adcode";
  return null;
};

export const isSensitiveField = (fieldName) => {
  return Boolean(getSensitiveType(fieldName));
};

export const maskSensitiveValue = (value, fieldNameOrType = "") => {
  const str = String(value ?? "").trim();
  if (!str) return "";

  const type = getSensitiveType(fieldNameOrType);

  if (type === "pan") {
    // Example: ABCDE1234F -> ABCDE****F
    if (str.length === 10) {
      return `${str.slice(0, 5)}****${str.slice(-1)}`;
    }
    if (str.length <= 4) return "*".repeat(str.length);
    return `${"*".repeat(str.length - 4)}${str.slice(-4)}`;
  }

  if (type === "aadhaar") {
    // Example: 1234 5678 9012 -> XXXX XXXX 9012
    const clean = str.replace(/\s+/g, "");
    if (clean.length <= 4) return "X".repeat(clean.length);
    return `XXXX XXXX ${clean.slice(-4)}`;
  }

  // Bank Account, IFSC, SWIFT, GSTIN, IEC, AD Code, and other confidential IDs:
  // Show only the last 4 characters, e.g. ******1234
  if (str.length <= 4) return "*".repeat(str.length);
  return `${"*".repeat(str.length - 4)}${str.slice(-4)}`;
};
