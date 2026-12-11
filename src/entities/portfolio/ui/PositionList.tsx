import { Link } from 'react-router';

import { PortfolioPosition } from 'shared/api/investor';
import {
  amountClassName,
  formatCompactMoney,
  formatPercent,
} from 'shared/lib/formatInvestor';
import { instrumentLink } from 'shared/lib/formatMarket';
import { formatPositionAccounts } from 'entities/portfolio/lib/formatPositionAccounts';

type PositionListProps = {
  accountNames: ReadonlyMap<string, string>;
  positions: PortfolioPosition[];
};

export const PositionList = ({ accountNames, positions }: PositionListProps) => (
  <ul className="mobile-entity-list">
    {positions.map((position) => (
      <li key={position.instrumentUid}>
        <i className="ticker-mark">{position.name.slice(0, 1)}</i>
        <span>
          <Link className="position-instrument-link" to={instrumentLink(position.instrumentUid)}>{position.name}</Link>
          <small>
            {position.quantity} шт. · {formatCompactMoney(position.value)}
          </small>
          <small className="position-accounts">
            {formatPositionAccounts(position.accountIds, accountNames)}
          </small>
        </span>
        <b className={amountClassName(position.expectedYieldPercent)}>
          {formatPercent(position.expectedYieldPercent, true)}
        </b>
      </li>
    ))}
  </ul>
);
