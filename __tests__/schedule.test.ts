import {
  DAY_VALUES,
  calendarDayOfWeek,
  formatDateShort,
  formatHHMM,
  isWithinSchedule,
  parseHHMM,
  type Schedule,
} from "../src/lib/schedule";

const monday = new Date(2026, 10, 30, 10, 0); // lundi 30/11/2026 10:00

describe("calendarDayOfWeek (convention Calendar Android)", () => {
  it("mappe lundi -> 2 et dimanche -> 1", () => {
    expect(calendarDayOfWeek(monday)).toBe(2);
    expect(calendarDayOfWeek(new Date(2026, 10, 29, 12, 0))).toBe(1); // dimanche
  });
});

describe("parseHHMM / formatHHMM", () => {
  it("parse les heures valides", () => {
    expect(parseHHMM("22:00")).toBe(22 * 60);
    expect(parseHHMM("7:05")).toBe(7 * 60 + 5);
    expect(parseHHMM("00:00")).toBe(0);
  });

  it("rejette les formats invalides", () => {
    expect(parseHHMM("24:00")).toBeNull();
    expect(parseHHMM("12:60")).toBeNull();
    expect(parseHHMM("abc")).toBeNull();
    expect(parseHHMM("")).toBeNull();
  });

  it("formate avec deux chiffres", () => {
    expect(formatHHMM(22 * 60)).toBe("22:00");
    expect(formatHHMM(7 * 60 + 5)).toBe("07:05");
  });
});

describe("isWithinSchedule", () => {
  const base: Schedule = {
    enabled: true,
    days: [2], // lundi
    startMinutes: 9 * 60,
    endMinutes: 18 * 60,
  };

  it("accepte un lundi entre 09:00 et 18:00", () => {
    expect(isWithinSchedule(base, monday)).toBe(true);
  });

  it("refuse un autre jour", () => {
    const tuesday = new Date(2026, 11, 1, 10, 0);
    expect(isWithinSchedule(base, tuesday)).toBe(false);
  });

  it("refuse hors de la plage horaire", () => {
    const early = new Date(2026, 10, 30, 8, 59);
    const late = new Date(2026, 10, 30, 18, 1);
    expect(isWithinSchedule(base, early)).toBe(false);
    expect(isWithinSchedule(base, late)).toBe(false);
  });

  it("gère une plage de nuit (22:00 -> 07:00)", () => {
    const night: Schedule = {
      enabled: true,
      days: [2],
      startMinutes: 22 * 60,
      endMinutes: 7 * 60,
    };
    expect(isWithinSchedule(night, new Date(2026, 10, 30, 23, 30))).toBe(true);
    expect(isWithinSchedule(night, new Date(2026, 10, 30, 6, 0))).toBe(true);
    expect(isWithinSchedule(night, monday)).toBe(false); // 10:00 hors plage
  });

  it("désactivé = jamais actif", () => {
    expect(isWithinSchedule({ ...base, enabled: false }, monday)).toBe(false);
    expect(isWithinSchedule({ ...base, days: [] }, monday)).toBe(false);
  });
});

describe("DAY_VALUES / formatDateShort", () => {
  it("7 jours, lundi en premier, dimanche = 1", () => {
    expect(DAY_VALUES).toHaveLength(7);
    expect(DAY_VALUES[0]).toBe(2);
    expect(DAY_VALUES[6]).toBe(1);
  });

  it("formate une date ISO en JJ/MM", () => {
    expect(formatDateShort("2026-11-30")).toBe("30/11");
  });
});
