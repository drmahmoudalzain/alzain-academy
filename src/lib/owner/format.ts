const numberFormat = new Intl.NumberFormat("ar-EG");
const relativeFormat = new Intl.RelativeTimeFormat("ar", { numeric: "auto" });
const absoluteFormat = new Intl.DateTimeFormat("ar-EG", {
  dateStyle: "medium",
  timeStyle: "short",
});
const dateFormat = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" });

export function formatCount(value: number | null): string {
  return value === null ? "—" : numberFormat.format(value);
}

/** تاريخ فقط للجداول والقوائم. */
export function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

/** تاريخ مطلق للعرض في التلميح أو لقارئ الشاشة. */
export function formatAbsoluteTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "بدون تاريخ" : absoluteFormat.format(date);
}

/** وقت نسبي بالعربية، ثم تاريخ مطلق بعد أسبوع. */
export function formatRelativeTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "بدون تاريخ";

  const diffMs = date.getTime() - Date.now();
  const minutes = Math.round(diffMs / 60_000);

  if (Math.abs(minutes) < 60) {
    return relativeFormat.format(minutes, "minute");
  }

  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) {
    return relativeFormat.format(hours, "hour");
  }

  const days = Math.round(hours / 24);
  if (Math.abs(days) < 7) {
    return relativeFormat.format(days, "day");
  }

  return absoluteFormat.format(date);
}
