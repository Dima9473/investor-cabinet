export type SecurityMode = 'local' | 'production';

const securityMode = import.meta.env.VITE_SECURITY_MODE?.trim();
const apiUrl = import.meta.env.VITE_API_URL?.trim() ?? '';
const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';

const isSameOriginPath = (value: string) =>
  value.startsWith('/') &&
  !value.startsWith('//') &&
  !value.includes('\\') &&
  !value.includes('?') &&
  !value.includes('#');

if (securityMode !== 'local' && securityMode !== 'production') {
  throw new Error(
    'VITE_SECURITY_MODE must be explicitly set to local or production',
  );
}

if (securityMode === 'production') {
  if (demoMode) {
    throw new Error('Demo mode is forbidden when VITE_SECURITY_MODE=production');
  }

  if (!apiUrl || !isSameOriginPath(apiUrl)) {
    throw new Error(
      'Production VITE_API_URL must be a same-origin path',
    );
  }
}

if (securityMode === 'local' && !demoMode && (!apiUrl || !isSameOriginPath(apiUrl))) {
  throw new Error(
    'Local VITE_API_URL must be a same-origin path',
  );
}

export const APP_MODE = import.meta.env.VITE_APP_MODE;
export const API_URL = apiUrl;
export const DEMO_MODE = demoMode;
export const SECURITY_MODE: SecurityMode = securityMode;

