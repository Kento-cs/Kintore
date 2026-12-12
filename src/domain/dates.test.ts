import { describe, expect, it } from "vitest";
import { formatLocalDate, parseLocalDate, recentLocalDates, todayLocalDate } from "./dates";

describe("formatLocalDate", () => {
  it("ローカルの早朝でもその日のままになる", () => {
    const morning = new Date(2026, 3, 1, 0, 30, 0, 0);
    expect(formatLocalDate(morning)).toBe("2026-04-01");
    expect(todayLocalDate(morning)).toBe("2026-04-01");

    // 日本のように UTC より進んだ地域では、toISOString() の日付は前日になる。
    if (morning.getTimezoneOffset() < 0) {
      expect(morning.toISOString().slice(0, 10)).toBe("2026-03-31");
      expect(formatLocalDate(morning)).not.toBe(morning.toISOString().slice(0, 10));
    }
  });

  it("ローカルの深夜も同じ暦日のまま", () => {
    const night = new Date(2026, 3, 1, 23, 30, 0, 0);
    expect(formatLocalDate(night)).toBe("2026-04-01");
  });

  it("月をゼロ埋めする", () => {
    expect(formatLocalDate(new Date(2026, 0, 5, 0, 30, 0))).toBe("2026-01-05");
  });
});

describe("parseLocalDate", () => {
  it("実在する日付だけ受け付ける", () => {
    expect(parseLocalDate("2024-02-29")).not.toBeNull();
    expect(parseLocalDate("2026-02-28")).not.toBeNull();
  });

  it("存在しない日付と形式違いを拒む", () => {
    expect(parseLocalDate("2026-02-29")).toBeNull();
    expect(parseLocalDate("2026-02-31")).toBeNull();
    expect(parseLocalDate("2026-04-31")).toBeNull();
    expect(parseLocalDate("2026-13-01")).toBeNull();
    expect(parseLocalDate("2026-4-01")).toBeNull();
    expect(parseLocalDate("2026/04/01")).toBeNull();
  });
});

describe("recentLocalDates", () => {
  it("月をまたぐ直近7日をローカル暦で作る", () => {
    const end = new Date(2026, 2, 1, 0, 30, 0, 0);
    expect(formatLocalDate(end)).toBe("2026-03-01");
    expect(recentLocalDates(end, 7)).toEqual([
      "2026-02-23",
      "2026-02-24",
      "2026-02-25",
      "2026-02-26",
      "2026-02-27",
      "2026-02-28",
      "2026-03-01",
    ]);
  });

  it("年をまたぐ", () => {
    const end = new Date(2026, 0, 1, 0, 5, 0, 0);
    expect(recentLocalDates(end, 3)).toEqual(["2025-12-30", "2025-12-31", "2026-01-01"]);
  });

  it("うるう日を含む", () => {
    const end = new Date(2024, 2, 1, 0, 30, 0, 0);
    const dates = recentLocalDates(end, 3);
    expect(dates).toEqual(["2024-02-28", "2024-02-29", "2024-03-01"]);
  });

  it("直近30日は月末をまたいで30件になる", () => {
    const end = new Date(2026, 2, 1, 0, 30, 0, 0);
    const dates = recentLocalDates(end, 30);
    expect(dates).toHaveLength(30);
    expect(dates[0]).toBe("2026-01-31");
    expect(dates.at(-1)).toBe("2026-03-01");
    expect(dates).toContain("2026-02-28");
  });
});
