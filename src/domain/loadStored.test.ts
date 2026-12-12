import { describe, expect, it } from "vitest";
import { draftFromRaw, loadStoredData } from "./loadStored";

const valid = {
  id: "a",
  date: "2026-04-01",
  exercise: "スクワット",
  minutes: 20,
  intensity: "normal",
};

describe("loadStoredData", () => {
  it("何も保存されていなければ空で、問題もない", () => {
    expect(loadStoredData(null, null)).toEqual({
      data: { settings: { weightKg: null }, workouts: [] },
      invalidWorkouts: [],
      problems: [],
    });
  });

  it("不正な記録があっても、正しい記録は捨てずに残す", () => {
    const workouts = [
      valid,
      { id: "b", date: "2026-02-30", exercise: "ランニング", minutes: 30, intensity: "high", distanceKm: 5 },
      { ...valid, id: "c", date: "2026-04-02" },
    ];
    const result = loadStoredData(JSON.stringify({ weightKg: 60 }), JSON.stringify(workouts));

    expect(result.data.settings.weightKg).toBe(60);
    expect(result.data.workouts.map((workout) => workout.id)).toEqual(["a", "c"]);
    expect(result.problems).toEqual([]);
    expect(result.invalidWorkouts).toHaveLength(1);
    expect(result.invalidWorkouts[0].index).toBe(1);
    expect(result.invalidWorkouts[0].message).toContain("記録2件目");
    expect(result.invalidWorkouts[0].summary).toBe("2026-02-30 / ランニング / 30分");
  });

  it("id が重複した記録は、2件目を不正として分ける", () => {
    const result = loadStoredData(null, JSON.stringify([valid, valid]));
    expect(result.data.workouts).toHaveLength(1);
    expect(result.invalidWorkouts).toHaveLength(1);
    expect(result.invalidWorkouts[0].message).toContain("重複");
  });

  it("記録データの JSON が壊れていたら、記録単位では直せない問題として返す", () => {
    const result = loadStoredData(null, "[{ broken");
    expect(result.data.workouts).toEqual([]);
    expect(result.invalidWorkouts).toEqual([]);
    expect(result.problems).toHaveLength(1);
  });

  it("記録データが配列でなければ問題として返す", () => {
    expect(loadStoredData(null, JSON.stringify({ a: 1 })).problems).toHaveLength(1);
  });

  it("体重の設定が不正なら体重は未設定にして、問題として返す（記録は残す）", () => {
    const result = loadStoredData(JSON.stringify({ weightKg: -1 }), JSON.stringify([valid]));
    expect(result.data.settings.weightKg).toBeNull();
    expect(result.data.workouts).toHaveLength(1);
    expect(result.problems).toHaveLength(1);
  });
});

describe("draftFromRaw", () => {
  it("使える値だけを下書きに入れる", () => {
    expect(
      draftFromRaw({
        date: "2026-02-30",
        exercise: " ランニング ",
        minutes: 30,
        intensity: "extreme",
        distanceKm: "5",
      }),
    ).toEqual({
      date: "",
      exercise: "ランニング",
      minutes: "30",
      intensity: "",
      distanceKm: "5",
    });
  });

  it("オブジェクトでなければ空の下書き", () => {
    expect(draftFromRaw("oops")).toEqual({
      date: "",
      exercise: "",
      minutes: "",
      intensity: "",
      distanceKm: "",
    });
  });
});
