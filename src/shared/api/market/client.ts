import { DEMO_MODE } from 'lib/constants/env';

import {
  InvestorApiError,
  parseEnvelope,
  post,
} from 'shared/api/investor/client';
import { envelopeSchema } from 'shared/api/investor/schemas';
import {
  demoCalendar,
  demoEnvelope,
  demoFundamentals,
  demoInstruments,
  demoMacro,
  demoMarket,
} from './demo';
import { screenDemoCatalog } from './demoScreener';
import {
  CalendarData,
  calendarDataSchema,
  CatalogData,
  catalogDataSchema,
  CompanyComparisonData, companyComparisonDataSchema,   FundamentalsData,
  fundamentalsDataSchema,
  HistoryData,
  historyDataSchema,
  InstrumentData,
  instrumentDataSchema,
  MacroData,
  macroDataSchema,
  MarketData,
  marketDataSchema,
ReportHistoryData, reportHistoryDataSchema,
} from './schemas';

import { CalendarRequest, CatalogRequest, HistoryRequest, ReportHistoryRequest } from './types';

export const marketApi = {
  async compare(instrumentIds: string[]) {
    if (DEMO_MODE) {
      return demoEnvelope<CompanyComparisonData>({ status: 'complete', warnings: [],
        companies: instrumentIds.map((requestedId, index) => {
          const instrument = demoInstruments().find((item) => item.uid === requestedId) ?? null;
          const snapshot = demoFundamentals(requestedId);
          return { requestedId, instrument, snapshot: { ...snapshot, metrics: { ...snapshot.metrics, peRatioTtm: 7 + index * 2 } }, warnings: [] };
        }),
      });
    }
    return parseEnvelope<CompanyComparisonData>(envelopeSchema(companyComparisonDataSchema), await post('instruments/t-bank/compare', { instrumentIds }), 'сравнение компаний');
  },
  async reports(request: ReportHistoryRequest) {
    if (DEMO_MODE) {
      return demoEnvelope<ReportHistoryData>({ instrumentUid: request.instrumentId, from: request.from, to: request.to, status: 'complete', warnings: [],
        events: Array.from({ length: 5 }, (_, i) => {
          const year = new Date().getUTCFullYear() - i - 1;
          return { id: `demo-report-${year}`, reportDate: `${year + 1}-03-15T09:00:00Z`, periodYear: year, periodNumber: null, periodType: 'annual' as const };
        }).filter((item) => item.reportDate >= request.from && item.reportDate <= request.to),
      });
    }
    return parseEnvelope<ReportHistoryData>(envelopeSchema(reportHistoryDataSchema), await post('instruments/t-bank/reports', request), 'история публикаций отчётов');
  },
  async macro() {
    if (DEMO_MODE) {
      return demoEnvelope<MacroData>(demoMacro());
    }
    return parseEnvelope<MacroData>(
      envelopeSchema(macroDataSchema),
      await post('market/macro', {}),
      'макропоказатели',
    );
  },
  async fundamentals(instrumentId: string) {
    if (DEMO_MODE) {
      return demoEnvelope<FundamentalsData>({
        instrumentUid: instrumentId,
        snapshot: demoFundamentals(instrumentId),
        fetchedAt: new Date().toISOString(),
        status: 'partial',
        warnings: ['Синтетические показатели для демонстрации интерфейса.'],
      });
    }
    return parseEnvelope<FundamentalsData>(
      envelopeSchema(fundamentalsDataSchema),
      await post('instruments/t-bank/fundamentals', { instrumentId }),
      'фундаментальные показатели',
    );
  },
  async catalog(request: CatalogRequest) {
    if (DEMO_MODE) {
      const items =
        request.kind === 'index'
          ? demoMarket().items
          : demoInstruments().filter((item) => item.kind === request.kind);
      const filtered = screenDemoCatalog(items, request);
      return demoEnvelope<CatalogData>({
        items: filtered.slice(
          (request.page - 1) * request.limit,
          request.page * request.limit,
        ),
        total: filtered.length,
        page: request.page,
        limit: request.limit,
        facets: {
          currencies: [
            ...new Set(
              items.flatMap((item) => (item.currency ? [item.currency] : [])),
            ),
          ].sort(),
          sectors: [
            ...new Set(
              items.flatMap((item) => (item.sector ? [item.sector] : [])),
            ),
          ].sort(),
          focusTypes: [
            ...new Set(
              items.flatMap((item) => (item.focusType ? [item.focusType] : [])),
            ),
          ].sort(),
        },
        status: 'complete',
        warnings: [],
      });
    }
    return parseEnvelope<CatalogData>(
      envelopeSchema(catalogDataSchema),
      await post('instruments/t-bank/catalog', request),
      'каталог инструментов',
    );
  },
  async instrument(instrumentId: string) {
    if (DEMO_MODE) {
      const instrument = [...demoInstruments(), ...demoMarket().items].find(
        (item) => item.uid === instrumentId,
      );
      if (!instrument) {
        throw new InvestorApiError(
          'Инструмент не найден в демонстрационном каталоге',
          404,
        );
      }
      return demoEnvelope<InstrumentData>({
        instrument,
        warnings: [],
        status: 'complete',
      });
    }
    return parseEnvelope<InstrumentData>(
      envelopeSchema(instrumentDataSchema),
      await post('instruments/t-bank/detail', { instrumentId }),
      'инструмент',
    );
  },
  async history(request: HistoryRequest) {
    if (DEMO_MODE) {
      const { data } = await marketApi.instrument(request.instrumentId);
      const value = Number(data.instrument.quote?.value ?? 100);
      const points = Array.from({ length: 30 }, (_, index) => ({
        at: new Date(
          Date.parse(request.from) +
            ((Date.parse(request.to) - Date.parse(request.from)) * index) / 29,
        ).toISOString(),
        value: String(value * (0.97 + index * 0.001 + Math.sin(index) * 0.006)),
      }));
      return demoEnvelope<HistoryData>({
        instrument: data.instrument,
        unit: data.instrument.quote?.unit ?? 'points',
        points,
        status: 'complete',
        warnings: [],
      });
    }
    return parseEnvelope<HistoryData>(
      envelopeSchema(historyDataSchema),
      await post('instruments/t-bank/history', request),
      'история цены',
    );
  },
  async calendar(request: CalendarRequest) {
    if (DEMO_MODE) {
      return demoEnvelope(demoCalendar(request));
    }
    return parseEnvelope<CalendarData>(
      envelopeSchema(calendarDataSchema),
      await post('calendar/t-bank', request),
      'календарь',
    );
  },
  async overview() {
    if (DEMO_MODE) {
      return demoEnvelope(demoMarket());
    }
    return parseEnvelope<MarketData>(
      envelopeSchema(marketDataSchema),
      await post('market/t-bank/overview', {}),
      'сводка рынка',
    );
  },
};
