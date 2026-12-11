import { useTheme } from 'lib/useTheme';
import {
  ChangeEvent,
  FormEvent,
  PropsWithChildren,
  useEffect,
  useRef,
  useState,
} from 'react';

import { AuthApiError } from 'shared/api/auth';
import { Icon } from 'shared/ui/Icon';
import { useAuth } from '../model/useAuth';

const LOGIN_ERROR = 'Не удалось начать вход через Яндекс. Повторите позже.';
const COMPLETE_ERROR = 'Не удалось завершить вход через Яндекс. Начните вход заново.';
const INVALID_CODE_ERROR = 'Вставьте код подтверждения со страницы Яндекса.';
const MAX_VERIFICATION_CODE_LENGTH = 2_048;
const VERIFICATION_CODE_PATTERN = /^[\x20-\x7E]+$/;

const normalizeVerificationCode = (value: string) => value.trim();
const isValidVerificationCode = (value: string) => {
  const normalizedValue = normalizeVerificationCode(value);

  return normalizedValue.length > 0
    && normalizedValue.length <= MAX_VERIFICATION_CODE_LENGTH
    && VERIFICATION_CODE_PATTERN.test(normalizedValue);
};

const authErrorMessages: Record<string, string> = {
  access_denied: 'У этого аккаунта Яндекса нет доступа к кабинету.',
  cancelled: 'Вход через Яндекс отменён.',
  invalid_callback: 'Сессия входа недействительна или истекла. Начните вход заново.',
  provider_unavailable: 'Яндекс ID временно недоступен. Повторите позже.',
};

const getAuthError = () => {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('auth_error');
  if (!code) {
    return null;
  }
  return authErrorMessages[code] ?? 'Не удалось завершить вход через Яндекс.';
};

const clearAuthErrorFromLocation = () => {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('auth_error')) {
    return;
  }

  url.searchParams.delete('auth_error');
  window.history.replaceState(
    window.history.state,
    '',
    `${url.pathname}${url.search}${url.hash}`,
  );
};

const manualLoginErrorMessages: Record<string, string> = {
  ACCESS_DENIED: 'У этого аккаунта Яндекса нет доступа. Начните вход заново с разрешённым аккаунтом.',
  AUTH_ACCESS_DENIED: 'У этого аккаунта Яндекса нет доступа. Начните вход заново с разрешённым аккаунтом.',
  AUTH_PROVIDER_UNAVAILABLE: 'Яндекс ID временно недоступен. Начните вход заново позже.',
  INVALID_REQUEST: 'Код или сессия входа недействительны. Начните вход заново.',
  OAUTH_CODE_INVALID: 'Код не подошёл, уже использован или истёк. Начните вход заново и введите новый код в течение 10 минут.',
  OAUTH_FLOW_INVALID: 'Код или сессия входа недействительны. Начните вход заново.',
  PROVIDER_UNAVAILABLE: 'Яндекс ID временно недоступен. Начните вход заново позже.',
  RATE_LIMITED: 'Слишком много попыток. Подождите и начните вход заново.',
};

const getManualLoginError = (error: unknown) => {
  if (error instanceof AuthApiError && error.code) {
    return manualLoginErrorMessages[error.code] ?? COMPLETE_ERROR;
  }

  return COMPLETE_ERROR;
};

const ThemeButton = () => {
  const { changeTheme, theme } = useTheme();

  return (
    <button
      aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
      aria-pressed={theme === 'dark'}
      className="icon-button auth-theme-button"
      onClick={changeTheme}
      type="button"
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  );
};

const AuthShell = ({ children }: PropsWithChildren) => (
  <main className="auth-shell">
    <ThemeButton />
    <section className="auth-panel">
      <div className="auth-brand" aria-hidden="true">
        L
      </div>
      {children}
    </section>
    <p className="auth-privacy-note">
      Токены T‑Банка и Яндекс OAuth не передаются в браузер.
    </p>
  </main>
);

const LoginStartScreen = () => {
  const { startYandexLogin } = useAuth();
  const [error, setError] = useState<string | null>(getAuthError);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(clearAuthErrorFromLocation, []);

  const handleLogin = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      await startYandexLogin();
    } catch {
      setError(LOGIN_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="auth-copy">
        <span>Защищённый доступ</span>
        <h1>Кабинет инвестора</h1>
        <p>Войдите, чтобы посмотреть счета, портфель и операции.</p>
      </div>
      <div
        aria-busy={isSubmitting}
        className="auth-form"
      >
        {error && (
          <p className="auth-message auth-message--error" role="alert">
            {error}
          </p>
        )}
        <button
          autoFocus
          className="button auth-submit auth-yandex-button"
          disabled={isSubmitting}
          onClick={handleLogin}
          type="button"
        >
          <span aria-hidden="true" className="auth-yandex-mark">Я</span>
          {isSubmitting ? 'Переходим в Яндекс…' : 'Войти через Яндекс ID'}
        </button>
        <p className="auth-consent-note">
          Яндекс подтвердит аккаунт, а доступ к данным кабинета проверит сервер.
        </p>
      </div>
    </AuthShell>
  );
};

const ManualCodeScreen = () => {
  const {
    cancelYandexLogin,
    completeYandexLogin,
    manualYandexLogin,
    startYandexLogin,
  } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mustRestart, setMustRestart] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    'complete' | 'restart' | null
  >(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [manualYandexLogin?.flowId]);

  if (!manualYandexLogin) {
    return null;
  }

  const handleCodeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextCode = event.target.value;
    if (nextCode.length <= MAX_VERIFICATION_CODE_LENGTH) {
      setCode(nextCode);
      setError(null);
    }
  };

  const handleComplete = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const verificationCode = normalizeVerificationCode(code);
    if (!isValidVerificationCode(verificationCode)) {
      setError(INVALID_CODE_ERROR);
      return;
    }

    setCode('');
    setPendingAction('complete');
    setError(null);
    try {
      await completeYandexLogin(verificationCode);
    } catch (completeError: unknown) {
      setMustRestart(true);
      setError(getManualLoginError(completeError));
    } finally {
      setPendingAction(null);
    }
  };

  const handleRestart = async () => {
    setPendingAction('restart');
    setError(null);
    try {
      await startYandexLogin();
      setCode('');
      setMustRestart(false);
    } catch {
      setError(LOGIN_ERROR);
    } finally {
      setPendingAction(null);
    }
  };

  const isBusy = pendingAction !== null;
  const isCodeValid = isValidVerificationCode(code);

  return (
    <AuthShell>
      <div className="auth-copy">
        <span>Вход через Яндекс ID</span>
        <h1 ref={headingRef} tabIndex={-1}>Подтвердите вход кодом</h1>
        <p>
          Откройте Яндекс в новой вкладке, разрешите доступ и вернитесь сюда
          с показанным кодом подтверждения.
        </p>
      </div>
      <div aria-busy={isBusy} className="auth-manual-flow">
        <div className="auth-manual-step">
          <span className="auth-step-number" aria-hidden="true">1</span>
          <div>
            <strong>Получите код в Яндексе</strong>
            <p>Не вводите сюда OAuth-токен или секрет приложения.</p>
          </div>
        </div>
        <a
          className="button auth-yandex-open"
          href={manualYandexLogin.authorizationUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          <span aria-hidden="true" className="auth-yandex-mark">Я</span>
          Открыть Яндекс в новой вкладке
        </a>
        <form className="auth-form" onSubmit={handleComplete}>
          <div className="auth-manual-step">
            <span className="auth-step-number" aria-hidden="true">2</span>
            <div>
              <label htmlFor="yandex-verification-code">Введите код</label>
              <p id="yandex-verification-code-hint">Скопируйте код полностью со страницы Яндекса</p>
            </div>
          </div>
          <input
            aria-describedby="yandex-verification-code-hint"
            aria-invalid={Boolean(error)}
            autoCapitalize="none"
            autoComplete="one-time-code"
            className="auth-code-input"
            disabled={isBusy || mustRestart}
            id="yandex-verification-code"
            maxLength={MAX_VERIFICATION_CODE_LENGTH}
            onChange={handleCodeChange}
            placeholder="Код подтверждения"
            spellCheck={false}
            type="text"
            value={code}
          />
          {error && (
            <p className="auth-message auth-message--error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button auth-submit"
            disabled={isBusy || mustRestart || !isCodeValid}
            type="submit"
          >
            {pendingAction === 'complete' ? 'Проверяем код…' : 'Завершить вход'}
          </button>
        </form>
        <div className="auth-secondary-actions">
          <button
            className="button button--secondary"
            disabled={isBusy}
            onClick={handleRestart}
            type="button"
          >
            {pendingAction === 'restart' ? 'Создаём новый вход…' : 'Начать заново'}
          </button>
          <button
            className="auth-cancel-button"
            disabled={isBusy}
            onClick={cancelYandexLogin}
            type="button"
          >
            Отмена
          </button>
        </div>
      </div>
    </AuthShell>
  );
};

const LoginScreen = () => {
  const { manualYandexLogin } = useAuth();

  if (manualYandexLogin) {
    return <ManualCodeScreen />;
  }

  return <LoginStartScreen />;
};

const SessionLoadingScreen = () => (
  <AuthShell>
    <div aria-live="polite" className="auth-state" role="status">
      <span className="auth-spinner" />
      <h1>Проверяем сессию</h1>
      <p>Это займёт несколько секунд.</p>
    </div>
  </AuthShell>
);

const SessionErrorScreen = () => {
  const { retrySession, sessionError, showLogin } = useAuth();

  return (
    <AuthShell>
      <div className="auth-state">
        <span className="auth-state__icon">
          <Icon name="shield" size={26} />
        </span>
        <h1>Сессию не удалось проверить</h1>
        <p className="auth-message auth-message--error" role="alert">
          {sessionError}
        </p>
        <div className="auth-actions">
          <button className="button auth-submit" onClick={retrySession} type="button">
            Повторить
          </button>
          <button className="button button--secondary" onClick={showLogin} type="button">
            Перейти ко входу
          </button>
        </div>
      </div>
    </AuthShell>
  );
};

export const AuthGate = ({ children }: PropsWithChildren) => {
  const { status } = useAuth();

  if (status === 'loading') {
    return <SessionLoadingScreen />;
  }
  if (status === 'error') {
    return <SessionErrorScreen />;
  }
  if (status === 'unauthenticated') {
    return <LoginScreen />;
  }

  return children;
};
