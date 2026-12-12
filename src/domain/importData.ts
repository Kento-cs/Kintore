import { parseLocalDate } from "./dates";
import { isRunning } from "./running";
import {
  isIntensity,
  type Intensity,
  type StoredData,
  type Workout,
} from "../types";

export type ImportResult =
  | { ok: true; data: StoredData }
  | { ok: false; message: string };

export function emptyData(): StoredData {
  return { settings: { weightKg: null }, workouts: [] };
}

/** 成功時は読み込んだ内容だけで全置換する。失敗時は current をそのまま返す。 */
export function applyImport(
  current: StoredData,
  raw: unknown,
): { data: StoredData; error: string | null } {
  const result = validateImport(raw);
  if (!result.ok) return { data: current, error: result.message };
  return { data: result.data, error: null };
}

export function parseAndApplyImport(
  current: StoredData,
  text: string,
): { data: StoredData; error: string | null } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { data: current, error: "JSONとして読み取れませんでした" };
  }
  return applyImport(current, raw);
}

export function validateImport(raw: unknown): ImportResult {
  if (!isRecord(raw)) {
    return { ok: false, message: "データの形式が正しくありません" };
  }

  const settingsResult = parseSettings(raw.settings);
  if (!settingsResult.ok) return settingsResult;

  if (!Array.isArray(raw.workouts)) {
    return { ok: false, message: "記録の一覧がありません" };
  }

  const workouts: Workout[] = [];
  const seenIds = new Set<string>();

  for (let index = 0; index < raw.workouts.length; index += 1) {
    const parsed = parseWorkout(raw.workouts[index], index, seenIds);
    if (!parsed.ok) return parsed;
    seenIds.add(parsed.workout.id);
    workouts.push(parsed.workout);
  }

  return {
    ok: true,
    data: { settings: { weightKg: settingsResult.weightKg }, workouts },
  };
}

export function parseSettings(
  raw: unknown,
): { ok: true; weightKg: number | null } | { ok: false; message: string } {
  if (!isRecord(raw)) {
    return { ok: false, message: "設定の形式が正しくありません" };
  }
  if (!("weightKg" in raw) || raw.weightKg == null || raw.weightKg === "") {
    return { ok: true, weightKg: null };
  }
  if (typeof raw.weightKg !== "number" || !Number.isFinite(raw.weightKg) || raw.weightKg <= 0) {
    return { ok: false, message: "体重は空か、0より大きい数値にしてください" };
  }
  return { ok: true, weightKg: raw.weightKg };
}

export function parseWorkout(
  raw: unknown,
  index: number,
  seenIds: Set<string>,
): { ok: true; workout: Workout } | { ok: false; message: string } {
  const label = `記録${index + 1}件目`;
  if (!isRecord(raw)) {
    return { ok: false, message: `${label}: 形式が正しくありません` };
  }

  if (typeof raw.id !== "string" || raw.id.trim() === "") {
    return { ok: false, message: `${label}: id がありません` };
  }
  const id = raw.id.trim();
  if (seenIds.has(id)) {
    return { ok: false, message: `id が重複しています: ${id}` };
  }

  if (typeof raw.date !== "string" || !parseLocalDate(raw.date)) {
    return { ok: false, message: `${label}: 日付は YYYY-MM-DD 形式の実在する日付にしてください` };
  }

  if (typeof raw.exercise !== "string" || raw.exercise.trim() === "") {
    return { ok: false, message: `${label}: 種目名がありません` };
  }
  const exercise = raw.exercise.trim();

  if (typeof raw.minutes !== "number" || !Number.isFinite(raw.minutes) || raw.minutes <= 0) {
    return { ok: false, message: `${label}: 時間は0より大きい数値にしてください` };
  }

  if (!isIntensity(raw.intensity)) {
    return { ok: false, message: `${label}: 負荷は light / normal / high のいずれかにしてください` };
  }
  const intensity: Intensity = raw.intensity;

  const workout: Workout = {
    id,
    date: raw.date,
    exercise,
    minutes: raw.minutes,
    intensity,
  };

  if (isRunning(exercise)) {
    if (
      typeof raw.distanceKm !== "number" ||
      !Number.isFinite(raw.distanceKm) ||
      raw.distanceKm <= 0
    ) {
      return { ok: false, message: `${label}: ランニングの距離は0より大きい数値にしてください` };
    }
    workout.distanceKm = raw.distanceKm;
  }

  return { ok: true, workout };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
