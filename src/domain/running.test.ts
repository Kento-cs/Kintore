import { describe, expect, it } from "vitest";
import { isRunning } from "./running";

describe("isRunning", () => {
  it("前後の空白を除いてから比較する", () => {
    expect(isRunning("ランニング")).toBe(true);
    expect(isRunning(" ランニング")).toBe(true);
    expect(isRunning("ランニング ")).toBe(true);
    expect(isRunning(" ランニング ")).toBe(true);
  });

  it("別の種目はランニングにしない", () => {
    expect(isRunning("ジョギング")).toBe(false);
    expect(isRunning("ベンチプレス")).toBe(false);
    expect(isRunning("")).toBe(false);
    expect(isRunning("   ")).toBe(false);
  });
});
