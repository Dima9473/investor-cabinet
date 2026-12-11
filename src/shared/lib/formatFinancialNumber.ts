export const formatFinancialNumber = (value: number) => {
  if (!Number.isFinite(value)) {
 return '—';
}
  if (value === 0) {
 return '0';
}
  const absolute = Math.abs(value);
  if (absolute < 0.000001) {
 return value.toLocaleString('ru-RU', { notation: 'scientific', maximumSignificantDigits: 3 });
}
  if (absolute < 0.01) {
 return value.toLocaleString('ru-RU', { maximumSignificantDigits: 3 });
}
  return value.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
};
