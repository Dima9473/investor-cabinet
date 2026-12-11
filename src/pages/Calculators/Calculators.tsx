import { useState } from 'react';

import {
  CompanyInputs,
  companyMultiples,
  compoundGrowth,
  GrowthInputs,
  positionRisk,
  RiskInputs,
} from 'shared/lib/calculators';
import { formatFinancialNumber } from 'shared/lib/formatFinancialNumber';
import { Card } from 'shared/ui/Card';

type Result = {
  label: string;
  value: number | null;
  unit: string;
  signed?: boolean;
};
const resultTone = (item: Result) => {
  if (!item.signed || item.value === null || item.value === 0) {
 return '';
}
  return item.value > 0 ? 'positive' : 'negative';
};
const number = (value: number | null, unit = '') =>
  value === null
    ? 'Не рассчитывается'
    : `${formatFinancialNumber(value)}${unit}`;
type Field<T> = {
  key: keyof T;
  label: string;
  min?: number;
  max?: number;
  step?: string;
};
const Scenario = <T extends Record<string, number>>({
  title,
  fields,
  initial,
  calculate,
  explanation,
}: {
  title: string;
  fields: Field<T>[];
  initial: T;
  calculate: (input: T) => {
    results: Result[];
    points?: { year: number; contributed: number; value: number }[];
  };
  explanation: string;
}) => {
  const defaults = () =>
    Object.fromEntries(
      Object.entries(initial).map(([key, value]) => [key, String(value)]),
    ) as Record<keyof T, string>;
  const [values, setValues] = useState(defaults);
  let output: ReturnType<typeof calculate> | undefined;
  let error = '';
  try {
    if (Object.values(values).some((value) => !value.trim())) {
      throw new Error('Заполни все поля. Пустое поле не считается нулём.');
    }
    output = calculate(
      Object.fromEntries(
        Object.entries(values).map(([key, value]) => [
          key,
          Number(value.replace(',', '.')),
        ]),
      ) as T,
    );
  } catch (reason) {
    error =
      reason instanceof Error
        ? reason.message
        : 'Не удалось рассчитать сценарий.';
  }
  return (
    <Card className="market-section scenario-panel">
      <div className="market-heading">
        <div>
          <h2>{title}</h2>
          <p>
            Начальные значения — пример сценария, не данные вашего портфеля.
          </p>
        </div>
        <button
          className="button button--secondary"
          type="button"
          onClick={() => setValues(defaults())}
        >
          Сбросить пример
        </button>
      </div>
      <div className="calculator-layout">
        <div className="calculator-fields">
          {fields.map((field) => (
            <label className="market-field" key={String(field.key)}>
              {field.label}
              <input
                className="market-input"
                type="number"
                step={field.step ?? 'any'}
                min={field.min}
                max={field.max}
                value={values[field.key]}
                onChange={(event) =>
                  setValues((previous) => ({
                    ...previous,
                    [field.key]: event.target.value,
                  }))
                }
              />
            </label>
          ))}
        </div>
        <div className="calculator-output" aria-live="polite">
          {error && (
            <p role="alert" className="calculator-error">
              {error}
            </p>
          )}
          {output && (
            <dl className="fundamentals-grid">
              {output.results.map((item) => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd
                    className={resultTone(item)}
                  >
                    {number(item.value, item.unit)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
      <details className="calculation-method">
        <summary>Формулы и ограничения</summary>
        <p>{explanation}</p>
      </details>
      {output?.points && (
        <details className="calculation-method">
          <summary>Сценарий по годам</summary>
          <div className="comparison-scroll">
            <table className="screener-table">
              <thead>
                <tr>
                  <th>Год</th>
                  <th>Внесено</th>
                  <th>Расчётный капитал</th>
                </tr>
              </thead>
              <tbody>
                {output.points.map((point) => (
                  <tr key={point.year}>
                    <td>{point.year}</td>
                    <td>{number(point.contributed, ' ₽')}</td>
                    <td>{number(point.value, ' ₽')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </Card>
  );
};
const companyFields: Field<CompanyInputs>[] = [
  { key: 'marketCap', label: 'Капитализация всей компании, ₽', min: 0 },
  { key: 'revenue', label: 'Выручка за период, ₽', min: 0 },
  { key: 'ebitda', label: 'EBITDA за период, ₽' },
  { key: 'netProfit', label: 'Прибыль собственников за период, ₽' },
  { key: 'debt', label: 'Процентный долг, ₽', min: 0 },
  { key: 'cash', label: 'Денежные средства, ₽', min: 0 },
  { key: 'equity', label: 'Собственный капитал на конец периода, ₽' },
  { key: 'averageEquity', label: 'Средний собственный капитал за период, ₽' },
  { key: 'averageAssets', label: 'Средние активы за период, ₽', min: 0 },
  {
    key: 'weightedShares',
    label: 'Средневзвешенное число обычных акций, шт.',
    min: 1,
  },
  {
    key: 'preferredDividends',
    label: 'Дивиденды привилегированных акций за период, ₽',
    min: 0,
  },
];
const growthFields: Field<GrowthInputs>[] = [
  { key: 'initial', label: 'Начальный капитал, ₽', min: 0, max: 1e12 },
  { key: 'monthly', label: 'Пополнение в конце месяца, ₽', min: 0, max: 1e12 },
  {
    key: 'annualRate',
    label: 'Номинальная годовая ставка, %',
    min: -100,
    max: 100,
  },
  { key: 'years', label: 'Срок, полных лет', min: 1, max: 50, step: '1' },
  {
    key: 'inflation',
    label: 'Сценарная годовая инфляция, %',
    min: -50,
    max: 100,
  },
];
const riskFields: Field<RiskInputs>[] = [
  { key: 'capital', label: 'Доступный капитал, ₽', min: 0.01 },
  { key: 'riskPercent', label: 'Риск-бюджет, % капитала', min: 0.01, max: 100 },
  { key: 'entry', label: 'Цена входа за бумагу, ₽', min: 0.000001 },
  { key: 'stop', label: 'Уровень расчётного убытка, ₽', min: 0.000001 },
  { key: 'target', label: 'Целевая цена, ₽', min: 0.000001 },
  { key: 'lot', label: 'Бумаг в лоте, шт.', min: 1, max: 100000, step: '1' },
  {
    key: 'commissionPercent',
    label: 'Комиссия на каждой стороне, %',
    min: 0,
    max: 5,
  },
  {
    key: 'slippage',
    label: 'Суммарное проскальзывание за вход и выход на бумагу, ₽',
    min: 0,
  },
];
export const Calculators = () => {
  const [active, setActive] = useState('growth');
  return (
    <div className="market-page calculator-page">
      <div className="market-heading">
        <div>
          <h2>Калькуляторы инвестора</h2>
          <p>
            Чистые сценарные расчёты в браузере. Введённые суммы не отправляются
            в middle, банк или сторонние сервисы и не сохраняются после
            перезагрузки.
          </p>
        </div>
      </div>
      <div className="market-tabs" aria-label="Выбор калькулятора">
        {[
          ['growth', 'Рост капитала'],
          ['company', 'Мультипликаторы'],
          ['risk', 'Риск-бюджет'],
        ].map(([id, label]) => (
          <button
            className={active === id ? 'is-selected' : ''}
            type="button"
            key={id}
            aria-pressed={active === id}
            onClick={() => setActive(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div hidden={active !== 'growth'}>
        <Scenario
          title="Рост капитала с пополнениями"
          fields={growthFields}
          initial={{
            initial: 100000,
            monthly: 10000,
            annualRate: 10,
            years: 5,
            inflation: 5,
          }}
          calculate={(input) => {
            const result = compoundGrowth(input);
            return {
              points: result.points,
              results: [
                { label: 'Расчётный капитал', value: result.value, unit: ' ₽' },
                {
                  label: 'Всего внесено',
                  value: result.contributed,
                  unit: ' ₽',
                },
                {
                  label: 'Расчётный результат',
                  value: result.income,
                  unit: ' ₽',
                  signed: true,
                },
                {
                  label: 'Покупательная способность в сегодняшних ценах',
                  value: result.purchasingPower,
                  unit: ' ₽',
                },
              ],
            };
          }}
          explanation="Месячная ставка i = номинальная годовая ставка / 12. Каждый месяц: V = V × (1 + i) + пополнение. Пополнение — в конце месяца, проценты начисляются ежемесячно. Покупательная способность = итог / (1 + годовая инфляция)^лет. Все ставки заданы пользователем и постоянны; это не прогноз доходности. Налоги, комиссии и фактическая последовательность рыночных результатов не учтены. Дисконтируется весь итоговый капитал, не только инвестиционный доход."
        />
      </div>
      <div hidden={active !== 'company'}>
        <Scenario
          title="Оценка компании и мультипликаторы"
          fields={companyFields}
          initial={{
            marketCap: 100000000,
            revenue: 80000000,
            ebitda: 20000000,
            netProfit: 10000000,
            debt: 15000000,
            cash: 5000000,
            equity: 60000000,
            averageEquity: 55000000,
            averageAssets: 120000000,
            weightedShares: 1000000,
            preferredDividends: 0,
          }}
          calculate={(input) => {
            const result = companyMultiples(input);
            return {
              results: [
                {
                  label: 'EV — стоимость предприятия',
                  value: result.enterpriseValue,
                  unit: ' ₽',
                },
                {
                  label: 'EPS — прибыль на обычную акцию',
                  value: result.eps,
                  unit: ' ₽',
                },
                { label: 'P/E', value: result.pe, unit: '×' },
                { label: 'P/S', value: result.ps, unit: '×' },
                { label: 'P/B', value: result.pb, unit: '×' },
                { label: 'EV/EBITDA', value: result.evEbitda, unit: '×' },
                { label: 'Долг/EBITDA', value: result.debtEbitda, unit: '×' },
                {
                  label: 'ROE за введённый период',
                  value: result.roe,
                  unit: '%',
                },
                {
                  label: 'ROA за введённый период',
                  value: result.roa,
                  unit: '%',
                },
              ],
            };
          }}
          explanation="Все суммы вводятся в рублях, не тысячах или миллионах, за согласованный период и по одной методике отчётности. EV = капитализация + процентный долг − денежные средства; это упрощённая модель без долей меньшинства и других корректировок. EPS = (прибыль собственников − дивиденды привилегированных акций) / средневзвешенное число обычных акций. P/E = капитализация / прибыль; P/S = капитализация / выручка; P/B = капитализация / капитал на конец периода. ROE/ROA = прибыль / средний капитал или активы × 100%. Нулевой или отрицательный знаменатель исключается из соответствующего коэффициента. Прибыль и выручка не годятся от разных периодов; квартальные результаты не пересчитываются в годовые автоматически. Для банков EV/EBITDA и долг/EBITDA могут быть неприменимы."
        />
      </div>
      <div hidden={active !== 'risk'}>
        <Scenario
          title="Размер длинной позиции по риск-бюджету"
          fields={riskFields}
          initial={{
            capital: 100000,
            riskPercent: 1,
            entry: 100,
            stop: 95,
            target: 110,
            lot: 10,
            commissionPercent: 0.3,
            slippage: 0.5,
          }}
          calculate={(input) => {
            const result = positionRisk(input);
            return {
              results: [
                { label: 'Риск-бюджет', value: result.riskBudget, unit: ' ₽' },
                { label: 'Целых лотов', value: result.lots, unit: '' },
                {
                  label: 'Количество бумаг',
                  value: result.quantity,
                  unit: ' шт.',
                },
                {
                  label: 'Капитал с резервом расходов',
                  value: result.cost,
                  unit: ' ₽',
                },
                {
                  label: 'Расчётный убыток на уровне риска',
                  value: result.loss,
                  unit: ' ₽',
                },
                {
                  label: 'Расчётный результат при достижении цели',
                  value: result.potential,
                  unit: ' ₽',
                  signed: true,
                },
                {
                  label: 'Результат к риску',
                  value: result.rewardRisk,
                  unit: '×',
                },
              ],
            };
          }}
          explanation="Только длинная позиция в акциях без плеча. Риск-бюджет = капитал × риск%. Убыток на бумагу = вход − уровень риска + комиссия% × (вход + уровень риска) + суммарное проскальзывание. Количество целых лотов округляется вниз и ограничивается одновременно риск-бюджетом и капиталом; весь резерв проскальзывания консервативно включён в потребность капитала. Результат у цели учитывает комиссию обеих сторон и то же проскальзывание. Нулевое число лотов означает, что бюджет недостаточен. Фактическая цена выхода и убыток не гарантированы: разрывы цены и ликвидность могут привести к большему убытку. Калькулятор ничего не покупает, не продаёт и не выставляет заявок."
        />
      </div>
      <p className="market-note">
        Расчёты приблизительные, не являются инвестиционной рекомендацией.
        Определения коэффициентов:{' '}
        <a
          href="https://www.cfainstitute.org/sites/default/files/-/media/documents/support/programs/cfa/cfa_program_level_ii_financial_ratio_list.pdf"
          target="_blank"
          rel="noreferrer"
        >
          CFA Institute
        </a>
        . О сложном проценте:{' '}
        <a
          href="https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator"
          target="_blank"
          rel="noreferrer"
        >
          Investor.gov
        </a>
        .
      </p>
    </div>
  );
};
