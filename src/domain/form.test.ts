import { describe, expect, it } from "vitest";
import { parseWeightInput, parseWorkoutForm } from "./form";

const valid = {
  date: "2026-04-01",
  exercise: "ベンチプレス",
  minutes: "40",
  intensity: "high",
  distanceKm: "",
};

describe("parseWorkoutForm", () => {
  it("正の時間だけ保存できる形にする", () => {
    const result = parseWorkoutForm(valid);
    expect(result).toEqual({
      ok: true,
      value: {
        date: "2026-04-01",
        exercise: "ベンチプレス",
        minutes: 40,
        intensity: "high",
      },
    });
  });

  it("時間の空・0・負はエラーにして値を返さない", () => {
    expect(parseWorkoutForm({ ...valid, minutes: "" }).ok).toBe(false);
    expect(parseWorkoutForm({ ...valid, minutes: "0" }).ok).toBe(false);
    expect(parseWorkoutForm({ ...valid, minutes: "-5" }).ok).toBe(false);
    const result = parseWorkoutForm({ ...valid, minutes: "abc" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.minutes).toBeTruthy();
  });

  it("ランニングは前後の空白を除いて判定し、距離が必須", () => {
    const missing = parseWorkoutForm({
      ...valid,
      exercise: " ランニング ",
      distanceKm: "",
    });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.errors.distanceKm).toBeTruthy();

    const zero = parseWorkoutForm({
      ...valid,
      exercise: "ランニング",
      distanceKm: "0",
    });
    expect(zero.ok).toBe(false);

    const saved = parseWorkoutForm({
      ...valid,
      exercise: " ランニング ",
      minutes: "30",
      distanceKm: "5.5",
      intensity: "normal",
    });
    expect(saved).toEqual({
      ok: true,
      value: {
        date: "2026-04-01",
        exercise: "ランニング",
        minutes: 30,
        intensity: "normal",
        distanceKm: 5.5,
      },
    });
  });

  it("ランニング以外は距離を保存しない", () => {
    const result = parseWorkoutForm({ ...valid, distanceKm: "3" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.distanceKm).toBeUndefined();
  });

  it("存在しない日付は保存しない", () => {
    expect(parseWorkoutForm({ ...valid, date: "2026-02-31" }).ok).toBe(false);
    expect(parseWorkoutForm({ ...valid, date: "" }).ok).toBe(false);
  });
});

describe("parseWeightInput", () => {
  it("正の数だけ受け付ける", () => {
    expect(parseWeightInput("70.5")).toEqual({ ok: true, weightKg: 70.5 });
    expect(parseWeightInput("")).toMatchObject({ ok: false });
    expect(parseWeightInput("0")).toMatchObject({ ok: false });
    expect(parseWeightInput("-3")).toMatchObject({ ok: false });
    expect(parseWeightInput("abc")).toMatchObject({ ok: false });
  });
});
