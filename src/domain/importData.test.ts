import { describe, expect, it } from "vitest";
import { applyImport, parseAndApplyImport } from "./importData";
import type { StoredData } from "../types";

const current: StoredData = {
  settings: { weightKg: 70 },
  workouts: [
    {
      id: "old",
      date: "2026-03-01",
      exercise: "スクワット",
      minutes: 20,
      intensity: "normal",
    },
  ],
};

function payload(overrides: Record<string, unknown> = {}) {
  return {
    settings: { weightKg: 60 },
    workouts: [
      {
        id: "run",
        date: "2026-04-01",
        exercise: " ランニング ",
        minutes: 30,
        intensity: "high",
        distanceKm: 5,
        calories: 999,
      },
    ],
    ...overrides,
  };
}

describe("applyImport", () => {
  it("成功したら既存データを残さず置き換え、カロリーは保存しない", () => {
    const result = applyImport(current, payload());
    expect(result.error).toBeNull();
    expect(result.data).not.toBe(current);
    expect(result.data).toEqual({
      settings: { weightKg: 60 },
      workouts: [
        {
          id: "run",
          date: "2026-04-01",
          exercise: "ランニング",
          minutes: 30,
          intensity: "high",
          distanceKm: 5,
        },
      ],
    });
    expect(current.workouts).toHaveLength(1);
    expect(current.settings.weightKg).toBe(70);
  });

  it("ランニング以外の距離は捨てる", () => {
    const result = applyImport(current, {
      settings: { weightKg: null },
      workouts: [
        {
          id: "bench",
          date: "2026-04-01",
          exercise: "ベンチプレス",
          minutes: 40,
          intensity: "light",
          distanceKm: 3,
        },
      ],
    });
    expect(result.error).toBeNull();
    expect(result.data.workouts[0].distanceKm).toBeUndefined();
    expect(result.data.settings.weightKg).toBeNull();
  });

  it("体重は空か正の数", () => {
    expect(applyImport(current, payload({ settings: { weightKg: "" } })).error).toBeNull();
    expect(applyImport(current, payload({ settings: {} })).data.settings.weightKg).toBeNull();
    expect(applyImport(current, payload({ settings: { weightKg: 0 } })).error).toBeTruthy();
    expect(applyImport(current, payload({ settings: { weightKg: -1 } })).error).toBeTruthy();
    expect(applyImport(current, payload({ settings: { weightKg: "70" } })).error).toBeTruthy();
  });

  it("不正な記録は何も置き換えない", () => {
    const cases = [
      payload({
        workouts: [{ id: "a", date: "2026-02-31", exercise: "スクワット", minutes: 10, intensity: "light" }],
      }),
      payload({
        workouts: [{ id: "a", date: "2026-04-01", exercise: "スクワット", minutes: 0, intensity: "light" }],
      }),
      payload({
        workouts: [{ id: "a", date: "2026-04-01", exercise: "スクワット", minutes: 10, intensity: "hard" }],
      }),
      payload({
        workouts: [{ id: "a", date: "2026-04-01", exercise: "ランニング", minutes: 10, intensity: "normal" }],
      }),
      payload({
        workouts: [
          { id: "a", date: "2026-04-01", exercise: "ランニング", minutes: 10, intensity: "normal", distanceKm: 0 },
        ],
      }),
      payload({
        workouts: [
          { id: "same", date: "2026-04-01", exercise: "腹筋", minutes: 10, intensity: "normal" },
          { id: "same", date: "2026-04-02", exercise: "腹筋", minutes: 10, intensity: "normal" },
        ],
      }),
    ];

    for (const raw of cases) {
      const snapshot = structuredClone(current);
      const result = applyImport(current, raw);
      expect(result.error).toBeTruthy();
      expect(result.data).toBe(current);
      expect(current).toEqual(snapshot);
    }
  });

  it("空白付きランニングは距離が必須", () => {
    const result = applyImport(current, {
      settings: { weightKg: 55 },
      workouts: [
        {
          id: "run",
          date: "2024-02-29",
          exercise: " ランニング",
          minutes: 10,
          intensity: "normal",
          distanceKm: 2,
        },
      ],
    });
    expect(result.error).toBeNull();
    expect(result.data.workouts[0].exercise).toBe("ランニング");
    expect(result.data.workouts[0].date).toBe("2024-02-29");
  });
});

describe("parseAndApplyImport", () => {
  it("JSONでなければ現在のデータを返す", () => {
    const result = parseAndApplyImport(current, "{");
    expect(result.error).toBe("JSONとして読み取れませんでした");
    expect(result.data).toBe(current);
  });

  it("空の記録への全置換は成功する", () => {
    const result = parseAndApplyImport(
      current,
      JSON.stringify({ settings: { weightKg: null }, workouts: [] }),
    );
    expect(result.error).toBeNull();
    expect(result.data.workouts).toEqual([]);
    expect(current.workouts).toHaveLength(1);
  });
});
