// Gobernanza y Protección de Datos Personales — Ley N° 21.719 (Chile)

export const PRIVACY_POLICY_VERSION = '2026-12-v1'
export const PRIVACY_LAW_LABEL = 'Ley N° 21.719 (Chile)'
export const ANALYTICS_CONSENT_KEY = 'ibvn_analytics_consent'
export const PRIVACY_CHANGE_EVENT = 'ibvn-privacy-change'

/**
 * Devuelve 'granted', 'denied' o null si el usuario aún no ha decidido.
 */
export function getStoredAnalyticsConsent() {
  if (typeof window === 'undefined') return null
  const value = localStorage.getItem(ANALYTICS_CONSENT_KEY)
  if (value === 'granted' || value === 'denied') return value
  return null
}

/**
 * Privacidad por defecto (Ley N° 21.719): analíticas desactivadas salvo consentimiento expreso.
 */
export function hasAnalyticsConsent() {
  return getStoredAnalyticsConsent() === 'granted'
}

/**
 * Guarda la decisión de consentimiento para analíticas opcionales y notifica a la app.
 */
export function saveAnalyticsConsent(granted) {
  if (typeof window === 'undefined') return
  const normalized = granted ? 'granted' : 'denied'
  localStorage.setItem(ANALYTICS_CONSENT_KEY, normalized)
  window.dispatchEvent(new CustomEvent(PRIVACY_CHANGE_EVENT, { detail: { analyticsConsent: Boolean(granted) } }))
}

/**
 * Enmascara parcialmente un teléfono (fono) para reducir exposición visual innecesaria.
 */
export function maskPhoneNumber(tel) {
  if (!tel) return ''
  const trimmed = String(tel).trim()
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length < 4) return '••••'
  const last4 = digits.slice(-4)
  return `•••• ${last4}`
}
