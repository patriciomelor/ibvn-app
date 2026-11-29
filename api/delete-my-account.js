import { createClient } from '@supabase/supabase-js'

function getClients() {
  const env = globalThis.process?.env || {}
  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  const anonKey = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    throw new Error('Faltan variables de entorno de Supabase para eliminar la cuenta.')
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
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS,POST')
  res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type')
  res.setHeader('Cache-Control', 'no-store')

  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido.' })

  try {
    const authorization = req.headers.authorization || ''
    const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1]
    if (!accessToken) {
      return res.status(401).json({ error: 'Autenticación requerida.' })
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
    if (String(body.confirmation || '').trim().toUpperCase() !== 'ELIMINAR') {
      return res.status(400).json({ error: 'Debes escribir ELIMINAR para confirmar la supresión definitiva de tu cuenta.' })
    }

    const { authClient, adminClient } = getClients()
    const { data: { user: caller }, error: callerError } = await authClient.auth.getUser(accessToken)
    if (callerError || !caller) {
      return res.status(401).json({ error: 'La sesión no es válida o expiró.' })
    }

    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('rol')
      .eq('id', caller.id)
      .maybeSingle()

    // Evitar dejar la aplicación sin ningún pastor_admin activo
    if (callerProfile?.rol === 'pastor_admin') {
      const { count } = await adminClient
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('rol', 'pastor_admin')

      if ((count || 0) <= 1) {
        return res.status(400).json({
          error: 'Eres el único administrador pastoral activo. Asigna otro pastor/admin antes de eliminar tu cuenta.'
        })
      }
    }

    // Limpiar avatar en Storage (mejor esfuerzo, no bloqueante)
    try {
      const { data: avatarFiles } = await adminClient.storage.from('avatars').list('', {
        search: caller.id
      })
      const matchingPaths = (avatarFiles || [])
        .map((file) => file.name)
        .filter((name) => name.startsWith(`${caller.id}.`))
      if (matchingPaths.length > 0) {
        await adminClient.storage.from('avatars').remove(matchingPaths)
      }
    } catch (storageErr) {
      console.warn('No se pudo limpiar avatar del usuario al eliminar cuenta:', storageErr.message)
    }

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(caller.id)
    if (deleteError) throw deleteError

    return res.status(200).json({ success: true })
  } catch (error) {
    console.error('Error self-deleting user account:', error)
    return res.status(500).json({
      error: 'No se pudo eliminar tu cuenta en este momento. Inténtalo nuevamente o contacta a la iglesia.'
    })
  }
}
