import { useInvestorLayout } from 'app/ui/MainLayout';
import { useMemo, useState } from 'react';

import { AccountType, InstrumentKind, useInvestorPortfolio } from 'shared/api/investor';
import {
  amountClassName,
  formatCompactMoney,
  formatPercent,
  moneyToNano,
} from 'shared/lib/formatInvestor';
import { Card } from 'shared/ui/Card';
import { EmptyState } from 'shared/ui/EmptyState';
import { Icon } from 'shared/ui/Icon';
import { Select } from 'shared/ui/Select';
import { Skeleton } from 'shared/ui/Skeleton';
import { PositionList, PositionsTable } from 'entities/portfolio/ui';
import { AllocationChart } from 'widgets/AllocationChart';

type PositionFilter = 'all' | InstrumentKind;

const positionFilterOptions = [
  { id: 'all', name: 'Все активы', option: 'all' as const },
  { id: 'share', name: 'Акции', option: 'share' as const },
  { id: 'bond', name: 'Облигации', option: 'bond' as const },
  { id: 'etf', name: 'Фонды', option: 'etf' as const },
  { id: 'currency', name: 'Валюта', option: 'currency' as const },
];

const accountDescriptions: Record<AccountType, string> = {
  broker: 'Брокерский',
  iis: 'Индивидуальный инвестиционный',
  'invest-box': 'Инвесткопилка',
  smart: 'Смарт-счёт',
  unknown: 'Инвестиционный счёт',
};

export const Portfolio = () => {
  const {
    accountId,
    accountSelection,
    accounts,
    accountsError,
    accountsLoading,
    refetchAccounts,
  } =
    useInvestorLayout();
  const query = useInvestorPortfolio(accountSelection);
  const [filter, setFilter] = useState<PositionFilter>('all');
  const [sortDescending, setSortDescending] = useState(true);
  const accountNames = useMemo(
    () => new Map(accounts.map((item) => [item.id, item.name])),
    [accounts],
  );

  const positions = useMemo(() => {
    const source = query.data?.data.positions ?? [];
    const filtered =
      filter === 'all'
        ? source
        : source.filter((position) => position.instrumentType === filter);

    return [...filtered].sort((first, second) => {
      const difference = first.expectedYieldPercent - second.expectedYieldPercent;
      return sortDescending ? -difference : difference;
    });
  }, [filter, query.data?.data.positions, sortDescending]);

  if (accountsLoading || (accountId && query.isPending)) {
    return <Skeleton cards={5} />;
  }

  const error = accountsError ?? query.error;
  if (error) {
    return (
      <Card className="page-state-card">
        <EmptyState
          action={{
            label: 'Повторить',
            onClick: () => {
              refetchAccounts();
              void query.refetch();
            },
          }}
          description={error.message}
          icon="database"
          title="Не удалось загрузить портфель"
        />
      </Card>
    );
  }

  const data = query.data?.data;
  if (!accountSelection || !data) {
    return (
      <Card className="page-state-card">
        <EmptyState
          description="Подключённые брокерские счета появятся здесь автоматически."
          icon="portfolio"
          title="Портфель пока пуст"
        />
      </Card>
    );
  }

  const account = data.scope === 'account'
    ? accounts.find((item) => item.id === data.accountId)
    : undefined;
  const accountName = account?.name ?? 'Все счета';
  let accountDescription = `Сводно по ${data.accountIds.length} счетам`;
  if (account) {
    accountDescription = accountDescriptions[account.type];
  }

  return (
    <div className="portfolio-page">
      <section className="kpi-grid">
        <Card as="article" className="kpi-card">
          <span>Стоимость</span>
          <strong>{formatCompactMoney(data.totalValue)}</strong>
          <small className={amountClassName(data.expectedYieldPercent)}>
            {formatPercent(data.expectedYieldPercent, true)} за всё время
          </small>
        </Card>
        <Card as="article" className="kpi-card">
          <span>Результат</span>
          <strong className={amountClassName(moneyToNano(data.expectedYield))}>
            {formatCompactMoney(data.expectedYield)}
          </strong>
          <small>По открытым позициям</small>
        </Card>
        <Card as="article" className="kpi-card">
          <span>Свободные средства</span>
          <strong>{formatCompactMoney(data.availableCash[0])}</strong>
          <small>На счёте {accountName}</small>
        </Card>
        <Card as="article" className="kpi-card">
          <span>Позиций</span>
          <strong>{data.positions.length}</strong>
          <small>{data.allocation.length} класса активов</small>
        </Card>
      </section>

      <Card className="positions-panel">
        <div className="card-heading card-heading--wrap">
          <div>
            <span>Позиции</span>
            <small>
              {accountName} · данные на{' '}
              {data.asOf
                ? new Date(data.asOf).toLocaleTimeString('ru-RU', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '—'}
            </small>
          </div>
          <div className="table-controls">
            <Select
              ariaLabel="Класс актива"
              className="select-control"
              onChange={(value) => setFilter(value ?? 'all')}
              options={positionFilterOptions}
              size="compact"
              value={filter}
            />
            <button
              className="button button--secondary button--compact"
              onClick={() => setSortDescending((value) => !value)}
              type="button"
            >
              <Icon name="analytics" size={17} />
              Доходность {sortDescending ? '↓' : '↑'}
            </button>
          </div>
        </div>
        {positions.length > 0 ? (
          <>
            <div className="desktop-only">
              <PositionsTable accountNames={accountNames} positions={positions} />
            </div>
            <div className="mobile-only">
              <PositionList accountNames={accountNames} positions={positions} />
            </div>
          </>
        ) : (
          <EmptyState
            description="Измените фильтр, чтобы увидеть другие активы."
            icon="filter"
            title="Нет позиций этого типа"
          />
        )}
      </Card>

      <Card className="accounts-panel">
        <div className="card-heading">
          <div>
            <span>Выбранный счёт</span>
            <small>Источник данных · T‑Банк</small>
          </div>
          <Icon name="landmark" />
        </div>
        <div className="account-summary">
          <span className="account-summary__icon">
            <Icon name={account?.type === 'iis' ? 'shield' : 'briefcase'} />
          </span>
          <span>
            <strong>{accountName}</strong>
            <small>{accountDescription}</small>
          </span>
          <b>{formatCompactMoney(data.totalValue)}</b>
        </div>
        <AllocationChart items={data.allocation} />
      </Card>
    </div>
  );
};
