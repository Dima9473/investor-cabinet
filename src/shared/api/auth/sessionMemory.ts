export const CABINET_AUTH_EXPIRED_EVENT = 'cabinet-auth-expired';

export type CabinetAuthExpiredDetail = {
  generation: number;
};

const AUTH_CHANNEL_NAME = 'investor-cabinet-auth';
const AUTH_CLEARED_MESSAGE = 'session-cleared';
const AUTH_CHANGED_MESSAGE = 'session-changed';
const OAUTH_PENDING_KEY = 'investor-cabinet-oauth-pending';

let csrfToken: string | null = null;
let sessionGeneration = 0;
let authChannel: BroadcastChannel | null = null;
const authClearedSubscribers = new Set<() => void>();
const authChangedSubscribers = new Set<() => void>();

const getAuthChannel = () => {
  if (typeof BroadcastChannel === 'undefined') {
    return null;
  }

  if (!authChannel) {
    authChannel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    authChannel.addEventListener('message', (event: MessageEvent<unknown>) => {
      if (event.data === AUTH_CLEARED_MESSAGE) {
        authClearedSubscribers.forEach((subscriber) => subscriber());
      } else if (event.data === AUTH_CHANGED_MESSAGE) {
        authChangedSubscribers.forEach((subscriber) => subscriber());
      }
    });
  }

  return authChannel;
};

export const clearCsrfToken = () => {
  csrfToken = null;
  sessionGeneration += 1;
};

export const getCsrfSnapshot = () => ({
  generation: sessionGeneration,
  token: csrfToken,
});

export const getSessionGeneration = () => sessionGeneration;

export const setCsrfToken = (token: string) => {
  csrfToken = token;
  sessionGeneration += 1;
};

export const broadcastCabinetAuthExpired = (generation: number) => {
  if (generation !== sessionGeneration) {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<CabinetAuthExpiredDetail>(CABINET_AUTH_EXPIRED_EVENT, {
      detail: { generation },
    }),
  );
  getAuthChannel()?.postMessage(AUTH_CLEARED_MESSAGE);
};

export const broadcastCabinetAuthCleared = () => {
  getAuthChannel()?.postMessage(AUTH_CLEARED_MESSAGE);
};

export const broadcastCabinetAuthChanged = () => {
  getAuthChannel()?.postMessage(AUTH_CHANGED_MESSAGE);
};

export const markOAuthLoginPending = () => {
  try {
    window.sessionStorage.setItem(OAUTH_PENDING_KEY, '1');
  } catch {
    // OAuth remains functional when sessionStorage is unavailable.
  }
};

export const clearOAuthLoginPending = () => {
  try {
    window.sessionStorage.removeItem(OAUTH_PENDING_KEY);
  } catch {
    // There is no sensitive data in the marker, so cleanup is best-effort.
  }
};

export const consumeOAuthLoginPending = () => {
  try {
    const pending = window.sessionStorage.getItem(OAUTH_PENDING_KEY) === '1';
    window.sessionStorage.removeItem(OAUTH_PENDING_KEY);
    return pending;
  } catch {
    return false;
  }
};

const closeUnusedAuthChannel = () => {
  if (authClearedSubscribers.size === 0 && authChangedSubscribers.size === 0) {
    authChannel?.close();
    authChannel = null;
  }
};

export const subscribeCabinetAuthCleared = (subscriber: () => void) => {
  authClearedSubscribers.add(subscriber);
  getAuthChannel();

  return () => {
    authClearedSubscribers.delete(subscriber);
    closeUnusedAuthChannel();
  };
};

export const subscribeCabinetAuthChanged = (subscriber: () => void) => {
  authChangedSubscribers.add(subscriber);
  getAuthChannel();

  return () => {
    authChangedSubscribers.delete(subscriber);
    closeUnusedAuthChannel();
  };
};
