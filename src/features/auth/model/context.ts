import { createContext } from 'react';

import { AuthUser, YandexManualCodeAuthStartData } from 'shared/api/auth';

export type AuthStatus =
  | 'authenticated'
  | 'error'
  | 'loading'
  | 'unauthenticated';

export type AuthContextValue = {
  cancelYandexLogin: () => void;
  completeYandexLogin: (code: string) => Promise<void>;
  dismissLogoutError: () => void;
  isLoggingOut: boolean;
  logout: () => Promise<void>;
  logoutError: string | null;
  manualYandexLogin: YandexManualCodeAuthStartData | null;
  retrySession: () => void;
  sessionError: string | null;
  showLogin: () => void;
  startYandexLogin: () => Promise<void>;
  status: AuthStatus;
  user: AuthUser | null;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
