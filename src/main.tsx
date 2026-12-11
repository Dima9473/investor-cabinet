import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import AppWrapper from './app/AppWrapper.tsx';
import { SECURITY_MODE } from './lib/constants/env.ts';

import './index.css';
import './theme/tokens.css';
import './theme/dark.css';
import './theme/light.css';
import './app/styles/app.css';
import './app/styles/market.css';
import './features/auth/auth.css';

const root = createRoot(document.getElementById('root')!);

if (SECURITY_MODE === 'production' && window.location.protocol !== 'https:') {
  root.render(
    <main className="auth-shell">
      <section className="auth-panel" role="alert">
        <div className="auth-copy">
          <span>Соединение заблокировано</span>
          <h1>Требуется HTTPS</h1>
          <p>
            Кабинет не передаёт данные авторизации и финансовые данные по
            незащищённому соединению.
          </p>
        </div>
      </section>
    </main>,
  );
} else {
  root.render(
    <StrictMode>
      <AppWrapper />
    </StrictMode>,
  );
}
