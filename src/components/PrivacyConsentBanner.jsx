import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, Cookie } from 'lucide-react'
import { getStoredAnalyticsConsent, PRIVACY_CHANGE_EVENT } from '../lib/privacy'
import { setAnalyticsConsent } from '../lib/analytics'
import { useAuth } from '../context/AuthContext'

export default function PrivacyConsentBanner() {
  const [visible, setVisible] = useState(() => getStoredAnalyticsConsent() === null)
  const { user, updateProfile } = useAuth()

  useEffect(() => {
    const handlePrivacyChange = () => {
      setVisible(getStoredAnalyticsConsent() === null)
    }
    window.addEventListener(PRIVACY_CHANGE_EVENT, handlePrivacyChange)
    return () => window.removeEventListener(PRIVACY_CHANGE_EVENT, handlePrivacyChange)
  }, [])

  const handleDecision = async (accepted) => {
    setAnalyticsConsent(accepted)
    setVisible(false)

    if (user && updateProfile) {
      try {
        await updateProfile({
          analytics_consent: accepted,
          analytics_consent_date: new Date().toISOString()
        })
      } catch {
        // No bloquear al usuario si la migración SQL de columnas aún no se aplicó
      }
    }
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label="Preferencias de privacidad y cookies"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-lg z-40 print:hidden animate-fade-in"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600/10 border border-indigo-500/25 flex items-center justify-center text-indigo-500 shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1 text-xs">
            <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>Tu privacidad bajo la Ley N° 21.719 (Chile)</span>
            </p>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Usamos almacenamiento esencial para mantener tu sesión y paleta de colores. Las analíticas de uso están{' '}
              <strong>desactivadas por defecto</strong> y solo se activan si las autorizas.{' '}
              <Link to="/privacidad" className="text-indigo-500 hover:underline font-semibold">
                Leer Política de Privacidad
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            onClick={() => handleDecision(false)}
            className="flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:opacity-90 transition-all"
          >
            Solo esenciales
          </button>
          <button
            type="button"
            onClick={() => handleDecision(true)}
            className="flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-all flex items-center justify-center gap-1.5"
          >
            <Cookie className="w-3.5 h-3.5" />
            <span>Aceptar analíticas</span>
          </button>
        </div>
      </div>
    </div>
  )
}
