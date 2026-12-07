import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Lock, Mail, ShieldAlert, Eye, EyeOff } from 'lucide-react'
import defaultLogo from '../assets/logo-ibvn.png'
import { getAuthErrorMessage } from '../lib/authErrors'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [emailAction, setEmailAction] = useState('')
  const { login, sendMagicLink, resetPassword, churchSettings } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      console.error(err)
      setError(getAuthErrorMessage(err, 'Credenciales inválidas. Verifica tu correo y contraseña.'))
    } finally {
      setLoading(false)
    }
  }

  const handleEmailAction = async (action) => {
    setError('')
    setMessage('')
    setEmailAction(action)

    try {
      if (!email.trim()) {
        throw new Error('Ingresa tu correo electrónico primero.')
      }

      if (action === 'magic') {
        await sendMagicLink(email.trim())
        setMessage('Te enviamos un enlace para iniciar sesión. Revisa tu correo.')
      } else {
        await resetPassword(email.trim())
        setMessage('Te enviamos un enlace para restablecer tu contraseña. Revisa tu correo.')
      }
    } catch (err) {
      console.error(err)
      setError(getAuthErrorMessage(err, 'No se pudo enviar el correo. Inténtalo de nuevo.'))
    } finally {
      setEmailAction('')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center p-4">
      {/* Círculos decorativos traslúcidos de fondo */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-violet-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md glass rounded-3xl p-8 relative z-10 shadow-2xl">
        {/* Cabecera / Logo */}
        <div className="flex flex-col items-center mb-8">
          <img 
            src={churchSettings?.logo_url || defaultLogo} 
            alt="Logo" 
            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = defaultLogo; }}
            className="w-20 h-20 rounded-2xl shadow-xl border border-slate-700/40 bg-slate-900 mb-4 transform hover:scale-105 transition-transform object-contain p-2" 
          />
          <h2 className="text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight">
            {churchSettings?.name || 'Vida Nueva'}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            {churchSettings?.address || 'Santiago, Chile'}
          </p>
        </div>

        {/* Alerta de Error */}
        {error && (
          <div className="glass-rose flex items-start space-x-2 p-4 rounded-xl text-rose-300 text-sm mb-6 animate-fade-in">
            <ShieldAlert className="w-5 h-5 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="glass-emerald p-4 rounded-xl text-emerald-700 dark:text-emerald-300 text-sm mb-6">
            {message}
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Correo Electrónico
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ejemplo@correo.com"
                className="w-full bg-white/80 dark:bg-slate-900/60 border border-slate-700/50 rounded-xl py-3 pl-11 pr-4 text-slate-700 dark:text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold uppercase tracking-wider">
                Contraseña
              </label>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/80 dark:bg-slate-900/60 border border-slate-700/50 rounded-xl py-3 pl-11 pr-11 text-slate-700 dark:text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300 transition-colors"
                title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || Boolean(emailAction)}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-xl shadow-lg shadow-indigo-950/50 transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none text-sm font-display"
          >
            {loading ? 'Iniciando Sesión...' : 'Iniciar Sesión'}
          </button>
        </form>

        <div className="mt-5 flex flex-col items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => handleEmailAction('magic')}
            disabled={loading || Boolean(emailAction)}
            className="text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50"
          >
            {emailAction === 'magic' ? 'Enviando enlace...' : 'Iniciar sesión con enlace mágico'}
          </button>
          <button
            type="button"
            onClick={() => handleEmailAction('recovery')}
            disabled={loading || Boolean(emailAction)}
            className="text-slate-500 dark:text-slate-400 hover:underline disabled:opacity-50"
          >
            {emailAction === 'recovery' ? 'Enviando enlace...' : '¿Olvidaste tu contraseña?'}
          </button>
        </div>

        <div className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400 space-y-2">
          <div>
            ¿No tienes una cuenta?{' '}
            <Link to="/register" className="text-indigo-500 hover:underline font-semibold transition-colors">
              Regístrate aquí
            </Link>
          </div>
          <div className="text-xs">
            <Link to="/privacidad" className="text-slate-500 dark:text-slate-400 hover:text-indigo-500 hover:underline">
              Política de Privacidad y Protección de Datos (Ley N° 21.719)
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
