import { describe, expect, it } from "vitest";
import { createFallbackId, createIdWith } from "./id";

describe("createIdWith", () => {
  it("randomUUID が使えればその値を返す", () => {
    expect(createIdWith(() => "fixed-id")).toBe("fixed-id");
  });

  it("randomUUID が無い、または例外なら代わりの id を返す", () => {
    expect(createIdWith(undefined)).toMatch(/^[0-9a-z]+-[0-9a-z]+$/);
    expect(
      createIdWith(() => {
        throw new Error("insecure context");
      }),
    ).toMatch(/^[0-9a-z]+-[0-9a-z]+$/);
  });

  it("代わりの id は時刻と乱数から安定して作れる", () => {
    expect(createFallbackId(1_700_000_000_000, 0.123456789)).toBe(
      createFallbackId(1_700_000_000_000, 0.123456789),
    );
    expect(createFallbackId(1_700_000_000_000, 0.123456789)).not.toBe(
      createFallbackId(1_700_000_000_001, 0.987654321),
    );
  });
});
