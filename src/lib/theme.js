// Sistema de Paletas de Colores — IBVN App
// Paletas de alto contraste y accesibilidad visual con explicación de roles de color

export const COLOR_ROLE_GUIDE = [
  {
    key: 'bg',
    label: 'Fondo principal',
    shortLabel: 'Fondo',
    usage: 'Color base de toda la pantalla detrás del contenido.'
  },
  {
    key: 'card',
    label: 'Tarjetas y menús',
    shortLabel: 'Tarjetas',
    usage: 'Barra lateral, encabezado, tarjetas, formularios y modales.'
  },
  {
    key: 'text',
    label: 'Texto principal',
    shortLabel: 'Texto',
    usage: 'Títulos, pasajes bíblicos, devocionales y párrafos.'
  },
  {
    key: 'accent',
    label: 'Acento y botones',
    shortLabel: 'Acento',
    usage: 'Botones principales, pestaña activa, enlaces e íconos destacados.'
  },
  {
    key: 'border',
    label: 'Bordes y divisores',
    shortLabel: 'Bordes',
    usage: 'Contornos de tarjetas, campos de entrada y líneas separadoras.'
  }
]

export const PALETTES = [
  // ☀️ PALETAS CLARAS
  {
    id: 'light-classic',
    name: 'Nieve Clásico',
    type: 'light',
    tag: 'Estándar',
    recommendedFor: 'Uso diario en ambientes iluminados',
    description: 'Fondo gris nieve suave con tarjetas blancas y botones índigo. Equilibrio limpio y moderno.',
    colors: {
      bg: '#eef2f7',
      card: '#ffffff',
      text: '#0f172a',
      accent: '#4f46e5',
      border: '#cbd5e1'
    }
  },
  {
    id: 'light-sepia',
    name: 'Sepia Lectura',
    type: 'light',
    tag: 'Lectura Suave',
    recommendedFor: 'Lectura prolongada de devocionales sin fatiga ocular',
    description: 'Fondo papel pergamino cálido con tarjetas crema y acentos ámbar/terracota que reducen la luz azul.',
    colors: {
      bg: '#efe4cf',
      card: '#fcf7ec',
      text: '#2c2015',
      accent: '#b45309',
      border: '#d6c19c'
    }
  },
  {
    id: 'light-contrast',
    name: 'Alto Contraste Claro',
    type: 'light',
    tag: 'Baja Visión AAA',
    recommendedFor: 'Máxima legibilidad y accesibilidad visual',
    description: 'Blanco puro, texto negro absoluto, bordes muy marcados y azul cobalto de altísimo contraste.',
    colors: {
      bg: '#ffffff',
      card: '#f1f5f9',
      text: '#000000',
      accent: '#1d4ed8',
      border: '#0f172a'
    }
  },

  // 🌙 PALETAS OSCURAS
  {
    id: 'dark-slate',
    name: 'Noche Slate',
    type: 'dark',
    tag: 'Modo Oscuro',
    recommendedFor: 'Uso nocturno equilibrado',
    description: 'Azul noche profundo con tarjetas pizarra y botones índigo brillante. Descansado y elegante.',
    colors: {
      bg: '#020617',
      card: '#0f172a',
      text: '#f8fafc',
      accent: '#6366f1',
      border: '#334155'
    }
  },
  {
    id: 'dark-ocean',
    name: 'Medianoche Oceánica',
    type: 'dark',
    tag: 'Tonos Marinos',
    recommendedFor: 'Sensación fresca y serena en poca luz',
    description: 'Azul marino oceánico profundo con tarjetas petróleo y acentos cian turquesa muy distinguibles.',
    colors: {
      bg: '#041422',
      card: '#0b253a',
      text: '#e6f5fa',
      accent: '#06b6d4',
      border: '#155e75'
    }
  },
  {
    id: 'dark-oled',
    name: 'OLED Negro Puro',
    type: 'dark',
    tag: 'Contraste OLED',
    recommendedFor: 'Pantallas AMOLED/OLED y ahorro de batería',
    description: 'Negro absoluto 100%, tarjetas grafito, texto blanco nítido y acentos violeta eléctrico.',
    colors: {
      bg: '#000000',
      card: '#121216',
      text: '#ffffff',
      accent: '#a855f7',
      border: '#3f3f46'
    }
  }
]

export const DEFAULT_PALETTE_ID = 'light-classic'
export const PALETTE_CHANGE_EVENT = 'ibvn-palette-change'
export const OPEN_PALETTE_MODAL_EVENT = 'ibvn-open-palette-modal'

export function getPaletteById(paletteId) {
  return PALETTES.find((p) => p.id === paletteId) || PALETTES[0]
}

/**
 * Obtener la paleta actual desde localStorage
 */
export function getCurrentPaletteId() {
  if (typeof window === 'undefined') return DEFAULT_PALETTE_ID

  const saved = localStorage.getItem('theme_palette')
  if (saved && PALETTES.some(p => p.id === saved)) {
    return saved
  }

  // Soporte de migración desde el valor antiguo 'theme' (light/dark)
  const oldTheme = localStorage.getItem('theme')
  if (oldTheme === 'dark') return 'dark-slate'
  if (oldTheme === 'light') return 'light-classic'

  // Si el SO está en modo oscuro
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark-slate'
  }

  return DEFAULT_PALETTE_ID
}

/**
 * Aplica una paleta al documento (html[data-palette="..."])
 */
export function applyPalette(paletteId, markChosen = true) {
  if (typeof window === 'undefined') return

  const palette = getPaletteById(paletteId)
  const root = document.documentElement

  // Set attribute and dataset
  root.setAttribute('data-palette', palette.id)
  root.style.colorScheme = palette.type

  // Sync standard Tailwind .dark / .light class
  if (palette.type === 'dark') {
    root.classList.add('dark')
    root.classList.remove('light')
  } else {
    root.classList.add('light')
    root.classList.remove('dark')
  }

  // Sincronizar color de barra de navegador móvil (PWA)
  const themeMeta = document.querySelector('meta[name="theme-color"]')
  if (themeMeta) {
    themeMeta.setAttribute('content', palette.colors.card)
  }

  // Guardar en localStorage
  localStorage.setItem('theme_palette', palette.id)
  // Guardar el tema antiguo equivalente para mantener compatibilidad
  localStorage.setItem('theme', palette.type)

  if (markChosen) {
    localStorage.setItem('theme_palette_chosen', 'true')
  }

  window.dispatchEvent(new CustomEvent(PALETTE_CHANGE_EVENT, { detail: { paletteId: palette.id, palette } }))

  return palette
}

/**
 * Inicialización previa al montaje de React
 */
export function initPalette() {
  const paletteId = getCurrentPaletteId()
  applyPalette(paletteId, false)
}
