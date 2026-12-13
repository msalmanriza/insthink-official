import { useEffect, useMemo, useState, type FC } from 'react'
import L, { type LatLngExpression } from 'leaflet'
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet'
import type { OrderStatus } from '../../types'

const ORIGIN: [number, number] = [-6.2088, 106.8456]
const ORIGIN_LABEL = 'Insthink Fulfillment Center · Jakarta'

// Marker palette shared by the Leaflet icons and the legend underneath the
// map so the two always stay visually identical.
const ORIGIN_COLOR = '#004F26'
const DESTINATION_COLOR = '#DC2626'
const COURIER_COLOR = '#2563EB'
const ROUTE_COLOR = '#126937'

// Offline-friendly geocoding fallback: common destination cities. Unknown
// cities safely fall back to the greater Jakarta area instead of throwing or
// rendering an empty map.
const CITY_COORDINATES: Record<string, [number, number]> = {
  jakarta: [-6.2088, 106.8456],
  bandung: [-6.9175, 107.6191],
  surabaya: [-7.2575, 112.7521],
  yogyakarta: [-7.7956, 110.3695],
  jogja: [-7.7956, 110.3695],
  semarang: [-6.9932, 110.4203],
  solo: [-7.5755, 110.8243],
  medan: [3.5952, 98.6722],
  makassar: [-5.1477, 119.4327],
  denpasar: [-8.65, 115.2167],
  bali: [-8.4095, 115.1889],
  singapore: [1.3521, 103.8198],
  'kuala lumpur': [3.139, 101.6869],
  'new york': [40.7128, -74.006],
  'los angeles': [34.0522, -118.2437],
  london: [51.5074, -0.1278],
  tokyo: [35.6762, 139.6503],
  sydney: [-33.8688, 151.2093],
}
const FALLBACK_DESTINATION: [number, number] = [-6.2088, 106.8456]

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

const progressForStatus = (status: OrderStatus): number => {
  if (status === 'Delivered') return 0.96
  if (status === 'Shipped') return 0.65
  if (status === 'Processing') return 0.3
  if (status === 'Pending' || status === 'Paid') return 0.05
  return 0
}

const statusLabel = (status: OrderStatus): string => {
  if (status === 'Paid') return 'Pembayaran diterima'
  if (status === 'Processing') return 'Sedang dikemas'
  if (status === 'Shipped') return 'Dalam perjalanan'
  if (status === 'Delivered') return 'Terkirim'
  return 'Menunggu konfirmasi'
}

const cityCoordinate = (city: string): { position: [number, number]; known: boolean } => {
  const key = city.trim().toLowerCase()
  const match = Object.entries(CITY_COORDINATES).find(([name]) =>
    key ? key.includes(name) || name.includes(key) : false,
  )
  return match
    ? { position: match[1], known: true }
    : { position: FALLBACK_DESTINATION, known: false }
}

const interpolate = (a: [number, number], b: [number, number], t: number): [number, number] => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
]

const buildRoute = (origin: [number, number], destination: [number, number]): Array<[number, number]> => {
  const curve = clamp(Math.abs(destination[1] - origin[1]) * 0.08, 0.05, 6)
  return [
    origin,
    [interpolate(origin, destination, 0.25)[0] + curve, interpolate(origin, destination, 0.25)[1] - curve],
    [interpolate(origin, destination, 0.5)[0] + curve * 1.4, interpolate(origin, destination, 0.5)[1] - curve * 0.5],
    [interpolate(origin, destination, 0.78)[0] + curve * 0.6, interpolate(origin, destination, 0.78)[1] + curve * 0.4],
    destination,
  ]
}

const pointAlongRoute = (route: Array<[number, number]>, t: number): [number, number] => {
  const target = clamp(t, 0, 1) * (route.length - 1)
  const index = Math.min(Math.floor(target), route.length - 2)
  return interpolate(route[index], route[index + 1], target - index)
}

const pinGlyph = (color: string, glyph: 'origin' | 'destination'): string => {
  const inner =
    glyph === 'origin'
      ? `<path d="M13.2 15.2h9.6v6.6h-9.6z" fill="none" stroke="${color}" stroke-width="1.7" stroke-linejoin="round"/>
         <path d="M13.2 17.2h9.6M16.4 15.2v-1.9h3.2v1.9" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round"/>`
      : `<path d="M12.8 17.9 18 13.3l5.2 4.6v4.1h-3.5v-3h-3.4v3h-3.5z" fill="${color}"/>`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46" fill="none" aria-hidden="true">
    <path d="M18 1.5C9.44 1.5 2.5 8.44 2.5 17c0 11.4 15.5 27.5 15.5 27.5S33.5 28.4 33.5 17C33.5 8.44 26.56 1.5 18 1.5Z" fill="${color}" stroke="#FFFFFF" stroke-width="3"/>
    <circle cx="18" cy="17" r="7.6" fill="#FFFFFF"/>
    ${inner}
  </svg>`
}

const courierGlyph = (): string => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
  <path d="M2.5 6.5h11v9h-11z" fill="#FFFFFF"/>
  <path d="M13.5 9.5H18l3.5 3.5v2.5h-8z" fill="#FFFFFF"/>
  <circle cx="7" cy="17.5" r="2.1" fill="#FFFFFF" stroke="${COURIER_COLOR}" stroke-width="1.4"/>
  <circle cx="17.5" cy="17.5" r="2.1" fill="#FFFFFF" stroke="${COURIER_COLOR}" stroke-width="1.4"/>
  <path d="M5 12h4.5" stroke="${COURIER_COLOR}" stroke-width="1.5" stroke-linecap="round"/>
</svg>`

const originIcon = L.divIcon({
  className: 'insthink-pin-marker',
  html: pinGlyph(ORIGIN_COLOR, 'origin'),
  iconSize: [36, 46],
  iconAnchor: [18, 44],
  popupAnchor: [0, -40],
  tooltipAnchor: [0, -40],
})

const destinationIcon = L.divIcon({
  className: 'insthink-pin-marker',
  html: pinGlyph(DESTINATION_COLOR, 'destination'),
  iconSize: [36, 46],
  iconAnchor: [18, 44],
  popupAnchor: [0, -40],
  tooltipAnchor: [0, -40],
})

const courierIcon = L.divIcon({
  className: 'insthink-courier-marker',
  html: `
    <span class="insthink-courier-marker__pulse"></span>
    <span class="insthink-courier-marker__body">${courierGlyph()}</span>
  `,
  iconSize: [44, 44],
  iconAnchor: [22, 22],
  popupAnchor: [0, -22],
  tooltipAnchor: [0, -22],
})

const FitBounds: FC<{ positions: Array<[number, number]> }> = ({ positions }) => {
  const map = useMap()

  useEffect(() => {
    if (positions.length === 0) return
    map.fitBounds(L.latLngBounds(positions), { padding: [42, 42], maxZoom: 11, animate: false })
  }, [map, positions])

  return null
}

// Keeps the map crisp when the card is revealed inside a modal, a responsive
// grid or a browser resize. ResizeObserver is guarded for older browsers.
const MapResizeHandler: FC = () => {
  const map = useMap()

  useEffect(() => {
    const container = map.getContainer()
    const invalidate = () => map.invalidateSize({ animate: false })

    invalidate()
    const frame = window.requestAnimationFrame(invalidate)
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => invalidate())

    observer?.observe(container)
    window.addEventListener('resize', invalidate)

    return () => {
      window.cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('resize', invalidate)
    }
  }, [map])

  return null
}

const LegendPin: FC<{ color: string; glyph: 'origin' | 'destination' }> = ({ color, glyph }) => (
  <span className="insthink-legend-marker" aria-hidden="true">
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="31" viewBox="0 0 36 46" fill="none">
      <path
        d="M18 1.5C9.44 1.5 2.5 8.44 2.5 17c0 11.4 15.5 27.5 15.5 27.5S33.5 28.4 33.5 17C33.5 8.44 26.56 1.5 18 1.5Z"
        fill={color}
        stroke="#FFFFFF"
        strokeWidth="3"
      />
      <circle cx="18" cy="17" r="7.6" fill="#FFFFFF" />
      {glyph === 'origin' ? (
        <>
          <path
            d="M13.2 15.2h9.6v6.6h-9.6z"
            fill="none"
            stroke={color}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M13.2 17.2h9.6M16.4 15.2v-1.9h3.2v1.9"
            fill="none"
            stroke={color}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </>
      ) : (
        <path d="M12.8 17.9 18 13.3l5.2 4.6v4.1h-3.5v-3h-3.4v3h-3.5z" fill={color} />
      )}
    </svg>
  </span>
)

const LegendCourier: FC = () => (
  <span className="insthink-legend-marker insthink-legend-marker--courier" aria-hidden="true">
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M2.5 6.5h11v9h-11z" fill="#FFFFFF" />
      <path d="M13.5 9.5H18l3.5 3.5v2.5h-8z" fill="#FFFFFF" />
      <circle cx="7" cy="17.5" r="2.1" fill="#FFFFFF" stroke={COURIER_COLOR} strokeWidth="1.4" />
      <circle cx="17.5" cy="17.5" r="2.1" fill="#FFFFFF" stroke={COURIER_COLOR} strokeWidth="1.4" />
      <path d="M5 12h4.5" stroke={COURIER_COLOR} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  </span>
)

export interface OrderTrackingMapProps {
  status: OrderStatus
  city: string
  address?: string
  postalCode?: string
  orderNumber?: string
}

export const OrderTrackingMap: FC<OrderTrackingMapProps> = ({
  status,
  city,
  address,
  postalCode,
  orderNumber,
}) => {
  // Leaflet touches `window` while mounting, so skip the map during a
  // server-side render and hydrate it only in the browser.
  const [mounted] = useState(() => typeof window !== 'undefined')
  const destination = useMemo(() => cityCoordinate(city), [city])
  const progress = progressForStatus(status)
  const route = useMemo(() => buildRoute(ORIGIN, destination.position), [destination.position])
  const courierPoint = useMemo(() => pointAlongRoute(route, progress), [progress, route])

  const allPositions = useMemo(
    () => [ORIGIN, ...route, destination.position, courierPoint],
    [courierPoint, destination.position, route],
  )
  const midpoint = interpolate(ORIGIN, destination.position, 0.5)
  const travelled = useMemo(() => {
    const steps = 80
    return Array.from({ length: steps + 1 }, (_, index) =>
      pointAlongRoute(route, progress * (index / steps)),
    )
  }, [progress, route])

  return (
    <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 px-5 py-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-headline-md text-light-on-surface">Lacak Pengiriman</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {orderNumber ? `Order ${orderNumber} · ` : ''}
            {statusLabel(status)}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary/10 px-3 py-1.5 font-label text-label-sm text-light-primary">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">local_shipping</span>
          {status}
        </span>
      </div>

      <div
        className="relative h-[320px] w-full bg-hero-tint sm:h-[360px]"
        role="region"
        aria-label={`Peta pelacakan pengiriman${orderNumber ? ` untuk order ${orderNumber}` : ''}`}
      >
        {mounted ? (
          <MapContainer
            center={midpoint as LatLngExpression}
            zoom={5}
            scrollWheelZoom={false}
            className="h-full w-full"
            attributionControl
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitBounds positions={allPositions} />
            <MapResizeHandler />

            {/* White casing keeps the route readable above busy map tiles. */}
            <Polyline
              positions={route as LatLngExpression[]}
              pathOptions={{ color: '#FFFFFF', weight: 9, opacity: 0.85 }}
            />
            <Polyline
              positions={route as LatLngExpression[]}
              pathOptions={{ color: ROUTE_COLOR, weight: 4, opacity: 0.45, dashArray: '7 8' }}
            />
            <Polyline
              positions={travelled as LatLngExpression[]}
              pathOptions={{ color: ORIGIN_COLOR, weight: 5, opacity: 0.95 }}
            />

            <Marker position={ORIGIN as LatLngExpression} icon={originIcon} title="Asal Pengiriman">
              <Tooltip permanent direction="top" offset={[0, -38]} className="insthink-marker-label">
                Asal Pengiriman
              </Tooltip>
              <Popup>
                <strong>Asal Pengiriman</strong>
                <br />
                {ORIGIN_LABEL}
              </Popup>
            </Marker>

            <Marker
              position={destination.position as LatLngExpression}
              icon={destinationIcon}
              title="Tujuan Pengiriman"
            >
              <Tooltip permanent direction="top" offset={[0, -38]} className="insthink-marker-label">
                Tujuan Pengiriman
              </Tooltip>
              <Popup>
                <strong>Tujuan Pengiriman</strong>
                <br />
                {city || 'Kota tujuan'}
                <br />
                {address || 'Alamat tujuan'}
                {postalCode ? `, ${postalCode}` : ''}
              </Popup>
            </Marker>

            <Marker position={courierPoint as LatLngExpression} icon={courierIcon} title="Posisi Kurir">
              <Tooltip direction="top" offset={[0, -24]} className="insthink-marker-label">
                Posisi Kurir
              </Tooltip>
              <Popup>
                <strong>Posisi kurir saat ini</strong>
                <br />
                {statusLabel(status)} sesuai status <strong>{status}</strong>
              </Popup>
            </Marker>
          </MapContainer>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-hero-tint">
            <span className="font-label text-label-md text-light-on-surface-variant">Memuat peta…</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 px-5 py-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-body text-body-sm text-light-on-surface-variant">
          <span className="inline-flex items-center gap-2">
            <LegendPin color={ORIGIN_COLOR} glyph="origin" />
            Asal Pengiriman
          </span>
          <span className="inline-flex items-center gap-2">
            <LegendCourier />
            Posisi Kurir
          </span>
          <span className="inline-flex items-center gap-2">
            <LegendPin color={DESTINATION_COLOR} glyph="destination" />
            Tujuan Pengiriman
          </span>
        </div>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Tujuan: {address ? `${address}, ` : ''}
          {city || 'Kota tujuan'}
          {postalCode ? ` ${postalCode}` : ''}
          {!destination.known && ' · koordinat diperkirakan dari kota tujuan'}
        </p>
      </div>
    </section>
  )
}
