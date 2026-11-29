import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { User, Phone, MapPin, Calendar, Heart, Shield, ShieldCheck, CheckCircle, Save, Loader, AlertCircle, Camera, MessageSquare, Palette, Download, Trash2, Lock, BarChart3 } from 'lucide-react'
import { applyPalette, getCurrentPaletteId, PALETTE_CHANGE_EVENT } from '../lib/theme'
import { hasAnalyticsConsent, PRIVACY_CHANGE_EVENT, PRIVACY_POLICY_VERSION } from '../lib/privacy'
import { setAnalyticsConsent } from '../lib/analytics'
import { getRoleLabel } from '../lib/roles'
import PalettePicker from '../components/PalettePicker'

export default function Profile() {
  const { user, profile, updateProfile, logout } = useAuth()
  const navigate = useNavigate()
  const [spiritualRecord, setSpiritualRecord] = useState(null)

  // Estados de formulario
  const [nombre, setNombre] = useState('')
  const [tel, setTel] = useState('')
  const [direccion, setDireccion] = useState('')
  const [fechaNacimiento, setFechaNacimiento] = useState('')
  const [comoLlego, setComoLlego] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [whatsappOptin, setWhatsappOptin] = useState(false)
  const [whatsappOptinDate, setWhatsappOptinDate] = useState(null)
  const [privacyConsent, setPrivacyConsent] = useState(false)
  const [privacyConsentDate, setPrivacyConsentDate] = useState(null)
  const [privacyPolicyVersion, setPrivacyPolicyVersion] = useState('')
  const [analyticsAllowed, setAnalyticsAllowed] = useState(() => hasAnalyticsConsent())

  // Estados ARCOP (Ley N° 21.719)
  const [exportingData, setExportingData] = useState(false)
  const [privacyMessage, setPrivacyMessage] = useState('')
  const [privacyError, setPrivacyError] = useState('')
  const [showDeleteBox, setShowDeleteBox] = useState(false)
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [deletingAccount, setDeletingAccount] = useState(false)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  // Estado de la paleta
  const [activePaletteId, setActivePaletteId] = useState(getCurrentPaletteId())

  useEffect(() => {
    const syncPalette = (event) => {
      if (event.detail?.paletteId) {
        setActivePaletteId(event.detail.paletteId)
      }
    }
    const syncPrivacy = () => {
      setAnalyticsAllowed(hasAnalyticsConsent())
    }
    window.addEventListener(PALETTE_CHANGE_EVENT, syncPalette)
    window.addEventListener(PRIVACY_CHANGE_EVENT, syncPrivacy)
    return () => {
      window.removeEventListener(PALETTE_CHANGE_EVENT, syncPalette)
      window.removeEventListener(PRIVACY_CHANGE_EVENT, syncPrivacy)
    }
  }, [])

  // Cargar datos extendidos
  const fetchExtendedData = async () => {
    if (!user) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      
      // 1. Asegurar existencia de perfil vía RPC (auto-healing)
      try {
        await supabase.rpc('ensure_profile_exists')
      } catch (rpcErr) {
        console.warn('ensure_profile_exists RPC error in Profile page:', rpcErr.message)
      }
      
      // 2. Cargar datos del perfil
      let { data: profData, error: profErr } = await supabase
        .from('profiles')
        .select('*, celulas:celula_id(nombre), ministerios:ministerio_id(nombre)')
        .eq('id', user.id)
        .single()

      if (profErr) {
        if (profErr.code === 'PGRST116') {
          // Fallback client-side insertion
          try {
            const { data: newProf, error: insertErr } = await supabase
              .from('profiles')
              .insert({
                id: user.id,
                email: user.email,
                nombre: user.user_metadata?.nombre || user.user_metadata?.name || 'Miembro Nuevo',
                rol: 'miembro'
              })
              .select('*, celulas:celula_id(nombre), ministerios:ministerio_id(nombre)')
              .single()
            
            if (!insertErr) {
              profData = newProf
            } else {
              throw profErr
            }
          } catch (fallbackErr) {
            throw profErr
          }
        } else {
          throw profErr
        }
      }

      if (profData) {
        setNombre(profData.nombre || '')
        setTel(profData.tel || '')
        setDireccion(profData.direccion || '')
        setFechaNacimiento(profData.fecha_nacimiento || '')
        setComoLlego(profData.como_llego || '')
        setAvatarUrl(profData.avatar_url || '')
        setWhatsappOptin(profData.whatsapp_optin || false)
        setWhatsappOptinDate(profData.whatsapp_optin_date || null)
        setPrivacyConsent(profData.privacy_consent === true || user.user_metadata?.privacy_consent === true)
        setPrivacyConsentDate(profData.privacy_consent_date || user.user_metadata?.privacy_consent_date || null)
        setPrivacyPolicyVersion(profData.privacy_policy_version || user.user_metadata?.privacy_policy_version || '')
        if (typeof profData.analytics_consent === 'boolean') {
          setAnalyticsAllowed(profData.analytics_consent)
        }
        if (profData.theme_palette) {
          setActivePaletteId(profData.theme_palette)
          applyPalette(profData.theme_palette, true)
        }
      }

      // 3. Cargar registro espiritual
      let { data: spData, error: spErr } = await supabase
        .from('spiritual_records')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle()

      if (spErr) throw spErr

      if (!spData) {
        // Fallback client-side insertion
        try {
          const { data: newSp, error: insertSpErr } = await supabase
            .from('spiritual_records')
            .insert({ user_id: user.id })
            .select('*')
            .maybeSingle()
          if (!insertSpErr) {
            spData = newSp
          }
        } catch (spFallbackErr) {
          console.warn('Spiritual record fallback insertion failed:', spFallbackErr.message)
        }
      }
      setSpiritualRecord(spData)

    } catch (err) {
      console.error('Error fetching profile data:', err.message)
      setErrorMessage('No se pudieron cargar todos los datos de tu perfil.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExtendedData()
  }, [user])

  const handleSelectPalette = async (paletteId) => {
    setActivePaletteId(paletteId)
    applyPalette(paletteId, true)
    if (user && updateProfile) {
      try {
        await updateProfile({ theme_palette: paletteId })
      } catch (err) {
        console.error('Error al actualizar paleta:', err)
      }
    }
  }

  const handleAcceptPrivacyPolicy = async () => {
    setPrivacyError('')
    setPrivacyMessage('')
    const nowIso = new Date().toISOString()
    try {
      await supabase.auth.updateUser({
        data: {
          privacy_consent: true,
          privacy_consent_date: nowIso,
          privacy_policy_version: PRIVACY_POLICY_VERSION,
          is_adult_or_authorized: true
        }
      })
      try {
        await updateProfile({
          privacy_consent: true,
          privacy_consent_date: nowIso,
          privacy_policy_version: PRIVACY_POLICY_VERSION,
          is_adult_or_authorized: true
        })
      } catch {
        // Mantener respaldo en user_metadata si migración mvp16 aún no fue ejecutada
      }
      setPrivacyConsent(true)
      setPrivacyConsentDate(nowIso)
      setPrivacyPolicyVersion(PRIVACY_POLICY_VERSION)
      setPrivacyMessage('Consentimiento registrado conforme a la Ley N° 21.719.')
    } catch (err) {
      console.error(err)
      setPrivacyError('No se pudo registrar el consentimiento. Inténtalo nuevamente.')
    }
  }

  const handleToggleAnalytics = async () => {
    const nextVal = !analyticsAllowed
    setAnalyticsAllowed(nextVal)
    setAnalyticsConsent(nextVal)
    setPrivacyMessage(nextVal ? 'Analíticas opcionales activadas.' : 'Analíticas opcionales revocadas y desactivadas.')
    setPrivacyError('')
    try {
      await updateProfile({
        analytics_consent: nextVal,
        analytics_consent_date: new Date().toISOString()
      })
    } catch {
      // Preferencia ya persistida en localStorage
    }
  }

  const handleExportMyData = async () => {
    setExportingData(true)
    setPrivacyError('')
    setPrivacyMessage('')
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      if (!session?.access_token) throw new Error('Tu sesión expiró. Inicia sesión nuevamente.')

      const response = await fetch('/api/my-data', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      })

      const contentType = response.headers.get('content-type') || ''
      const payload = contentType.includes('application/json') ? await response.json() : null
      if (!response.ok || !payload) {
        throw new Error(payload?.error || 'No se pudo exportar tus datos en este momento.')
      }

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `mis-datos-ibvn-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      setPrivacyMessage('Tu copia portable de datos (JSON) se descargó correctamente.')
    } catch (err) {
      console.error(err)
      setPrivacyError(err.message || 'No se pudo exportar tus datos.')
    } finally {
      setExportingData(false)
    }
  }

  const handleDeleteMyAccount = async () => {
    setPrivacyError('')
    if (deleteConfirmation.trim().toUpperCase() !== 'ELIMINAR') {
      setPrivacyError('Escribe ELIMINAR exactamente para confirmar la supresión definitiva de tu cuenta.')
      return
    }

    setDeletingAccount(true)
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      if (!session?.access_token) throw new Error('Tu sesión expiró. Inicia sesión nuevamente.')

      const response = await fetch('/api/delete-my-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ confirmation: 'ELIMINAR' })
      })

      const contentType = response.headers.get('content-type') || ''
      const result = contentType.includes('application/json') ? await response.json() : null
      if (!response.ok || !result?.success) {
        throw new Error(result?.error || 'No se pudo eliminar tu cuenta.')
      }

      try {
        await logout()
      } catch {
        // La sesión ya fue revocada al eliminar el usuario
      }
      navigate('/login', { replace: true })
    } catch (err) {
      console.error(err)
      setPrivacyError(err.message || 'No se pudo eliminar tu cuenta.')
    } finally {
      setDeletingAccount(false)
    }
  }

  const handleAvatarUpload = async (event) => {
    try {
      setIsUploadingAvatar(true)
      const file = event.target.files[0]
      if (!file) return
      
      if (file.size > 2 * 1024 * 1024) {
        setErrorMessage('La imagen no puede pesar más de 2MB')
        return
      }

      const fileExt = file.name.split('.').pop().toLowerCase()
      const fileName = `${user.id}.${fileExt}`
      const filePath = `${fileName}`

      let { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      const urlWithCacheBust = `${publicUrl}?t=${Date.now()}`
      setAvatarUrl(urlWithCacheBust)
      await updateProfile({ avatar_url: urlWithCacheBust })
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (error) {
      console.error(error)
      setErrorMessage('Error subiendo la imagen: ' + error.message)
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    setSaveSuccess(false)
    setErrorMessage('')

    try {
      await updateProfile({
        nombre,
        tel,
        direccion,
        fecha_nacimiento: fechaNacimiento || null,
        como_llego: comoLlego,
        avatar_url: avatarUrl
      })
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err) {
      console.error(err)
      setErrorMessage('Ocurrió un error al actualizar el perfil.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
        <p className="text-slate-500 dark:text-slate-400 text-sm">Cargando información del perfil...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Cabecera */}
      <div>
        <h2 className="text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight">Mi Perfil</h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Administra tus datos personales y sigue tu crecimiento ministerial.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Lado Izquierdo: Configuración e Info General */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-850">
            <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mb-6 flex items-center space-x-2">
              <User className="w-5 h-5 text-indigo-400" />
              <span>Información Personal</span>
            </h3>

            {/* FOTO DE PERFIL */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-8 bg-slate-50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="relative shrink-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-indigo-600/20 border-2 border-indigo-500/30 flex items-center justify-center font-bold text-indigo-500 dark:text-indigo-300 text-3xl font-display overflow-hidden shadow-inner">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    nombre.charAt(0).toUpperCase() || '?'
                  )}
                </div>
                <label className="absolute bottom-0 right-0 p-2 bg-indigo-600 hover:bg-indigo-500 rounded-full cursor-pointer text-white shadow-lg transition-all hover:scale-105 active:scale-95 border-2 border-white dark:border-slate-900" title="Cambiar Foto">
                  {isUploadingAvatar ? <Loader className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={isUploadingAvatar} />
                </label>
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Foto de Perfil</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
                  Sube una foto clara para que tus líderes y pastores puedan reconocerte en el catastro. <br/>
                  <span className="font-medium">Formato:</span> JPG, PNG. <span className="font-medium">Máx:</span> 2MB.
                </p>
              </div>
            </div>

            {errorMessage && (
              <div className="glass-rose flex items-start space-x-2 p-4 rounded-xl text-rose-300 text-sm mb-6">
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            {saveSuccess && (
              <div className="glass-emerald flex items-center space-x-2 p-4 rounded-xl text-emerald-300 text-sm mb-6">
                <CheckCircle className="w-5 h-5 shrink-0 text-emerald-400" />
                <span>¡Perfil guardado con éxito!</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl py-3 px-4 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Correo Electrónico (No modificable)
                </label>
                <input
                  type="email"
                  disabled
                  value={profile?.email || ''}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-900 rounded-xl py-3 px-4 text-slate-500 text-sm cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Teléfono de Contacto (Fono)
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3.5 h-4.5 w-4.5 text-slate-500" />
                  <input
                    type="tel"
                    value={tel}
                    onChange={(e) => setTel(e.target.value)}
                    placeholder="+56 9 1234 5678"
                    className="w-full bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl py-3 pl-10 pr-4 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-sm"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Uso exclusivamente pastoral. Puedes actualizarlo o vaciarlo cuando quieras (Ley N° 21.719).
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Dirección Residencial
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3.5 h-4.5 w-4.5 text-slate-500" />
                  <input
                    type="text"
                    value={direccion}
                    onChange={(e) => setDireccion(e.target.value)}
                    placeholder="Calle Falsa 123, Providencia"
                    className="w-full bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl py-3 pl-10 pr-4 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  Fecha de Nacimiento
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3.5 h-4.5 w-4.5 text-slate-500" />
                  <input
                    type="date"
                    value={fechaNacimiento}
                    onChange={(e) => setFechaNacimiento(e.target.value)}
                    className="w-full bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl py-3 pl-10 pr-4 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">
                  ¿Cómo llegaste a la Iglesia?
                </label>
                <input
                  type="text"
                  value={comoLlego}
                  onChange={(e) => setComoLlego(e.target.value)}
                  placeholder="Amigo, redes sociales, familiar, etc."
                  className="w-full bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl py-3 px-4 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-sm"
                />
              </div>

              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 px-6 rounded-xl transition-all disabled:opacity-50 text-sm font-display"
                >
                  {saving ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      <span>Guardando Cambios...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Guardar Perfil</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Configuración de Preferencias / Paleta de Colores */}
          <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white flex items-center space-x-2">
                <Palette className="w-5 h-5 text-indigo-500" />
                <span>Paleta de Colores y Accesibilidad</span>
              </h3>
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-xs mb-5">
              Cambia toda la apariencia de la aplicación al instante y revisa para qué sirve cada color antes de elegir.
            </p>

            <PalettePicker selectedId={activePaletteId} onSelect={handleSelectPalette} />
          </div>

          {/* Centro de Privacidad, Teléfonos (Fonos) y Derechos ARCOP — Ley N° 21.719 */}
          <div id="privacidad" className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white flex items-center space-x-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-500" />
                  <span>Privacidad y Gobernanza de Datos (Ley N° 21.719)</span>
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                  Controla el uso de tu teléfono, tus consentimientos y ejerce tus derechos ARCOP en Chile.
                </p>
              </div>
              <Link
                to="/privacidad"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-500 hover:underline"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Ver Política de Privacidad</span>
              </Link>
            </div>

            {privacyMessage && (
              <div className="glass-emerald flex items-center space-x-2 p-3.5 rounded-xl text-emerald-700 dark:text-emerald-300 text-xs">
                <CheckCircle className="w-4 h-4 shrink-0 text-emerald-500" />
                <span>{privacyMessage}</span>
              </div>
            )}

            {privacyError && (
              <div className="glass-rose flex items-start space-x-2 p-3.5 rounded-xl text-rose-700 dark:text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                <span>{privacyError}</span>
              </div>
            )}

            {/* Estado de Consentimiento General (Ley N° 21.719) */}
            <div className="p-4 bg-slate-50/80 dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">
                  Consentimiento de Tratamiento de Datos y Datos Sensibles
                </h4>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                  {privacyConsent
                    ? `Autorizado (${privacyPolicyVersion || PRIVACY_POLICY_VERSION})${
                        privacyConsentDate
                          ? ` el ${new Date(privacyConsentDate).toLocaleDateString('es-CL')}`
                          : ''
                      }.`
                    : 'Tu cuenta fue creada antes de la actualización Ley N° 21.719. Revisa y confirma tu autorización.'}
                </p>
              </div>
              {privacyConsent ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Vigente</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleAcceptPrivacyPolicy}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-all shrink-0"
                >
                  Confirmar Política
                </button>
              )}
            </div>

            {/* Control de Teléfono (Fono) y Notificaciones WhatsApp */}
            <div className="p-4 bg-slate-50/80 dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Notificaciones a tu Teléfono por WhatsApp (Oposición / Revocación)</span>
                </h4>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed max-w-md">
                  Autorización opcional y revocable para enviar devocionales, bienvenida y avisos a tu teléfono ({tel || 'sin teléfono'}). Si la desactivas, se detienen de inmediato.
                  {whatsappOptinDate && (
                    <span className="block text-[10px] mt-0.5">
                      Último cambio: {new Date(whatsappOptinDate).toLocaleDateString('es-CL')}
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={whatsappOptin}
                aria-label="Activar o revocar notificaciones por WhatsApp"
                onClick={async () => {
                  const newVal = !whatsappOptin
                  const nowIso = new Date().toISOString()
                  setWhatsappOptin(newVal)
                  setWhatsappOptinDate(nowIso)
                  setPrivacyError('')
                  try {
                    await updateProfile({
                      whatsapp_optin: newVal,
                      whatsapp_optin_date: nowIso
                    })
                    setPrivacyMessage(
                      newVal
                        ? 'Autorización de WhatsApp activada.'
                        : 'Autorización de WhatsApp revocada. Ya no recibirás avisos automáticos en tu teléfono.'
                    )
                  } catch (err) {
                    console.error(err)
                    setWhatsappOptin(!newVal)
                    setPrivacyError('No se pudo actualizar tu preferencia de WhatsApp.')
                  }
                }}
                className={`w-14 h-7 rounded-full p-1 transition-all duration-300 flex items-center shrink-0 ${
                  whatsappOptin ? 'bg-emerald-500 justify-end' : 'bg-slate-200 dark:bg-slate-800 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-md transition-all"></div>
              </button>
            </div>

            {/* Control de Analíticas Opcionales */}
            <div className="p-4 bg-slate-50/80 dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Analíticas y Diagnóstico Opcional</span>
                </h4>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed max-w-md">
                  Desactivado por defecto (privacidad por diseño). Permite recopilar métricas técnicas anónimas para mejorar la estabilidad de la app.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={analyticsAllowed}
                aria-label="Activar o revocar analíticas opcionales"
                onClick={handleToggleAnalytics}
                className={`w-14 h-7 rounded-full p-1 transition-all duration-300 flex items-center shrink-0 ${
                  analyticsAllowed ? 'bg-indigo-600 justify-end' : 'bg-slate-200 dark:bg-slate-800 justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-md transition-all"></div>
              </button>
            </div>

            {/* Derechos ARCOP: Acceso, Portabilidad y Supresión */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={handleExportMyData}
                disabled={exportingData}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-indigo-500/30 bg-indigo-600/10 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-600/20 text-xs font-semibold transition-all disabled:opacity-50"
              >
                {exportingData ? <Loader className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>{exportingData ? 'Generando archivo...' : 'Descargar mis datos (JSON)'}</span>
              </button>

              <button
                type="button"
                id="eliminar-cuenta"
                onClick={() => {
                  setShowDeleteBox((prev) => !prev)
                  setPrivacyError('')
                  setDeleteConfirmation('')
                }}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 text-xs font-semibold transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>Eliminar mi cuenta y datos</span>
              </button>
            </div>

            {/* Confirmación de Derecho de Supresión (Olvido) */}
            {showDeleteBox && (
              <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/30 space-y-3 animate-fade-in">
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                  Derecho de Cancelación / Supresión (Ley N° 21.719)
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Esta acción eliminará permanentemente tu cuenta, tu perfil, tu teléfono, tu diario devocional y tus registros asociados. No se puede deshacer. Escribe <strong>ELIMINAR</strong> para confirmar:
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={deleteConfirmation}
                    onChange={(e) => setDeleteConfirmation(e.target.value)}
                    placeholder="Escribe ELIMINAR"
                    className="flex-1 bg-white dark:bg-slate-900 border border-rose-500/40 rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-rose-500"
                  />
                  <button
                    type="button"
                    onClick={handleDeleteMyAccount}
                    disabled={deletingAccount}
                    className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all disabled:opacity-50"
                  >
                    {deletingAccount ? 'Eliminando...' : 'Confirmar eliminación'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Lado Derecho: Estatus Espiritual y Adscripciones */}
        <div className="space-y-6">
          
          {/* Asignaciones ministeriales */}
          <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-850">
            <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mb-4 flex items-center space-x-2">
              <Shield className="w-5 h-5 text-indigo-400" />
              <span>Adscripción</span>
            </h3>
            
            <div className="space-y-4">
              <div className="p-3 bg-white/80 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block mb-0.5">Rol en App</span>
                <span className="text-slate-700 dark:text-slate-200 text-sm font-semibold">{getRoleLabel(profile?.rol)}</span>
              </div>

              <div className="p-3 bg-white/80 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block mb-0.5">Cargo Eclesiástico</span>
                <span className="text-slate-700 dark:text-slate-200 text-sm font-semibold">
                  {profile?.cargo && profile.cargo.toLowerCase() !== 'miembro'
                    ? profile.cargo
                    : getRoleLabel(profile?.rol)}
                </span>
              </div>

              <div className="p-3 bg-white/80 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block mb-0.5">Grupo Pequeño / Célula</span>
                <span className="text-slate-700 dark:text-slate-200 text-sm font-semibold">
                  {profile?.celulas?.nombre || 'No asignada todavía'}
                </span>
              </div>

              <div className="p-3 bg-white/80 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider block mb-0.5">Ministerio Principal</span>
                <span className="text-slate-700 dark:text-slate-200 text-sm font-semibold">
                  {profile?.ministerios?.nombre || 'No asignado todavía'}
                </span>
              </div>
            </div>
          </div>

          {/* Progreso espiritual / Discipulado */}
          <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-850">
            <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mb-4 flex items-center space-x-2">
              <Heart className="w-5 h-5 text-indigo-400" />
              <span>Progreso de Discipulado</span>
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs mb-6">Historial de requisitos y formación espiritual aprobada.</p>
            
            {spiritualRecord ? (
              <div className="space-y-4">
                {[
                  { key: 'bautizado', label: 'Bautismo' },
                  { key: 'conectar', label: 'Clase 1: Conectar' },
                  { key: 'crecer', label: 'Clase 2: Crecer' },
                  { key: 'intro_lid', label: 'Clase 3: Liderazgo' },
                  { key: 'dones', label: 'Clase 4: Descubre Dones' },
                  { key: 'aplicadas', label: 'Clase 5: Herr. Aplicadas' }
                ].map((item) => {
                  const completed = spiritualRecord[item.key]
                  return (
                    <div key={item.key} className="flex items-center justify-between p-3 bg-slate-50/80 dark:bg-slate-900/40 rounded-xl border border-slate-200/60 dark:border-slate-800/60">
                      <span className="text-slate-600 dark:text-slate-300 text-xs font-semibold">{item.label}</span>
                      {completed ? (
                        <div className="flex items-center space-x-1 text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20 text-[10px] font-bold">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Completado</span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-bold bg-slate-50 dark:bg-slate-950 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-900">
                          Pendiente
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-slate-500 text-xs italic text-center py-4">
                No hay registro espiritual disponible.
              </p>
            )}
          </div>

        </div>

      </div>
    </div>
  )
}
