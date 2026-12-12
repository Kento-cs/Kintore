import { describe, expect, it } from "vitest";
import { caloriesForWorkout, formatPace, runningCalories } from "./calories";
import type { Workout } from "../types";

function workout(partial: Partial<Workout> & Pick<Workout, "exercise">): Workout {
  return {
    id: "1",
    date: "2026-04-01",
    minutes: 30,
    intensity: "normal",
    ...partial,
  };
}

describe("runningCalories", () => {
  it("体重 × 距離で計算する", () => {
    expect(runningCalories(70, 5)).toBe(350);
    expect(runningCalories(62.5, 4)).toBe(250);
  });

  it("体重が無い、0以下、距離が0以下なら計算しない", () => {
    expect(runningCalories(null, 5)).toBeNull();
    expect(runningCalories(0, 5)).toBeNull();
    expect(runningCalories(-1, 5)).toBeNull();
    expect(runningCalories(70, 0)).toBeNull();
  });
});

describe("caloriesForWorkout", () => {
  it("ランニング以外は距離があってもカロリーを出さない", () => {
    expect(
      caloriesForWorkout(workout({ exercise: "ベンチプレス", distanceKm: 10 }), 70),
    ).toBeNull();
  });

  it("空白付きのランニングは現在の体重で計算する", () => {
    const run = workout({ exercise: " ランニング ", distanceKm: 5 });
    expect(caloriesForWorkout(run, 60)).toBe(300);
    expect(caloriesForWorkout(run, 70)).toBe(350);
  });

  it("体重が未設定ならランニングでも null", () => {
    expect(caloriesForWorkout(workout({ exercise: "ランニング", distanceKm: 5 }), null)).toBeNull();
  });
});

describe("formatPace", () => {
  it("分/km を分と秒で表示する", () => {
    expect(formatPace(45, 10)).toBe("4分30秒/km");
    expect(formatPace(10, 3)).toBe("3分20秒/km");
    expect(formatPace(30, 5)).toBe("6分00秒/km");
  });

  it("秒の四捨五入が60になるときは分に繰り上げる", () => {
    expect(formatPace(2, 1.001)).toBe("2分00秒/km");
  });

  it("時間や距離が正でなければ計算しない", () => {
    expect(formatPace(0, 5)).toBeNull();
    expect(formatPace(30, 0)).toBeNull();
    expect(formatPace(-1, 5)).toBeNull();
  });
});
