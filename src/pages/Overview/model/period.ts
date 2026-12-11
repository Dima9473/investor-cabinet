const DAY = 86_400_000;
const MOSCOW_OFFSET = 3 * 3_600_000;

export const overviewPeriods = [
  { id: '1w', name: '7 дней', days: 7 },
  { id: '1m', name: '30 дней', days: 30 },
  { id: '3m', name: '90 дней', days: 90 },
  { id: '6m', name: '6 месяцев', days: 183 },
  { id: '1y', name: 'Год', days: 365 },
  { id: 'all', name: 'За всё время', days: 0 },
  { id: 'custom', name: 'Свой период', days: 0 },
] as const;

export type OverviewPeriod = (typeof overviewPeriods)[number]['id'];
export const parseOverviewPeriod = (value: string | null): OverviewPeriod =>
  overviewPeriods.find((period) => period.id === value)?.id ?? '1m';

export const moscowDate = (value: Date) =>
  new Date(value.getTime() + MOSCOW_OFFSET).toISOString().slice(0, 10);

const validDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const time = Date.parse(`${value}T00:00:00Z`);
  return (
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
  );
};

export const validateOverviewDates = (
  from: string,
  to: string,
  today: string,
): string | null => {
  if (!validDate(from) || !validDate(to)) {
    return 'Укажи обе даты периода.';
  }
  if (from > to) {
    return 'Дата начала не может быть позже даты окончания.';
  }
  if (to > today) {
    return 'Дата окончания не может быть в будущем.';
  }
  if ((Date.parse(to) - Date.parse(from)) / DAY >= 365) {
    return 'Выбери диапазон не длиннее 365 календарных дней.';
  }
  return null;
};

export const overviewRange = (
  selection: { period: OverviewPeriod; from?: string; to?: string; openedAt?: string },
  now: Date,
) => {
  const today = moscowDate(now);
  if (selection.period === 'all') {
    const opened = Date.parse(selection.openedAt ?? '');
    if (!Number.isFinite(opened) || opened > now.getTime()) {
      return { fromDate: '', toDate: today, error: 'Нет корректной даты открытия для всех выбранных счетов.', from: undefined, to: undefined };
    }
    return { fromDate: moscowDate(new Date(opened)), toDate: today, error: null,
      from: new Date(opened).toISOString(), to: now.toISOString() };
  }
  const days =
    overviewPeriods.find((period) => period.id === selection.period)?.days ||
    30;
  const defaultFrom = new Date(
    Date.parse(`${today}T00:00:00Z`) - (days - 1) * DAY,
  )
    .toISOString()
    .slice(0, 10);
  const fromDate =
    selection.period === 'custom'
      ? (selection.from ?? defaultFrom)
      : defaultFrom;
  const toDate =
    selection.period === 'custom' ? (selection.to ?? today) : today;
  const error = validateOverviewDates(fromDate, toDate, today);
  if (error) {
    return { fromDate, toDate, error, from: undefined, to: undefined };
  }
  const from = new Date(
    Date.parse(`${fromDate}T00:00:00Z`) - MOSCOW_OFFSET,
  ).toISOString();
  const endOfDay = Date.parse(`${toDate}T00:00:00Z`) + DAY - MOSCOW_OFFSET - 1;
  const to = new Date(Math.min(endOfDay, now.getTime())).toISOString();
  return { fromDate, toDate, error: null, from, to };
};

export const earliestInvestmentOpening = (accounts: Array<{ openedAt?: string }>): string | undefined => {
  const dates = accounts.map((account) => Date.parse(account.openedAt ?? ''));
  if (!dates.length || dates.some((date) => !Number.isFinite(date))) {
    return undefined;
  }
  return new Date(Math.min(...dates)).toISOString();
};

export const formatOverviewRange = (from: string, to: string) => {
  const format = (value: string) =>
    new Date(
      value.length === 10 ? `${value}T12:00:00Z` : value,
    ).toLocaleDateString('ru-RU', {
      timeZone: 'Europe/Moscow',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  return `${format(from)} — ${format(to)}`;
};
