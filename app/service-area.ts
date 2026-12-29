export type ServiceAreaConfig = {
  id: 'jaipur';
  country: string;
  state: string;
  city: string;
  active: boolean;
  availablePinCodes: string[];
  pinCodes: string[];
  unavailableMessage: string;
  updatedAt?: string;
};

export type ServiceLocation = {
  state?: string;
  city?: string;
  pincode?: string;
};

export const DEFAULT_JAIPUR_PIN_CODES = [
  '302001', '302002', '302003', '302004', '302005', '302006', '302011',
  '302012', '302013', '302015', '302016', '302017', '302018', '302019',
  '302020', '302021', '302022', '302023', '302024', '302025', '302026',
  '302027', '302028', '302029', '302031', '302032', '302033', '302034',
  '302036', '302037', '302038', '302039', '302040', '302041', '302042',
  '302043', '302045', '302051', '302052', '303001', '303002', '303005',
  '303006', '303007', '303008', '303009', '303010', '303012', '303103',
  '303104', '303109', '303119', '303120', '303121', '303122', '303123',
  '303124', '303301', '303305', '303328', '303329', '303331', '303338',
  '303339', '303601', '303602', '303603', '303604', '303701', '303702',
  '303704', '303706', '303712', '303801', '303802', '303803', '303804',
  '303805', '303806', '303807', '303901', '303903', '303904', '303905',
  '303908',
];

export const DEFAULT_SERVICE_AREA: ServiceAreaConfig = {
  id: 'jaipur',
  country: 'India',
  state: 'Rajasthan',
  city: 'Jaipur',
  active: true,
  availablePinCodes: DEFAULT_JAIPUR_PIN_CODES,
  pinCodes: DEFAULT_JAIPUR_PIN_CODES,
  unavailableMessage: 'Services are not available at this location. Allvia currently serves Jaipur, Rajasthan only.',
};

function normalise(value?: string) {
  return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');
}

export function isJaipurServiceLocation(location: ServiceLocation, config: ServiceAreaConfig = DEFAULT_SERVICE_AREA) {
  const state = normalise(location.state);
  const city = normalise(location.city);
  const pincode = String(location.pincode || '').trim();
  return config.active && (state === 'rajasthan' || state.includes('rajasthan')) && (city === 'jaipur' || city.startsWith('jaipur ') || city.includes(' jaipur ')) && config.pinCodes.includes(pincode);
}

export function serviceAreaMessage(config: ServiceAreaConfig = DEFAULT_SERVICE_AREA) {
  return config.unavailableMessage || DEFAULT_SERVICE_AREA.unavailableMessage;
}
