import { caloriesForWorkout, formatPace } from "../domain/calories";
import { formatJapaneseDate } from "../domain/dates";
import { isRunning } from "../domain/running";
import { summarizeDays } from "../domain/summary";
import { formatQuantity } from "../format";
import { INTENSITY_LABELS } from "../labels";
import type { Workout } from "../types";

type Props = {
  workouts: Workout[];
  weightKg: number | null;
  onEdit: (workout: Workout) => void;
  onDelete: (id: string) => void;
};

export function DayList({ workouts, weightKg, onEdit, onDelete }: Props) {
  const days = summarizeDays(workouts, weightKg);

  if (days.length === 0) {
    return <p className="empty">まだ記録がありません。記録タブから追加できます。</p>;
  }

  return (
    <div className="day-list">
      {days.map((day) => (
        <section key={day.date} className="card day">
          <header className="day-header">
            <h2>{formatJapaneseDate(day.date)}</h2>
            <p>合計 {formatQuantity(day.totalMinutes)}分</p>
            {day.runningDistanceKm > 0 && (
              <p>
                ランニング {formatQuantity(day.runningDistanceKm, 2)} km /{" "}
                {day.runningCalories == null
                  ? "体重未設定"
                  : `${formatQuantity(day.runningCalories)} kcal`}
              </p>
            )}
          </header>
          <ul>
            {day.workouts.map((workout) => {
              const running = isRunning(workout.exercise);
              const pace =
                running && workout.distanceKm != null
                  ? formatPace(workout.minutes, workout.distanceKm)
                  : null;
              const calories = running ? caloriesForWorkout(workout, weightKg) : null;

              return (
                <li key={workout.id}>
                  <div>
                    <p className="exercise-name">{workout.exercise}</p>
                    <p className="meta">
                      <span>{INTENSITY_LABELS[workout.intensity]}</span>
                      <span>{formatQuantity(workout.minutes)}分</span>
                      {running && workout.distanceKm != null && workout.distanceKm > 0 && (
                        <>
                          <span>{formatQuantity(workout.distanceKm, 2)} km</span>
                          {pace && <span>{pace}</span>}
                          <span>
                            {calories == null ? "体重未設定" : `${formatQuantity(calories)} kcal`}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="row-actions">
                    <button type="button" onClick={() => onEdit(workout)}>
                      編集
                    </button>
                    <button type="button" className="danger" onClick={() => onDelete(workout.id)}>
                      削除
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
