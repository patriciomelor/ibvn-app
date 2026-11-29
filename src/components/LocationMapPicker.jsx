import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin, Search, Crosshair, ExternalLink, Loader } from 'lucide-react'
import { buildGoogleMapsUrl } from '../lib/activities'

// Centro por defecto: Santiago de Chile
const DEFAULT_CENTER = [-33.4489, -70.6693]

function createPinIcon() {
  return L.divIcon({
    className: 'ibvn-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;background:#4f46e5;transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 6px 14px rgba(15,23,42,0.45);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;transform:rotate(45deg);"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28]
  })
}

export default function LocationMapPicker({
  lat,
  lng,
  localidad,
  direccion,
  comuna,
  onSelectLocation
}) {
  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [locating, setLocating] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [searchResults, setSearchResults] = useState([])

  const hasCoords = Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && lat !== '' && lng !== '' && lat !== null && lng !== null

  const reverseGeocode = async (nextLat, nextLng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${nextLat}&lon=${nextLng}&accept-language=es`
      )
      if (!response.ok) return {}
      const data = await response.json()
      const addr = data?.address || {}
      const street = [addr.road, addr.house_number].filter(Boolean).join(' ').trim()
      const foundComuna = addr.suburb || addr.city_district || addr.town || addr.municipality || addr.city || ''
      const foundLocalidad = data?.name || addr.amenity || addr.leisure || addr.park || addr.building || ''
      return {
        direccion: street,
        comuna: foundComuna,
        localidad: foundLocalidad
      }
    } catch {
      return {}
    }
  }

  const updatePoint = async (nextLat, nextLng, shouldReverse = true) => {
    const roundedLat = Number(Number(nextLat).toFixed(6))
    const roundedLng = Number(Number(nextLng).toFixed(6))

    if (mapRef.current) {
      mapRef.current.setView([roundedLat, roundedLng], Math.max(mapRef.current.getZoom(), 15), { animate: true })
      if (!markerRef.current) {
        markerRef.current = L.marker([roundedLat, roundedLng], {
          draggable: true,
          icon: createPinIcon()
        }).addTo(mapRef.current)
        markerRef.current.on('dragend', async (event) => {
          const pos = event.target.getLatLng()
          await updatePoint(pos.lat, pos.lng, true)
        })
      } else {
        markerRef.current.setLatLng([roundedLat, roundedLng])
      }
    }

    let geoFields = {}
    if (shouldReverse) {
      geoFields = await reverseGeocode(roundedLat, roundedLng)
    }

    onSelectLocation({
      lat: roundedLat,
      lng: roundedLng,
      suggestedLocalidad: geoFields.localidad || '',
      suggestedDireccion: geoFields.direccion || '',
      suggestedComuna: geoFields.comuna || '',
      mapsUrl: buildGoogleMapsUrl({ lat: roundedLat, lng: roundedLng })
    })
  }

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    const initialCenter = hasCoords ? [Number(lat), Number(lng)] : DEFAULT_CENTER
    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: hasCoords ? 15 : 12,
      scrollWheelZoom: false
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(map)

    if (hasCoords) {
      const marker = L.marker(initialCenter, {
        draggable: true,
        icon: createPinIcon()
      }).addTo(map)
      marker.on('dragend', async (event) => {
        const pos = event.target.getLatLng()
        await updatePoint(pos.lat, pos.lng, true)
      })
      markerRef.current = marker
    }

    map.on('click', async (event) => {
      await updatePoint(event.latlng.lat, event.latlng.lng, true)
    })

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sincronizar marcador cuando se edita una actividad existente con coordenadas
  useEffect(() => {
    if (!mapRef.current) return
    if (hasCoords) {
      const nextPos = [Number(lat), Number(lng)]
      if (!markerRef.current) {
        markerRef.current = L.marker(nextPos, {
          draggable: true,
          icon: createPinIcon()
        }).addTo(mapRef.current)
        markerRef.current.on('dragend', async (event) => {
          const pos = event.target.getLatLng()
          await updatePoint(pos.lat, pos.lng, true)
        })
      } else {
        markerRef.current.setLatLng(nextPos)
      }
      mapRef.current.setView(nextPos, 15)
    } else if (markerRef.current) {
      markerRef.current.remove()
      markerRef.current = null
      mapRef.current.setView(DEFAULT_CENTER, 12)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng])

  const handleSearch = async () => {
    const fallbackQuery = [localidad, direccion, comuna].filter(Boolean).join(', ')
    const q = (searchQuery.trim() || fallbackQuery).trim()
    if (!q) {
      setSearchError('Escribe una localidad, dirección o comuna para buscar en el mapa.')
      return
    }

    setSearching(true)
    setSearchError('')
    setSearchResults([])

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=cl&limit=4&addressdetails=1&accept-language=es&q=${encodeURIComponent(q)}`
      )
      if (!response.ok) throw new Error('Error buscando dirección')
      const results = await response.json()

      if (!Array.isArray(results) || results.length === 0) {
        setSearchError('No encontramos esa ubicación en Chile. Prueba con otro nombre o haz clic directo en el mapa.')
        return
      }

      setSearchResults(results)
      const first = results[0]
      await updatePoint(Number(first.lat), Number(first.lon), false)
      const addr = first.address || {}
      const street = [addr.road, addr.house_number].filter(Boolean).join(' ').trim()
      const foundComuna = addr.suburb || addr.city_district || addr.town || addr.municipality || addr.city || ''
      onSelectLocation({
        lat: Number(Number(first.lat).toFixed(6)),
        lng: Number(Number(first.lon).toFixed(6)),
        suggestedLocalidad: first.name || '',
        suggestedDireccion: street,
        suggestedComuna: foundComuna,
        mapsUrl: buildGoogleMapsUrl({ lat: first.lat, lng: first.lon })
      })
    } catch {
      setSearchError('No se pudo consultar el mapa. Puedes marcar el punto haciendo clic directamente sobre el mapa.')
    } finally {
      setSearching(false)
    }
  }

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setSearchError('Tu navegador no permite geolocalización.')
      return
    }
    setLocating(true)
    setSearchError('')
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        await updatePoint(position.coords.latitude, position.coords.longitude, true)
        setLocating(false)
      },
      () => {
        setSearchError('No se pudo obtener tu ubicación actual. Puedes marcar el punto manualmente en el mapa.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  const mapsPreviewUrl = buildGoogleMapsUrl({ lat, lng, localidad, direccion, comuna })

  return (
    <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-indigo-500" />
          <span>Seleccionar ubicación en el mapa</span>
        </span>
        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={locating}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50"
        >
          {locating ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
          <span>Usar mi ubicación</span>
        </button>
      </div>

      {/* Buscador de localidad en el mapa */}
      <div className="flex gap-2">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleSearch()
            }
          }}
          placeholder="Buscar localidad, parque o dirección en Chile..."
          className="flex-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching}
          className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-all disabled:opacity-50 shrink-0"
        >
          {searching ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
          <span>Buscar</span>
        </button>
      </div>

      {searchError && (
        <p className="text-[11px] text-amber-600 dark:text-amber-400">{searchError}</p>
      )}

      {/* Resultados sugeridos si hay más de una coincidencia */}
      {searchResults.length > 1 && (
        <div className="space-y-1 max-h-28 overflow-y-auto">
          {searchResults.map((item) => (
            <button
              key={item.place_id}
              type="button"
              onClick={async () => {
                await updatePoint(Number(item.lat), Number(item.lon), false)
                const addr = item.address || {}
                const street = [addr.road, addr.house_number].filter(Boolean).join(' ').trim()
                const foundComuna = addr.suburb || addr.city_district || addr.town || addr.municipality || addr.city || ''
                onSelectLocation({
                  lat: Number(Number(item.lat).toFixed(6)),
                  lng: Number(Number(item.lon).toFixed(6)),
                  suggestedLocalidad: item.name || '',
                  suggestedDireccion: street,
                  suggestedComuna: foundComuna,
                  mapsUrl: buildGoogleMapsUrl({ lat: item.lat, lng: item.lon })
                })
                setSearchResults([])
              }}
              className="w-full text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 text-slate-700 dark:text-slate-200 truncate"
            >
              {item.display_name}
            </button>
          ))}
        </div>
      )}

      {/* Mapa interactivo Leaflet */}
      <div
        ref={mapContainerRef}
        className="w-full h-56 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 z-0"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
        <span>
          {hasCoords
            ? `Pin fijado: ${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)} (haz clic o arrastra el marcador para ajustar)`
            : 'Haz clic en cualquier punto del mapa o busca la localidad arriba.'}
        </span>
        {mapsPreviewUrl && (
          <a
            href={mapsPreviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Ver en Google Maps</span>
          </a>
        )}
      </div>
    </div>
  )
}
