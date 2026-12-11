export type CompanyInputs = {
  marketCap: number;
  revenue: number;
  ebitda: number;
  netProfit: number;
  debt: number;
  cash: number;
  equity: number;
  averageEquity: number;
  averageAssets: number;
  weightedShares: number;
  preferredDividends: number;
};
const finite = (value: number, min = -1e15, max = 1e15) => {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(
      'Проверь введённые значения: число вне допустимого диапазона.',
    );
  }
};
const safeResult = (value: number) => {
  if (!Number.isFinite(value) || Math.abs(value) > 1e18) {
    throw new Error(
      'Слишком большой результат. Уменьши сумму, ставку или срок.',
    );
  }
  return value;
};
const ratio = (numerator: number, denominator: number) =>
  denominator > 0 ? safeResult(numerator / denominator) : null;

export const companyMultiples = (input: CompanyInputs) => {
  Object.values(input).forEach((value) => finite(value));
  for (const value of [
    input.marketCap,
    input.revenue,
    input.debt,
    input.cash,
    input.averageAssets,
    input.preferredDividends,
  ]) {
    finite(value, 0);
  }
  finite(input.weightedShares, 1, 1e15);
  const enterpriseValue = safeResult(input.marketCap + input.debt - input.cash);
  return {
    enterpriseValue,
    eps: safeResult(
      (input.netProfit - input.preferredDividends) / input.weightedShares,
    ),
    pe: ratio(input.marketCap, input.netProfit),
    ps: ratio(input.marketCap, input.revenue),
    pb: ratio(input.marketCap, input.equity),
    evEbitda: ratio(enterpriseValue, input.ebitda),
    debtEbitda: ratio(input.debt, input.ebitda),
    roe:
      input.averageEquity > 0
        ? safeResult((input.netProfit / input.averageEquity) * 100)
        : null,
    roa:
      input.averageAssets > 0
        ? safeResult((input.netProfit / input.averageAssets) * 100)
        : null,
  };
};

export type GrowthInputs = {
  initial: number;
  monthly: number;
  annualRate: number;
  years: number;
  inflation: number;
};
export const compoundGrowth = (input: GrowthInputs) => {
  finite(input.initial, 0, 1e12);
  finite(input.monthly, 0, 1e12);
  finite(input.annualRate, -100, 100);
  finite(input.inflation, -50, 100);
  finite(input.years, 1, 50);
  if (!Number.isInteger(input.years)) {
    throw new Error('Срок должен быть целым числом лет от 1 до 50.');
  }
  const monthlyRate = input.annualRate / 1200;
  let value = input.initial;
  const points = [{ year: 0, contributed: input.initial, value }];
  // Interest is credited first; the monthly contribution is made at month-end.
  for (let month = 1; month <= input.years * 12; month++) {
    value = safeResult(value * (1 + monthlyRate) + input.monthly);
    if (month % 12 === 0) {
      points.push({
        year: month / 12,
        contributed: input.initial + input.monthly * month,
        value,
      });
    }
  }
  const contributed = safeResult(
    input.initial + input.monthly * input.years * 12,
  );
  return {
    value,
    contributed,
    income: safeResult(value - contributed),
    purchasingPower: safeResult(
      value / (1 + input.inflation / 100) ** input.years,
    ),
    points,
  };
};

export type RiskInputs = {
  capital: number;
  riskPercent: number;
  entry: number;
  stop: number;
  target: number;
  lot: number;
  commissionPercent: number;
  slippage: number;
};
export const positionRisk = (input: RiskInputs) => {
  finite(input.capital, 0.01, 1e12);
  finite(input.riskPercent, 0.01, 100);
  for (const value of [input.entry, input.stop, input.target]) {
    finite(value, 0.000001, 1e9);
  }
  finite(input.lot, 1, 100000);
  finite(input.commissionPercent, 0, 5);
  finite(input.slippage, 0, 1e9);
  if (!Number.isInteger(input.lot)) {
    throw new Error('Количество бумаг в лоте должно быть целым.');
  }
  if (input.stop >= input.entry || input.target <= input.entry) {
    throw new Error(
      'Для длинной позиции уровень риска должен быть ниже входа, а цель — выше.',
    );
  }
  const fee = input.commissionPercent / 100;
  const riskBudget = (input.capital * input.riskPercent) / 100;
  const lossPerUnit =
    input.entry -
    input.stop +
    fee * (input.entry + input.stop) +
    input.slippage;
  const capitalPerUnit = input.entry * (1 + fee) + input.slippage;
  const lots = Math.max(
    0,
    Math.floor(
      Math.min(
        riskBudget / (lossPerUnit * input.lot),
        input.capital / (capitalPerUnit * input.lot),
      ),
    ),
  );
  const quantity = lots * input.lot;
  if (!Number.isSafeInteger(lots) || !Number.isSafeInteger(quantity)) {
    throw new Error('Слишком большое количество бумаг для точного округления лотов. Уменьши капитал или увеличь цену.');
  }
  const loss = safeResult(quantity * lossPerUnit);
  const potential = safeResult(
    quantity *
      (input.target -
        input.entry -
        fee * (input.entry + input.target) -
        input.slippage),
  );
  return {
    riskBudget,
    lots,
    quantity,
    loss,
    potential,
    cost: safeResult(quantity * capitalPerUnit),
    rewardRisk: loss > 0 ? potential / loss : null,
  };
};
