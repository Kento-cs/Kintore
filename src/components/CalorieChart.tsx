import { useState } from "react";
import { formatJapaneseDate, formatShortDate } from "../domain/dates";
import { runningCalorieSeries } from "../domain/summary";
import { formatQuantity } from "../format";
import type { Workout } from "../types";

type Props = {
  workouts: Workout[];
  weightKg: number | null;
};

export function CalorieChart({ workouts, weightKg }: Props) {
  const [days, setDays] = useState<7 | 30>(7);
  const series = runningCalorieSeries(workouts, weightKg, new Date(), days);
  const total = series.reduce((sum, point) => sum + point.calories, 0);

  const width = 640;
  const height = 228;
  const padL = 56;
  const padR = 8;
  const padT = 16;
  const padB = 32;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const max = Math.max(0, ...series.map((point) => point.calories));
  const scaleMax = max === 0 ? 1 : max;
  const gap = series.length > 14 ? 2 : 8;
  const barWidth = (innerW - gap * (series.length - 1)) / series.length;
  const ticks = [scaleMax, scaleMax / 2, 0];

  return (
    <section className="card chart-panel">
      <div className="form-heading">
        <h2>ランニングの消費カロリー</h2>
      </div>
      <div className="segmented" role="group" aria-label="集計期間">
        <button type="button" aria-pressed={days === 7} onClick={() => setDays(7)}>
          直近7日
        </button>
        <button type="button" aria-pressed={days === 30} onClick={() => setDays(30)}>
          直近30日
        </button>
      </div>
      <p className="chart-total">
        合計 <strong>{formatQuantity(total)} kcal</strong>
      </p>
      {weightKg == null && (
        <p className="note">体重が未設定のため、カロリーは 0 です。設定すると過去の分も計算されます。</p>
      )}
      <svg
        className="chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`直近${days}日のランニング消費カロリー。合計${formatQuantity(total)}kcal。`}
      >
        {ticks.map((tick, index) => {
          const y = padT + innerH - (tick / scaleMax) * innerH;
          return (
            <g key={index}>
              <line x1={padL} x2={width - padR} y1={y} y2={y} className="chart-grid" />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="chart-label">
                {formatQuantity(tick, max >= 10 ? 0 : 1)}
              </text>
            </g>
          );
        })}
        {series.map((point, index) => {
          const barHeight = (point.calories / scaleMax) * innerH;
          const x = padL + index * (barWidth + gap);
          const y = padT + innerH - barHeight;
          const showLabel =
            series.length <= 7 ||
            index === 0 ||
            index === series.length - 1 ||
            index === Math.floor((series.length - 1) / 2);
          return (
            <g key={point.date}>
              <rect className="chart-bar" x={x} y={y} width={barWidth} height={Math.max(barHeight, 0)} rx={3}>
                <title>
                  {formatJapaneseDate(point.date)} {formatQuantity(point.calories)} kcal
                </title>
              </rect>
              {showLabel && (
                <text
                  x={x + barWidth / 2}
                  y={height - 10}
                  textAnchor="middle"
                  className="chart-label"
                >
                  {formatShortDate(point.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </section>
  );
}
