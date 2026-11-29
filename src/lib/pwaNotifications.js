// Notificaciones PWA nativas (Web Notifications + Service Worker + Supabase Realtime)

const PWA_NOTIFY_ENABLED_KEY = 'ibvn_pwa_notifications_enabled'
const LAST_SEEN_NOTIF_KEY = 'ibvn_last_seen_notification_id'
export const PWA_NOTIFY_CHANGE_EVENT = 'ibvn-pwa-notify-change'

export function isPwaNotificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function getPwaNotificationPermission() {
  if (!isPwaNotificationsSupported()) return 'unsupported'
  return window.Notification.permission
}

export function isPwaNotificationsEnabled() {
  if (!isPwaNotificationsSupported()) return false
  return (
    window.Notification.permission === 'granted' &&
    localStorage.getItem(PWA_NOTIFY_ENABLED_KEY) === 'true'
  )
}

export async function showLocalPwaNotification({ title, body, url = '/deportes', tag }) {
  if (!isPwaNotificationsSupported() || window.Notification.permission !== 'granted') {
    return false
  }

  const options = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/favicon.png',
    tag: tag || `ibvn-notif-${Date.now()}`,
    renotify: true,
    data: { url }
  }

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, options)
        return true
      }
    }
  } catch (swErr) {
    console.warn('ServiceWorker showNotification fallback:', swErr.message)
  }

  try {
    const notification = new window.Notification(title, options)
    notification.onclick = () => {
      window.focus()
      if (url) window.location.assign(url)
      notification.close()
    }
    return true
  } catch (err) {
    console.warn('No se pudo mostrar notificación PWA:', err.message)
    return false
  }
}

export async function enablePwaNotifications() {
  if (!isPwaNotificationsSupported()) {
    return { ok: false, permission: 'unsupported', error: 'Tu navegador no soporta notificaciones PWA.' }
  }

  let permission = window.Notification.permission
  if (permission === 'default') {
    permission = await window.Notification.requestPermission()
  }

  if (permission !== 'granted') {
    localStorage.setItem(PWA_NOTIFY_ENABLED_KEY, 'false')
    window.dispatchEvent(new CustomEvent(PWA_NOTIFY_CHANGE_EVENT))
    return {
      ok: false,
      permission,
      error:
        permission === 'denied'
          ? 'Bloqueaste las notificaciones en tu navegador. Actívalas desde la configuración del sitio.'
          : 'No se otorgó permiso para mostrar notificaciones.'
    }
  }

  localStorage.setItem(PWA_NOTIFY_ENABLED_KEY, 'true')
  window.dispatchEvent(new CustomEvent(PWA_NOTIFY_CHANGE_EVENT))

  await showLocalPwaNotification({
    title: 'Notificaciones activadas · Vida Nueva App',
    body: 'Te avisaremos aquí cuando se publiquen nuevas actividades y comunicados.',
    url: '/deportes',
    tag: 'ibvn-pwa-enabled'
  })

  return { ok: true, permission: 'granted' }
}

export function disablePwaNotifications() {
  if (typeof window === 'undefined') return
  localStorage.setItem(PWA_NOTIFY_ENABLED_KEY, 'false')
  window.dispatchEvent(new CustomEvent(PWA_NOTIFY_CHANGE_EVENT))
}

export function markNotificationSeen(notificationId) {
  if (typeof window === 'undefined' || !notificationId) return
  localStorage.setItem(LAST_SEEN_NOTIF_KEY, String(notificationId))
}

export function getLastSeenNotificationId() {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(LAST_SEEN_NOTIF_KEY)
}

/**
 * Publica una notificación en `app_notifications` (para todos los usuarios con PWA Notify activo).
 */
export async function publishPwaActivityNotification({ activity, userId, supabase }) {
  const title = `Nueva actividad (${activity.sport_type || 'Actividad'}): ${activity.title}`
  const locationParts = [activity.localidad, activity.comuna].filter(Boolean).join(', ') || activity.place || ''
  const schedulePart = activity.horario || (activity.datetime ? new Date(activity.datetime).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' }) : '')
  const leaderPart = activity.lider_nombre ? ` · Líder: ${activity.lider_nombre}` : ''
  const body = [schedulePart, locationParts].filter(Boolean).join(' · ') + leaderPart

  const { data, error } = await supabase
    .from('app_notifications')
    .insert({
      type: 'actividad',
      category: activity.sport_type || 'Actividad',
      title,
      body: body || activity.description || 'Revisa los detalles e inscríbete en la app.',
      url: '/deportes',
      activity_id: activity.id || null,
      created_by: userId || null
    })
    .select('*')
    .maybeSingle()

  if (error) {
    console.warn('No se pudo registrar notificación PWA en app_notifications:', error.message)
    return { saved: false, error: error.message }
  }

  return { saved: true, notification: data }
}
