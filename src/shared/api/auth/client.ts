import { API_URL } from 'lib/constants/env';

import {
  authEnvelopeSchema,
  authSessionDataSchema,
  containsForbiddenOAuthCredential,
  logoutDataSchema,
  yandexAuthStartDataSchema,
} from './schemas';
import { getCsrfSnapshot } from './sessionMemory';

import {
  AuthEnvelope,
  AuthErrorCode,
  LogoutData,
  SessionResponse,
  YandexAuthStartData,
} from './types';

export class AuthApiError extends Error {
  code?: AuthErrorCode;
  status?: number;

  constructor(message: string, status?: number, code?: AuthErrorCode) {
    super(message);
    this.name = 'AuthApiError';
    this.code = code;
    this.status = status;
  }
}

const normalizeBaseUrl = (url: string) => url.replace(/\/$/, '');
const MAX_VERIFICATION_CODE_LENGTH = 2_048;
const VERIFICATION_CODE_PATTERN = /^[\x20-\x7E]+$/;

const buildUrl = (path: string) => {
  if (!API_URL) {
    throw new AuthApiError('Адрес сервиса данных не настроен');
  }

  return `${normalizeBaseUrl(API_URL)}/${path}`;
};

const readError = async (response: Response) => {
  let code: AuthErrorCode | undefined;
  let message = `Сервис авторизации ответил с кодом ${response.status}`;

  try {
    const payload = (await response.json()) as unknown;
    if (containsForbiddenOAuthCredential(payload)) {
      return new AuthApiError(message, response.status);
    }

    const errorPayload = payload as {
      error?: { code?: unknown; message?: unknown };
    };
    if (typeof errorPayload.error?.code === 'string') {
      code = errorPayload.error.code;
    }
    if (typeof errorPayload.error?.message === 'string') {
      message = errorPayload.error.message;
    }
  } catch {
    // A status-based message is safer than exposing a non-JSON response body.
  }

  return new AuthApiError(message, response.status, code);
};

const request = async (
  path: string,
  init: RequestInit,
): Promise<unknown> => {
  const response = await fetch(buildUrl(path), {
    ...init,
    cache: 'no-store',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...init.headers,
    },
  });

  if (!response.ok) {
    throw await readError(response);
  }

  const payload = (await response.json()) as unknown;
  if (containsForbiddenOAuthCredential(payload)) {
    throw new AuthApiError('Сервис авторизации вернул недопустимые данные');
  }

  return payload;
};

const normalizeVerificationCode = (code: string) => {
  const normalizedCode = code.trim();
  if (
    normalizedCode.length === 0
    || normalizedCode.length > MAX_VERIFICATION_CODE_LENGTH
    || !VERIFICATION_CODE_PATTERN.test(normalizedCode)
  ) {
    throw new AuthApiError('Код подтверждения имеет неверный формат', 400, 'INVALID_REQUEST');
  }

  return normalizedCode;
};

const parseSession = (value: unknown): SessionResponse => {
  const result = authEnvelopeSchema(authSessionDataSchema).safeParse(value);
  if (!result.success) {
    throw new AuthApiError('Сервис авторизации вернул некорректные данные');
  }

  return result.data;
};

export const authApi = {
  async completeYandexLogin(
    flowId: string,
    code: string,
  ): Promise<SessionResponse> {
    const normalizedCode = normalizeVerificationCode(code);
    const response = await request('auth/yandex/complete', {
      body: JSON.stringify({ code: normalizedCode, flowId }),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    });
    return parseSession(response);
  },

  async startYandexLogin(
    returnTo: string,
  ): Promise<AuthEnvelope<YandexAuthStartData>> {
    const response = await request('auth/yandex/start', {
      body: JSON.stringify({ returnTo }),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    });
    const result = authEnvelopeSchema(yandexAuthStartDataSchema).safeParse(response);
    if (!result.success) {
      throw new AuthApiError('Сервис авторизации вернул некорректный адрес');
    }

    return result.data;
  },

  async logout(): Promise<AuthEnvelope<LogoutData>> {
    const { token } = getCsrfSnapshot();
    if (!token) {
      throw new AuthApiError('Защитный токен сессии недоступен', 401, 'AUTH_REQUIRED');
    }

    const response = await request('auth/logout', {
      body: JSON.stringify({}),
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': token,
      },
      method: 'POST',
    });
    const result = authEnvelopeSchema(logoutDataSchema).safeParse(response);
    if (!result.success) {
      throw new AuthApiError('Сервис не подтвердил выход');
    }

    return result.data;
  },

  async session(): Promise<SessionResponse> {
    const response = await request('auth/session', { method: 'GET' });
    return parseSession(response);
  },
};
