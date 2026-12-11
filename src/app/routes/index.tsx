import { lazy, Suspense } from 'react';
import { Navigate } from 'react-router';

import {
  ANALYTICS_ROUTE,
  APP_ROUTER,
  CALCULATORS_ROUTE,
  CALENDAR_ROUTE,
  COMPANY_COMPARISON_ROUTE,
  INSTRUMENTS_ROUTE,
  KNOWLEDGE_CATALOG_ROUTE,
  MARKET_ROUTE,
  OPERATIONS_ROUTE,
  OVERVIEW_ROUTE,
  PORTFOLIO_ROUTE,
} from 'shared/lib/const/routes/fullPaths';
import { Skeleton } from 'shared/ui/Skeleton';
import { AuthGate } from 'features/auth';
import { Analytics } from 'pages/Analytics';
import { Calendar } from 'pages/Calendar/Calendar';
import { KnowledgeCatalog } from 'pages/KnowledgeCatalog/ui/KnowledgeCatalog';
import { Operations } from 'pages/Operations';
import { Overview } from 'pages/Overview';
import { Portfolio } from 'pages/Portfolio';
import { App } from '../ui/App';
import { MainLayout } from '../ui/MainLayout';

import { Routes } from '../model/types/routes';

const Market = lazy(() =>
  import('pages/Market/Market').then((module) => ({ default: module.Market })),
);
const Instruments = lazy(() =>
  import('pages/Instruments/Instruments').then((module) => ({
    default: module.Instruments,
  })),
);
const InstrumentDetail = lazy(() =>
  import('pages/Instruments/InstrumentDetail').then((module) => ({
    default: module.InstrumentDetail,
  })),
);
const CompanyComparison = lazy(() => import('pages/Companies/CompanyComparison').then((module) => ({ default: module.CompanyComparison })));
const Calculators = lazy(() => import('pages/Calculators/Calculators').then((module) => ({ default: module.Calculators })));

const AppRoutes: Routes[] = [
  {
    path: APP_ROUTER,
    element: <App />,
    children: [
      {
        element: (
          <AuthGate>
            <MainLayout />
          </AuthGate>
        ),
        children: [
          { index: true, element: <Navigate replace to={OVERVIEW_ROUTE} /> },
          { element: <Overview />, path: OVERVIEW_ROUTE.slice(1) },
          { element: <Portfolio />, path: PORTFOLIO_ROUTE.slice(1) },
          { element: <Operations />, path: OPERATIONS_ROUTE.slice(1) },
          { element: <Analytics />, path: ANALYTICS_ROUTE.slice(1) },
          {
            element: (
              <Suspense fallback={<Skeleton cards={3} />}>
                <Market />
              </Suspense>
            ),
            path: MARKET_ROUTE.slice(1),
          },
          {
            element: (
              <Suspense fallback={<Skeleton cards={3} />}>
                <Instruments />
              </Suspense>
            ),
            path: INSTRUMENTS_ROUTE.slice(1),
          },
          {
            element: (
              <Suspense fallback={<Skeleton cards={3} />}>
                <InstrumentDetail />
              </Suspense>
            ),
            path: `${INSTRUMENTS_ROUTE.slice(1)}/:instrumentId`,
          },
          { element: <Calendar />, path: CALENDAR_ROUTE.slice(1) },
          { element: <Suspense fallback={<Skeleton cards={3} />}><CompanyComparison /></Suspense>, path: COMPANY_COMPARISON_ROUTE.slice(1) },
          { element: <Suspense fallback={<Skeleton cards={2} />}><Calculators /></Suspense>, path: CALCULATORS_ROUTE.slice(1) },
          {
            element: <KnowledgeCatalog />,
            path: KNOWLEDGE_CATALOG_ROUTE.slice(1),
          },
          { element: <Navigate replace to={PORTFOLIO_ROUTE} />, path: 'banks' },
          {
            element: <Navigate replace to={PORTFOLIO_ROUTE} />,
            path: 'banks/:bankName',
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <Navigate replace to={OVERVIEW_ROUTE} />,
  },
];

export default AppRoutes;
