'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { notFound, useParams, useSearchParams } from 'next/navigation'
import { GoogleMap, InfoWindow, Marker, OverlayView, Polyline, useJsApiLoader } from '@react-google-maps/api'
import { createClient } from '@supabase/supabase-js'
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  Home,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Store,
  UserCircle,
} from '@/components/ui/IconWrapper'

type Coordinate = {
  latitude: number
  longitude: number
}

type StopInfo = {
  lat: number | null
  lng: number | null
  address: string | null
}

type TrackedDriver = {
  driverId: string | null
  name: string | null
  phone: string | null
  plateNumber: string | null
  photoUrl: string | null
  lat: number | null
  lng: number | null
  locationUpdatedAt: string | null
  locationObservedAt: string | null
  locationIsLive: boolean
}

type TrackingData = {
  orderId: number
  deliveryStatus: string
  lalamoveRawStatus: string | null
  driver: TrackedDriver
  pickup: StopInfo
  dropoff: StopInfo
  distanceMeters: number | null
  shareLink: string | null
  trail: Coordinate[]
}

type TrackResponse = {
  data?: unknown
  error?: unknown
}

const MAPS_API_KEY = process.env.NEXT_PUBLIC_CALSITER_MAPS_BACKEND_KEY || ''
const DEFAULT_CENTER = { lat: 14.5995, lng: 120.9842 }
const MAP_CONTAINER_STYLE = { width: '100%', height: '100%' }
const MAP_OPTIONS: google.maps.MapOptions = {
  clickableIcons: false,
  fullscreenControl: true,
  mapTypeControl: false,
  streetViewControl: false,
  zoomControl: true,
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : null
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function coordinate(lat: unknown, lng: unknown): Coordinate | null {
  const latitude = numberOrNull(lat)
  const longitude = numberOrNull(lng)
  if (
    latitude === null ||
    longitude === null ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null
  }
  return { latitude, longitude }
}

function stopInfo(value: unknown): StopInfo {
  const item = record(value)
  const position = coordinate(item?.lat, item?.lng)
  return {
    lat: position?.latitude ?? null,
    lng: position?.longitude ?? null,
    address: stringOrNull(item?.address),
  }
}

function parseTrackingData(value: unknown): TrackingData {
  const raw = record(value)
  if (!raw || typeof raw.deliveryStatus !== 'string') {
    throw new Error('Tracking response did not include a delivery status')
  }

  const rawDriver = record(raw.driver)
  const driverPosition = coordinate(rawDriver?.lat, rawDriver?.lng)
  const trail = Array.isArray(raw.trail)
    ? raw.trail.flatMap((item) => {
        const point = record(item)
        const position = coordinate(point?.latitude, point?.longitude)
        return position ? [position] : []
      })
    : []

  return {
    orderId: numberOrNull(raw.orderId) ?? 0,
    deliveryStatus: raw.deliveryStatus,
    lalamoveRawStatus: stringOrNull(raw.lalamoveRawStatus),
    driver: {
      driverId: stringOrNull(rawDriver?.driverId),
      name: stringOrNull(rawDriver?.name),
      phone: stringOrNull(rawDriver?.phone),
      plateNumber: stringOrNull(rawDriver?.plateNumber),
      photoUrl: stringOrNull(rawDriver?.photoUrl),
      lat: driverPosition?.latitude ?? null,
      lng: driverPosition?.longitude ?? null,
      locationUpdatedAt: stringOrNull(rawDriver?.locationUpdatedAt),
      locationObservedAt: stringOrNull(rawDriver?.locationObservedAt),
      locationIsLive: rawDriver?.locationIsLive === true,
    },
    pickup: stopInfo(raw.pickup),
    dropoff: stopInfo(raw.dropoff),
    distanceMeters: numberOrNull(raw.distanceMeters),
    shareLink: stringOrNull(raw.shareLink),
    trail,
  }
}

function statusLabel(status: string): string {
  switch (status) {
    case 'assigning_driver': return 'Finding your rider'
    case 'driver_assigned': return 'Rider is on the way to pickup'
    case 'picked_up': return 'Order picked up — heading to you'
    case 'completed': return 'Delivered'
    case 'canceled':
    case 'expired': return 'Cancelled'
    case 'rejected': return 'Re-matching rider'
    default: return 'Preparing your delivery'
  }
}

function statusColor(status: string): string {
  switch (status) {
    case 'picked_up': return '#06b6d4'
    case 'completed': return '#10b981'
    case 'canceled':
    case 'expired': return '#ef4444'
    case 'driver_assigned': return '#f59e0b'
    default: return '#8b5cf6'
  }
}

function formatTimeAgo(iso: string | null): string {
  if (!iso) return ''
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000))
  if (seconds < 15) return 'just now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  return `${Math.floor(minutes / 60)}h ago`
}

function googlePosition(value: Coordinate) {
  return { lat: value.latitude, lng: value.longitude }
}

function motorcycleMarkerIcon(): google.maps.Icon {
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40">',
    '<circle cx="20" cy="20" r="13" fill="#f97316" stroke="white" stroke-width="4"/>',
    '<g fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">',
    '<circle cx="14" cy="25" r="3"/>',
    '<circle cx="27" cy="25" r="3"/>',
    '<path d="M14 25l4-7h5l4 7m-9-7 5 7h-7l4-7m1-3h4l2 3m-8 0h-3l-2 2m10-2 2-3h2"/>',
    '</g>',
    '</svg>',
  ].join('')

  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new google.maps.Size(40, 40),
    anchor: new google.maps.Point(20, 20),
  }
}

function nameInitials(name: string): string {
  return name.split(' ').slice(0, 2).map((word) => word[0]?.toUpperCase() || '').join('') || 'M'
}

function getMapPoints(data: TrackingData): Coordinate[] {
  const points: Coordinate[] = []
  const pickup = coordinate(data.pickup.lat, data.pickup.lng)
  const dropoff = coordinate(data.dropoff.lat, data.dropoff.lng)
  const driver = coordinate(data.driver.lat, data.driver.lng)
  if (pickup) points.push(pickup)
  if (dropoff) points.push(dropoff)
  if (driver) points.push(driver)
  points.push(...data.trail)
  return points
}

function TrackDeliveryContent() {
  const params = useParams()
  const searchParams = useSearchParams()
  const id = params.id as string
  if (!/^\d+$/.test(id)) notFound()
  const backHref = searchParams.get('from') === 'order' ? `/orders/${id}` : '/orders'

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: MAPS_API_KEY,
  })
  const [data, setData] = useState<TrackingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orderUpdateChannel, setOrderUpdateChannel] = useState<string | null>(null)
  const [pickupVendorLogoUrl, setPickupVendorLogoUrl] = useState<string | null>(null)
  const [pickupVendorName, setPickupVendorName] = useState<string | null>(null)
  const [customerPhotoUrl, setCustomerPhotoUrl] = useState<string | null>(null)
  const [destinationCustomerName, setDestinationCustomerName] = useState<string | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const [detailsCollapsed, setDetailsCollapsed] = useState(false)
  const [driverInfoOpen, setDriverInfoOpen] = useState(false)
  const [pickupInfoOpen, setPickupInfoOpen] = useState(false)
  const [destinationInfoOpen, setDestinationInfoOpen] = useState(false)
  const mapRef = useRef<google.maps.Map | null>(null)
  const requestIdRef = useRef(0)
  const hasDataRef = useRef(false)
  const hasFittedMapRef = useRef(false)
  const hadDriverLocationRef = useRef(false)

  const fetchTracking = useCallback(async () => {
    const requestId = ++requestIdRef.current
    try {
      const response = await fetch(`/api/orders/${id}/tracking`, { cache: 'no-store' })
      const body = await response.json() as TrackResponse
      if (!response.ok) {
        throw new Error(typeof body.error === 'string' ? body.error : 'Failed to load tracking')
      }
      const nextData = parseTrackingData(body.data)
      if (requestId !== requestIdRef.current) return
      setData(nextData)
      setError(null)
      hasDataRef.current = true
    } catch (trackingError) {
      if (requestId !== requestIdRef.current) return
      const message = trackingError instanceof Error ? trackingError.message : 'Failed to load tracking'
      if (hasDataRef.current) {
        console.warn('[OrderTracking] live refresh failed:', trackingError)
      } else {
        setError(message)
      }
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }, [id])

  useEffect(() => {
    requestIdRef.current += 1
    hasDataRef.current = false
    hasFittedMapRef.current = false
    hadDriverLocationRef.current = false
    mapRef.current = null
    setData(null)
    setError(null)
    setLoading(true)
    setMapReady(false)
    setDriverInfoOpen(false)
    setPickupInfoOpen(false)
    setDestinationInfoOpen(false)
    setOrderUpdateChannel(null)
    setPickupVendorLogoUrl(null)
    setPickupVendorName(null)
    setCustomerPhotoUrl(null)
    setDestinationCustomerName(null)
    void fetchTracking()
    return () => {
      requestIdRef.current += 1
    }
  }, [fetchTracking])

  useEffect(() => {
    let active = true
    async function loadRealtimeChannel() {
      try {
        const response = await fetch(`/api/orders/${id}`, { cache: 'no-store' })
        const body = await response.json()
        if (!response.ok) throw new Error(body.error || 'Failed to load order realtime channel')
        if (active) {
          const order = record(body.doc) || record(body)
          const merchant = record(order?.merchant)
          const vendor = record(merchant?.vendor)
          const logo = record(vendor?.logo)
          const customer = record(order?.customer)
          const user = record(customer?.user)
          const profilePicture = record(user?.profilePicture)
          setPickupVendorLogoUrl(stringOrNull(logo?.url))
          setPickupVendorName(
            stringOrNull(vendor?.businessName) ||
            stringOrNull(merchant?.outletName),
          )
          setCustomerPhotoUrl(stringOrNull(profilePicture?.url))
          const customerName = [
            stringOrNull(user?.firstName),
            stringOrNull(user?.lastName),
          ].filter((part): part is string => part !== null).join(' ')
          setDestinationCustomerName(customerName || stringOrNull(customer?.email))
          setOrderUpdateChannel(
            typeof body.orderUpdateChannel === 'string' ? body.orderUpdateChannel : null,
          )
        }
      } catch (channelError) {
        console.warn('[OrderTracking] realtime channel unavailable; polling remains active:', channelError)
      }
    }
    void loadRealtimeChannel()
    return () => {
      active = false
    }
  }, [id])

  useEffect(() => {
    if (!orderUpdateChannel) return
    const url = process.env.NEXT_PUBLIC_CALSITER_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_CALSITER_SUPABASE_ANON_KEY
    if (!url || !key) return

    const supabase = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    const channel = supabase
      .channel(orderUpdateChannel, { config: { broadcast: { self: true } } })
      .on('broadcast', { event: 'order_updated' }, ({ payload }) => {
        if (String(payload?.orderId) === String(id)) void fetchTracking()
      })
      .subscribe((status, subscriptionError) => {
        if (subscriptionError || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('[OrderTracking] realtime subscription failed:', subscriptionError?.message || status)
        }
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [fetchTracking, id, orderUpdateChannel])

  useEffect(() => {
    if (!data || ['completed', 'canceled', 'expired'].includes(data.deliveryStatus)) return
    const interval = window.setInterval(() => void fetchTracking(), 10000)
    return () => window.clearInterval(interval)
  }, [data?.deliveryStatus, fetchTracking])

  const fitMapToData = useCallback((map: google.maps.Map, points: Coordinate[]) => {
    if (points.length === 0) {
      map.setCenter(DEFAULT_CENTER)
      map.setZoom(13)
      return
    }
    if (points.length === 1) {
      map.setCenter(googlePosition(points[0]))
      map.setZoom(15)
      return
    }
    const bounds = new google.maps.LatLngBounds()
    points.forEach((point) => bounds.extend(googlePosition(point)))
    map.fitBounds(bounds, { top: 72, right: 48, bottom: 260, left: 48 })
  }, [])

  const handleMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map
    setMapReady(true)
  }, [])

  const handleMapUnmount = useCallback(() => {
    mapRef.current = null
    setMapReady(false)
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!data || !mapReady || !map) return

    const hasDriverLocation = coordinate(data.driver.lat, data.driver.lng) !== null
    const shouldFit = !hasFittedMapRef.current || (!hadDriverLocationRef.current && hasDriverLocation)
    if (shouldFit) {
      fitMapToData(map, getMapPoints(data))
      hasFittedMapRef.current = true
    }
    hadDriverLocationRef.current = hasDriverLocation
  }, [data, fitMapToData, mapReady])

  const retry = () => {
    setError(null)
    setLoading(true)
    void fetchTracking()
  }

  const header = (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          aria-label={backHref === '/orders' ? 'Back to orders' : 'Back to order'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-[#262626] dark:bg-[#171717] dark:text-[#a1a1aa] dark:hover:bg-[#262626]"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Track Delivery</h1>
          <p className="text-sm text-gray-500 dark:text-[#a1a1aa]">Order #{String(id).padStart(5, '0')}</p>
        </div>
      </div>
      <button onClick={retry} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-[#262626] dark:bg-[#171717] dark:text-[#a1a1aa]">
        <RefreshCw className="h-4 w-4" /> Refresh
      </button>
    </header>
  )

  if (loading && !data) {
    return (
      <div className="space-y-4">
        {header}
        <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-gray-500 dark:text-[#a1a1aa]">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#f97316] border-t-transparent" />
          <p>Loading your delivery…</p>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        {header}
        <div className="mx-auto flex min-h-[55vh] max-w-xl flex-col items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-[#262626] dark:bg-[#171717]">
          <AlertCircle className="h-10 w-10 text-gray-400" />
          <p className="text-gray-600 dark:text-[#a1a1aa]">{error || 'Tracking information is not available yet.'}</p>
          <button onClick={retry} className="inline-flex items-center gap-2 rounded-lg bg-[#eba236] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c88a20]">
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      </div>
    )
  }

  const pickup = coordinate(data.pickup.lat, data.pickup.lng)
  const dropoff = coordinate(data.dropoff.lat, data.dropoff.lng)
  const driverPoint = coordinate(data.driver.lat, data.driver.lng)
  const pickupName = pickupVendorName || 'Restaurant'
  const customerName = destinationCustomerName || 'Customer'
  const hasDriver = driverPoint !== null

  return (
    <div className="space-y-4">
      {header}

      <div className="relative h-[68vh] min-h-[440px] overflow-hidden rounded-xl border border-gray-200 bg-gray-100 dark:border-[#262626] dark:bg-[#171717]">
        {MAPS_API_KEY && isLoaded ? (
          <GoogleMap
            mapContainerStyle={MAP_CONTAINER_STYLE}
            center={DEFAULT_CENTER}
            zoom={13}
            options={MAP_OPTIONS}
            onLoad={handleMapLoad}
            onUnmount={handleMapUnmount}
            onClick={() => {
              setDriverInfoOpen(false)
              setPickupInfoOpen(false)
              setDestinationInfoOpen(false)
            }}
          >
            {pickup && (
              <>
                <OverlayView
                  position={googlePosition(pickup)}
                  mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
                  getPixelPositionOffset={(width, height) => ({ x: -width / 2, y: -height / 2 })}
                >
                  <button
                    type="button"
                    title={`${pickupName} pickup`}
                    aria-label={`Show ${pickupName} pickup details`}
                    aria-expanded={pickupInfoOpen}
                    onClick={(event) => {
                      event.stopPropagation()
                      setPickupInfoOpen((isOpen) => !isOpen)
                    }}
                    className="pointer-events-auto flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border-2 border-white bg-gradient-to-br from-[#eba236] to-[#c88a20] p-0 text-xs font-bold text-white shadow-lg"
                  >
                    {pickupVendorLogoUrl
                      ? <img src={pickupVendorLogoUrl} alt="" className="h-full w-full object-cover" />
                      : nameInitials(pickupName)}
                  </button>
                </OverlayView>
                {pickupInfoOpen && (
                  <InfoWindow
                    position={googlePosition(pickup)}
                    onCloseClick={() => setPickupInfoOpen(false)}
                  >
                    <p className="text-sm font-semibold text-gray-900">{pickupName}</p>
                  </InfoWindow>
                )}
              </>
            )}
            {dropoff && (
              <>
                <OverlayView
                  position={googlePosition(dropoff)}
                  mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
                  getPixelPositionOffset={(width, height) => ({ x: -width / 2, y: -height / 2 })}
                >
                  <button
                    type="button"
                    title={`Delivery for ${customerName}`}
                    aria-label={`Show ${customerName} destination details`}
                    aria-expanded={destinationInfoOpen}
                    onClick={(event) => {
                      event.stopPropagation()
                      setDestinationInfoOpen((isOpen) => !isOpen)
                    }}
                    className="pointer-events-auto flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-gradient-to-br from-blue-500 to-blue-700 p-0 text-xs font-bold text-white shadow-lg"
                  >
                    {customerPhotoUrl
                      ? <img src={customerPhotoUrl} alt="" className="h-full w-full object-cover" />
                      : nameInitials(customerName)}
                  </button>
                </OverlayView>
                {destinationInfoOpen && (
                  <InfoWindow
                    position={googlePosition(dropoff)}
                    onCloseClick={() => setDestinationInfoOpen(false)}
                  >
                    <p className="text-sm font-semibold text-gray-900">{customerName}</p>
                  </InfoWindow>
                )}
              </>
            )}
            {driverPoint && (
              <>
                <Marker
                  position={googlePosition(driverPoint)}
                  title={data.driver.name || 'Your rider'}
                  icon={motorcycleMarkerIcon()}
                  onClick={() => setDriverInfoOpen((isOpen) => !isOpen)}
                />
                {driverInfoOpen && (
                  <InfoWindow
                    position={googlePosition(driverPoint)}
                    onCloseClick={() => setDriverInfoOpen(false)}
                  >
                    <div className="min-w-32 text-sm text-gray-900">
                      <p className="font-semibold">{data.driver.name || 'Your rider'}</p>
                      {data.driver.plateNumber && (
                        <p className="mt-1 text-gray-600">{data.driver.plateNumber}</p>
                      )}
                    </div>
                  </InfoWindow>
                )}
              </>
            )}
            {data.trail.length >= 2 && (
              <Polyline
                path={data.trail.map(googlePosition)}
                options={{ strokeColor: '#fb923c', strokeOpacity: 0.9, strokeWeight: 4 }}
              />
            )}
          </GoogleMap>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-sm text-gray-500 dark:text-[#a1a1aa]">
            {loadError || !MAPS_API_KEY ? (
              <>
                <MapPin className="h-8 w-8 text-gray-400" />
                <p>{!MAPS_API_KEY ? 'The map API key is not configured.' : 'The map could not be loaded.'}</p>
              </>
            ) : (
              <>
                <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#f97316] border-t-transparent" />
                <p>Loading map…</p>
              </>
            )}
          </div>
        )}

        <div className="absolute left-4 top-4 z-10 flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-900 shadow-md dark:bg-[#171717] dark:text-white">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: statusColor(data.deliveryStatus) }} />
            {statusLabel(data.deliveryStatus)}
          </div>
          {data.trail.length >= 2 && (
            <span className="rounded-full bg-white/95 px-3 py-2 text-xs font-medium text-gray-600 shadow-md dark:bg-[#171717]/95 dark:text-[#a1a1aa]">
              Rider path so far
            </span>
          )}
        </div>
      </div>

      <section className="mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-[#262626] dark:bg-[#171717]">
          <button
            type="button"
            onClick={() => setDetailsCollapsed((collapsed) => !collapsed)}
            aria-expanded={!detailsCollapsed}
            className="flex w-full items-center justify-center gap-2 border-b border-gray-100 px-4 py-2 text-xs font-medium text-gray-500 hover:bg-gray-50 dark:border-[#262626] dark:text-[#a1a1aa] dark:hover:bg-[#262626]"
          >
            <ChevronDown className={`h-4 w-4 ${detailsCollapsed ? 'rotate-180' : ''}`} />
            {detailsCollapsed ? 'Show delivery details' : 'Hide delivery details'}
          </button>
          {!detailsCollapsed && (
            <div className="space-y-3 p-4">
              {hasDriver ? (
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-gray-400 dark:bg-[#262626]">
                    {data.driver.photoUrl
                      ? <img src={data.driver.photoUrl} alt={`${data.driver.name || 'Rider'} profile`} className="h-full w-full object-cover" />
                      : <UserCircle className="h-7 w-7" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold text-gray-900 dark:text-white">{data.driver.name || 'Your rider'}</p>
                    {data.driver.plateNumber && <p className="mt-0.5 text-sm text-gray-500 dark:text-[#a1a1aa]">{data.driver.plateNumber}</p>}
                    {data.driver.locationUpdatedAt && (
                      <p className="mt-0.5 text-xs text-gray-400 dark:text-[#71717a]">
                        Updated {formatTimeAgo(data.driver.locationUpdatedAt)}
                      </p>
                    )}
                  </div>
                  {data.driver.phone && (
                    <a href={`tel:${data.driver.phone}`} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#f97316] px-3 py-2 text-sm font-semibold text-white hover:bg-[#ea580c]">
                      <Phone className="h-4 w-4" /> Call
                    </a>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 py-2 text-sm font-medium text-violet-600 dark:text-violet-400">
                  <Navigation className="h-5 w-5" />
                  <span>Looking for a rider…</span>
                  <span className="ml-1 h-4 w-4 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
                </div>
              )}

              {data.distanceMeters != null && data.distanceMeters > 0 && (
                <p className="text-xs text-gray-400 dark:text-[#71717a]">
                  Approx. {(data.distanceMeters / 1000).toFixed(1)} km delivery distance
                </p>
              )}

              <div className="space-y-2 border-t border-gray-100 pt-3 dark:border-[#262626]">
                <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-[#d4d4d8]">
                  <Store className="h-4 w-4 shrink-0 text-[#f97316]" />
                  <span className="truncate">{data.pickup.address || 'Restaurant'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-[#d4d4d8]">
                  <Home className="h-4 w-4 shrink-0 text-blue-500" />
                  <span className="truncate">{data.dropoff.address || 'Your location'}</span>
                </div>
              </div>
            </div>
          )}
        </section>
    </div>
  )
}

export default function TrackDeliveryPage() {
  return (
    <div className="space-y-4 py-5 px-2.5">
      <TrackDeliveryContent />
    </div>
  )
}
