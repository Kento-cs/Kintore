import { parseLocalDate } from "./dates";
import type { WorkoutInput } from "./form";
import { emptyData, isRecord, parseSettings, parseWorkout } from "./importData";
import { isIntensity, type StoredData } from "../types";

/** 保存データの中で、検証に通らなかった記録 1 件。再入力の下書きを持つ。 */
export type InvalidWorkout = {
  /** 保存データの workouts 配列での位置（0 始まり）。 */
  index: number;
  message: string;
  /** 一覧に出す、元の記録の要約。 */
  summary: string;
  /** 再入力フォームの初期値。使える値だけ入れる。 */
  draft: WorkoutInput;
};

export type LoadResult = {
  data: StoredData;
  /** 個別に直せる記録。 */
  invalidWorkouts: InvalidWorkout[];
  /** 記録単位では直せない問題（JSON が壊れている、体重の設定が不正など）。 */
  problems: string[];
};

/**
 * localStorage の生の文字列から読み込む。
 * 1 件でも不正な記録があっても全体を捨てず、正しい記録は残し、不正な記録は別に返す。
 */
export function loadStoredData(
  settingsRaw: string | null,
  workoutsRaw: string | null,
): LoadResult {
  const data = emptyData();
  const invalidWorkouts: InvalidWorkout[] = [];
  const problems: string[] = [];

  if (settingsRaw != null) {
    const settings = parseJson(settingsRaw);
    const result = settings.ok ? parseSettings(settings.value) : null;
    if (result?.ok) {
      data.settings.weightKg = result.weightKg;
    } else {
      problems.push("体重の設定を読み取れませんでした。設定タブで体重を登録し直してください。");
    }
  }

  if (workoutsRaw != null) {
    const workouts = parseJson(workoutsRaw);
    if (!workouts.ok || !Array.isArray(workouts.value)) {
      problems.push(
        "記録データ全体を読み取れなかったため、1件も表示できません。元のデータはバックアップに残しています。",
      );
    } else {
      const seenIds = new Set<string>();
      workouts.value.forEach((raw: unknown, index: number) => {
        const parsed = parseWorkout(raw, index, seenIds);
        if (parsed.ok) {
          seenIds.add(parsed.workout.id);
          data.workouts.push(parsed.workout);
        } else {
          invalidWorkouts.push({
            index,
            message: parsed.message,
            summary: summarizeRaw(raw),
            draft: draftFromRaw(raw),
          });
        }
      });
    }
  }

  return { data, invalidWorkouts, problems };
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

/** 元の値のうち、フォームに入れられるものだけを下書きにする。 */
export function draftFromRaw(raw: unknown): WorkoutInput {
  const record = isRecord(raw) ? raw : {};
  return {
    date: typeof record.date === "string" && parseLocalDate(record.date) ? record.date : "",
    exercise: typeof record.exercise === "string" ? record.exercise.trim() : "",
    minutes: numberText(record.minutes),
    intensity: isIntensity(record.intensity) ? record.intensity : "",
    distanceKm: numberText(record.distanceKm),
  };
}

function numberText(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string") return value.trim();
  return "";
}

function summarizeRaw(raw: unknown): string {
  if (!isRecord(raw)) return "（内容を読み取れません）";
  const parts = [raw.date, raw.exercise, raw.minutes == null ? null : `${String(raw.minutes)}分`]
    .filter((part) => part != null && String(part).trim() !== "")
    .map((part) => String(part).trim());
  return parts.length > 0 ? parts.join(" / ") : "（内容がありません）";
}
