export function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "0 min";
  const totalMin = Math.floor(ms / 60000);
  if (totalMin < 1) return "< 1 min";
  const hours = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

export function formatClock(timestampMs: number): string {
  const d = new Date(timestampMs);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}
