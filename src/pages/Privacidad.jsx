import { Link } from 'react-router-dom'
import { ShieldCheck, Phone, Lock, FileText, UserCheck, Trash2, Download, ArrowLeft, AlertTriangle, Globe } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { PRIVACY_POLICY_VERSION } from '../lib/privacy'

export default function Privacidad() {
  const { user, churchSettings } = useAuth()
  const churchName = churchSettings?.name || 'Iglesia Bautista Vida Nueva'
  const churchAddress = churchSettings?.address || 'Santiago, Chile'
  const churchEmail = churchSettings?.email || 'contacto@ibvn.cl'
  const churchPhone = churchSettings?.phone || ''

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        {/* Navegación superior */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={user ? '/' : '/login'}
            className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-500 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{user ? 'Volver a la aplicación' : 'Volver al inicio de sesión'}</span>
          </Link>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-indigo-600/10 text-indigo-500 border border-indigo-500/20">
            Versión {PRIVACY_POLICY_VERSION} · Ley N° 21.719 (Chile)
          </span>
        </div>

        {/* Cabecera */}
        <div className="glass rounded-3xl p-6 sm:p-8 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/15 border border-indigo-500/25 flex items-center justify-center text-indigo-500 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight">
                Política de Privacidad y Gobernanza de Datos
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Cumplimiento de la Ley N° 21.719 (que modifica la Ley N° 19.628) de Protección de Datos Personales de Chile
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-2">
            En <strong>{churchName}</strong> protegemos tu vida privada y tus datos personales. Esta política explica de forma
            clara qué datos recopilamos en la aplicación, cómo protegemos tu número de teléfono (fono) y tus datos sensibles,
            con qué proveedores trabajamos y cómo puedes ejercer en cualquier momento tus derechos <strong>ARCOP</strong>.
          </p>
        </div>

        {/* 1. Responsable del tratamiento */}
        <section className="glass rounded-3xl p-6 space-y-3">
          <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-indigo-500" />
            <span>1. Responsable del Tratamiento y Contacto</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 block">Organización Responsable</span>
              <span className="font-semibold text-slate-900 dark:text-white">{churchName}</span>
              <p className="text-slate-500 mt-0.5">{churchAddress}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 block">Canal de Privacidad y Derechos ARCOP</span>
              <span className="font-semibold text-slate-900 dark:text-white">{churchEmail}</span>
              {churchPhone && <p className="text-slate-500 mt-0.5">Teléfono institucional: {churchPhone}</p>}
            </div>
          </div>
        </section>

        {/* 2. Datos tratados, Teléfonos (Fonos) y Datos Sensibles */}
        <section className="glass rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <Phone className="w-5 h-5 text-indigo-500" />
            <span>2. Datos Personales, Uso de Teléfonos (Fonos) y Datos Sensibles</span>
          </h2>

          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <h3 className="font-bold text-slate-900 dark:text-white">Datos de identificación y contacto</h3>
              <p>
                Nombre completo, correo electrónico, teléfono de contacto (fono) y, de manera completamente opcional en tu perfil,
                foto de perfil, dirección residencial, fecha de nacimiento y cómo llegaste a la iglesia.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/25 space-y-1.5">
              <h3 className="font-bold text-slate-900 dark:text-white">Protección estricta de Teléfonos (Fonos) y Comunicaciones</h3>
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  <strong>Finalidad específica:</strong> tu número telefónico se utiliza únicamente para contacto pastoral o comunitario autorizado.
                </li>
                <li>
                  <strong>Cero spam ni cesión a terceros:</strong> jamás vendemos, cedemos ni compartimos tu teléfono con terceros con fines comerciales.
                </li>
                <li>
                  <strong>Consentimiento expreso y separado para WhatsApp:</strong> solo te enviaremos mensajes de bienvenida, devocionales o avisos por WhatsApp si marcas expresamente la autorización opcional. No condiciona tu registro y puedes <strong>revocarla en un clic</strong> desde tu Perfil en cualquier momento.
                </li>
                <li>
                  <strong>Acceso restringido:</strong> otros usuarios regulares no pueden ver tu número de teléfono ni tu dirección; el acceso está limitado al titular y al equipo pastoral/líderes autorizados mediante controles de acceso a nivel de fila (RLS).
                </li>
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-600/5 border border-indigo-500/25 space-y-1.5">
              <h3 className="font-bold text-slate-900 dark:text-white">Datos Sensibles (Art. 2 letra g y Art. 16 bis, Ley N° 21.719)</h3>
              <p>
                La ley chilena otorga protección reforzada a los datos que revelan <strong>creencias religiosas o pertenencia comunitaria</strong>.
                Tu participación en {churchName}, progreso de discipulado (bautismo y clases), diario devocional privado y acompañamiento pastoral
                se tratan únicamente con tu <strong>consentimiento expreso, informado e inequívoco</strong>, bajo medidas estrictas de confidencialidad:
                tu diario devocional es privado y las notas pastorales son confidenciales y exclusivas del equipo pastoral.
              </p>
            </div>
          </div>
        </section>

        {/* 3. Finalidades, Encargados y Transferencias */}
        <section className="glass rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-indigo-500" />
            <span>3. Encargados de Tratamiento, Cookies y Conservación</span>
          </h2>
          <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              Para operar la aplicación utilizamos proveedores tecnológicos bajo estándares internacionales de seguridad:
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li><strong>Supabase:</strong> autenticación, base de datos PostgreSQL con Row Level Security (RLS) y almacenamiento cifrado.</li>
              <li><strong>Vercel:</strong> alojamiento seguro de la aplicación web y funciones del servidor bajo HTTPS.</li>
              <li><strong>Kapso / WhatsApp Business (Meta):</strong> únicamente si autorizaste de forma expresa las notificaciones por WhatsApp.</li>
              <li><strong>Analíticas opcionales (PostHog / Sentry):</strong> desactivadas por defecto (privacidad por defecto). Solo se activan si otorgas consentimiento expreso y puedes desactivarlas en tu Perfil.</li>
            </ul>
            <p>
              <strong>Plazo de conservación:</strong> conservamos tus datos mientras mantengas tu cuenta activa en la comunidad o hasta que solicites su supresión o eliminación definitiva.
            </p>
          </div>
        </section>

        {/* 4. Menores y Seguridad */}
        <section className="glass rounded-3xl p-6 space-y-3">
          <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <Lock className="w-5 h-5 text-indigo-500" />
            <span>4. Menores de Edad (Art. 16 quáter) y Seguridad de la Información</span>
          </h2>
          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              <strong>Menores de edad:</strong> el registro está destinado a personas mayores de 14 años. Los menores de 14 años
              requieren autorización expresa de su madre, padre o representante legal.
            </p>
            <p>
              <strong>Seguridad y notificación de brechas:</strong> aplicamos cifrado en tránsito (TLS/HTTPS), contraseñas cifradas,
              aislamiento de datos por rol (RLS) y principio de mínimo privilegio. Ante cualquier incidente o vulneración de seguridad
              que afecte tus derechos, actuaremos conforme a los deberes de notificación hacia la <strong>Agencia de Protección de Datos Personales</strong> y a los titulares afectados.
            </p>
          </div>
        </section>

        {/* 5. Derechos ARCOP */}
        <section className="glass rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-500" />
            <span>5. Tus Derechos ARCOP (Ley N° 21.719)</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Como titular de tus datos personales puedes ejercer de manera gratuita y directa los siguientes derechos:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <strong className="text-slate-900 dark:text-white block mb-1">Acceso y Portabilidad</strong>
              <p className="text-slate-600 dark:text-slate-300">
                Consultar qué datos tenemos sobre ti y descargar una copia estructurada (JSON) desde tu Perfil.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <strong className="text-slate-900 dark:text-white block mb-1">Rectificación</strong>
              <p className="text-slate-600 dark:text-slate-300">
                Corregir o actualizar en cualquier momento tu nombre, teléfono, dirección o datos de perfil.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <strong className="text-slate-900 dark:text-white block mb-1">Oposición y Revocación</strong>
              <p className="text-slate-600 dark:text-slate-300">
                Desactivar las notificaciones por WhatsApp o las analíticas opcionales con efecto inmediato.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <strong className="text-slate-900 dark:text-white block mb-1">Cancelación / Supresión</strong>
              <p className="text-slate-600 dark:text-slate-300">
                Eliminar permanentemente tu cuenta y todos tus datos asociados directamente desde tu Perfil.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>
              También puedes ejercer tus derechos o presentar consultas escribiendo a <strong>{churchEmail}</strong>. Si estimas que tus derechos no han sido respetados, puedes recurrir ante la <strong>Agencia de Protección de Datos Personales de Chile</strong>.
            </span>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            {user ? (
              <Link
                to="/profile#privacidad"
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2.5 px-4 rounded-xl transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Gestionar mis datos y derechos ARCOP en Mi Perfil</span>
              </Link>
            ) : (
              <Link
                to="/register"
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2.5 px-4 rounded-xl transition-all"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Ir al registro</span>
              </Link>
            )}
            {user && (
              <Link
                to="/profile#eliminar-cuenta"
                className="inline-flex items-center gap-2 border border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 text-xs font-semibold py-2.5 px-4 rounded-xl transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>Derecho de supresión (eliminar cuenta)</span>
              </Link>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
