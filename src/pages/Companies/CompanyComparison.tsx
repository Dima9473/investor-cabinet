import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { useCompanyComparison, useInstrumentCatalog } from 'shared/api/market';
import { formatMarketDate, instrumentLink } from 'shared/lib/formatMarket';
import { formatFundamental, fundamentalLabels } from 'shared/lib/fundamentals';
import { Card } from 'shared/ui/Card';
import { DataStatus } from 'shared/ui/DataStatus/DataStatus';
import { RequestState } from 'shared/ui/RequestState/RequestState';

export const CompanyComparison = () => {
  const [params, setParams] = useSearchParams();
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean);
  const validIds =
    ids.length <= 4 &&
    new Set(ids).size === ids.length &&
    ids.every((id) => /^[\w.-]{1,128}$/.test(id));
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const catalog = useInstrumentCatalog(
    { kind: 'share', query, page: 1, limit: 20 },
    query.trim().length >= 2,
  );
  const comparison = useCompanyComparison(ids, validIds && ids.length >= 2);
  const change = (next: string[]) => {
    const value = new URLSearchParams(params);
    value.set('ids', next.join(','));
    setParams(value);
  };
  const companies = comparison.data?.data.companies ?? [];
  return (
    <div className="market-page">
      <Card className="market-section">
        <div className="market-heading">
          <div>
            <h2>Сравнение компаний</h2>
            <p>
              Выбери от двух до четырёх разных компаний. Данные не зависят от
              выбранного счёта.
            </p>
          </div>
          <button
            type="button"
            className="button button--secondary"
            disabled={!validIds || ids.length < 2 || comparison.isFetching}
            onClick={() => void comparison.refetch()}
          >
            Обновить сравнение
          </button>
        </div>
        <label className="market-field">
          Поиск акции
          <input
            className="market-input"
            type="search"
            maxLength={100}
            placeholder="Название или тикер, минимум 2 символа"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {!validIds && (
          <p role="alert">
            В ссылке некорректный список акций.{' '}
            <button
              className="text-link"
              type="button"
              onClick={() => change([])}
            >
              Сбросить выбор
            </button>
          </p>
        )}
        <div className="company-chips">
          {ids.map((id) => (
            <button
              className="button button--secondary"
              type="button"
              key={id}
              onClick={() => change(ids.filter((value) => value !== id))}
            >
              Убрать{' '}
              {companies.find((item) => item.requestedId === id)?.instrument
                ?.ticker ?? id}{' '}
              ×
            </button>
          ))}
        </div>
        {query.trim().length >= 2 && (
          <div className="company-search-results" aria-label="Найденные акции">
            {catalog.isFetching && (
              <p role="status">Обновляем результаты поиска…</p>
            )}
            {catalog.error && (
              <p role="alert">
                Поиск недоступен. Измени запрос или повтори позднее.
              </p>
            )}
            {!catalog.isFetching &&
              !catalog.error &&
              !catalog.data?.data.items.length && <p>Акции не найдены.</p>}
            {!catalog.isPlaceholderData &&
              search === query &&
              catalog.data?.data.items.map((item) => (
                <button
                  className="company-search-result"
                  type="button"
                  key={item.uid}
                  disabled={
                    !validIds || ids.length >= 4 || ids.includes(item.uid)
                  }
                  onClick={() => change([...ids, item.uid])}
                >
                  <span>
                    {item.name}
                    <small>
                      {item.ticker} · {item.exchange ?? 'Площадка не указана'}
                    </small>
                  </span>
                  <span>
                    {ids.includes(item.uid) ? 'Добавлена' : 'Добавить +'}
                  </span>
                </button>
              ))}
          </div>
        )}
      </Card>
      {ids.length < 2 && (
        <Card className="market-section">
          <p>
            Добавь ещё {2 - ids.length} компанию, чтобы построить сравнение.
            Разные классы акций одного эмитента не считаются разными компаниями.
          </p>
        </Card>
      )}
      {validIds && ids.length >= 2 && (
        <>
          {comparison.isPlaceholderData && (
            <p role="status">
              Обновляем сравнение. Ниже — предыдущий набор компаний.
            </p>
          )}
          <RequestState
            pending={comparison.isPending}
            error={comparison.error}
            errorTitle="Сравнение недоступно"
            onRetry={() => void comparison.refetch()}
          >
            <div
              className="comparison-scroll"
              tabIndex={0}
              role="region"
              aria-label="Таблица сравнения компаний"
            >
              <table className="screener-table comparison-table">
                <thead>
                  <tr>
                    <th>Показатель</th>
                    {companies.map((company) => (
                      <th key={company.requestedId}>
                        {company.instrument ? (
                          <Link
                            className="text-link"
                            to={instrumentLink(company.instrument.uid)}
                          >
                            {company.instrument.name}
                          </Link>
                        ) : (
                          'Акция недоступна'
                        )}
                        <small>{company.instrument?.ticker}</small>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>Валюта показателей</th>
                    {companies.map((company) => (
                      <td key={company.requestedId}>
                        {company.snapshot?.currency ?? 'Неизвестна'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>Конец фискального периода</th>
                    {companies.map((company) => (
                      <td key={company.requestedId}>
                        {company.snapshot?.fiscalPeriodEnd
                          ? formatMarketDate(company.snapshot.fiscalPeriodEnd)
                          : 'Не предоставлен'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>Снимок загружен</th>
                    {companies.map((company) => (
                      <td key={company.requestedId}>
                        {company.snapshot?.fetchedAt
                          ? new Date(company.snapshot.fetchedAt).toLocaleString(
                              'ru-RU',
                              { timeZone: 'Europe/Moscow' },
                            )
                          : '—'}
                      </td>
                    ))}
                  </tr>
                  {Object.entries(fundamentalLabels).map(([key, field]) => (
                    <tr key={key}>
                      <th>{field.label}</th>
                      {companies.map((company) => (
                        <td key={company.requestedId}>
                          {formatFundamental(
                            company.snapshot?.metrics[
                              key as keyof typeof fundamentalLabels
                            ],
                            field.unit,
                            company.snapshot?.currency,
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </RequestState>
          <DataStatus
            generatedAt={comparison.data?.meta.generatedAt}
            warnings={comparison.data?.data.warnings}
          />
        </>
      )}
      <Card className="market-section">
        <h2>Как читать сравнение</h2>
        <p>
          TTM — последние 12 месяцев, MRQ — последний квартал. Даты и состав
          отчётности у компаний могут различаться; T‑Invest не подтверждает их
          синхронность. Денежные значения показаны в исходных валютах без
          пересчёта. Различия секторов и учётной политики ограничивают
          сопоставимость.
        </p>
        <p>
          Мультипликаторы относятся к компании, а не обязательно к выбранному
          классу акций. «—» означает неизвестное значение. Таблица не выбирает
          «лучшую» компанию и не является рекомендацией.
        </p>
        <Link className="text-link" to="/calculators">
          Проверить собственный сценарий в калькуляторах →
        </Link>
      </Card>
    </div>
  );
};
