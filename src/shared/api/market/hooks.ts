import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { marketApi } from './client';

import { CalendarRequest, CatalogRequest, HistoryRequest, ReportHistoryRequest } from './types';

const base = ['investor', 't-bank', 'market'] as const;
export const marketKeys = { all: base };
export const useInstrumentCatalog = (request: CatalogRequest, enabled = true) =>
  useQuery({
    queryKey: [...base, 'catalog', request],
    queryFn: () => marketApi.catalog(request),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
export const useInstrument = (id?: string) =>
  useQuery({
    queryKey: [...base, 'detail', id],
    queryFn: () => marketApi.instrument(id!),
    enabled: Boolean(id),
    staleTime: 60_000,
  });
export const usePriceHistory = (request?: HistoryRequest) =>
  useQuery({
    queryKey: [...base, 'history', request],
    queryFn: () => marketApi.history(request!),
    enabled: Boolean(request),
    placeholderData: (previousData, previousQuery) =>
      request &&
      (previousQuery?.queryKey[4] as HistoryRequest | undefined)
        ?.instrumentId === request.instrumentId
        ? previousData
        : undefined,
    staleTime: 300_000,
  });
export const useMarketCalendar = (request?: CalendarRequest) =>
  useQuery({
    queryKey: [...base, 'calendar', request],
    queryFn: () => marketApi.calendar(request!),
    enabled: Boolean(request),
    placeholderData: request ? keepPreviousData : undefined,
    staleTime: 300_000,
  });
export const useMarketOverview = () =>
  useQuery({
    queryKey: [...base, 'overview'],
    queryFn: marketApi.overview,
    staleTime: 300_000,
  });
export const useMacroOverview = () =>
  useQuery({
    queryKey: [...base, 'macro'],
    queryFn: marketApi.macro,
    staleTime: 600_000,
  });
export const useFundamentals = (instrumentId?: string) =>
  useQuery({
    queryKey: [...base, 'fundamentals', instrumentId],
    queryFn: () => marketApi.fundamentals(instrumentId!),
    enabled: Boolean(instrumentId),
    staleTime: 900_000,
  });
export const useCompanyComparison = (ids: string[], enabled: boolean) => useQuery({
  queryKey: [...base, 'comparison', ids], queryFn: () => marketApi.compare(ids),
  enabled, staleTime: 900_000, placeholderData: enabled ? keepPreviousData : undefined,
});
export const useReportHistory = (request: ReportHistoryRequest) => useQuery({
  queryKey: [...base, 'reports', request], queryFn: () => marketApi.reports(request), staleTime: 900_000,
  placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[4] as ReportHistoryRequest | undefined)?.instrumentId === request.instrumentId ? previous : undefined,
});
