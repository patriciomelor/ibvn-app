import { createClient } from '@supabase/supabase-js'

function getClients() {
  const env = globalThis.process?.env || {}
  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  const anonKey = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    throw new Error('Faltan variables de entorno de Supabase para exportar datos.')
  }

  return {
    authClient: createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    }),
    adminClient: createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    })
  }
}

export default async function handler(req, res) {
  const origin = req.headers.origin
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin)
  res.setHeader('Vary', 'Origin')
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS,GET')
  res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type')
  res.setHeader('Cache-Control', 'no-store')

  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método no permitido.' })

  try {
    const authorization = req.headers.authorization || ''
    const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1]
    if (!accessToken) {
      return res.status(401).json({ error: 'Autenticación requerida.' })
    }

    const { authClient, adminClient } = getClients()
    const { data: { user: caller }, error: callerError } = await authClient.auth.getUser(accessToken)
    if (callerError || !caller) {
      return res.status(401).json({ error: 'La sesión no es válida o expiró.' })
    }

    const [profileRes, spiritualRes, journalRes, sportsRes] = await Promise.all([
      adminClient
        .from('profiles')
        .select('id, email, nombre, tel, direccion, fecha_nacimiento, como_llego, avatar_url, rol, cargo, theme_palette, whatsapp_optin, whatsapp_optin_date, privacy_consent, privacy_consent_date, privacy_policy_version, analytics_consent, analytics_consent_date, is_adult_or_authorized, created_at')
        .eq('id', caller.id)
        .maybeSingle(),
      adminClient
        .from('spiritual_records')
        .select('bautizado, fecha_bautismo, conectar, crecer, intro_lid, dones, aplicadas, created_at, updated_at')
        .eq('user_id', caller.id)
        .maybeSingle(),
      adminClient
        .from('devotional_journal')
        .select('id, devocional_id, apreciacion, cambios, accion_personal, oracion_personal, created_at')
        .eq('user_id', caller.id)
        .order('created_at', { ascending: false }),
      adminClient
        .from('sport_registrations')
        .select('id, activity_id, created_at')
        .eq('user_id', caller.id)
    ])

    // Fallback si las columnas nuevas de migración mvp16 aún no existen en profiles
    let profileData = profileRes.data
    if (profileRes.error) {
      const fallbackProfile = await adminClient
        .from('profiles')
        .select('id, email, nombre, tel, direccion, fecha_nacimiento, como_llego, avatar_url, rol, cargo, theme_palette, whatsapp_optin, whatsapp_optin_date, created_at')
        .eq('id', caller.id)
        .maybeSingle()
      profileData = fallbackProfile.data || null
    }

    // Fallback si accion_personal no existe en devotional_journal
    let journalData = journalRes.data || []
    if (journalRes.error) {
      const fallbackJournal = await adminClient
        .from('devotional_journal')
        .select('id, devocional_id, apreciacion, cambios, oracion_personal, created_at')
        .eq('user_id', caller.id)
        .order('created_at', { ascending: false })
      journalData = fallbackJournal.data || []
    }

    const exportPayload = {
      marco_legal: 'Ley N° 21.719 de Protección de Datos Personales (Chile) — Derechos de Acceso y Portabilidad',
      exportado_en: new Date().toISOString(),
      titular: {
        id: caller.id,
        email: caller.email,
        cuenta_creada_en: caller.created_at,
        ultimo_acceso_en: caller.last_sign_in_at,
        metadatos_consentimiento: {
          privacy_consent: profileData?.privacy_consent ?? caller.user_metadata?.privacy_consent ?? null,
          privacy_consent_date: profileData?.privacy_consent_date ?? caller.user_metadata?.privacy_consent_date ?? null,
          privacy_policy_version: profileData?.privacy_policy_version ?? caller.user_metadata?.privacy_policy_version ?? null,
          whatsapp_optin: profileData?.whatsapp_optin ?? caller.user_metadata?.whatsapp_optin ?? false,
          whatsapp_optin_date: profileData?.whatsapp_optin_date ?? caller.user_metadata?.whatsapp_optin_date ?? null,
          analytics_consent: profileData?.analytics_consent ?? null,
          analytics_consent_date: profileData?.analytics_consent_date ?? null
        }
      },
      perfil: profileData,
      registro_espiritual: spiritualRes.error ? null : (spiritualRes.data || null),
      diario_devocional: journalData,
      inscripciones_actividades: sportsRes.error ? [] : (sportsRes.data || [])
    }

    const fileDate = new Date().toISOString().slice(0, 10)
    res.setHeader('Content-Disposition', `attachment; filename="mis-datos-ibvn-${fileDate}.json"`)
    return res.status(200).json(exportPayload)
  } catch (error) {
    console.error('Error exporting user data:', error)
    return res.status(500).json({ error: 'No se pudo generar la exportación de tus datos. Inténtalo nuevamente.' })
  }
}
