import type { InvalidWorkout } from "../domain/loadStored";

type Props = {
  problems: string[];
  invalidWorkouts: InvalidWorkout[];
  onReenter: (invalid: InvalidWorkout) => void;
  onDiscard: (invalid: InvalidWorkout) => void;
  onDismissProblems: () => void;
};

/** 保存データの読み込みで見つかった問題を知らせ、記録ごとに再入力か破棄を選ばせる。 */
export function LoadIssues({
  problems,
  invalidWorkouts,
  onReenter,
  onDiscard,
  onDismissProblems,
}: Props) {
  if (problems.length === 0 && invalidWorkouts.length === 0) return null;

  return (
    <section className="card load-issues" role="alert" aria-labelledby="load-issues-title">
      <h2 id="load-issues-title">保存データに問題があります</h2>

      {problems.length > 0 && (
        <div className="load-issues-problems">
          <ul>
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
          <button type="button" className="text-button" onClick={onDismissProblems}>
            閉じる
          </button>
        </div>
      )}

      {invalidWorkouts.length > 0 && (
        <>
          <p className="note">
            読み込めなかった記録が {invalidWorkouts.length} 件あります。「再入力」で正しい内容を入れ直してください。
            直さないまま記録を保存すると、これらは保存データから消えます（読み込んだ時点の控えはブラウザに残しています）。
          </p>
          <ul className="load-issues-list">
            {invalidWorkouts.map((invalid) => (
              <li key={invalid.index}>
                <div>
                  <p className="exercise-name">{invalid.summary}</p>
                  <p className="meta">{invalid.message}</p>
                </div>
                <div className="row-actions">
                  <button type="button" onClick={() => onReenter(invalid)}>
                    再入力
                  </button>
                  <button type="button" className="danger" onClick={() => onDiscard(invalid)}>
                    破棄
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
