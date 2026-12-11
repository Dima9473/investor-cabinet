import { useInvestorLayout } from 'app/ui/MainLayout';
import { Link, useSearchParams } from 'react-router';

import { CalendarRequest, useMarketCalendar } from 'shared/api/market';
import { eventKinds } from 'shared/lib/formatMarket';
import { Card } from 'shared/ui/Card';
import { DataStatus } from 'shared/ui/DataStatus/DataStatus';
import { EmptyState } from 'shared/ui/EmptyState';
import { RequestState } from 'shared/ui/RequestState/RequestState';
import { EventList } from 'entities/market/ui/EventList';

export const Calendar = () => {
  const {
    accountSelection,
    accounts,
    accountsLoading,
    accountsError,
    refetchAccounts,
  } = useInvestorLayout();
  const [params, setParams] = useSearchParams();
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const rawMonth = params.get('month') ?? defaultMonth;
  const month =
    /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) &&
    Number(rawMonth.slice(0, 4)) >= 2000 &&
    Number(rawMonth.slice(0, 4)) <= 2100
      ? rawMonth
      : defaultMonth;
  const [year, monthNumber] = month.split('-').map(Number);
  const from = new Date(Date.UTC(year, monthNumber - 1, 1)).toISOString();
  const to = new Date(Date.UTC(year, monthNumber, 1) - 1).toISOString();
  const id = params.get('instrument');
  let request: CalendarRequest | undefined;
  if (id) {
    request = { mode: 'instruments', instrumentIds: [id], from, to };
  } else if (accountSelection) {
    request = { mode: 'portfolio', ...accountSelection, from, to };
  }
  const calendar = useMarketCalendar(request);
  const kind = params.get('type') ?? 'all';
  const query = params.get('q') ?? '';
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setParams(next, { replace: key === 'q' });
  };
  const events = (calendar.data?.data.events ?? []).filter(
    (item) =>
      (kind === 'all' || item.kind === kind) &&
      `${item.name} ${item.ticker}`.toLowerCase().includes(query.toLowerCase()),
  );
  const error = id ? calendar.error : (accountsError ?? calendar.error);
  const pending =
    (!id && accountsLoading) || (Boolean(request) && calendar.isPending);
  return (
    <div className="market-page">
      <div className="market-heading">
        <div>
          <h2>{id ? 'События инструмента' : 'Календарь портфеля'}</h2>
          <p>
            Для дивидендов — дата реестра, для купонов — дата выплаты. Погашение
            может быть частичным.
          </p>
        </div>
        <button
          className="button button--secondary"
          disabled={!request || calendar.isFetching}
          onClick={() => {
            if (!id) {
              refetchAccounts();
            }
            void calendar.refetch();
          }}
          type="button"
        >
          {calendar.isFetching ? 'Обновляем…' : 'Обновить'}
        </button>
      </div>
      {id && (
        <Link className="text-link" to="/calendar">
          ← События моего портфеля
        </Link>
      )}
      <Card className="market-filters">
        <div className="market-filter-row">
          <label className="market-field">
            Месяц
            <input
              className="market-input"
              min="2000-01"
              max="2100-12"
              type="month"
              value={month}
              onChange={(event) => update('month', event.target.value)}
            />
          </label>
          <input
            aria-label="Поиск события"
            className="market-input"
            placeholder="Название или тикер"
            type="search"
            value={query}
            onChange={(event) => update('q', event.target.value)}
          />
        </div>
        <div className="market-tabs" aria-label="Тип события">
          <button
            aria-pressed={kind === 'all'}
            className={kind === 'all' ? 'is-selected' : ''}
            onClick={() => update('type', '')}
            type="button"
          >
            Все события
          </button>
          {Object.entries(eventKinds).map(([value, name]) => (
            <button
              aria-pressed={kind === value}
              className={kind === value ? 'is-selected' : ''}
              key={value}
              onClick={() => update('type', value)}
              type="button"
            >
              {name}
            </button>
          ))}
        </div>
      </Card>
      <RequestState
        pending={pending}
        error={error}
        errorTitle="Не удалось загрузить календарь"
        loadingCards={2}
        onRetry={() => {
          if (!id) {
            refetchAccounts();
          }
          if (request) {
            void calendar.refetch();
          }
        }}
      >
        <Card className="market-calendar-panel">
          {events.length ? (
            <EventList
              events={events}
              accountNames={
                new Map(accounts.map((item) => [item.id, item.name]))
              }
            />
          ) : (
            <EmptyState
              icon="calendar"
              title="Нет объявленных событий"
              description={
                !request
                  ? 'Для календаря портфеля нужен доступный счёт.'
                  : 'На этот период провайдер не вернул событий по выбранным инструментам и фильтрам. Это не означает отсутствие будущих выплат.'
              }
            />
          )}
        </Card>
      </RequestState>
      <DataStatus
        generatedAt={calendar.data?.meta.generatedAt}
        warnings={calendar.data?.data.warnings}
      />
      {calendar.data && (
        <p className="market-note">
          Полностью загружено инструментов:{' '}
          {calendar.data.data.loadedInstruments} из{' '}
          {calendar.data.data.requestedInstruments}. Текущее владение не
          подтверждает право на выплату в дату реестра. Фактические зачисления
          смотри в «Операциях».
        </p>
      )}
    </div>
  );
};
