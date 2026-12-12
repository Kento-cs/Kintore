import { useState, type FormEvent } from "react";
import { formatPace, runningCalories } from "../domain/calories";
import { todayLocalDate } from "../domain/dates";
import {
  parsePositiveNumber,
  parseWorkoutForm,
  type WorkoutFieldErrors,
  type WorkoutInput,
} from "../domain/form";
import { isRunning } from "../domain/running";
import { formatQuantity } from "../format";
import { EXERCISE_SUGGESTIONS, INTENSITY_LABELS } from "../labels";
import type { Intensity } from "../types";
import type { ParsedWorkout } from "../domain/form";

export type FormMode = "new" | "edit" | "reenter";

const TITLES: Record<FormMode, string> = {
  new: "記録を追加",
  edit: "記録を編集",
  reenter: "記録を再入力",
};

type Props = {
  mode: FormMode;
  initial: WorkoutInput | null;
  /** フォームの上に出す注意書き。再入力のときに元の問題を出す。 */
  notice?: string;
  weightKg: number | null;
  onSubmit: (value: ParsedWorkout) => void;
  onCancel?: () => void;
};

export function WorkoutForm({ mode, initial, notice, weightKg, onSubmit, onCancel }: Props) {
  const [date, setDate] = useState(initial ? initial.date : todayLocalDate());
  const [exercise, setExercise] = useState(initial?.exercise ?? "");
  const [minutes, setMinutes] = useState(initial?.minutes ?? "");
  // 再入力では元の負荷が不正なことがあるので、未選択（""）も許す。
  const [intensity, setIntensity] = useState<string>(initial ? initial.intensity : "normal");
  const [distanceKm, setDistanceKm] = useState(initial?.distanceKm ?? "");
  const [errors, setErrors] = useState<WorkoutFieldErrors>({});

  const running = isRunning(exercise);
  const parsedMinutes = parsePositiveNumber(minutes);
  const parsedDistance = parsePositiveNumber(distanceKm);
  const pace =
    running && parsedMinutes != null && parsedDistance != null
      ? formatPace(parsedMinutes, parsedDistance)
      : null;
  const calories =
    running && parsedDistance != null ? runningCalories(weightKg, parsedDistance) : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = parseWorkoutForm({ date, exercise, minutes, intensity, distanceKm });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit(result.value);
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <div className="form-heading">
        <h2>{TITLES[mode]}</h2>
        {onCancel && (
          <button type="button" className="text-button" onClick={onCancel}>
            キャンセル
          </button>
        )}
      </div>

      {notice && (
        <p className="banner error" role="alert">
          {notice}
        </p>
      )}

      <label className="field">
        <span>日付</span>
        <input
          type="date"
          value={date}
          aria-invalid={errors.date ? true : undefined}
          onChange={(event) => setDate(event.target.value)}
        />
        {errors.date && <small role="alert">{errors.date}</small>}
      </label>

      <label className="field">
        <span>種目</span>
        <input
          type="text"
          list="exercise-suggestions"
          value={exercise}
          placeholder="例: スクワット"
          aria-invalid={errors.exercise ? true : undefined}
          onChange={(event) => setExercise(event.target.value)}
        />
        <datalist id="exercise-suggestions">
          {EXERCISE_SUGGESTIONS.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        {errors.exercise && <small role="alert">{errors.exercise}</small>}
      </label>

      <label className="field">
        <span>時間（分）</span>
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          value={minutes}
          placeholder="30"
          aria-invalid={errors.minutes ? true : undefined}
          onChange={(event) => setMinutes(event.target.value)}
        />
        {errors.minutes && <small role="alert">{errors.minutes}</small>}
      </label>

      <fieldset className="field">
        <legend>負荷</legend>
        <div className="choices">
          {(Object.entries(INTENSITY_LABELS) as [Intensity, string][]).map(([value, label]) => (
            <label key={value} className={intensity === value ? "choice is-selected" : "choice"}>
              <input
                type="radio"
                name="intensity"
                value={value}
                checked={intensity === value}
                onChange={() => setIntensity(value)}
              />
              {label}
            </label>
          ))}
        </div>
        {errors.intensity && <small role="alert">{errors.intensity}</small>}
      </fieldset>

      {running && (
        <label className="field">
          <span>距離（km）</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={distanceKm}
            placeholder="5"
            aria-invalid={errors.distanceKm ? true : undefined}
            onChange={(event) => setDistanceKm(event.target.value)}
          />
          {errors.distanceKm && <small role="alert">{errors.distanceKm}</small>}
        </label>
      )}

      {running && (pace || calories != null || (parsedDistance != null && weightKg == null)) && (
        <div className="preview">
          {pace && (
            <p>
              ペース <strong>{pace}</strong>
            </p>
          )}
          {calories != null && (
            <p>
              消費カロリー <strong>{formatQuantity(calories)} kcal</strong>
            </p>
          )}
          {parsedDistance != null && weightKg == null && (
            <p>カロリーは、設定で体重を登録すると表示されます。</p>
          )}
        </div>
      )}

      <button type="submit" className="primary">
        {mode === "edit" ? "更新する" : "保存する"}
      </button>
    </form>
  );
}
