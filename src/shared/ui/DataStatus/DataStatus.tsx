import { DEMO_MODE } from 'lib/constants/env';

import { formatDateTime } from 'shared/lib/formatInvestor';

export const DataStatus = ({
  generatedAt,
  warnings = [],
  sourceLabel = 'T‑Invest API',
}: {
  generatedAt?: string;
  warnings?: string[];
  sourceLabel?: string;
}) => (
  <div className="data-status" role="status">
    <span>
      Источник: {DEMO_MODE ? 'демонстрационные данные' : sourceLabel} ·
      загружено {generatedAt ? formatDateTime(generatedAt) : '—'}
    </span>
    {warnings.length > 0 && (
      <details className="data-status__warnings">
        <summary>Данные неполные · {warnings.length} предупреждений</summary>
        <ul>
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      </details>
    )}
  </div>
);
