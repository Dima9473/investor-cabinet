/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_APP_MODE?: string;
  readonly VITE_BASE_PATH?: string;
  readonly VITE_DEMO_MODE?: 'false' | 'true';
  readonly VITE_DEV_HTTPS?: 'false' | 'true';
  readonly VITE_DEV_PROXY_TARGET?: string;
  readonly VITE_SECURITY_MODE?: 'local' | 'production';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
