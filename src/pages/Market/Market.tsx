import { Link } from 'react-router';

import { Card } from 'shared/ui/Card';
import { MarketSummary } from 'entities/market/ui/InstrumentCards';
import { MacroSummary } from 'widgets/MacroSummary/MacroSummary';

export const Market = () => (
  <div className="market-page">
    <MacroSummary />
    <MarketSummary />
    <div className="market-section-grid">
      <Card className="market-section">
        <h2>Найти инструмент</h2>
        <p>
          Акции, облигации и фонды: параметры, котировки и история цены в одном
          каталоге.
        </p>
        <Link className="button button--secondary" to="/instruments">
          Открыть каталог
        </Link>
      </Card>
      <Card className="market-section">
        <h2>События твоего портфеля</h2>
        <p>
          Дивиденды, купоны, погашения и отчётности по активам выбранного счёта.
        </p>
        <Link className="button button--secondary" to="/calendar">
          Открыть календарь
        </Link>
      </Card>
    </div>
    <p className="market-note">
      Индексы — ориентиры рынка, а не результат твоего портфеля. Общая сводка не
      зависит от выбранного счёта. Значения публикует T‑Invest; при недостатке
      данных изменение не рассчитывается.
    </p>
  </div>
);
