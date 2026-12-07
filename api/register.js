import { createClient } from '@supabase/supabase-js'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function getAdminClient() {
  const env = globalThis.process?.env || {}
  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Faltan variables de entorno de Supabase para registrar usuarios.')
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}

function parseBody(body) {
  if (!body) return {}
  if (typeof body === 'string') {
    try {
      return JSON.parse(body)
    } catch {
      return null
    }
  }
  return typeof body === 'object' ? body : null
}

function mapCreateUserError(error) {
  const message = String(error?.message || '').toLowerCase()
  const code = String(error?.code || '').toLowerCase()
  const status = Number(error?.status || 0)

  if (
    code === 'email_exists' ||
    code === 'user_already_exists' ||
    message.includes('already been registered') ||
    message.includes('already exists') ||
    message.includes('duplicate')
  ) {
    return {
      status: 409,
      error: 'Ya existe una cuenta registrada con este correo electrónico. Intenta iniciar sesión.'
    }
  }

  if (code === 'email_address_invalid' || message.includes('invalid email')) {
    return {
      status: 400,
      error: 'El correo electrónico ingresado no es válido.'
    }
  }

  if (code === 'weak_password' || message.includes('password')) {
    return {
      status: 400,
      error: 'La contraseña debe tener al menos 6 caracteres.'
    }
  }

  if (status === 429 || message.includes('rate limit') || message.includes('too many requests')) {
    return {
      status: 429,
      error: 'Se alcanzó el límite temporal de solicitudes. Espera unos minutos e inténtalo nuevamente.'
    }
  }

  return {
    status: 500,
    error: 'No se pudo crear la cuenta en este momento. Inténtalo nuevamente.'
  }
}

export default async function handler(req, res) {
  const origin = req.headers.origin
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin)
  res.setHeader('Vary', 'Origin')
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS,POST')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Cache-Control', 'no-store')

  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido.' })

  const payload = parseBody(req.body)
  if (!payload) {
    return res.status(400).json({ error: 'Solicitud con formato inválido.' })
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
  const password = typeof payload.password === 'string' ? payload.password : ''
  const nombre = typeof payload.nombre === 'string' ? payload.nombre.trim() : ''
  const tel = typeof payload.tel === 'string' ? payload.tel.trim() : ''
  const whatsappOptin = payload.whatsappOptin === true
  const whatsappOptinDate = whatsappOptin ? new Date().toISOString() : null
  const privacyConsent = payload.privacyConsent === true
  const isAdultOrAuthorized = payload.isAdultOrAuthorized === true
  const privacyPolicyVersion =
    typeof payload.privacyPolicyVersion === 'string' && payload.privacyPolicyVersion.trim()
      ? payload.privacyPolicyVersion.trim().slice(0, 40)
      : '2026-12-v1'
  const privacyConsentDate = privacyConsent ? new Date().toISOString() : null

  if (!nombre || nombre.length > 120) {
    return res.status(400).json({ error: 'Ingresa tu nombre completo.' })
  }
  if (!email || email.length > 254 || !emailPattern.test(email)) {
    return res.status(400).json({ error: 'Ingresa un correo electrónico válido.' })
  }
  if (!tel || tel.length > 30) {
    return res.status(400).json({ error: 'Ingresa un teléfono de contacto válido.' })
  }
  if (password.length < 6 || password.length > 128) {
    return res.status(400).json({ error: 'La contraseña debe tener entre 6 y 128 caracteres.' })
  }
  if (!privacyConsent || !isAdultOrAuthorized) {
    return res.status(400).json({
      error: 'Debes autorizar la Política de Privacidad (Ley N° 21.719) y declarar mayoría de 14 años o autorización de tu representante legal.'
    })
  }

  try {
    const adminClient = getAdminClient()

    const { data, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        nombre,
        tel,
        whatsapp_optin: whatsappOptin,
        whatsapp_optin_date: whatsappOptinDate,
        privacy_consent: privacyConsent,
        privacy_consent_date: privacyConsentDate,
        privacy_policy_version: privacyPolicyVersion,
        is_adult_or_authorized: isAdultOrAuthorized,
        rol: 'visita'
      }
    })

    if (createError) {
      const mapped = mapCreateUserError(createError)
      if (mapped.status >= 500) {
        console.error('Error creating user in Supabase Auth:', createError)
      }
      return res.status(mapped.status).json({ error: mapped.error })
    }

    const createdUser = data?.user
    if (!createdUser?.id) {
      return res.status(500).json({ error: 'No se pudo completar la creación de la cuenta.' })
    }

    // Sincronizar perfil y consentimientos (con respaldo si la migración mvp16 aún no fue ejecutada)
    const baseProfileRow = {
      id: createdUser.id,
      email,
      nombre,
      tel,
      whatsapp_optin: whatsappOptin,
      whatsapp_optin_date: whatsappOptinDate,
      rol: 'visita'
    }

    const { error: profileError } = await adminClient
      .from('profiles')
      .upsert(
        {
          ...baseProfileRow,
          privacy_consent: privacyConsent,
          privacy_consent_date: privacyConsentDate,
          privacy_policy_version: privacyPolicyVersion,
          is_adult_or_authorized: isAdultOrAuthorized
        },
        { onConflict: 'id' }
      )

    if (profileError) {
      const { error: fallbackProfileError } = await adminClient
        .from('profiles')
        .upsert(baseProfileRow, { onConflict: 'id' })
      if (fallbackProfileError) {
        console.warn('No se pudo sincronizar profiles tras createUser:', fallbackProfileError.message)
      }
    }

    const { error: spiritualError } = await adminClient
      .from('spiritual_records')
      .upsert({ user_id: createdUser.id }, { onConflict: 'user_id', ignoreDuplicates: true })

    if (spiritualError) {
      console.warn('No se pudo sincronizar spiritual_records tras createUser:', spiritualError.message)
    }

    return res.status(201).json({
      success: true,
      user: {
        id: createdUser.id,
        email: createdUser.email
      }
    })
  } catch (error) {
    console.error('Error registering user:', error)
    return res.status(500).json({
      error: 'No se pudo crear la cuenta. Verifica la configuración del servidor e inténtalo nuevamente.'
    })
  }
}
