export const reportCsvHeaders = [
  'assetUid',
  'periodStart',
  'periodEnd',
  'periodType',
  'standard',
  'scope',
  'currency',
  'scale',
  'revenue',
  'ebitda',
  'netIncome',
  'sourceUrl',
] as const;
export const isReportAssetUid = (value: string | undefined): value is string => Boolean(value && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(value));
export type HistoricalReport = {
  assetUid: string;
  periodStart: string;
  periodEnd: string;
  periodType: 'annual' | 'quarter' | 'halfYear' | 'nineMonths';
  standard: 'IFRS' | 'RAS';
  scope: 'consolidated' | 'standalone';
  currency: string;
  revenue: number | null;
  ebitda: number | null;
  netIncome: number | null;
  sourceUrl: string;
};
const realDate = (text: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error('Даты должны иметь формат YYYY-MM-DD.');
  }
  const date = new Date(`${text}T00:00:00Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== text
  ) {
    throw new Error('В файле несуществующая календарная дата.');
  }
  return date;
};
const readCsv = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let endedQuote = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
        endedQuote = true;
      } else {
        field += char;
      }
    } else if (char === '"') {
      if (field || endedQuote) {
        throw new Error('Некорректные кавычки в CSV.');
      }
      quoted = true;
    } else if (char === ',' || char === '\n' || char === '\r') {
      row.push(field);
      field = '';
      endedQuote = false;
      if (char !== ',') {
        if (char === '\r' && input[i + 1] === '\n') {
          i++;
        }
        if (row.some((value) => value.trim())) {
          rows.push(row);
        }
        row = [];
      }
    } else {
      if (endedQuote) {
        throw new Error('После закрывающей кавычки ожидается разделитель CSV.');
      }
      field += char;
    }
  }
  if (quoted) {
    throw new Error('Незакрытые кавычки в CSV.');
  }
  row.push(field);
  if (row.some((value) => value.trim())) {
    rows.push(row);
  }
  return rows;
};
export const parseHistoricalReports = (
  text: string,
  expectedAssetUid: string,
): HistoricalReport[] => {
  if (!isReportAssetUid(expectedAssetUid) || text.length > 1_000_000) {
    throw new Error('Неизвестен UID актива или файл превышает 1 МБ.');
  }
  const [header, ...rows] = readCsv(text);
  if (!header || header.join(',') !== reportCsvHeaders.join(',')) {
    throw new Error(
      'Заголовки не совпадают с шаблоном. Используй CSV UTF-8 с запятыми и исходным порядком колонок.',
    );
  }
  if (!rows.length || rows.length > 200) {
    throw new Error('В файле должно быть от 1 до 200 отчётов.');
  }
  const seen = new Set<string>();
  return rows
    .map((cells, index) => {
      if (cells.length !== header.length) {
        throw new Error(`Строка ${index + 2}: неверное число колонок.`);
      }
      const [
        assetUid,
        periodStart,
        periodEnd,
        periodType,
        standard,
        scope,
        currency,
        rawScale,
        revenue,
        ebitda,
        netIncome,
        sourceUrl,
      ] = cells.map((cell) => cell.trim());
      if (assetUid !== expectedAssetUid) {
        throw new Error('UID актива в файле не совпадает с текущей компанией.');
      }
      const start = realDate(periodStart);
      const end = realDate(periodEnd);
      const months = (
        { annual: 12, quarter: 3, halfYear: 6, nineMonths: 9 } as Record<
          string,
          number
        >
      )[periodType];
      const endOfPeriod = new Date(
        Date.UTC(
          start.getUTCFullYear(),
          start.getUTCMonth() + (months ?? 0),
          0,
        ),
      );
      if (
        !months ||
        start.getUTCDate() !== 1 ||
        endOfPeriod.toISOString().slice(0, 10) !== periodEnd ||
        start >= end ||
        start.getUTCFullYear() < 1900 ||
        end.getTime() > Date.now()
      ) {
        throw new Error(
          'Период должен содержать полные 3/6/9/12 месяцев и не заканчиваться в будущем.',
        );
      }
      if (
        !['IFRS', 'RAS'].includes(standard) ||
        !['consolidated', 'standalone'].includes(scope) ||
        !/^[A-Z]{3}$/.test(currency)
      ) {
        throw new Error(
          'Проверь стандарт IFRS/RAS, периметр consolidated/standalone и валюту ISO (например RUB).',
        );
      }
      if (!['1', '1000', '1000000'].includes(rawScale)) {
        throw new Error('Масштаб scale должен быть 1, 1000 или 1000000.');
      }
      const amount = (value: string) => {
        if (!value) {
          return null;
        }
        if (!/^-?\d+(\.\d{1,6})?$/.test(value)) {
          throw new Error(
            'Числа — с десятичной точкой, без пробелов, формул или разделителей тысяч.',
          );
        }
        const result = Number(value) * Number(rawScale);
        if (!Number.isFinite(result) || Math.abs(result) > 1e18) {
          throw new Error('Финансовое значение слишком велико.');
        }
        return result;
      };
      const values = {
        revenue: amount(revenue),
        ebitda: amount(ebitda),
        netIncome: amount(netIncome),
      };
      if (
        Object.values(values).every((value) => value === null) ||
        (values.revenue !== null && values.revenue < 0)
      ) {
        throw new Error(
          'Нужно хотя бы одно финансовое значение; выручка не может быть отрицательной.',
        );
      }
      let source: URL;
      try {
        source = new URL(sourceUrl);
      } catch {
        throw new Error('Укажи HTTPS-ссылку на источник отчётности.');
      }
      if (source.protocol !== 'https:' || source.username || source.password) {
        throw new Error(
          'Ссылка источника должна быть HTTPS без логина и пароля.',
        );
      }
      const key = [
        periodStart,
        periodEnd,
        periodType,
        standard,
        scope,
        currency,
      ].join(':');
      if (seen.has(key)) {
        throw new Error(
          'В файле повторяется отчёт за один период по одной методике. Оставь выбранную редакцию отчёта.',
        );
      }
      seen.add(key);
      return {
        assetUid,
        periodStart,
        periodEnd,
        periodType: periodType as HistoricalReport['periodType'],
        standard: standard as HistoricalReport['standard'],
        scope: scope as HistoricalReport['scope'],
        currency,
        ...values,
        sourceUrl: source.href,
      };
    })
    .sort((a, b) => b.periodEnd.localeCompare(a.periodEnd));
};
