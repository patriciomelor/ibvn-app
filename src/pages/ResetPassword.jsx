import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, ShieldAlert, CheckCircle, Check } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { getPasswordError, getPasswordRequirements, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../lib/passwordValidation'

export default function ResetPassword() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [ready, setReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const passwordRequirements = getPasswordRequirements(password)

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      if (sessionError) {
        setError(sessionError.message)
      } else if (!data.session) {
        setError('El enlace no es válido o venció. Solicita uno nuevo desde el inicio de sesión.')
      } else {
        setReady(true)
      }
    })

    return () => {
      active = false
    }
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const passwordError = getPasswordError(password)
    if (passwordError) {
      setError(passwordError)
      return
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
        return
      }

      setSuccess(true)
      window.setTimeout(() => navigate('/login', { replace: true }), 2500)
    } catch (updateError) {
      console.error('Error actualizando la contraseña:', updateError)
      setError(updateError.message || 'No se pudo actualizar la contraseña. Inténtalo de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md glass rounded-3xl p-8 relative z-10 shadow-2xl">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Restablecer contraseña</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Ingresa y confirma tu nueva contraseña.
        </p>

        {error && (
          <div className="flex items-start gap-2 p-4 rounded-xl text-rose-700 dark:text-rose-300 text-sm mb-5 bg-rose-50 dark:bg-rose-950/40">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="flex items-center gap-2 p-4 rounded-xl text-emerald-700 dark:text-emerald-300 text-sm bg-emerald-50 dark:bg-emerald-950/40">
            <CheckCircle className="w-5 h-5 shrink-0" />
            <span>Contraseña actualizada. Te llevaremos al inicio de sesión.</span>
          </div>
        ) : ready && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-600 dark:text-slate-300">
                Nueva contraseña
              </span>
              <span className="relative block">
                <Lock className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
                <input
                  type="password"
                  required
                  minLength={PASSWORD_MIN_LENGTH}
                  maxLength={PASSWORD_MAX_LENGTH}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full bg-white/80 dark:bg-slate-900/60 border border-slate-700/50 rounded-xl py-3 pl-11 pr-4 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </span>
            </label>

            {password.length > 0 && (
              <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800 space-y-1.5">
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Requisitos de contraseña:</p>
                <div className="flex items-center space-x-2 text-xs">
                  <Check className={`w-3.5 h-3.5 ${passwordRequirements.validLength ? 'text-emerald-400 font-bold' : 'text-slate-600'}`} />
                  <span className={passwordRequirements.validLength ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>Entre 8 y 12 caracteres</span>
                </div>
                <div className="flex items-center space-x-2 text-xs">
                  <Check className={`w-3.5 h-3.5 ${passwordRequirements.hasUppercase ? 'text-emerald-400 font-bold' : 'text-slate-600'}`} />
                  <span className={passwordRequirements.hasUppercase ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>Incluye al menos una mayúscula</span>
                </div>
                <div className="flex items-center space-x-2 text-xs">
                  <Check className={`w-3.5 h-3.5 ${passwordRequirements.hasSpecialCharacter ? 'text-emerald-400 font-bold' : 'text-slate-600'}`} />
                  <span className={passwordRequirements.hasSpecialCharacter ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>Incluye al menos un carácter especial</span>
                </div>
              </div>
            )}

            <label className="block">
              <span className="block text-xs font-semibold uppercase tracking-wider mb-2 text-slate-600 dark:text-slate-300">
                Confirmar contraseña
              </span>
              <span className="relative block">
                <Lock className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
                <input
                  type="password"
                  required
                  minLength={PASSWORD_MIN_LENGTH}
                  maxLength={PASSWORD_MAX_LENGTH}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="w-full bg-white/80 dark:bg-slate-900/60 border border-slate-700/50 rounded-xl py-3 pl-11 pr-4 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-xl disabled:opacity-50"
            >
              {loading ? 'Guardando...' : 'Guardar nueva contraseña'}
            </button>
          </form>
        )}

        <div className="mt-6 text-center text-sm">
          <Link to="/login" className="text-indigo-600 dark:text-indigo-400 hover:underline">
            Volver al inicio de sesión
          </Link>
        </div>
      </div>
    </div>
  )
}
