// Gestión centralizada de instalación PWA — IBVN App
// Captura `beforeinstallprompt` desde el arranque para instalación en 1 clic
// y detecta si la app ya está instalada en iOS, Android y Escritorio.

const MANUAL_INSTALLED_KEY = 'pwa_user_marked_installed'

let deferredPrompt = null
let installedFlag = false
let manuallyHiddenFlag = false
let initialized = false
const listeners = new Set()

function notifyListeners() {
  const snapshot = getPwaState()
  listeners.forEach((listener) => listener(snapshot))
}

/**
 * Detecta si la app se está ejecutando en modo instalado (standalone / PWA).
 */
export function detectStandaloneMode() {
  if (typeof window === 'undefined') return false

  const displayModes = [
    '(display-mode: standalone)',
    '(display-mode: fullscreen)',
    '(display-mode: minimal-ui)',
    '(display-mode: window-controls-overlay)'
  ]

  const matchesDisplayMode =
    typeof window.matchMedia === 'function' &&
    displayModes.some((query) => window.matchMedia(query).matches)

  const iosStandalone = window.navigator?.standalone === true
  const androidTwa = typeof document !== 'undefined' && document.referrer.startsWith('android-app://')

  return matchesDisplayMode || iosStandalone || androidTwa
}

/**
 * Detecta el sistema operativo y navegador para simplificar las instrucciones si no hay prompt nativo.
 */
export function getInstallEnvironment() {
  if (typeof window === 'undefined') {
    return {
      isIOS: false,
      isAndroid: false,
      isDesktop: true,
      isSafari: false,
      isInAppBrowser: false
    }
  }

  const ua = window.navigator.userAgent || ''
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
  const isAndroid = /Android/i.test(ua)
  const isInAppBrowser = /WhatsApp|FBAN|FBAV|Instagram|Line|TikTok|Snapchat|LinkedInApp/i.test(ua)
  const isSafari =
    isIOS &&
    /Safari/i.test(ua) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua) &&
    !isInAppBrowser

  return {
    isIOS,
    isAndroid,
    isDesktop: !isIOS && !isAndroid,
    isSafari,
    isInAppBrowser
  }
}

/**
 * Inicializa los listeners PWA lo antes posible (en main.jsx) para no perder `beforeinstallprompt`.
 */
export function initPwaInstallListener() {
  if (typeof window === 'undefined' || initialized) return
  initialized = true

  installedFlag = detectStandaloneMode()
  manuallyHiddenFlag = localStorage.getItem(MANUAL_INSTALLED_KEY) === 'true'

  // Escuchar prompt nativo de instalación en 1 clic (Android Chrome/Edge, Escritorio Chrome/Edge)
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event
    // Si el navegador ofrece instalarla, significa que no está instalada (o fue desinstalada)
    if (manuallyHiddenFlag) {
      localStorage.removeItem(MANUAL_INSTALLED_KEY)
      manuallyHiddenFlag = false
    }
    notifyListeners()
  })

  // Ocultar botón inmediatamente al completarse la instalación
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    installedFlag = true
    localStorage.setItem(MANUAL_INSTALLED_KEY, 'true')
    manuallyHiddenFlag = true
    notifyListeners()
  })

  // Detectar cambio dinámico a modo standalone
  if (typeof window.matchMedia === 'function') {
    const standaloneMql = window.matchMedia('(display-mode: standalone)')
    const handleDisplayModeChange = (event) => {
      if (event.matches) {
        installedFlag = true
        deferredPrompt = null
        notifyListeners()
      }
    }
    if (typeof standaloneMql.addEventListener === 'function') {
      standaloneMql.addEventListener('change', handleDisplayModeChange)
    } else if (typeof standaloneMql.addListener === 'function') {
      standaloneMql.addListener(handleDisplayModeChange)
    }
  }

  // API opcional de navegadores Chromium para detectar PWA relacionada ya instalada
  if (typeof window.navigator?.getInstalledRelatedApps === 'function') {
    window.navigator
      .getInstalledRelatedApps()
      .then((apps) => {
        if (Array.isArray(apps) && apps.length > 0) {
          installedFlag = true
          deferredPrompt = null
          notifyListeners()
        }
      })
      .catch(() => {
        // Ignorar si el navegador restringe esta consulta
      })
  }
}

export function getPwaState() {
  const isStandalone = installedFlag || detectStandaloneMode()
  const isInstalled = isStandalone || manuallyHiddenFlag
  const canNativeInstall = Boolean(deferredPrompt) && !isStandalone

  return {
    isStandalone,
    isInstalled,
    canNativeInstall,
    shouldShowInstallButton: !isInstalled,
    env: getInstallEnvironment()
  }
}

export function subscribePwaState(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Lanza la instalación nativa en 1 clic si el navegador la soporta.
 * Retorna 'accepted', 'dismissed' o 'unavailable'.
 */
export async function triggerNativeInstall() {
  if (!deferredPrompt) return 'unavailable'

  const promptEvent = deferredPrompt
  deferredPrompt = null
  notifyListeners()

  await promptEvent.prompt()
  const { outcome } = await promptEvent.userChoice

  if (outcome === 'accepted') {
    installedFlag = true
    localStorage.setItem(MANUAL_INSTALLED_KEY, 'true')
    manuallyHiddenFlag = true
    notifyListeners()
    return 'accepted'
  }

  return 'dismissed'
}

/**
 * Permite al usuario ocultar el botón si abrió la app desde un navegador externo pero ya la tiene instalada.
 */
export function markAsInstalledManually() {
  if (typeof window === 'undefined') return
  localStorage.setItem(MANUAL_INSTALLED_KEY, 'true')
  manuallyHiddenFlag = true
  notifyListeners()
}
