import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'
import mkcert from 'vite-plugin-mkcert'

const isSameOriginPath = (value: string) =>
  value.startsWith('/') &&
  !value.startsWith('//') &&
  !value.includes('\\') &&
  !value.includes('?') &&
  !value.includes('#')

const parseUrl = (value: string) => {
  try {
    return new URL(value)
  } catch {
    return undefined
  }
}

const validateDevProxyTarget = (value: string) => {
  const url = parseUrl(value)
  const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]'])

  if (
    !url ||
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    !loopbackHosts.has(url.hostname) ||
    Boolean(url.username) ||
    Boolean(url.password) ||
    url.pathname !== '/' ||
    Boolean(url.search) ||
    Boolean(url.hash)
  ) {
    throw new Error('VITE_DEV_PROXY_TARGET must be a loopback HTTP(S) origin')
  }

  return url.origin
}

const validateSecurityConfiguration = (env: Record<string, string>) => {
  const securityMode = env.VITE_SECURITY_MODE?.trim()
  const apiUrl = env.VITE_API_URL?.trim() ?? ''
  const demoMode = env.VITE_DEMO_MODE === 'true'

  if (securityMode !== 'local' && securityMode !== 'production') {
    throw new Error(
      'VITE_SECURITY_MODE must be explicitly set to local or production',
    )
  }

  if (securityMode === 'production') {
    if (demoMode) {
      throw new Error('Demo mode is forbidden in production security mode')
    }

    if (!apiUrl || !isSameOriginPath(apiUrl)) {
      throw new Error(
        'Production VITE_API_URL must be a same-origin path',
      )
    }

    return
  }

  if (demoMode) {
    return
  }

  if (!apiUrl || !isSameOriginPath(apiUrl)) {
    throw new Error(
      'Local VITE_API_URL must be a same-origin path',
    )
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  validateSecurityConfiguration(env)
  const useHttps = env.VITE_DEV_HTTPS === 'true'
  const apiUrl = env.VITE_API_URL?.trim() ?? ''
  const demoMode = env.VITE_DEMO_MODE === 'true'
  const securityMode = env.VITE_SECURITY_MODE?.trim()
  const useDevProxy = securityMode === 'local' && !demoMode && isSameOriginPath(apiUrl)
  const proxyTarget = useDevProxy
    ? validateDevProxyTarget(env.VITE_DEV_PROXY_TARGET?.trim() || 'http://127.0.0.1:3000')
    : undefined

  if (useHttps && securityMode === 'local' && !demoMode && !isSameOriginPath(apiUrl)) {
    throw new Error('HTTPS development requires a same-origin VITE_API_URL path')
  }

  const apiPrefix = apiUrl.replace(/\/$/, '')

  return {
    base: env.VITE_BASE_PATH || '/',
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            validation: ['zod'],
          },
        },
      },
    },
    plugins: [
      react(),
      tsconfigPaths(),
      ...(useHttps ? [mkcert()] : []),
    ],
    server: {
      https: useHttps ? {} : undefined,
      port: 9001,
      proxy: proxyTarget
        ? {
            [apiPrefix]: {
              changeOrigin: false,
              rewrite: (path) => path.slice(apiPrefix.length) || '/',
              target: proxyTarget,
            },
          }
        : undefined,
    },
  }
})
