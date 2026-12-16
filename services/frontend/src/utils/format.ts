export function formatPrice(value: string | number): string {
  const num = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(num)) return "—";
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";

  let normalized = digits;
  if (normalized.startsWith("8")) {
    normalized = "7" + normalized.slice(1);
  }
  if (!normalized.startsWith("7")) {
    normalized = "7" + normalized;
  }
  normalized = normalized.slice(0, 11);

  let result = "+7";
  if (normalized.length > 1) {
    result += ` (${normalized.slice(1, 4)}`;
  }
  if (normalized.length >= 4) {
    result += ")";
  }
  if (normalized.length > 4) {
    result += ` ${normalized.slice(4, 7)}`;
  }
  if (normalized.length > 7) {
    result += `-${normalized.slice(7, 9)}`;
  }
  if (normalized.length > 9) {
    result += `-${normalized.slice(9, 11)}`;
  }
  return result;
}
