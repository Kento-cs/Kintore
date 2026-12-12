export const INTENSITIES = ["light", "normal", "high"] as const;

export type Intensity = (typeof INTENSITIES)[number];

export type Workout = {
  id: string;
  date: string;
  exercise: string;
  minutes: number;
  intensity: Intensity;
  distanceKm?: number;
};

export type Settings = {
  weightKg: number | null;
};

export type StoredData = {
  settings: Settings;
  workouts: Workout[];
};

export function isIntensity(value: unknown): value is Intensity {
  return (
    typeof value === "string" &&
    (INTENSITIES as readonly string[]).includes(value)
  );
}
