import { useInvestorLayout } from 'app/ui/MainLayout';
import { useMemo } from 'react';
import { Link } from 'react-router';

import { useMarketCalendar } from 'shared/api/market';
import { Card } from 'shared/ui/Card';
import { DataStatus } from 'shared/ui/DataStatus/DataStatus';
import { RequestState } from 'shared/ui/RequestState/RequestState';
import { EventList } from 'entities/market/ui/EventList';

export const UpcomingEvents = () => {
  const {
    accountSelection,
    accounts,
    accountsLoading,
    accountsError,
    refetchAccounts,
  } = useInvestorLayout();
  const period = useMemo(() => {
    const from = new Date();
    from.setUTCHours(0, 0, 0, 0);
    return {
      from: from.toISOString(),
      to: new Date(from.getTime() + 90 * 86_400_000).toISOString(),
    };
  }, []);
  const query = useMarketCalendar(
    accountSelection
      ? { mode: 'portfolio', ...accountSelection, ...period }
      : undefined,
  );
  return (
    <Card className="overview-upcoming market-section">
      <div className="market-heading">
        <h2>Ближайшие события портфеля</h2>
        <Link className="text-link" to="/calendar">
          Все события →
        </Link>
      </div>
      <RequestState
        pending={
          accountsLoading || (query.isPending && Boolean(accountSelection))
        }
        error={accountsError ?? query.error}
        errorTitle="Календарь временно недоступен"
        onRetry={() => {
          refetchAccounts();
          if (accountSelection) {
            void query.refetch();
          }
        }}
      >
        {query.data?.data.events.length ? (
          <EventList
            events={query.data.data.events.slice(0, 3)}
            accountNames={
              new Map(accounts.map((account) => [account.id, account.name]))
            }
          />
        ) : (
          <p>
            {accountSelection
              ? 'На ближайшие 90 дней нет объявленных событий в доступных данных.'
              : 'Выбери доступный счёт, чтобы увидеть ближайшие события.'}
          </p>
        )}
      </RequestState>
      <DataStatus
        generatedAt={query.data?.meta.generatedAt}
        warnings={query.data?.data.warnings}
      />
      <small className="market-note">
        Дивиденды привязаны к дате реестра. Суммы указаны на одну бумагу, не как
        гарантированная выплата по портфелю.
      </small>
    </Card>
  );
};
