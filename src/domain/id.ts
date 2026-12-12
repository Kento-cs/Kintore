/**
 * crypto.randomUUID はセキュアコンテキスト限定。
 * スマホから LAN の http で開くと使えないことがあるので、失敗したら時刻と乱数で作る。
 */
export function createId(): string {
  return createIdWith(readRandomUUID());
}

export function createIdWith(randomUUID: (() => string) | undefined): string {
  if (randomUUID) {
    try {
      const id = randomUUID();
      if (typeof id === "string" && id.length > 0) return id;
    } catch {
      // 非セキュアな http では randomUUID が例外になることがある。
    }
  }
  return createFallbackId();
}

export function createFallbackId(now: number = Date.now(), random: number = Math.random()): string {
  const time = now.toString(36);
  const noise = random.toString(36).slice(2, 12).padEnd(8, "0");
  return `${time}-${noise}`;
}

function readRandomUUID(): (() => string) | undefined {
  if (typeof crypto === "undefined" || typeof crypto.randomUUID !== "function") {
    return undefined;
  }
  return () => crypto.randomUUID();
}
