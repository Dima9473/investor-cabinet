export type BankName = 't-bank';

export type Money = {
  currency: string;
  nano: number;
  units: string;
};

export type ApiMeta = {
  generatedAt: string;
  source: BankName | 'demo' | 'cbr';
};

export type ApiEnvelope<T> = {
  data: T;
  meta: ApiMeta;
};

export type AccountType = 'broker' | 'iis' | 'invest-box' | 'smart' | 'unknown';
export type AccountStatus = 'open' | 'closed' | 'unknown';

export type InvestorAccount = {
  closedAt?: string;
  id: string;
  name: string;
  openedAt?: string;
  providerStatus?: string;
  providerType?: string;
  status: AccountStatus;
  type: AccountType;
};

export type AccountsData = {
  accounts: InvestorAccount[];
};

export type AccountSelection =
  | { accountId: string }
  | { scope: 'all' };

export type AccountScopeData =
  | { accountId: string; accountIds: string[]; scope: 'account' }
  | { accountIds: string[]; scope: 'all' };

export type InstrumentKind =
  | 'share'
  | 'bond'
  | 'etf'
  | 'currency'
  | 'future'
  | 'other';

export type PortfolioPosition = {
  accountIds: string[];
  averagePrice?: Money;
  currentPrice: Money;
  expectedYield: Money;
  expectedYieldPercent: number;
  figi?: string;
  instrumentType: InstrumentKind;
  instrumentUid: string;
  name: string;
  providerInstrumentType?: string;
  quantity: string;
  ticker: string;
  value: Money;
};

export type AllocationItem = {
  kind: InstrumentKind;
  percent: number;
  value: Money;
};

export type PortfolioData = AccountScopeData & {
  allocation: AllocationItem[];
  asOf: string;
  availableCash: Money[];
  baseCurrency: string;
  blockedCash: Money[];
  expectedYield: Money;
  expectedYieldPercent: number;
  positions: PortfolioPosition[];
  totalValue: Money;
};

export type OperationType =
  | 'buy'
  | 'sell'
  | 'dividend'
  | 'coupon'
  | 'fee'
  | 'tax'
  | 'deposit'
  | 'withdraw'
  | 'other'
  | 'unknown';

export type OperationStatus = 'done' | 'pending' | 'cancelled' | 'unknown';

export type InvestorOperation = {
  accountId?: string;
  description: string;
  figi?: string;
  id: string;
  instrumentName?: string;
  instrumentUid?: string;
  occurredAt: string;
  payment: Money;
  price?: Money;
  providerState?: string;
  providerType?: string;
  quantity?: string;
  status: OperationStatus;
  ticker?: string;
  type: OperationType;
};

export type OperationsData = AccountScopeData & {
  hasNext: boolean;
  items: InvestorOperation[];
  nextCursor: string | null;
};

export type OperationsRequest = AccountSelection & {
  cursor?: string;
  from?: string;
  limit?: number;
  to?: string;
  types?: OperationType[];
};

export type PerformancePoint = {
  absoluteReturn: Money;
  at: string;
  returnPercent: number;
  value: Money;
};

export type IncomePoint = {
  coupons: Money;
  dividends: Money;
  period: string;
};

type PeriodIncomeBase = {
  estimated: true;
  from: string;
  methodology: 'operations-reconstruction';
  returnPercent: number | null;
  to: string;
  warnings: string[];
};

export type PeriodIncome = PeriodIncomeBase & (
  | { status: 'calculated'; amount: Money; deposits: Money; endValue: Money; startValue: Money; withdrawals: Money }
  | { status: 'unavailable'; amount: null; deposits: null; endValue: null; startValue: null; withdrawals: null }
);

export type AnalyticsData = AccountScopeData & {
  asOf: string;
  baseCurrency: string;
  contribution: Array<{
    amount: Money;
    kind: InstrumentKind;
    percent: number;
  }>;
  income: IncomePoint[];
  periodIncome?: PeriodIncome;
  performance: PerformancePoint[];
  quality: {
    coveragePercent: number;
    estimated: boolean;
    methodology: 'current-holdings-backcast' | 'unavailable';
    warnings: string[];
  };
  risk: {
    diversificationScore: number | null;
    largestPositionPercent: number | null;
    maxDrawdownPercent: number | null;
    volatilityPercent: number | null;
  };
};

export type AnalyticsRequest = AccountSelection & {
  from?: string;
  period?: 'all';
  interval?: 'day' | 'week' | 'month';
  to?: string;
};

export type PortfolioRequest = AccountSelection;
