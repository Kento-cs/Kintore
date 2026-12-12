import { useEffect, useRef, useState } from "react";
import { CalorieChart } from "./components/CalorieChart";
import { DayList } from "./components/DayList";
import { LoadIssues } from "./components/LoadIssues";
import { SettingsPanel, type ImportOutcome } from "./components/SettingsPanel";
import { WorkoutForm } from "./components/WorkoutForm";
import { workoutToInput, type ParsedWorkout } from "./domain/form";
import { createId } from "./domain/id";
import { parseAndApplyImport } from "./domain/importData";
import type { InvalidWorkout } from "./domain/loadStored";
import { loadData, saveData, STORAGE_KEYS, type LoadedData, type RawSnapshot } from "./storage";
import type { StoredData, Workout } from "./types";

type Tab = "record" | "days" | "chart" | "settings";

type FormTarget =
  | { kind: "edit"; workout: Workout }
  | { kind: "reenter"; invalid: InvalidWorkout };

const TABS: { id: Tab; label: string }[] = [
  { id: "record", label: "記録" },
  { id: "days", label: "日別" },
  { id: "chart", label: "グラフ" },
  { id: "settings", label: "設定" },
];

export function App() {
  const [loaded] = useState(() => loadData());
  const [data, setData] = useState<StoredData>(loaded.data);
  const [invalidWorkouts, setInvalidWorkouts] = useState<InvalidWorkout[]>(loaded.invalidWorkouts);
  const [problems, setProblems] = useState<string[]>(loaded.problems);
  /**
   * 保存データに、まだ読み込めていない内容が残っているか。
   * 最初に上書き保存するまで true。上書きの前に一度だけ確認する。
   */
  const [storageHasUnread, setStorageHasUnread] = useState(
    loaded.problems.length > 0 || loaded.invalidWorkouts.length > 0,
  );
  /** 保存データに、記録単位では直せない問題（JSON が壊れているなど）が残っているか。 */
  const [storageHasProblems, setStorageHasProblems] = useState(loaded.problems.length > 0);
  const [tab, setTab] = useState<Tab>("record");
  const [target, setTarget] = useState<FormTarget | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  /** このタブが最後に読んだ・書いた保存データの文字列。別のタブの書き換えを見分けるのに使う。 */
  const knownRaw = useRef<RawSnapshot | null>(loaded.raw);

  /** 保存データを読み直して画面に反映する。別のタブが書き換えたときに使う。 */
  function applyReloaded(reloaded: LoadedData) {
    knownRaw.current = reloaded.raw;
    setData(reloaded.data);
    // 保存データからはすでに消えた（このタブだけが覚えている）再入力待ちの記録は残す。
    setInvalidWorkouts((current) =>
      reloaded.invalidWorkouts.length > 0 ? reloaded.invalidWorkouts : current,
    );
    setProblems(reloaded.problems);
    setStorageHasUnread(reloaded.problems.length > 0 || reloaded.invalidWorkouts.length > 0);
    setStorageHasProblems(reloaded.problems.length > 0);
  }

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.storageArea !== localStorage) return;
      // key が null なのは localStorage.clear() のとき。
      if (
        event.key !== null &&
        event.key !== STORAGE_KEYS.settings &&
        event.key !== STORAGE_KEYS.workouts
      ) {
        return;
      }
      const reloaded = loadData();
      // 設定と記録は 2 回に分けて書かれるので、同じ内容の通知が続くことがある。
      if (
        reloaded.raw &&
        knownRaw.current &&
        reloaded.raw.settings === knownRaw.current.settings &&
        reloaded.raw.workouts === knownRaw.current.workouts
      ) {
        return;
      }
      applyReloaded(reloaded);
      setSyncNotice("別のタブでの変更を反映しました。");
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  /** 読み込めなかった内容を上書きで消してよいか確かめる。消すものがなければ確認しない。 */
  function confirmOverwrite(remainingInvalid: number): boolean {
    if (!storageHasUnread) return true;
    const losses: string[] = [];
    if (remainingInvalid > 0) losses.push(`読み込めなかった記録 ${remainingInvalid} 件`);
    if (storageHasProblems) losses.push("読み取れなかった保存データ");
    if (losses.length === 0) return true;
    return window.confirm(
      `保存すると、${losses.join("と")}が保存データから消えます。\n` +
        "（読み込んだ時点の控えはブラウザに残しますが、アプリからは戻せません）\n\n" +
        "先に「再入力」で直す場合はキャンセルしてください。このまま保存しますか？",
    );
  }

  /**
   * 保存に成功したときだけ画面に反映する。
   * 失敗したら画面は最後に保存できた状態のまま、理由を出す（フォームの入力は呼び出し側で残す）。
   */
  function persist(next: StoredData): boolean {
    const result = saveData(next, localStorage, knownRaw.current ?? undefined);
    if (!result.ok) {
      if (result.reason === "conflict") {
        // 別のタブの変更を上書きしないよう、保存せずに最新の内容を読み直す。
        applyReloaded(loadData());
        setSyncNotice(null);
        setSaveError(
          "別のタブで記録が変更されていたため、保存しませんでした。最新の内容を読み込んだので、確認してからもう一度保存してください。",
        );
      } else {
        setSaveError(result.message);
      }
      // 保存ボタンは画面の下にあるので、上に出る通知が見えるように戻す。
      window.scrollTo({ top: 0, behavior: "smooth" });
      return false;
    }
    knownRaw.current = result.raw;
    setSaveError(null);
    setSyncNotice(null);
    setData(next);
    setStorageHasUnread(false);
    setStorageHasProblems(false);
    return true;
  }

  /** 保存できたら true。上書きの確認でキャンセルされたとき、保存に失敗したときは false。 */
  function commit(next: StoredData, remainingInvalid = invalidWorkouts.length): boolean {
    if (!confirmOverwrite(remainingInvalid)) return false;
    return persist(next);
  }

  function handleSubmit(value: ParsedWorkout) {
    let workouts: Workout[];
    let remaining = invalidWorkouts;
    if (target?.kind === "edit") {
      const id = target.workout.id;
      workouts = data.workouts.some((workout) => workout.id === id)
        ? data.workouts.map((workout) => (workout.id === id ? { ...value, id } : workout))
        : // 編集中に別のタブで削除されていたら、入力した内容を失わないよう追加し直す。
          [...data.workouts, { ...value, id }];
    } else {
      workouts = [...data.workouts, { ...value, id: createId() }];
      if (target?.kind === "reenter") {
        const index = target.invalid.index;
        remaining = invalidWorkouts.filter((invalid) => invalid.index !== index);
      }
    }

    if (!commit({ ...data, workouts }, remaining.length)) return;
    setInvalidWorkouts(remaining);
    setTarget(null);
    setTab("days");
  }

  function handleDelete(id: string) {
    if (!window.confirm("この記録を削除しますか？")) return;
    if (!commit({ ...data, workouts: data.workouts.filter((workout) => workout.id !== id) })) return;
    if (target?.kind === "edit" && target.workout.id === id) setTarget(null);
  }

  function handleEdit(workout: Workout) {
    setTarget({ kind: "edit", workout });
    setTab("record");
  }

  function handleReenter(invalid: InvalidWorkout) {
    setTarget({ kind: "reenter", invalid });
    setTab("record");
  }

  function handleDiscard(invalid: InvalidWorkout) {
    if (!window.confirm(`読み込めなかった記録「${invalid.summary}」を破棄しますか？`)) return;
    setInvalidWorkouts((list) => list.filter((item) => item.index !== invalid.index));
    if (target?.kind === "reenter" && target.invalid.index === invalid.index) setTarget(null);
  }

  function handleImport(text: string): ImportOutcome {
    const result = parseAndApplyImport(data, text);
    if (result.error) return { kind: "error", message: result.error };

    const lines = [
      `いまの記録 ${data.workouts.length} 件と体重の設定を、読み込んだ記録 ${result.data.workouts.length} 件と設定にすべて置き換えます。元には戻せません。`,
    ];
    if (invalidWorkouts.length > 0) {
      lines.push(`読み込めなかった記録 ${invalidWorkouts.length} 件も消えます。`);
    }
    if (!window.confirm(`${lines.join("\n")}\n\n置き換えますか？`)) return { kind: "cancelled" };

    if (!persist(result.data)) {
      return { kind: "error", message: "読み込んだ内容を保存できなかったため、データは変わっていません。" };
    }
    setInvalidWorkouts([]);
    setProblems([]);
    setTarget(null);
    return { kind: "ok" };
  }

  const reentering = target?.kind === "reenter" ? target.invalid : null;

  return (
    <div className="app">
      <header className="top">
        <p className="eyebrow">Workout log</p>
        <h1>筋トレ記録</h1>
      </header>
      <main>
        {syncNotice && (
          <div className="banner ok sync-notice" role="status">
            <p>{syncNotice}</p>
            <button type="button" className="text-button" onClick={() => setSyncNotice(null)}>
              閉じる
            </button>
          </div>
        )}
        {saveError && (
          <div className="banner error save-error" role="alert">
            <p>{saveError}</p>
            <p>直前の操作は保存されていません。</p>
            <button type="button" className="text-button" onClick={() => setSaveError(null)}>
              閉じる
            </button>
          </div>
        )}
        {!(tab === "record" && reentering) && (
          <LoadIssues
            problems={problems}
            invalidWorkouts={invalidWorkouts}
            onReenter={handleReenter}
            onDiscard={handleDiscard}
            onDismissProblems={() => setProblems([])}
          />
        )}
        {tab === "record" && (
          <WorkoutForm
            key={
              target?.kind === "edit"
                ? `edit-${target.workout.id}`
                : reentering
                  ? `reenter-${reentering.index}`
                  : "new"
            }
            mode={target?.kind ?? "new"}
            initial={
              target?.kind === "edit"
                ? workoutToInput(target.workout)
                : reentering
                  ? reentering.draft
                  : null
            }
            notice={
              reentering
                ? `元の記録（${reentering.summary}）は次の理由で読み込めませんでした: ${reentering.message}`
                : undefined
            }
            weightKg={data.settings.weightKg}
            onSubmit={handleSubmit}
            onCancel={
              target
                ? () => {
                    setTarget(null);
                    if (target.kind === "edit") setTab("days");
                  }
                : undefined
            }
          />
        )}
        {tab === "days" && (
          <DayList
            workouts={data.workouts}
            weightKg={data.settings.weightKg}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}
        {tab === "chart" && (
          <CalorieChart workouts={data.workouts} weightKg={data.settings.weightKg} />
        )}
        {tab === "settings" && (
          <SettingsPanel
            data={data}
            onSaveWeight={(weightKg) => commit({ ...data, settings: { weightKg } })}
            onImport={handleImport}
          />
        )}
      </main>
      <nav className="tabs" aria-label="画面">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-current={tab === item.id ? "page" : undefined}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
