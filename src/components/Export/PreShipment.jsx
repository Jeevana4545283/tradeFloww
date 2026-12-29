
import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Save,
  CheckCircle2,
  Receipt,
  Package,
  Ship,
  ShieldCheck,
  ClipboardCheck,
  Globe,
  Upload,
  Send,
  FileCheck,
  FileText,
  Clock,
  AlertCircle,
  RefreshCw,
  Plus,
  Trash2
} from "lucide-react";

import "./PreShipment.css";

// ==========================================
// HELPERS AND CONSTANTS
// ==========================================

const today = () => new Date().toISOString().slice(0, 10);

const CURRENCIES = ["USD", "EUR", "INR", "GBP"];

const CONTAINER_SIZES = [
  "20 FT",
  "40 FT",
  "40 FT HC",
  "45 FT HC",
  "Other"
];

const getCompanyDetails = () => {
  try {
    const saved = localStorage.getItem("tradeflow_company_details");
    return saved ? JSON.parse(saved) : {};
  } catch (error) {
    console.error("Unable to read company details:", error);
    return {};
  }
};

const getCompanyAddress = company =>
  [
    company.addressLine1,
    company.addressLine2,
    company.city,
    company.state,
    company.pinCode,
    company.country
  ].filter(Boolean).join(", ");

const getExporterData = shipment => {
  const company = {
    ...getCompanyDetails(),
    ...(shipment?.companyDetails || {})
  };

  return {
    exporterName: company.companyName || "",
    exporterAddress: getCompanyAddress(company),
    exporterEmail: company.email || "",
    exporterPhone: company.phone || "",
    exporterIEC: company.iecNumber || "",
    exporterGSTIN: company.gstin || "",
    exporterPAN: company.panNumber || ""
  };
};

const firstValue = (...values) =>
  values.find(
    value =>
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
  ) ?? "";

const getDocumentData = (documents, id) =>
  documents?.[id]?.data || {};

// ==========================================
// EXPORTER FIELDS
// ==========================================

const exporterFields = [
  {
    name: "exporterName",
    label: "Exporter Company Name",
    required: true
  },
  {
    name: "exporterAddress",
    label: "Exporter Address",
    type: "textarea"
  },
  {
    name: "exporterEmail",
    label: "Exporter Email",
    type: "email"
  },
  {
    name: "exporterPhone",
    label: "Exporter Phone"
  },
  {
    name: "exporterIEC",
    label: "IEC Number"
  },
  {
    name: "exporterGSTIN",
    label: "GSTIN"
  },
  {
    name: "exporterPAN",
    label: "PAN Number"
  }
];

// ==========================================
// CREATED DOCUMENTS
// ==========================================

const createdDocuments = [
  {
    id: "E10",
    name: "Commercial Invoice",
    description:
      "Create the final commercial invoice with editable product lines and confirmed shipment details.",
    icon: Receipt,
    action: "generate",
    fields: [
      {
        name: "invoiceNumber",
        label: "Invoice Number",
        required: true
      },
      {
        name: "invoiceDate",
        label: "Invoice Date",
        type: "date",
        required: true
      },
      ...exporterFields,
      {
        name: "buyerName",
        label: "Buyer Name",
        required: true
      },
      {
        name: "buyerAddress",
        label: "Buyer Address",
        type: "textarea"
      },
      {
        name: "currency",
        label: "Invoice Currency",
        type: "select",
        options: CURRENCIES,
        required: true
      },
      {
        name: "paymentTerms",
        label: "Payment Terms"
      },
      {
        name: "deliveryTerms",
        label: "Incoterms / Delivery Terms"
      },
      {
        name: "shipByDate",
        label: "Ship By Date",
        type: "date",
        required: true
      },
      {
        name: "destinationCountry",
        label: "Destination Country",
        required: true
      },
      {
        name: "destinationPort",
        label: "Destination Port",
        required: true
      },
      {
        name: "invoiceTotal",
        label: "Total Invoice Amount",
        type: "number",
        required: true
      }
    ]
  },
  {
    id: "E11",
    name: "Packing List",
    description:
      "Record packing, package count, weights, dimensions and volume separately for each product.",
    icon: Package,
    action: "generate",
    fields: [
      {
        name: "packingListNumber",
        label: "Packing List Number",
        required: true
      },
      {
        name: "packingDate",
        label: "Packing Date",
        type: "date",
        required: true
      },
      ...exporterFields,
      {
        name: "buyerName",
        label: "Buyer Name",
        required: true
      },
      {
        name: "buyerAddress",
        label: "Buyer Address",
        type: "textarea"
      },
      {
        name: "marks",
        label: "Shipping Marks",
        type: "textarea"
      }
    ]
  }
];

// ==========================================
// RECEIVED DOCUMENTS
// ==========================================

const receivedDocuments = [
  {
    id: "E12",
    name: "Booking Confirmation",
    description:
      "Send booking details to the freight forwarder or carrier and upload the confirmation received.",
    icon: Ship,
    requestTitle: "Booking Request",
    requestFields: [
      {
        name: "shippingCompany",
        label: "Preferred Shipping Company / Forwarder"
      },
      {
        name: "portOfLoading",
        label: "Port of Loading",
        required: true
      },
      {
        name: "portOfDischarge",
        label: "Port of Discharge",
        required: true
      },
      {
        name: "requestedDeparture",
        label: "Preferred Departure Date",
        type: "date"
      },
      {
        name: "cargoReadyDate",
        label: "Cargo Ready Date",
        type: "date"
      },
      {
        name: "documentCutoff",
        label: "Document Cut-off Date",
        type: "date",
        required: true
      },
      {
        name: "cargoCutoff",
        label: "Cargo Cut-off Date",
        type: "date",
        required: true
      },
      {
        name: "containerSize",
        label: "Container Size",
        type: "select",
        options: CONTAINER_SIZES,
        required: true
      },
      {
        name: "containerCount",
        label: "Number of Containers",
        type: "number",
        required: true
      },
      {
        name: "bookingNotes",
        label: "Additional Booking Instructions",
        type: "textarea"
      }
    ],
    reviewFields: [
      {
        name: "bookingNumber",
        label: "Booking Number",
        required: true
      },
      {
        name: "shippingCompany",
        label: "Shipping Company"
      },
      {
        name: "vesselName",
        label: "Vessel / Flight Name"
      },
      {
        name: "portOfLoading",
        label: "Port of Loading"
      },
      {
        name: "portOfDischarge",
        label: "Port of Discharge"
      },
      {
        name: "departureDate",
        label: "Expected Departure Date",
        type: "date"
      },
      {
        name: "arrivalDate",
        label: "Expected Arrival Date",
        type: "date"
      },
      {
        name: "documentCutoff",
        label: "Document Cut-off Date",
        type: "date"
      },
      {
        name: "cargoCutoff",
        label: "Cargo Cut-off Date",
        type: "date"
      },
      {
        name: "containerSize",
        label: "Container Size",
        type: "select",
        options: CONTAINER_SIZES
      },
      {
        name: "containerCount",
        label: "Number of Containers",
        type: "number"
      }
    ]
  },
  {
    id: "E13",
    name: "Pre-shipment Inspection Certificate",
    description:
      "Request inspection from the inspection agency. Upload and verify its certificate after inspection.",
    icon: ClipboardCheck,
    requestTitle: "Inspection Request",
    requestFields: [
      {
        name: "inspectionAgency",
        label: "Inspection Agency",
        required: true
      },
      {
        name: "inspectionLocation",
        label: "Inspection Location"
      },
      {
        name: "requestedInspectionDate",
        label: "Requested Inspection Date",
        type: "date"
      },
      {
        name: "inspectionNotes",
        label: "Inspection Requirements",
        type: "textarea"
      }
    ],
    reviewFields: [
      {
        name: "inspectionNumber",
        label: "Certificate Number",
        required: true
      },
      {
        name: "inspectionAgency",
        label: "Inspection Agency"
      },
      {
        name: "inspectionDate",
        label: "Inspection Date",
        type: "date"
      },
      {
        name: "inspectionLocation",
        label: "Inspection Location"
      },
      {
        name: "result",
        label: "Inspection Result",
        type: "select",
        options: ["Passed", "Failed", "Pending"]
      },
      {
        name: "remarks",
        label: "Remarks",
        type: "textarea"
      }
    ]
  },
  {
    id: "E14",
    name: "Marine Cargo Insurance Certificate",
    description:
      "Provide shipment details to the insurance company. Upload the issued policy for review.",
    icon: ShieldCheck,
    requestTitle: "Insurance Request Details",
    requestFields: [
      {
        name: "insuranceCompany",
        label: "Insurance Company",
        required: true
      },
      {
        name: "insuredName",
        label: "Insured Name"
      },
      {
        name: "insuredValue",
        label: "Insured Value",
        type: "number"
      },
      {
        name: "currency",
        label: "Currency",
        type: "select",
        options: CURRENCIES
      },
      {
        name: "coverageType",
        label: "Coverage Type"
      },
      {
        name: "voyageDetails",
        label: "Voyage / Shipment Details",
        type: "textarea"
      }
    ],
    reviewFields: [
      {
        name: "policyNumber",
        label: "Insurance Policy Number",
        required: true
      },
      {
        name: "insuranceCompany",
        label: "Insurance Company"
      },
      {
        name: "policyDate",
        label: "Policy Date",
        type: "date"
      },
      {
        name: "insuredName",
        label: "Insured Name"
      },
      {
        name: "insuredValue",
        label: "Insured Value",
        type: "number"
      },
      {
        name: "currency",
        label: "Currency",
        type: "select",
        options: CURRENCIES
      },
      {
        name: "coverageType",
        label: "Coverage Type"
      }
    ]
  },
  {
    id: "E15",
    name: "Certificate of Origin",
    description:
      "Apply to the authorised issuing agency. Upload the issued certificate and verify its details.",
    icon: Globe,
    requestTitle: "Certificate of Origin Application",
    requestFields: [
      {
        name: "issuingAuthority",
        label: "Issuing Authority",
        required: true
      },
      {
        name: "countryOfOrigin",
        label: "Country of Origin",
        required: true
      },
      {
        name: "hsCode",
        label: "HS Code"
      },
      {
        name: "applicationNotes",
        label: "Application Notes",
        type: "textarea"
      }
    ],
    reviewFields: [
      {
        name: "certificateNumber",
        label: "Certificate Number",
        required: true
      },
      {
        name: "issueDate",
        label: "Issue Date",
        type: "date"
      },
      {
        name: "issuingAuthority",
        label: "Issuing Authority"
      },
      {
        name: "countryOfOrigin",
        label: "Country of Origin"
      },
      {
        name: "exporterName",
        label: "Exporter Name"
      },
      {
        name: "buyerName",
        label: "Buyer Name"
      },
      {
        name: "productDescription",
        label: "Product Description"
      },
      {
        name: "hsCode",
        label: "HS Code"
      }
    ]
  }
];

// ==========================================
// PRODUCT LINE
// ==========================================

const createProductLine = (
  shipment,
  index = 0,
  source = {}
) => {
  const quantityText = String(
    firstValue(source.quantity, shipment?.quantity, "")
  );

  const quantity =
    quantityText.match(/[\d.]+/)?.[0] || "";

  const unit =
    firstValue(
      source.unit,
      quantityText.replace(/[\d.,\s]/g, ""),
      ""
    );

  const total = Number(
    firstValue(
      source.totalAmount,
      shipment?.value,
      0
    )
  );

  const unitPrice = firstValue(
    source.unitPrice,
    quantity && Number(quantity) > 0
      ? (total / Number(quantity)).toFixed(2)
      : ""
  );

  return {
    id: `line-${Date.now()}-${index}`,

    productName: firstValue(
      source.productName,
      source.product,
      shipment?.product,
      shipment?.productName,
      ""
    ),

    hsCode: firstValue(
      source.hsCode,
      source.hsnCode,
      ""
    ),

    quantity,
    unit,
    unitPrice,

    lineTotal: total ? total.toFixed(2) : "",

    packageCount: firstValue(source.packageCount, ""),
    packageType: firstValue(source.packageType, ""),
    netWeight: firstValue(source.netWeight, ""),
    grossWeight: firstValue(source.grossWeight, ""),
    length: firstValue(source.length, ""),
    width: firstValue(source.width, ""),
    height: firstValue(source.height, ""),
    volume: firstValue(source.volume, "")
  };
};

// ==========================================
// INITIAL DOCUMENT DATA
// ==========================================

function makeInitialData(
  document,
  shipment,
  documents = {}
) {
  const exporter = getExporterData(shipment);

  const quotation = getDocumentData(documents, "E05");
  const purchaseOrder = getDocumentData(documents, "E06");
  const proforma = getDocumentData(documents, "E07");
  const contract = getDocumentData(documents, "E08");

  // Commercial Invoice saved data
  const commercialInvoice = getDocumentData(documents, "E10");

  const invoiceProductLines =
    commercialInvoice.productLines || [];

  const invoiceFirstProduct =
    invoiceProductLines[0] || {};

  const purchaseOrderConfirmed =
    documents?.E06?.status === "Confirmed";

  const proformaGenerated =
    documents?.E07?.status === "Generated";

  const orderSource = purchaseOrderConfirmed
    ? purchaseOrder
    : quotation;

  const source = proformaGenerated
    ? proforma
    : orderSource;

  const buyer = firstValue(
    source.buyerName,
    proforma.buyerName,
    contract.buyerName,
    purchaseOrder.buyerName,
    quotation.buyerName,
    shipment?.buyerName,
    shipment?.buyer,
    ""
  );

  const buyerAddress = firstValue(
    commercialInvoice.buyerAddress,
    source.buyerAddress,
    proforma.buyerAddress,
    contract.buyerAddress,
    purchaseOrder.buyerAddress,
    quotation.buyerAddress,
    shipment?.buyerAddress,
    ""
  );

  const product = firstValue(
    invoiceFirstProduct.productName,
    commercialInvoice.productName,
    source.productName,
    proforma.productName,
    contract.productName,
    purchaseOrder.productName,
    quotation.productName,
    shipment?.product,
    shipment?.productName,
    ""
  );

  const quantity = firstValue(
    invoiceFirstProduct.quantity,
    commercialInvoice.quantity,
    source.quantity,
    proforma.quantity,
    contract.quantity,
    purchaseOrder.quantity,
    quotation.quantity,
    shipment?.quantity,
    ""
  );

  const unit = firstValue(
    invoiceFirstProduct.unit,
    commercialInvoice.unit,
    source.unit,
    proforma.unit,
    contract.unit,
    purchaseOrder.unit,
    quotation.unit,
    ""
  );

  const hsCode = firstValue(
    invoiceFirstProduct.hsCode,
    commercialInvoice.hsCode,
    source.hsCode,
    proforma.hsCode,
    contract.hsCode,
    purchaseOrder.hsCode,
    quotation.hsCode,
    ""
  );

  const currency = firstValue(
    commercialInvoice.currency,
    source.currency,
    quotation.currency,
    shipment?.currency,
    "USD"
  );

  const amount = firstValue(
    commercialInvoice.invoiceTotal,
    commercialInvoice.totalAmount,
    source.totalAmount,
    proforma.totalAmount,
    shipment?.value,
    shipment?.totalAmount,
    ""
  );

  const payment = firstValue(
    commercialInvoice.paymentTerms,
    source.paymentTerms,
    quotation.paymentTerms,
    shipment?.payment,
    shipment?.paymentTerms,
    ""
  );

  const incoterm = firstValue(
    commercialInvoice.deliveryTerms,
    contract.incoterm,
    contract.incoterms,
    ""
  );

  const namedPlace = firstValue(
    contract.namedPlace,
    shipment?.destinationPort,
    shipment?.portOfDestination,
    ""
  );

  const deliveryTerms = firstValue(
    commercialInvoice.deliveryTerms,
    contract.deliveryTerms,
    incoterm
      ? `${incoterm}${namedPlace ? ` - ${namedPlace}` : ""}`
      : "",
    quotation.deliveryTerms,
    ""
  );

  const productSource = {
    productName: product,
    quantity,
    unit,

    unitPrice: firstValue(
      invoiceFirstProduct.unitPrice,
      commercialInvoice.unitPrice,
      source.unitPrice,
      quotation.unitPrice,
      ""
    ),

    totalAmount: firstValue(
      invoiceFirstProduct.lineTotal,
      commercialInvoice.invoiceTotal,
      source.totalAmount,
      amount
    ),

    hsCode
  };

  // ==========================================
  // E10 - COMMERCIAL INVOICE
  // ==========================================

  if (document.id === "E10") {
    return {
      ...exporter,

      invoiceNumber:
        `CI-${String(shipment?.id || "").slice(-6)}`,

      invoiceDate: today(),

      buyerName: buyer,
      buyerAddress,

      currency,
      paymentTerms: payment,
      deliveryTerms,

      shipByDate: firstValue(
        source.shipByDate,
        quotation.shipByDate,
        shipment?.shipByDate,
        shipment?.date,
        ""
      ),

      destinationCountry: firstValue(
        source.destinationCountry,
        quotation.destinationCountry,
        shipment?.country,
        ""
      ),

      destinationPort: firstValue(
        source.destinationPort,
        quotation.destinationPort,
        shipment?.destinationPort,
        shipment?.portOfDestination,
        ""
      ),

      productLines: [
        createProductLine(shipment, 0, productSource)
      ],

      invoiceTotal: amount
    };
  }

  // ==========================================
  // E11 - PACKING LIST
  // ==========================================

  if (document.id === "E11") {
    const packingProductLines =
      invoiceProductLines.length > 0
        ? invoiceProductLines.map((line, index) =>
            createProductLine(
              shipment,
              index,
              {
                ...line,

                productName: firstValue(
                  line.productName,
                  product
                ),

                hsCode: firstValue(
                  line.hsCode,
                  commercialInvoice.hsCode,
                  hsCode
                ),

                quantity: firstValue(
                  line.quantity,
                  quantity
                ),

                unit: firstValue(
                  line.unit,
                  unit
                ),

                unitPrice: firstValue(
                  line.unitPrice,
                  ""
                ),

                totalAmount: firstValue(
                  line.lineTotal,
                  ""
                )
              }
            )
          )
        : [
            createProductLine(
              shipment,
              0,
              productSource
            )
          ];

    return {
      ...exporter,

      packingListNumber:
        `PL-${String(shipment?.id || "").slice(-6)}`,

      packingDate: today(),

      buyerName: firstValue(
        commercialInvoice.buyerName,
        buyer
      ),

      buyerAddress: firstValue(
        commercialInvoice.buyerAddress,
        buyerAddress
      ),

      marks: "",

      productLines: packingProductLines
    };
  }

  // ==========================================
  // E12 - BOOKING CONFIRMATION
  // ==========================================

  if (document.id === "E12") {
    return {
      portOfLoading: shipment?.portOfLoading || "",

      portOfDischarge:
        shipment?.portOfDestination ||
        shipment?.destinationPort ||
        shipment?.destination ||
        "",

      bookingNotes: shipment?.transport
        ? `Transport mode: ${shipment.transport}`
        : "",

      containerSize: "",
      containerCount: "",
      documentCutoff: "",
      cargoCutoff: ""
    };
  }

  // ==========================================
  // E13 - INSPECTION CERTIFICATE
  // ==========================================

  if (document.id === "E13") {
    return {
      inspectionNotes: product
        ? `Product: ${product}`
        : ""
    };
  }

  // ==========================================
  // E14 - INSURANCE CERTIFICATE
  // ==========================================

  if (document.id === "E14") {
    return {
      insuredName: exporter.exporterName,
      insuredValue: amount,
      currency,

      voyageDetails: `${product}${
        shipment?.quantity
          ? ` · Quantity: ${shipment.quantity}`
          : ""
      }`
    };
  }

  // ==========================================
  // E15 - CERTIFICATE OF ORIGIN
  // ==========================================

  if (document.id === "E15") {
    return {
      exporterName: exporter.exporterName,
      buyerName: buyer,
      productDescription: product,
      hsCode
    };
  }

  return {};
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function PreShipment({
  shipment,
  shipmentId,
  onUpdateShipment,
  onUpdateDocument,
  onBack,
  onPrevious,
  onNext
}) {
  const visibleDocuments = useMemo(() => {
    const list = [
      ...createdDocuments,

      ...receivedDocuments.filter(doc => {
        if (doc.id === "E13") {
          return Boolean(shipment?.inspection);
        }

        if (doc.id === "E14") {
          return Boolean(
            shipment?.insurance &&
            shipment?.insuranceByExporter
          );
        }

        return true;
      })
    ];

    return list;
  }, [shipment]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [message, setMessage] = useState("");

  const activeDocument =
    visibleDocuments[
      Math.min(activeIndex, visibleDocuments.length - 1)
    ];

  const ActiveIcon = activeDocument?.icon;

  const activeRecord =
    shipment?.documents?.[activeDocument?.id] || {};

  const isCreated =
    activeDocument?.action === "generate";

  const status = activeRecord.status || "Not Started";

  const activeFields = isCreated
    ? activeDocument.fields
    : status === "Uploaded" || status === "Confirmed"
      ? activeDocument.reviewFields
      : activeDocument.requestFields;

  const currentDraft = {
    ...makeInitialData(
      activeDocument || {},
      shipment,
      shipment?.documents || {}
    ),

    ...(activeRecord.data || {}),

    ...(drafts[activeDocument?.id] || {})
  };

  // ==========================================
  // EFFECTS
  // ==========================================

  useEffect(() => {
    setActiveIndex(0);
    setDrafts({});
    setMessage("");
  }, [shipmentId]);

  useEffect(() => {
    if (activeIndex >= visibleDocuments.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, visibleDocuments.length]);

  // ==========================================
  // UPDATE FORM FIELD
  // ==========================================

  const updateDraft = (fieldName, value) => {
    setDrafts(previous => ({
      ...previous,

      [activeDocument.id]: {
        ...currentDraft,
        [fieldName]: value
      }
    }));

    setMessage("");
  };

  // ==========================================
  // UPDATE PRODUCT LINE
  // ==========================================

  const updateProductLine = (
    lineIndex,
    fieldName,
    value
  ) => {
    const lines = [
      ...(currentDraft.productLines || [])
    ];

    const updated = {
      ...lines[lineIndex],
      [fieldName]: value
    };

    if (
      fieldName === "quantity" ||
      fieldName === "unitPrice"
    ) {
      updated.lineTotal = (
        Number(updated.quantity || 0) *
        Number(updated.unitPrice || 0)
      ).toFixed(2);
    }

    if (
      ["length", "width", "height"].includes(fieldName)
    ) {
      const volume =
        Number(updated.length || 0) *
        Number(updated.width || 0) *
        Number(updated.height || 0);

      updated.volume = volume
        ? (volume / 1000000).toFixed(3)
        : "";
    }

    lines[lineIndex] = updated;

    const total = lines.reduce(
      (sum, line) =>
        sum + Number(line.lineTotal || 0),
      0
    );

    setDrafts(previous => ({
      ...previous,

      [activeDocument.id]: {
        ...currentDraft,

        productLines: lines,

        ...(activeDocument.id === "E10"
          ? { invoiceTotal: total.toFixed(2) }
          : {})
      }
    }));

    setMessage("");
  };

  // ==========================================
  // ADD PRODUCT LINE
  // ==========================================

  const addProductLine = () => {
    const newLine = createProductLine(
      {},
      Date.now()
    );

    setDrafts(previous => ({
      ...previous,

      [activeDocument.id]: {
        ...currentDraft,

        productLines: [
          ...(currentDraft.productLines || []),
          newLine
        ]
      }
    }));

    setMessage("");
  };

  // ==========================================
  // REMOVE PRODUCT LINE
  // ==========================================

  const removeProductLine = index => {
    if (
      (currentDraft.productLines || []).length <= 1
    ) {
      setMessage(
        "At least one product line is required."
      );
      return;
    }

    const lines = currentDraft.productLines.filter(
      (_, lineIndex) => lineIndex !== index
    );

    const total = lines.reduce(
      (sum, line) =>
        sum + Number(line.lineTotal || 0),
      0
    );

    setDrafts(previous => ({
      ...previous,

      [activeDocument.id]: {
        ...currentDraft,

        productLines: lines,

        ...(activeDocument.id === "E10"
          ? { invoiceTotal: total.toFixed(2) }
          : {})
      }
    }));

    setMessage("");
  };

  // ==========================================
  // SAVE DOCUMENT
  // ==========================================

  const saveDocument = (
    newStatus,
    extra = {}
  ) => {
    if (
      !activeDocument ||
      !shipmentId ||
      !onUpdateDocument
    ) {
      setMessage(
        "Shipment connection is missing. Return to Export and select a shipment."
      );

      return;
    }

    const payload = {
      status: newStatus,
      data: currentDraft,
      updatedAt: new Date().toISOString(),
      ...extra
    };

    onUpdateDocument(
      activeDocument.id,
      payload
    );

    setMessage(
      newStatus === "Generated"
        ? `${activeDocument.name} generated successfully.`
        : newStatus === "Confirmed"
          ? `${activeDocument.name} confirmed successfully.`
          : newStatus === "Requested"
            ? `${activeDocument.name} request saved successfully.`
            : "Details saved successfully."
    );
  };

  // ==========================================
  // VALIDATE PRODUCT LINES
  // ==========================================

  const validateProductLines = () => {
    const lines = currentDraft.productLines || [];

    if (!lines.length) {
      setMessage("Add at least one product line.");
      return false;
    }

    for (
      let index = 0;
      index < lines.length;
      index += 1
    ) {
      const line = lines[index];

      if (
        !String(line.productName || "").trim() ||
        !String(line.quantity || "").trim()
      ) {
        setMessage(
          `Complete product name and quantity for product line ${index + 1}.`
        );

        return false;
      }

      if (Number(line.quantity) <= 0) {
        setMessage(
          `Enter a valid quantity for product line ${index + 1}.`
        );

        return false;
      }

      if (activeDocument.id === "E10") {
        if (
          !String(line.unitPrice || "").trim() ||
          Number(line.unitPrice) < 0
        ) {
          setMessage(
            `Enter a valid unit price for product line ${index + 1}.`
          );

          return false;
        }
      }

      if (activeDocument.id === "E11") {
        if (
          !String(line.packageCount || "").trim() ||
          Number(line.packageCount) <= 0
        ) {
          setMessage(
            `Enter a valid package count for product line ${index + 1}.`
          );

          return false;
        }
      }
    }

    return true;
  };

  // ==========================================
  // VALIDATE FIELDS
  // ==========================================

  const validateFields = () => {
    const missing = activeFields.filter(field => {
      if (!field.required) return false;

      return !String(
        currentDraft[field.name] ?? ""
      ).trim();
    });

    if (missing.length) {
      setMessage(
        `Complete required fields: ${missing
          .map(field => field.label)
          .join(", ")}.`
      );

      return false;
    }

    if (
      activeDocument.id === "E10" ||
      activeDocument.id === "E11"
    ) {
      return validateProductLines();
    }

    if (activeDocument.id === "E12") {
      if (
        currentDraft.documentCutoff &&
        currentDraft.cargoCutoff &&
        currentDraft.documentCutoff >
          currentDraft.cargoCutoff
      ) {
        setMessage(
          "Document cut-off should not be later than cargo cut-off."
        );

        return false;
      }

      if (
        Number(currentDraft.containerCount) <= 0
      ) {
        setMessage(
          "Enter a valid number of containers."
        );

        return false;
      }
    }

    if (
      activeDocument.id === "E13" &&
      currentDraft.result === "Failed"
    ) {
      setMessage(
        "Inspection result is Failed. This document cannot be marked as confirmed."
      );

      return false;
    }

    return true;
  };

  // ==========================================
  // GENERATE CREATED DOCUMENT
  // ==========================================

  const handleGenerate = event => {
    event.preventDefault();

    if (!validateFields()) return;

    saveDocument("Generated", {
      generatedAt: new Date().toISOString()
    });
  };

  // ==========================================
  // SUBMIT EXTERNAL REQUEST
  // ==========================================

  const handleRequest = event => {
    event.preventDefault();

    if (!validateFields()) return;

    saveDocument("Requested", {
      requestedAt: new Date().toISOString()
    });
  };

  // ==========================================
  // UPLOAD RECEIVED DOCUMENT
  // ==========================================

  const handleUpload = event => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!shipmentId || !onUpdateDocument) {
      setMessage(
        "Shipment connection is missing. Return to Export and select a shipment."
      );

      event.target.value = "";
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/webp"
    ];

    const validExtension =
      /\.(pdf|png|jpe?g|webp)$/i.test(file.name);

    if (
      !allowedTypes.includes(file.type) &&
      !validExtension
    ) {
      setMessage(
        "Only PDF, PNG, JPG and WEBP files are allowed."
      );

      event.target.value = "";
      return;
    }

    const maxSize = 10 * 1024 * 1024;

    if (file.size > maxSize) {
      setMessage(
        "File size must be 10 MB or less."
      );

      event.target.value = "";
      return;
    }

    onUpdateDocument(activeDocument.id, {
      status: "Uploaded",
      data: currentDraft,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type || "application/octet-stream",
      uploadedAt: new Date().toISOString(),
      reviewNote:
        "Review the uploaded document and correct its details before confirming."
    });

    setMessage(
      `${file.name} attached. Review the details and confirm when correct.`
    );

    event.target.value = "";
  };

  // ==========================================
  // CONFIRM RECEIVED DOCUMENT
  // ==========================================

  const handleConfirm = () => {
    if (!validateFields()) return;

    if (!activeRecord.fileName) {
      setMessage(
        "Upload the original received document before confirming."
      );

      return;
    }

    if (
      activeDocument.id === "E13" &&
      currentDraft.result === "Failed"
    ) {
      setMessage(
        "Inspection result is Failed. This document cannot be marked as confirmed."
      );

      return;
    }

    saveDocument("Confirmed", {
      confirmedAt: new Date().toISOString(),
      confirmedBy: "Exporter"
    });
  };

  // ==========================================
  // AUTOFILL
  // ==========================================

  const handleAutofill = () => {
    const freshData = makeInitialData(
      activeDocument,
      shipment,
      shipment?.documents || {}
    );

    const savedData = activeRecord.data || {};

    const mergedData = {
      ...freshData
    };

    Object.entries(savedData).forEach(([key, value]) => {
      if (
        value !== "" &&
        value !== null &&
        value !== undefined
      ) {
        mergedData[key] = value;
      }
    });

    setDrafts(previous => ({
      ...previous,

      [activeDocument.id]: {
        ...mergedData,
        ...(previous[activeDocument.id] || {})
      }
    }));

    setMessage(
      "Available document details loaded. Review before saving."
    );
  };

  // ==========================================
  // COMPLETION COUNT
  // ==========================================

  const completedCount = visibleDocuments.filter(doc => {
    const docStatus =
      shipment?.documents?.[doc.id]?.status;

    return (
      docStatus === "Generated" ||
      docStatus === "Confirmed"
    );
  }).length;

  // ==========================================
  // RENDER NORMAL FORM FIELD
  // ==========================================

  const renderField = field => {
    const value = currentDraft[field.name] ?? "";

    const commonProps = {
      id: `${activeDocument.id}-${field.name}`,
      name: field.name,
      required: Boolean(field.required),
      value,

      placeholder:
        field.placeholder ||
        `Enter ${field.label.toLowerCase()}`,

      onChange: event =>
        updateDraft(
          field.name,
          event.target.value
        )
    };

    return (
      <div className="pre-field" key={field.name}>
        <label htmlFor={commonProps.id}>
          {field.label}

          {field.required && (
            <span className="required-star"> *</span>
          )}
        </label>

        {field.type === "textarea" ? (
          <textarea
            {...commonProps}
            rows={3}
          />
        ) : field.type === "select" ? (
          <select {...commonProps}>
            <option value="">
              Select {field.label}
            </option>

            {field.options.map(option => (
              <option
                key={option}
                value={option}
              >
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...commonProps}
            type={field.type || "text"}
            min={
              field.type === "number"
                ? "0"
                : undefined
            }
            step={
              field.type === "number"
                ? "any"
                : undefined
            }
          />
        )}
      </div>
    );
  };

  // ==========================================
  // RENDER PRODUCT LINES
  // ==========================================

  const renderProductLines = () => {
    const lines = currentDraft.productLines || [];

    return (
      <div className="pre-product-lines">
        <div className="pre-product-lines-heading">
          <div>
            <h4>
              {activeDocument.id === "E10"
                ? "Invoice Product Lines"
                : "Product-wise Packing Details"}
            </h4>

            <p>
              {activeDocument.id === "E10"
                ? "Add or edit each product included in the commercial invoice."
                : "Enter package, weight and dimension details separately for each product."}
            </p>
          </div>

          <button
            type="button"
            className="pre-back-btn"
            onClick={addProductLine}
          >
            <Plus size={15} />
            Add Product
          </button>
        </div>

        {lines.map((line, index) => (
          <div
            className="pre-product-line-card"
            key={line.id || index}
          >
            <div className="pre-product-line-title">
              <strong>
                Product Line {index + 1}
              </strong>

              <button
                type="button"
                className="pre-remove-line-btn"
                onClick={() => removeProductLine(index)}
                title="Remove product line"
              >
                <Trash2 size={16} />
                Remove
              </button>
            </div>

            <div className="pre-fields-grid">
              <div className="pre-field">
                <label>Product Name / Description *</label>

                <input
                  value={line.productName || ""}
                  onChange={event =>
                    updateProductLine(
                      index,
                      "productName",
                      event.target.value
                    )
                  }
                  placeholder="Enter product name"
                  required
                />
              </div>

              <div className="pre-field">
                <label>HS Code</label>

                <input
                  value={line.hsCode || ""}
                  onChange={event =>
                    updateProductLine(
                      index,
                      "hsCode",
                      event.target.value
                    )
                  }
                  placeholder="Enter verified HS code"
                />
              </div>

              <div className="pre-field">
                <label>Quantity *</label>

                <input
                  type="number"
                  min="0"
                  step="any"
                  value={line.quantity || ""}
                  onChange={event =>
                    updateProductLine(
                      index,
                      "quantity",
                      event.target.value
                    )
                  }
                  required
                />
              </div>

              <div className="pre-field">
                <label>Unit</label>

                <input
                  value={line.unit || ""}
                  onChange={event =>
                    updateProductLine(
                      index,
                      "unit",
                      event.target.value
                    )
                  }
                  placeholder="KG / MT / Pieces"
                />
              </div>

              {activeDocument.id === "E10" ? (
                <>
                  <div className="pre-field">
                    <label>Unit Price</label>

                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={line.unitPrice || ""}
                      onChange={event =>
                        updateProductLine(
                          index,
                          "unitPrice",
                          event.target.value
                        )
                      }
                    />
                  </div>

                  <div className="pre-field">
                    <label>Line Total</label>

                    <input
                      type="number"
                      value={line.lineTotal || ""}
                      readOnly
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="pre-field">
                    <label>Number of Packages *</label>

                    <input
                      type="number"
                      min="1"
                      value={line.packageCount || ""}
                      onChange={event =>
                        updateProductLine(
                          index,
                          "packageCount",
                          event.target.value
                        )
                      }
                      required
                    />
                  </div>

                  <div className="pre-field">
                    <label>Package Type</label>

                    <input
                      value={line.packageType || ""}
                      onChange={event =>
                        updateProductLine(
                          index,
                          "packageType",
                          event.target.value
                        )
                      }
                      placeholder="Cartons / Bags / Pallets"
                    />
                  </div>

                  <div className="pre-field">
                    <label>Net Weight</label>

                    <input
                      value={line.netWeight || ""}
                      onChange={event =>
                        updateProductLine(
                          index,
                          "netWeight",
                          event.target.value
                        )
                      }
                      placeholder="e.g. 950 KG"
                    />
                  </div>

                  <div className="pre-field">
                    <label>Gross Weight</label>

                    <input
                      value={line.grossWeight || ""}
                      onChange={event =>
                        updateProductLine(
                          index,
                          "grossWeight",
                          event.target.value
                        )
                      }
                      placeholder="e.g. 1000 KG"
                    />
                  </div>

                  <div className="pre-field">
                    <label>Length (cm)</label>

                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={line.length || ""}
                      onChange={event =>
                        updateProductLine(
                          index,
                          "length",
                          event.target.value
                        )
                      }
                    />
                  </div>

                  <div className="pre-field">
                    <label>Width (cm)</label>

                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={line.width || ""}
                      onChange={event =>
                        updateProductLine(
                          index,
                          "width",
                          event.target.value
                        )
                      }
                    />
                  </div>

                  <div className="pre-field">
                    <label>Height (cm)</label>

                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={line.height || ""}
                      onChange={event =>
                        updateProductLine(
                          index,
                          "height",
                          event.target.value
                        )
                      }
                    />
                  </div>

                  <div className="pre-field">
                    <label>Volume (CBM)</label>

                    <input
                      value={line.volume || ""}
                      readOnly
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        ))}

        {activeDocument.id === "E10" && (
          <div className="pre-invoice-total">
            <span>Invoice Total</span>

            <strong>
              {currentDraft.currency || "USD"}{" "}

              {Number(
                (currentDraft.productLines || []).reduce(
                  (sum, line) =>
                    sum + Number(line.lineTotal || 0),
                  0
                )
              ).toFixed(2)}
            </strong>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // NO SHIPMENT
  // ==========================================

  if (!shipment) {
    return (
      <div className="pre-shipment-page">
        <div className="pre-form-card">
          <AlertCircle size={20} />

          Select an export shipment before opening Pre-Shipment.

          <button
            type="button"
            className="pre-back-btn"
            onClick={onBack}
          >
            Back to Export Overview
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  const currentStatus =
    activeRecord.status || "Not Started";

  return (
    <div className="pre-shipment-page">

      <div className="pre-shipment-header">
        <div className="pre-header-left">
          <button
            className="pre-back-btn"
            onClick={onBack}
            type="button"
          >
            <ArrowLeft size={16} />
            Export Overview
          </button>

          <span className="pre-eyebrow">
            EXPORT DOCUMENTATION / PRE-SHIPMENT
          </span>

          <h2>Pre-Shipment Documents</h2>

          <p>
            {shipment.buyerName ||
              shipment.buyer ||
              shipment.companyName ||
              "Selected shipment"}
            {" · "}
            {shipment.id || shipmentId}
          </p>
        </div>

        <div className="pre-progress-info">
          <strong>
            {completedCount} of {visibleDocuments.length} completed
          </strong>

          <div className="pre-progress-track">
            <span
              style={{
                width: `${
                  visibleDocuments.length
                    ? (completedCount /
                        visibleDocuments.length) *
                      100
                    : 0
                }%`
              }}
            />
          </div>
        </div>
      </div>

      <div className="pre-layout">

        <aside className="pre-sidebar">
          <div className="pre-sidebar-heading">
            <span>DOCUMENT CHECKLIST</span>

            <strong>
              {String(visibleDocuments.length).padStart(2, "0")} Documents
            </strong>
          </div>

          {visibleDocuments.map((doc, index) => {
            const Icon = doc.icon;

            const docStatus =
              shipment.documents?.[doc.id]?.status ||
              "Not Started";

            const isComplete =
              docStatus === "Generated" ||
              docStatus === "Confirmed";

            return (
              <button
                type="button"
                key={doc.id}
                className={`pre-document-tab ${
                  activeIndex === index ? "active" : ""
                }`}
                onClick={() => {
                  setActiveIndex(index);
                  setMessage("");
                }}
              >
                <span className="pre-tab-icon">
                  <Icon size={18} />
                </span>

                <span className="pre-tab-text">
                  <small>{doc.id}</small>

                  <strong>{doc.name}</strong>

                  <small>{docStatus}</small>
                </span>

                {isComplete && (
                  <CheckCircle2
                    className="pre-tab-check"
                    size={17}
                  />
                )}
              </button>
            );
          })}
        </aside>

        <main className="pre-form-card">

          <div className="pre-form-heading">
            <div className="pre-heading-icon">
              {ActiveIcon && <ActiveIcon size={21} />}
            </div>

            <div>
              <span>
                {activeDocument.id} DOCUMENT ·{" "}
                {isCreated
                  ? "CREATED BY EXPORTER"
                  : "RECEIVED DOCUMENT"}
              </span>

              <h3>{activeDocument.name}</h3>

              <p>{activeDocument.description}</p>
            </div>

            {(activeDocument.id === "E10" ||
              activeDocument.id === "E11") && (
              <button
                type="button"
                className="pre-back-btn"
                onClick={handleAutofill}
              >
                <RefreshCw size={15} />
                Autofill Details
              </button>
            )}
          </div>

          <div className="pre-status-row">
            <span>
              <Clock size={15} />
              Status: <strong>{currentStatus}</strong>
            </span>

            {activeRecord.fileName && (
              <span>
                <FileText size={15} />
                {activeRecord.fileName}
              </span>
            )}
          </div>

          {!isCreated &&
            currentStatus === "Not Started" && (
              <div className="pre-workflow-note">
                <AlertCircle size={17} />

                This document is issued by an external party.
                Submit the request details and upload the document
                after receiving it.
              </div>
            )}

          {!isCreated &&
            currentStatus === "Requested" && (
              <div className="pre-workflow-note">
                <Clock size={17} />

                Request details saved. Wait for the relevant party
                to issue the document, then upload the received file.
              </div>
            )}

          {!isCreated &&
            (currentStatus === "Uploaded" ||
              currentStatus === "Confirmed") && (
              <div className="pre-workflow-note">
                <FileCheck size={17} />

                Uploaded file attached. Manually verify the
                document details before confirming.
              </div>
            )}

          <form
            onSubmit={
              isCreated
                ? handleGenerate
                : currentStatus === "Not Started"
                  ? handleRequest
                  : event => {
                      event.preventDefault();

                      if (validateFields()) {
                        saveDocument(currentStatus);
                      }
                    }
            }
          >
            <div className="pre-fields-grid">
              {activeFields.map(renderField)}
            </div>

            {(activeDocument.id === "E10" ||
              activeDocument.id === "E11") &&
              renderProductLines()}

            {message && (
              <div
                className="pre-success-message"
                role="status"
              >
                {message.startsWith("Complete") ||
                message.startsWith("Enter") ||
                message.startsWith("Document") ||
                message.startsWith("Inspection") ||
                message.startsWith("At least") ||
                message.startsWith("Add") ||
                message.startsWith("Shipment") ||
                message.startsWith("Only") ||
                message.startsWith("File size") ||
                message.startsWith("Upload") ? (
                  <AlertCircle size={17} />
                ) : (
                  <CheckCircle2 size={17} />
                )}

                {message}
              </div>
            )}

            <div className="pre-form-actions">
              <span>
                <FileText size={15} />
                {activeDocument.id} · {activeDocument.name}
              </span>

              {isCreated ? (
                <button
                  type="submit"
                  className="pre-save-btn"
                >
                  <FileCheck size={16} />
                  Generate Document
                </button>
              ) : currentStatus === "Not Started" ? (
                <button
                  type="submit"
                  className="pre-save-btn"
                >
                  <Send size={16} />
                  Submit Request
                </button>
              ) : (
                <button
                  type="submit"
                  className="pre-save-btn"
                >
                  <Save size={16} />
                  Save Review Details
                </button>
              )}
            </div>
          </form>

          {!isCreated &&
            currentStatus === "Requested" && (
              <div className="pre-upload-section">
                <h4>
                  <Upload size={17} />
                  Upload Received Document
                </h4>

                <p>
                  Upload the confirmation or certificate received
                  from the external party.
                </p>

                <label className="pre-save-btn pre-upload-label">
                  <Upload size={16} />
                  Choose File

                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    onChange={handleUpload}
                    hidden
                  />
                </label>
              </div>
            )}

          {!isCreated &&
            currentStatus === "Uploaded" && (
              <div className="pre-upload-section">
                <h4>
                  <CheckCircle2 size={17} />
                  Review and Confirm
                </h4>

                <p>
                  Check the uploaded document against the details
                  above. Confirm only after verifying the information.
                </p>

                <button
                  type="button"
                  className="pre-save-btn"
                  onClick={handleConfirm}
                >
                  <CheckCircle2 size={16} />
                  Confirm Document
                </button>
              </div>
            )}

        </main>
      </div>

      <div className="pre-footer">
        <button
          type="button"
          className="pre-nav-btn"
          onClick={onPrevious}
        >
          <ArrowLeft size={16} />
          Previous: Orders & Contracts
        </button>

        <button
          type="button"
          className="pre-nav-btn pre-next-btn"
          onClick={onNext}
        >
          Next: Customs Clearance
          <ArrowRight size={16} />
        </button>
      </div>

    </div>
  );
}
