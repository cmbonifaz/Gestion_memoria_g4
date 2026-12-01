export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "-";
  if (Number.isInteger(value)) return String(value);
  return Number(value.toFixed(2)).toLocaleString("es-ES", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function formatMB(value: number): string {
  return `${formatNumber(value)} MB`;
}

export function formatGB(value: number): string {
  return `${formatNumber(value)} GB`;
}

export function formatBytes(value: number): string {
  return `${formatNumber(value)} B`;
}
