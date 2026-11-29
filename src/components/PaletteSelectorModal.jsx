import { useEffect, useState } from 'react'
import { Palette, Eye, X } from 'lucide-react'
import { applyPalette, getCurrentPaletteId, PALETTE_CHANGE_EVENT, OPEN_PALETTE_MODAL_EVENT } from '../lib/theme'
import { useAuth } from '../context/AuthContext'
import PalettePicker from './PalettePicker'

export default function PaletteSelectorModal() {
  const [show, setShow] = useState(() => !localStorage.getItem('theme_palette_chosen'))
  const [selectedId, setSelectedId] = useState(() => getCurrentPaletteId())
  const { user, updateProfile } = useAuth()

  useEffect(() => {
    const handleOpenModal = () => {
      setSelectedId(getCurrentPaletteId())
      setShow(true)
    }

    const handlePaletteSync = (event) => {
      if (event.detail?.paletteId) {
        setSelectedId(event.detail.paletteId)
      }
    }

    window.addEventListener(OPEN_PALETTE_MODAL_EVENT, handleOpenModal)
    window.addEventListener(PALETTE_CHANGE_EVENT, handlePaletteSync)
    return () => {
      window.removeEventListener(OPEN_PALETTE_MODAL_EVENT, handleOpenModal)
      window.removeEventListener(PALETTE_CHANGE_EVENT, handlePaletteSync)
    }
  }, [])

  const handleSelectPalette = (paletteId) => {
    setSelectedId(paletteId)
    applyPalette(paletteId, false)
  }

  const handleConfirm = async () => {
    applyPalette(selectedId, true)
    if (user && updateProfile) {
      try {
        await updateProfile({ theme_palette: selectedId })
      } catch (err) {
        console.error('Error guardando paleta en perfil:', err)
      }
    }
    setShow(false)
  }

  if (!show) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in print:hidden">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-8 relative shadow-2xl flex flex-col max-h-[92vh] overflow-y-auto hide-scrollbar">
        {/* Botón Omitir/Cerrar */}
        <button
          type="button"
          onClick={handleConfirm}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Guardar y cerrar"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Cabecera del Modal */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600/10 border border-indigo-500/25 flex items-center justify-center text-indigo-500 mb-3 shadow-inner">
            <Palette className="w-7 h-7" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-400 mb-1">
            Accesibilidad & Salud Visual
          </span>
          <h2 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
            Elige tu Paleta de Colores
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 max-w-lg">
            Al tocar una paleta, toda la app cambia al instante para que veas el resultado real. Abajo te explicamos para qué sirve cada color.
          </p>
        </div>

        <div className="mb-6">
          <PalettePicker selectedId={selectedId} onSelect={handleSelectPalette} />
        </div>

        {/* Botón Confirmar */}
        <button
          type="button"
          onClick={handleConfirm}
          className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-xl transition-all active:scale-[0.98] text-xs font-display shadow-lg shadow-indigo-950/30"
        >
          <Eye className="w-4 h-4" />
          <span>Confirmar y Guardar Paleta</span>
        </button>
      </div>
    </div>
  )
}
