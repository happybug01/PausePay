export interface AppInfo {
  packageName: string;
  label: string;
  icon: string | null;
}

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function filterApps<T extends { label: string; packageName: string }>(
  apps: T[],
  query: string,
): T[] {
  const q = normalizeText(query);
  if (!q) return apps;
  return apps.filter(
    (app) =>
      normalizeText(app.label).includes(q) ||
      app.packageName.toLowerCase().includes(q),
  );
}

export function sortApps<T extends { label: string }>(apps: T[]): T[] {
  return [...apps].sort((a, b) =>
    a.label.localeCompare(b.label, "fr", { sensitivity: "base" }),
  );
}
