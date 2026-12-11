import { useInvestorLayout } from 'app/ui/MainLayout';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import {
  useInvestorAnalytics,
  useInvestorOperations,
  useInvestorPortfolio,
} from 'shared/api/investor';
import {
  ANALYTICS_ROUTE,
  OPERATIONS_ROUTE,
  PORTFOLIO_ROUTE,
} from 'shared/lib/const/routes/fullPaths';
import {
  amountClassName,
  formatCompactMoney,
  formatDateTime,
  formatPercent,
  moneyFromNano,
  moneyToApproximateNumber,
  moneyToNano,
} from 'shared/lib/formatInvestor';
import { Card } from 'shared/ui/Card';
import { DataStatus } from 'shared/ui/DataStatus/DataStatus';
import { EmptyState } from 'shared/ui/EmptyState';
import { Icon } from 'shared/ui/Icon';
import { MetricCard } from 'shared/ui/MetricCard';
import { Select } from 'shared/ui/Select';
import { Skeleton } from 'shared/ui/Skeleton';
import { MarketSummary } from 'entities/market/ui/InstrumentCards';
import { OperationList } from 'entities/operation/ui';
import { AllocationChart } from 'widgets/AllocationChart';
import { PeriodIncome } from 'widgets/PeriodIncome/PeriodIncome';
import { PortfolioChart } from 'widgets/PortfolioChart';
import { UpcomingEvents } from 'widgets/UpcomingEvents/UpcomingEvents';
import {
  earliestInvestmentOpening,
  formatOverviewRange,
  moscowDate,
  overviewPeriods,
  overviewRange,
  parseOverviewPeriod,
  validateOverviewDates,
} from '../model/period';

import './overview.css';

const periodOptions = overviewPeriods.map((period) => ({
  id: period.id,
  name: period.name,
  option: period.id,
}));

export const Overview = () => {
  const {
    accountSelection,
    accounts,
    accountsError,
    accountsLoading,
    refetchAccounts,
  } = useInvestorLayout();
  const [params, setParams] = useSearchParams();
  const period = parseOverviewPeriod(params.get('period'));
  const customFrom = params.get('from') ?? undefined;
  const customTo = params.get('to') ?? undefined;
  const today = moscowDate(new Date());
  const openedAt = earliestInvestmentOpening(accounts.filter((account) => accountSelection &&
    ('scope' in accountSelection
      ? account.status === 'open' && ['broker', 'iis', 'smart'].includes(account.type)
      : account.id === accountSelection.accountId)));
  const range = useMemo(
    () =>
      overviewRange(
        { period, from: customFrom, to: customTo, openedAt },
        new Date(`${today}T23:59:59.999+03:00`),
      ),
    [period, customFrom, customTo, today, openedAt],
  );
  const [draftFrom, setDraftFrom] = useState(range.fromDate);
  const [draftTo, setDraftTo] = useState(range.toDate);
  useEffect(() => {
    setDraftFrom(range.fromDate);
    setDraftTo(range.toDate);
  }, [range.fromDate, range.toDate]);
  const draftError = validateOverviewDates(
    draftFrom,
    draftTo,
    moscowDate(new Date()),
  );
  const periodLabel = range.error
    ? 'Период не выбран'
    : formatOverviewRange(range.fromDate, range.toDate);
  const periodControls = (
    <Card className="overview-period">
      <div className="overview-period__heading">
        <div>
          <h2>Период обзора</h2>
          <p>{period === 'all' ? 'За всё время · ' : ''}{periodLabel} · МСК</p>
        </div>
        <Select
          ariaLabel="Период обзора"
          className="overview-period__select"
          label="Период"
          options={periodOptions}
          value={period}
          onChange={(value) => {
            if (!value) {
              return;
            }
            const next = new URLSearchParams(params);
            next.set('period', value);
            if (value === 'custom') {
              const initial = period === 'all' ? overviewRange({ period: '1m' }, new Date()) : range;
              next.set('from', initial.fromDate);
              next.set('to', initial.toDate);
            } else {
              next.delete('from');
              next.delete('to');
            }
            setParams(next);
          }}
        />
      </div>
      {period === 'custom' && (
        <form
          className="overview-period__dates"
          onSubmit={(event) => {
            event.preventDefault();
            if (draftError) {
              return;
            }
            const next = new URLSearchParams(params);
            next.set('from', draftFrom);
            next.set('to', draftTo);
            setParams(next);
          }}
        >
          <label className="market-field">
            С
            <input
              aria-label="Начало периода"
              aria-describedby={
                draftError ? 'overview-period-error' : undefined
              }
              className="market-input"
              type="date"
              max={draftTo || moscowDate(new Date())}
              value={draftFrom}
              onChange={(event) => setDraftFrom(event.target.value)}
            />
          </label>
          <label className="market-field">
            По
            <input
              aria-label="Окончание периода"
              aria-describedby={
                draftError ? 'overview-period-error' : undefined
              }
              className="market-input"
              type="date"
              min={draftFrom}
              max={moscowDate(new Date())}
              value={draftTo}
              onChange={(event) => setDraftTo(event.target.value)}
            />
          </label>
          <button
            className="button button--secondary"
            disabled={Boolean(draftError)}
            type="submit"
          >
            Применить
          </button>
          {draftError && (
            <p
              className="overview-period__error"
              id="overview-period-error"
              role="alert"
            >
              {draftError}
            </p>
          )}
        </form>
      )}
      <small>
        Период применяется к графику, результату за период, выплатам и
        операциям. Стоимость, свободные средства и состав портфеля показаны на
        текущий момент.
      </small>
      {period === 'all' && <small>С даты открытия выбранного счёта; для «Всех счетов» — с самого раннего открытия среди включённых счетов. Закрытые счета не входят в сводку.</small>}
    </Card>
  );
  const analyticsRequest = useMemo(
    () =>
      accountSelection && range.from && range.to
        ? {
            ...accountSelection,
            ...(period === 'all' ? { period: 'all' as const } : { from: range.from }),
            to: range.toDate === today ? undefined : range.to,
            interval: period === 'all' ? 'month' as const : 'day' as const,
          }
        : undefined,
    [accountSelection, range.from, range.to, range.toDate, today, period],
  );
  const operationsRequest = useMemo(
    () =>
      accountSelection && range.from && range.to
        ? {
            ...accountSelection,
            from: range.from,
            to: range.toDate === today ? undefined : range.to,
            limit: 5,
          }
        : undefined,
    [accountSelection, range.from, range.to, range.toDate, today],
  );
  const portfolio = useInvestorPortfolio(accountSelection);
  const operations = useInvestorOperations(operationsRequest);
  const analytics = useInvestorAnalytics(analyticsRequest);

  const isLoading =
    accountsLoading ||
    (Boolean(accountSelection) &&
      (portfolio.isPending || operations.isPending || analytics.isPending));
  const error =
    accountsError ?? portfolio.error ?? operations.error ?? analytics.error;

  if (range.error && !accountsLoading && !accountsError && accountSelection) {
    return (
      <div className="overview-page">
        {periodControls}
        <Card>
          <EmptyState title="Некорректный период" description={range.error} />
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="overview-page">
        {periodControls}
        <Card className="page-state-card">
          <EmptyState
            action={{
              label: 'Повторить',
              onClick: () => {
                refetchAccounts();
                void portfolio.refetch();
                if (operationsRequest) {
                  void operations.refetch();
                }
                if (analyticsRequest) {
                  void analytics.refetch();
                }
              },
            }}
            description={error.message}
            icon="database"
            title="Не удалось загрузить обзор"
          />
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="overview-page">
        {periodControls}
        <Skeleton cards={6} />
      </div>
    );
  }

  const portfolioData = portfolio.data?.data;
  const operationsData = operations.data?.data;
  const analyticsData = analytics.data?.data;

  if (!accountSelection || !portfolioData) {
    return (
      <div className="overview-page">
        {periodControls}
        <Card className="page-state-card">
          <EmptyState
            description="Когда в T‑Банке появится открытый брокерский счёт, здесь будет сводка портфеля."
            icon="portfolio"
            title="Нет доступных счетов"
          />
        </Card>
      </div>
    );
  }

  const performance = analyticsData?.performance ?? [];
  const firstPoint = performance[0];
  const graphRange =
    firstPoint && performance.at(-1)
      ? formatOverviewRange(firstPoint.at, performance.at(-1)!.at)
      : null;
  const incomeTotal = (kind: 'dividends' | 'coupons') =>
    analyticsData
      ? moneyFromNano(
          analyticsData.income.reduce(
            (total, item) =>
              item[kind].currency.toLowerCase() ===
              analyticsData.baseCurrency.toLowerCase()
                ? total + moneyToNano(item[kind])
                : total,
            0n,
          ),
          analyticsData.baseCurrency,
        )
      : undefined;
  const activityPoints = performance.slice(-7);
  const activityValues = activityPoints.map((point) =>
    moneyToApproximateNumber(point.value),
  );
  const activityMax = Math.max(...activityValues, 1);
  const recentOperations = operationsData?.items.slice(0, 4) ?? [];
  const account = portfolioData.scope === 'account'
    ? accounts.find((item) => item.id === portfolioData.accountId)
    : undefined;
  const accountName = account?.name ?? 'Все счета';
  const incomeAccountName = analyticsData?.scope === 'account'
    ? accounts.find((item) => item.id === analyticsData.accountId)?.name ?? 'Выбранный счёт'
    : 'Все счета';
  const analyticsPeriodLabel = analytics.isPlaceholderData ? 'предыдущий период' : periodLabel;
  const operationsPeriodLabel = operations.isPlaceholderData ? 'предыдущий период' : periodLabel;
  const accountNames = account
    ? undefined
    : Object.fromEntries(accounts.map((item) => [item.id, item.name]));

  return (
    <div className="overview-page">
      {periodControls}
      <PeriodIncome
        accountLabel={incomeAccountName}
        data={analyticsData?.periodIncome}
        updating={analytics.isFetching}
      />
      <div className="dashboard-grid">
        <Card className="hero-card">
          <div className="card-heading">
            <div>
              <span>Стоимость портфеля</span>
              <strong>{formatCompactMoney(portfolioData.totalValue)}</strong>
              <small>На {formatDateTime(portfolioData.asOf)}</small>
            </div>
          </div>
          <p className="overview-range-label">Оценка текущего состава по старым котировкам · {analyticsPeriodLabel}</p>
          {performance.length > 1 ? (
            <PortfolioChart
              points={performance}
              ariaLabel={`Оценка текущего состава по историческим котировкам за ${analyticsPeriodLabel}`}
            />
          ) : (
            <div className="chart-placeholder">
              Недостаточно данных для графика
            </div>
          )}
          <small className="overview-range-label">
            {graphRange
              ? `Доступные наблюдения: ${graphRange}`
              : 'В выбранном периоде нет наблюдений.'}
          </small>
          <small className="overview-range-label">График не учитывает изменение состава портфеля и не используется для общего дохода.</small>
          {period === 'all' && !analytics.isPlaceholderData && analyticsData?.quality.warnings.length ? (
            <DataStatus generatedAt={analytics.data?.meta.generatedAt} warnings={analyticsData.quality.warnings} />
          ) : null}
        </Card>

        <Card className="result-card">
          <div className="card-heading">
            <div>
              <span>Открытые позиции</span>
              <small>Результат за всё время по текущим позициям</small>
              <small>Не зависит от выбранного периода</small>
            </div>
            <Icon name="analytics" />
          </div>
          <div
            aria-label={`Доходность ${formatPercent(portfolioData.expectedYieldPercent)}`}
            className={`result-ring ${amountClassName(portfolioData.expectedYieldPercent) ?? ''}`}
            role="img"
            style={
              {
                '--ring-progress': `${Math.min(Math.abs(portfolioData.expectedYieldPercent) * 3, 100)}%`,
              } as React.CSSProperties
            }
          >
            <span>
              <strong>
                {formatPercent(portfolioData.expectedYieldPercent, true)}
              </strong>
              <small>доходность</small>
            </span>
          </div>
          <span
            className={amountClassName(
              moneyToNano(portfolioData.expectedYield),
            )}
          >
            {formatCompactMoney(portfolioData.expectedYield)}
          </span>
        </Card>

        <Card className="cash-card">
          <div className="card-heading">
            <div>
              <span>Свободные средства</span>
              <small>{accountName}</small>
            </div>
            <Icon name="wallet" />
          </div>
          <dl className="cash-list">
            {portfolioData.availableCash.map((item) => (
              <div key={item.currency}>
                <dt>{item.currency.toUpperCase()}</dt>
                <dd>{formatCompactMoney(item)}</dd>
              </div>
            ))}
            <div>
              <dt>Заблокировано</dt>
              <dd>
                {portfolioData.blockedCash.length > 0
                  ? portfolioData.blockedCash
                      .map(formatCompactMoney)
                      .join(' · ')
                  : '—'}
              </dd>
            </div>
          </dl>
        </Card>

        <div className="metric-grid dashboard-grid__metrics">
          <MetricCard
            accent="blue"
            caption={`За ${analyticsPeriodLabel}`}
            icon="trendUp"
            label="Дивиденды"
            value={formatCompactMoney(incomeTotal('dividends'))}
          />
          <MetricCard
            accent="purple"
            caption={`За ${analyticsPeriodLabel}`}
            icon="calendar"
            label="Купоны"
            value={formatCompactMoney(incomeTotal('coupons'))}
          />
          <MetricCard
            accent="orange"
            caption={`${portfolioData.positions.length} инструментов`}
            icon="briefcase"
            label="Позиции"
            value={portfolioData.positions.length}
          />
        </div>

        <Card className="activity-card">
          <div className="card-heading">
            <div>
              <span>Оценка текущего состава</span>
              <small>
                {graphRange
                  ? `Последние ${activityPoints.length} наблюдений · ${formatOverviewRange(activityPoints[0].at, activityPoints.at(-1)!.at)}`
                  : 'Нет наблюдений в выбранном периоде'}
              </small>
            </div>
            <Link className="text-link" to={ANALYTICS_ROUTE}>
              Подробнее <Icon name="arrowRight" size={16} />
            </Link>
          </div>
          <div
            className="mini-bars"
            role="img"
            aria-label={`Последние наблюдения портфеля за ${analyticsPeriodLabel}`}
          >
            {activityPoints.map((point) => (
              <span
                key={point.at}
                style={{
                  height: `${Math.max((moneyToApproximateNumber(point.value) / activityMax) * 100, 1)}%`,
                }}
                title={`${formatDateTime(point.at)} · ${formatCompactMoney(point.value)}`}
              />
            ))}
          </div>
        </Card>

        <Card className="allocation-card">
          <div className="card-heading">
            <div>
              <span>Структура</span>
              <small>По классам активов</small>
            </div>
            <Link
              className="icon-link"
              to={PORTFOLIO_ROUTE}
              aria-label="Открыть портфель"
            >
              <Icon name="arrowRight" size={18} />
            </Link>
          </div>
          <AllocationChart items={portfolioData.allocation} />
        </Card>

        <Card className="operations-card">
          <div className="card-heading">
            <div>
              <span>Последние операции</span>
              <small>За {operationsPeriodLabel}</small>
              <small>
                {operations.data?.meta.generatedAt
                  ? `Обновлено ${formatDateTime(operations.data.meta.generatedAt)}`
                  : accountName}
              </small>
            </div>
            <Link className="text-link" to={OPERATIONS_ROUTE}>
              Все операции <Icon name="arrowRight" size={16} />
            </Link>
          </div>
          {recentOperations.length > 0 ? (
            <OperationList
              accountNames={accountNames}
              compact
              items={recentOperations}
            />
          ) : (
            <EmptyState
              description={`За ${operationsPeriodLabel} по счёту не было движений.`}
              icon="history"
              title="Операций пока нет"
            />
          )}
        </Card>
        <UpcomingEvents />
        <section className="overview-market" aria-label="Сводка рынка">
          <MarketSummary compact />
        </section>
      </div>
    </div>
  );
};
