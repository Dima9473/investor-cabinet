import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { DEMO_MODE } from 'lib/constants/env';
import { useTheme } from 'lib/useTheme';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router';

import {
  AccountSelection,
  investorQueryKeys,
  useInvestorAccounts,
} from 'shared/api/investor';
import {
  ANALYTICS_ROUTE,
  CALCULATORS_ROUTE,
  CALENDAR_ROUTE,
  COMPANY_COMPARISON_ROUTE,
  INSTRUMENTS_ROUTE,
  KNOWLEDGE_CATALOG_ROUTE,
  MARKET_ROUTE,
  OPERATIONS_ROUTE,
  OVERVIEW_ROUTE,
  PORTFOLIO_ROUTE,
} from 'shared/lib/const/routes/fullPaths';
import { Icon, IconName } from 'shared/ui/Icon';
import { Select } from 'shared/ui/Select';
import { useAuth } from 'features/auth';
import { InvestorOutletContext } from './context';

type NavigationItem = {
  icon: IconName;
  label: string;
  mobileLabel: string;
  path: string;
};

const ALL_ACCOUNTS_ID = '__all_accounts__';
const BANK_NAME = 't-bank';
const INVESTOR_QUERY_KEY = investorQueryKeys.all(BANK_NAME);

const navigation: NavigationItem[] = [
  { icon: 'dashboard', label: 'Обзор', mobileLabel: 'Главная', path: OVERVIEW_ROUTE },
  { icon: 'portfolio', label: 'Портфель', mobileLabel: 'Портфель', path: PORTFOLIO_ROUTE },
  { icon: 'operations', label: 'Операции', mobileLabel: 'Операции', path: OPERATIONS_ROUTE },
  { icon: 'analytics', label: 'Аналитика', mobileLabel: 'Аналитика', path: ANALYTICS_ROUTE },
  { icon: 'trendUp', label: 'Рынок', mobileLabel: 'Рынок', path: MARKET_ROUTE },
  { icon: 'briefcase', label: 'Инструменты', mobileLabel: 'Бумаги', path: INSTRUMENTS_ROUTE },
  { icon: 'calendar', label: 'Календарь', mobileLabel: 'Календарь', path: CALENDAR_ROUTE },
  { icon: 'compare', label: 'Сравнение компаний', mobileLabel: 'Сравнение', path: COMPANY_COMPARISON_ROUTE },
  { icon: 'calculator', label: 'Калькуляторы', mobileLabel: 'Расчёты', path: CALCULATORS_ROUTE },
  { icon: 'book', label: 'Каталог знаний', mobileLabel: 'Знания', path: KNOWLEDGE_CATALOG_ROUTE },
];

const pageTitles: Record<string, string> = {
  [ANALYTICS_ROUTE]: 'Аналитика',
  [KNOWLEDGE_CATALOG_ROUTE]: 'Каталог знаний',
  [OPERATIONS_ROUTE]: 'Операции',
  [OVERVIEW_ROUTE]: 'Обзор',
  [PORTFOLIO_ROUTE]: 'Портфель',
  [MARKET_ROUTE]: 'Рынок',
  [INSTRUMENTS_ROUTE]: 'Инструменты',
  [CALENDAR_ROUTE]: 'Календарь',
  [COMPANY_COMPARISON_ROUTE]: 'Сравнение компаний',
  [CALCULATORS_ROUTE]: 'Калькуляторы',
};
const mobilePrimary = [OVERVIEW_ROUTE, PORTFOLIO_ROUTE, MARKET_ROUTE, INSTRUMENTS_ROUTE];

export const MainLayout = () => {
  const {
    dismissLogoutError,
    isLoggingOut,
    logout,
    logoutError,
    user,
  } = useAuth();
  const { changeTheme, theme } = useTheme();
  const location = useLocation();
  const accountIndependent = [MARKET_ROUTE, COMPANY_COMPARISON_ROUTE].includes(location.pathname);
  const calculatorPage = location.pathname === CALCULATORS_ROUTE;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isRefreshing = useIsFetching({ queryKey: INVESTOR_QUERY_KEY }) > 0;
  const accountsQuery = useInvestorAccounts(BANK_NAME);
  const allAccounts = accountsQuery.data?.data.accounts;
  const accounts = useMemo(
    () => (allAccounts ?? []).filter(
      (item) =>
        item.status === 'open'
        && (item.type === 'broker' || item.type === 'iis' || item.type === 'smart'),
    ),
    [allAccounts],
  );
  const unsupportedAccountsCount = (allAccounts?.length ?? 0) - accounts.length;
  const [accountId, setAccountId] = useState<string>();
  const [search, setSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const accountOptions = useMemo(
    () => [
      ...(accounts.length > 1
        ? [{ id: ALL_ACCOUNTS_ID, name: 'Все счета', option: ALL_ACCOUNTS_ID }]
        : []),
      ...accounts.map((item) => ({ id: item.id, name: item.name, option: item.id })),
    ],
    [accounts],
  );
  const displayName = user?.displayName ?? 'Инвестор';
  const avatarLetter = Array.from(displayName.trim())[0]?.toUpperCase() ?? 'И';

  useEffect(() => {
    const allAccountsSelected = accountId === ALL_ACCOUNTS_ID && accounts.length > 1;
    if (!allAccountsSelected && !accounts.some((item) => item.id === accountId)) {
      setAccountId(accounts.length > 1 ? ALL_ACCOUNTS_ID : accounts[0]?.id);
    }
  }, [accountId, accounts]);

  const title = location.pathname.startsWith(`${INSTRUMENTS_ROUTE}/`)
    ? 'Карточка инструмента'
    : pageTitles[location.pathname] ?? 'Кабинет инвестора';
  const account = accounts.find((item) => item.id === accountId);
  const accountSelection = useMemo<AccountSelection | undefined>(() => {
    if (accountId === ALL_ACCOUNTS_ID) {
      return { scope: 'all' };
    }

    return accountId ? { accountId } : undefined;
  }, [accountId]);
  const outletContext: InvestorOutletContext = {
    account,
    accountId,
    accountSelection,
    accounts,
    accountsError: accountsQuery.error,
    accountsLoading: accountsQuery.isPending,
    generatedAt: accountsQuery.data?.meta.generatedAt,
    refetchAccounts: () => {
      void accountsQuery.refetch();
    },
    unsupportedAccountsCount,
  };

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const query = search.trim();
    void navigate(
      query
        ? `${KNOWLEDGE_CATALOG_ROUTE}?q=${encodeURIComponent(query)}`
        : KNOWLEDGE_CATALOG_ROUTE,
    );
  };

  const handleLogout = () => {
    void logout().catch(() => undefined);
  };

  const handleRefresh = () => {
    void queryClient.invalidateQueries({
      queryKey: INVESTOR_QUERY_KEY,
      refetchType: 'active',
    });
  };

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <NavLink aria-label="Кабинет инвестора" className="brand-mark" to={OVERVIEW_ROUTE}>
          L
        </NavLink>
        <nav aria-label="Основная навигация">
          {navigation.map((item) => (
            <NavLink aria-label={item.label} key={item.path} to={item.path}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-source" title="Источник данных: T‑Банк">
          T
        </div>
      </aside>

      <div className="app-main">
        <header className="app-header">
          <div className="app-header__title">
            <span>Кабинет инвестора</span>
            <div>
              <h1>{title}</h1>
              {DEMO_MODE && <b className="demo-badge">Демо-данные</b>}
            </div>
          </div>
          <form className="header-search" onSubmit={handleSearch}>
            <Icon name="search" />
            <input
              aria-label="Поиск по базе знаний"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Поиск"
              type="search"
              value={search}
            />
          </form>
          {!calculatorPage && (accounts.length > 0 || accountIndependent) && (
            <div className={`account-controls${accountIndependent ? ' account-controls--market' : ''}`}>
              {accounts.length > 0 && !accountIndependent && (
                <Select
                  ariaLabel="Брокерский счёт"
                  className="account-select"
                  label="Счёт"
                  onChange={setAccountId}
                  options={accountOptions}
                  value={accountId}
                />
              )}
              <button
                aria-busy={isRefreshing}
                aria-label={accountIndependent
                  ? 'Обновить рыночные данные'
                  : 'Обновить данные выбранного счёта'}
                className={`icon-button account-refresh${isRefreshing ? ' account-refresh--loading' : ''}`}
                disabled={(!accountIndependent && !accountSelection) || isRefreshing}
                onClick={handleRefresh}
                title={isRefreshing ? 'Обновляем данные…' : 'Обновить данные'}
                type="button"
              >
                <Icon name="refresh" />
              </button>
            </div>
          )}
          <span className="visually-hidden" role="status">
            {isRefreshing ? 'Данные обновляются.' : ''}
          </span>
          <button
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            aria-pressed={theme === 'dark'}
            className="icon-button"
            onClick={changeTheme}
            type="button"
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <div className="user-profile">
            <span aria-hidden="true" className="user-avatar">
              {avatarLetter}
            </span>
            <span className="user-profile__details">
              <strong>{displayName}</strong>
              <small>Инвестор</small>
            </span>
            {!DEMO_MODE && (
              <button
                aria-label={`Выйти из профиля ${displayName}`}
                className="user-profile__logout"
                disabled={isLoggingOut}
                onClick={handleLogout}
                title={isLoggingOut ? 'Завершаем сессию…' : 'Выйти'}
                type="button"
              >
                <Icon name="logout" size={18} />
              </button>
            )}
          </div>
        </header>

        {logoutError && (
          <div className="session-alert" role="alert">
            <span>{logoutError}</span>
            <button
              aria-label="Закрыть сообщение"
              onClick={dismissLogoutError}
              type="button"
            >
              ×
            </button>
          </div>
        )}

        <main className="page-content">
          <Outlet context={outletContext} />
        </main>
      </div>

      <nav aria-label="Мобильная навигация" className="bottom-navigation">
        {navigation.filter((item) => mobilePrimary.includes(item.path)).map((item) => (
          <NavLink key={item.path} to={item.path}>
            <Icon name={item.icon} />
            <span>{item.mobileLabel}</span>
          </NavLink>
        ))}
        <button
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-more-menu"
          className="bottom-navigation__more"
          onClick={() => setMobileMenuOpen((value) => !value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setMobileMenuOpen(false);
            }
          }}
          type="button"
        >
          <Icon name="filter" /><span>Ещё</span>
        </button>
        {mobileMenuOpen && (
          <div
            className="mobile-more-menu"
            id="mobile-more-menu"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setMobileMenuOpen(false);
              }
            }}
          >
            <button aria-label="Закрыть меню" className="button button--secondary" onClick={() => setMobileMenuOpen(false)} type="button">
              Закрыть
            </button>
            {navigation.filter((item) => !mobilePrimary.includes(item.path)).map((item) => (
              <NavLink key={item.path} to={item.path} onClick={() => setMobileMenuOpen(false)}>
                <Icon name={item.icon} /><span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        )}
      </nav>
    </div>
  );
};

MainLayout.displayName = 'MainLayout';
