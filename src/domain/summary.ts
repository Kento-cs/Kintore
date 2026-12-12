import { caloriesForWorkout } from "./calories";
import { recentLocalDates } from "./dates";
import { isRunning } from "./running";
import type { Workout } from "../types";

export type DaySummary = {
  date: string;
  workouts: Workout[];
  totalMinutes: number;
  runningDistanceKm: number;
  /** ランニングがあり体重があるときだけ数値。体重がなければ null。ランニングがなければ null。 */
  runningCalories: number | null;
};

export type CaloriePoint = {
  date: string;
  calories: number;
};

export function summarizeDays(
  workouts: Workout[],
  weightKg: number | null,
): DaySummary[] {
  const groups = new Map<string, Workout[]>();
  for (const workout of workouts) {
    const list = groups.get(workout.date);
    if (list) list.push(workout);
    else groups.set(workout.date, [workout]);
  }

  return [...groups.keys()]
    .sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))
    .map((date) => {
      const dayWorkouts = groups.get(date) ?? [];
      let totalMinutes = 0;
      let runningDistanceKm = 0;
      let runningCalories = 0;
      let hasRunning = false;

      for (const workout of dayWorkouts) {
        totalMinutes += workout.minutes;
        if (!isRunning(workout.exercise) || !(workout.distanceKm && workout.distanceKm > 0)) {
          continue;
        }
        hasRunning = true;
        runningDistanceKm += workout.distanceKm;
        const calories = caloriesForWorkout(workout, weightKg);
        if (calories != null) runningCalories += calories;
      }

      return {
        date,
        workouts: dayWorkouts.slice().reverse(),
        totalMinutes,
        runningDistanceKm,
        runningCalories: !hasRunning || weightKg == null || !(weightKg > 0) ? null : runningCalories,
      };
    });
}

/**
 * 直近 days 日のランニング消費カロリー。欠けた日は 0。
 * 体重が未設定のときは全日 0（カロリーを保存していないため、体重が決まらないと計算できない）。
 */
export function runningCalorieSeries(
  workouts: Workout[],
  weightKg: number | null,
  end: Date,
  days: number,
): CaloriePoint[] {
  const totals = new Map<string, number>();

  for (const workout of workouts) {
    const calories = caloriesForWorkout(workout, weightKg);
    if (calories == null) continue;
    totals.set(workout.date, (totals.get(workout.date) ?? 0) + calories);
  }

  return recentLocalDates(end, days).map((date) => ({
    date,
    calories: totals.get(date) ?? 0,
  }));
}
