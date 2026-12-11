import { useFundamentals } from 'shared/api/market';
import { formatMarketDate } from 'shared/lib/formatMarket';
import { formatFundamental, fundamentalLabels } from 'shared/lib/fundamentals';
import { Card } from 'shared/ui/Card';
import { DataStatus } from 'shared/ui/DataStatus/DataStatus';
import { RequestState } from 'shared/ui/RequestState/RequestState';

export const Fundamentals = ({ instrumentId }: { instrumentId: string }) => {
  const query = useFundamentals(instrumentId);
  const snapshot = query.data?.data.snapshot;
  return (
    <Card className="market-section fundamentals-panel">
      <div className="market-heading">
        <div>
          <h2>Фундаментальные показатели</h2>
          <p>Показатели компании, не отдельного брокерского счёта.</p>
        </div>
        <button
          className="button button--secondary"
          type="button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Обновить
        </button>
      </div>
      <RequestState
        pending={query.isPending}
        error={query.data ? null : query.error}
        errorTitle="Показатели компании недоступны"
        onRetry={() => void query.refetch()}
      >
        {query.error && query.data && (
          <p role="alert">
            Обновление не удалось. Показаны ранее загруженные показатели.
          </p>
        )}
        {snapshot ? (
          <>
            <p>
              Фискальный период:{' '}
              {snapshot.fiscalPeriodStart
                ? formatMarketDate(snapshot.fiscalPeriodStart)
                : '—'}{' '}
              —{' '}
              {snapshot.fiscalPeriodEnd
                ? formatMarketDate(snapshot.fiscalPeriodEnd)
                : '—'}{' '}
              · Валюта: {snapshot.currency ?? 'неизвестна'}
            </p>
            <dl className="fundamentals-grid">
              {Object.entries(fundamentalLabels).map(([key, definition]) => (
                <div key={key}>
                  <dt>{definition.label}</dt>
                  <dd>
                    {formatFundamental(
                      snapshot.metrics[key as keyof typeof snapshot.metrics],
                      definition.unit,
                      snapshot.currency,
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p>
            Провайдер не предоставил фундаментальные показатели для этой
            компании. Это не означает нулевую выручку или прибыль.
          </p>
        )}
        <p className="market-note">
          TTM — последние 12 месяцев; MRQ — последний отчётный квартал. Дата
          фискального периода не является датой обновления каждого показателя.
          Мультипликаторы публикует провайдер; они не рассчитаны по текущей
          котировке кабинета. «—» означает неизвестное или неотличимое от
          отсутствующего значение.
        </p>
      </RequestState>
      <DataStatus
        generatedAt={query.data?.data.fetchedAt}
        warnings={query.data?.data.warnings}
      />
    </Card>
  );
};
