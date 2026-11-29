import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import {
  Activity,
  MapPin,
  Calendar,
  Clock,
  Users,
  UserPlus,
  UserMinus,
  Loader,
  AlertCircle,
  CheckCircle,
  Trophy,
  Shield,
  HeartHandshake,
  Sparkles,
  Megaphone,
  Church,
  UserCheck,
  ExternalLink,
  BellRing,
  Settings
} from 'lucide-react'
import {
  ACTIVITY_CATEGORIES,
  getCategoryMeta,
  buildGoogleMapsUrl,
  formatActivitySchedule
} from '../lib/activities'
import {
  isPwaNotificationsEnabled,
  isPwaNotificationsSupported,
  enablePwaNotifications,
  PWA_NOTIFY_CHANGE_EVENT
} from '../lib/pwaNotifications'

export default function Deportes() {
  const { user, isLider, isPastorAdmin } = useAuth()
  const navigate = useNavigate()
  const [activities, setActivities] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('Todas')
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [pwaEnabled, setPwaEnabled] = useState(() => isPwaNotificationsEnabled())

  useEffect(() => {
    const syncPwa = () => setPwaEnabled(isPwaNotificationsEnabled())
    window.addEventListener(PWA_NOTIFY_CHANGE_EVENT, syncPwa)
    return () => window.removeEventListener(PWA_NOTIFY_CHANGE_EVENT, syncPwa)
  }, [])

  // Cargar actividades y sus inscripciones (solo incluir datos de contacto de participantes para líderes/pastores)
  const loadActivitiesData = async (includeParticipantProfiles) => {
    const selectClause = includeParticipantProfiles
      ? `
        *,
        sports_registrations (
          id,
          user_id,
          profiles (
            id,
            nombre,
            email,
            tel,
            rol
          )
        )
      `
      : `
        *,
        sports_registrations (
          id,
          user_id
        )
      `

    const { data, error } = await supabase
      .from('sports_activities')
      .select(selectClause)
      .order('datetime', { ascending: true })

    if (error) throw error
    return data || []
  }

  const fetchActivities = async () => {
    try {
      setLoading(true)
      setErrorMessage('')
      const data = await loadActivitiesData(isLider)
      setActivities(data)
    } catch (err) {
      console.error('Error fetching activities:', err.message)
      setErrorMessage('No se pudieron cargar las actividades.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    loadActivitiesData(isLider)
      .then((data) => {
        if (!active) return
        setActivities(data)
        setErrorMessage('')
      })
      .catch((err) => {
        if (!active) return
        console.error('Error fetching activities:', err.message)
        setErrorMessage('No se pudieron cargar las actividades.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [user, isLider])

  const handleEnablePwaAlerts = async () => {
    setErrorMessage('')
    setSuccessMessage('')
    const res = await enablePwaNotifications()
    if (res.ok) {
      setPwaEnabled(true)
      setSuccessMessage('¡Alertas PWA activadas! Te notificaremos cuando se publiquen nuevas actividades.')
    } else {
      setErrorMessage(res.error || 'No se pudieron activar las notificaciones PWA.')
    }
  }

  // Inscribirse en una actividad
  const handleRegister = async (activityId) => {
    if (!user || actionLoading) return
    setActionLoading(activityId)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const { error } = await supabase
        .from('sports_registrations')
        .insert({
          activity_id: activityId,
          user_id: user.id
        })

      if (error) {
        if (error.message.includes('No quedan cupos')) {
          throw new Error('¡Cupos agotados! No quedan espacios disponibles para esta actividad.')
        }
        throw error
      }

      setSuccessMessage('¡Te has inscrito con éxito en la actividad!')
      await fetchActivities()
    } catch (err) {
      console.error('Error registering in activity:', err.message)
      setErrorMessage(err.message || 'No se pudo procesar la inscripción.')
    } finally {
      setActionLoading(null)
    }
  }

  // Cancelar inscripción
  const handleCancelRegister = async (registrationId, activityId) => {
    if (!user || actionLoading) return
    setActionLoading(activityId)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const { error } = await supabase
        .from('sports_registrations')
        .delete()
        .eq('id', registrationId)

      if (error) throw error

      setSuccessMessage('Has cancelado tu inscripción para esta actividad.')
      await fetchActivities()
    } catch (err) {
      console.error('Error canceling registration:', err.message)
      setErrorMessage('No se pudo cancelar la inscripción.')
    } finally {
      setActionLoading(null)
    }
  }

  // Eliminar participante (solo Líderes / Pastores)
  const handleRemoveParticipantByAdmin = async (registrationId, activityId, participantName) => {
    if (!isLider || actionLoading) return
    if (!window.confirm(`¿Estás seguro de que deseas remover a ${participantName} de esta actividad?`)) return

    setActionLoading(activityId)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const { error } = await supabase
        .from('sports_registrations')
        .delete()
        .eq('id', registrationId)

      if (error) throw error

      setSuccessMessage(`Se removió a ${participantName} de la actividad.`)
      await fetchActivities()
    } catch (err) {
      console.error('Error removing participant:', err.message)
      setErrorMessage('No se pudo remover al participante.')
    } finally {
      setActionLoading(null)
    }
  }

  const getCategoryIcon = (category = '') => {
    const type = String(category).toLowerCase()
    if (type === 'ministerio') return <Church className="w-6 h-6 text-indigo-500" />
    if (type === 'deportes' || type.includes('fútbol') || type.includes('futbol') || type.includes('básquet')) {
      return <Trophy className="w-6 h-6 text-emerald-500" />
    }
    if (type === 'recreativo' || type.includes('recreación') || type.includes('trekking')) {
      return <Sparkles className="w-6 h-6 text-amber-500" />
    }
    if (type === 'servicio') return <HeartHandshake className="w-6 h-6 text-sky-500" />
    if (type === 'evangelismo') return <Megaphone className="w-6 h-6 text-rose-500" />
    return <Activity className="w-6 h-6 text-indigo-500" />
  }

  const filteredActivities = selectedCategory === 'Todas'
    ? activities
    : activities.filter((act) => {
        const currentCat = String(act.sport_type || '').toLowerCase()
        const target = selectedCategory.toLowerCase()
        if (currentCat === target) return true
        // Compatibilidad con registros antiguos de deportes
        if (target === 'deportes' && (currentCat.includes('fútbol') || currentCat.includes('futbol') || currentCat.includes('básquet') || currentCat.includes('trekking'))) {
          return true
        }
        if (target === 'recreativo' && currentCat.includes('recreación')) {
          return true
        }
        return false
      })

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
        <p className="text-slate-500 dark:text-slate-400 text-sm">Cargando actividades...</p>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Cabecera */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight flex items-center space-x-2">
            <Activity className="w-8 h-8 text-indigo-500" />
            <span>Actividades</span>
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Encuentros de Ministerio, Deportes, Recreativo, Servicio y Evangelismo. Revisa el mapa, horario, líder responsable e inscríbete.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPwaNotificationsSupported() && !pwaEnabled && (
            <button
              type="button"
              onClick={handleEnablePwaAlerts}
              className="inline-flex items-center gap-1.5 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all"
            >
              <BellRing className="w-4 h-4" />
              <span>Activar alertas PWA</span>
            </button>
          )}
          {isPastorAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition-all"
            >
              <Settings className="w-4 h-4" />
              <span>Crear / Gestionar</span>
            </Link>
          )}
          {isLider && !isPastorAdmin && (
            <div className="flex items-center space-x-2 bg-indigo-600/10 border border-indigo-500/20 px-3.5 py-2 rounded-xl text-xs text-indigo-500 font-semibold">
              <Shield className="w-4 h-4" />
              <span>Modo Líder</span>
            </div>
          )}
        </div>
      </div>

      {/* Filtro por Categoría */}
      <div className="flex flex-wrap gap-2">
        {['Todas', ...ACTIVITY_CATEGORIES].map((category) => {
          const active = selectedCategory === category
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-500/40'
              }`}
            >
              {category}
            </button>
          )
        })}
      </div>

      {/* Alertas */}
      {errorMessage && (
        <div className="glass-rose flex items-start space-x-2 p-4 rounded-2xl text-rose-700 dark:text-rose-300 text-sm max-w-2xl">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-500" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="glass-emerald flex items-center space-x-2 p-4 rounded-2xl text-emerald-700 dark:text-emerald-300 text-sm max-w-2xl">
          <CheckCircle className="w-5 h-5 shrink-0 text-emerald-500" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Listado de Actividades */}
      {filteredActivities.length === 0 ? (
        <div className="glass rounded-3xl p-12 text-center max-w-xl mx-auto border border-slate-200 dark:border-slate-800">
          <Trophy className="w-16 h-16 text-slate-500 mx-auto mb-4" />
          <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mb-2">
            {selectedCategory === 'Todas'
              ? 'No hay actividades programadas'
              : `No hay actividades en ${selectedCategory}`}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            Pronto publicaremos nuevas actividades comunitarias. ¡Activa tus alertas para enterarte al instante!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {filteredActivities.map((act) => {
            const registrations = act.sports_registrations || []
            const registeredCount = registrations.length
            const isUserRegistered = user ? registrations.some((r) => r.user_id === user.id) : false
            const userRegistration = user ? registrations.find((r) => r.user_id === user.id) : null
            const isFull = registeredCount >= act.limit_slots
            const slotsRemaining = Math.max(0, act.limit_slots - registeredCount)
            const occupancyPercentage = Math.min(100, (registeredCount / Math.max(1, act.limit_slots)) * 100)
            const catMeta = getCategoryMeta(act.sport_type)
            const mapsUrl = act.maps_url || buildGoogleMapsUrl(act)
            const hasCoords = Number.isFinite(Number(act.lat)) && Number.isFinite(Number(act.lng)) && act.lat !== null && act.lng !== null
            const osmEmbedUrl = hasCoords
              ? `https://www.openstreetmap.org/export/embed.html?bbox=${Number(act.lng) - 0.008}%2C${Number(act.lat) - 0.005}%2C${Number(act.lng) + 0.008}%2C${Number(act.lat) + 0.005}&layer=mapnik&marker=${Number(act.lat)}%2C${Number(act.lng)}`
              : null

            return (
              <div
                key={act.id}
                className={`glass rounded-3xl p-6 border transition-all flex flex-col justify-between space-y-6 ${
                  isUserRegistered
                    ? 'border-indigo-500/40 shadow-lg shadow-indigo-950/15'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-4">
                  {/* Categoría & Icono */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <div className="p-3 bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 shrink-0">
                        {getCategoryIcon(act.sport_type)}
                      </div>
                      <div>
                        <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${catMeta.badgeClass}`}>
                          {catMeta.label}
                        </span>
                        <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mt-1 leading-tight">
                          {act.title}
                        </h3>
                      </div>
                    </div>

                    {isUserRegistered && (
                      <span className="bg-indigo-600/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider shrink-0">
                        Inscrito
                      </span>
                    )}
                  </div>

                  {/* Descripción */}
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    {act.description}
                  </p>

                  {/* Ficha completa de la Actividad */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/80 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="flex items-start space-x-2 text-slate-700 dark:text-slate-200 sm:col-span-2">
                      <Clock className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-500 block">Horario</span>
                        <span className="capitalize font-medium">{formatActivitySchedule(act)}</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-2 text-slate-700 dark:text-slate-200">
                      <MapPin className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-bold text-slate-500 block">Localidad</span>
                        <span className="font-medium break-words">{act.localidad || act.place || 'Por confirmar'}</span>
                      </div>
                    </div>

                    <div className="flex items-start space-x-2 text-slate-700 dark:text-slate-200">
                      <UserCheck className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-bold text-slate-500 block">Líder Responsable</span>
                        <span className="font-medium break-words">{act.lider_nombre || 'Equipo Pastoral'}</span>
                      </div>
                    </div>

                    {(act.direccion || act.comuna) && (
                      <div className="flex items-start space-x-2 text-slate-700 dark:text-slate-200 sm:col-span-2 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                        <Calendar className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Dirección y Comuna</span>
                          <span className="font-medium break-words">
                            {[act.direccion, act.comuna].filter(Boolean).join(', ')}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Mapa interactivo / Enlace a Google Maps */}
                  {(osmEmbedUrl || mapsUrl) && (
                    <div className="space-y-2">
                      {osmEmbedUrl && (
                        <iframe
                          title={`Mapa de ${act.title}`}
                          src={osmEmbedUrl}
                          loading="lazy"
                          className="w-full h-36 rounded-2xl border border-slate-200 dark:border-slate-800"
                        />
                      )}
                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Abrir ubicación en Google Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}

                  {/* Barra de Cupos */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">Cupos ocupados</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {registeredCount} / {act.limit_slots} {isFull && <span className="text-rose-500 font-bold">(Lleno)</span>}
                      </span>
                    </div>
                    <div className="w-full bg-white dark:bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-200 dark:border-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isFull
                            ? 'bg-rose-500'
                            : occupancyPercentage > 75
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                        style={{ width: `${occupancyPercentage}%` }}
                      ></div>
                    </div>
                    <p className="text-[10px] text-slate-500 italic">
                      {isFull
                        ? 'Actividad sin cupos disponibles.'
                        : `Quedan ${slotsRemaining} cupos disponibles para inscribirte.`}
                    </p>
                  </div>
                </div>

                {/* Botón de Acción Principal */}
                <div className="pt-2">
                  {!user ? (
                    <button
                      type="button"
                      onClick={() => navigate('/login')}
                      className="w-full flex items-center justify-center space-x-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-slate-200 dark:border-slate-800 py-3 rounded-xl transition-all active:scale-[0.98] text-xs font-semibold font-display"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Inicia sesión para inscribirte</span>
                    </button>
                  ) : isUserRegistered ? (
                    <button
                      type="button"
                      onClick={() => handleCancelRegister(userRegistration.id, act.id)}
                      disabled={actionLoading === act.id}
                      className="w-full flex items-center justify-center space-x-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/25 py-3 rounded-xl transition-all active:scale-[0.98] text-xs font-semibold font-display"
                    >
                      {actionLoading === act.id ? (
                        <Loader className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <UserMinus className="w-4 h-4" />
                          <span>Cancelar Inscripción</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRegister(act.id)}
                      disabled={isFull || actionLoading === act.id}
                      className={`w-full flex items-center justify-center space-x-2 py-3 rounded-xl transition-all active:scale-[0.98] text-xs font-semibold font-display ${
                        isFull
                          ? 'bg-slate-100 dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-800 cursor-not-allowed'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-950/30'
                      }`}
                    >
                      {actionLoading === act.id ? (
                        <Loader className="w-4 h-4 animate-spin" />
                      ) : isFull ? (
                        <span>Cupos Agotados</span>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          <span>Inscribirme Ahora</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Sección de participantes (Solo para Líderes / Pastores) */}
                {isLider && (
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-4 mt-2 space-y-3">
                    <div className="flex items-center space-x-1.5 text-xs text-indigo-500 font-bold uppercase tracking-wider">
                      <Users className="w-4 h-4" />
                      <span>Lista de Participantes ({registeredCount})</span>
                    </div>

                    {registrations.length === 0 ? (
                      <p className="text-[10px] text-slate-500 italic pl-1">Aún no hay inscritos en esta actividad.</p>
                    ) : (
                      <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-200/60 dark:divide-slate-800 max-h-48 overflow-y-auto">
                        {registrations.map((reg) => {
                          const p = reg.profiles || {}
                          return (
                            <div key={reg.id} className="p-3 flex items-center justify-between text-[11px]">
                              <div>
                                <p className="font-bold text-slate-700 dark:text-slate-200">{p.nombre || 'Miembro'}</p>
                                <p className="text-slate-500 text-[10px]">{p.email || 'Sin correo'} {p.tel ? `• ${p.tel}` : ''}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveParticipantByAdmin(reg.id, act.id, p.nombre || 'el miembro')}
                                disabled={actionLoading === act.id}
                                className="text-rose-500 hover:text-rose-400 font-semibold p-1 hover:bg-rose-500/10 rounded transition-all"
                                title="Remover de la lista"
                              >
                                Quitar
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
