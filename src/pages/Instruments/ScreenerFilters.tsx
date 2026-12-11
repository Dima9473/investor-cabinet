import { CatalogData, CatalogKind } from 'shared/api/market';
import { Select } from 'shared/ui/Select/Select';

const options = (values: string[], label: string) => [
  { id: '', name: label, option: '' },
  ...values.map((value) => ({ id: value, name: value, option: value })),
];
export const ScreenerFilters = ({
  kind,
  facets,
  params,
  update,
  reset,
}: {
  kind: CatalogKind;
  facets?: CatalogData['facets'];
  params: URLSearchParams;
  update: (key: string, value: string) => void;
  reset: () => void;
}) => (
  <>
    <div className="screener-filters">
      <Select
        label="Валюта"
        value={params.get('currency') ?? ''}
        options={options(facets?.currencies ?? [], 'Все валюты')}
        onChange={(value) => update('currency', value ?? '')}
      />
      <Select
        label="Сектор"
        value={params.get('sector') ?? ''}
        options={options(facets?.sectors ?? [], 'Все секторы')}
        onChange={(value) => update('sector', value ?? '')}
      />
      {kind === 'share' && (
        <>
          {(
            [
              ['maxPe', 'P/E · TTM не более', 10000],
              ['minDividendYield', 'Дивдоходность TTM от, %', 1000],
              ['maxDebtEbitda', 'Долг/EBITDA MRQ не более', 1000],
            ] as const
          ).map(([key, label, max]) => (
            <label className="market-field" key={key}>
              {label}
              <input
                className="market-input"
                type="number"
                step="any"
                min={key === 'minDividendYield' ? 0 : 0.01}
                max={max}
                placeholder="Без ограничения"
                value={params.get(key) ?? ''}
                onChange={(event) => update(key, event.target.value)}
              />
            </label>
          ))}
        </>
      )}
      {kind === 'bond' && (
        <>
          <Select
            label="Риск по классификации T‑Invest"
            value={params.get('riskLevel') ?? ''}
            options={options(['low', 'moderate', 'high'], 'Любой риск').map(
              (item) => ({
                ...item,
                name:
                  (
                    {
                      low: 'Низкий',
                      moderate: 'Средний',
                      high: 'Высокий',
                    } as Record<string, string>
                  )[item.id] ?? item.name,
              }),
            )}
            onChange={(value) => update('riskLevel', value ?? '')}
          />
          <Select
            label="Купон"
            value={params.get('couponType') ?? ''}
            options={[
              { id: '', name: 'Любой купон', option: '' },
              { id: 'fixed', name: 'Неплавающий', option: 'fixed' },
              { id: 'floating', name: 'Плавающий', option: 'floating' },
            ]}
            onChange={(value) => update('couponType', value ?? '')}
          />
          <label className="market-field">
            Погашение не позднее
            <input
              className="market-input"
              type="date"
              value={params.get('maturityBefore') ?? ''}
              onChange={(event) => update('maturityBefore', event.target.value)}
            />
          </label>
        </>
      )}
      {kind === 'etf' && (
        <Select
          label="Направление фонда"
          value={params.get('focusType') ?? ''}
          options={options(facets?.focusTypes ?? [], 'Все направления')}
          onChange={(value) => update('focusType', value ?? '')}
        />
      )}
      <Select
        label="Сортировка"
        value={params.get('sort') ?? 'name'}
        options={options(
          kind === 'share'
            ? ['name', 'pe', 'dividendYield', 'debtEbitda']
            : ['name'],
          'По названию',
        )
          .filter((item) => item.id)
          .map((item) => ({
            ...item,
            name: (
              {
                name: 'Название',
                pe: 'P/E · TTM',
                dividendYield: 'Дивдоходность · TTM',
                debtEbitda: 'Долг/EBITDA · MRQ',
              } as Record<string, string>
            )[item.id],
          }))}
        onChange={(value) => update('sort', value ?? '')}
      />
      <Select
        label="Порядок"
        value={params.get('direction') ?? 'asc'}
        options={[
          { id: 'asc', name: 'По возрастанию', option: 'asc' },
          { id: 'desc', name: 'По убыванию', option: 'desc' },
        ]}
        onChange={(value) => update('direction', value ?? '')}
      />
    </div>
    <div className="market-filter-row">
      <button
        className="button button--secondary"
        type="button"
        onClick={reset}
      >
        Сбросить фильтры
      </button>
      <small className="market-note">
        Неизвестные значения не проходят числовые фильтры и идут в конце
        сортировки. P/E фильтруется только при положительной прибыли; долг —
        Total Debt/EBITDA, не чистый долг.
      </small>
    </div>
  </>
);
