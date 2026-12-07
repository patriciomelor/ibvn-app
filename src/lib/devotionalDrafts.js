// Gestión de borradores locales y normalización del diario devocional

const DRAFT_PREFIX = 'ibvn_devocional_draft'

export const EMPTY_JOURNAL = {
  gratitud_1: '',
  gratitud_2: '',
  gratitud_3: '',
  oracion_personal: '',
  accion_personal: '',
  accion_completada: false,
  apreciacion: '',
  cambios: ''
}

function getDraftKey(userId, devocionalId) {
  return `${DRAFT_PREFIX}:${userId || 'guest'}:${devocionalId}`
}

/**
 * Normaliza una entrada de BD (soportando esquemas nuevos y legacy) al formato del formulario.
 */
export function normalizeJournalEntry(entry) {
  if (!entry) return { ...EMPTY_JOURNAL }

  let g1 = entry.gratitud_1 || ''
  let g2 = entry.gratitud_2 || ''
  let g3 = entry.gratitud_3 || ''

  if (!g1 && !g2 && !g3 && entry.apreciacion) {
    const lines = String(entry.apreciacion)
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    g1 = lines[0]?.replace(/^[0-9]+\.\s*/, '') || ''
    g2 = lines[1]?.replace(/^[0-9]+\.\s*/, '') || ''
    g3 = lines[2]?.replace(/^[0-9]+\.\s*/, '') || ''
  }

  let accionPersonal = entry.accion_personal || ''
  if (!accionPersonal && entry.cambios) {
    const match = String(entry.cambios).match(
      /Acción:\s*(.+?)(?:\s*\|\s*(?:Acción diaria realizada|Estado:.*))?$/i
    )
    if (match?.[1]) {
      accionPersonal = match[1].trim()
    } else if (entry.cambios !== 'Acción diaria realizada' && entry.cambios !== 'Completado') {
      accionPersonal = entry.cambios
    }
  }

  return {
    gratitud_1: g1,
    gratitud_2: g2,
    gratitud_3: g3,
    oracion_personal: entry.oracion_personal || '',
    accion_personal: accionPersonal,
    accion_completada:
      Boolean(entry.accion_completada) ||
      String(entry.cambios || '').includes('Acción diaria realizada'),
    apreciacion: entry.apreciacion || '',
    cambios: entry.cambios || ''
  }
}

export function hasJournalContent(journal) {
  if (!journal) return false
  return Boolean(
    String(journal.gratitud_1 || '').trim() ||
    String(journal.gratitud_2 || '').trim() ||
    String(journal.gratitud_3 || '').trim() ||
    String(journal.oracion_personal || '').trim() ||
    String(journal.accion_personal || '').trim() ||
    journal.accion_completada === true
  )
}

export function isJournalDifferent(current, saved) {
  const a = normalizeJournalEntry(current)
  const b = normalizeJournalEntry(saved)
  return (
    a.gratitud_1 !== b.gratitud_1 ||
    a.gratitud_2 !== b.gratitud_2 ||
    a.gratitud_3 !== b.gratitud_3 ||
    a.oracion_personal !== b.oracion_personal ||
    a.accion_personal !== b.accion_personal ||
    a.accion_completada !== b.accion_completada
  )
}

export function loadDraft(userId, devocionalId) {
  if (typeof window === 'undefined' || !devocionalId) return null
  try {
    const raw = localStorage.getItem(getDraftKey(userId, devocionalId))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return {
      ...normalizeJournalEntry(parsed),
      savedAt: parsed.savedAt || null
    }
  } catch {
    return null
  }
}

export function saveDraft(userId, devocionalId, journalData) {
  if (typeof window === 'undefined' || !devocionalId) return null
  try {
    const payload = {
      gratitud_1: journalData.gratitud_1 || '',
      gratitud_2: journalData.gratitud_2 || '',
      gratitud_3: journalData.gratitud_3 || '',
      oracion_personal: journalData.oracion_personal || '',
      accion_personal: journalData.accion_personal || '',
      accion_completada: Boolean(journalData.accion_completada),
      savedAt: new Date().toISOString()
    }
    localStorage.setItem(getDraftKey(userId, devocionalId), JSON.stringify(payload))
    return payload
  } catch {
    return null
  }
}

export function clearDraft(userId, devocionalId) {
  if (typeof window === 'undefined' || !devocionalId) return
  try {
    localStorage.removeItem(getDraftKey(userId, devocionalId))
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function listWeekDraftsMap(userId, devocionalIds = []) {
  const map = {}
  if (typeof window === 'undefined') return map
  for (const id of devocionalIds) {
    const draft = loadDraft(userId, id)
    if (draft && hasJournalContent(draft)) {
      map[id] = draft
    }
  }
  return map
}
