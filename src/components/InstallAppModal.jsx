import { useState } from 'react'
import { Download, X, Share, PlusSquare, MoreVertical, Copy, Check, CheckCircle, ExternalLink } from 'lucide-react'

export default function InstallAppModal({ open, onClose, onMarkInstalled, churchName, env }) {
  const [copied, setCopied] = useState(false)

  if (!open) return null

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // Fallback silencioso si el navegador bloquea portapapeles
    }
  }

  const appName = churchName || 'Vida Nueva'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in print:hidden">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl relative space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all"
          title="Cerrar"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 pr-6">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-500 shrink-0">
            <Download className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
              Instalar {appName} App
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Agrégala a tu pantalla de inicio en menos de 10 segundos.
            </p>
          </div>
        </div>

        {/* Caso 1: Navegador interno (WhatsApp, Instagram, Facebook, etc.) */}
        {env.isInAppBrowser && (
          <div className="p-4 bg-amber-500/10 rounded-2xl border border-amber-500/30 space-y-3">
            <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
              <ExternalLink className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Abre primero en {env.isIOS ? 'Safari' : 'Google Chrome'}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Estás viendo la app dentro de un navegador interno (como WhatsApp o Instagram), que bloquea la instalación directa.
              Abre el enlace en <strong>{env.isIOS ? 'Safari' : 'Chrome'}</strong> para instalarla {env.isAndroid ? 'en 1 clic' : 'en 2 toques'}.
            </p>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:opacity-90 transition-all"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-indigo-500" />}
              <span>{copied ? '¡Enlace copiado!' : 'Copiar enlace de la app'}</span>
            </button>
          </div>
        )}

        {/* Caso 2: iPhone / iPad (iOS) */}
        {!env.isInAppBrowser && env.isIOS && (
          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <p className="font-bold text-xs text-slate-900 dark:text-white">
              {env.isSafari ? 'En tu iPhone / iPad (2 toques):' : 'En iPhone / iPad (requiere Safari):'}
            </p>
            {!env.isSafari && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                Apple solo permite instalar apps web desde <strong>Safari</strong>. Abre este sitio en Safari y sigue estos 2 pasos:
              </p>
            )}
            <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2.5">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">1</span>
                <span className="leading-relaxed">
                  Toca el botón <strong>Compartir</strong>{' '}
                  <Share className="inline w-3.5 h-3.5 text-indigo-500 -mt-0.5" /> en la barra inferior de Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">2</span>
                <span className="leading-relaxed">
                  Toca <strong>&ldquo;Agregar a inicio&rdquo;</strong>{' '}
                  <PlusSquare className="inline w-3.5 h-3.5 text-indigo-500 -mt-0.5" /> y luego <strong>Agregar</strong>.
                </span>
              </li>
            </ol>
          </div>
        )}

        {/* Caso 3: Android (si el prompt nativo no se activó) */}
        {!env.isInAppBrowser && env.isAndroid && (
          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <p className="font-bold text-xs text-slate-900 dark:text-white">
              En tu Android (2 toques):
            </p>
            <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2.5">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">1</span>
                <span className="leading-relaxed">
                  Toca el menú de <strong>3 puntos</strong>{' '}
                  <MoreVertical className="inline w-3.5 h-3.5 text-indigo-500 -mt-0.5" /> arriba a la derecha.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">2</span>
                <span className="leading-relaxed">
                  Selecciona <strong>&ldquo;Instalar aplicación&rdquo;</strong> o <strong>&ldquo;Agregar a pantalla principal&rdquo;</strong>.
                </span>
              </li>
            </ol>
          </div>
        )}

        {/* Caso 4: Escritorio (si el prompt nativo no se activó) */}
        {!env.isInAppBrowser && env.isDesktop && (
          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
            <p className="font-bold text-xs text-slate-900 dark:text-white">
              En computador (Chrome / Edge):
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Haz clic en el ícono de <strong>instalar</strong> ubicado al lado derecho de la barra de direcciones del navegador y presiona <strong>Instalar</strong>.
            </p>
          </div>
        )}

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition-all text-xs font-display shadow-lg shadow-indigo-900/30"
          >
            Entendido
          </button>

          <button
            type="button"
            onClick={() => {
              onMarkInstalled()
              onClose()
            }}
            className="w-full flex items-center justify-center gap-1.5 py-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-indigo-500 transition-colors"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Ya la tengo instalada (no mostrar más este botón)</span>
          </button>
        </div>
      </div>
    </div>
  )
}
