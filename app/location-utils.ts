export type ResolvedLocation = {
  state: string;
  city: string;
  area: string;
  pincode?: string;
  country: string;
  label: string;
  lat?: number;
  lon?: number;
};

const CONFIGURED_API_URL = process.env.NEXT_PUBLIC_API_URL?.trim();
const DEFAULT_API_URL = process.env.NODE_ENV === 'development' ? 'http://localhost:4015' : 'https://api.allvia.in';

function getLocationApiUrl() {
  const configured = (CONFIGURED_API_URL || '').replace(/\/+$/, '');
  if (typeof window !== 'undefined') {
    const isLocalPage = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
    const pointsToLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1|::1)(?::\d+)?$/i.test(configured);
    if (!isLocalPage && pointsToLocalhost) return 'https://api.allvia.in';
  }
  return configured || DEFAULT_API_URL;
}

export function formatLocationLabel(location: Pick<ResolvedLocation, 'area' | 'city' | 'state' | 'country' | 'pincode'>) {
  const stateLine = [location.state, location.pincode].filter(Boolean).join(' ');
  return [location.area, location.city, stateLine, location.country].filter(Boolean).join(' - ');
}

export async function reverseGeocode(lat: number, lon: number): Promise<ResolvedLocation> {
  try {
    const response = await fetch(`${getLocationApiUrl()}/api/location/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
    if (response.ok) {
      const payload = await response.json() as { location?: ResolvedLocation };
      if (payload.location?.city && payload.location.area) return { ...payload.location, lat, lon };
    }
  } catch {
    // The direct fallback keeps location detection useful if the backend is unavailable.
  }

  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=18&addressdetails=1`);
  if (!response.ok) throw new Error('Location lookup failed');
  const data = await response.json() as { display_name?: string; address?: Record<string, string> };
  const address = data.address || {};
  const area = address.suburb || address.neighbourhood || address.quarter || address.city_district || address.residential || address.hamlet || address.road || 'Current location';
  const city = address.city || address.town || address.village || address.municipality || address.county || address.state_district || 'Your city';
  const state = address.state || 'Rajasthan';
  const pincode = address.postcode?.match(/\d{6}/)?.[0] || '';
  const country = address.country || 'India';
  return { state, city, area, pincode, country, label: formatLocationLabel({area, city, state, pincode, country}), lat, lon };
}
