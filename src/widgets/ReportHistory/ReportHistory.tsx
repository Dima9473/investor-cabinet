import { ChangeEvent, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { useReportHistory } from 'shared/api/market';
import { formatMarketDate } from 'shared/lib/formatMarket';
import { formatFundamental } from 'shared/lib/fundamentals';
import {
  HistoricalReport,
  isReportAssetUid,
  parseHistoricalReports,
  reportCsvHeaders,
} from 'shared/lib/reportHistory';
import { Card } from 'shared/ui/Card';
import { DataStatus } from 'shared/ui/DataStatus/DataStatus';
import { RequestState } from 'shared/ui/RequestState/RequestState';
import { Select } from 'shared/ui/Select';

const periodNames = {
  annual: 'Год',
  quarter: 'Квартал',
  halfYear: 'Полугодие',
  nineMonths: '9 месяцев',
  semiannual: 'Полугодие',
  unknown: 'Период неизвестен',
};
const historyRangeNames: Record<number, string> = { 1: 'За год', 3: 'За 3 года', 5: 'За 5 лет' };
const downloadTemplate = (assetUid: string) => {
  if (!isReportAssetUid(assetUid)) {
 return;
}
  const blob = new Blob(
    [`${reportCsvHeaders.join(',')}\n${assetUid},,,,,,,,,,,\n`],
    { type: 'text/csv;charset=utf-8' },
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'company-report-template.csv';
  link.click();
  URL.revokeObjectURL(url);
};
export const ReportHistory = ({
  instrumentId,
  assetUid,
}: {
  instrumentId: string;
  assetUid?: string;
}) => {
  const [params, setParams] = useSearchParams();
  const years = ['1', '3', '5'].includes(params.get('reportYears') ?? '')
    ? Number(params.get('reportYears'))
    : 5;
  const [asOf, setAsOf] = useState(Date.now());
  const request = useMemo(() => {
    const to = new Date(asOf);
    const from = new Date(asOf);
    from.setUTCFullYear(from.getUTCFullYear() - years);
    return { instrumentId, from: from.toISOString(), to: to.toISOString() };
  }, [asOf, instrumentId, years]);
  const query = useReportHistory(request);
  const validAssetUid = isReportAssetUid(assetUid);
  const [reports, setReports] = useState<HistoricalReport[]>([]);
  const [fileLabel, setFileLabel] = useState('');
  const [importError, setImportError] = useState('');
  const [importing, setImporting] = useState(false);
  const [filter, setFilter] = useState('all');
  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const control = event.currentTarget;
    const file = control.files?.[0];
    if (!file || !isReportAssetUid(assetUid)) {
      return;
    }
    setImportError('');
    setImporting(true);
    try {
      if (file.size > 1_000_000) {
        throw new Error('Файл превышает 1 МБ.');
      }
      const parsed = parseHistoricalReports(await file.text(), assetUid);
      setReports(parsed);
      setFileLabel(file.name);
    } catch (reason) {
      setImportError(
        reason instanceof Error ? reason.message : 'Не удалось прочитать CSV.',
      );
    } finally {
      setImporting(false);
      control.value = '';
    }
  };
  const displayed = reports.filter(
    (row) => filter === 'all' || row.periodType === filter,
  );
  return (
    <section className="market-summary report-history">
      <Card className="market-section">
        <div className="market-heading">
          <div>
            <h2>Исторические финансовые показатели</h2>
            <p>
              Отдельные периоды отчётности компании. Текущий TTM-снимок не
              подставляется вместо прошлых лет.
            </p>
          </div>
        </div>
        <p className="market-note">
          T‑Invest API не отдаёт числовую историю отчётности. Здесь можно
          локально загрузить CSV из проверенных вами отчётов. Файл остаётся в
          памяти этой страницы: уход со страницы или перезагрузка удалит импорт.
          Поставщик и кабинет не подтверждают достоверность введённых чисел.
        </p>
        <div className="market-filter-row">
          <button
            className="button button--secondary"
            type="button"
            disabled={!validAssetUid}
            onClick={() => assetUid && downloadTemplate(assetUid)}
          >
            Скачать CSV-шаблон
          </button>
          <label className="report-upload">
            {importing ? 'Читаем файл…' : 'Загрузить CSV'}
            <input
              aria-label="Загрузить историческую отчётность CSV"
              type="file"
              accept=".csv,text/csv"
              disabled={!validAssetUid || importing}
              onChange={(event) => void importFile(event)}
            />
          </label>
          {Boolean(reports.length) && (
            <button
              className="button button--secondary"
              type="button"
              onClick={() => {
                setReports([]);
                setFileLabel('');
                setImportError('');
              }}
            >
              Очистить импорт
            </button>
          )}
        </div>
      {!validAssetUid && (
          <p role="status">
            UID актива не подтверждён провайдером — импорт недоступен, чтобы не
            привязать чужую отчётность.
          </p>
        )}
        {importError && (
          <p role="alert">
            {importError} Предыдущие корректные данные, если были, сохранены.
          </p>
        )}
        <details className="calculation-method">
          <summary>Формат и правила импорта</summary>
          <p>
            CSV UTF-8 с запятыми, до 1 МБ и 200 строк. UID актива этой компании:{' '}
            <code>{assetUid ?? '—'}</code>. Числа — с точкой, без разделителей
            тысяч; пусто — неизвестно, явный 0 сохраняется. Валюта: RUB, USD и
            другие коды ISO. scale: 1, 1000 или 1000000 — единицы, тысячи или
            миллионы. Значения автоматически приводятся к единицам валюты.
          </p>
          <p>
            periodType: annual, quarter, halfYear или nineMonths.
            periodStart/periodEnd: полные 12/3/6/9 месяцев, YYYY-MM-DD.
            standard: IFRS или RAS; scope: consolidated или standalone.
            sourceUrl: HTTPS-ссылка на исходный отчёт. Ссылка не загружается
            автоматически и не подтверждает достоверность данных. Одна строка —
            один отчёт; разные редакции одного периода нужно сверить до импорта.
            Квартал, полугодие и 9 месяцев не превращаются автоматически в
            годовой результат.
          </p>
        </details>
        {reports.length ? (
          <>
            <p className="market-note">
              Локальный источник: {fileLabel} · {reports.length} отчётов ·
              загружено пользователем, не проверено T‑Invest.
            </p>
            <Select
              label="Тип импортированного периода"
              value={filter}
              options={[
                'all',
                'annual',
                'quarter',
                'halfYear',
                'nineMonths',
              ].map((id) => ({
                id,
                name:
                  id === 'all'
                    ? 'Все типы периодов'
                    : periodNames[id as keyof typeof periodNames],
                option: id,
              }))}
              onChange={(value) => setFilter(value ?? 'all')}
            />
            <div
              className="comparison-scroll"
              tabIndex={0}
              role="region"
              aria-label="Исторические финансовые показатели из CSV"
            >
              <table className="screener-table">
                <thead>
                  <tr>
                    <th>Период</th>
                    <th>Методика</th>
                    <th>Выручка</th>
                    <th>EBITDA</th>
                    <th>Чистая прибыль</th>
                    <th>Исходный отчёт</th>
                  </tr>
                </thead>
                <tbody>
                  {displayed.map((row) => (
                    <tr
                      key={[
                        row.periodStart,
                        row.periodType,
                        row.standard,
                        row.scope,
                        row.currency,
                      ].join(':')}
                    >
                      <td>
                        {row.periodStart} — {row.periodEnd}
                        <small>{periodNames[row.periodType]}</small>
                      </td>
                      <td>
                        {row.standard === 'IFRS' ? 'МСФО' : 'РСБУ'}
                        <small>
                          {row.scope === 'consolidated'
                            ? 'Консолидированная'
                            : 'Отдельная'}{' '}
                          · {row.currency}
                        </small>
                      </td>
                      <td>
                        {formatFundamental(
                          row.revenue,
                          'currency',
                          row.currency,
                        )}
                      </td>
                      <td>
                        {formatFundamental(
                          row.ebitda,
                          'currency',
                          row.currency,
                        )}
                      </td>
                      <td>
                        {formatFundamental(
                          row.netIncome,
                          'currency',
                          row.currency,
                        )}
                      </td>
                      <td>
                        <a
                          className="text-link"
                          href={row.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Источник ↗
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!displayed.length && <p>В файле нет отчётов выбранного типа.</p>}
            <p className="market-note">
              Не сравнивайте напрямую разные валюты, стандарты, длительности и
              периметры отчётности. Рост и рейтинги автоматически не
              рассчитываются.
            </p>
          </>
        ) : (
          <p>
            Исторические суммы ещё не загружены. Для числовых рядов нужен CSV
            или дополнительный поставщик данных — календарь публикаций ниже не
            содержит выручку и прибыль.
          </p>
        )}
      </Card>
      <Card className="market-section">
        <div className="market-heading">
          <div>
            <h2>История календаря отчётностей</h2>
            <p>Даты и периоды из T‑Invest, без финансовых значений.</p>
          </div>
          <div className="market-filter-row">
            <Select
              label="Глубина истории публикаций"
              value={String(years)}
              options={[1, 3, 5].map((year) => ({
                id: String(year),
                  name: historyRangeNames[year],
                option: year,
              }))}
              onChange={(value) => {
                const next = new URLSearchParams(params);
                next.set('reportYears', String(value ?? 5));
                setParams(next);
              }}
            />
            <button
              className="button button--secondary"
              type="button"
              disabled={query.isFetching}
              onClick={() => setAsOf(Date.now())}
            >
              Обновить публикации
            </button>
          </div>
        </div>
        {query.isPlaceholderData && (
          <p role="status">
            Обновляем историю. Пока показан предыдущий диапазон.
          </p>
        )}
        <RequestState
          pending={query.isPending}
          error={query.data ? null : query.error}
          errorTitle="Календарь отчётностей недоступен"
          onRetry={() => void query.refetch()}
        >
          {query.error && query.data && (
            <p role="alert">
              Обновление не удалось; показаны ранее загруженные даты.
            </p>
          )}
          {query.data && (
            <p className="market-note">
              Запрошено: {formatMarketDate(query.data.data.from)} —{' '}
              {formatMarketDate(query.data.data.to)}
            </p>
          )}
          {query.data?.data.events.length ? (
            <div className="comparison-scroll">
              <table className="screener-table">
                <thead>
                  <tr>
                    <th>Дата в календаре</th>
                    <th>Отчётный год</th>
                    <th>Период</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.data.events.map((item) => (
                    <tr key={item.id}>
                      <td>{formatMarketDate(item.reportDate)}</td>
                      <td>{item.periodYear ?? '—'}</td>
                      <td>
                        {periodNames[item.periodType]}
                        {item.periodNumber ? ` · ${item.periodNumber}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>
              В доступной истории T‑Invest нет событий за этот диапазон. Это не
              доказывает отсутствие опубликованных отчётов компании.
            </p>
          )}
          <p className="market-note">
            Прошедшая дата в календаре не является подтверждением публикации или
            аудита отчёта. Для финансовых значений используйте документ эмитента
            и проверяйте редакцию.
          </p>
        </RequestState>
        <DataStatus
          generatedAt={query.data?.meta.generatedAt}
          warnings={query.data?.data.warnings}
        />
      </Card>
    </section>
  );
};
