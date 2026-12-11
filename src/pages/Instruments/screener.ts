import { CatalogKind, CatalogRequest } from 'shared/api/market';

export const filterKeys = [
  'currency',
  'sector',
  'focusType',
  'riskLevel',
  'couponType',
  'maturityBefore',
  'maxPe',
  'minDividendYield',
  'maxDebtEbitda',
  'sort',
  'direction',
];
export const readScreener = (params: URLSearchParams, kind: CatalogKind) => {
  const filters: Partial<CatalogRequest> = {};
  let error = '';
  const currency = params.get('currency');
  if (currency && /^[A-Z]{3}$/.test(currency)) {
    filters.currency = currency;
  }
  if (params.get('sector')) {
    filters.sector = params.get('sector')!.slice(0, 100);
  }
  if (kind === 'share') {
    filters.fundamentals = true;
    for (const [key, max] of [
      ['maxPe', 10000],
      ['minDividendYield', 1000],
      ['maxDebtEbitda', 1000],
    ] as const) {
      const raw = params.get(key);
      if (raw) {
        const value = Number(raw);
        if (
          !Number.isFinite(value) ||
          value < 0 ||
          value > max ||
          (key !== 'minDividendYield' && value === 0)
        ) {
          error =
            'Проверь числовые фильтры: нужны положительные значения (дивдоходность может быть 0).';
        } else {
          filters[key] = value;
        }
      }
    }
    const sort = params.get('sort');
    if (sort === 'pe' || sort === 'dividendYield' || sort === 'debtEbitda') {
      filters.sort = sort;
    }
  }
  if (kind === 'bond') {
    const risk = params.get('riskLevel');
    if (risk === 'low' || risk === 'moderate' || risk === 'high') {
      filters.riskLevel = risk;
    }
    const coupon = params.get('couponType');
    if (coupon === 'fixed' || coupon === 'floating') {
      filters.couponType = coupon;
    }
    const maturity = params.get('maturityBefore');
    if (maturity) {
      const at = new Date(`${maturity}T00:00:00Z`);
      if (
        Number.isFinite(at.getTime()) &&
        at.toISOString().slice(0, 10) === maturity
      ) {
        filters.maturityBefore = maturity;
      } else {
        error = 'Проверь дату погашения.';
      }
    }
  }
  if (kind === 'etf' && params.get('focusType')) {
    filters.focusType = params.get('focusType')!.slice(0, 100);
  }
  filters.direction = params.get('direction') === 'desc' ? 'desc' : 'asc';
  return { filters, error };
};
