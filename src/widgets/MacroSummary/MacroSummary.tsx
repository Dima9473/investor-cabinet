import { useMacroOverview } from 'shared/api/market';
import { formatMarketDate } from 'shared/lib/formatMarket';
import { Card } from 'shared/ui/Card';
import { DataStatus } from 'shared/ui/DataStatus/DataStatus';
import { RequestState } from 'shared/ui/RequestState/RequestState';

const labels = {
  keyRate: {
    title: 'Ключевая ставка',
    description: 'Ставка денежно-кредитной политики, % годовых',
  },
  ruonia: {
    title: 'RUONIA',
    description: 'Ставка однодневных межбанковских кредитов, % годовых',
  },
  inflation: {
    title: 'Инфляция',
    description: 'Изменение потребительских цен к тому же месяцу прошлого года',
  },
};
export const MacroSummary = () => {
  const query = useMacroOverview();
  return (
    <section
      className="market-summary"
      aria-label="Макроэкономические показатели"
    >
      <div className="market-heading">
        <div>
          <h2>Макроэкономическая сводка</h2>
          <p>
            Официальные показатели Банка России. Не зависят от выбранного счёта.
          </p>
        </div>
        <button
          className="button button--secondary"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
          type="button"
        >
          Обновить
        </button>
      </div>
      <RequestState
        pending={query.isPending}
        error={query.data ? null : query.error}
        errorTitle="Не удалось загрузить макропоказатели"
        onRetry={() => void query.refetch()}
        loadingCards={3}
      >
        {query.error && query.data && (
          <p role="alert">
            Обновление не удалось. Показаны предыдущие данные с их датами.
          </p>
        )}
        <div className="market-index-grid">
          {query.data?.data.indicators.map((item) => (
            <Card as="article" className="market-index-card" key={item.id}>
              <h3>{labels[item.id].title}</h3>
              <strong>
                {item.value === null
                  ? 'Нет данных'
                  : `${item.value.toLocaleString('ru-RU', { maximumFractionDigits: 2 })}%`}
              </strong>
              <small>
                {item.id === 'inflation'
                  ? `За ${item.period ?? 'неизвестный месяц'} · год к году`
                  : `${item.id === 'keyRate' ? 'Действует с' : 'За'} ${item.observedDate ? formatMarketDate(`${item.observedDate}T00:00:00Z`) : '—'}`}
              </small>
              <p>{labels[item.id].description}</p>
              <a
                className="text-link"
                href={item.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                Источник: Банк России ↗
              </a>
            </Card>
          ))}
        </div>
      </RequestState>
      <DataStatus
        sourceLabel="Банк России; инфляция — данные Росстата, опубликованные ЦБ"
        generatedAt={query.data?.data.fetchedAt}
        warnings={query.data?.data.warnings}
      />
      <p className="market-note">
        У показателей разные даты и частота публикации. Инфляция — фактический
        годовой темп, не цель ЦБ. Прогнозов и инвестиционных сигналов в этом
        блоке нет.
      </p>
    </section>
  );
};
