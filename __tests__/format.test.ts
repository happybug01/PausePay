import { formatClock, formatDurationMs } from "../src/lib/format";

describe("formatDurationMs", () => {
  it("formate les minutes et les heures", () => {
    expect(formatDurationMs(0)).toBe("< 1 min");
    expect(formatDurationMs(30_000)).toBe("< 1 min");
    expect(formatDurationMs(5 * 60_000)).toBe("5 min");
    expect(formatDurationMs(60 * 60_000)).toBe("1 h");
    expect(formatDurationMs(90 * 60_000)).toBe("1 h 30 min");
    expect(formatDurationMs(-1)).toBe("0 min");
  });
});

describe("formatClock", () => {
  it("formate HH:MM avec zéros initiaux", () => {
    const d = new Date(2026, 10, 30, 9, 5);
    expect(formatClock(d.getTime())).toBe("09:05");
  });
});
