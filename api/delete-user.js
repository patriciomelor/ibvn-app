import { createClient } from '@supabase/supabase-js'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function getClients() {
  const env = globalThis.process?.env || {}
  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  const anonKey = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    throw new Error('Faltan variables de entorno de Supabase para administrar usuarios.')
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

  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido.' })

  try {
    const authorization = req.headers.authorization || ''
    const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1]
    if (!accessToken) return res.status(401).json({ error: 'Autenticación requerida.' })

    const { userId } = req.body || {}
    if (typeof userId !== 'string' || !uuidPattern.test(userId)) {
      return res.status(400).json({ error: 'Identificador de usuario no válido.' })
    }

    const { authClient, adminClient } = getClients()
    const { data: { user: caller }, error: callerError } = await authClient.auth.getUser(accessToken)
    if (callerError || !caller) return res.status(401).json({ error: 'La sesión no es válida.' })
    if (caller.id === userId) return res.status(400).json({ error: 'No puedes eliminar tu propia cuenta.' })

    const { data: callerProfile, error: roleError } = await adminClient
      .from('profiles')
      .select('rol')
      .eq('id', caller.id)
      .maybeSingle()
    if (roleError) throw roleError
    if (callerProfile?.rol !== 'pastor_admin') {
      return res.status(403).json({ error: 'Solo un pastor puede eliminar usuarios.' })
    }

    const { data: targetProfile, error: targetError } = await adminClient
      .from('profiles')
      .select('rol')
      .eq('id', userId)
      .maybeSingle()
    if (targetError) throw targetError
    if (!targetProfile) return res.status(404).json({ error: 'No se encontró el usuario.' })
    if (targetProfile.rol === 'pastor_admin') {
      return res.status(403).json({ error: 'No se pueden eliminar cuentas pastorales desde esta herramienta.' })
    }

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId)
    if (deleteError) throw deleteError

    return res.status(200).json({ success: true })
  } catch (error) {
    console.error('Error deleting user:', error)
    return res.status(500).json({ error: 'No se pudo eliminar la cuenta. Revisa las dependencias asociadas e inténtalo nuevamente.' })
  }
}
