import { Link } from 'react-router';

import { CalendarEvent } from 'shared/api/market';
import { formatCompactMoney } from 'shared/lib/formatInvestor';
import {
  dateKinds,
  eventKinds,
  formatMarketDate,
  instrumentLink,
} from 'shared/lib/formatMarket';

export const EventList = ({
  events,
  accountNames,
}: {
  events: CalendarEvent[];
  accountNames?: ReadonlyMap<string, string>;
}) => (
  <ul className="market-events">
    {events.map((event) => (
      <li key={event.id}>
        <div className="market-event__date">
          <strong>{formatMarketDate(event.date)}</strong>
          <small>{dateKinds[event.dateKind]}</small>
        </div>
        <div className="market-event__body">
          <span className="market-badge">
            {eventKinds[event.kind]}
            {event.status === 'cancelled' ? ' · отменены' : ''}
          </span>
          <Link to={instrumentLink(event.instrumentUid)}>{event.name}</Link>
          <small>{event.ticker}</small>
          {event.kind === 'dividend' && (
            <small>
              Выплата: {formatMarketDate(event.paymentDate)} · последний день
              покупки: {formatMarketDate(event.lastBuyDate)}
            </small>
          )}
          {event.holding && (
            <small>
              В портфеле:{' '}
              {Number(event.holding.quantity).toLocaleString('ru-RU')} шт. ·{' '}
              {event.holding.accountIds
                .map((id) => accountNames?.get(id) ?? 'Инвестиционный счёт')
                .join(', ')}
            </small>
          )}
        </div>
        <div className="market-event__amount">
          <strong>
            {event.amountPerSecurity
              ? formatCompactMoney(event.amountPerSecurity)
              : '—'}
          </strong>
          <small>
            {event.kind === 'report' && 'Без выплаты'}
            {event.kind !== 'report' &&
              (event.amountPerSecurity
                ? 'На одну бумагу'
                : 'Сумма не объявлена')}
          </small>
        </div>
      </li>
    ))}
  </ul>
);
