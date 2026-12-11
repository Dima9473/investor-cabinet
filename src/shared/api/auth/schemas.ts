import { z } from 'zod';

const forbiddenOAuthCredentialKeys = new Set([
  'accesstoken',
  'clientsecret',
  'idtoken',
  'refreshtoken',
]);

const normalizeCredentialKey = (key: string) =>
  key.replace(/[^a-z0-9]/gi, '').toLowerCase();

export const containsForbiddenOAuthCredential = (value: unknown): boolean => {
  const pending = [value];

  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || typeof current !== 'object') {
      continue;
    }

    if (Array.isArray(current)) {
      pending.push(...current);
      continue;
    }

    for (const [key, nestedValue] of Object.entries(current)) {
      if (forbiddenOAuthCredentialKeys.has(normalizeCredentialKey(key))) {
        return true;
      }
      pending.push(nestedValue);
    }
  }

  return false;
};

export const authUserSchema = z.object({
  displayName: z.string().min(1),
  id: z.string().min(1),
  role: z.literal('investor'),
});

export const authSessionDataSchema = z.object({
  authenticated: z.literal(true),
  csrfToken: z.string().min(1),
  user: authUserSchema,
});

export const logoutDataSchema = z.object({
  authenticated: z.literal(false),
});

const yandexAuthorizationUrlSchema = z.string().url().refine((value) => {
  const url = new URL(value);
  const responseTypes = url.searchParams.getAll('response_type');
  const hasForbiddenParameter = Array.from(url.searchParams.keys()).some((key) =>
    forbiddenOAuthCredentialKeys.has(normalizeCredentialKey(key)),
  );

  return (
    url.origin === 'https://oauth.yandex.ru' &&
    url.pathname === '/authorize' &&
    !url.hash &&
    !hasForbiddenParameter &&
    responseTypes.length === 1 &&
    responseTypes[0] === 'code'
  );
});

export const yandexAuthStartDataSchema = z.discriminatedUnion('completionMode', [
  z.object({
    authorizationUrl: yandexAuthorizationUrlSchema,
    completionMode: z.literal('redirect'),
  }),
  z.object({
    authorizationUrl: yandexAuthorizationUrlSchema,
    completionMode: z.literal('manual-code'),
    flowId: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  }),
]);

export const authEnvelopeSchema = <T extends z.ZodTypeAny>(data: T) =>
  z.object({ data });
