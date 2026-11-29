import posthog from 'posthog-js'
import { hasAnalyticsConsent, saveAnalyticsConsent } from './privacy'

let posthogInitialized = false

function ensurePostHogInitialized() {
  if (posthogInitialized) return true
  const posthogKey = import.meta.env.VITE_POSTHOG_KEY
  const posthogHost = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com'

  if (!posthogKey) {
    return false
  }

  posthog.init(posthogKey, {
    api_host: posthogHost,
    // Privacidad por diseño (Ley N° 21.719): nunca grabar sesiones ni capturar datos sensibles por defecto
    disable_session_recording: true,
    autocapture: false,
    mask_all_text: true,
    mask_all_element_attributes: true,
    persistence: 'localStorage',
    opt_out_capturing_by_default: true
  })

  posthogInitialized = true
  return true
}

/**
 * Inicializa analíticas únicamente si el usuario otorgó consentimiento expreso (Ley N° 21.719).
 */
export const initAnalytics = () => {
  if (!hasAnalyticsConsent()) {
    return
  }

  if (ensurePostHogInitialized()) {
    posthog.opt_in_capturing()
  }
}

/**
 * Activa o revoca analíticas opcionales de manera inmediata.
 */
export const setAnalyticsConsent = (granted) => {
  saveAnalyticsConsent(granted)

  if (granted) {
    if (ensurePostHogInitialized()) {
      posthog.opt_in_capturing()
    }
  } else if (posthogInitialized || posthog.__loaded) {
    posthog.opt_out_capturing()
    posthog.reset()
  }
}

/**
 * Registra un evento personalizado en PostHog solo con consentimiento activo.
 */
export const trackEvent = (eventName, properties = {}) => {
  if (hasAnalyticsConsent() && posthog.__loaded) {
    posthog.capture(eventName, properties)
  }
}

/**
 * Identifica a un usuario en PostHog solo con consentimiento activo y sin datos sensibles.
 */
export const identifyUser = (userId, traits = {}) => {
  if (hasAnalyticsConsent() && posthog.__loaded) {
    posthog.identify(userId, traits)
  }
}

/**
 * Limpia la sesión del usuario al hacer logout.
 */
export const resetUser = () => {
  if (posthog.__loaded) {
    posthog.reset()
  }
}
