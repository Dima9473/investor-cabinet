import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { investorApi } from './client';

import {
  AnalyticsRequest,
  BankName,
  OperationsRequest,
  PortfolioRequest,
} from './types';

const DEFAULT_BANK: BankName = 't-bank';

export const investorQueryKeys = {
  all: (bankName: BankName) => ['investor', bankName] as const,
  accounts: (bankName: BankName) => [
    ...investorQueryKeys.all(bankName),
    'accounts',
  ] as const,
  analytics: (bankName: BankName, request: AnalyticsRequest) =>
    [...investorQueryKeys.all(bankName), 'analytics', request] as const,
  operations: (bankName: BankName, request?: OperationsRequest) =>
    [...investorQueryKeys.all(bankName), 'operations', request] as const,
  portfolio: (bankName: BankName, request?: PortfolioRequest) =>
    [...investorQueryKeys.all(bankName), 'portfolio', request] as const,
};

export const useInvestorAccounts = (bankName: BankName = DEFAULT_BANK) =>
  useQuery({
    queryFn: () => investorApi.accounts(bankName),
    queryKey: investorQueryKeys.accounts(bankName),
    staleTime: 60_000,
  });

export const useInvestorPortfolio = (
  request?: PortfolioRequest,
  bankName: BankName = DEFAULT_BANK,
) =>
  useQuery({
    enabled: Boolean(request),
    placeholderData: request ? keepPreviousData : undefined,
    queryFn: () => investorApi.portfolio(bankName, request as PortfolioRequest),
    queryKey: investorQueryKeys.portfolio(bankName, request),
    staleTime: 30_000,
  });

export const useInvestorOperations = (
  request?: OperationsRequest,
  bankName: BankName = DEFAULT_BANK,
) =>
  useQuery({
    enabled: Boolean(request),
    placeholderData: request ? keepPreviousData : undefined,
    queryFn: () => investorApi.operations(bankName, request as OperationsRequest),
    queryKey: investorQueryKeys.operations(bankName, request),
    staleTime: 30_000,
  });

export const useInvestorAnalytics = (
  request?: AnalyticsRequest,
  bankName: BankName = DEFAULT_BANK,
) =>
  useQuery({
    enabled: Boolean(request),
    placeholderData: request ? keepPreviousData : undefined,
    queryFn: () => investorApi.analytics(bankName, request as AnalyticsRequest),
    queryKey: investorQueryKeys.analytics(bankName, request as AnalyticsRequest),
    staleTime: 60_000,
  });
