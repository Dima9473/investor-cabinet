import { AccountSelection } from 'shared/api/investor';
import { CatalogKind } from './schemas';

export type CatalogRequest = {
  kind: CatalogKind;
  query: string;
  page: number;
  limit: number;
  currency?: string;
  sector?: string;
  focusType?: string;
  riskLevel?: 'low' | 'moderate' | 'high';
  couponType?: 'fixed' | 'floating';
  maturityBefore?: string;
  maxPe?: number;
  minDividendYield?: number;
  maxDebtEbitda?: number;
  fundamentals?: boolean;
  sort?: 'name' | 'pe' | 'dividendYield' | 'debtEbitda';
  direction?: 'asc' | 'desc';
};
export type CalendarRequest = (
  | ({ mode: 'portfolio' } & AccountSelection)
  | { mode: 'instruments'; instrumentIds: string[] }
) & { from: string; to: string };
export type HistoryRequest = { instrumentId: string; from: string; to: string };
export type ReportHistoryRequest = HistoryRequest;
