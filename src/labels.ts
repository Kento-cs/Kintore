import type { Intensity } from "./types";

export const EXERCISE_SUGGESTIONS = [
  "ベンチプレス",
  "スクワット",
  "デッドリフト",
  "懸垂",
  "腕立て",
  "腹筋",
  "ランニング",
] as const;

export const INTENSITY_LABELS: Record<Intensity, string> = {
  light: "軽い",
  normal: "普通",
  high: "高い",
};
