import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Sentry from '@sentry/react'
import { initAnalytics } from './lib/analytics'
import { hasAnalyticsConsent } from './lib/privacy'
import './index.css'
import App from './App.jsx'

import { initPalette } from './lib/theme'
import { initPwaInstallListener } from './lib/pwa'

// Inicializar Sentry respetando privacidad por defecto (Ley N° 21.719):
// Sin grabación de sesiones ni envío de PII sin consentimiento explícito.
if (import.meta.env.VITE_SENTRY_DSN) {
  const analyticsAllowed = hasAnalyticsConsent()
  const integrations = [Sentry.browserTracingIntegration()]
  if (analyticsAllowed) {
    integrations.push(
      Sentry.replayIntegration({
        maskAllText: true,
        maskAllInputs: true,
        blockAllMedia: true
      })
    )
  }

  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    sendDefaultPii: false,
    integrations,
    tracesSampleRate: analyticsAllowed ? 0.5 : 0.1,
    replaysSessionSampleRate: analyticsAllowed && !import.meta.env.DEV ? 0.05 : 0,
    replaysOnErrorSampleRate: analyticsAllowed ? 0.5 : 0
  })
}

// Inicializar PostHog solo si existe consentimiento expreso
initAnalytics()

// Capturar evento beforeinstallprompt y estado standalone desde el arranque
initPwaInstallListener()

// Inicializar paleta de colores guardada antes de montar React para evitar parpadeos
initPalette()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
