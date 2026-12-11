export const formatPositionAccounts = (
  accountIds: string[],
  accountNames: ReadonlyMap<string, string>,
) => accountIds
  .map((accountId) => accountNames.get(accountId) ?? 'Неизвестный счёт')
  .join(', ') || '—';
