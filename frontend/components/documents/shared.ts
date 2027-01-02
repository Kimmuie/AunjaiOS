export type DocumentKind = "Quotation" | "Receipt";
export type CustomerType = "Individual" | "Company";

export const documentTitles = {
  Quotation: { thai: "ใบเสนอราคา", english: "QUOTATION" },
  Receipt: { thai: "ใบเสร็จรับเงิน", english: "RECEIPT" },
};

export type NoteColor = "Red" | "Green" | "Yellow" | "Navy";
export type Note = { text: string; color: NoteColor };
export type NotePreset = Note & { id: string };

export const noteColors: Record<NoteColor, { label: string; text: string; dot: string }> = {
  Red: { label: "แดง", text: "text-red", dot: "bg-red" },
  Green: { label: "เขียว", text: "text-green", dot: "bg-green" },
  Yellow: { label: "เหลือง", text: "text-yellow", dot: "bg-yellow" },
  Navy: { label: "กรมท่า", text: "text-navy", dot: "bg-navy" },
};

/** The seller printed on a document: one per customer type, edited in the settings page. */
export type BusinessProfile = {
  customerType: CustomerType; name: string; address: string | null; taxId: string | null; phone: string | null; lineId: string | null;
  logoUrl: string | null; bankCode: string | null; accountName: string | null; accountNumber: string | null;
  qrUrl: string | null;
  cardUrl: string | null; // stamp card background
  stampUrl: string | null; // picture on the stamp and reward boxes
};

// `color` is the bank's own brand colour, so it is not part of the app theme.
export const banks: Record<string, { name: string; color: string }> = {
  SCB: { name: "ไทยพาณิชย์", color: "#4e2a84" },
  KBANK: { name: "กสิกรไทย", color: "#138f2d" },
  BBL: { name: "กรุงเทพ", color: "#1e4598" },
  KTB: { name: "กรุงไทย", color: "#0070ba" },
  BAY: { name: "กรุงศรีอยุธยา", color: "#8a6300" },
  TTB: { name: "ทหารไทยธนชาต", color: "#0b1849" },
  GSB: { name: "ออมสิน", color: "#c2186b" },
};

/** The stamp card has a built-in background until another one is uploaded. */
export const cardOf = (p: BusinessProfile | undefined, type: CustomerType) =>
  p?.cardUrl ?? (type === "Company" ? "/card-company.jpg" : "/card-individual.jpg");

/** The shop (individual customers) has the app logo until another one is uploaded. */
export const logoOf = (p: BusinessProfile) => p.logoUrl ?? (p.customerType === "Individual" ? "/logo.png" : null);