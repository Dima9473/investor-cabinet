import { Link } from 'react-router';

import { CatalogItem } from 'shared/api/market';
import {
  formatMarketDate,
  formatQuote,
  instrumentLink,
} from 'shared/lib/formatMarket';
import { formatFundamental } from 'shared/lib/fundamentals';

export const ScreenerTable = ({ items }: { items: CatalogItem[] }) => {
  const kind = items[0]?.kind;
  const maturity = (item: CatalogItem) => {
    if (item.perpetual) {
      return 'Бессрочная';
    }
    return item.maturityDate ? formatMarketDate(item.maturityDate) : '—';
  };
  const coupon = (item: CatalogItem) => {
    if (item.floatingCoupon === undefined) {
      return '—';
    }
    return item.floatingCoupon ? 'Плавающий' : 'Неплавающий';
  };
  return (
    <div
      className="screener-table-scroll"
      tabIndex={0}
      role="region"
      aria-label="Результаты скринера, таблица с горизонтальной прокруткой"
    >
      <table className="screener-table">
        <thead>
          <tr>
            <th>Инструмент</th>
            <th>Котировка</th>
            <th>Валюта</th>
            <th>Сектор</th>
            {kind === 'share' && (
              <>
                <th>P/E · TTM</th>
                <th>Дивдоходность · TTM</th>
                <th>Долг/EBITDA · MRQ</th>
              </>
            )}
            {kind === 'bond' && (
              <>
                <th>Погашение</th>
                <th>Купон</th>
                <th>Риск T‑Invest</th>
              </>
            )}
            {kind === 'etf' && <th>Направление</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.uid}>
              <td>
                <Link className="text-link" to={instrumentLink(item.uid)}>
                  {item.name}
                </Link>
                <small>
                  {item.ticker}
                  {item.isin ? ` · ${item.isin}` : ''}
                </small>
              </td>
              <td>{formatQuote(item.quote)}</td>
              <td>{item.currency ?? '—'}</td>
              <td>{item.sector ?? '—'}</td>
              {kind === 'share' && (
                <>
                  <td>
                    {formatFundamental(
                      item.fundamentals?.metrics.peRatioTtm,
                      'multiple',
                    )}
                  </td>
                  <td>
                    {formatFundamental(
                      item.fundamentals?.metrics.dividendYieldDailyTtm,
                      'percent',
                    )}
                  </td>
                  <td>
                    {formatFundamental(
                      item.fundamentals?.metrics.totalDebtToEbitdaMrq,
                      'multiple',
                    )}
                  </td>
                </>
              )}
              {kind === 'bond' && (
                <>
                  <td>{maturity(item)}</td>
                  <td>
                    {coupon(item)}
                    {item.couponPaymentsPerYear
                      ? ` · ${item.couponPaymentsPerYear}/год`
                      : ''}
                  </td>
                  <td>
                    {(
                      {
                        low: 'Низкий',
                        moderate: 'Средний',
                        high: 'Высокий',
                      } as Record<string, string>
                    )[item.riskLevel ?? ''] ?? '—'}
                  </td>
                </>
              )}
              {kind === 'etf' && <td>{item.focusType ?? '—'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
