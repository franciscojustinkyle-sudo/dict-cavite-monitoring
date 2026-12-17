const pesoFmt = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

const numFmt = new Intl.NumberFormat("en-PH");

export const peso = (n) => pesoFmt.format(n || 0);
export const num = (n) => numFmt.format(n || 0);

export const pesoShort = (n) => {
  const v = n || 0;
  if (v >= 1e6) return `₱${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `₱${Math.round(v / 1e3)}K`;
  return `₱${v}`;
};

export const toISO = (d) => {
  const shifted = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 10);
};

export const isoToday = () => toISO(new Date());

export const addDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toISO(d);
};

export const daysFromToday = (iso) =>
  Math.round(
    (new Date(`${iso}T00:00:00`) - new Date(`${isoToday()}T00:00:00`)) /
      86400000,
  );

export const fmtDate = (iso) =>
  iso
    ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";

export const fmtDateTime = (timestamp) => {
  const date = new Date(timestamp);
  return Number.isFinite(date.getTime())
    ? date.toLocaleString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "Date unavailable";
};

export const statusKey = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
