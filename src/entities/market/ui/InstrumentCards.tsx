import { Link } from 'react-router';

import { PortfolioPosition } from 'shared/api/investor';
import { CatalogItem, useMarketOverview } from 'shared/api/market';
import { amountClassName, formatPercent } from 'shared/lib/formatInvestor';
import {
  formatQuote,
  formatQuoteTime,
  instrumentKinds,
  instrumentLink,
} from 'shared/lib/formatMarket';
import { Card } from 'shared/ui/Card';
import { DataStatus } from 'shared/ui/DataStatus/DataStatus';
import { EmptyState } from 'shared/ui/EmptyState';
import { Skeleton } from 'shared/ui/Skeleton';

export const InstrumentCards = ({
  items,
  positions = [],
  accountNames,
}: {
  items: CatalogItem[];
  positions?: PortfolioPosition[];
  accountNames?: ReadonlyMap<string, string>;
}) => (
  <div className="instrument-grid">
    {items.map((item) => (
      <Card as="article" className="instrument-card" key={item.uid}>
        <div className="instrument-card__top">
          <span className="ticker-mark">{item.name.slice(0, 1)}</span>
          <span className="market-badge">{instrumentKinds[item.kind]}</span>
        </div>
        <Link className="instrument-card__name" to={instrumentLink(item.uid)}>
          {item.name}
        </Link>
        <small>
          {item.ticker}
          {item.isin ? ` · ${item.isin}` : ''}
        </small>
        <strong className="instrument-card__price">
          {formatQuote(item.quote)}
        </strong>
        <small>Котировка: {formatQuoteTime(item.quote?.observedAt)}</small>
        <div className="instrument-card__facts">
          <span>
            Лот <b>{item.lot ?? '—'}</b>
          </span>
          <span>{item.sector ?? item.exchange ?? 'Параметры в карточке'}</span>
        </div>
        {positions
          .filter((position) => position.instrumentUid === item.uid)
          .map((position) => (
            <small key={position.instrumentUid}>
              В портфеле: {Number(position.quantity).toLocaleString('ru-RU')}{' '}
              шт. ·{' '}
              {position.accountIds
                .map((id) => accountNames?.get(id) ?? 'Инвестиционный счёт')
                .join(', ')}
            </small>
          ))}
      </Card>
    ))}
  </div>
);

export const MarketSummary = ({ compact = false }: { compact?: boolean }) => {
  const query = useMarketOverview();
  if (query.isPending) {
    return <Skeleton cards={compact ? 1 : 3} />;
  }
  if (query.error) {
    return (
      <Card>
        <EmptyState
          title="Рыночные данные недоступны"
          description={query.error.message}
          action={{
            label: 'Повторить',
            onClick: () => {
              void query.refetch();
            },
          }}
        />
      </Card>
    );
  }
  const data = query.data?.data;
  return (
    <div className="market-summary">
      <div className="market-heading">
        <div>
          <h2>Рыночные ориентиры</h2>
          <p>
            Динамика между доступными завершёнными дневными свечами за последние
            7 дней.
          </p>
        </div>
        <button
          className="button button--secondary"
          disabled={query.isFetching}
          onClick={() => {
            void query.refetch();
          }}
          type="button"
        >
          {query.isFetching ? 'Обновляем…' : 'Обновить'}
        </button>
      </div>
      {!data?.items.length && (
        <Card>
          <EmptyState
            title="Нет доступных индексов"
            description="Провайдер не вернул индексы. Другие разделы кабинета продолжают работать."
          />
        </Card>
      )}
      <div className="market-index-grid">
        {(compact ? data?.items.slice(0, 3) : data?.items)?.map((item) => (
          <Card as="article" className="market-index-card" key={item.uid}>
            <span>{item.ticker}</span>
            <Link to={instrumentLink(item.uid)}>{item.name}</Link>
            <strong>{formatQuote(item.quote)}</strong>
            <span
              className={
                item.changePercent === null
                  ? ''
                  : amountClassName(item.changePercent)
              }
            >
              {item.changePercent === null
                ? 'Недостаточно истории'
                : formatPercent(item.changePercent, true)}
            </span>
            <small>Котировка: {formatQuoteTime(item.quote?.observedAt)}</small>
          </Card>
        ))}
      </div>
      <DataStatus
        generatedAt={query.data?.meta.generatedAt}
        warnings={data?.warnings}
      />
    </div>
  );
};
