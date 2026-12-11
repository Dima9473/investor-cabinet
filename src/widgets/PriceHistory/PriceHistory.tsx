import { HistoryData } from 'shared/api/market';
import { formatMarketDate } from 'shared/lib/formatMarket';

export const PriceHistory = ({ data }: { data: HistoryData }) => {
  const points = data.points;
  if (points.length < 2) {
    return (
      <p className="market-note">Недостаточно завершённых дневных свечей.</p>
    );
  }
  const values = points.map((point) => Number(point.value));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const line = values
    .map(
      (value, index) =>
        `${12 + (index / (values.length - 1)) * 616},${198 - ((value - min) / range) * 180}`,
    )
    .join(' ');
  const unit = {
    'percent-nominal': '% номинала',
    points: 'пункты',
    currency: data.instrument.currency ?? 'валюта',
  }[data.unit];
  return (
    <div className="price-history">
      <div className="price-history__scale">
        <span>{max.toLocaleString('ru-RU', { maximumFractionDigits: 4 })}</span>
        <small>{unit}</small>
        <span>{min.toLocaleString('ru-RU', { maximumFractionDigits: 4 })}</span>
      </div>
      <svg
        className="portfolio-chart"
        viewBox="0 0 640 210"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Цена ${data.instrument.name}: от ${values[0].toLocaleString('ru-RU', { maximumFractionDigits: 4 })} до ${values.at(-1)?.toLocaleString('ru-RU', { maximumFractionDigits: 4 })} ${unit}`}
      >
        <path
          className="portfolio-chart__grid"
          d="M12 50H628M12 105H628M12 160H628"
        />
        <polyline className="portfolio-chart__line" points={line} />
      </svg>
      <div className="price-history__dates">
        <span>{formatMarketDate(points[0].at)}</span>
        <span>{formatMarketDate(points.at(-1)?.at)}</span>
      </div>
      <details className="price-history__table">
        <summary>Значения графика</summary>
        <div className="market-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Дата</th>
                <th>Цена · {unit}</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.at}>
                  <td>{formatMarketDate(point.at)}</td>
                  <td>
                    {Number(point.value).toLocaleString('ru-RU', {
                      maximumFractionDigits: 4,
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};
