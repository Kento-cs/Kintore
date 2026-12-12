import { emptyData } from "./domain/importData";
import { loadStoredData, type LoadResult } from "./domain/loadStored";
import type { StoredData } from "./types";

export const STORAGE_KEYS = {
  settings: "workout-log:settings",
  workouts: "workout-log:workouts",
  /** 読み込みで問題が見つかったときの、元の文字列の控え。 */
  backup: "workout-log:backup",
} as const;

type KeyValueStorage = Pick<Storage, "getItem" | "setItem">;

/** 保存データ本体（設定と記録）の、localStorage に入っているままの文字列。 */
export type RawSnapshot = { settings: string | null; workouts: string | null };

export type LoadedData = LoadResult & {
  /** 読み込んだときの文字列。保存時に、他のタブが書き換えていないかの比較に使う。読み取れなければ null。 */
  raw: RawSnapshot | null;
};

function sameRaw(a: RawSnapshot, b: RawSnapshot): boolean {
  return a.settings === b.settings && a.workouts === b.workouts;
}

export function loadData(storage: KeyValueStorage = localStorage): LoadedData {
  let settingsRaw: string | null;
  let workoutsRaw: string | null;
  try {
    settingsRaw = storage.getItem(STORAGE_KEYS.settings);
    workoutsRaw = storage.getItem(STORAGE_KEYS.workouts);
  } catch {
    return {
      data: emptyData(),
      invalidWorkouts: [],
      problems: ["ブラウザの保存領域を読み取れませんでした。"],
      raw: null,
    };
  }

  const result = loadStoredData(settingsRaw, workoutsRaw);
  if (result.problems.length > 0 || result.invalidWorkouts.length > 0) {
    backupRaw(storage, settingsRaw, workoutsRaw);
  }
  return { ...result, raw: { settings: settingsRaw, workouts: workoutsRaw } };
}

/**
 * 上書き保存で元の文字列が消えないよう、読み込んだままの形で控えておく。
 * 控えに失敗しても読み込みは続ける（保存前の確認で利用者に知らせる）。
 */
function backupRaw(
  storage: KeyValueStorage,
  settingsRaw: string | null,
  workoutsRaw: string | null,
): void {
  try {
    storage.setItem(
      STORAGE_KEYS.backup,
      JSON.stringify({ savedAt: new Date().toISOString(), settings: settingsRaw, workouts: workoutsRaw }),
    );
  } catch {
    // 容量不足などで控えられないことがある。
  }
}

export type SaveResult =
  | { ok: true; raw: RawSnapshot }
  /** expected と保存データが食い違った。別のタブが先に書き換えている。何も書いていない。 */
  | { ok: false; reason: "conflict" }
  | { ok: false; reason: "error"; message: string };

/**
 * 設定と記録を保存する。例外は投げない。
 * expected を渡すと、保存データがその内容のままのときだけ書く（別のタブの変更を上書きしない）。
 * 途中で失敗したら、両方のキーを保存前の値に戻す（体重だけ新しい、のような半端な状態を残さない）。
 */
export function saveData(
  data: StoredData,
  storage: KeyValueStorage & Partial<Pick<Storage, "removeItem">> = localStorage,
  expected?: RawSnapshot,
): SaveResult {
  const keys = [STORAGE_KEYS.settings, STORAGE_KEYS.workouts] as const;
  let previous: (string | null)[];
  try {
    previous = keys.map((key) => storage.getItem(key));
  } catch (error) {
    return { ok: false, reason: "error", message: saveErrorMessage(error) };
  }

  if (expected && !sameRaw(expected, { settings: previous[0], workouts: previous[1] })) {
    return { ok: false, reason: "conflict" };
  }

  const settingsText = JSON.stringify(data.settings);
  const workoutsText = JSON.stringify(data.workouts);
  try {
    storage.setItem(STORAGE_KEYS.settings, settingsText);
    storage.setItem(STORAGE_KEYS.workouts, workoutsText);
    return { ok: true, raw: { settings: settingsText, workouts: workoutsText } };
  } catch (error) {
    keys.forEach((key, index) => {
      try {
        const value = previous[index];
        if (value != null) storage.setItem(key, value);
        else storage.removeItem?.(key);
      } catch {
        // 戻せなかった場合も、次の読み込みで検証されるので全体は壊れない。
      }
    });
    return { ok: false, reason: "error", message: saveErrorMessage(error) };
  }
}

function saveErrorMessage(error: unknown): string {
  // DOMException は環境によって Error を継承しないので、name だけを見る。
  const name =
    typeof error === "object" && error !== null && "name" in error ? String(error.name) : "";
  if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED") {
    return "保存容量がいっぱいで保存できませんでした。設定タブでJSONを書き出してから、不要な記録を削除してください。";
  }
  return "ブラウザに保存できませんでした。プライベートブラウズでは保存できないことがあります。";
}
