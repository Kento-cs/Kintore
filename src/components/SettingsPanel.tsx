import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { parseWeightInput } from "../domain/form";
import type { StoredData } from "../types";

export type ImportOutcome =
  | { kind: "ok" }
  | { kind: "cancelled" }
  | { kind: "error"; message: string };

type Props = {
  data: StoredData;
  /** 保存できたら true。上書きの確認でキャンセルされたら false。 */
  onSaveWeight: (weightKg: number) => boolean;
  onImport: (text: string) => ImportOutcome;
};

export function SettingsPanel({ data, onSaveWeight, onImport }: Props) {
  const [weight, setWeight] = useState(data.settings.weightKg == null ? "" : String(data.settings.weightKg));
  const [weightError, setWeightError] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setWeight(data.settings.weightKg == null ? "" : String(data.settings.weightKg));
  }, [data.settings.weightKg]);

  function handleWeight(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = parseWeightInput(weight);
    if (!result.ok) {
      setWeightError(result.error);
      setMessage(null);
      return;
    }
    setWeightError(null);
    if (!onSaveWeight(result.weightKg)) {
      setMessage(null);
      return;
    }
    setMessage("体重を保存しました。ランニングのカロリーは新しい体重で計算されます。");
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "workout-log.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const outcome = onImport(text);
      if (outcome.kind === "error") {
        setImportError(outcome.message);
        setMessage(null);
        return;
      }
      setImportError(null);
      if (outcome.kind === "cancelled") {
        setMessage("読み込みを取り消しました。データは変わっていません。");
        return;
      }
      setMessage("読み込みました。記録と設定をすべて置き換えました。");
    };
    reader.onerror = () => {
      setImportError("ファイルを読み取れませんでした");
      setMessage(null);
    };
    reader.readAsText(file);
  }

  return (
    <div className="settings">
      <form className="card form" onSubmit={handleWeight} noValidate>
        <h2>体重</h2>
        <p className="note">
          ランニングの消費カロリーは保存しません。表示するたびに、いまの体重(kg) × 距離(km) で計算します。体重を変えると、過去のランニングも新しい体重で再計算されます。
        </p>
        <label className="field">
          <span>体重（kg）</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={weight}
            placeholder="60"
            aria-invalid={weightError ? true : undefined}
            onChange={(event) => setWeight(event.target.value)}
          />
          {weightError && <small role="alert">{weightError}</small>}
        </label>
        <button type="submit" className="primary">
          体重を保存
        </button>
      </form>

      <section className="card form">
        <h2>バックアップ</h2>
        <p className="note">
          読み込むと、いまの記録と設定はすべて置き換わります（置き換える前に確認します）。形式が正しくない場合は何も変わりません。
        </p>
        <div className="backup-actions">
          <button type="button" onClick={handleExport}>
            JSONを書き出す
          </button>
          <label className="file-button">
            JSONを読み込む
            <input type="file" accept="application/json,.json" onChange={handleImport} />
          </label>
        </div>
      </section>

      {importError && (
        <p className="banner error" role="alert">
          {importError}
        </p>
      )}
      {message && (
        <p className="banner ok" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
