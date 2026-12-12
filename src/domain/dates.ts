/**
 * ローカルの暦日を YYYY-MM-DD にする。
 * toISOString() は UTC なので、日本時間の早朝に前日の日付になる。
 */
export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayLocalDate(now: Date = new Date()): string {
  return formatLocalDate(now);
}

/** YYYY-MM-DD で、その年月日が実在するときだけ Date（ローカル 0:00）を返す。 */
export function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/** end を含む直近 days 日。古い日付が先。日付はすべてローカル暦日。 */
export function recentLocalDates(end: Date, days: number): string[] {
  const dates: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(
      end.getFullYear(),
      end.getMonth(),
      end.getDate() - offset,
    );
    dates.push(formatLocalDate(date));
  }
  return dates;
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

export function formatJapaneseDate(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  if (!date) return isoDate;
  const weekday = WEEKDAYS[date.getDay()];
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${weekday}）`;
}

export function formatShortDate(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  if (!date) return isoDate;
  return `${date.getMonth() + 1}/${date.getDate()}`;
}
