import { PeriodIncome as PeriodIncomeData } from 'shared/api/investor/types';
import { amountClassName, formatMoney, moneyToNano } from 'shared/lib/formatInvestor';
import { Card } from 'shared/ui/Card';
import { Icon } from 'shared/ui/Icon';

import './period-income.css';

const date = (value: string) => new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Moscow',
}).format(new Date(value));

export const PeriodIncome = ({ data, accountLabel, updating }: {
  data?: PeriodIncomeData;
  accountLabel: string;
  updating: boolean;
}) => {
  let statusText = 'Доход не подменён оценкой текущих позиций';
  if (data?.status === 'calculated') {
    statusText = 'Расчёт по истории операций · требует сверки с банком';
  }
  if (updating) {
    statusText = 'Обновляем данные…';
  }
  return (
  <Card className="period-income-card">
    <div className="card-heading card-heading--wrap">
      <div>
        <span>Общий доход за период</span>
        <small>{data ? `${date(data.from)} — ${date(data.to)} · МСК · ${accountLabel}` : accountLabel}</small>
      </div>
      <Icon name="analytics" />
    </div>
    <div className="period-income-card__result">
      <strong className={data?.status === 'calculated' ? amountClassName(moneyToNano(data.amount)) : undefined}>
        {data?.status === 'calculated'
          ? `${moneyToNano(data.amount) > 0n ? '+' : ''}${formatMoney(data.amount)}`
          : 'Недостаточно данных'}
      </strong>
      <small>{statusText}</small>
    </div>
    {data?.status === 'calculated' && (
      <dl className="period-income-card__values">
        <div><dt>Стоимость в начале</dt><dd>{formatMoney(data.startValue)}</dd></div>
        <div><dt>Стоимость в конце</dt><dd>{formatMoney(data.endValue)}</dd></div>
        <div><dt>Пополнения</dt><dd>{formatMoney(data.deposits)}</dd></div>
        <div><dt>Выводы</dt><dd>{formatMoney(data.withdrawals)}</dd></div>
      </dl>
    )}
    {data?.status === 'unavailable' && <p className="period-income-card__warning">{data.warnings[0] ?? 'Историческая оценка недоступна.'}</p>}
    {!data && <p className="period-income-card__warning">Middle пока не вернул расчёт общего дохода. Обновите и перезапустите backend.</p>}
    {data && (
      <details className="period-income-card__details">
        <summary>{data.status === 'calculated' ? 'Как рассчитано и что нужно проверить' : 'Почему расчёт недоступен'}</summary>
        <p>Стоимость в конце − стоимость в начале − пополнения + выводы. Выплаты, комиссии и налоги уже учтены в денежных остатках.</p>
        <ul>{data.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
      </details>
    )}
  </Card>
  );
};
