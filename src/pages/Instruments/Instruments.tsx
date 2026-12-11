import { useInvestorLayout } from 'app/ui/MainLayout';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { useInvestorPortfolio } from 'shared/api/investor';
import {
  CatalogItem,
  CatalogKind,
  useInstrumentCatalog,
} from 'shared/api/market';
import { instrumentKinds } from 'shared/lib/formatMarket';
import { Card } from 'shared/ui/Card';
import { DataStatus } from 'shared/ui/DataStatus/DataStatus';
import { EmptyState } from 'shared/ui/EmptyState';
import { RequestState } from 'shared/ui/RequestState/RequestState';
import { InstrumentCards } from 'entities/market/ui/InstrumentCards';
import { ScreenerTable } from 'entities/market/ui/ScreenerTable';
import { filterKeys, readScreener } from './screener';
import { ScreenerFilters } from './ScreenerFilters';

const kinds: CatalogKind[] = ['share', 'bond', 'etf', 'index'];
export const Instruments = () => {
  const {
    accountSelection,
    accounts,
    accountsLoading,
    accountsError,
    refetchAccounts,
  } = useInvestorLayout();
  const [params, setParams] = useSearchParams();
  const requestedKind = params.get('kind') as CatalogKind;
  const kind = kinds.includes(requestedKind) ? requestedKind : 'share';
  const query = params.get('q') ?? '';
  const [search, setSearch] = useState(query);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query), 300);
    return () => clearTimeout(timer);
  }, [query]);
  const own = params.get('mode') === 'portfolio';
  const rawPage = Number(params.get('page') ?? 1);
  const page =
    Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 1000 ? rawPage : 1;
  const screener = readScreener(params, kind);
  const catalog = useInstrumentCatalog(
    { kind, query: search, page, limit: 20, ...screener.filters },
    !own && search === query && !screener.error,
  );
  const portfolio = useInvestorPortfolio(own ? accountSelection : undefined);
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (key === 'kind') {
      filterKeys.forEach((item) => next.delete(item));
    }
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') {
      next.delete('page');
    }
    setParams(next, { replace: key === 'q' });
  };
  const ownPositions =
    portfolio.data?.data.positions.filter(
      (item) =>
        item.instrumentType === kind &&
        `${item.name} ${item.ticker}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    ) ?? [];
  const ownItems: CatalogItem[] = ownPositions.map((item) => ({
    uid: item.instrumentUid,
    name: item.name,
    ticker: item.ticker,
    kind: item.instrumentType,
    currency: item.currentPrice.currency,
    lot: null,
    nominal: null,
    accruedInterest: null,
    quote: {
      value: String(
        Number(item.currentPrice.units) + item.currentPrice.nano / 1e9,
      ),
      unit: 'currency',
      currency: item.currentPrice.currency,
      observedAt: portfolio.data?.data.asOf ?? null,
    },
  }));
  const items = own ? ownItems : (catalog.data?.data.items ?? []);
  const error = own ? (accountsError ?? portfolio.error) : catalog.error;
  const pending = own
    ? accountsLoading || (Boolean(accountSelection) && portfolio.isPending)
    : catalog.isPending && !screener.error;
  const total = own ? ownItems.length : (catalog.data?.data.total ?? 0);
  return (
    <div className="market-page">
      <div className="market-heading">
        <Link className="text-link" to="/companies/compare">Сравнить компании →</Link>
        <div>
          <h2>{own ? 'Мои инструменты' : 'Скринер инструментов'}</h2>
          <p>
            {own
              ? 'Активы выбранного счёта. Цены в валюте из текущего портфеля.'
              : 'Каталог T‑Invest. Доступность отдельных инструментов и котировок может различаться.'}
          </p>
        </div>
        <button
          className="button button--secondary"
          disabled={
            pending ||
            (!own && (search !== query || Boolean(screener.error))) ||
            (own
              ? portfolio.isFetching || !accountSelection
              : catalog.isFetching)
          }
          onClick={() => {
            if (own) {
              refetchAccounts();
              void portfolio.refetch();
            } else {
              void catalog.refetch();
            }
          }}
          type="button"
        >
          Обновить
        </button>
      </div>
      <Card className="market-filters">
        <div className="market-tabs" aria-label="Класс инструментов">
          {kinds.map((item) => (
            <button
              aria-pressed={kind === item}
              className={kind === item ? 'is-selected' : ''}
              key={item}
              onClick={() => update('kind', item)}
              type="button"
            >
              {instrumentKinds[item]}
            </button>
          ))}
        </div>
        <div className="market-filter-row">
          <input
            aria-label="Поиск инструмента"
            className="market-input"
            maxLength={100}
            onChange={(event) => update('q', event.target.value)}
            placeholder="Название, тикер или ISIN"
            type="search"
            value={query}
          />
          <label className="market-toggle">
            <input
              checked={own}
              onChange={(event) =>
                update('mode', event.target.checked ? 'portfolio' : '')
              }
              type="checkbox"
            />
            В моём портфеле
          </label>
        </div>
        {!own && (
          <ScreenerFilters
            kind={kind}
            facets={catalog.data?.data.facets}
            params={params}
            update={update}
            reset={() => {
              const next = new URLSearchParams(params);
              filterKeys.forEach((key) => next.delete(key));
              next.delete('page');
              setParams(next);
            }}
          />
        )}
        {!own && screener.error && <p role="alert">{screener.error}</p>}
        {own && (
          <p className="market-note">
            Расширенные фильтры и мультипликаторы доступны в общем каталоге.
            Здесь показаны позиции выбранного счёта.
          </p>
        )}
      </Card>
      {!own && catalog.isPlaceholderData && (
        <p role="status">
          Обновляем выборку. Пока показаны предыдущие результаты.
        </p>
      )}
      {!own && catalog.data && (
        <p className="market-note">
          Совпадений по доступным данным: {total}.{' '}
          {kind === 'share'
            ? 'Мультипликаторы публикует T‑Invest. Нули провайдера неотличимы от отсутствующих значений и показаны как «—».'
            : 'Фильтры применены до пагинации. Классификация риска не является кредитным рейтингом.'}
        </p>
      )}
      <RequestState
        pending={pending}
        error={error}
        loadingCards={3}
        errorTitle="Не удалось загрузить инструменты"
        onRetry={() => {
          if (own) {
            refetchAccounts();
            if (accountSelection) {
              void portfolio.refetch();
            }
          } else {
            void catalog.refetch();
          }
        }}
      >
        {Boolean(items.length) && !own && <ScreenerTable items={items} />}
        {Boolean(items.length) && own && (
          <InstrumentCards
            items={items}
            positions={ownPositions}
            accountNames={new Map(accounts.map((item) => [item.id, item.name]))}
          />
        )}
        {!items.length && (
          <Card>
            <EmptyState
              title={
                !own && catalog.data?.data.status === 'partial'
                  ? 'Нет подтверждённых совпадений'
                  : 'Инструменты не найдены'
              }
              description={
                own && !accountSelection
                  ? 'Нет доступного счёта. Общий каталог можно открыть без выбора счёта.'
                  : 'Измени поиск или фильтры. При неполных данных провайдера это не означает отсутствия подходящих бумаг на рынке.'
              }
            />
          </Card>
        )}
      </RequestState>
      {!own && total > 20 && (
        <div className="market-pagination">
          <button
            className="button button--secondary"
            disabled={page <= 1 || catalog.isFetching || search !== query}
            onClick={() => update('page', String(page - 1))}
            type="button"
          >
            Назад
          </button>
          <span>
            Страница {page} · всего {total}
          </span>
          <button
            className="button button--secondary"
            disabled={
              page * 20 >= total || catalog.isFetching || search !== query
            }
            onClick={() => update('page', String(page + 1))}
            type="button"
          >
            Далее
          </button>
        </div>
      )}
      <DataStatus
        generatedAt={
          own
            ? portfolio.data?.meta.generatedAt
            : catalog.data?.meta.generatedAt
        }
        warnings={own ? [] : catalog.data?.data.warnings}
      />
    </div>
  );
};
