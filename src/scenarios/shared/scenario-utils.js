
export function normalizeTags(value = []) {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  return String(value)
    .split(/[,，\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}
