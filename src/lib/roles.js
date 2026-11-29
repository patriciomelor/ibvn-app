// Etiquetas legibles de roles y cargos para toda la app

export const ROLE_LABELS = {
  pastor_admin: 'Pastor / Admin',
  lider: 'Líder',
  miembro: 'Miembro',
  visita: 'Visita'
}

export function getRoleLabel(rol) {
  if (!rol) return 'Visita'
  return ROLE_LABELS[rol] || rol
}

/**
 * Devuelve la etiqueta real del perfil para la barra lateral y menú móvil.
 * Evita que el valor por defecto de BD (`cargo = 'Miembro'`) oculte roles reales como Pastor, Líder o Visita.
 */
export function getSidebarRoleLabel(profile) {
  if (!profile) return 'Navegación Pública'

  const roleLabel = getRoleLabel(profile.rol)
  const customCargo = String(profile.cargo || '').trim()
  const isDefaultMemberCargo = customCargo.toLowerCase() === 'miembro'

  if (!customCargo || isDefaultMemberCargo) {
    return roleLabel
  }

  if (customCargo.toLowerCase() === roleLabel.toLowerCase()) {
    return roleLabel
  }

  if (profile.rol === 'pastor_admin' && customCargo.toLowerCase().includes('pastor')) {
    return customCargo
  }

  return `${roleLabel} · ${customCargo}`
}
