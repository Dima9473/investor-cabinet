import { CatalogItem } from './schemas';

import { CatalogRequest } from './types';

export const screenDemoCatalog = (
  items: CatalogItem[],
  request: CatalogRequest,
) => {
  const filtered = items.filter((item) => {
    if (
      !`${item.name} ${item.ticker} ${item.isin ?? ''}`
        .toLowerCase()
        .includes(request.query.toLowerCase())
    ) {
      return false;
    }
    if (request.currency && item.currency !== request.currency) {
      return false;
    }
    if (request.sector && item.sector !== request.sector) {
      return false;
    }
    if (request.focusType && item.focusType !== request.focusType) {
      return false;
    }
    if (request.riskLevel && item.riskLevel !== request.riskLevel) {
      return false;
    }
    if (
      request.couponType &&
      item.floatingCoupon !== (request.couponType === 'floating')
    ) {
      return false;
    }
    if (
      request.maturityBefore &&
      (!item.maturityDate ||
        item.perpetual ||
        item.maturityDate.slice(0, 10) > request.maturityBefore)
    ) {
      return false;
    }
    const m = item.fundamentals?.metrics;
    if (
      request.maxPe !== undefined &&
      !(
        m?.peRatioTtm != null &&
        m.peRatioTtm > 0 &&
        m.peRatioTtm <= request.maxPe
      )
    ) {
      return false;
    }
    if (
      request.minDividendYield !== undefined &&
      !(
        m?.dividendYieldDailyTtm != null &&
        m.dividendYieldDailyTtm >= request.minDividendYield
      )
    ) {
      return false;
    }
    if (
      request.maxDebtEbitda !== undefined &&
      !(
        m?.totalDebtToEbitdaMrq != null &&
        m.totalDebtToEbitdaMrq > 0 &&
        m.totalDebtToEbitdaMrq <= request.maxDebtEbitda
      )
    ) {
      return false;
    }
    return true;
  });
  const metricKeys = {
    pe: 'peRatioTtm',
    dividendYield: 'dividendYieldDailyTtm',
    debtEbitda: 'totalDebtToEbitdaMrq',
  } as const;
  const key =
    request.sort && request.sort !== 'name'
      ? metricKeys[request.sort]
      : undefined;
  return filtered.sort((a, b) => {
    if (key) {
      const x = a.fundamentals?.metrics[key] ?? null;
      const y = b.fundamentals?.metrics[key] ?? null;
      if (x === null && y !== null) {
        return 1;
      }
      if (y === null && x !== null) {
        return -1;
      }
      if (x !== null && y !== null && x !== y) {
        return (x - y) * (request.direction === 'desc' ? -1 : 1);
      }
    }
    const order =
      a.name.localeCompare(b.name, 'ru') || a.uid.localeCompare(b.uid);
    return order * (!key && request.direction === 'desc' ? -1 : 1);
  });
};
