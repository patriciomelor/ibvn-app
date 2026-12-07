import { useEffect, useState } from 'react'
import { Bell, BellRing, MessageSquare, CheckCircle, Smartphone, ShieldCheck, Calendar, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import {
  isPwaNotificationsSupported,
  isPwaNotificationsEnabled,
  getPwaNotificationPermission,
  enablePwaNotifications,
  disablePwaNotifications,
  PWA_NOTIFY_CHANGE_EVENT
} from '../lib/pwaNotifications'

export default function Notificaciones() {
  const { profile } = useAuth()
  const isOptedIn = profile?.whatsapp_optin === true
  const formattedOptinDate = profile?.whatsapp_optin_date
    ? new Date(profile.whatsapp_optin_date).toLocaleDateString('es-CL', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : null

  const [pwaEnabled, setPwaEnabled] = useState(() => isPwaNotificationsEnabled())
  const [pwaFeedback, setPwaFeedback] = useState('')
  const [pwaError, setPwaError] = useState('')
  const [recentAlerts, setRecentAlerts] = useState([])
  const pwaSupported = isPwaNotificationsSupported()
  const pwaPermission = getPwaNotificationPermission()

  useEffect(() => {
    const syncPwaNotify = () => setPwaEnabled(isPwaNotificationsEnabled())
    window.addEventListener(PWA_NOTIFY_CHANGE_EVENT, syncPwaNotify)
    return () => window.removeEventListener(PWA_NOTIFY_CHANGE_EVENT, syncPwaNotify)
  }, [])

  useEffect(() => {
    let active = true
    const fetchRecentAlerts = async () => {
      try {
        const { data, error } = await supabase
          .from('app_notifications')
          .select('id, type, category, title, body, url, created_at')
          .order('created_at', { ascending: false })
          .limit(10)
        if (!error && active) {
          setRecentAlerts(data || [])
        }
      } catch {
        // Ignorar si migración mvp17 aún no fue ejecutada
      }
    }
    fetchRecentAlerts()
    return () => {
      active = false
    }
  }, [])

  const handleTogglePwaNotifications = async () => {
    setPwaFeedback('')
    setPwaError('')

    if (pwaEnabled) {
      disablePwaNotifications()
      setPwaEnabled(false)
      setPwaFeedback('Notificaciones PWA desactivadas en este dispositivo.')
      return
    }

    const result = await enablePwaNotifications()
    if (result.ok) {
      setPwaEnabled(true)
      setPwaFeedback('¡Notificaciones PWA activadas! Recibirás avisos de nuevas actividades aquí.')
    } else {
      setPwaEnabled(false)
      setPwaError(result.error || 'No se pudieron activar las notificaciones PWA.')
    }
  }

  return (
    <div className="space-y-8">
      {/* Cabecera */}
      <div>
        <h2 className="text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
          <Bell className="w-8 h-8 text-indigo-500" />
          <span>Notificaciones</span>
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          Elige cómo recibir avisos de nuevas actividades, devocionales y comunicados: por WhatsApp (Kapso) o notificación PWA.
        </p>
      </div>

      {/* Canales de Notificación */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Canal 1: Notificaciones PWA */}
        <div className="glass rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500">
                <BellRing className="w-6 h-6" />
              </div>
              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider ${
                  pwaEnabled
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {pwaEnabled ? 'Activo en este equipo' : 'Inactivo'}
              </span>
            </div>

            <div>
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                Notificaciones PWA (En el dispositivo)
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed mt-1">
                Recibe alertas directas en tu celular o computador cuando se publiquen nuevas actividades de Ministerio, Deportes, Recreativo, Servicio o Evangelismo.
              </p>
            </div>

            {pwaFeedback && (
              <div className="glass-emerald p-3 rounded-xl text-emerald-700 dark:text-emerald-300 text-xs">
                {pwaFeedback}
              </div>
            )}
            {pwaError && (
              <div className="glass-rose p-3 rounded-xl text-rose-700 dark:text-rose-300 text-xs">
                {pwaError}
              </div>
            )}

            {!pwaSupported && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Tu navegador actual no soporta notificaciones PWA. En iPhone/iPad primero instala la app en tu pantalla de inicio.
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={!pwaSupported || pwaPermission === 'denied'}
            onClick={handleTogglePwaNotifications}
            className={`w-full flex items-center justify-center gap-2 text-xs font-semibold py-3 px-4 rounded-xl transition-all disabled:opacity-50 ${
              pwaEnabled
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:opacity-90'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-950/30'
            }`}
          >
            <BellRing className="w-4 h-4" />
            <span>
              {pwaEnabled
                ? 'Desactivar Notificaciones PWA'
                : pwaPermission === 'denied'
                  ? 'Bloqueado en el navegador'
                  : 'Activar Notificaciones PWA'}
            </span>
          </button>
        </div>

        {/* Canal 2: WhatsApp (Kapso) */}
        <div className="glass rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
                <MessageSquare className="w-6 h-6" />
              </div>
              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider shrink-0 ${
                  isOptedIn
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {isOptedIn ? 'Activo' : 'Inactivo'}
              </span>
            </div>

            <div>
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                Notificaciones por WhatsApp (Kapso)
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed mt-1">
                Los comunicados, devocionales y convocatorias de actividades llegan a tu número de WhatsApp solo si otorgaste consentimiento expreso.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center space-x-3">
              <Smartphone className="w-5 h-5 text-indigo-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {profile?.tel ? `Teléfono (Fono): ${profile.tel}` : 'Sin teléfono registrado'}
                </p>
                <p className="text-[10px] text-slate-500">
                  {isOptedIn ? 'Autorización WhatsApp: Activa' : 'Autorización WhatsApp: Inactiva'}
                  {formattedOptinDate ? ` · Actualizado el ${formattedOptinDate}` : ''}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-indigo-600/5 border border-indigo-500/20 flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-300">
              <ShieldCheck className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Ley N° 21.719:</strong> tu autorización es opcional y revocable en cualquier momento.{' '}
                <Link to="/privacidad" className="text-indigo-500 hover:underline font-semibold">
                  Política de Privacidad
                </Link>
              </p>
            </div>
          </div>

          <Link
            to="/profile#privacidad"
            className="w-full inline-flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-3 px-4 rounded-xl transition-all active:scale-95 shadow-md shadow-indigo-950/30"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Configurar WhatsApp y Permisos en mi Perfil</span>
          </Link>
        </div>
      </div>

      {/* Historial de Avisos Recientes */}
      <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-500" />
            <span>Avisos Recientes de Actividades</span>
          </h3>
          <Link to="/actividades" className="text-xs font-semibold text-indigo-500 hover:underline inline-flex items-center gap-1">
            <span>Ver Actividades</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentAlerts.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 italic py-4 text-center">
            Aún no hay avisos recientes registrados. Cuando se publiquen nuevas actividades aparecerán aquí.
          </p>
        ) : (
          <div className="space-y-3">
            {recentAlerts.map((item) => (
              <Link
                key={item.id}
                to={item.url || '/actividades'}
                className="block p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/40 transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-600/10 text-indigo-500 border border-indigo-500/20">
                    {item.category || item.type || 'Aviso'}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {new Date(item.created_at).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{item.body}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
