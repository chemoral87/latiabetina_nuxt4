// services/address-service.ts
// Address validation via Nominatim (OpenStreetMap). Searches for similar
// addresses and returns the normalized address composed of
// street (road), residential (suburb), and state.

export interface AddressSuggestion {
  address: string
  road: string
  residential: string
  city: string
  county: string
  state: string
  postcode: string
  country: string
  country_code: string
  displayName: string
  lat: string
  lon: string
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'

// Results are restricted to the Monterrey metro area: the bounding box is a
// hard server-side filter and the radius trims the box corners client-side.
// ponytail: fixed 35 km around downtown; make it a parameter if other cities
// are ever needed.
const MONTERREY = { lat: 25.6866, lon: -100.3161 }
const RADIUS_KM = 35
const VIEWBOX = '-100.6651,26.0010,-99.9671,25.3722' // left,top,right,bottom (lon,lat)

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const R = 6371
  const dLat = ((bLat - aLat) * Math.PI) / 180
  const dLon = ((bLon - aLon) * Math.PI) / 180
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

function extractPart(d: Record<string, any>, keys: string[]): string {
  for (const key of keys) {
    const val = d.address?.[key]
    if (val && typeof val === 'string' && val.trim()) return val.trim()
  }
  return ''
}

/**
 * Run one Nominatim query and map the raw rows to `AddressSuggestion`.
 */
async function fetchSuggestions(q: string, limit: number): Promise<AddressSuggestion[]> {
  const url = new URL(NOMINATIM_URL)
  url.searchParams.set('format', 'json')
  url.searchParams.set('q', q)
  url.searchParams.set('limit', String(Math.max(limit, 3)))
  url.searchParams.set('countrycodes', 'mx')
  url.searchParams.set('addressdetails', '1')
  url.searchParams.set('viewbox', VIEWBOX)
  url.searchParams.set('bounded', '1')

  const res = await fetch(url.toString(), {
    headers: { 'User-Agent': 'LatiabetinaApp/1.0' },
  })
  if (!res.ok) throw new Error('Error al buscar la dirección')

  const data = (await res.json()) as Record<string, any>[]
  return data
    .filter(d => d.display_name)
    .map(d => {
      const road = extractPart(d, ['road', 'pedestrian', 'footway', 'path', 'neighbourhood', 'suburb', 'residential'])
      const residential = extractPart(d, ['residential', 'suburb', 'neighbourhood'])
      const city = extractPart(d, ['city', 'town', 'village', 'municipality'])
      const county = extractPart(d, ['county'])
      const state = extractPart(d, ['state', 'region'])
      const postcode = extractPart(d, ['postcode'])
      const country = extractPart(d, ['country'])
      const country_code = extractPart(d, ['country_code'])
      const displayName = String(d.display_name)
      const parts = [road, residential, state].filter(p => p !== '')
      const address = parts.join(', ')

      return {
        address,
        road,
        residential,
        city,
        county,
        state,
        postcode,
        country,
        country_code,
        displayName,
        lat: String(d.lat),
        lon: String(d.lon),
      }
    })
    .slice(0, Math.max(limit, 3))
}

/**
 * Search for addresses matching `query`, restricted to the Monterrey area and
 * sorted nearest-first.
 *
 * Nominatim has no structured colonia field, so "calle, colonia" and
 * "colonia, calle" are matched as free text and sometimes both fail. Up to
 * three variants are tried, each only when the previous returned nothing.
 * Nominatim is accent-insensitive, so no normalization is needed here.
 *
 * @param query free-text address query
 * @param limit max results returned (default 3, at least 3)
 */
export async function searchAddresses(query: string, limit = 3): Promise<AddressSuggestion[]> {
  const q = query.trim()
  if (q.length < 3) return []

  const parts = q
    .split(',')
    .map(p => p.trim())
    .filter(Boolean)
  const variants = [q]
  if (parts.length > 1) variants.push([...parts].reverse().join(', '))
  const firstPartAlone = `${parts[0]}, Monterrey`
  if (firstPartAlone !== q) variants.push(firstPartAlone)

  for (let i = 0; i < variants.length; i++) {
    // Ask for extra rows so the radius filter cannot shrink the list.
    const near = (await fetchSuggestions(variants[i], limit + 2))
      .map(s => ({
        s,
        km: haversineKm(MONTERREY.lat, MONTERREY.lon, Number(s.lat), Number(s.lon)),
      }))
      .filter(x => x.km <= RADIUS_KM)
      .sort((a, b) => a.km - b.km)
      .map(x => x.s)
    if (near.length) return near.slice(0, limit)
    // Nominatim policy: at most one request per second.
    if (i < variants.length - 1) await sleep(1100)
  }
  return []
}

/**
 * Build the final address string appending the city and postal code
 * when they are not already present in the address.
 */
export function buildAddressWithCity(suggestion: AddressSuggestion): string {
  const { address, city, postcode } = suggestion
  let result = address
  if (city && !result.toLowerCase().includes(city.toLowerCase())) {
    result += `, ${city}`
  }
  if (postcode) {
    result += `, ${postcode}`
  }
  return result
}
