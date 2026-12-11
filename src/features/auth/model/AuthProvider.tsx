import { queryClient } from 'app/providers/queryClient';
import { DEMO_MODE } from 'lib/constants/env';
import {
  PropsWithChildren,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  authApi,
  AuthApiError,
  AuthUser,
  broadcastCabinetAuthChanged,
  broadcastCabinetAuthCleared,
  CABINET_AUTH_EXPIRED_EVENT,
  CabinetAuthExpiredDetail,
  clearCsrfToken,
  clearOAuthLoginPending,
  consumeOAuthLoginPending,
  getSessionGeneration,
  markOAuthLoginPending,
  setCsrfToken,
  subscribeCabinetAuthChanged,
  subscribeCabinetAuthCleared,
  YandexManualCodeAuthStartData,
} from 'shared/api/auth';
import { AuthContext, AuthStatus } from './context';

const DEMO_USER: AuthUser = {
  displayName: 'Демо-инвестор',
  id: 'demo-investor',
  role: 'investor',
};

const SESSION_ERROR = 'Не удалось проверить сессию. Проверьте сеть и повторите.';
const LOGOUT_ERROR = 'Не удалось завершить сессию. Вы остались в кабинете; повторите выход.';

const isMissingSession = (error: unknown) =>
  error instanceof AuthApiError &&
  (error.code === 'AUTH_REQUIRED' || error.code === 'AUTH_SESSION_EXPIRED');

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const [status, setStatus] = useState<AuthStatus>(
    DEMO_MODE ? 'authenticated' : 'loading',
  );
  const [user, setUser] = useState<AuthUser | null>(
    DEMO_MODE ? DEMO_USER : null,
  );
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [manualYandexLogin, setManualYandexLogin] =
    useState<YandexManualCodeAuthStartData | null>(null);
  const transitionId = useRef(0);

  const clearLocalSession = useCallback((nextStatus: AuthStatus) => {
    transitionId.current += 1;
    clearCsrfToken();
    queryClient.clear();
    setManualYandexLogin(null);
    setUser(null);
    setStatus(nextStatus);
    setLogoutError(null);
  }, []);

  const restoreSession = useCallback(() => {
    if (DEMO_MODE) {
      return;
    }

    const requestId = transitionId.current + 1;
    transitionId.current = requestId;
    setStatus('loading');
    setSessionError(null);

    void authApi
      .session()
      .then(({ data }) => {
        if (transitionId.current !== requestId) {
          return;
        }

        queryClient.clear();
        setCsrfToken(data.csrfToken);
        setUser(data.user);
        setStatus('authenticated');
        if (consumeOAuthLoginPending()) {
          broadcastCabinetAuthChanged();
        }
      })
      .catch((error: unknown) => {
        if (transitionId.current !== requestId) {
          return;
        }

        if (isMissingSession(error)) {
          clearOAuthLoginPending();
          clearLocalSession('unauthenticated');
          broadcastCabinetAuthCleared();
          return;
        }

        clearCsrfToken();
        queryClient.clear();
        setUser(null);
        setSessionError(SESSION_ERROR);
        setStatus('error');
      });
  }, [clearLocalSession]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    if (DEMO_MODE) {
      return undefined;
    }

    const handleExpiredSession = (event: Event) => {
      const { detail } = event as CustomEvent<CabinetAuthExpiredDetail>;
      if (detail.generation !== getSessionGeneration()) {
        return;
      }

      setSessionError(null);
      clearLocalSession('unauthenticated');
    };

    window.addEventListener(CABINET_AUTH_EXPIRED_EVENT, handleExpiredSession);
    return () => {
      window.removeEventListener(
        CABINET_AUTH_EXPIRED_EVENT,
        handleExpiredSession,
      );
    };
  }, [clearLocalSession]);

  useEffect(() => {
    if (DEMO_MODE) {
      return undefined;
    }

    return subscribeCabinetAuthChanged(restoreSession);
  }, [restoreSession]);

  useEffect(() => {
    if (DEMO_MODE) {
      return undefined;
    }

    return subscribeCabinetAuthCleared(() => {
      setSessionError(null);
      clearLocalSession('unauthenticated');
    });
  }, [clearLocalSession]);

  const startYandexLogin = useCallback(async () => {
    const returnTo = `${window.location.pathname}${window.location.search}`;
    const requestId = transitionId.current + 1;
    transitionId.current = requestId;

    try {
      const { data } = await authApi.startYandexLogin(returnTo);
      if (transitionId.current !== requestId) {
        return;
      }

      if (data.completionMode === 'manual-code') {
        setManualYandexLogin(data);
        return;
      }

      markOAuthLoginPending();
      window.location.assign(data.authorizationUrl);
    } catch (error: unknown) {
      clearOAuthLoginPending();
      throw error;
    }
  }, []);

  const completeYandexLogin = useCallback(async (code: string) => {
    if (!manualYandexLogin) {
      throw new AuthApiError('Сессия входа через Яндекс не найдена');
    }

    const requestId = transitionId.current + 1;
    transitionId.current = requestId;
    const { data } = await authApi.completeYandexLogin(
      manualYandexLogin.flowId,
      code,
    );

    if (transitionId.current !== requestId) {
      return;
    }

    queryClient.clear();
    setCsrfToken(data.csrfToken);
    setManualYandexLogin(null);
    setSessionError(null);
    setLogoutError(null);
    setUser(data.user);
    setStatus('authenticated');
    broadcastCabinetAuthChanged();
  }, [manualYandexLogin]);

  const cancelYandexLogin = useCallback(() => {
    transitionId.current += 1;
    setManualYandexLogin(null);
  }, []);

  const logout = useCallback(async () => {
    if (DEMO_MODE) {
      return;
    }

    setIsLoggingOut(true);
    setLogoutError(null);
    try {
      await authApi.logout();
      clearLocalSession('unauthenticated');
      broadcastCabinetAuthCleared();
    } catch (error: unknown) {
      if (isMissingSession(error)) {
        clearLocalSession('unauthenticated');
        broadcastCabinetAuthCleared();
        return;
      }

      setLogoutError(LOGOUT_ERROR);
      throw new Error(LOGOUT_ERROR);
    } finally {
      setIsLoggingOut(false);
    }
  }, [clearLocalSession]);

  const showLogin = useCallback(() => {
    clearOAuthLoginPending();
    setSessionError(null);
    clearLocalSession('unauthenticated');
  }, [clearLocalSession]);

  const dismissLogoutError = useCallback(() => setLogoutError(null), []);

  return (
    <AuthContext.Provider
      value={{
        cancelYandexLogin,
        completeYandexLogin,
        dismissLogoutError,
        isLoggingOut,
        logout,
        logoutError,
        manualYandexLogin,
        retrySession: restoreSession,
        sessionError,
        showLogin,
        startYandexLogin,
        status,
        user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
