import React, { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { BookOpen, UserCheck, ShieldAlert, Award, Save, PlusCircle, Search, Edit2, Loader, CheckCircle, AlertCircle, FileSpreadsheet, Activity, ChevronRight, MessageSquare, Trash2, CheckSquare, FileText, Calendar, ExternalLink, Users, Settings, Mic, Wand2, UploadCloud, Camera, Globe, Send, Lock, Building, Star, X, List, Copy, Eye, Clock, Sparkles, RefreshCw, Cloud, Download, CheckCircle2, FolderOpen, FileCheck, MapPin, BellRing } from 'lucide-react'
import { sendWhatsAppMessage, notifySubscribersAboutDevocional, notifySubscribersAboutResource, notifySubscribersAboutActivity } from '../lib/whatsapp'
import { parseDevocionalSemanal, getWeekNumber } from '../lib/devocionalParser'
import { ACTIVITY_CATEGORIES, SANTIAGO_COMUNAS, buildGoogleMapsUrl, formatActivityLocation, formatActivitySchedule, getCategoryMeta } from '../lib/activities'
import { publishPwaActivityNotification } from '../lib/pwaNotifications'
import LocationMapPicker from '../components/LocationMapPicker'
import defaultLogo from '../assets/logo-ibvn.png'

export default function Admin() {
  const { user, isPastorAdmin, moduleVisibility, refreshVisibility } = useAuth()
  const [activeTab, setActiveTab] = useState('devocional')
  const [loading, setLoading] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  // 1. Datos del Formulario Devocional
  const [semana, setSemana] = useState(37)
  const [titulo, setTitulo] = useState('')
  const [textoBiblico, setTextoBiblico] = useState('')
  const [reflexion, setReflexion] = useState('')
  const [oracion, setOracion] = useState('')

  // 1.2 Estados para Devocionales Semanales (Formato Bolsillo / IA)
  const [adminDevocionales, setAdminDevocionales] = useState([])
  const [loadingDevocionales, setLoadingDevocionales] = useState(false)
  const [selectedDevocionalSemana, setSelectedDevocionalSemana] = useState(null)
  const [devocionalSubTab, setDevocionalSubTab] = useState('list') // 'list', 'storage'
  const [rawMarkdownDevocional, setRawMarkdownDevocional] = useState('')
  const [parsedWeeklyPreview, setParsedWeeklyPreview] = useState(null)
  const [editingDevocional, setEditingDevocional] = useState(null)
  const [editingWeekInfo, setEditingWeekInfo] = useState(null)

  // 1.3 Estados de Supabase Storage para Devocionales .md
  const [storageFiles, setStorageFiles] = useState([])
  const [loadingStorage, setLoadingStorage] = useState(false)
  const [lastStorageSync, setLastStorageSync] = useState(null)
  const [selectedStorageFile, setSelectedStorageFile] = useState(null)
  const [loadingFileContent, setLoadingFileContent] = useState(false)
  const [storageBucketName, setStorageBucketName] = useState('devocionales_md')
  const [newFilesCount, setNewFilesCount] = useState(0)
  const [searchStorageTerm, setSearchStorageTerm] = useState('')

  // 1.5 Carga de Audio (Desactivada temporalmente para futura versión)
  const [audioUploadDisabled] = useState(true)

  // 2. Datos de Miembros y Catastro
  const [profiles, setProfiles] = useState([])
  const [deletingUserId, setDeletingUserId] = useState(null)
  const [celulas, setCelulas] = useState([])
  const [ministerios, setMinisterios] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterRol, setFilterRol] = useState('')
  const [filterCelula, setFilterCelula] = useState('')
  const [filterMinisterio, setFilterMinisterio] = useState('')

  // 3. Ficha seleccionada en CRM y sus Sub-pestañas
  const [selectedUser, setSelectedUser] = useState(null)
  const [crmTab, setCrmTab] = useState('info') // info, discipulado, historial, notas
  const [selectedUserSpiritual, setSelectedUserSpiritual] = useState(null)
  const [pastoralNotes, setPastoralNotes] = useState([])
  const [newNote, setNewNote] = useState('')
  const [loadingSubData, setLoadingSubData] = useState(false)
  const [isUploadingAdminAvatar, setIsUploadingAdminAvatar] = useState(false)

  // 4. Formulario de Nueva Alerta
  const [alertTipo, setAlertTipo] = useState('Inactividad')
  const [alertDesc, setAlertDesc] = useState('')
  const [showAlertForm, setShowAlertForm] = useState(false)

  // 5. Métricas y Alertas Globales
  const [unresolvedAlerts, setUnresolvedAlerts] = useState([])

  // 6. Pruebas de WhatsApp (Kapso)
  const [waTestPhone, setWaTestPhone] = useState('')
  const [waTestMessage, setWaTestMessage] = useState('Hola, esta es una prueba de integración Kapso WhatsApp desde IBVN App 🎉')
  const [waSending, setWaSending] = useState(false)
  const [waTestResult, setWaTestResult] = useState(null)

  // --- NUEVOS ESTADOS SUPER ADMIN ---
  const [userSearchTerm, setUserSearchTerm] = useState('')

  // --- NUEVOS ESTADOS ACTIVIDADES (ex DEPORTES) Y RECURSOS ---
  const [sports, setSports] = useState([])
  const [sportTitle, setSportTitle] = useState('')
  const [sportDesc, setSportDesc] = useState('')
  const [sportType, setSportType] = useState('Ministerio')
  const [sportDatetime, setSportDatetime] = useState('')
  const [sportHorario, setSportHorario] = useState('')
  const [sportLocalidad, setSportLocalidad] = useState('')
  const [sportDireccion, setSportDireccion] = useState('')
  const [sportComuna, setSportComuna] = useState('')
  const [sportLiderId, setSportLiderId] = useState('')
  const [sportLiderNombre, setSportLiderNombre] = useState('')
  const [sportLat, setSportLat] = useState('')
  const [sportLng, setSportLng] = useState('')
  const [sportMapsUrl, setSportMapsUrl] = useState('')
  const [sportLimitSlots, setSportLimitSlots] = useState(20)
  const [sportNotifyWhatsapp, setSportNotifyWhatsapp] = useState(false)
  const [sportNotifyPwa, setSportNotifyPwa] = useState(true)
  const [notifyingActivityId, setNotifyingActivityId] = useState(null)
  const [editingSportId, setEditingSportId] = useState(null)

  // --- NUEVOS ESTADOS MISIONES ---
  const [adminMisiones, setAdminMisiones] = useState([])
  const [adminMisionesPostulaciones, setAdminMisionesPostulaciones] = useState([])
  const [misionTitulo, setMisionTitulo] = useState('')
  const [misionDestino, setMisionDestino] = useState('')
  const [misionInicio, setMisionInicio] = useState('')
  const [misionFin, setMisionFin] = useState('')
  const [misionCupos, setMisionCupos] = useState(10)
  const [misionDesc, setMisionDesc] = useState('')
  const [misionEstado, setMisionEstado] = useState('abierta')
  const [editingMisionId, setEditingMisionId] = useState(null)
  const [viewingMisionId, setViewingMisionId] = useState(null)

  const [resources, setResources] = useState([])
  const [recursoTitle, setRecursoTitle] = useState('')
  const [recursoDesc, setRecursoDesc] = useState('')
  const [recursoCategory, setRecursoCategory] = useState('Manuales')
  const [recursoFileUrl, setRecursoFileUrl] = useState('')
  const [recursoExternalUrl, setRecursoExternalUrl] = useState('')
  const [recursoDestacado, setRecursoDestacado] = useState(false)
  const [recursoTargetAudience, setRecursoTargetAudience] = useState('visita')
  const [isUploadingResourceFile, setIsUploadingResourceFile] = useState(false)
  const [resourceFileFileName, setResourceFileFileName] = useState('')
  const [showRecursoForm, setShowRecursoForm] = useState(false)
  const [editingRecursoId, setEditingRecursoId] = useState(null)

  // --- NUEVOS ESTADOS MINISTERIOS CRUD ---
  const [minNombre, setMinNombre] = useState('')
  const [minDesc, setMinDesc] = useState('')
  const [minLiderId, setMinLiderId] = useState('')
  const [editingMinId, setEditingMinId] = useState(null)

  // --- NUEVOS ESTADOS CHURCH SETTINGS ---
  const { churchSettings, fetchSettings } = useAuth()
  const [settingsForm, setSettingsForm] = useState({
    name: '',
    logo_url: '',
    address: '',
    phone: '',
    email: '',
    social_facebook: '',
    social_instagram: '',
    social_youtube: '',
    mayordomo_name: '',
    calendar_url: '',
    show_devotional_streak: true
  })
  const [uploadingLogo, setUploadingLogo] = useState(false)

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    setUploadingLogo(true)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `logo-${Math.random()}.${fileExt}`
      const filePath = `${fileName}`

      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = async () => {
          const canvas = document.createElement('canvas')
          const size = Math.min(img.width, img.height)
          canvas.width = 512
          canvas.height = 512
          const ctx = canvas.getContext('2d')

          const sx = (img.width - size) / 2
          const sy = (img.height - size) / 2
          ctx.drawImage(img, sx, sy, size, size, 0, 0, 512, 512)

          canvas.toBlob(async (blob) => {
            if (!blob) {
              setUploadingLogo(false)
              setErrorMessage('Error al procesar la imagen.')
              return
            }

            try {
              const { error: uploadError } = await supabase.storage
                .from('settings')
                .upload(filePath, blob, {
                  contentType: 'image/jpeg'
                })

              if (uploadError) throw uploadError

              const { data: { publicUrl } } = supabase.storage
                .from('settings')
                .getPublicUrl(filePath)

              setSettingsForm(prev => ({ ...prev, logo_url: publicUrl }))
              setSuccessMessage('Logo cargado y recortado correctamente. Recuerda guardar los cambios.')
            } catch (uploadErr) {
              console.error('Error uploading logo:', uploadErr.message)
              setErrorMessage('Error al subir el logotipo a Supabase Storage.')
            } finally {
              setUploadingLogo(false)
            }
          }, 'image/jpeg', 0.9)
        }
        img.src = e.target.result
      }
      reader.readAsDataURL(file)
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al procesar el archivo.')
      setUploadingLogo(false)
    }
  }

  useEffect(() => {
    if (churchSettings) {
      setSettingsForm(churchSettings)
    }
  }, [churchSettings])

  const fetchSportsAdmin = async () => {
    try {
      const { data, error } = await supabase
        .from('sports_activities')
        .select(`
          *,
          sports_registrations (
            id,
            profiles (
              nombre
            )
          )
        `)
        .order('datetime', { ascending: true })
      if (error) throw error
      setSports(data || [])
    } catch (err) {
      console.error('Error fetching sports for admin:', err.message)
    }
  }

  const fetchResourcesAdmin = async () => {
    try {
      const { data, error } = await supabase
        .from('recursos')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      setResources(data || [])
    } catch (err) {
      console.error('Error fetching resources for admin:', err.message)
    }
  }

  const handleUploadResourceFile = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage('El archivo no puede pesar más de 10MB.')
      return
    }

    try {
      setIsUploadingResourceFile(true)
      setErrorMessage('')
      setSuccessMessage('')

      const fileExt = file.name.split('.').pop()
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()
      const fileName = `${Date.now()}_${sanitizedName}.${fileExt}`
      const filePath = `archivos/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('recursos')
        .upload(filePath, file, { upsert: true })

      if (uploadError) {
        if (uploadError.message?.toLowerCase().includes('bucket not found') || uploadError.statusCode === '404') {
          throw new Error('El bucket "recursos" no existe en Supabase Storage. Ejecuta la migración supabase_migration_mvp9_recursos_archivos.sql en el SQL Editor de Supabase o crea un bucket público llamado "recursos" en la consola de Supabase.')
        }
        throw uploadError
      }

      const { data: { publicUrl } } = supabase.storage
        .from('recursos')
        .getPublicUrl(filePath)

      setRecursoFileUrl(publicUrl)
      setResourceFileFileName(file.name)
      setSuccessMessage(`¡Archivo "${file.name}" subido con éxito!`)
    } catch (err) {
      console.error('Error subiendo archivo:', err.message)
      setErrorMessage('Error al subir el archivo: ' + (err.message || 'Inténtelo de nuevo'))
    } finally {
      setIsUploadingResourceFile(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'deportes') {
      fetchSportsAdmin()
    } else if (activeTab === 'recursos') {
      fetchResourcesAdmin()
    }
  }, [activeTab])

  const resetSportForm = () => {
    setSportTitle('')
    setSportDesc('')
    setSportType('Ministerio')
    setSportDatetime('')
    setSportHorario('')
    setSportLocalidad('')
    setSportDireccion('')
    setSportComuna('')
    setSportLiderId('')
    setSportLiderNombre('')
    setSportLat('')
    setSportLng('')
    setSportMapsUrl('')
    setSportLimitSlots(20)
    setSportNotifyWhatsapp(false)
    setSportNotifyPwa(true)
    setEditingSportId(null)
  }

  const handleNotifyActivity = async (activity, { whatsapp = false, pwa = false }) => {
    setNotifyingActivityId(activity.id || 'saving')
    setErrorMessage('')
    const feedbackParts = []

    try {
      if (pwa) {
        const pwaRes = await publishPwaActivityNotification({
          activity,
          userId: user?.id,
          supabase
        })
        if (pwaRes.saved) {
          feedbackParts.push('notificación PWA enviada')
        } else {
          feedbackParts.push('aviso PWA pendiente (ejecuta migración SQL mvp17)')
        }
      }

      if (whatsapp) {
        const waRes = await notifySubscribersAboutActivity(activity, supabase)
        const sent = waRes?.summary?.enviadosExitosamente || 0
        const total = waRes?.summary?.total || 0
        if (total === 0) {
          feedbackParts.push('sin suscriptores WhatsApp con opt-in')
        } else {
          feedbackParts.push(`WhatsApp Kapso enviado a ${sent}/${total} suscriptores`)
        }
      }

      if (feedbackParts.length > 0) {
        setSuccessMessage(`Notificación procesada: ${feedbackParts.join(' · ')}.`)
      }
    } catch (err) {
      console.error('Error notifying activity:', err)
      setErrorMessage(err.message || 'Ocurrió un error enviando la notificación de la actividad.')
    } finally {
      setNotifyingActivityId(null)
    }
  }

  const handleSaveSport = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const combinedPlace =
        [sportLocalidad, sportDireccion, sportComuna].map((v) => v.trim()).filter(Boolean).join(', ') ||
        sportLocalidad.trim()
      const computedMapsUrl =
        sportMapsUrl ||
        buildGoogleMapsUrl({
          lat: sportLat,
          lng: sportLng,
          localidad: sportLocalidad,
          direccion: sportDireccion,
          comuna: sportComuna
        })

      const baseSportData = {
        title: sportTitle.trim(),
        description: sportDesc.trim(),
        sport_type: sportType,
        datetime: new Date(sportDatetime).toISOString(),
        place: combinedPlace,
        limit_slots: parseInt(sportLimitSlots, 10) || 10
      }

      const extendedSportData = {
        ...baseSportData,
        localidad: sportLocalidad.trim(),
        direccion: sportDireccion.trim(),
        comuna: sportComuna.trim(),
        horario: sportHorario.trim(),
        lider_id: sportLiderId || null,
        lider_nombre: sportLiderNombre.trim(),
        lat: sportLat !== '' && sportLat !== null ? Number(sportLat) : null,
        lng: sportLng !== '' && sportLng !== null ? Number(sportLng) : null,
        maps_url: computedMapsUrl || null,
        notify_whatsapp: sportNotifyWhatsapp,
        notify_pwa: sportNotifyPwa
      }

      let savedActivity = null
      let usedFallbackColumns = false

      if (editingSportId) {
        const { data, error } = await supabase
          .from('sports_activities')
          .update(extendedSportData)
          .eq('id', editingSportId)
          .select('*')
          .maybeSingle()

        if (error) {
          const { data: fbData, error: fbError } = await supabase
            .from('sports_activities')
            .update(baseSportData)
            .eq('id', editingSportId)
            .select('*')
            .maybeSingle()
          if (fbError) throw fbError
          savedActivity = { ...extendedSportData, ...(fbData || {}), id: editingSportId }
          usedFallbackColumns = true
        } else {
          savedActivity = data || { ...extendedSportData, id: editingSportId }
        }
      } else {
        const { data, error } = await supabase
          .from('sports_activities')
          .insert(extendedSportData)
          .select('*')
          .maybeSingle()

        if (error) {
          const { data: fbData, error: fbError } = await supabase
            .from('sports_activities')
            .insert(baseSportData)
            .select('*')
            .maybeSingle()
          if (fbError) throw fbError
          savedActivity = { ...extendedSportData, ...(fbData || {}) }
          usedFallbackColumns = true
        } else {
          savedActivity = data || extendedSportData
        }
      }

      const shouldNotify = sportNotifyPwa || sportNotifyWhatsapp
      if (shouldNotify && savedActivity) {
        await handleNotifyActivity(savedActivity, {
          whatsapp: sportNotifyWhatsapp,
          pwa: sportNotifyPwa
        })
      }

      setSuccessMessage(
        `${editingSportId ? '¡Actividad actualizada con éxito!' : '¡Actividad publicada con éxito!'}${
          usedFallbackColumns
            ? ' (Ejecuta la migración SQL mvp17 para guardar mapa, comuna y líder por separado).'
            : ''
        }`
      )

      resetSportForm()
      await fetchSportsAdmin()
    } catch (err) {
      console.error(err)
      setErrorMessage(err.message || 'Error al guardar la actividad.')
    } finally {
      setLoading(false)
    }
  }

  const handleEditSport = (sport) => {
    setEditingSportId(sport.id)
    setSportTitle(sport.title || '')
    setSportDesc(sport.description || '')
    setSportType(ACTIVITY_CATEGORIES.includes(sport.sport_type) ? sport.sport_type : 'Deportes')
    const dt = new Date(sport.datetime)
    const offset = dt.getTimezoneOffset() * 60000
    const localISOTime = new Date(dt.getTime() - offset).toISOString().slice(0, 16)
    setSportDatetime(localISOTime)
    setSportHorario(sport.horario || `${dt.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })} hrs`)
    setSportLocalidad(sport.localidad || sport.place || '')
    setSportDireccion(sport.direccion || '')
    setSportComuna(sport.comuna || '')
    setSportLiderId(sport.lider_id || '')
    setSportLiderNombre(sport.lider_nombre || '')
    setSportLat(sport.lat ?? '')
    setSportLng(sport.lng ?? '')
    setSportMapsUrl(sport.maps_url || '')
    setSportLimitSlots(sport.limit_slots || 10)
    setSportNotifyWhatsapp(false)
    setSportNotifyPwa(false)
  }

  const handleDeleteSport = async (id) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar esta actividad? Se eliminarán todas las inscripciones asociadas.')) return
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const { error } = await supabase
        .from('sports_activities')
        .delete()
        .eq('id', id)
      if (error) throw error
      setSuccessMessage('Actividad eliminada con éxito.')
      await fetchSportsAdmin()
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al eliminar la actividad.')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveRecurso = async (e) => {
    e.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    const fileUrl = (recursoFileUrl || '').trim()
    const extUrl = (recursoExternalUrl || '').trim()

    if (!fileUrl && !extUrl) {
      setErrorMessage('Debes subir un archivo local (PDF/DOCX) o ingresar un enlace externo.')
      return
    }

    setLoading(true)
    try {
      const recursoData = {
        title: recursoTitle,
        description: recursoDesc,
        category: recursoCategory,
        file_url: fileUrl || extUrl,
        external_url: extUrl || null,
        destacado: recursoDestacado,
        target_audience: recursoTargetAudience
      }

      if (editingRecursoId) {
        const { error } = await supabase
          .from('recursos')
          .update(recursoData)
          .eq('id', editingRecursoId)
        
        if (error) {
          if (error.message?.includes('external_url')) {
            delete recursoData.external_url
            const { error: retryErr } = await supabase
              .from('recursos')
              .update(recursoData)
              .eq('id', editingRecursoId)
            if (retryErr) throw retryErr
          } else {
            throw error
          }
        }
        setSuccessMessage('¡Recurso actualizado con éxito!')
      } else {
        const { error } = await supabase
          .from('recursos')
          .insert(recursoData)

        if (error) {
          if (error.message?.includes('external_url')) {
            delete recursoData.external_url
            const { error: retryErr } = await supabase
              .from('recursos')
              .insert(recursoData)
            if (retryErr) throw retryErr
          } else {
            throw error
          }
        }
        setSuccessMessage('¡Recurso publicado con éxito!')

        notifySubscribersAboutResource(recursoTitle, recursoCategory, supabase)
          .then(res => console.log('Notificación WhatsApp de recurso enviada:', res))
          .catch(err => console.error('Error enviando WhatsApp de recurso:', err))
      }

      setRecursoTitle('')
      setRecursoDesc('')
      setRecursoCategory('Manuales')
      setRecursoFileUrl('')
      setRecursoExternalUrl('')
      setResourceFileFileName('')
      setRecursoDestacado(false)
      setRecursoTargetAudience('visita')
      setEditingRecursoId(null)
      setShowRecursoForm(false)
      await fetchResourcesAdmin()
    } catch (err) {
      console.error('Error saving resource:', err)
      setErrorMessage(err.message || 'Error al guardar el recurso.')
    } finally {
      setLoading(false)
    }
  }

  const handleEditRecurso = (res) => {
    setEditingRecursoId(res.id)
    setRecursoTitle(res.title)
    setRecursoDesc(res.description)
    setRecursoCategory(res.category)
    setRecursoFileUrl(res.file_url || '')
    setRecursoExternalUrl(res.external_url || '')
    setResourceFileFileName('')
    setRecursoDestacado(res.destacado || false)
    setRecursoTargetAudience(res.target_audience || 'visita')
    setShowRecursoForm(true)
  }

  // --- HANDLERS CHURCH SETTINGS ---
  const handleSaveChurchSettings = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const { error } = await supabase.from('church_settings').upsert({ id: 1, ...settingsForm })
      if (error) throw error
      setSuccessMessage('Configuración global guardada con éxito.')
      await fetchSettings() // Update global app state
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al guardar configuración global.')
    } finally {
      setLoading(false)
    }
  }

  // --- HANDLERS MINISTERIOS ---
  const handleSaveMinisterio = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const payload = {
        nombre: minNombre,
        descripcion: minDesc,
        lider_id: minLiderId || null
      }
      if (editingMinId) {
        const { error } = await supabase.from('ministerios').update(payload).eq('id', editingMinId)
        if (error) throw error
        setSuccessMessage('Ministerio actualizado con éxito.')
      } else {
        const { error } = await supabase.from('ministerios').insert(payload)
        if (error) throw error
        setSuccessMessage('Ministerio creado con éxito.')
      }
      setMinNombre(''); setMinDesc(''); setMinLiderId(''); setEditingMinId(null)
      await loadAdminData() // refresh ministerios
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al guardar ministerio.')
    } finally {
      setLoading(false)
    }
  }

  const handleEditMinisterio = (min) => {
    setEditingMinId(min.id)
    setMinNombre(min.nombre)
    setMinDesc(min.descripcion || '')
    setMinLiderId(min.lider_id || '')
  }

  const handleDeleteMinisterio = async (id) => {
    if (!window.confirm('¿Eliminar este ministerio?')) return
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const { error } = await supabase.from('ministerios').delete().eq('id', id)
      if (error) throw error
      setSuccessMessage('Ministerio eliminado.')
      await loadAdminData()
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al eliminar ministerio.')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteRecurso = async (id) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este recurso?')) return
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const { error } = await supabase
        .from('recursos')
        .delete()
        .eq('id', id)
      if (error) throw error
      setSuccessMessage('Recurso eliminado con éxito.')
      await fetchResourcesAdmin()
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al eliminar el recurso.')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateUserRole = async (userId, newRole) => {
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ rol: newRole })
        .eq('id', userId)
      if (error) throw error
      setSuccessMessage('¡Rol de usuario actualizado con éxito!')
      await loadAdminData()
    } catch (err) {
      console.error(err)
      setErrorMessage(err.message || 'Error al actualizar el rol de usuario.')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteUser = async (profile) => {
    if (profile.id === user.id || profile.rol === 'pastor_admin') return
    const confirmed = window.confirm(
      `¿Eliminar permanentemente la cuenta de ${profile.nombre} (${profile.email})? También se eliminarán sus datos asociados. Esta acción no se puede deshacer.`
    )
    if (!confirmed) return

    setDeletingUserId(profile.id)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      if (!session?.access_token) throw new Error('Tu sesión expiró. Inicia sesión nuevamente.')

      const response = await fetch('/api/delete-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ userId: profile.id })
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'No se pudo eliminar la cuenta.')

      setProfiles((previous) => previous.filter((item) => item.id !== profile.id))
      if (selectedUser?.id === profile.id) setSelectedUser(null)
      setSuccessMessage(`Se eliminó la cuenta de ${profile.nombre}.`)
    } catch (err) {
      console.error('Error deleting user:', err)
      setErrorMessage(err.message || 'No se pudo eliminar la cuenta.')
    } finally {
      setDeletingUserId(null)
    }
  }

  const handleToggleDevotionalStreak = async () => {
    const showDevotionalStreak = settingsForm.show_devotional_streak !== false
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const { error } = await supabase
        .from('church_settings')
        .upsert({ id: 1, ...settingsForm, show_devotional_streak: !showDevotionalStreak })
      if (error) throw error
      setSettingsForm((previous) => ({ ...previous, show_devotional_streak: !showDevotionalStreak }))
      await fetchSettings()
      setSuccessMessage(`Racha devocional ${showDevotionalStreak ? 'desactivada' : 'activada'}.`)
    } catch (err) {
      console.error('Error updating devotional streak setting:', err)
      setErrorMessage('No se pudo actualizar la configuración de la racha devocional.')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleVisibility = async (moduleKey, currentStatus) => {
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const labelMap = {
        devocional: 'Devocional Diario',
        archive: 'Historial de Devocionales',
        misiones: 'Misiones',
        escuela: 'Escuela de Líderes',
        deportes: 'Actividades',
        recursos: 'Biblioteca de Recursos',
        calendario: 'Calendario Oficial'
      }

      const { error } = await supabase
        .from('module_visibility')
        .upsert({
          module_key: moduleKey,
          label: labelMap[moduleKey] || moduleKey,
          is_public: !currentStatus
        }, { onConflict: 'module_key' })

      if (error) throw error
      setSuccessMessage(`¡Visibilidad del módulo actualizada con éxito!`)
      await refreshVisibility()
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al actualizar la visibilidad del módulo.')
    } finally {
      setLoading(false)
    }
  }

  const fetchMisionesAdmin = async () => {
    try {
      const { data, error } = await supabase
        .from('misiones')
        .select('*')
        .order('fecha_inicio', { ascending: false })
      if (error) throw error
      setAdminMisiones(data || [])
    } catch (err) {
      console.error('Error fetching misiones admin:', err.message)
    }
  }

  const handleSaveMision = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const misionData = {
        titulo: misionTitulo,
        destino: misionDestino,
        fecha_inicio: misionInicio,
        fecha_fin: misionFin,
        cupos: parseInt(misionCupos),
        descripcion: misionDesc,
        estado: misionEstado
      }

      if (editingMisionId) {
        const { error } = await supabase.from('misiones').update(misionData).eq('id', editingMisionId)
        if (error) throw error
        setSuccessMessage('Viaje misionero actualizado con éxito')
      } else {
        const { error } = await supabase.from('misiones').insert(misionData)
        if (error) throw error
        setSuccessMessage('Viaje misionero publicado con éxito')
      }

      // Reset
      setMisionTitulo(''); setMisionDestino(''); setMisionInicio(''); setMisionFin('')
      setMisionCupos(10); setMisionDesc(''); setMisionEstado('abierta'); setEditingMisionId(null)
      await fetchMisionesAdmin()
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al guardar el viaje misionero.')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteMision = async (id) => {
    if (!window.confirm('¿Seguro que deseas eliminar este viaje misionero y todas sus postulaciones?')) return
    try {
      setLoading(true)
      const { error } = await supabase.from('misiones').delete().eq('id', id)
      if (error) throw error
      setSuccessMessage('Viaje eliminado con éxito')
      await fetchMisionesAdmin()
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al eliminar viaje.')
    } finally {
      setLoading(false)
    }
  }

  const handleEditMision = (mision) => {
    setEditingMisionId(mision.id)
    setMisionTitulo(mision.titulo)
    setMisionDestino(mision.destino)
    setMisionInicio(mision.fecha_inicio)
    setMisionFin(mision.fecha_fin)
    setMisionCupos(mision.cupos)
    setMisionDesc(mision.descripcion || '')
    setMisionEstado(mision.estado)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleViewPostulantes = async (misionId) => {
    setViewingMisionId(misionId)
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('misiones_postulaciones')
        .select('*, profiles:user_id(nombre, email, tel)')
        .eq('mision_id', misionId)
        .order('created_at', { ascending: false })
      if (error) throw error
      setAdminMisionesPostulaciones(data || [])
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al cargar postulantes.')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdatePostulacion = async (postulacionId, newState) => {
    try {
      const { error } = await supabase
        .from('misiones_postulaciones')
        .update({ estado: newState })
        .eq('id', postulacionId)
      if (error) throw error

      // Update local state
      setAdminMisionesPostulaciones(prev =>
        prev.map(p => p.id === postulacionId ? { ...p, estado: newState } : p)
      )
    } catch (err) {
      console.error(err)
      alert('Error al actualizar el estado de la postulación')
    }
  }

  // Cargar datos administrativos generales
  const loadAdminData = async () => {
    if (!isPastorAdmin) return
    try {
      setLoading(true)

      // 1. Obtener perfiles de usuarios
      const { data: profs, error: profsErr } = await supabase
        .from('profiles')
        .select('*, celulas:celula_id(nombre), ministerios:ministerio_id(nombre)')
        .order('nombre')
      if (profsErr) throw profsErr
      setProfiles(profs || [])

      // 2. Obtener células
      const { data: cels, error: celsErr } = await supabase
        .from('celulas')
        .select('*')
        .order('nombre')
      if (celsErr) throw celsErr
      setCelulas(cels || [])

      // 3. Obtener ministerios
      const { data: mins, error: minsErr } = await supabase
        .from('ministerios')
        .select('*')
        .order('nombre')
      if (minsErr) throw minsErr
      setMinisterios(mins || [])

      // 4. Obtener alertas no resueltas
      const { data: alrts, error: alrtsErr } = await supabase
        .from('people_alerts')
        .select('*, profiles:user_id(nombre)')
        .eq('resuelta', false)
        .order('created_at', { ascending: false })

      if (!alrtsErr) {
        setUnresolvedAlerts(alrts || [])
      }

      await fetchMisionesAdmin()
      await fetchAdminDevocionales()

    } catch (err) {
      console.error('Error loading admin data:', err.message)
      setErrorMessage('No se pudieron cargar los datos de administración.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAdminData()
  }, [isPastorAdmin])

  // Polling periódico para buscar archivos nuevos en Supabase Storage
  useEffect(() => {
    if (activeTab === 'devocional') {
      fetchStorageFiles(false)
      const timer = setInterval(() => {
        fetchStorageFiles(false)
      }, 45000) // Revisa cada 45 segundos
      return () => clearInterval(timer)
    }
  }, [activeTab, adminDevocionales.length])

  // Listar archivos .md en Supabase Storage
  const fetchStorageFiles = async (showLoading = true) => {
    try {
      if (showLoading) setLoadingStorage(true)
      
      let bucketToUse = 'devocionales_md'
      let { data, error } = await supabase.storage.from('devocionales_md').list('', {
        sortBy: { column: 'created_at', order: 'desc' }
      })

      // Fallback a 'devocionales' si 'devocionales_md' no tiene archivos o arroja error
      if (error || !data || data.length === 0) {
        const fallback = await supabase.storage.from('devocionales').list('', {
          sortBy: { column: 'created_at', order: 'desc' }
        })
        if (!fallback.error && fallback.data && fallback.data.length > 0) {
          bucketToUse = 'devocionales'
          data = fallback.data
        }
      }

      setStorageBucketName(bucketToUse)

      // Filtrar archivos .md o devocionales
      const mdFiles = (data || []).filter(f => 
        f.name && (f.name.toLowerCase().endsWith('.md') || f.name.toLowerCase().includes('devocional'))
      )
      setStorageFiles(mdFiles)
      setLastStorageSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }))

      // Detectar cuántos archivos están pendientes de importar comparando fechas
      const loadedDates = new Set(adminDevocionales.map(d => d.fecha_asignada || d.sermon_fecha).filter(Boolean))
      const pending = mdFiles.filter(f => {
        const dateMatch = f.name.match(/(\d{4}[-/]\d{2}[-/]\d{2})|(\d{2}[-/]\d{2}[-/]\d{4})/)
        if (!dateMatch) return true
        let fileDate = dateMatch[0].replace(/\//g, '-')
        if (fileDate.match(/^\d{2}-\d{2}-\d{4}$/)) {
          const [d, m, y] = fileDate.split('-')
          fileDate = `${y}-${m}-${d}`
        }
        return !loadedDates.has(fileDate)
      })
      setNewFilesCount(pending.length)

    } catch (err) {
      console.warn('Error fetching storage files:', err.message)
    } finally {
      if (showLoading) setLoadingStorage(false)
    }
  }

  // Descargar y procesar archivo .md de Supabase Storage
  const handleLoadStorageFile = async (file) => {
    setSelectedStorageFile(file)
    setLoadingFileContent(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      // 1. Descargar el archivo
      const { data, error } = await supabase.storage.from(storageBucketName).download(file.name)
      if (error) throw error

      // 2. Extraer texto
      const text = await data.text()
      setRawMarkdownDevocional(text)

      // 3. Parsear con devocionalParser
      const parsed = parseDevocionalSemanal(text)
      setParsedWeeklyPreview(parsed)
      if (parsed.semana) setSemana(parsed.semana)

      setSuccessMessage(`Archivo "${file.name}" cargado con éxito (${parsed.days.length} días detectados).`)
    } catch (err) {
      console.error(err)
      setErrorMessage(`Error al leer archivo ${file.name}: ${err.message}`)
    } finally {
      setLoadingFileContent(false)
    }
  }

  // Crear Devocional
  const handleCreateDevotional = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const { error } = await supabase
        .from('devocionales')
        .insert({
          semana: parseInt(semana),
          titulo,
          texto_biblico: textoBiblico,
          reflexion,
          oracion,
          published_at: new Date().toISOString()
        })

      if (error) throw error

      setSuccessMessage('¡Devocional publicado con éxito en la aplicación!')

      // Disparar notificaciones por WhatsApp a miembros con opt-in activo (según SDD-03)
      notifySubscribersAboutDevocional(titulo, supabase)
        .then(res => console.log('Notificación WhatsApp devocional enviada:', res))
        .catch(err => console.error('Error enviando WhatsApp devocional:', err))

      setTitulo('')
      setTextoBiblico('')
      setReflexion('')
      setOracion('')
      await fetchAdminDevocionales()
    } catch (err) {
      console.error(err)
      setErrorMessage('Ocurrió un error al publicar el devocional.')
    } finally {
      setLoading(false)
    }
  }

  // Cargar lista completa de Devocionales
  const fetchAdminDevocionales = async () => {
    try {
      setLoadingDevocionales(true)
      const { data, error } = await supabase
        .from('devocionales')
        .select('*')
        .order('semana', { ascending: false })
        .order('dia_numero', { ascending: true })
        .order('fecha_asignada', { ascending: true })

      if (error) throw error
      setAdminDevocionales(data || [])
      if (data && data.length > 0) {
        setSelectedDevocionalSemana(prev => (prev !== null ? prev : data[0].semana))
      }
    } catch (err) {
      console.error('Error fetching admin devocionales:', err.message)
    } finally {
      setLoadingDevocionales(false)
    }
  }

  // Publicar devocional semanal completo (7 días) parseado
  const handlePublishWeeklyParsed = async () => {
    if (!parsedWeeklyPreview || !parsedWeeklyPreview.days || parsedWeeklyPreview.days.length === 0) {
      setErrorMessage('No se han detectado días válidos en el texto. Asegúrate de incluir los bloques con ## Lunes · Día 1, etc.')
      return
    }

    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const daysToInsert = parsedWeeklyPreview.days.map(d => ({
        semana: d.semana,
        fecha_asignada: d.fecha_asignada,
        dia_nombre: d.dia_nombre,
        dia_numero: d.dia_numero,
        titulo: d.titulo,
        texto_biblico: d.texto_biblico,
        reflexion: d.reflexion,
        gratitud_pregunta: d.gratitud_pregunta,
        oracion: d.oracion,
        accion: d.accion,
        sermon_titulo: d.sermon_titulo,
        sermon_predicador: d.sermon_predicador,
        sermon_fecha: d.sermon_fecha,
        sermon_texto_base: d.sermon_texto_base,
        sermon_version: d.sermon_version,
        published_at: new Date().toISOString()
      }))

      const { error } = await supabase
        .from('devocionales')
        .insert(daysToInsert)

      if (error) throw error

      setSuccessMessage(`¡Los ${daysToInsert.length} devocionales de la Semana ${parsedWeeklyPreview.semana} fueron publicados exitosamente en la aplicación!`)
      setSelectedDevocionalSemana(parsedWeeklyPreview.semana)
      setRawMarkdownDevocional('')
      setParsedWeeklyPreview(null)
      setDevocionalSubTab('list')
      await fetchAdminDevocionales()

      // Notificar por WhatsApp
      notifySubscribersAboutDevocional(parsedWeeklyPreview.sermonTitulo || `Devocional Semana ${parsedWeeklyPreview.semana}`, supabase)
        .then(res => console.log('Notificación WhatsApp devocional enviada:', res))
        .catch(err => console.error('Error enviando WhatsApp devocional:', err))

    } catch (err) {
      console.error(err)
      setErrorMessage('Error al publicar: ' + (err.message || 'Verifica la estructura de la base de datos'))
    } finally {
      setLoading(false)
    }
  }

  // Guardar edición de un devocional individual
  const handleSaveEditDevocional = async (e) => {
    e.preventDefault()
    if (!editingDevocional) return
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const { error } = await supabase
        .from('devocionales')
        .update({
          titulo: editingDevocional.titulo,
          texto_biblico: editingDevocional.texto_biblico,
          reflexion: editingDevocional.reflexion,
          gratitud_pregunta: editingDevocional.gratitud_pregunta,
          oracion: editingDevocional.oracion,
          accion: editingDevocional.accion,
          dia_nombre: editingDevocional.dia_nombre,
          dia_numero: editingDevocional.dia_numero,
          fecha_asignada: editingDevocional.fecha_asignada
        })
        .eq('id', editingDevocional.id)

      if (error) throw error
      setSuccessMessage('Devocional actualizado exitosamente.')
      setEditingDevocional(null)
      await fetchAdminDevocionales()
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al actualizar devocional: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  // Eliminar un devocional
  const handleDeleteDevocional = async (id) => {
    if (!window.confirm('¿Seguro que deseas eliminar este devocional?')) return
    try {
      const { error } = await supabase
        .from('devocionales')
        .delete()
        .eq('id', id)
      if (error) throw error
      setSuccessMessage('Devocional eliminado con éxito.')
      await fetchAdminDevocionales()
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al eliminar devocional: ' + err.message)
    }
  }

  // Guardar corrección general del Sermón de la Semana (para los 7 días)
  const handleSaveWeekSermonInfo = async (e) => {
    e.preventDefault()
    if (!editingWeekInfo) return
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const { error } = await supabase
        .from('devocionales')
        .update({
          sermon_titulo: editingWeekInfo.sermon_titulo,
          sermon_predicador: editingWeekInfo.sermon_predicador,
          sermon_fecha: editingWeekInfo.sermon_fecha,
          sermon_texto_base: editingWeekInfo.sermon_texto_base,
          sermon_version: editingWeekInfo.sermon_version
        })
        .eq('semana', editingWeekInfo.semana)

      if (error) throw error
      setSuccessMessage(`Datos del sermón de la Semana ${editingWeekInfo.semana} actualizados para todos sus días.`)
      setEditingWeekInfo(null)
      await fetchAdminDevocionales()
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al actualizar sermón: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  // Cargar sub-datos de la ficha seleccionada en CRM (Clases y Notas)
  const handleSelectUserCRM = async (member) => {
    setSelectedUser(member)
    setCrmTab('info')
    setSelectedUserSpiritual(null)
    setPastoralNotes([])
    setNewNote('')
    setShowAlertForm(false)
    setAlertDesc('')

    try {
      setLoadingSubData(true)

      // 1. Cargar progreso de discipulado
      const { data: spData, error: spErr } = await supabase
        .from('spiritual_records')
        .select('*')
        .eq('user_id', member.id)
        .maybeSingle()

      if (spErr) throw spErr
      setSelectedUserSpiritual(spData || {
        user_id: member.id,
        bautizado: false,
        fecha_bautismo: null,
        conectar: false,
        crecer: false,
        intro_lid: false,
        dones: false,
        aplicadas: false
      })

      // 2. Cargar notas pastorales privadas
      const { data: notes, error: notesErr } = await supabase
        .from('pastoral_notes')
        .select('*, author:author_id(nombre)')
        .eq('user_id', member.id)
        .order('created_at', { ascending: false })

      if (!notesErr) {
        setPastoralNotes(notes || [])
      }

    } catch (err) {
      console.error('Error fetching sub-data for member:', err.message)
    } finally {
      setLoadingSubData(false)
    }
  }

  // Guardar Cambios en la Ficha del Miembro (Info, Célula, Ministerio, Mentor)
  const handleUpdateMemberConfig = async (e) => {
    e.preventDefault()
    if (!selectedUser) return
    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      // 1. Actualizar perfil básico
      const { error: profErr } = await supabase
        .from('profiles')
        .update({
          rol: selectedUser.rol,
          cargo: selectedUser.cargo || 'Miembro',
          celula_id: selectedUser.celula_id || null,
          ministerio_id: selectedUser.ministerio_id || null,
          mentor_id: selectedUser.mentor_id || null,
          tel: selectedUser.tel,
          direccion: selectedUser.direccion,
          como_llego: selectedUser.como_llego
        })
        .eq('id', selectedUser.id)

      if (profErr) throw profErr

      // 2. Actualizar registro espiritual
      if (selectedUserSpiritual) {
        const { error: spErr } = await supabase
          .from('spiritual_records')
          .upsert(selectedUserSpiritual)

        if (spErr) throw spErr
      }

      setSuccessMessage(`¡Miembro ${selectedUser.nombre} actualizado con éxito!`)
      setSelectedUser(null)
      await loadAdminData() // Recargar listado
    } catch (err) {
      console.error(err)
      setErrorMessage('Ocurrió un error al actualizar el miembro.')
    } finally {
      setLoading(false)
    }
  }

  // Subir Avatar de un Miembro (Admin)
  const handleAdminAvatarUpload = async (event, memberId) => {
    try {
      setIsUploadingAdminAvatar(true)
      setErrorMessage('')

      const file = event.target.files[0]
      if (!file) return

      if (file.size > 2 * 1024 * 1024) {
        setErrorMessage('La imagen no puede pesar más de 2MB')
        return
      }

      const fileExt = file.name.split('.').pop()
      const fileName = `${memberId}-${Math.random()}.${fileExt}`
      const filePath = `${fileName}`

      // Upload to Storage
      let { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      // Update Profile
      const { error: updateErr } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', memberId)

      if (updateErr) throw updateErr

      setSuccessMessage('Foto de perfil actualizada con éxito.')

      // Update selectedUser locally to reflect changes
      setSelectedUser(prev => ({ ...prev, avatar_url: publicUrl }))
      await loadAdminData() // Refresh lists

    } catch (error) {
      console.error(error)
      setErrorMessage('Error subiendo la imagen: ' + error.message)
    } finally {
      setIsUploadingAdminAvatar(false)
      // reset input
      event.target.value = ''
    }
  }

  // Crear una Nota Pastoral Privada
  const handleAddPastoralNote = async (e) => {
    e.preventDefault()
    if (!selectedUser || !newNote.trim()) return
    setLoadingSubData(true)

    try {
      const { error } = await supabase
        .from('pastoral_notes')
        .insert({
          user_id: selectedUser.id,
          author_id: user.id,
          content: newNote.trim()
        })

      if (error) throw error

      setNewNote('')
      // Recargar notas
      const { data: notes } = await supabase
        .from('pastoral_notes')
        .select('*, author:author_id(nombre)')
        .eq('user_id', selectedUser.id)
        .order('created_at', { ascending: false })

      setPastoralNotes(notes || [])
    } catch (err) {
      console.error('Error adding note:', err.message)
      setErrorMessage('No se pudo guardar la nota pastoral.')
    } finally {
      setLoadingSubData(false)
    }
  }

  // Crear una Alerta de Seguimiento Pastoral
  const handleAddAlert = async (e) => {
    e.preventDefault()
    if (!selectedUser || !alertDesc.trim()) return
    setLoadingSubData(true)

    try {
      const { error } = await supabase
        .from('people_alerts')
        .insert({
          user_id: selectedUser.id,
          tipo: alertTipo,
          descripcion: alertDesc.trim(),
          resuelta: false,
          created_by: user.id
        })

      if (error) throw error

      setAlertDesc('')
      setShowAlertForm(false)
      setSuccessMessage('Alerta de seguimiento creada.')
      await loadAdminData()
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al crear alerta.')
    } finally {
      setLoadingSubData(false)
    }
  }

  // Marcar Alerta Global como Resuelta
  const handleResolveAlert = async (alertId) => {
    try {
      const { error } = await supabase
        .from('people_alerts')
        .update({ resuelta: true })
        .eq('id', alertId)

      if (error) throw error

      setSuccessMessage('Alerta resuelta con éxito.')
      await loadAdminData()
    } catch (err) {
      console.error(err)
      setErrorMessage('Error al resolver la alerta.')
    }
  }

  // Exportar Catastro en Formato CSV
  const handleExportCSV = () => {
    if (profiles.length === 0) return

    const confirmedExport = window.confirm(
      'Aviso Ley N° 21.719 (Chile): Este archivo contiene datos personales, teléfonos (fonos) y direcciones de miembros. Su uso es estrictamente pastoral e interno; está prohibido compartirlo con terceros. ¿Confirmas la exportación?'
    )
    if (!confirmedExport) return

    const headers = [
      'Nombre',
      'Email',
      'Telefono',
      'Direccion',
      'Rol',
      'Cargo',
      'Celula',
      'Ministerio',
      'Consentimiento Privacidad',
      'Opt-in WhatsApp',
      'Fecha Registro'
    ]

    const rows = profiles.map((p) => [
      p.nombre || '',
      p.email || '',
      p.tel || '',
      p.direccion || '',
      p.rol || '',
      p.cargo || 'Miembro',
      p.celulas?.nombre || 'Ninguna',
      p.ministerios?.nombre || 'Ninguno',
      p.privacy_consent ? 'Sí' : 'Pendiente',
      p.whatsapp_optin ? 'Sí' : 'No',
      new Date(p.created_at).toLocaleDateString('es-CL')
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `catastro_miembros_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Filtrar lista de perfiles
  const filteredProfiles = profiles.filter((p) => {
    const matchesSearch =
      p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesRol = filterRol ? p.rol === filterRol : true
    const matchesCelula = filterCelula ? p.celula_id === parseInt(filterCelula) : true
    const matchesMinisterio = filterMinisterio ? p.ministerio_id === parseInt(filterMinisterio) : true

    return matchesSearch && matchesRol && matchesCelula && matchesMinisterio
  })

  // Estadísticas básicas
  const statsTotal = profiles.length
  const statsMiembros = profiles.filter(p => p.rol === 'miembro').length
  const statsLideres = profiles.filter(p => p.rol === 'lider').length
  const statsPastores = profiles.filter(p => p.rol === 'pastor_admin').length

  if (!isPastorAdmin) {
    return (
      <div className="glass-rose p-8 rounded-3xl text-center max-w-xl mx-auto my-12 border border-rose-500/20">
        <ShieldAlert className="w-16 h-16 text-rose-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold font-display text-slate-900 dark:text-white mb-2">Acceso Denegado</h3>
        <p className="text-rose-300/80 text-sm">
          Esta zona es de carácter restringido y solo está disponible para los Pastores y Administradores de la Iglesia Bautista Vida Nueva.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display text-slate-900 dark:text-white tracking-tight">Panel de Administración</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Gestión pastoral integral, publicaciones y estadísticas del ministerio.</p>
        </div>

        {/* Exportador */}
        <button
          onClick={handleExportCSV}
          className="flex items-center space-x-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/25 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all active:scale-95 shrink-0 self-start sm:self-center"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Exportar Catastro CSV</span>
        </button>
      </div>

      {/* CONTENEDOR PRINCIPAL: SIDEBAR EN ESCRITORIO, TOP BAR EN MÓVIL */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        
        {/* NAVEGACIÓN PRINCIPAL DEL PANEL ADMINISTRADOR */}
        <div className="w-full lg:w-56 xl:w-64 shrink-0 bg-slate-100/80 dark:bg-slate-900/60 p-3 rounded-2xl lg:rounded-3xl border border-slate-200 dark:border-slate-800 lg:sticky lg:top-8 space-y-2 lg:space-y-4">
          <div className="flex items-center justify-between lg:justify-center px-2 pt-0.5 pb-1 lg:pb-0 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <span className="lg:hidden">Menú de Gestión Pastoral</span>
            <span className="hidden lg:inline text-center leading-tight">Menú de Gestión<br/>Pastoral</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-2">
            {[
              { id: 'devocional', label: 'Devocional', icon: BookOpen },
              { id: 'deportes', label: 'Actividades', icon: Calendar },
              { id: 'recursos', label: 'Recursos', icon: FileText },
              { id: 'crm', label: 'CRM Pastoral', icon: UserCheck },
              { id: 'usuarios', label: 'Usuarios', icon: Users },
              { id: 'ministerios_crud', label: 'Ministerios', icon: Award },
              { id: 'metricas', label: 'Métricas', icon: Activity, count: unresolvedAlerts.length },
              { id: 'configuracion', label: 'Ajustes', icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id)
                    setSelectedUser(null)
                  }}
                  className={`flex items-center justify-center lg:justify-start space-x-3 px-3 lg:px-4 py-2.5 lg:py-3 rounded-xl text-xs font-bold transition-all duration-200 ${active
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/30 ring-2 ring-indigo-500/50 lg:scale-105'
                    : 'bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200/60 dark:border-slate-800 lg:border-transparent lg:hover:border-slate-200/60 lg:dark:hover:border-slate-800/60'
                    }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-indigo-400'}`} />
                  <span className="truncate">{tab.label}</span>
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className={`ml-auto px-1.5 py-0.5 rounded-full text-[9px] font-black ${active ? 'bg-rose-500 text-white' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'}`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* CONTENIDO PRINCIPAL */}
        <div className="flex-1 w-full min-w-0 space-y-8">
          
          {/* Alertas */}
      {successMessage && (
        <div className="glass-emerald flex items-center space-x-2 p-4 rounded-xl text-emerald-300 text-sm">
          <CheckCircle className="w-5 h-5 shrink-0 text-emerald-400" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="glass-rose flex items-start space-x-2 p-4 rounded-xl text-rose-300 text-sm">
          <ShieldAlert className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* TAB 1: GESTIÓN PASTORAL DE DEVOCIONALES */}
      {activeTab === 'devocional' && (() => {
        const availableWeeks = Array.from(new Set(adminDevocionales.map(d => d.semana).filter(Boolean))).sort((a, b) => b - a)
        const currentWeekDevotionals = adminDevocionales.filter(d => d.semana === selectedDevocionalSemana)
        const sermonInfo = currentWeekDevotionals.find(d => d.sermon_titulo) || currentWeekDevotionals[0] || {}

        const filteredStorageFiles = storageFiles.filter(f => 
          !searchStorageTerm || f.name.toLowerCase().includes(searchStorageTerm.toLowerCase())
        )

        return (
          <div className="space-y-6">
            {/* Cabecera y Sub-Navegación */}
            <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-850 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold font-display text-slate-900 dark:text-white flex items-center space-x-2">
                  <BookOpen className="w-5 h-5 text-emerald-500" />
                  <span>Devocionales Semanales (Formato Libro de Bolsillo)</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Revisa, aprueba, corrige y sincroniza desde Storage los 7 devocionales de cada semana.
                </p>
              </div>

              {/* Sub-Pestañas */}
              <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setDevocionalSubTab('list')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    devocionalSubTab === 'list'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Devocionales Cargados</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDevocionalSubTab('storage')
                    fetchStorageFiles(true)
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all relative ${
                    devocionalSubTab === 'storage'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Storage (.md)</span>
                  {newFilesCount > 0 && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 ring-2 ring-amber-400/30 animate-pulse"></span>
                  )}
                </button>
              </div>
            </div>

            {/* AVISO INFORMATIVO DE AUDIO DESACTIVADO TEMPORALMENTE */}
            <div className="bg-slate-100/80 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  <strong>Flujo actual:</strong> Carga y sincronización mediante archivos <code>.md</code> en Supabase Storage o importación de texto. La carga de audio directo queda reservada para una próxima versión.
                </span>
              </div>
            </div>

            {/* VISTA 1: DEVOCIONALES CARGADOS EN LA SEMANA (CON MODIFICACIÓN PASTORAL) */}
            {devocionalSubTab === 'list' && (
              <div className="space-y-5">
                {/* Selector de Semana y Resumen */}
                <div className="glass rounded-3xl p-5 border border-slate-200 dark:border-slate-850 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Semana:</span>
                    {availableWeeks.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {availableWeeks.map(wk => (
                          <button
                            key={wk}
                            onClick={() => setSelectedDevocionalSemana(wk)}
                            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              selectedDevocionalSemana === wk
                                ? 'bg-[#183328] text-white ring-2 ring-emerald-500/30'
                                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
                            }`}
                          >
                            Semana {wk}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-amber-500 font-medium">Aún no hay devocionales en la base de datos</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
                    <button
                      type="button"
                      onClick={() => fetchAdminDevocionales()}
                      disabled={loadingDevocionales}
                      className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs px-3 py-2 rounded-xl transition-all cursor-pointer"
                      title="Refrescar lista"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingDevocionales ? 'animate-spin' : ''}`} />
                      <span>Refrescar</span>
                    </button>

                    {currentWeekDevotionals.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const titleToSend = sermonInfo.sermon_titulo || `Devocional Semanal IBVN (Semana ${selectedDevocionalSemana})`
                          notifySubscribersAboutDevocional(titleToSend, supabase)
                            .then(() => setSuccessMessage(`Notificación enviada por WhatsApp a suscriptores sobre la Semana ${selectedDevocionalSemana}`))
                            .catch(e => setErrorMessage('Error al enviar WhatsApp: ' + e.message))
                        }}
                        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-all shadow-xs cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Notificar por WhatsApp</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Banner de Información del Sermón Base con Opción de Edición */}
                {currentWeekDevotionals.length > 0 && (
                  <div className="bg-[#183328] text-white rounded-3xl p-5 border border-emerald-900/40 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300">
                        Sermón Base de la Semana {selectedDevocionalSemana}
                      </span>
                      <h4 className="text-base sm:text-lg font-bold font-serif text-white">
                        {sermonInfo.sermon_titulo || 'Devocional Semanal IBVN'}
                      </h4>
                      <p className="text-xs text-emerald-200/80">
                        {sermonInfo.sermon_fecha ? `Fecha: ${sermonInfo.sermon_fecha} · ` : ''}
                        {sermonInfo.sermon_predicador ? `${sermonInfo.sermon_predicador} · ` : ''}
                        {sermonInfo.sermon_texto_base ? `Pasaje: ${sermonInfo.sermon_texto_base} · ` : ''}
                        {sermonInfo.sermon_version || 'LBLA'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingWeekInfo({
                          semana: selectedDevocionalSemana,
                          sermon_titulo: sermonInfo.sermon_titulo || '',
                          sermon_predicador: sermonInfo.sermon_predicador || 'Pastor IBVN',
                          sermon_fecha: sermonInfo.sermon_fecha || '',
                          sermon_texto_base: sermonInfo.sermon_texto_base || '',
                          sermon_version: sermonInfo.sermon_version || 'LBLA'
                        })}
                        className="bg-emerald-800/60 hover:bg-emerald-700/60 text-white text-xs font-semibold px-3 py-1.5 rounded-xl border border-emerald-600/40 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        title="Modificar los datos generales del sermón para todos los días de esta semana"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Editar Sermón Base</span>
                      </button>

                      <div className="bg-emerald-950/60 border border-emerald-700/40 px-3.5 py-1.5 rounded-xl shrink-0">
                        <span className="text-xs font-bold text-emerald-200">
                          {currentWeekDevotionals.length} de 7 días cargados
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Lista de Tarjetas de los 7 Días con Edición Directa */}
                {loadingDevocionales ? (
                  <div className="p-12 text-center">
                    <Loader className="w-8 h-8 animate-spin mx-auto text-emerald-500 mb-2" />
                    <p className="text-xs text-slate-500">Cargando devocionales de la semana...</p>
                  </div>
                ) : currentWeekDevotionals.length === 0 ? (
                  <div className="glass rounded-3xl p-10 border border-slate-200 dark:border-slate-850 text-center space-y-4">
                    <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto" />
                    <h4 className="text-base font-bold text-slate-700 dark:text-slate-300">
                      No hay devocionales para la semana {selectedDevocionalSemana || ''}
                    </h4>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Puedes sincronizar los archivos <code>.md</code> desde Supabase Storage o pegar el texto directamente.
                    </p>
                    <div className="flex items-center justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDevocionalSubTab('storage')
                          fetchStorageFiles(true)
                        }}
                        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all cursor-pointer"
                      >
                        <Cloud className="w-4 h-4" />
                        <span>Sincronizar desde Storage (.md)</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentWeekDevotionals.map((dev) => {
                      const wordCount = (dev.reflexion || '').trim().split(/\s+/).filter(Boolean).length
                      return (
                        <div
                          key={dev.id}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-5 shadow-xs flex flex-col justify-between hover:border-emerald-500/50 transition-colors"
                        >
                          <div className="space-y-3">
                            {/* Cabecera de la tarjeta */}
                            <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                              <span className="bg-[#183328] text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                                {dev.dia_nombre ? `${dev.dia_nombre} · Día ${dev.dia_numero || ''}` : `Día ${dev.dia_numero || ''}`}
                              </span>
                              <span className="text-[11px] text-slate-500 font-medium">
                                {dev.fecha_asignada || ''}
                              </span>
                            </div>

                            {/* Título y Versículo */}
                            <div>
                              <h4 className="text-base font-bold font-serif text-slate-900 dark:text-white leading-snug">
                                {dev.titulo}
                              </h4>
                              {dev.texto_biblico && (
                                <p className="text-xs italic text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                                  {dev.texto_biblico}
                                </p>
                              )}
                            </div>

                            {/* Comentario y conteo de palabras */}
                            <div className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                              {dev.reflexion}
                            </div>
                            <div className="text-[10px] text-slate-400 font-medium">
                              {wordCount} palabras de comentario
                            </div>

                            {/* Badges de Gratitud, Oración y Acción */}
                            <div className="space-y-1.5 pt-1 text-[11px]">
                              {dev.gratitud_pregunta && (
                                <div className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                                  <span className="bg-[#e07a2c] text-white text-[9px] font-bold px-1.5 py-0.2 rounded shrink-0">Gratitud</span>
                                  <span className="line-clamp-1">{dev.gratitud_pregunta}</span>
                                </div>
                              )}
                              {dev.oracion && (
                                <div className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                                  <span className="bg-[#0e7490] text-white text-[9px] font-bold px-1.5 py-0.2 rounded shrink-0">Oración</span>
                                  <span className="line-clamp-1">{dev.oracion}</span>
                                </div>
                              )}
                              {dev.accion && (
                                <div className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                                  <span className="bg-[#15803d] text-white text-[9px] font-bold px-1.5 py-0.2 rounded shrink-0">Acción</span>
                                  <span className="line-clamp-1">{dev.accion}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Botones de acción (Modificar / Eliminar) */}
                          <div className="flex items-center justify-between gap-2 pt-4 mt-3 border-t border-slate-100 dark:border-slate-800">
                            <span className="text-[10px] text-slate-400">
                              ID: #{dev.id}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingDevocional({ ...dev })}
                                className="inline-flex items-center gap-1.5 text-xs bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-3 py-1.5 rounded-xl font-bold transition-colors cursor-pointer border border-emerald-200 dark:border-emerald-800/60"
                                title="Modificar este devocional"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                                <span>Modificar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDevocional(dev.id)}
                                className="inline-flex items-center gap-1 text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5 rounded-xl transition-colors cursor-pointer"
                                title="Eliminar devocional"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* VISTA 2: EXPLORADOR Y SINCRONIZADOR DE SUPABASE STORAGE (.MD) */}
            {devocionalSubTab === 'storage' && (
              <div className="space-y-6">
                <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-850 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                        <Cloud className="w-5 h-5 text-emerald-500" />
                        <span>Sincronización desde Supabase Storage</span>
                      </h4>
                      <p className="text-xs text-slate-500 mt-1">
                        Bucket: <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{storageBucketName}</span>. La app consulta automáticamente si la IA o n8n subió nuevos archivos <code>.md</code>.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fetchStorageFiles(true)}
                        disabled={loadingStorage}
                        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-xs cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingStorage ? 'animate-spin' : ''}`} />
                        <span>Buscar archivos nuevos</span>
                      </button>
                    </div>
                  </div>

                  {/* Estado del Polling Automático */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span>Verificación automática periódica activa (cada 45s)</span>
                      {lastStorageSync && (
                        <span className="text-slate-400">· Última revisión: {lastStorageSync}</span>
                      )}
                    </div>

                    {newFilesCount > 0 ? (
                      <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold px-2.5 py-1 rounded-full text-[11px] border border-amber-300 dark:border-amber-800">
                        ✨ {newFilesCount} archivo(s) nuevo(s) listo(s) para importar
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[11px]">
                        Todos los archivos coinciden con devocionales existentes
                      </span>
                    )}
                  </div>

                  {/* Buscador de archivos en Storage */}
                  <div className="flex items-center gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Filtrar archivos .md por nombre o fecha..."
                        value={searchStorageTerm}
                        onChange={(e) => setSearchStorageTerm(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Lista de Archivos .md */}
                  {loadingStorage ? (
                    <div className="p-8 text-center">
                      <Loader className="w-6 h-6 animate-spin mx-auto text-emerald-500 mb-2" />
                      <p className="text-xs text-slate-500">Buscando archivos en Supabase Storage...</p>
                    </div>
                  ) : filteredStorageFiles.length === 0 ? (
                    <div className="text-center p-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                      <FolderOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        No se encontraron archivos en el bucket "{storageBucketName}"
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                        Cuando n8n o la IA genere el devocional y lo suba al bucket, aparecerá aquí automáticamente.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredStorageFiles.map((file) => {
                        const isSelected = selectedStorageFile?.name === file.name
                        const sizeKB = file.metadata?.size ? (file.metadata.size / 1024).toFixed(1) : null

                        return (
                          <div
                            key={file.id || file.name}
                            className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              isSelected
                                ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500/50 ring-1 ring-emerald-500/30'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-500/30'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div>
                                <h5 className="text-xs font-bold text-slate-900 dark:text-white font-mono">
                                  {file.name}
                                </h5>
                                <p className="text-[11px] text-slate-400">
                                  {file.created_at ? new Date(file.created_at).toLocaleString() : 'Fecha desconocida'}
                                  {sizeKB && ` · ${sizeKB} KB`}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleLoadStorageFile(file)}
                              disabled={loadingFileContent && isSelected}
                              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-xs cursor-pointer self-start sm:self-auto"
                            >
                              {loadingFileContent && isSelected ? (
                                <Loader className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                              <span>{isSelected ? 'Recargar y Previsualizar' : 'Cargar y Previsualizar'}</span>
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Panel de Previsualización e Importación del Archivo Seleccionado */}
                  {parsedWeeklyPreview && (
                    <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 rounded-2xl p-5 space-y-4 animate-in fade-in duration-300">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-200 dark:border-emerald-800/80 pb-3">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                            Semana {parsedWeeklyPreview.semana} Detectada
                          </span>
                          <h4 className="text-base font-bold font-serif text-slate-900 dark:text-white">
                            {parsedWeeklyPreview.sermonTitulo}
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            Fecha base: {parsedWeeklyPreview.sermonFecha} · {parsedWeeklyPreview.days.length} días estructurados
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handlePublishWeeklyParsed}
                          disabled={loading || parsedWeeklyPreview.days.length === 0}
                          className="inline-flex items-center gap-2 bg-[#183328] hover:bg-[#234b3b] text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md cursor-pointer self-start sm:self-auto"
                        >
                          {loading ? (
                            <Loader className="w-4 h-4 animate-spin" />
                          ) : (
                            <FileCheck className="w-4 h-4 text-emerald-400" />
                          )}
                          <span>Importar los {parsedWeeklyPreview.days.length} Devocionales a la BD</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {parsedWeeklyPreview.days.map((d) => (
                          <div key={d.dia_numero} className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                            <span className="font-bold text-emerald-700 dark:text-emerald-400 block text-[11px]">
                              {d.dia_nombre} (Día {d.dia_numero}) · {d.fecha_asignada}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-white block line-clamp-1">
                              {d.titulo}
                            </span>
                            <span className="text-slate-500 text-[11px] italic line-clamp-1">
                              {d.texto_biblico}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MODAL 1: MODIFICACIÓN PASTORAL DE UN DEVOCIONAL INDIVIDUAL */}
            {editingDevocional && (
              <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
                <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 my-8 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                    <h4 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                      <Edit2 className="w-4 h-4 text-emerald-500" />
                      <span>Modificar Devocional: {editingDevocional.dia_nombre || `Día ${editingDevocional.dia_numero || ''}`}</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => setEditingDevocional(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveEditDevocional} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Día y Número
                        </label>
                        <input
                          type="text"
                          value={editingDevocional.dia_nombre || ''}
                          onChange={(e) => setEditingDevocional({ ...editingDevocional, dia_nombre: e.target.value })}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs"
                          placeholder="Lunes"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Fecha Asignada
                        </label>
                        <input
                          type="date"
                          value={editingDevocional.fecha_asignada || ''}
                          onChange={(e) => setEditingDevocional({ ...editingDevocional, fecha_asignada: e.target.value })}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Título (máx 7 palabras)
                      </label>
                      <input
                        type="text"
                        value={editingDevocional.titulo || ''}
                        onChange={(e) => setEditingDevocional({ ...editingDevocional, titulo: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Versículo y Referencia
                      </label>
                      <textarea
                        rows="2"
                        value={editingDevocional.texto_biblico || ''}
                        onChange={(e) => setEditingDevocional({ ...editingDevocional, texto_biblico: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs italic"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Comentario Pastoral (110-130 palabras)
                      </label>
                      <textarea
                        rows="5"
                        value={editingDevocional.reflexion || ''}
                        onChange={(e) => setEditingDevocional({ ...editingDevocional, reflexion: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs leading-relaxed"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Pregunta de Gratitud
                        </label>
                        <input
                          type="text"
                          value={editingDevocional.gratitud_pregunta || ''}
                          onChange={(e) => setEditingDevocional({ ...editingDevocional, gratitud_pregunta: e.target.value })}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Motivo de Oración
                        </label>
                        <input
                          type="text"
                          value={editingDevocional.oracion || ''}
                          onChange={(e) => setEditingDevocional({ ...editingDevocional, oracion: e.target.value })}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Acción Práctica de Hoy
                        </label>
                        <input
                          type="text"
                          value={editingDevocional.accion || ''}
                          onChange={(e) => setEditingDevocional({ ...editingDevocional, accion: e.target.value })}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setEditingDevocional(null)}
                        className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2 rounded-xl text-xs shadow-sm transition-all cursor-pointer"
                      >
                        {loading ? 'Guardando...' : 'Guardar Corrección'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* MODAL 2: EDICIÓN GENERAL DEL SERMÓN BASE DE LA SEMANA */}
            {editingWeekInfo && (
              <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
                <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 my-8 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                    <h4 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                      <Edit2 className="w-4 h-4 text-emerald-500" />
                      <span>Editar Sermón Base · Semana {editingWeekInfo.semana}</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => setEditingWeekInfo(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveWeekSermonInfo} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Título del Sermón
                      </label>
                      <input
                        type="text"
                        required
                        value={editingWeekInfo.sermon_titulo}
                        onChange={(e) => setEditingWeekInfo({ ...editingWeekInfo, sermon_titulo: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Predicador
                        </label>
                        <input
                          type="text"
                          value={editingWeekInfo.sermon_predicador}
                          onChange={(e) => setEditingWeekInfo({ ...editingWeekInfo, sermon_predicador: e.target.value })}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Fecha del Sermón
                        </label>
                        <input
                          type="date"
                          value={editingWeekInfo.sermon_fecha}
                          onChange={(e) => setEditingWeekInfo({ ...editingWeekInfo, sermon_fecha: e.target.value })}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Pasaje Bíblico Base
                        </label>
                        <input
                          type="text"
                          value={editingWeekInfo.sermon_texto_base}
                          onChange={(e) => setEditingWeekInfo({ ...editingWeekInfo, sermon_texto_base: e.target.value })}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Versión Bíblica
                        </label>
                        <input
                          type="text"
                          value={editingWeekInfo.sermon_version}
                          onChange={(e) => setEditingWeekInfo({ ...editingWeekInfo, sermon_version: e.target.value })}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setEditingWeekInfo(null)}
                        className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2 rounded-xl text-xs shadow-sm transition-all cursor-pointer"
                      >
                        {loading ? 'Guardando...' : 'Aplicar a toda la semana'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )
      })()}

      {/* TAB 2: CRM PASTORAL */}
      {activeTab === 'crm' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Listado y Filtros Avanzados */}
          <div className="lg:col-span-1 space-y-4">
            <div className="glass rounded-3xl p-5 border border-slate-200 dark:border-slate-850 space-y-4">
              <h3 className="text-sm font-bold font-display text-slate-900 dark:text-white">Catastro y Búsqueda</h3>

              {/* Buscador */}
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Buscar por nombre o mail..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-slate-700 dark:text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              {/* Filtros */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-850">
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Filtrar por Rol</label>
                  <select
                    value={filterRol}
                    onChange={(e) => setFilterRol(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500 text-xs"
                  >
                    <option value="">Todos los roles</option>
                    <option value="miembro">Miembro</option>
                    <option value="lider">Líder</option>
                    <option value="pastor_admin">Pastor</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Filtrar por Célula</label>
                  <select
                    value={filterCelula}
                    onChange={(e) => setFilterCelula(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500 text-xs"
                  >
                    <option value="">Todas las células</option>
                    {celulas.map(c => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Filtrar por Ministerio</label>
                  <select
                    value={filterMinisterio}
                    onChange={(e) => setFilterMinisterio(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500 text-xs"
                  >
                    <option value="">Todos los ministerios</option>
                    {ministerios.map(m => (
                      <option key={m.id} value={m.id}>{m.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Listado Resultante */}
            <div className="glass rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-850 max-h-[350px] overflow-y-auto">
              <div className="divide-y divide-slate-850">
                {filteredProfiles.length === 0 ? (
                  <p className="text-slate-500 text-xs italic text-center py-6">No se encontraron miembros.</p>
                ) : (
                  filteredProfiles.map((member) => (
                    <button
                      key={member.id}
                      onClick={() => handleSelectUserCRM(member)}
                      className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 transition-colors ${selectedUser?.id === member.id ? 'bg-indigo-600/10' : 'hover:bg-white dark:bg-slate-900/20'
                        }`}
                    >
                      <div>
                        <p className="font-semibold text-slate-700 dark:text-slate-200 text-xs">{member.nombre}</p>
                        <span className="text-[10px] text-slate-500 capitalize">{member.rol} • {member.cargo || 'Miembro'}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-600" />
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Ficha Detallada del Miembro */}
          <div className="lg:col-span-2 space-y-6">
            {selectedUser ? (
              <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-850 space-y-6">

                {/* Cabecera Ficha */}
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-850 pb-4">
                  <div className="flex items-center space-x-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/20 flex items-center justify-center font-bold text-indigo-400 font-display text-lg overflow-hidden relative group shrink-0">
                      {selectedUser.avatar_url ? (
                        <img src={selectedUser.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        selectedUser.nombre.charAt(0).toUpperCase()
                      )}
                      <label className="absolute inset-0 bg-slate-900/60 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity" title="Cambiar foto (Admin)">
                        {isUploadingAdminAvatar ? <Loader className="w-4 h-4 text-white animate-spin" /> : <Camera className="w-4 h-4 text-white" />}
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleAdminAvatarUpload(e, selectedUser.id)} disabled={isUploadingAdminAvatar} />
                      </label>
                    </div>
                    <div>
                      <h4 className="text-lg font-bold font-display text-slate-900 dark:text-white leading-tight">{selectedUser.nombre}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{selectedUser.email}</p>
                    </div>
                  </div>

                  <span className="text-xs font-semibold px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-indigo-400 uppercase tracking-wider">
                    {selectedUser.rol}
                  </span>
                </div>

                {/* Sub-Tabs de Ficha */}
                <div className="flex border-b border-slate-200 dark:border-slate-850 gap-4 text-xs font-semibold">
                  {[
                    { id: 'info', label: 'Información' },
                    { id: 'discipulado', label: 'Discipulado' },
                    { id: 'historial', label: 'Historial / Vida' },
                    { id: 'notas', label: 'Notas Pastorales' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setCrmTab(tab.id)}
                      className={`pb-2 border-b-2 transition-all ${crmTab === tab.id ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:text-slate-200'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* SUB-TAB A: INFORMACIÓN DE FICHA */}
                {crmTab === 'info' && (
                  <form onSubmit={handleUpdateMemberConfig} className="grid grid-cols-1 sm:grid-cols-2 gap-5 animate-fade-in">
                    <div>
                      <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">Teléfono</label>
                      <input
                        type="text"
                        value={selectedUser.tel || ''}
                        onChange={(e) => setSelectedUser({ ...selectedUser, tel: e.target.value })}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-700 dark:text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">Dirección</label>
                      <input
                        type="text"
                        value={selectedUser.direccion || ''}
                        onChange={(e) => setSelectedUser({ ...selectedUser, direccion: e.target.value })}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-700 dark:text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">Asignar Célula</label>
                      <select
                        value={selectedUser.celula_id || ''}
                        onChange={(e) => setSelectedUser({ ...selectedUser, celula_id: e.target.value ? parseInt(e.target.value) : null })}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2.5 px-3 text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500 text-xs"
                      >
                        <option value="">Sin Asignar</option>
                        {celulas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">Asignar Ministerio</label>
                      <select
                        value={selectedUser.ministerio_id || ''}
                        onChange={(e) => setSelectedUser({ ...selectedUser, ministerio_id: e.target.value ? parseInt(e.target.value) : null })}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2.5 px-3 text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500 text-xs"
                      >
                        <option value="">Sin Asignar</option>
                        {ministerios.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">¿Cómo llegó a la Iglesia?</label>
                      <input
                        type="text"
                        value={selectedUser.como_llego || ''}
                        onChange={(e) => setSelectedUser({ ...selectedUser, como_llego: e.target.value })}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-700 dark:text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="sm:col-span-2 pt-2 border-t border-slate-200 dark:border-slate-850 flex items-center justify-between">
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-500 text-slate-900 dark:text-white font-medium py-2.5 px-5 rounded-xl transition-all disabled:opacity-50 text-xs font-display"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Guardar Cambios</span>
                      </button>

                      {/* Botón para crear alerta rápida */}
                      <button
                        type="button"
                        onClick={() => setShowAlertForm(!showAlertForm)}
                        className="flex items-center space-x-1 text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 py-2 px-3 rounded-xl hover:bg-rose-500/20 transition-all"
                      >
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Crear Alerta de Seguimiento</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* FORMULARIO OCULTO DE NUEVA ALERTA DE SEGUIMIENTO */}
                {showAlertForm && crmTab === 'info' && (
                  <form onSubmit={handleAddAlert} className="glass-rose p-4 rounded-2xl border border-rose-500/25 space-y-4 animate-fade-in">
                    <h5 className="font-bold text-xs text-rose-300 uppercase tracking-wide">Nueva Alerta de Seguimiento Pastoral</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-slate-500 dark:text-slate-400 text-[9px] font-bold uppercase tracking-wider mb-1">Categoría</label>
                        <select
                          value={alertTipo}
                          onChange={(e) => setAlertTipo(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg py-1.5 px-2.5 text-slate-700 dark:text-slate-200 focus:outline-none text-xs"
                        >
                          <option value="Inactividad">Inactividad</option>
                          <option value="Apoyo Espiritual">Apoyo Espiritual</option>
                          <option value="Enfermedad">Salud / Enfermedad</option>
                          <option value="Otros">Otros</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-slate-500 dark:text-slate-400 text-[9px] font-bold uppercase tracking-wider mb-1">Descripción del caso</label>
                        <input
                          type="text"
                          required
                          value={alertDesc}
                          onChange={(e) => setAlertDesc(e.target.value)}
                          placeholder="Hermano ausente en células por 3 semanas consecutivas..."
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg py-1.5 px-2.5 text-slate-700 dark:text-slate-200 focus:outline-none text-xs"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end space-x-2">
                      <button
                        type="submit"
                        className="bg-rose-600 hover:bg-rose-500 text-slate-900 dark:text-white font-medium py-1.5 px-4 rounded-lg text-xs"
                      >
                        Crear Alerta
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAlertForm(false)}
                        className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-700 py-1.5 px-3 rounded-lg text-xs"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}

                {/* SUB-TAB B: DISCIPULADO Y MENTORES */}
                {crmTab === 'discipulado' && (
                  <form onSubmit={handleUpdateMemberConfig} className="space-y-6 animate-fade-in">

                    {/* Asignación de Rol, Cargo y Mentor */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                      <div>
                        <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">Rol del Miembro</label>
                        <select
                          value={selectedUser.rol}
                          onChange={(e) => setSelectedUser({ ...selectedUser, rol: e.target.value })}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2.5 px-3 text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500 text-xs"
                        >
                          <option value="visita">Visita / Invitado</option>
                          <option value="miembro">Miembro / Asistente</option>
                          <option value="lider">Líder de Ministerio / Célula</option>
                          <option value="pastor_admin">Pastor / Administrador</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">Cargo Eclesiástico</label>
                        <select
                          value={selectedUser.cargo || 'Miembro'}
                          onChange={(e) => setSelectedUser({ ...selectedUser, cargo: e.target.value })}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2.5 px-3 text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500 text-xs"
                        >
                          <option value="Miembro">Miembro</option>
                          <option value="Colaborador">Colaborador</option>
                          <option value="Líder de Célula">Líder de Célula</option>
                          <option value="Coordinador de Ministerio">Coordinador de Ministerio</option>
                          <option value="Diácono">Diácono</option>
                          <option value="Pastor">Pastor</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">Mentor Espiritual</label>
                        <select
                          value={selectedUser.mentor_id || ''}
                          onChange={(e) => setSelectedUser({ ...selectedUser, mentor_id: e.target.value || null })}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2.5 px-3 text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500 text-xs"
                        >
                          <option value="">Sin Asignar</option>
                          {profiles
                            .filter(p => (p.rol === 'lider' || p.rol === 'pastor_admin') && p.id !== selectedUser.id)
                            .map(p => (
                              <option key={p.id} value={p.id}>{p.nombre} ({p.rol === 'pastor_admin' ? 'Pastor' : 'Líder'})</option>
                            ))}
                        </select>
                      </div>
                    </div>

                    {/* Hitos y Clases */}
                    <div className="border-t border-slate-200 dark:border-slate-850 pt-4 space-y-4">
                      <label className="block text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5">
                        <Award className="w-4 h-4 text-indigo-400" />
                        <span>Requisitos Aprobados</span>
                      </label>

                      {loadingSubData ? (
                        <div className="flex items-center justify-center py-6">
                          <Loader className="w-6 h-6 text-indigo-500 animate-spin" />
                        </div>
                      ) : selectedUserSpiritual ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {[
                            { key: 'bautizado', label: 'Bautizado en Agua' },
                            { key: 'conectar', label: 'Clase 1: Conectar' },
                            { key: 'crecer', label: 'Clase 2: Crecer' },
                            { key: 'intro_lid', label: 'Clase 3: Intro al Liderazgo' },
                            { key: 'dones', label: 'Clase 4: Descubre tus Dones' },
                            { key: 'aplicadas', label: 'Clase 5: Herramientas Aplicadas' }
                          ].map((item) => (
                            <label key={item.key} className="flex items-center space-x-2.5 bg-white dark:bg-slate-900/55 p-3 rounded-xl border border-slate-200 dark:border-slate-850 text-xs font-medium cursor-pointer select-none text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:text-slate-100">
                              <input
                                type="checkbox"
                                checked={selectedUserSpiritual[item.key]}
                                onChange={(e) => setSelectedUserSpiritual({
                                  ...selectedUserSpiritual,
                                  [item.key]: e.target.checked
                                })}
                                className="rounded border-slate-200 dark:border-slate-800 text-indigo-600 focus:ring-indigo-500 bg-white dark:bg-slate-900 w-4 h-4 cursor-pointer"
                              />
                              <span>{item.label}</span>
                            </label>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-850">
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-500 text-slate-900 dark:text-white font-medium py-2.5 px-5 rounded-xl transition-all disabled:opacity-50 text-xs font-display"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Guardar Cambios</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* SUB-TAB C: HISTORIAL Y LÍNEA DE TIEMPO */}
                {crmTab === 'historial' && (
                  <div className="space-y-6 animate-fade-in">
                    <h5 className="font-bold text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wide">Línea de Tiempo de Progreso Espiritual</h5>

                    <div className="relative border-l border-slate-200 dark:border-slate-800 ml-3.5 pl-6 space-y-6 text-xs">
                      {/* 1. Registro */}
                      <div className="relative">
                        <div className="absolute -left-[30px] top-0.5 w-4.5 h-4.5 rounded-full bg-indigo-500 border-4 border-slate-950"></div>
                        <p className="font-bold text-slate-700 dark:text-slate-200">Se registró en la aplicación</p>
                        <p className="text-[10px] text-slate-500">{new Date(selectedUser.created_at).toLocaleDateString('es-CL')}</p>
                      </div>

                      {/* 2. Bautismo */}
                      {selectedUserSpiritual?.bautizado && (
                        <div className="relative">
                          <div className="absolute -left-[30px] top-0.5 w-4.5 h-4.5 rounded-full bg-emerald-500 border-4 border-slate-950"></div>
                          <p className="font-bold text-slate-700 dark:text-slate-200">Paso de fe: Bautismo en Agua</p>
                          <p className="text-[10px] text-slate-500">Registrado en la base de discipulado.</p>
                        </div>
                      )}

                      {/* 3. Clases */}
                      {['conectar', 'crecer', 'intro_lid', 'dones', 'aplicadas'].map((clsKey) => {
                        const isDone = selectedUserSpiritual?.[clsKey]
                        if (!isDone) return null

                        const labelMap = {
                          conectar: 'Aprobó Clase 1: Conectar',
                          crecer: 'Aprobó Clase 2: Crecer',
                          intro_lid: 'Aprobó Clase 3: Intro Liderazgo',
                          dones: 'Aprobó Clase 4: Descubre Dones',
                          aplicadas: 'Aprobó Clase 5: Herr. Aplicadas'
                        }

                        return (
                          <div key={clsKey} className="relative">
                            <div className="absolute -left-[30px] top-0.5 w-4.5 h-4.5 rounded-full bg-indigo-500 border-4 border-slate-950"></div>
                            <p className="font-bold text-slate-700 dark:text-slate-200">{labelMap[clsKey]}</p>
                            <p className="text-[10px] text-slate-500">Nivel de discipulado aprobado por el equipo de mentores.</p>
                          </div>
                        )
                      })}

                      {/* 4. Ministerio */}
                      {selectedUser.ministerio_id && (
                        <div className="relative">
                          <div className="absolute -left-[30px] top-0.5 w-4.5 h-4.5 rounded-full bg-indigo-400 border-4 border-slate-950"></div>
                          <p className="font-bold text-slate-700 dark:text-slate-200">Incorporación ministerial</p>
                          <p className="text-[10px] text-indigo-400 font-semibold">Sirviendo en: {selectedUser.ministerios?.nombre}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* SUB-TAB D: NOTAS PASTORALES PRIVADAS */}
                {crmTab === 'notas' && (
                  <div className="space-y-6 animate-fade-in">
                    <h5 className="font-bold text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wide">Bitácora de Notas Pastorales (Confidencial)</h5>

                    {/* Redactar Nota */}
                    <form onSubmit={handleAddPastoralNote} className="space-y-3">
                      <textarea
                        rows="3"
                        required
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        placeholder="Registrar notas de consejería, visitas pastorales, o acuerdos de discipulado confidenciales..."
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 placeholder-slate-650 focus:outline-none focus:border-indigo-500 text-xs leading-relaxed"
                      />
                      <button
                        type="submit"
                        disabled={loadingSubData || !newNote.trim()}
                        className="flex items-center space-x-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-slate-900 dark:text-white font-medium py-2 px-4 rounded-xl text-xs font-display"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Añadir Nota</span>
                      </button>
                    </form>

                    {/* Feed de Notas */}
                    <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-850">
                      {loadingSubData ? (
                        <div className="flex items-center justify-center py-6">
                          <Loader className="w-6 h-6 text-indigo-500 animate-spin" />
                        </div>
                      ) : pastoralNotes.length === 0 ? (
                        <p className="text-slate-500 text-xs italic text-center py-4">No se han registrado notas pastorales para este miembro todavía.</p>
                      ) : (
                        pastoralNotes.map((note) => (
                          <div key={note.id} className="bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-850 p-4 rounded-xl text-xs space-y-2">
                            <div className="flex justify-between items-center text-[10px] text-slate-500 border-b border-slate-200 dark:border-slate-850/50 pb-1.5 font-bold">
                              <span>Registrado por: {note.author?.nombre || 'Pastor/Admin'}</span>
                              <span>{new Date(note.created_at).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-justify whitespace-pre-line">
                              {note.content}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

              </div>
            ) : (
              <div className="glass rounded-3xl p-12 border border-slate-200 dark:border-slate-850 text-center py-24">
                <UserCheck className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                <h4 className="font-bold text-slate-900 dark:text-white text-md">Ficha del Miembro</h4>
                <p className="text-slate-500 text-xs max-w-sm mx-auto mt-2">
                  Selecciona a un miembro del catastro de búsqueda lateral para ver su información personal, clases de discipulado, línea de tiempo espiritual y notas de consejería pastoral.
                </p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB 3: MÉTRICAS Y ALERTAS */}
      {activeTab === 'metricas' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Alertas Pastorales Activas */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">Alertas Pastorales de Seguimiento Activas</h3>

            {unresolvedAlerts.length === 0 ? (
              <div className="glass rounded-3xl p-8 text-center border border-slate-200 dark:border-slate-850">
                <p className="text-slate-500 text-xs italic">No hay alertas de seguimiento activas. ¡Excelente!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {unresolvedAlerts.map((alert) => (
                  <div key={alert.id} className="glass-rose rounded-2xl p-5 border border-rose-500/20 flex items-start justify-between gap-4 animate-fade-in text-xs">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <span className="bg-rose-500/20 border border-rose-500/30 text-rose-300 font-bold px-2 py-0.5 rounded-lg text-[9px] uppercase">
                          {alert.tipo}
                        </span>
                        <h4 className="font-bold text-slate-900 dark:text-white">{alert.profiles?.nombre}</h4>
                      </div>
                      <p className="text-rose-300/80 leading-relaxed text-justify">
                        {alert.descripcion}
                      </p>
                      <span className="text-[10px] text-slate-500 font-medium block">
                        Creada el: {new Date(alert.created_at).toLocaleDateString('es-CL')}
                      </span>
                    </div>

                    <button
                      onClick={() => handleResolveAlert(alert.id)}
                      className="flex items-center space-x-1 text-[10px] font-bold bg-emerald-600 hover:bg-emerald-500 text-slate-900 dark:text-white py-1.5 px-3 rounded-lg shadow-md transition-all active:scale-95 shrink-0"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>Resolver Alerta</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Estadísticas Generales */}
          <div className="space-y-6">
            <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-850 space-y-4">
              <h3 className="text-md font-bold font-display text-slate-900 dark:text-white">Métricas de la Congregación</h3>

              <div className="space-y-3.5">
                <div className="flex items-center justify-between p-3.5 bg-white/80 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-850/80">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Registrados Totales</span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{statsTotal}</span>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-white/80 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-850/80">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Miembros / Asistentes</span>
                  <span className="text-sm font-bold text-indigo-400">{statsMiembros}</span>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-white/80 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-850/80">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Líderes Activos</span>
                  <span className="text-sm font-bold text-indigo-300">{statsLideres}</span>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-white/80 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-850/80">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Cuerpo Pastoral (Pastores)</span>
                  <span className="text-sm font-bold text-rose-400">{statsPastores}</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* TAB 4: GESTIÓN ACTIVIDADES (ex Deportes) */}
      {activeTab === 'deportes' && (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-8">
          {/* Formulario de Actividad */}
          <div className="xl:col-span-2 glass rounded-3xl p-6 border border-slate-200 dark:border-slate-800 h-fit space-y-5">
            <div>
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                {editingSportId ? 'Editar Actividad' : 'Nueva Actividad'}
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                Registra actividades de Ministerio, Deportes, Recreativo, Servicio o Evangelismo, ubica la localidad en el mapa y notifica por WhatsApp (Kapso) o PWA.
              </p>
            </div>

            <form onSubmit={handleSaveSport} className="space-y-4">
              <div>
                <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Título de la Actividad *</label>
                <input
                  type="text"
                  required
                  value={sportTitle}
                  onChange={(e) => setSportTitle(e.target.value)}
                  placeholder="Ej: Jornada de Evangelismo Plaza Ñuñoa"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Categoría *</label>
                  <select
                    required
                    value={sportType}
                    onChange={(e) => setSportType(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs"
                  >
                    {ACTIVITY_CATEGORIES.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Límite de Cupos *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={sportLimitSlots}
                    onChange={(e) => setSportLimitSlots(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Descripción *</label>
                <textarea
                  required
                  rows="3"
                  value={sportDesc}
                  onChange={(e) => setSportDesc(e.target.value)}
                  placeholder="Propósito, detalles prácticos, qué llevar, punto de encuentro..."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs leading-relaxed"
                />
              </div>

              {/* Fecha y Horario */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Fecha y Hora Inicio *</label>
                  <input
                    type="datetime-local"
                    required
                    value={sportDatetime}
                    onChange={(e) => setSportDatetime(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Horario *</label>
                  <input
                    type="text"
                    required
                    value={sportHorario}
                    onChange={(e) => setSportHorario(e.target.value)}
                    placeholder="Ej: 10:00 a 13:00 hrs"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>

              {/* Líder Responsable */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Líder Responsable (Registrado)</label>
                  <select
                    value={sportLiderId}
                    onChange={(e) => {
                      const nextId = e.target.value
                      setSportLiderId(nextId)
                      const found = profiles.find((p) => p.id === nextId)
                      if (found) setSportLiderNombre(found.nombre || '')
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs"
                  >
                    <option value="">Seleccionar líder o escribir abajo...</option>
                    {profiles
                      .filter((p) => p.rol === 'pastor_admin' || p.rol === 'lider' || p.rol === 'miembro')
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre} ({p.rol === 'pastor_admin' ? 'Pastor' : p.rol === 'lider' ? 'Líder' : 'Miembro'})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Nombre Líder Responsable *</label>
                  <input
                    type="text"
                    required
                    value={sportLiderNombre}
                    onChange={(e) => setSportLiderNombre(e.target.value)}
                    placeholder="Ej: Pastor Juan / María Pérez"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>

              {/* Localidad, Dirección y Comuna */}
              <div>
                <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Localidad / Recinto *</label>
                <input
                  type="text"
                  required
                  value={sportLocalidad}
                  onChange={(e) => setSportLocalidad(e.target.value)}
                  placeholder="Ej: Parque Inés de Suárez / Templo IBVN"
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Dirección *</label>
                  <input
                    type="text"
                    required
                    value={sportDireccion}
                    onChange={(e) => setSportDireccion(e.target.value)}
                    placeholder="Ej: Av. Antonio Varas 1510"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Comuna *</label>
                  <input
                    type="text"
                    list="comunas-chile-list"
                    required
                    value={sportComuna}
                    onChange={(e) => setSportComuna(e.target.value)}
                    placeholder="Ej: Providencia"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs"
                  />
                  <datalist id="comunas-chile-list">
                    {SANTIAGO_COMUNAS.map((comunaName) => (
                      <option key={comunaName} value={comunaName} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Selector interactivo en el Mapa */}
              <LocationMapPicker
                lat={sportLat}
                lng={sportLng}
                localidad={sportLocalidad}
                direccion={sportDireccion}
                comuna={sportComuna}
                onSelectLocation={({ lat, lng, suggestedLocalidad, suggestedDireccion, suggestedComuna, mapsUrl }) => {
                  setSportLat(lat)
                  setSportLng(lng)
                  setSportMapsUrl(mapsUrl || '')
                  if (!sportLocalidad.trim() && suggestedLocalidad) setSportLocalidad(suggestedLocalidad)
                  if (!sportDireccion.trim() && suggestedDireccion) setSportDireccion(suggestedDireccion)
                  if (!sportComuna.trim() && suggestedComuna) setSportComuna(suggestedComuna)
                }}
              />

              {/* Canales de Notificación al Publicar */}
              <div className="p-3.5 rounded-2xl bg-indigo-600/5 border border-indigo-500/20 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Notificar a la congregación al guardar
                </p>
                <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sportNotifyPwa}
                    onChange={(e) => setSportNotifyPwa(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    <strong>Notificación PWA</strong> (envía aviso en vivo en la app y en dispositivos con alertas PWA activas).
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sportNotifyWhatsapp}
                    onChange={(e) => setSportNotifyWhatsapp(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>
                    <strong>WhatsApp (Kapso)</strong> (envía invitación a miembros con consentimiento WhatsApp activo).
                  </span>
                </label>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 rounded-xl transition-all text-xs font-display flex items-center justify-center space-x-1.5 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingSportId ? 'Guardar Cambios' : 'Publicar Actividad'}</span>
                </button>
                {editingSportId && (
                  <button
                    type="button"
                    onClick={resetSportForm}
                    className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 py-2.5 px-4 rounded-xl transition-all text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Listado de Actividades Programadas */}
          <div className="xl:col-span-3 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
              Actividades Programadas ({sports.length})
            </h3>
            {sports.length === 0 ? (
              <div className="glass rounded-3xl p-8 text-center border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500 text-xs italic">No hay actividades registradas en la base de datos.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {sports.map((sport) => {
                  const regCount = sport.sports_registrations?.length || 0
                  const catMeta = getCategoryMeta(sport.sport_type)
                  const mapsLink = sport.maps_url || buildGoogleMapsUrl(sport)

                  return (
                    <div key={sport.id} className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
                      <div className="flex justify-between items-start gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                        <div className="space-y-1 min-w-0">
                          <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${catMeta.badgeClass}`}>
                            {catMeta.label}
                          </span>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">{sport.title}</h4>
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{sport.description}</p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                            <span><strong>Horario:</strong> {formatActivitySchedule(sport)}</span>
                            <span><strong>Líder:</strong> {sport.lider_nombre || 'Equipo Pastoral'}</span>
                            <span><strong>Cupos:</strong> {regCount} / {sport.limit_slots}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span>{formatActivityLocation(sport)}</span>
                            </span>
                            {mapsLink && (
                              <a
                                href={mapsLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-indigo-500 font-semibold hover:underline"
                              >
                                <span>Mapa</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center space-x-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleNotifyActivity(sport, { whatsapp: false, pwa: true })}
                            disabled={notifyingActivityId === sport.id}
                            className="p-1.5 text-indigo-500 hover:bg-indigo-500/10 border border-indigo-500/20 rounded-lg transition-all disabled:opacity-50"
                            title="Enviar notificación PWA"
                          >
                            <BellRing className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleNotifyActivity(sport, { whatsapp: true, pwa: false })}
                            disabled={notifyingActivityId === sport.id}
                            className="p-1.5 text-emerald-500 hover:bg-emerald-500/10 border border-emerald-500/20 rounded-lg transition-all disabled:opacity-50"
                            title="Enviar notificación por WhatsApp (Kapso)"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditSport(sport)}
                            className="p-1.5 text-indigo-500 hover:bg-indigo-500/10 border border-indigo-500/20 rounded-lg transition-all"
                            title="Editar actividad"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSport(sport.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-500/10 border border-rose-500/20 rounded-lg transition-all"
                            title="Eliminar actividad"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Lista corta de inscritos */}
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block tracking-wider">Inscritos ({regCount}):</span>
                        {regCount === 0 ? (
                          <p className="text-[10.5px] text-slate-500 italic pl-1">Aún no hay inscripciones.</p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {sport.sports_registrations.map((reg) => (
                              <span
                                key={reg.id}
                                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10px] text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-lg font-medium"
                              >
                                {reg.profiles?.nombre || 'Miembro'}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: GESTIÓN RECURSOS */}
      {activeTab === 'recursos' && (
        <div className="space-y-6">
          {/* Cabecera y Botón Desplegable */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-100/80 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white flex items-center space-x-2">
                <FileText className="w-5 h-5 text-indigo-400" />
                <span>Gestión de la Biblioteca Digital</span>
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                Publica y administra manuales, guías y recursos académicos para la iglesia.
              </p>
            </div>

            <button
              onClick={() => {
                if (showRecursoForm && editingRecursoId) {
                  setEditingRecursoId(null)
                  setRecursoTitle('')
                  setRecursoDesc('')
                  setRecursoFileUrl('')
                  setRecursoExternalUrl('')
                }
                setShowRecursoForm(!showRecursoForm)
              }}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 ${
                showRecursoForm
                  ? 'bg-slate-700 text-white hover:bg-slate-800'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white ring-2 ring-indigo-500/30'
              }`}
            >
              {showRecursoForm ? (
                <>
                  <X className="w-4 h-4" />
                  <span>Cerrar Formulario</span>
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4" />
                  <span>{editingRecursoId ? 'Editar Recurso' : 'Nuevo Recurso'}</span>
                </>
              )}
            </button>
          </div>

          {/* Formulario Desplegable de Ancho Completo (Acordeón) */}
          {showRecursoForm && (
            <div className="glass rounded-3xl p-6 md:p-8 border border-indigo-500/20 space-y-6 animate-fade-in">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <h4 className="text-md font-bold font-display text-slate-900 dark:text-white flex items-center space-x-2">
                  <BookOpen className="w-5 h-5 text-indigo-400" />
                  <span>{editingRecursoId ? 'Editar Recurso Publicado' : 'Publicar Nuevo Recurso'}</span>
                </h4>
                <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
                  Formulario de Publicación
                </span>
              </div>

              {/* Alertas Locales dentro del Formulario */}
              {errorMessage && (
                <div className="flex items-start space-x-2.5 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}
              {successMessage && (
                <div className="flex items-start space-x-2.5 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                  <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </div>
              )}

              <form onSubmit={handleSaveRecurso} className="space-y-6">
                {/* Fila 1: Título y Categoría */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="md:col-span-2">
                    <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Título del Recurso *</label>
                    <input
                      type="text"
                      required
                      value={recursoTitle}
                      onChange={(e) => setRecursoTitle(e.target.value)}
                      placeholder="Ej: Manual del Discipulador Cristiano"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Categoría *</label>
                    <select
                      value={recursoCategory}
                      onChange={(e) => setRecursoCategory(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs font-semibold"
                    >
                      <option value="Manuales">📘 Manuales</option>
                      <option value="Escuela">📙 Escuela de Líderes</option>
                      <option value="Kit Replicable">💻 Kit Replicable</option>
                    </select>
                  </div>
                </div>

                {/* Fila 2: Descripción y Audiencia */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="md:col-span-2">
                    <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Descripción Corta *</label>
                    <textarea
                      required
                      rows="2"
                      value={recursoDesc}
                      onChange={(e) => setRecursoDesc(e.target.value)}
                      placeholder="Breve resumen del contenido y propósito de este material..."
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-300 text-xs font-semibold mb-1.5">Audiencia / Nivel de Acceso *</label>
                    <select
                      value={recursoTargetAudience}
                      onChange={(e) => setRecursoTargetAudience(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 text-xs font-semibold"
                    >
                      <option value="visita">Visitas (Cualquiera registrado)</option>
                      <option value="miembro">Solo Miembros Activos</option>
                      <option value="lider">Solo Líderes y Pastores</option>
                    </select>
                  </div>
                </div>

                {/* Fila 3: Archivo Adjunto y Enlace Externo (Lado a Lado) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-slate-50/80 dark:bg-slate-900/40 rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
                  {/* Subir Archivo Local */}
                  <div className="space-y-2">
                    <label className="block text-slate-600 dark:text-slate-300 text-xs font-bold uppercase tracking-wider flex items-center justify-between">
                      <span>📄 Opción 1: Subir Archivo Local</span>
                      <span className="text-[10px] text-slate-500 font-normal">PDF, DOCX, ZIP (Máx 10MB)</span>
                    </label>
                    <div className="flex items-center space-x-2">
                      <label className="flex-1 cursor-pointer bg-white dark:bg-slate-900 border border-dashed border-indigo-500/40 hover:border-indigo-500 rounded-xl p-3 text-center transition-all flex items-center justify-center space-x-2 shadow-sm">
                        <UploadCloud className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span className="text-xs text-slate-600 dark:text-slate-300 font-medium truncate">
                          {isUploadingResourceFile ? 'Subiendo a la nube...' : resourceFileFileName ? resourceFileFileName : 'Seleccionar archivo local...'}
                        </span>
                        <input
                          type="file"
                          onChange={handleUploadResourceFile}
                          disabled={isUploadingResourceFile}
                          className="hidden"
                        />
                      </label>
                      {recursoFileUrl && (
                        <button
                          type="button"
                          onClick={() => { setRecursoFileUrl(''); setResourceFileFileName(''); }}
                          className="p-3 text-rose-400 hover:bg-rose-500/10 rounded-xl border border-rose-500/20 shrink-0"
                          title="Eliminar archivo cargado"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {recursoFileUrl && (
                      <p className="text-[11px] text-emerald-400 font-semibold flex items-center space-x-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span className="truncate">Archivo adjunto listo</span>
                      </p>
                    )}
                  </div>

                  {/* Enlace Externo */}
                  <div className="space-y-2">
                    <label className="block text-slate-600 dark:text-slate-300 text-xs font-bold uppercase tracking-wider">
                      🔗 Opción 2: Enlace Externo (Web / YouTube / Drive)
                    </label>
                    <input
                      type="url"
                      value={recursoExternalUrl}
                      onChange={(e) => setRecursoExternalUrl(e.target.value)}
                      placeholder="https://drive.google.com/... o https://youtube.com/..."
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-slate-700 dark:text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Fila 4: Checkbox Destacado y Botones */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center space-x-2.5 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl w-full sm:w-auto">
                    <input
                      type="checkbox"
                      id="recursoDestacado"
                      checked={recursoDestacado}
                      onChange={(e) => setRecursoDestacado(e.target.checked)}
                      className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
                    />
                    <label htmlFor="recursoDestacado" className="text-xs font-bold text-amber-300 cursor-pointer flex items-center space-x-1.5">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span>Destacar este recurso en la portada de la biblioteca</span>
                    </label>
                  </div>

                  <div className="flex items-center space-x-3 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setShowRecursoForm(false)
                        setEditingRecursoId(null)
                        setRecursoTitle('')
                        setRecursoDesc('')
                        setRecursoFileUrl('')
                        setRecursoExternalUrl('')
                        setResourceFileFileName('')
                        setRecursoDestacado(false)
                      }}
                      className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold text-xs transition-all"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={loading || isUploadingResourceFile}
                      className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-all shadow-lg shadow-indigo-900/30 flex items-center justify-center space-x-2 disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{editingRecursoId ? 'Guardar Cambios' : 'Publicar Recurso'}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Listado de Recursos Publicados (Grilla de 3 Columnas) */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
              Biblioteca de Recursos Publicados ({resources.length})
            </h3>

            {resources.length === 0 ? (
              <div className="glass rounded-3xl p-8 text-center border border-slate-200 dark:border-slate-850">
                <p className="text-slate-500 text-xs italic">No hay recursos publicados en la base de datos.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {resources.map((res) => (
                  <div key={res.id} className="glass rounded-3xl p-5 border border-slate-200 dark:border-slate-850 flex flex-col justify-between space-y-4 hover:border-indigo-500/30 transition-all">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="bg-indigo-950/20 border border-indigo-900/10 text-indigo-400 font-bold px-2 py-0.5 rounded-lg text-[9px] uppercase">
                          {res.category === 'Escuela' ? 'Escuela de Líderes' : res.category}
                        </span>
                        {res.target_audience === 'miembro' ? (
                          <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[9px] font-bold px-2 py-0.5 rounded-lg uppercase">
                            Solo Miembros
                          </span>
                        ) : res.target_audience === 'lider' ? (
                          <span className="bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] font-bold px-2 py-0.5 rounded-lg uppercase">
                            Solo Líderes
                          </span>
                        ) : (
                          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-bold px-2 py-0.5 rounded-lg uppercase">
                            Para Visitas
                          </span>
                        )}
                        {res.destacado && (
                          <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-bold px-2 py-0.5 rounded-lg uppercase flex items-center space-x-1">
                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                            <span>Destacado</span>
                          </span>
                        )}
                      </div>

                      <h4 className="font-bold text-sm text-slate-900 dark:text-white leading-tight pt-1">{res.title}</h4>
                      <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed line-clamp-3">{res.description}</p>
                    </div>

                    <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between">
                      <span className="text-[10px] text-slate-500 font-semibold font-mono">
                        Descargas: {res.downloads_count || 0}
                      </span>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEditRecurso(res)}
                          className="p-2 text-indigo-400 hover:bg-indigo-950/40 border border-indigo-500/10 rounded-xl hover:text-indigo-300 transition-all"
                          title="Editar recurso"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteRecurso(res.id)}
                          className="p-2 text-rose-400 hover:bg-rose-950/40 border border-rose-500/10 rounded-xl hover:text-rose-300 transition-all"
                          title="Eliminar recurso"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5.5: VIAJES MISIONEROS */}
      {activeTab === 'misiones' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          {/* Formulario Crear/Editar Misión */}
          <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-850 h-fit sticky top-6">
            <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mb-6 flex items-center space-x-2">
              <Globe className="w-5 h-5 text-indigo-400" />
              <span>{editingMisionId ? 'Editar Viaje' : 'Nuevo Viaje Misionero'}</span>
            </h3>

            <form onSubmit={handleSaveMision} className="space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Título del Viaje</label>
                  <input type="text" required value={misionTitulo} onChange={(e) => setMisionTitulo(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 text-xs focus:outline-none focus:border-indigo-500" placeholder="Ej: Misión Sur 2026" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Destino</label>
                  <input type="text" required value={misionDestino} onChange={(e) => setMisionDestino(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 text-xs focus:outline-none focus:border-indigo-500" placeholder="Ciudad, País" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Inicio</label>
                    <input type="date" required value={misionInicio} onChange={(e) => setMisionInicio(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 text-xs focus:outline-none focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Fin</label>
                    <input type="date" required value={misionFin} onChange={(e) => setMisionFin(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 text-xs focus:outline-none focus:border-indigo-500" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Cupos</label>
                    <input type="number" required min="1" value={misionCupos} onChange={(e) => setMisionCupos(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 text-xs focus:outline-none focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Estado</label>
                    <select value={misionEstado} onChange={(e) => setMisionEstado(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 text-xs focus:outline-none focus:border-indigo-500">
                      <option value="abierta">Abierta</option>
                      <option value="cerrada">Cerrada</option>
                      <option value="completada">Completada</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Descripción y Requisitos</label>
                  <textarea rows="3" required value={misionDesc} onChange={(e) => setMisionDesc(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 text-xs focus:outline-none focus:border-indigo-500" placeholder="Información del viaje..."></textarea>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                {editingMisionId && (
                  <button type="button" onClick={() => { setEditingMisionId(null); setMisionTitulo(''); setMisionDesc(''); setMisionDestino(''); setMisionInicio(''); setMisionFin(''); }} className="w-1/3 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium py-2 rounded-xl text-xs">
                    Cancelar
                  </button>
                )}
                <button type="submit" disabled={loading} className="flex-1 flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-xl transition-all disabled:opacity-50 text-xs shadow-md">
                  {loading ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>{editingMisionId ? 'Guardar Cambios' : 'Publicar Viaje'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Listado de Misiones y Postulantes */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">Viajes Activos e Históricos</h3>

            {adminMisiones.length === 0 ? (
              <div className="glass rounded-3xl p-8 text-center border border-slate-200 dark:border-slate-850">
                <p className="text-slate-500 text-xs italic">No hay viajes misioneros publicados.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {adminMisiones.map((mision) => (
                  <div key={mision.id} className="glass rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-850 flex flex-col">
                    <div className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/50 bg-white/50 dark:bg-slate-900/30">
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider border ${mision.estado === 'abierta' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                            mision.estado === 'cerrada' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' :
                              'bg-slate-500/10 text-slate-600 border-slate-500/20'
                            }`}>{mision.estado}</span>
                          <span className="text-[10px] text-slate-500 font-semibold">{mision.destino}</span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">{mision.titulo}</h4>
                        <p className="text-xs text-slate-500 mt-1">{new Date(mision.fecha_inicio).toLocaleDateString()} al {new Date(mision.fecha_fin).toLocaleDateString()} | {mision.cupos} Cupos</p>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0 w-full sm:w-auto">
                        <button onClick={() => {
                          if (viewingMisionId === mision.id) setViewingMisionId(null)
                          else handleViewPostulantes(mision.id)
                        }} className="flex-1 sm:flex-none px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs font-semibold hover:bg-indigo-100 transition-all flex items-center justify-center space-x-1.5">
                          <Users className="w-3.5 h-3.5" />
                          <span>Postulantes</span>
                        </button>
                        <button onClick={() => handleEditMision(mision)} className="p-1.5 text-indigo-400 hover:bg-indigo-950/40 border border-indigo-500/10 rounded-lg transition-all" title="Editar">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDeleteMision(mision.id)} className="p-1.5 text-rose-400 hover:bg-rose-950/40 border border-rose-500/10 rounded-lg transition-all" title="Eliminar">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Postulantes Panel (Si está expandido) */}
                    {viewingMisionId === mision.id && (
                      <div className="p-5 bg-slate-50 dark:bg-slate-900/60">
                        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center justify-between">
                          <span>Lista de Postulantes ({adminMisionesPostulaciones.length})</span>
                          <span className="text-indigo-500">Misión: {mision.titulo}</span>
                        </h5>

                        {loading && <div className="py-4 text-center"><Loader className="w-4 h-4 animate-spin text-indigo-500 mx-auto" /></div>}

                        {!loading && adminMisionesPostulaciones.length === 0 ? (
                          <p className="text-xs text-slate-500 italic text-center py-4 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">No hay postulantes aún.</p>
                        ) : (
                          <div className="space-y-3">
                            {!loading && adminMisionesPostulaciones.map(post => (
                              <div key={post.id} className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                                  <div>
                                    <p className="font-bold text-xs text-slate-900 dark:text-white">{post.profiles?.nombre}</p>
                                    <div className="flex items-center text-[10px] text-slate-500 space-x-2 mt-0.5">
                                      <a href={`mailto:${post.profiles?.email}`} className="hover:text-indigo-500">{post.profiles?.email}</a>
                                      <span>•</span>
                                      <a href={`tel:${post.profiles?.tel}`} className="hover:text-indigo-500">{post.profiles?.tel || 'Sin Teléfono'}</a>
                                    </div>
                                  </div>

                                  <div className="flex items-center space-x-2">
                                    <select
                                      value={post.estado}
                                      onChange={(e) => handleUpdatePostulacion(post.id, e.target.value)}
                                      className={`text-xs font-semibold px-2 py-1 rounded-lg border focus:outline-none ${post.estado === 'aprobado' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800' :
                                        post.estado === 'rechazado' ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800' :
                                          'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800'
                                        }`}
                                    >
                                      <option value="pendiente">Pendiente</option>
                                      <option value="aprobado">Aprobado</option>
                                      <option value="rechazado">Rechazado</option>
                                    </select>
                                  </div>
                                </div>
                                <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-3 border border-slate-100 dark:border-slate-800/60">
                                  <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Motivación:</p>
                                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{post.motivacion}</p>
                                </div>
                                <div className="mt-2 text-[9px] text-slate-400 text-right">
                                  Postulado el {new Date(post.created_at).toLocaleDateString()}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: GESTIÓN DE USUARIOS */}
      {activeTab === 'usuarios' && (
        <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-850 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">Gestión de Usuarios</h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                Asigna roles y privilegios a los miembros registrados en la aplicación.
              </p>
            </div>

            {/* Buscador de usuarios */}
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearchTerm}
                onChange={(e) => setUserSearchTerm(e.target.value)}
                placeholder="Buscar por nombre o correo..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-700 dark:text-slate-200 placeholder-slate-650 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="bg-slate-50/80 dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-850/80 overflow-hidden overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-350">
              <thead className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-850/60 font-semibold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="p-4">Nombre</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Adscripción</th>
                  <th className="p-4 text-right">Rol y Privilegios</th>
                  <th className="p-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850/40">
                {profiles.filter(p =>
                  p.nombre.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
                  p.email.toLowerCase().includes(userSearchTerm.toLowerCase())
                ).length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-slate-500 italic">
                      No se encontraron usuarios coincidentes.
                    </td>
                  </tr>
                ) : (
                  profiles.filter(p =>
                    p.nombre.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
                    p.email.toLowerCase().includes(userSearchTerm.toLowerCase())
                  ).map((p) => (
                    <tr key={p.id} className="hover:bg-white dark:bg-slate-900/30 transition-colors">
                      <td className="p-4 font-bold text-slate-700 dark:text-slate-200">{p.nombre}</td>
                      <td className="p-4 font-mono text-slate-500 dark:text-slate-400">{p.email}</td>
                      <td className="p-4">
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">Célula: {p.celulas?.nombre || 'Ninguna'}</p>
                        <p className="text-[10px] text-slate-500 leading-tight mt-0.5">Ministerio: {p.ministerios?.nombre || 'Ninguno'}</p>
                      </td>
                      <td className="p-4 text-right">
                        <select
                          value={p.rol}
                          onChange={(e) => handleUpdateUserRole(p.id, e.target.value)}
                          disabled={p.id === user.id} // Evitar auto-bloqueo
                          className={`bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500 font-semibold ${p.rol === 'pastor_admin'
                            ? 'text-rose-400 border-rose-500/20'
                            : p.rol === 'lider'
                              ? 'text-indigo-400 border-indigo-500/20'
                              : p.rol === 'miembro'
                                ? 'text-blue-400 border-blue-500/20'
                                : 'text-emerald-400 border-emerald-500/20'
                            }`}
                        >
                          <option value="visita">Visita</option>
                          <option value="miembro">Miembro</option>
                          <option value="lider">Líder</option>
                          <option value="pastor_admin">Pastor / Administrador</option>
                        </select>
                        {p.id === user.id && (
                          <span className="block text-[9px] text-slate-500 font-semibold uppercase mt-1">Tú (Actual)</span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        {p.id !== user.id && p.rol !== 'pastor_admin' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(p)}
                            disabled={deletingUserId === p.id}
                            title={`Eliminar cuenta de ${p.nombre}`}
                            aria-label={`Eliminar cuenta de ${p.nombre}`}
                            className="inline-flex items-center justify-center rounded-lg p-2 text-rose-500 hover:bg-rose-500/10 disabled:opacity-50"
                          >
                            {deletingUserId === p.id
                              ? <Loader className="w-4 h-4 animate-spin" />
                              : <Trash2 className="w-4 h-4" />}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: CONFIGURACIONES */}
      {activeTab === 'configuracion' && (
        <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-850 space-y-8">

          {/* Bloque 1: Privacidad y Visibilidad */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white flex items-center space-x-2">
                <Globe className="w-5 h-5 text-indigo-400" />
                <span>Privacidad y Visibilidad de Secciones</span>
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                Define quién puede acceder a cada sección activa de la aplicación: libre para visitantes o exclusivo para miembros registrados.
              </p>
            </div>

            <div className="space-y-3">
              {[
                { key: 'devocional', label: 'Devocional Diario', available: true, desc: 'Permite leer el texto y reflexión diaria a visitantes sin iniciar sesión. El diario personal seguirá requiriendo login.' },
                { key: 'archive', label: 'Historial de Devocionales', available: true, desc: 'Permite consultar predicas y reflexiones de semanas anteriores a cualquier visitante.' },
                { key: 'deportes', label: 'Actividades', available: true, desc: 'Permite ver las actividades de Ministerio, Deportes, Recreativo, Servicio y Evangelismo (horario, mapa y líder) a visitantes o solo miembros. Para inscribirse se requiere iniciar sesión.' },
                { key: 'recursos', label: 'Biblioteca de Recursos', available: true, desc: 'Permite descargar manuales de apoyo doctrinal y kits de estudio libremente.' },
                { key: 'calendario', label: 'Calendario Oficial', available: true, desc: 'Permite visualizar el calendario de eventos y actividades sin iniciar sesión.' },
                { key: 'misiones', label: 'Misiones', available: false, desc: 'Módulo de misiones y oración por pueblos. Actualmente oculto en la navegación pública de la app.' },
                { key: 'escuela', label: 'Escuela de Líderes', available: false, desc: 'Módulo de seguimiento de discipulado y mentores. Actualmente oculto en la navegación pública de la app.' },
              ].map((mod) => {
                const isPublic = moduleVisibility && moduleVisibility[mod.key] === true
                return (
                  <div
                    key={mod.key}
                    className={`p-4 sm:p-5 bg-slate-50/80 dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all hover:border-slate-300 dark:hover:border-slate-700 ${
                      !mod.available ? 'opacity-75' : ''
                    }`}
                  >
                    <div className="space-y-1 max-w-lg">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">{mod.label}</h4>
                        {mod.available ? (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
                            Disponible
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                            Oculto en menú
                          </span>
                        )}
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center space-x-1 ${isPublic ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                          {isPublic ? <Globe className="w-3 h-3 text-emerald-500" /> : <Lock className="w-3 h-3 text-slate-400" />}
                          <span>{isPublic ? 'Acceso Libre' : 'Solo Miembros'}</span>
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">{mod.desc}</p>
                    </div>

                    {/* Control Segmentado Explícito (Público vs Privado) */}
                    <div className="flex items-center bg-slate-200/70 dark:bg-slate-950 p-1 rounded-xl shrink-0 self-end sm:self-center border border-slate-300/40 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => !isPublic && handleToggleVisibility(mod.key, false)}
                        disabled={loading}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${isPublic
                          ? 'bg-emerald-600 text-white shadow-md'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white'
                          }`}
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Público</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => isPublic && handleToggleVisibility(mod.key, true)}
                        disabled={loading}
                        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${!isPublic
                          ? 'bg-slate-700 dark:bg-slate-800 text-white shadow-md'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white'
                          }`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Solo Miembros</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
            <div className="p-4 sm:p-5 bg-slate-50/80 dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">Racha devocional</h4>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                  Muestra u oculta la racha y puntos en la experiencia del devocional. Los registros existentes se conservan.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settingsForm.show_devotional_streak !== false}
                onClick={handleToggleDevotionalStreak}
                disabled={loading}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
                  settingsForm.show_devotional_streak !== false ? 'bg-emerald-600' : 'bg-slate-400 dark:bg-slate-700'
                }`}
              >
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  settingsForm.show_devotional_streak !== false ? 'translate-x-6' : 'translate-x-1'
                }`} />
                <span className="sr-only">
                  {settingsForm.show_devotional_streak !== false ? 'Desactivar racha devocional' : 'Activar racha devocional'}
                </span>
              </button>
            </div>
          </div>

          {/* Pruebas de Mensajería WhatsApp (Kapso) */}
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div>
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-emerald-500" />
                <span>Pruebas de Mensajería WhatsApp (Kapso)</span>
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                Prueba manualmente la conexión con Kapso enviando un mensaje directo a un teléfono de prueba antes de notificar a la congregación.
              </p>
            </div>

            <div className="p-5 bg-slate-50/80 dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-850 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Teléfono de Prueba (con código de país)</label>
                  <input
                    type="tel"
                    placeholder="+56 9 1234 5678"
                    value={waTestPhone}
                    onChange={(e) => setWaTestPhone(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Mensaje de Prueba</label>
                  <input
                    type="text"
                    value={waTestMessage}
                    onChange={(e) => setWaTestMessage(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200"
                  />
                </div>
              </div>

              {waTestResult && (
                <div className={`p-4 rounded-xl text-xs space-y-1 ${waTestResult.success ? 'glass-emerald text-emerald-300' : 'glass-rose text-rose-300'}`}>
                  <p className="font-bold flex items-center space-x-1.5">
                    {waTestResult.success ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
                    <span>{waTestResult.success ? '¡Mensaje enviado con éxito por Kapso!' : 'Ocurrió un problema enviando por Kapso'}</span>
                  </p>
                  {waTestResult.error && <p className="text-[11px] opacity-90">{String(waTestResult.error)}</p>}
                  {waTestResult.detalles && (
                    <pre className="text-[10px] bg-black/30 p-2 rounded max-h-32 overflow-y-auto mt-2 hide-scrollbar">
                      {JSON.stringify(waTestResult.detalles, null, 2)}
                    </pre>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={waSending || !waTestPhone.trim()}
                onClick={async () => {
                  setWaSending(true)
                  setWaTestResult(null)
                  try {
                    const res = await sendWhatsAppMessage({
                      to: waTestPhone,
                      templateName: 'test_bienvenida_ibvn_app',
                      languageCode: 'es_CL'
                    })
                    setWaTestResult(res)
                  } catch (err) {
                    setWaTestResult({ success: false, error: err.message || String(err) })
                  } finally {
                    setWaSending(false)
                  }
                }}
                className="flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 px-5 rounded-xl text-xs transition-all active:scale-95 disabled:opacity-50"
              >
                {waSending ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    <span>Conectando con Kapso...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Enviar WhatsApp de Prueba</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Ajustes Globales de la App */}
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div>
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white flex items-center space-x-2">
                <Building className="w-5 h-5 text-indigo-400" />
                <span>Información e Identidad de la Iglesia</span>
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                Personaliza el nombre de la iglesia, logo, redes sociales y calendario para todos los usuarios.
              </p>
            </div>

            <form onSubmit={handleSaveChurchSettings} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Nombre de la Iglesia</label>
                  <input type="text" value={settingsForm.name || ''} onChange={e => setSettingsForm({ ...settingsForm, name: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200" required />
                </div>
                <div className="md:col-span-2 flex flex-col sm:flex-row items-center gap-4 p-4 bg-slate-500/5 rounded-2xl border border-slate-200/50 dark:border-slate-800/80 mb-2">
                  <div className="relative w-20 h-20 rounded-2xl bg-slate-900 border border-slate-700/50 flex items-center justify-center overflow-hidden shrink-0 shadow-sm p-1">
                    <img 
                      src={settingsForm.logo_url || defaultLogo} 
                      alt="Logo" 
                      onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = defaultLogo; }}
                      className="w-full h-full object-contain" 
                    />
                    {uploadingLogo && (
                      <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center">
                        <Loader className="w-5 h-5 text-indigo-400 animate-spin" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5 text-center sm:text-left">
                    <h5 className="text-xs font-bold text-slate-700 dark:text-slate-200">Logotipo de la Iglesia</h5>
                    <p className="text-[10px] text-slate-400">Sube una imagen. Se recortará automáticamente a formato cuadrado (512x512px) de alta calidad.</p>
                    <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                      <button
                        type="button"
                        onClick={() => document.getElementById('logo-file-input').click()}
                        disabled={uploadingLogo}
                        className="bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600/20 border border-indigo-500/20 text-[10px] font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        Seleccionar Imagen
                      </button>
                      <input
                        id="logo-file-input"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleLogoUpload}
                        disabled={uploadingLogo}
                      />
                      {settingsForm.logo_url && (
                        <button
                          type="button"
                          onClick={() => setSettingsForm({ ...settingsForm, logo_url: '' })}
                          className="bg-rose-600/10 text-rose-600 dark:text-rose-400 hover:bg-rose-600/20 border border-rose-500/20 text-[10px] font-semibold px-3 py-1.5 rounded-lg transition-colors"
                        >
                          Eliminar Logo
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">URL del Logo (Opcional - obtenido al subir imagen)</label>
                  <input type="url" value={settingsForm.logo_url || ''} onChange={e => setSettingsForm({ ...settingsForm, logo_url: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200" placeholder="https://..." />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Dirección Principal</label>
                  <input type="text" value={settingsForm.address || ''} onChange={e => setSettingsForm({ ...settingsForm, address: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">URL Calendario Público (Ej. Google Calendar HTML)</label>
                  <input type="url" value={settingsForm.calendar_url || ''} onChange={e => setSettingsForm({ ...settingsForm, calendar_url: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200" placeholder="https://calendar.google.com/calendar/embed?src=..." />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Teléfono Público</label>
                  <input type="text" value={settingsForm.phone || ''} onChange={e => setSettingsForm({ ...settingsForm, phone: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Email Público</label>
                  <input type="email" value={settingsForm.email || ''} onChange={e => setSettingsForm({ ...settingsForm, email: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Nombre Mayordomo / Pastor General</label>
                  <input type="text" value={settingsForm.mayordomo_name || ''} onChange={e => setSettingsForm({ ...settingsForm, mayordomo_name: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Facebook URL</label>
                  <input type="url" value={settingsForm.social_facebook || ''} onChange={e => setSettingsForm({ ...settingsForm, social_facebook: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Instagram URL</label>
                  <input type="url" value={settingsForm.social_instagram || ''} onChange={e => setSettingsForm({ ...settingsForm, social_instagram: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold uppercase block mb-1">YouTube URL</label>
                  <input type="url" value={settingsForm.social_youtube || ''} onChange={e => setSettingsForm({ ...settingsForm, social_youtube: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-700 dark:text-slate-200" />
                </div>
              </div>
              <div className="flex justify-end pt-4">
                <button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2 px-6 rounded-xl transition-all text-xs font-display flex items-center space-x-2">
                  <Save className="w-4 h-4" />
                  <span>Guardar Ajustes Globales</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 8: MINISTERIOS CRUD */}
      {activeTab === 'ministerios_crud' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          {/* Formulario Crear/Editar */}
          <div className="glass rounded-3xl p-6 border border-slate-200 dark:border-slate-850 h-fit sticky top-6">
            <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mb-6 flex items-center space-x-2">
              <Award className="w-5 h-5 text-indigo-400" />
              <span>{editingMinId ? 'Editar Ministerio' : 'Nuevo Ministerio'}</span>
            </h3>

            <form onSubmit={handleSaveMinisterio} className="space-y-4">
              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Nombre</label>
                <input type="text" required value={minNombre} onChange={(e) => setMinNombre(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 text-xs focus:outline-none focus:border-indigo-500" placeholder="Ej: Alabanza" />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Descripción</label>
                <textarea rows="3" value={minDesc} onChange={(e) => setMinDesc(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 text-xs focus:outline-none focus:border-indigo-500" placeholder="Objetivo del ministerio..."></textarea>
              </div>
              <div>
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Líder Asignado (Opcional)</label>
                <select value={minLiderId} onChange={(e) => setMinLiderId(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-slate-600 dark:text-slate-300 text-xs focus:outline-none focus:border-indigo-500">
                  <option value="">Sin Asignar</option>
                  {profiles.filter(p => p.rol === 'lider' || p.rol === 'pastor_admin').map(p => (
                    <option key={p.id} value={p.id}>{p.nombre} ({p.rol})</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                {editingMinId && (
                  <button type="button" onClick={() => { setEditingMinId(null); setMinNombre(''); setMinDesc(''); setMinLiderId(''); }} className="w-1/3 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium py-2 rounded-xl text-xs">
                    Cancelar
                  </button>
                )}
                <button type="submit" disabled={loading} className="flex-1 flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-xl transition-all disabled:opacity-50 text-xs shadow-md">
                  {loading ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>{editingMinId ? 'Guardar Cambios' : 'Crear Ministerio'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Listado de Ministerios */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">Ministerios Actuales</h3>

            {ministerios.length === 0 ? (
              <div className="glass rounded-3xl p-8 text-center border border-slate-200 dark:border-slate-850">
                <p className="text-slate-500 text-xs italic">No hay ministerios registrados.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ministerios.map((min) => {
                  const lider = profiles.find(p => p.id === min.lider_id)
                  return (
                    <div key={min.id} className="glass rounded-3xl p-5 border border-slate-200 dark:border-slate-850 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center space-x-2">
                          <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                          <span>{min.nombre}</span>
                        </h4>
                        {min.descripcion && (
                          <p className="text-slate-500 dark:text-slate-400 text-xs mt-2 line-clamp-2">{min.descripcion}</p>
                        )}
                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/50">
                          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Líder Asignado</p>
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{lider ? lider.nombre : <span className="text-slate-400 italic font-normal">Sin asignar</span>}</p>
                        </div>
                      </div>
                      <div className="flex justify-end space-x-2 mt-4">
                        <button onClick={() => handleEditMinisterio(min)} className="p-1.5 text-indigo-400 hover:bg-indigo-950/40 border border-indigo-500/10 rounded-lg transition-all" title="Editar">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDeleteMinisterio(min.id)} className="p-1.5 text-rose-400 hover:bg-rose-950/40 border border-rose-500/10 rounded-lg transition-all" title="Eliminar">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  )
}
