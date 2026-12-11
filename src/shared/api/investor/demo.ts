import {
  AccountsData,
  AnalyticsData,
  AnalyticsRequest,
  ApiEnvelope,
  Money,
  OperationsData,
  OperationsRequest,
  PortfolioData,
  PortfolioRequest,
} from './types';

const demoAccountIdList = ['main-broker-account', 'iis-account', 'smart-account'];
const demoAccountIds = new Set(demoAccountIdList);

const assertDemoAccount = (accountId: string) => {
  if (!demoAccountIds.has(accountId)) {
    throw new Error('Демо-счёт не найден');
  }
};

const money = (units: string, currency = 'rub', nano = 0): Money => ({
  currency,
  nano,
  units,
});

const scaleMoney = (value: Money, multiplier: number): Money => {
  const totalNano = (BigInt(value.units) * 1_000_000_000n + BigInt(value.nano))
    * BigInt(multiplier);

  return money(
    String(totalNano / 1_000_000_000n),
    value.currency,
    Number(totalNano % 1_000_000_000n),
  );
};

const demoScope = (request: PortfolioRequest) => (
  'scope' in request
    ? { accountIds: demoAccountIdList, scope: 'all' as const }
    : {
        accountId: request.accountId,
        accountIds: [request.accountId],
        scope: 'account' as const,
      }
);

const meta = () => ({
  generatedAt: new Date().toISOString(),
  source: 'demo' as const,
});

export const demoAccounts = (): ApiEnvelope<AccountsData> => ({
  data: {
    accounts: [
      {
        id: 'main-broker-account',
        name: 'Основной счёт',
        openedAt: '2022-03-18T00:00:00.000Z',
        status: 'open',
        type: 'broker',
      },
      {
        id: 'iis-account',
        name: 'ИИС',
        openedAt: '2023-11-02T00:00:00.000Z',
        status: 'open',
        type: 'iis',
      },
      {
        id: 'smart-account',
        name: 'Смарт-счёт',
        openedAt: '2026-04-12T00:00:00.000Z',
        status: 'open',
        type: 'smart',
      },
    ],
  },
  meta: meta(),
});

const positions: Array<Omit<PortfolioData['positions'][number], 'accountIds'>> = [
  {
    averagePrice: money('5847'),
    currentPrice: money('6924'),
    expectedYield: money('25848'),
    expectedYieldPercent: 18.42,
    figi: 'BBG004731032',
    instrumentType: 'share',
    instrumentUid: 'lukoyl-uid',
    name: 'Лукойл',
    quantity: '24',
    ticker: 'LKOH',
    value: money('166176'),
  },
  {
    averagePrice: money('281'),
    currentPrice: money('317', 'rub', 700_000_000),
    expectedYield: money('15781'),
    expectedYieldPercent: 12.69,
    figi: 'BBG004730N88',
    instrumentType: 'share',
    instrumentUid: 'sber-uid',
    name: 'Сбербанк',
    quantity: '430',
    ticker: 'SBER',
    value: money('136611'),
  },
  {
    averagePrice: money('4272'),
    currentPrice: money('4182'),
    expectedYield: money('-1620'),
    expectedYieldPercent: -2.11,
    figi: 'TCS00A107T19',
    instrumentType: 'share',
    instrumentUid: 'yandex-uid',
    name: 'Яндекс',
    quantity: '18',
    ticker: 'YDEX',
    value: money('75276'),
  },
  {
    averagePrice: money('896', 'rub', 500_000_000),
    currentPrice: money('957', 'rub', 400_000_000),
    expectedYield: money('15834'),
    expectedYieldPercent: 6.79,
    figi: 'BBG00RRT3TX4',
    instrumentType: 'bond',
    instrumentUid: 'ofz-26238-uid',
    name: 'ОФЗ 26238',
    quantity: '260',
    ticker: 'SU26238RMFS4',
    value: money('248924'),
  },
  {
    averagePrice: money('713'),
    currentPrice: money('756', 'rub', 800_000_000),
    expectedYield: money('8640'),
    expectedYieldPercent: 6.04,
    figi: 'BBG004RVFCY3',
    instrumentType: 'share',
    instrumentUid: 'tatneft-uid',
    name: 'Татнефть',
    quantity: '200',
    ticker: 'TATN',
    value: money('151360'),
  },
  {
    averagePrice: money('100'),
    currentPrice: money('102', 'rub', 810_000_000),
    expectedYield: money('6740'),
    expectedYieldPercent: 2.81,
    instrumentType: 'etf',
    instrumentUid: 'tmof-uid',
    name: 'Т‑Капитал IMOEX',
    quantity: '2400',
    ticker: 'TMOS',
    value: money('246744'),
  },
];

export const demoPortfolio = (request: PortfolioRequest): ApiEnvelope<PortfolioData> => {
  if ('accountId' in request) {
    assertDemoAccount(request.accountId);
  }

  const multiplier = 'scope' in request ? demoAccountIdList.length : 1;
  return {
    data: {
      ...demoScope(request),
      allocation: [
        { kind: 'share', percent: 60, value: scaleMoney(money('770712'), multiplier) },
        { kind: 'bond', percent: 25, value: scaleMoney(money('321130'), multiplier) },
        { kind: 'currency', percent: 15, value: scaleMoney(money('192678'), multiplier) },
      ],
      asOf: new Date().toISOString(),
      availableCash: [
        scaleMoney(money('182430', 'rub', 200_000_000), multiplier),
        scaleMoney(money('1240', 'usd'), multiplier),
      ],
      blockedCash: [scaleMoney(money('8200'), multiplier)],
      baseCurrency: 'rub',
      expectedYield: scaleMoney(money('214380'), multiplier),
      expectedYieldPercent: 20.02,
      positions: positions.map((position) => ({
        ...position,
        accountIds: 'scope' in request ? demoAccountIdList : [request.accountId],
        expectedYield: scaleMoney(position.expectedYield, multiplier),
        quantity: String(Number(position.quantity) * multiplier),
        value: scaleMoney(position.value, multiplier),
      })),
      totalValue: scaleMoney(money('1284520', 'rub', 540_000_000), multiplier),
    },
    meta: meta(),
  };
};

const operationItems: OperationsData['items'] = [
  {
    description: 'Покупка облигаций',
    figi: 'BBG00RRT3TX4',
    id: 'operation-1',
    instrumentName: 'ОФЗ 26238',
    instrumentUid: 'ofz-26238-uid',
    occurredAt: '2026-09-18T12:40:00.000Z',
    payment: money('-24682', 'rub', -400_000_000),
    price: money('949', 'rub', 320_000_000),
    quantity: '26',
    status: 'done',
    ticker: 'SU26238RMFS4',
    type: 'buy',
  },
  {
    description: 'Выплата дивидендов',
    id: 'operation-2',
    instrumentName: 'Лукойл',
    instrumentUid: 'lukoyl-uid',
    occurredAt: '2026-09-17T10:12:00.000Z',
    payment: money('4980'),
    status: 'done',
    ticker: 'LKOH',
    type: 'dividend',
  },
  {
    description: 'Комиссия брокера',
    id: 'operation-3',
    occurredAt: '2026-09-17T09:58:00.000Z',
    payment: money('-86', 'rub', -400_000_000),
    status: 'done',
    type: 'fee',
  },
  {
    description: 'Выплата купона',
    id: 'operation-4',
    instrumentName: 'ОФЗ 26238',
    instrumentUid: 'ofz-26238-uid',
    occurredAt: '2026-09-12T11:30:00.000Z',
    payment: money('3930'),
    status: 'done',
    ticker: 'SU26238RMFS4',
    type: 'coupon',
  },
  {
    description: 'Покупка акций',
    id: 'operation-5',
    instrumentName: 'Сбербанк',
    instrumentUid: 'sber-uid',
    occurredAt: '2026-09-09T15:18:00.000Z',
    payment: money('-31770'),
    price: money('317', 'rub', 700_000_000),
    quantity: '100',
    status: 'done',
    ticker: 'SBER',
    type: 'buy',
  },
  {
    description: 'Налог с дивидендов',
    id: 'operation-6',
    instrumentName: 'Лукойл',
    occurredAt: '2026-09-08T10:12:00.000Z',
    payment: money('-647', 'rub', -400_000_000),
    status: 'done',
    ticker: 'LKOH',
    type: 'tax',
  },
];

export const demoOperations = (
  request: OperationsRequest,
): ApiEnvelope<OperationsData> => {
  if ('accountId' in request) {
    assertDemoAccount(request.accountId);
  }

  const accountIds = 'scope' in request ? demoAccountIdList : [request.accountId];
  const scopedItems = accountIds.flatMap((accountId) => operationItems.map((item) => ({
    ...item,
    accountId,
    id: accountIds.length > 1 ? `${accountId}:${item.id}` : item.id,
  })));
  const byType = request.types?.length
    ? scopedItems.filter((item) => request.types?.includes(item.type))
    : scopedItems;
  const from = request.from ? new Date(request.from).getTime() : Number.NEGATIVE_INFINITY;
  const to = request.to ? new Date(request.to).getTime() : Number.POSITIVE_INFINITY;
  const filtered = byType
    .filter((item) => {
      const occurredAt = new Date(item.occurredAt).getTime();
      return occurredAt >= from && occurredAt <= to;
    })
    .sort((left, right) => (
      Date.parse(right.occurredAt) - Date.parse(left.occurredAt)
      || left.id.localeCompare(right.id)
    ));
  const offset = request.cursor ? Number(request.cursor) : 0;
  const limit = Math.min(Math.max(request.limit ?? 20, 1), 100);
  const items = filtered.slice(offset, offset + limit);
  const nextOffset = offset + items.length;

  return {
    data: {
      ...demoScope(request),
      hasNext: nextOffset < filtered.length,
      items,
      nextCursor: nextOffset < filtered.length ? String(nextOffset) : null,
    },
    meta: meta(),
  };
};

const values = [
  1_168_400, 1_176_200, 1_171_840, 1_191_620, 1_204_100, 1_198_440,
  1_224_860, 1_238_300, 1_231_740, 1_252_680, 1_264_300, 1_284_520,
];

export const demoAnalytics = (
  request: AnalyticsRequest,
): ApiEnvelope<AnalyticsData> => {
  if ('accountId' in request) {
    assertDemoAccount(request.accountId);
  }

  if (request.period === 'all') {
    const accounts = demoAccounts().data.accounts.filter((account) => 'scope' in request || account.id === request.accountId);
    request = { ...request, from: accounts.map((account) => account.openedAt!).sort()[0], to: request.to ?? new Date().toISOString() };
  }
  const multiplier = 'scope' in request ? demoAccountIdList.length : 1;
  const from = request.from ? new Date(request.from).getTime() : Number.NEGATIVE_INFINITY;
  const to = request.to ? new Date(request.to).getTime() : Number.POSITIVE_INFINITY;
  const observations = values
    .map((value, index) => ({ value, at: new Date(Date.UTC(2026, 8, 7 + index)).toISOString() }))
    .filter((point) => {
      const at = new Date(point.at).getTime();
      return at >= from && at <= to;
    });
  const origin = observations[0]?.value ?? 1;
  const performance = observations.map((point) => ({
    ...point,
    absoluteReturn: scaleMoney(money(String(point.value - origin)), multiplier),
    returnPercent: ((point.value - origin) / origin) * 100,
    value: scaleMoney(money(String(point.value)), multiplier),
  }));
  const payments = demoOperations({ ...request, limit: 100, types: ['dividend', 'coupon'] }).data.items;
  const incomeByMonth = new Map<string, { dividends: bigint; coupons: bigint }>();
  for (const item of payments) {
    const month = new Date(Date.parse(item.occurredAt) + 3 * 3_600_000).toISOString().slice(0, 7);
    const current = incomeByMonth.get(month) ?? { dividends: 0n, coupons: 0n };
    const amount = BigInt(item.payment.units) * 1_000_000_000n + BigInt(item.payment.nano);
    if (item.type === 'dividend') {
      current.dividends += amount;
    } else if (item.type === 'coupon') {
      current.coupons += amount;
    }
    incomeByMonth.set(month, current);
  }
  const fromNano = (amount: bigint) => money(String(amount / 1_000_000_000n), 'rub', Number(amount % 1_000_000_000n));

  return {
    data: {
      ...demoScope(request),
      asOf: new Date().toISOString(),
      baseCurrency: 'rub',
    contribution: [
      { amount: scaleMoney(money('62480'), multiplier), kind: 'share', percent: 74 },
      { amount: scaleMoney(money('15920'), multiplier), kind: 'bond', percent: 19 },
      { amount: scaleMoney(money('5920'), multiplier), kind: 'currency', percent: 7 },
    ],
    income: [...incomeByMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([period, amount]) => ({
      period, dividends: fromNano(amount.dividends), coupons: fromNano(amount.coupons),
    })),
      performance,
      periodIncome: performance.length > 1 ? {
        amount: performance.at(-1)!.absoluteReturn,
        deposits: money('0'),
        endValue: performance.at(-1)!.value,
        estimated: true,
        from: observations[0].at,
        methodology: 'operations-reconstruction',
        returnPercent: null,
        startValue: performance[0].value,
        status: 'calculated',
        to: observations.at(-1)!.at,
        warnings: ['Демонстрационные данные для просмотра карточки. Это не расчёт по реальным счетам или банковской истории.'],
        withdrawals: money('0'),
      } : {
        amount: null,
        deposits: null,
        endValue: null,
        estimated: true,
        from: request.from ?? new Date().toISOString(),
        methodology: 'operations-reconstruction',
        returnPercent: null,
        startValue: null,
        status: 'unavailable',
        to: request.to ?? new Date().toISOString(),
        warnings: ['За выбранный период нет достаточной демонстрационной истории.'],
        withdrawals: null,
      },
    quality: {
      coveragePercent: 100,
      estimated: performance.length > 0,
      methodology: performance.length > 0 ? 'current-holdings-backcast' : 'unavailable',
      warnings: ['Результат не учитывает изменение количества позиций внутри периода.'],
    },
    risk: {
      diversificationScore: 82,
      largestPositionPercent: 18.1,
      maxDrawdownPercent: 8.4,
      volatilityPercent: 14.8,
    },
    },
    meta: meta(),
  };
};
