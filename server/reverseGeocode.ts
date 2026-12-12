export interface ReverseGeocodeResult {
  direccion_mapa: string | null;
  direccion_fuente: string | null;
}

interface NominatimAddress {
  road?: string;
  pedestrian?: string;
  footway?: string;
  path?: string;
  residential?: string;
  house_number?: string;
  neighbourhood?: string;
  suburb?: string;
  quarter?: string;
  village?: string;
  town?: string;
  city?: string;
  city_district?: string;
  state_district?: string;
  county?: string;
  state?: string;
}

interface NominatimResponse {
  address?: NominatimAddress;
  display_name?: string;
}

interface ArcGisReverseResponse {
  address?: {
    Address?: string;
    ShortLabel?: string;
    Neighborhood?: string;
    District?: string;
    City?: string;
    Subregion?: string;
    Region?: string;
  };
}

export function formatNominatimAddress(
  data: NominatimResponse | null | undefined
): string | null {
  const addr = data?.address;
  if (!addr) return null;

  const streetRaw =
    addr.road ||
    addr.pedestrian ||
    addr.footway ||
    addr.residential ||
    addr.path ||
    '';
  const street = streetRaw.trim();
  if (!street) return null;

  const streetWithNumber = addr.house_number
    ? `${street} ${addr.house_number.trim()}`
    : street;

  const locality =
    addr.suburb ||
    addr.neighbourhood ||
    addr.quarter ||
    addr.village ||
    addr.town ||
    addr.city ||
    addr.city_district ||
    '';

  const provinceOrDist = addr.state_district || addr.county || '';
  const state = addr.state || '';

  const parts: string[] = [];
  for (const candidate of [streetWithNumber, locality, provinceOrDist, state]) {
    const clean = candidate.trim();
    if (!clean) continue;
    if (!parts.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      parts.push(clean);
    }
  }

  return parts.length > 0 ? parts.join(', ') : null;
}

export function formatArcGisAddress(
  data: ArcGisReverseResponse | null | undefined
): string | null {
  const addr = data?.address;
  if (!addr) return null;

  const street = (addr.Address || '').trim();
  if (!street) return null;

  const parts: string[] = [];
  for (const candidate of [
    street,
    addr.District || addr.City || addr.Neighborhood || '',
    addr.Subregion || '',
    addr.Region || '',
  ]) {
    const clean = candidate.trim();
    if (!clean) continue;
    if (!parts.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      parts.push(clean);
    }
  }

  return parts.length > 0 ? parts.join(', ') : null;
}

const geocodeCache = new Map<string, ReverseGeocodeResult>();

export async function reverseGeocodeCoords(
  cacheKey: string,
  lat: number | null,
  lon: number | null
): Promise<ReverseGeocodeResult> {
  if (
    lat === null ||
    lon === null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    (lat === 0 && lon === 0)
  ) {
    return { direccion_mapa: null, direccion_fuente: null };
  }

  const key = `${cacheKey}:${lat.toFixed(5)},${lon.toFixed(5)}`;
  const cached = geocodeCache.get(key);
  if (cached) return cached;

  let anyProviderResponded = false;

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lon)}&zoom=18&addressdetails=1&accept-language=es`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Tinkuy/1.0 (MINEDU-OSIPTEL school map)',
      },
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      anyProviderResponded = true;
      const json = (await res.json()) as NominatimResponse;
      const formatted = formatNominatimAddress(json);
      if (formatted) {
        const result: ReverseGeocodeResult = {
          direccion_mapa: formatted,
          direccion_fuente: 'OpenStreetMap (referencial por coordenadas)',
        };
        geocodeCache.set(key, result);
        return result;
      }
    }
  } catch {
    // Fall through to ArcGIS backup
  }

  try {
    const url = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?f=json&langCode=es&location=${encodeURIComponent(
      lon
    )},${encodeURIComponent(lat)}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      anyProviderResponded = true;
      const json = (await res.json()) as ArcGisReverseResponse;
      const formatted = formatArcGisAddress(json);
      if (formatted) {
        const result: ReverseGeocodeResult = {
          direccion_mapa: formatted,
          direccion_fuente: 'ArcGIS Mapa (referencial por coordenadas)',
        };
        geocodeCache.set(key, result);
        return result;
      }
    }
  } catch {
    // Provider fallback failed
  }

  const fallback: ReverseGeocodeResult = {
    direccion_mapa: null,
    direccion_fuente: anyProviderResponded
      ? 'Sin vía nominal registrada en cartografía pública'
      : null,
  };
  if (anyProviderResponded) {
    geocodeCache.set(key, fallback);
  }
  return fallback;
}
