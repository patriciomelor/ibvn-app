// Configuración y utilidades para el módulo de Actividades (ex Deportes)

export const ACTIVITY_CATEGORIES = [
  'Ministerio',
  'Deportes',
  'Recreativo',
  'Servicio',
  'Evangelismo'
]

export const SANTIAGO_COMUNAS = [
  'Santiago',
  'Providencia',
  'Ñuñoa',
  'Macul',
  'La Florida',
  'Las Condes',
  'Vitacura',
  'La Reina',
  'Peñalolén',
  'Maipú',
  'Puente Alto',
  'San Bernardo',
  'San Miguel',
  'San Joaquín',
  'La Cisterna',
  'El Bosque',
  'Estación Central',
  'Independencia',
  'Recoleta',
  'Conchalí',
  'Huechuraba',
  'Quilicura',
  'Pudahuel',
  'Quinta Normal',
  'Lo Prado',
  'Cerro Navia',
  'Renca',
  'Lo Barnechea',
  'Pedro Aguirre Cerda',
  'Lo Espejo',
  'La Granja',
  'La Pintana',
  'Cerrillos',
  'San Ramón',
  'Colina',
  'Lampa',
  'Buin',
  'Paine',
  'Valparaíso',
  'Viña del Mar',
  'Concepción',
  'Temuco',
  'Antofagasta',
  'La Serena',
  'Rancagua',
  'Talca',
  'Puerto Montt'
]

export function getCategoryMeta(category = '') {
  const normalized = String(category).trim().toLowerCase()
  if (normalized === 'ministerio') {
    return {
      label: 'Ministerio',
      badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30',
      iconColor: 'text-indigo-500'
    }
  }
  if (normalized === 'deportes' || normalized.includes('fútbol') || normalized.includes('futbol') || normalized.includes('básquet') || normalized.includes('trekking')) {
    return {
      label: category || 'Deportes',
      badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
      iconColor: 'text-emerald-500'
    }
  }
  if (normalized === 'recreativo' || normalized.includes('recreación')) {
    return {
      label: 'Recreativo',
      badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
      iconColor: 'text-amber-500'
    }
  }
  if (normalized === 'servicio') {
    return {
      label: 'Servicio',
      badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
      iconColor: 'text-sky-500'
    }
  }
  if (normalized === 'evangelismo') {
    return {
      label: 'Evangelismo',
      badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
      iconColor: 'text-rose-500'
    }
  }

  return {
    label: category || 'Actividad',
    badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30',
    iconColor: 'text-indigo-500'
  }
}

export function buildGoogleMapsUrl({ lat, lng, localidad, direccion, comuna, place }) {
  const latNum = Number(lat)
  const lngNum = Number(lng)
  if (Number.isFinite(latNum) && Number.isFinite(lngNum) && (latNum !== 0 || lngNum !== 0)) {
    return `https://www.google.com/maps/search/?api=1&query=${latNum},${lngNum}`
  }

  const queryParts = [localidad, direccion, comuna].map((s) => String(s || '').trim()).filter(Boolean)
  const query = queryParts.length > 0 ? queryParts.join(', ') : String(place || '').trim()
  if (!query) return ''
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${query}, Chile`)}`
}

export function formatActivityLocation(act = {}) {
  const parts = [act.localidad, act.direccion, act.comuna]
    .map((v) => String(v || '').trim())
    .filter(Boolean)
  if (parts.length > 0) return parts.join(' · ')
  return act.place || 'Ubicación por confirmar'
}

export function formatActivitySchedule(act = {}) {
  const datePart = act.datetime
    ? new Date(act.datetime).toLocaleDateString('es-CL', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
      })
    : ''
  const timePart = act.horario?.trim()
    ? act.horario.trim()
    : act.datetime
      ? `${new Date(act.datetime).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })} hrs`
      : ''

  return [datePart, timePart].filter(Boolean).join(' · ')
}
