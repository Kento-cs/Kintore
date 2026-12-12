import { describe, expect, it } from "vitest";
import { loadData, saveData, STORAGE_KEYS } from "./storage";

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

const valid = {
  id: "a",
  date: "2026-04-01",
  exercise: "スクワット",
  minutes: 20,
  intensity: "normal",
};

function failingStorage(initial: Record<string, string>, failOnKey: string, errorName: string) {
  const base = memoryStorage(initial);
  return {
    map: base.map,
    getItem: base.getItem,
    setItem: (key: string, value: string) => {
      if (key === failOnKey) {
        const error = new Error("fail");
        error.name = errorName;
        throw error;
      }
      base.setItem(key, value);
    },
    removeItem: (key: string) => {
      base.map.delete(key);
    },
  };
}

describe("saveData", () => {
  const next = { settings: { weightKg: 70 }, workouts: [] };

  it("成功したら ok", () => {
    const storage = memoryStorage();
    expect(saveData(next, storage).ok).toBe(true);
    expect(storage.map.get(STORAGE_KEYS.settings)).toBe('{"weightKg":70}');
  });

  it("成功したら書いた文字列を返し、次の保存の比較に使える", () => {
    const storage = memoryStorage();
    const first = saveData(next, storage);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.raw).toEqual({ settings: '{"weightKg":70}', workouts: "[]" });
    expect(saveData({ ...next, settings: { weightKg: 71 } }, storage, first.raw).ok).toBe(true);
  });

  it("読み込んだ後に別のタブが書き換えていたら、何も書かずに conflict を返す", () => {
    const storage = memoryStorage({ [STORAGE_KEYS.workouts]: JSON.stringify([valid]) });
    const loaded = loadData(storage);
    // 別のタブが記録を追加した。
    const otherTab = JSON.stringify([valid, { ...valid, id: "b" }]);
    storage.setItem(STORAGE_KEYS.workouts, otherTab);

    const result = saveData(next, storage, loaded.raw ?? undefined);

    expect(result).toEqual({ ok: false, reason: "conflict" });
    expect(storage.map.get(STORAGE_KEYS.workouts)).toBe(otherTab);
    expect(storage.map.has(STORAGE_KEYS.settings)).toBe(false);
  });

  it("記録の保存で失敗したら、先に書いた設定も元に戻す", () => {
    const storage = failingStorage(
      {
        [STORAGE_KEYS.settings]: '{"weightKg":60}',
        [STORAGE_KEYS.workouts]: JSON.stringify([valid]),
      },
      STORAGE_KEYS.workouts,
      "QuotaExceededError",
    );

    const result = saveData(next, storage);

    expect(result).toMatchObject({ ok: false, reason: "error" });
    if (!result.ok && result.reason === "error") expect(result.message).toContain("容量");
    expect(storage.map.get(STORAGE_KEYS.settings)).toBe('{"weightKg":60}');
    expect(storage.map.get(STORAGE_KEYS.workouts)).toBe(JSON.stringify([valid]));
  });

  it("元が空なら、書きかけの設定を消して空に戻す", () => {
    const storage = failingStorage({}, STORAGE_KEYS.workouts, "SecurityError");
    const result = saveData(next, storage);
    expect(result).toMatchObject({ ok: false, reason: "error" });
    if (!result.ok && result.reason === "error") expect(result.message).toContain("プライベート");
    expect(storage.map.has(STORAGE_KEYS.settings)).toBe(false);
  });
});

describe("loadData", () => {
  it("問題がなければ控えを作らない", () => {
    const storage = memoryStorage({ [STORAGE_KEYS.workouts]: JSON.stringify([valid]) });
    const result = loadData(storage);
    expect(result.data.workouts).toHaveLength(1);
    expect(storage.map.has(STORAGE_KEYS.backup)).toBe(false);
  });

  it("不正な記録があれば、元の文字列を控えに残し、保存データ本体は書き換えない", () => {
    const workoutsRaw = JSON.stringify([valid, { id: "b" }]);
    const storage = memoryStorage({ [STORAGE_KEYS.workouts]: workoutsRaw });

    const result = loadData(storage);

    expect(result.data.workouts).toHaveLength(1);
    expect(result.invalidWorkouts).toHaveLength(1);
    expect(storage.map.get(STORAGE_KEYS.workouts)).toBe(workoutsRaw);
    const backup = JSON.parse(storage.map.get(STORAGE_KEYS.backup) ?? "null");
    expect(backup.workouts).toBe(workoutsRaw);
    expect(backup.settings).toBeNull();
  });

  it("読み取りで例外が出ても落ちずに問題として返す", () => {
    const storage = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {},
    };
    const result = loadData(storage);
    expect(result.data.workouts).toEqual([]);
    expect(result.problems).toHaveLength(1);
  });

  it("保存したものはそのまま読み戻せる", () => {
    const storage = memoryStorage();
    saveData(
      { settings: { weightKg: 60 }, workouts: [{ ...valid, intensity: "normal" }] },
      storage,
    );
    const result = loadData(storage);
    expect(result.data.settings.weightKg).toBe(60);
    expect(result.data.workouts).toHaveLength(1);
    expect(result.invalidWorkouts).toEqual([]);
  });
});
