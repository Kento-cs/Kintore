import { isRunning } from "./running";
import type { Workout } from "../types";

/**
 * ランニングの消費カロリー。体重(kg) × 距離(km)。
 * 保存せず、表示のたびに現在の体重で計算する。
 */
export function runningCalories(
  weightKg: number | null,
  distanceKm: number,
): number | null {
  if (weightKg == null || !(weightKg > 0) || !(distanceKm > 0)) return null;
  return weightKg * distanceKm;
}

export function caloriesForWorkout(
  workout: Workout,
  weightKg: number | null,
): number | null {
  if (!isRunning(workout.exercise) || workout.distanceKm == null) return null;
  return runningCalories(weightKg, workout.distanceKm);
}

export function paceMinutesPerKm(
  minutes: number,
  distanceKm: number,
): number | null {
  if (!(minutes > 0) || !(distanceKm > 0)) return null;
  return minutes / distanceKm;
}

/** 4.5 分/km を「4分30秒/km」のように表示する。距離や時間が正でなければ null。 */
export function formatPace(minutes: number, distanceKm: number): string | null {
  const pace = paceMinutesPerKm(minutes, distanceKm);
  if (pace == null) return null;

  let wholeMinutes = Math.floor(pace);
  let seconds = Math.round((pace - wholeMinutes) * 60);
  if (seconds === 60) {
    wholeMinutes += 1;
    seconds = 0;
  }

  return `${wholeMinutes}分${String(seconds).padStart(2, "0")}秒/km`;
}
