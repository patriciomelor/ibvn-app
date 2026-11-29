const WHATSAPP_ENDPOINT = '/api/whatsapp-notify'

export async function sendWhatsAppMessage({ to, recipients, message, templateName, languageCode, templateParams }) {
  const response = await fetch(WHATSAPP_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to, recipients, message, templateName, languageCode, templateParams })
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data?.error || 'Error enviando mensaje por WhatsApp')
  }

  return data
}

function cleanPhone(tel) {
  if (!tel) return ''
  return String(tel).replace(/\D/g, '')
}

async function notifySubscribers(message, supabase) {
  const { data: subscribers, error } = await supabase
    .from('profiles')
    .select('nombre, tel')
    .eq('whatsapp_optin', true)
    .not('tel', 'is', null)

  if (error) throw error

  const seen = new Set()
  const recipients = subscribers
    .map(({ tel }) => tel)
    .filter(tel => {
      const cleaned = cleanPhone(tel)
      if (!cleaned) return false
      if (seen.has(cleaned)) return false
      seen.add(cleaned)
      return true
    })

  if (recipients.length === 0) {
    return { success: true, summary: { total: 0, enviadosExitosamente: 0, fallidos: 0 }, detalles: [] }
  }

  return sendWhatsAppMessage({
    recipients,
    message
  })
}

export async function notifySubscribersAboutDevocional(titulo, supabase) {
  const { data: subscribers, error } = await supabase
    .from('profiles')
    .select('nombre, tel')
    .eq('whatsapp_optin', true)
    .not('tel', 'is', null)

  if (error) throw error

  if (subscribers.length === 0) {
    return { success: true, summary: { total: 0, enviadosExitosamente: 0, fallidos: 0 }, detalles: [] }
  }

  const uniqueSubscribers = []
  const seen = new Set()
  for (const sub of subscribers) {
    const cleaned = cleanPhone(sub.tel)
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned)
      uniqueSubscribers.push(sub)
    }
  }

  const results = []

  for (const { nombre, tel } of uniqueSubscribers) {
    try {
      const res = await sendWhatsAppMessage({
        to: tel,
        templateName: 'ibvn_nuevo_devocional',
        languageCode: 'es_CL',
        templateParams: [nombre, titulo]
      })
      results.push(...(res.detalles || []))
    } catch (err) {
      results.push({
        phone: tel,
        status: 'error',
        error: err.message
      })
    }
  }

  const totalSuccess = results.filter(r => r.status === 'success').length
  const totalError = results.filter(r => r.status === 'error').length

  return {
    success: totalSuccess > 0,
    summary: {
      total: results.length,
      enviadosExitosamente: totalSuccess,
      fallidos: totalError
    },
    detalles: results
  }
}

export async function notifySubscribersAboutResource(title, category, supabase) {
  const { data: subscribers, error } = await supabase
    .from('profiles')
    .select('nombre, tel')
    .eq('whatsapp_optin', true)
    .not('tel', 'is', null)

  if (error) throw error

  if (subscribers.length === 0) {
    return { success: true, summary: { total: 0, enviadosExitosamente: 0, fallidos: 0 }, detalles: [] }
  }

  const uniqueSubscribers = []
  const seen = new Set()
  for (const sub of subscribers) {
    const cleaned = cleanPhone(sub.tel)
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned)
      uniqueSubscribers.push(sub)
    }
  }

  const results = []

  for (const { nombre, tel } of uniqueSubscribers) {
    try {
      const res = await sendWhatsAppMessage({
        to: tel,
        templateName: 'ibvn_nuevo_recurso',
        languageCode: 'es_CL',
        templateParams: [nombre, title, category]
      })
      results.push(...(res.detalles || []))
    } catch (err) {
      results.push({
        phone: tel,
        status: 'error',
        error: err.message
      })
    }
  }

  const totalSuccess = results.filter(r => r.status === 'success').length
  const totalError = results.filter(r => r.status === 'error').length

  return {
    success: totalSuccess > 0,
    summary: {
      total: results.length,
      enviadosExitosamente: totalSuccess,
      fallidos: totalError
    },
    detalles: results
  }
}

export async function notifySubscribersAboutActivity(activity, supabase) {
  const { data: subscribers, error } = await supabase
    .from('profiles')
    .select('nombre, tel')
    .eq('whatsapp_optin', true)
    .not('tel', 'is', null)

  if (error) throw error

  if (!subscribers || subscribers.length === 0) {
    return { success: true, summary: { total: 0, enviadosExitosamente: 0, fallidos: 0 }, detalles: [] }
  }

  const uniqueSubscribers = []
  const seen = new Set()
  for (const sub of subscribers) {
    const cleaned = cleanPhone(sub.tel)
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned)
      uniqueSubscribers.push(sub)
    }
  }

  const categoria = activity.sport_type || 'Actividad'
  const titulo = activity.title || 'Nueva actividad'
  const horario =
    activity.horario?.trim() ||
    (activity.datetime
      ? new Date(activity.datetime).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' })
      : 'Por confirmar')
  const ubicacion =
    [activity.localidad, activity.direccion, activity.comuna].filter(Boolean).join(', ') ||
    activity.place ||
    'Por confirmar'
  const lider = activity.lider_nombre || 'Equipo Pastoral'
  const appUrl = typeof window !== 'undefined' ? `${window.location.origin}/actividades` : ''

  const results = []

  for (const { nombre, tel } of uniqueSubscribers) {
    try {
      const res = await sendWhatsAppMessage({
        to: tel,
        templateName: 'ibvn_nueva_actividad',
        languageCode: 'es_CL',
        templateParams: [nombre || 'Hermano/a', titulo, categoria, horario, ubicacion, lider]
      })

      // Si el template aún no está aprobado en Kapso/Meta, intentar texto directo como respaldo
      if (!res?.success) {
        const fallbackText = [
          `Hola ${nombre || 'hermano/a'}, te invitamos a una nueva actividad en IBVN App:`,
          `• Actividad: ${titulo} (${categoria})`,
          `• Horario: ${horario}`,
          `• Lugar: ${ubicacion}`,
          `• Líder responsable: ${lider}`,
          activity.maps_url ? `• Mapa: ${activity.maps_url}` : null,
          appUrl ? `Inscríbete aquí: ${appUrl}` : null
        ]
          .filter(Boolean)
          .join('\n')

        const fallbackRes = await sendWhatsAppMessage({ to: tel, message: fallbackText })
        results.push(...(fallbackRes.detalles || []))
      } else {
        results.push(...(res.detalles || []))
      }
    } catch (err) {
      results.push({
        phone: tel,
        status: 'error',
        error: err.message
      })
    }
  }

  const totalSuccess = results.filter(r => r.status === 'success').length
  const totalError = results.filter(r => r.status === 'error').length

  return {
    success: totalSuccess > 0,
    summary: {
      total: results.length,
      enviadosExitosamente: totalSuccess,
      fallidos: totalError
    },
    detalles: results
  }
}