import { CatalogItem } from 'shared/api/market';

export const instrumentKinds = {
  share: 'Акции',
  bond: 'Облигации',
  etf: 'Фонды',
  index: 'Индексы',
  currency: 'Валюта',
  future: 'Фьючерсы',
  other: 'Другой инструмент',
};
export const eventKinds = {
  dividend: 'Дивиденды',
  coupon: 'Купон',
  redemption: 'Погашение',
  report: 'Отчётность',
};
export const dateKinds = {
  record: 'Дата реестра',
  payment: 'Дата выплаты',
  report: 'Публикация отчёта',
  event: 'Дата события',
};
export const formatMarketDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString('ru-RU', {
        timeZone: 'Europe/Moscow',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'Не объявлена';
export const formatQuote = (quote: CatalogItem['quote']) => {
  if (!quote) {
    return 'Нет котировки';
  }
  const number = Number(quote.value).toLocaleString('ru-RU', {
    maximumFractionDigits: 4,
  });
  if (quote.unit === 'percent-nominal') {
    return `${number}% номинала`;
  }
  if (quote.unit === 'points') {
    return `${number} п.`;
  }
  const symbol = { RUB: '₽', USD: '$', EUR: '€', CNY: '¥' }[
    quote.currency?.toUpperCase() ?? ''
  ];
  return `${number} ${symbol ?? quote.currency?.toUpperCase() ?? 'валюта неизвестна'}`;
};
export const formatQuoteTime = (value?: string | null) =>
  value
    ? `${new Date(value).toLocaleString('ru-RU', {
        timeZone: 'Europe/Moscow',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })} МСК`
    : 'время неизвестно';
export const instrumentLink = (id: string) =>
  `/instruments/${encodeURIComponent(id)}`;
