export type AuthUser = {
  displayName: string;
  id: string;
  role: 'investor';
};

export type AuthSessionData = {
  authenticated: true;
  csrfToken: string;
  user: AuthUser;
};

export type LogoutData = {
  authenticated: false;
};

export type YandexRedirectAuthStartData = {
  authorizationUrl: string;
  completionMode: 'redirect';
};

export type YandexManualCodeAuthStartData = {
  authorizationUrl: string;
  completionMode: 'manual-code';
  flowId: string;
};

export type YandexAuthStartData =
  | YandexManualCodeAuthStartData
  | YandexRedirectAuthStartData;

export type AuthEnvelope<T> = {
  data: T;
};

export type SessionResponse = AuthEnvelope<AuthSessionData>;

export type AuthErrorCode =
  | 'AUTH_REQUIRED'
  | 'AUTH_SESSION_EXPIRED'
  | string;
