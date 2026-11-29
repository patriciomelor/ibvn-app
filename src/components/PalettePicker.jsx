import { Check, Sun, Moon, Sparkles, Info } from 'lucide-react'
import { PALETTES, COLOR_ROLE_GUIDE, getPaletteById } from '../lib/theme'

function PaletteCard({ palette, selected, onSelect }) {
  const { bg, card, text, accent, border } = palette.colors
  const isDark = palette.type === 'dark'

  return (
    <button
      type="button"
      onClick={() => onSelect(palette.id)}
      aria-pressed={selected}
      className="flex flex-col text-left p-3.5 rounded-2xl transition-all relative overflow-hidden active:scale-[0.98] focus:outline-none"
      style={{
        backgroundColor: bg,
        border: selected ? `2px solid ${accent}` : `1.5px solid ${border}`,
        boxShadow: selected ? `0 0 0 3px ${accent}33, 0 10px 20px -10px ${accent}55` : 'none'
      }}
    >
      {/* Cabecera de la tarjeta */}
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div>
          <span className="text-xs font-bold block leading-tight" style={{ color: text }}>
            {palette.name}
          </span>
          <span
            className="inline-block text-[9px] px-1.5 py-0.5 rounded font-semibold mt-1"
            style={{
              backgroundColor: card,
              color: accent,
              border: `1px solid ${border}`
            }}
          >
            {palette.tag}
          </span>
        </div>
        {selected ? (
          <div
            className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 shadow-sm"
            style={{ backgroundColor: accent, color: '#ffffff' }}
          >
            <Check className="w-3 h-3" />
          </div>
        ) : (
          <div
            className="w-5 h-5 rounded-full shrink-0"
            style={{ border: `1.5px solid ${border}`, backgroundColor: card }}
          />
        )}
      </div>

      {/* Mini maqueta visual de cómo se ve la app con esta paleta */}
      <div
        className="w-full rounded-xl p-2 mb-2.5 flex gap-1.5"
        style={{
          backgroundColor: card,
          border: `1px solid ${border}`
        }}
      >
        {/* Mini sidebar */}
        <div
          className="w-7 rounded-lg p-1 flex flex-col gap-1 shrink-0"
          style={{ backgroundColor: bg, border: `1px solid ${border}` }}
        >
          <div className="h-1.5 rounded-full" style={{ backgroundColor: accent }} />
          <div className="h-1 rounded-full opacity-40" style={{ backgroundColor: text }} />
          <div className="h-1 rounded-full opacity-30" style={{ backgroundColor: text }} />
        </div>
        {/* Mini contenido */}
        <div className="flex-1 space-y-1.5 min-w-0">
          <div className="h-1.5 w-3/4 rounded-full" style={{ backgroundColor: text }} />
          <div className="h-1 w-full rounded-full opacity-45" style={{ backgroundColor: text }} />
          <div className="flex items-center justify-between pt-0.5">
            <span
              className="text-[8px] font-bold px-1.5 py-0.5 rounded"
              style={{ backgroundColor: accent, color: '#ffffff' }}
            >
              Botón
            </span>
            <span className="text-[8px] font-semibold" style={{ color: accent }}>
              Enlace
            </span>
          </div>
        </div>
      </div>

      <p className="text-[10px] mb-3 leading-relaxed" style={{ color: text, opacity: 0.85 }}>
        {palette.description}
      </p>

      {/* Chips etiquetados con rol de cada color */}
      <div
        className="mt-auto pt-2 flex flex-wrap gap-1.5"
        style={{ borderTop: `1px solid ${border}` }}
      >
        {COLOR_ROLE_GUIDE.map((role) => (
          <span
            key={role.key}
            className="inline-flex items-center gap-1 text-[9px] font-medium px-1.5 py-0.5 rounded-md"
            style={{
              backgroundColor: card,
              color: text,
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)'}`
            }}
            title={`${role.label}: ${role.usage}`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{
                backgroundColor: palette.colors[role.key],
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.35)' : 'rgba(15,23,42,0.28)'}`
              }}
            />
            <span>{role.shortLabel}</span>
          </span>
        ))}
      </div>
    </button>
  )
}

export default function PalettePicker({ selectedId, onSelect }) {
  const activePalette = getPaletteById(selectedId)
  const lightPalettes = PALETTES.filter((p) => p.type === 'light')
  const darkPalettes = PALETTES.filter((p) => p.type === 'dark')
  const { bg, card, text, accent, border } = activePalette.colors

  return (
    <div className="space-y-6">
      {/* Vista previa viva + Guía explicativa de qué color es para cada cosa */}
      <div
        className="rounded-2xl p-4 sm:p-5 space-y-4 transition-all"
        style={{
          backgroundColor: bg,
          border: `1.5px solid ${border}`
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" style={{ color: accent }} />
            <div>
              <p className="text-xs font-bold leading-tight" style={{ color: text }}>
                Paleta activa: {activePalette.name}
              </p>
              <p className="text-[11px]" style={{ color: text, opacity: 0.78 }}>
                Ideal para: {activePalette.recommendedFor}
              </p>
            </div>
          </div>
          <span
            className="text-[10px] font-bold px-2.5 py-1 rounded-full"
            style={{ backgroundColor: accent, color: '#ffffff' }}
          >
            Vista previa real
          </span>
        </div>

        {/* Simulación interactiva de elementos de la app */}
        <div
          className="rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{
            backgroundColor: card,
            border: `1px solid ${border}`
          }}
        >
          <div className="space-y-1">
            <span
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: accent }}
            >
              Ejemplo de Tarjeta · Devocional
            </span>
            <p className="text-sm font-bold leading-snug" style={{ color: text }}>
              “Lámpara es a mis pies tu palabra, y lumbrera a mi camino.”
            </p>
            <p className="text-[11px]" style={{ color: text, opacity: 0.75 }}>
              Así se verán los menús, tarjetas, textos y botones en toda la aplicación.
            </p>
          </div>
          <span
            className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0"
            style={{ backgroundColor: accent, color: '#ffffff' }}
          >
            Botón Principal
          </span>
        </div>

        {/* Guía detallada de cada color */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: text }}>
            <Info className="w-3.5 h-3.5" style={{ color: accent }} />
            <span>¿Para qué sirve cada color en esta paleta?</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {COLOR_ROLE_GUIDE.map((role) => (
              <div
                key={role.key}
                className="flex items-start gap-2.5 p-2.5 rounded-xl"
                style={{
                  backgroundColor: card,
                  border: `1px solid ${border}`
                }}
              >
                <span
                  className="w-6 h-6 rounded-lg shrink-0 mt-0.5 shadow-sm"
                  style={{
                    backgroundColor: activePalette.colors[role.key],
                    border: `1.5px solid ${border}`
                  }}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold" style={{ color: text }}>
                      {role.label}
                    </span>
                  </div>
                  <p className="text-[10px] leading-snug mt-0.5" style={{ color: text, opacity: 0.78 }}>
                    {role.usage}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Paletas Claras */}
      <div className="space-y-3">
        <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 text-xs font-bold uppercase tracking-wider">
          <Sun className="w-4 h-4 text-amber-500" />
          <span>Paletas Claras</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {lightPalettes.map((palette) => (
            <PaletteCard
              key={palette.id}
              palette={palette}
              selected={selectedId === palette.id}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>

      {/* Paletas Oscuras */}
      <div className="space-y-3">
        <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 text-xs font-bold uppercase tracking-wider">
          <Moon className="w-4 h-4 text-indigo-400" />
          <span>Paletas Oscuras</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {darkPalettes.map((palette) => (
            <PaletteCard
              key={palette.id}
              palette={palette}
              selected={selectedId === palette.id}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
