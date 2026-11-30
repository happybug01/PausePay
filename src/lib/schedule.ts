export interface Schedule {
  enabled: boolean;
  days: number[];
  startMinutes: number;
  endMinutes: number;
}

export const DAY_LABELS = ["L", "M", "M", "J", "V", "S", "D"];

export const DAY_VALUES = [2, 3, 4, 5, 6, 7, 1];

export function calendarDayOfWeek(date: Date): number {
  const jsDay = date.getDay();
  return jsDay === 0 ? 1 : jsDay + 1;
}

export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function isWithinSchedule(
  schedule: Schedule,
  date: Date = new Date(),
): boolean {
  if (!schedule.enabled || schedule.days.length === 0) return false;
  if (!schedule.days.includes(calendarDayOfWeek(date))) return false;
  const minutes = minutesOfDay(date);
  const { startMinutes, endMinutes } = schedule;
  if (startMinutes <= endMinutes) {
    return minutes >= startMinutes && minutes <= endMinutes;
  }
  return minutes >= startMinutes || minutes <= endMinutes;
}

export function parseHHMM(text: string): number | null {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(text.trim());
  if (!match) return null;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
}

export function formatHHMM(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatDateShort(isoDate: string): string {
  const [, m, d] = isoDate.split("-").map(Number);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}
