import { useInvestorLayout } from 'app/ui/MainLayout';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router';

import { useInvestorPortfolio } from 'shared/api/investor';
import {
  useInstrument,
  useMarketCalendar,
  usePriceHistory,
} from 'shared/api/market';
import {
  amountClassName,
  formatCompactMoney,
  formatPercent,
} from 'shared/lib/formatInvestor';
import {
  formatMarketDate,
  formatQuote,
  formatQuoteTime,
  instrumentKinds,
} from 'shared/lib/formatMarket';
import { Card } from 'shared/ui/Card';
import { DataStatus } from 'shared/ui/DataStatus/DataStatus';
import { EmptyState } from 'shared/ui/EmptyState';
import { RequestState } from 'shared/ui/RequestState/RequestState';
import { Skeleton } from 'shared/ui/Skeleton';
import { EventList } from 'entities/market/ui/EventList';
import { Fundamentals } from 'widgets/Fundamentals/Fundamentals';
import { PriceHistory } from 'widgets/PriceHistory/PriceHistory';
import { ReportHistory } from 'widgets/ReportHistory/ReportHistory';

export const InstrumentDetail = () => {
  const { instrumentId } = useParams();
  const { accountSelection, accounts } = useInvestorLayout();
  const instrument = useInstrument(instrumentId);
  const portfolio = useInvestorPortfolio(accountSelection);
  const dates = useMemo(() => {
    const to = new Date();
    return {
      historyFrom: new Date(to.getTime() - 30 * 86_400_000).toISOString(),
      from: new Date(new Date().setUTCHours(0, 0, 0, 0)).toISOString(),
      to: to.toISOString(),
      eventTo: new Date(to.getTime() + 90 * 86_400_000).toISOString(),
    };
  }, []);
  const history = usePriceHistory(
    instrumentId && instrument.data
      ? { instrumentId, from: dates.historyFrom, to: dates.to }
      : undefined,
  );
  const item = instrument.data?.data.instrument;
  const supportsEvents = Boolean(
    item && ['share', 'bond', 'etf'].includes(item.kind),
  );
  const calendar = useMarketCalendar(
    instrumentId && supportsEvents
      ? {
          mode: 'instruments',
          instrumentIds: [instrumentId],
          from: dates.from,
          to: dates.eventTo,
        }
      : undefined,
  );
  if (instrument.isPending) {
    return <Skeleton cards={3} />;
  }
  if (instrument.error || !item) {
    return (
      <Card>
        <EmptyState
          title="Инструмент недоступен"
          description={instrument.error?.message ?? 'Инструмент не найден.'}
          action={{
            label: 'Повторить',
            onClick: () => {
              void instrument.refetch();
            },
          }}
        />
      </Card>
    );
  }
  const holding = portfolio.data?.data.positions.find(
    (position) =>
      position.instrumentUid === item.uid ||
      Boolean(item.figi && position.figi === item.figi),
  );
  const accountNames = new Map(
    accounts.map((account) => [account.id, account.name]),
  );
  const refresh = () => {
    void instrument.refetch();
    void history.refetch();
    if (accountSelection) {
      void portfolio.refetch();
    }
    if (supportsEvents) {
      void calendar.refetch();
    }
  };
  return (
    <div className="market-page">
      <Link
        className="text-link"
        to={`/instruments?kind=${['share', 'bond', 'etf', 'index'].includes(item.kind) ? item.kind : 'share'}`}
      >
        ← Каталог инструментов
      </Link>
      <Card className="instrument-detail-header">
        <div>
          <span className="market-badge">{instrumentKinds[item.kind]}</span>
          <h2>{item.name}</h2>
          <p>
            {item.ticker}
            {item.isin ? ` · ${item.isin}` : ''}
          </p>
        </div>
        <div>
          <strong>{formatQuote(item.quote)}</strong>
          <small>Котировка: {formatQuoteTime(item.quote?.observedAt)}</small>
          <button
            className="button button--secondary"
            disabled={
              instrument.isFetching || history.isFetching || calendar.isFetching
            }
            onClick={refresh}
            type="button"
          >
            Обновить данные
          </button>
        </div>
      </Card>
      <div className="market-section-grid">
        <Card className="market-section">
          <h2>Параметры</h2>
          <dl className="instrument-facts">
            <div>
              <dt>Биржа</dt>
              <dd>{item.exchange ?? '—'}</dd>
            </div>
            <div>
              <dt>Валюта</dt>
              <dd>{item.currency ?? '—'}</dd>
            </div>
            <div>
              <dt>Лот</dt>
              <dd>{item.lot ?? '—'}</dd>
            </div>
            <div>
              <dt>Сектор</dt>
              <dd>{item.sector ?? '—'}</dd>
            </div>
            <div>
              <dt>Страна риска</dt>
              <dd>{item.country ?? '—'}</dd>
            </div>
            {item.kind === 'bond' && (
              <>
                <div>
                  <dt>Номинал</dt>
                  <dd>{formatCompactMoney(item.nominal ?? undefined)}</dd>
                </div>
                <div>
                  <dt>НКД</dt>
                  <dd>
                    {formatCompactMoney(item.accruedInterest ?? undefined)}
                  </dd>
                </div>
                <div>
                  <dt>Погашение</dt>
                  <dd>{formatMarketDate(item.maturityDate)}</dd>
                </div>
              </>
            )}
          </dl>
        </Card>
        <Card className="market-section">
          <h2>В твоём портфеле</h2>
          <RequestState
            pending={portfolio.isPending && Boolean(accountSelection)}
            error={portfolio.error}
            errorTitle="Позиция не загружена"
            onRetry={() => {
              if (accountSelection) {
                void portfolio.refetch();
              }
            }}
          >
            {holding ? (
              <>
                <strong className="holding-value">
                  {formatCompactMoney(holding.value)}
                </strong>
                <p>
                  {Number(holding.quantity).toLocaleString('ru-RU')} шт. ·{' '}
                  <span
                    className={amountClassName(holding.expectedYieldPercent)}
                  >
                    {formatPercent(holding.expectedYieldPercent, true)}
                  </span>
                </p>
                <p>
                  {holding.accountIds
                    .map((id) => accountNames.get(id) ?? 'Инвестиционный счёт')
                    .join(', ')}
                </p>
                <Link className="text-link" to="/portfolio">
                  Открыть портфель →
                </Link>
              </>
            ) : (
              <p>
                На выбранном счёте позиции нет. Переключи счёт или выбери «Все
                счета» для общего просмотра.
              </p>
            )}
          </RequestState>
        </Card>
      </div>
      {item.kind === 'share' && <Fundamentals key={item.uid} instrumentId={item.uid} />}
      {item.kind === 'share' && <>
        <div className="market-filter-row"><Link className="button button--secondary" to={`/companies/compare?ids=${encodeURIComponent(item.uid)}`}>Сравнить с другой компанией</Link><Link className="text-link" to="/calculators">Открыть калькуляторы →</Link></div>
        <ReportHistory key={item.uid} instrumentId={item.uid} assetUid={item.assetUid} />
      </>}
      <Card className="market-section">
        <h2>История цены · 30 дней</h2>
        <RequestState
          pending={history.isPending}
          error={history.error}
          errorTitle="История недоступна"
          onRetry={() => {
            void history.refetch();
          }}
        >
          {history.data && (
            <>
              <PriceHistory data={history.data.data} />
              <DataStatus
                generatedAt={history.data.meta.generatedAt}
                warnings={history.data.data.warnings}
              />
            </>
          )}
        </RequestState>
      </Card>
      {supportsEvents && (
        <Card className="market-section">
          <div className="market-heading">
            <h2>Ближайшие события · 90 дней</h2>
            <Link
              className="text-link"
              to={`/calendar?instrument=${encodeURIComponent(item.uid)}`}
            >
              Календарь →
            </Link>
          </div>
          <RequestState
            pending={calendar.isPending}
            error={calendar.error}
            errorTitle="События недоступны"
            onRetry={() => {
              void calendar.refetch();
            }}
          >
            {calendar.data?.data.events.length ? (
              <EventList events={calendar.data.data.events} />
            ) : (
              <p>Нет объявленных событий в доступных данных.</p>
            )}
          </RequestState>
          <DataStatus
            generatedAt={calendar.data?.meta.generatedAt}
            warnings={calendar.data?.data.warnings}
          />
        </Card>
      )}
      <DataStatus
        generatedAt={instrument.data?.meta.generatedAt}
        warnings={instrument.data?.data.warnings}
      />
      {item.kind === 'bond' && (
        <p className="market-note">
          Биржевая котировка облигации — процент номинала, не рублёвая
          стоимость. НКД показан отдельно. Календарь и текущая позиция не
          гарантируют будущие выплаты.
        </p>
      )}
    </div>
  );
};
