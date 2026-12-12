import { parseLocalDate } from "./dates";
import { isRunning } from "./running";
import { isIntensity, type Intensity, type Workout } from "../types";

export type WorkoutInput = {
  date: string;
  exercise: string;
  minutes: string;
  intensity: string;
  distanceKm: string;
};

export type WorkoutFieldErrors = {
  date?: string;
  exercise?: string;
  minutes?: string;
  intensity?: string;
  distanceKm?: string;
};

export type ParsedWorkout = Omit<Workout, "id">;

export function workoutToInput(workout: Workout): WorkoutInput {
  return {
    date: workout.date,
    exercise: workout.exercise,
    minutes: String(workout.minutes),
    intensity: workout.intensity,
    distanceKm: workout.distanceKm != null ? String(workout.distanceKm) : "",
  };
}

export function parsePositiveNumber(raw: string): number | null {
  const text = raw.trim();
  if (!text) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}

export function parseWorkoutForm(
  input: WorkoutInput,
): { ok: true; value: ParsedWorkout } | { ok: false; errors: WorkoutFieldErrors } {
  const errors: WorkoutFieldErrors = {};
  const exercise = input.exercise.trim();

  if (!parseLocalDate(input.date)) {
    errors.date = "日付を正しく入力してください";
  }
  if (!exercise) {
    errors.exercise = "種目名を入力してください";
  }

  const minutes = parsePositiveNumber(input.minutes);
  if (!input.minutes.trim()) {
    errors.minutes = "時間を入力してください";
  } else if (minutes == null) {
    errors.minutes = "時間は0より大きい数値を入力してください";
  }

  if (!isIntensity(input.intensity)) {
    errors.intensity = "負荷を選んでください";
  }

  const running = isRunning(input.exercise);
  let distanceKm: number | null = null;
  if (running) {
    distanceKm = parsePositiveNumber(input.distanceKm);
    if (!input.distanceKm.trim()) {
      errors.distanceKm = "距離を入力してください";
    } else if (distanceKm == null) {
      errors.distanceKm = "距離は0より大きい数値を入力してください";
    }
  }

  if (
    errors.date ||
    errors.exercise ||
    errors.minutes ||
    errors.intensity ||
    errors.distanceKm ||
    minutes == null ||
    !isIntensity(input.intensity)
  ) {
    return { ok: false, errors };
  }

  const value: ParsedWorkout = {
    date: input.date,
    exercise,
    minutes,
    intensity: input.intensity as Intensity,
  };
  if (running && distanceKm != null) {
    value.distanceKm = distanceKm;
  }
  return { ok: true, value };
}

export function parseWeightInput(
  raw: string,
): { ok: true; weightKg: number } | { ok: false; error: string } {
  if (!raw.trim()) {
    return { ok: false, error: "体重を入力してください" };
  }
  const weightKg = parsePositiveNumber(raw);
  if (weightKg == null) {
    return { ok: false, error: "体重は0より大きい数値を入力してください" };
  }
  return { ok: true, weightKg };
}
