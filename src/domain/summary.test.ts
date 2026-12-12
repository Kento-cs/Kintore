import { describe, expect, it } from "vitest";
import { formatLocalDate } from "./dates";
import { runningCalorieSeries, summarizeDays } from "./summary";
import type { Workout } from "../types";

function workout(partial: Partial<Workout> & Pick<Workout, "id" | "exercise" | "date">): Workout {
  return {
    minutes: 30,
    intensity: "normal",
    ...partial,
  };
}

describe("summarizeDays", () => {
  const workouts: Workout[] = [
    workout({
      id: "run-a",
      date: "2026-04-01",
      exercise: "ランニング",
      minutes: 30,
      distanceKm: 5,
    }),
    workout({
      id: "bench",
      date: "2026-04-01",
      exercise: "ベンチプレス",
      minutes: 40,
      intensity: "high",
      distanceKm: 99,
    }),
    workout({
      id: "run-b",
      date: "2026-04-01",
      exercise: " ランニング ",
      minutes: 20,
      distanceKm: 3,
      intensity: "light",
    }),
    workout({
      id: "squat",
      date: "2026-03-31",
      exercise: "スクワット",
      minutes: 25,
    }),
  ];

  it("種目が混在しても合計時間と、ランニングだけの距離・カロリーを集計する", () => {
    const [april, march] = summarizeDays(workouts, 70);
    expect(april.date).toBe("2026-04-01");
    expect(april.totalMinutes).toBe(90);
    expect(april.runningDistanceKm).toBe(8);
    expect(april.runningCalories).toBe(560);
    expect(april.workouts.map((item) => item.id)).toEqual(["run-b", "bench", "run-a"]);

    expect(march.totalMinutes).toBe(25);
    expect(march.runningDistanceKm).toBe(0);
    expect(march.runningCalories).toBeNull();
  });

  it("体重を変えると過去のランニングも再計算される", () => {
    expect(summarizeDays(workouts, 60)[0].runningCalories).toBe(480);
    expect(summarizeDays(workouts, 70)[0].runningCalories).toBe(560);
  });

  it("体重が未設定のときカロリーは出さない", () => {
    const [april] = summarizeDays(workouts, null);
    expect(april.runningDistanceKm).toBe(8);
    expect(april.runningCalories).toBeNull();
  });
});

describe("runningCalorieSeries", () => {
  it("早朝のローカル日付を終端にし、欠けた日は0、範囲外は含まない", () => {
    const end = new Date(2026, 3, 1, 0, 30, 0, 0);
    expect(formatLocalDate(end)).toBe("2026-04-01");

    const workouts: Workout[] = [
      workout({ id: "in", date: "2026-04-01", exercise: "ランニング", distanceKm: 5, minutes: 30 }),
      workout({ id: "prev", date: "2026-03-31", exercise: "ランニング", distanceKm: 3, minutes: 20 }),
      workout({
        id: "out",
        date: "2026-03-25",
        exercise: "ランニング",
        distanceKm: 10,
        minutes: 60,
      }),
      workout({
        id: "bench",
        date: "2026-04-01",
        exercise: "ベンチプレス",
        minutes: 40,
        distanceKm: 10,
      }),
    ];

    const series = runningCalorieSeries(workouts, 60, end, 7);
    expect(series).toHaveLength(7);
    expect(series[0].date).toBe("2026-03-26");
    expect(series.at(-1)?.date).toBe("2026-04-01");
    expect(series.at(-1)?.calories).toBe(300);
    expect(series.at(-2)).toEqual({ date: "2026-03-31", calories: 180 });
    expect(series.slice(0, 5).every((point) => point.calories === 0)).toBe(true);
    expect(series.some((point) => point.date === "2026-03-25")).toBe(false);
  });

  it("直近30日も同じ日付関数で作り、体重が無いときは0", () => {
    const end = new Date(2026, 2, 1, 0, 30, 0, 0);
    const series = runningCalorieSeries(
      [workout({ id: "run", date: "2026-03-01", exercise: "ランニング", distanceKm: 4 })],
      null,
      end,
      30,
    );
    expect(series).toHaveLength(30);
    expect(series[0].date).toBe("2026-01-31");
    expect(series.at(-1)).toEqual({ date: "2026-03-01", calories: 0 });
  });

  it("体重を変えると系列のカロリーも変わる", () => {
    const end = new Date(2026, 3, 1, 12, 0, 0, 0);
    const workouts = [
      workout({ id: "run", date: "2026-04-01", exercise: "ランニング", distanceKm: 2 }),
    ];
    expect(runningCalorieSeries(workouts, 50, end, 7).at(-1)?.calories).toBe(100);
    expect(runningCalorieSeries(workouts, 80, end, 7).at(-1)?.calories).toBe(160);
  });
});
