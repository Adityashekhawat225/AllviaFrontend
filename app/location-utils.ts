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

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export function formatLocationLabel(location: Pick<ResolvedLocation, 'area' | 'city' | 'state' | 'country' | 'pincode'>) {
  const stateLine = [location.state, location.pincode].filter(Boolean).join(' ');
  return [location.area, location.city, stateLine, location.country].filter(Boolean).join(' - ');
}

function fromComponents(components: Array<{ long_name?: string; types?: string[] }>, fallback: string, lat: number, lon: number): ResolvedLocation {
  const find = (...types: string[]) => components.find(component => types.some(type => component.types?.includes(type)))?.long_name || '';
  const state = find('administrative_area_level_1') || 'Rajasthan';
  const city = find('locality', 'postal_town', 'administrative_area_level_2') || 'Your city';
  const area = find('sublocality_level_1', 'sublocality', 'neighborhood', 'route', 'administrative_area_level_2') || fallback;
  const pincode = find('postal_code');
  const country = find('country') || 'India';
  return { state, city, area, pincode, country, label: formatLocationLabel({area, city, state, pincode, country}), lat, lon };
}

export async function reverseGeocode(lat: number, lon: number): Promise<ResolvedLocation> {
  try {
    const response = await fetch(`${API_URL}/api/location/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
    if (response.ok) {
      const payload = await response.json() as { location?: ResolvedLocation };
      if (payload.location?.city && payload.location.area) return { ...payload.location, lat, lon };
    }
  } catch {
    // The public fallback keeps location detection useful while the Google key is being configured.
  }

  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=18&addressdetails=1`);
  if (!response.ok) throw new Error('Location lookup failed');
  const data = await response.json() as { display_name?: string; address?: Record<string, string> };
  const address = data.address || {};
  const area = address.suburb || address.neighbourhood || address.quarter || address.city_district || address.residential || address.road || 'Current location';
  const city = address.city || address.town || address.village || address.state_district || 'Your city';
  const state = address.state || 'Rajasthan';
  const pincode = address.postcode || '';
  const country = address.country || 'India';
  return { state, city, area, pincode, country, label: formatLocationLabel({area, city, state, pincode, country}), lat, lon };
}

export function locationFromGoogleComponents(components: Array<{ long_name?: string; types?: string[] }>, formattedAddress: string, lat: number, lon: number) {
  return fromComponents(components, formattedAddress.split(',')[0] || 'Current location', lat, lon);
}
