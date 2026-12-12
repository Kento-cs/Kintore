export const RUNNING_EXERCISE = "ランニング";

/** 種目名の前後の空白を除いてからランニングかどうかを判定する。 */
export function isRunning(exercise: string): boolean {
  return exercise.trim() === RUNNING_EXERCISE;
}
