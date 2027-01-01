'use client';

import './login.css';
import './location-picker.css';
import './monochrome.css';
import './location-picker-premium.css';
import './responsive-overrides.css';
import './premium.css';
import './showcase.css';
import './location-experience.css';
import './restored.css';
import './offer-slider.css';
import './slider-controls-fix.css';
import './search-placeholder.css';
import './location-pill-fix.css';
import './premium-section.css';
import './trending.css';
import './footer.css';
import './booking.css';
import './catalog.css';
import './all-services.css';
import './footer-premium.css';
import './showcase-premium.css';
import './loading-skeleton.css';
import './washing-machine-section.css';
import './car-pooling-section.css';
import './service-area.css';
import './mobile-showcase-flow.css';
import Link from 'next/link';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import AppOverlays from './AppOverlays';
import LocationExperience from './LocationExperience';
import { PremiumPageSkeleton } from './LoadingSkeleton';
import { formatLocationLabel, reverseGeocode, type ResolvedLocation } from './location-utils';
import { DEFAULT_SERVICE_AREA, isJaipurServiceLocation, serviceAreaMessage, type ServiceAreaConfig } from './service-area';

type IconName = 'arrow' | 'search' | 'pin' | 'user' | 'check' | 'driver' | 'appliance' | 'home' | 'cart' | 'calendar';
type ServiceTuple = [string, string, string, string];
type FeaturedTuple = [string, string, string, string, string, string?];
type ManagedService = { id: string; category: string; name: string; description: string; image: string; price: string; active: boolean };
type ManagedFeature = { id: string; eyebrow: string; title: string; description: string; cta: string; image: string; active: boolean };
type SiteContent = { brand: string; hero: { kicker: string; title: string; emphasis: string; subtitle: string }; featured: ManagedFeature[]; services: ManagedService[] };
type BookingSelection = { service: string; price: string };
type ServicePlan = { id: string; name: string; price: number; oldPrice?: number; duration: string; description: string; includes: string[]; active: boolean };
type ChildService = { id: string; name: string; description: string; plans: ServicePlan[]; active: boolean };
type SubService = { id: string; name: string; description: string; children: ChildService[]; active: boolean };
type ServiceCatalogItem = { id: string; name: string; category: string; description: string; image: string; active: boolean; subServices: SubService[] };
type CartItem = { key: string; serviceId: string; service: string; subService: string; subServiceId?: string; childService: string; childServiceId?: string; planId: string; planName: string; price: number; duration: string; quantity: number; rideFrom?: string; rideTo?: string; rideSeats?: number };
type ServicePlanSearchResult = { service: ServiceCatalogItem; subService: SubService; childService: ChildService; plan: ServicePlan };
type DriverPlanOffer = ServicePlanSearchResult;
type ServiceAddress = { line1: string; area: string; city: string; state?: string; pincode: string; source: 'current' | 'manual'; latitude?: number; longitude?: number; accuracy?: number };
type BookingRecord = { id: string; services: string[]; plans: string[]; amount: number; scheduledDate: string; timeSlot: string; address: string; status: 'Confirmed'; createdAt: string };
const orderItemsPayload = (items: CartItem[]) => items.map(item => ({ ...item, amount: item.price, subService: item.subServiceId || item.subService, childService: item.childServiceId || item.childService }));
const CONFIGURED_API_URL = process.env.NEXT_PUBLIC_API_URL?.trim();
const DEFAULT_API_URL = process.env.NODE_ENV === 'development' ? 'http://localhost:4015' : 'https://api.allvia.in';
function getApiUrl() {
  const configured = (CONFIGURED_API_URL || '').replace(/\/+$/, '');
  if (typeof window !== 'undefined') {
    const isLocalPage = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
    const pointsToLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1|::1)(?::\d+)?$/i.test(configured);
    if (!isLocalPage && pointsToLocalhost) return 'https://api.allvia.in';
  }
  return configured || DEFAULT_API_URL;
}

function visitorId() {
  if (typeof window === 'undefined') return 'server';
  const key = 'myapp-visitor-id';
  const current = window.localStorage.getItem(key);
  if (current) return current;
  const created = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `visitor-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  window.localStorage.setItem(key, created);
  return created;
}

function trackEvent(type: 'page_view' | 'service_click' | 'search' | 'booking_started' | 'booking_success' | 'view_all_services', service?: string) {
  if (typeof window === 'undefined') return;
  const send = () => {
    void fetch(getApiUrl() + '/api/analytics/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, visitorId: visitorId(), path: window.location.pathname, service }),
    }).catch(() => undefined);
  };
  if (type === 'page_view') {
    const schedule = (window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number }).requestIdleCallback;
    if (schedule) schedule(send, { timeout: 5000 });
    else window.setTimeout(send, 5000);
  } else send();
}

const Icon = memo(function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    search: <><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    user: <><circle cx="12" cy="8" r="3" /><path d="M5 21c.8-4.3 3-6.4 7-6.4s6.2 2.1 7 6.4" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    driver: <><path d="M4 16v-5l2-5h12l2 5v5" /><path d="M6 16h12M7 11h10M8 19h2M14 19h2" /><circle cx="7" cy="16" r="1.5" /><circle cx="17" cy="16" r="1.5" /></>,
    appliance: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M5 8h14" /><circle cx="12" cy="14" r="3.2" /><path d="M9 5.5h.01M12 5.5h.01" /></>,
    home: <><path d="m3 11 9-7 9 7" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    cart: <><path d="M4 5h2l2 11h9l2-8H7" /><circle cx="9" cy="20" r="1.3" /><circle cx="17" cy="20" r="1.3" /></>,
    calendar: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4M16 3v4M4 10h16M8 14h.01M12 14h.01M16 14h.01" /></>,
  };

  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
});

const MobileBottomNav = memo(function MobileBottomNav({ cartCount, onOpenCart, onOpenBookings }: { cartCount: number; onOpenCart: () => void; onOpenBookings: () => void }) {
  const [active, setActive] = useState('home');
  const goHome = () => { setActive('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  return <nav className="mobileBottomNav" aria-label="Mobile navigation"><button type="button" className={active === 'home' ? 'active' : ''} onClick={goHome}><span><Icon name="home" size={18} /></span><b>Home</b></button><button type="button" className={active === 'cart' ? 'active' : ''} onClick={() => { setActive('cart'); onOpenCart(); }}><span className="navIconWithBadge"><Icon name="cart" size={18} /><i>{cartCount}</i></span><b>Cart</b></button><button type="button" className={active === 'bookings' ? 'active' : ''} onClick={() => { setActive('bookings'); onOpenBookings(); }}><span><Icon name="calendar" size={18} /></span><b>Bookings</b></button></nav>;
});

function DeferredSection({ children, minHeight = 320 }: { children: React.ReactNode; minHeight?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || ready) return;
    if (!('IntersectionObserver' in window)) {
      setReady(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setReady(true);
        observer.disconnect();
      }
    }, { rootMargin: '700px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [ready]);

  return <div ref={containerRef} className={ready ? 'deferredSection' : 'deferredSectionPlaceholder'} style={{ '--deferred-height': String(minHeight) + 'px' } as React.CSSProperties}>{ready ? children : null}</div>;
}

const applianceServiceSheet = '/services/optimized/appliance-service-sheet-v2.webp';
const personalServiceSheet = '/services/optimized/personal-services-sheet-v2.webp';
const womensSalonImage = '/services/optimized/womens-salon-premium.webp';
const mensSalonImage = '/services/optimized/mens-salon-premium.webp';

const services: ServiceTuple[] = [
  ["Women's salon", 'Beauty at home', womensSalonImage, 'From Rs 499'],
  ["Men's salon", 'Grooming at home', mensSalonImage, 'From Rs 299'],
  ['Home cleaning', 'Deep clean & tidy', personalServiceSheet, 'From Rs 399'],
  ['AC repair', 'Service & installation', applianceServiceSheet, 'From Rs 249'],
  ['Refrigerator', 'Cooling & repair', applianceServiceSheet, 'From Rs 299'],
  ['Microwave', 'Kitchen appliance care', applianceServiceSheet, 'From Rs 199'],
  ['Washing machine', 'Repair & maintenance', applianceServiceSheet, 'From Rs 249'],
  ['Geyser', 'Heating & installation', applianceServiceSheet, 'From Rs 299'],
  ['Water purifier', 'RO service & filters', applianceServiceSheet, 'From Rs 199'],
  ['Kitchen chimney', 'Clean & repair', applianceServiceSheet, 'From Rs 349'],
  ['Painting & waterproofing', 'Fresh walls, lasting finish', '/services/optimized/painting.webp', 'From Rs 699'],
  ['Hire a driver', 'Hourly or full day', personalServiceSheet, 'From Rs 699'],
  ['Car pooling', 'Share rides, split fares', '/services/optimized/car-pooling-jaipur.webp', 'From Rs 99'],
];

const featured: FeaturedTuple[] = [
  ['SALON AT HOME', 'Get additional 25% off on your first booking', 'Salon-quality beauty and grooming at your doorstep', 'Book now', '/services/optimized/salon-at-home.webp'],
  ['HOME CLEANING', 'A cleaner home, a lighter day', 'Deep cleaning by verified professionals', 'Book now', '/services/optimized/home-cleaning.webp'],
  ['DRIVER HIRE', 'Your day, in good hands', 'A verified driver by the hour, day or trip', 'Book now', '/services/optimized/driver-hire.webp'],
  ['PAINTING & WATERPROOFING', 'Fresh walls. Lasting finish.', 'Reliable painting and waterproofing experts', 'Book now', '/services/optimized/painting.webp'],
];

const defaultContent: SiteContent = {
  brand: 'Allvia',
  hero: { kicker: 'MOSTLY BOOKED NEAR YOU', title: 'Popular services,', emphasis: 'on repeat.', subtitle: 'Premium care for your home, beauty and everyday journeys.' },
  featured: featured.map((item, index) => ({ id: `featured-${index}`, eyebrow: item[0], title: item[1], description: item[2], cta: item[3], image: item[4], active: true })),
  services: services.map((item, index) => ({ id: `service-${index}`, category: index < 2 ? 'Beauty & salon' : index === 2 || index === 10 ? 'Home services' : ['Hire a driver', 'Car pooling'].includes(item[0]) ? 'Driver services' : 'Appliances', name: item[0], description: item[1], image: item[2], price: item[3], active: true })),
};

const generatedServiceVisuals: Record<string, { image: string; position: string; size: string }> = {
  "Women's salon": { image: womensSalonImage, position: 'center', size: 'cover' },
  "Men's salon": { image: mensSalonImage, position: 'center', size: 'cover' },
  'Home cleaning': { image: personalServiceSheet, position: '66.667% center', size: '400% auto' },
  'Hire a driver': { image: personalServiceSheet, position: '100% center', size: '400% auto' },
  'Car pooling': { image: '/services/optimized/car-pooling-jaipur.webp', position: 'center', size: 'cover' },
  'Painting & waterproofing': { image: '/services/optimized/painting.webp', position: 'center', size: 'cover' },
  'Washing machine': { image: applianceServiceSheet, position: '0% 0%', size: '400% auto' },
  'Refrigerator': { image: applianceServiceSheet, position: '33.333% 0%', size: '400% auto' },
  'Microwave': { image: applianceServiceSheet, position: '66.667% 0%', size: '400% auto' },
  'Water purifier': { image: applianceServiceSheet, position: '100% 0%', size: '400% auto' },
  'Geyser': { image: applianceServiceSheet, position: '0% 100%', size: '400% auto' },
  'Kitchen chimney': { image: applianceServiceSheet, position: '33.333% 100%', size: '400% auto' },
  'LED / TV': { image: applianceServiceSheet, position: '66.667% 100%', size: '400% auto' },
  'AC repair': { image: applianceServiceSheet, position: '100% 100%', size: '400% auto' },
};

const optimizedContentImages: Record<string, string> = {
  '/services/optimized/salon-at-home.jpg': '/services/optimized/salon-at-home.webp',
  '/services/optimized/home-cleaning.jpg': '/services/optimized/home-cleaning.webp',
  '/services/optimized/driver-hire-rajasthani.jpg': '/services/optimized/driver-hire-rajasthani.webp',
  '/services/optimized/painting.jpg': '/services/optimized/painting.webp',
};

function optimizedImageSource(source: string) {
  return optimizedContentImages[source] || source;
}

function serviceVisual(title: string, image: string) {
  const generated = generatedServiceVisuals[title];
  return generated || { image, position: 'center', size: 'cover' };
}

const serviceHeroImages: Record<string, string> = {
  "Women's salon": '/services/optimized/salon-at-home.webp',
  "Men's salon": '/services/optimized/mens-salon-premium.webp',
  'Home cleaning': '/services/optimized/home-cleaning.webp',
  'AC repair': '/services/optimized/ac-care-hero.webp',
  Refrigerator: '/services/optimized/appliance-care-black-uniform.webp',
  Microwave: '/services/optimized/appliance-care-black-uniform.webp',
  'Washing machine': '/services/optimized/washing-machine-hero.webp',
  Geyser: '/services/optimized/geyser-care-hero.webp',
  'Water purifier': '/services/optimized/appliance-care-black-uniform.webp',
  'Kitchen chimney': '/services/optimized/appliance-care-black-uniform.webp',
  'Painting & waterproofing': '/services/optimized/painting.webp',
  'Hire a driver': '/services/optimized/driver-hire-rajasthani.webp',
  'Car pooling': '/services/optimized/car-pooling-jaipur.webp',
};

const serviceHeroEyebrows: Record<string, string> = {
  "Women's salon": 'SALON AT HOME',
  "Men's salon": 'GROOMING AT HOME',
  'Home cleaning': 'HOME CARE',
  'Hire a driver': 'DRIVER HIRE',
  'Car pooling': 'CAR POOLING',
  'Painting & waterproofing': 'PAINTING & WATERPROOFING',
};

function serviceFeatureSlides(items: ServiceTuple[]): FeaturedTuple[] {
  return items.map(([name, description, image]) => {
    const normalizedName = name.trim().toLowerCase();
    const heroKey = Object.keys(serviceHeroImages).find(key => key.toLowerCase() === normalizedName);
    const eyebrowKey = Object.keys(serviceHeroEyebrows).find(key => key.toLowerCase() === normalizedName);
    const appliance = !heroKey && (normalizedName.includes('repair') || normalizedName.includes('appliance'));
    // Do not use a loose `includes('ac')` check here: "machine" contains "ac",
    // which previously showed the AC hero image for the washing-machine slide.
    const keywordHero = normalizedName.includes('washing') ? serviceHeroImages['Washing machine'] : normalizedName.includes('geyser') ? serviceHeroImages.Geyser : (normalizedName === 'ac repair' || normalizedName.startsWith('ac ')) ? serviceHeroImages['AC repair'] : undefined;
    const heroImage = keywordHero || (heroKey ? serviceHeroImages[heroKey] : (appliance ? '/services/optimized/appliance-care.webp' : image));
    const applianceNames = ['ac repair', 'refrigerator', 'microwave', 'washing machine', 'geyser', 'water purifier', 'kitchen chimney'];
    const eyebrow = (eyebrowKey ? serviceHeroEyebrows[eyebrowKey] : undefined) || (applianceNames.includes(normalizedName) ? 'APPLIANCE CARE' : 'FEATURED SERVICE');
    const title = name === 'Hire a driver' ? 'Your day, in good hands' : name === 'Car pooling' ? 'Share the ride, split the journey.' : `${name} care, handled.`;
    const body = description;
    return [eyebrow, title, body, 'Book now', heroImage, name];
  });
}

function catalogServiceRows(catalog: ServiceCatalogItem[]): ServiceTuple[] {
  return catalog.filter(item => item.active).map(item => {
    const prices = item.subServices.flatMap(subService => subService.children.flatMap(childService => childService.plans.filter(plan => plan.active).map(plan => plan.price))).filter(price => Number.isFinite(price));
    return [item.name, item.description, item.image, prices.length ? `From ${formatPrice(Math.min(...prices))}` : 'View plans'];
  });
}

function BookingModal({ selection, area, city, onClose }: { selection: BookingSelection; area: string; city: string; onClose: () => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus('saving');
    setMessage('');
    const amount = Number(selection.price.replace(/[^0-9]/g, '')) || 0;
    try {
      const response = await fetch(`${getApiUrl()}/api/bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customerName: name, phone, service: selection.service, area, city, scheduledAt: scheduledAt || new Date().toISOString(), amount }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Booking could not be created');
      trackEvent('booking_success', selection.service);
      setStatus('success');
      setMessage(`Booking ${payload.booking?.id || ''} received. Our team will contact you shortly.`);
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Booking could not be created');
    }
  };
  return <div className="bookingBackdrop" role="dialog" aria-modal="true" aria-label="Book a service"><section className="bookingModal"><button className="bookingClose" onClick={onClose} aria-label="Close">×</button>{status === 'success' ? <div className="bookingSuccess"><span><Icon name="check" size={24} /></span><small>BOOKING RECEIVED</small><h2>You are all set.</h2><p>{message}</p><button onClick={onClose}>Back to services <Icon name="arrow" size={15} /></button></div> : <><span className="bookingKicker">BOOK A VERIFIED PROFESSIONAL</span><h2>{selection.service}</h2><p className="bookingIntro">Share your details and we will arrange a trusted expert near {city || 'you'}.</p><div className="bookingSummary"><span>Starting price</span><b>{selection.price || 'Price after inspection'}</b></div><form onSubmit={submit}><label>Your name<input value={name} onChange={event => setName(event.target.value)} minLength={2} required placeholder="Enter your full name" /></label><label>Mobile number<input value={phone} onChange={event => setPhone(event.target.value)} required inputMode="tel" pattern="[+]?[0-9 -]{10,15}" placeholder="10 digit mobile number" /></label><label>Preferred date & time<input value={scheduledAt} onChange={event => setScheduledAt(event.target.value)} type="datetime-local" /></label>{status === 'error' && <div className="bookingError">{message}</div>}<button className="bookingSubmit" disabled={status === 'saving'}>{status === 'saving' ? 'Creating booking...' : <>Confirm booking <Icon name="arrow" size={16} /></>}</button></form><small className="bookingNote">No payment is collected now. We will confirm availability first.</small></>}</section></div>;
}

function formatPrice(price: number) { return `Rs ${price.toLocaleString('en-IN')}`; }

type BookingSlot = { value: string; label: string; start: string; end: string };
const bookingSlots: BookingSlot[] = Array.from({ length: 14 }, (_, index) => {
  const startHour = 7 + index;
  const endHour = startHour + 1;
  const clockLabel = (hour: number) => `${hour % 12 || 12}:00 ${hour >= 12 ? 'PM' : 'AM'}`;
  return { value: `${String(startHour).padStart(2, '0')}:00-${String(endHour).padStart(2, '0')}:00`, start: `${String(startHour).padStart(2, '0')}:00`, end: `${String(endHour).padStart(2, '0')}:00`, label: `${clockLabel(startHour)} – ${clockLabel(endHour)}` };
});

function localDateValue(reference = new Date()) {
  const date = reference;
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function availableBookingSlots(dateValue: string, now = new Date()) {
  if (!dateValue || dateValue !== localDateValue(now)) return bookingSlots;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return bookingSlots.filter(slot => {
    const [hours, minutes] = slot.start.split(':').map(Number);
    return hours * 60 + minutes >= currentMinutes;
  });
}

function CheckoutAddressSelector({ area, city, defaultState = 'Rajasthan', defaultPincode = '', onChange }: { area: string; city: string; defaultState?: string; defaultPincode?: string; onChange: (address: ServiceAddress) => void }) {
  const [mode, setMode] = useState<'current' | 'manual'>('current');
  const [line1, setLine1] = useState('');
  const [addressArea, setAddressArea] = useState(area);
  const [addressCity, setAddressCity] = useState(city);
  const [addressState, setAddressState] = useState(defaultState || 'Rajasthan');
  const [pincode, setPincode] = useState(defaultPincode);
  const [coordinates, setCoordinates] = useState<{ latitude?: number; longitude?: number; accuracy?: number }>({});
  const [detecting, setDetecting] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (mode === 'current') {
      setAddressArea(area);
      setAddressCity(city);
      setAddressState(defaultState || 'Rajasthan');
      if (!/^[1-9][0-9]{5}$/.test(pincode) && /^[1-9][0-9]{5}$/.test(defaultPincode)) setPincode(defaultPincode);
    }
  }, [area, city, defaultPincode, defaultState, mode, pincode]);

  useEffect(() => {
    onChange({ line1: line1.trim(), area: addressArea.trim(), city: addressCity.trim(), state: addressState.trim(), pincode: pincode.trim(), source: mode, ...coordinates });
  }, [line1, addressArea, addressCity, addressState, pincode, mode, coordinates, onChange]);

  const detectCurrent = () => {
    setMode('current');
    setAddressArea(area);
    setAddressCity(city);
    setAddressState(defaultState || 'Rajasthan');
    if (/^[1-9][0-9]{5}$/.test(defaultPincode)) setPincode(defaultPincode);
    setDetecting(true);
    setMessage('Finding your exact address...');
    if (!navigator.geolocation) {
      setMessage('Location is not available. Please enter another address.');
      setDetecting(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(async position => {
      const { latitude, longitude } = position.coords;
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`);
        if (!response.ok) throw new Error('reverse geocoding failed');
        const data = await response.json() as { display_name?: string; address?: Record<string, string> };
        const address = data.address || {};
        const detectedArea = address.suburb || address.neighbourhood || address.city_district || address.road || area;
        const detectedCity = address.city || address.town || address.village || address.state_district || city;
        const detectedLine = [address.house_number, address.road, address.neighbourhood].filter(Boolean).join(', ') || data.display_name?.split(',').slice(0, 2).join(', ') || 'Current location';
        const detectedPincode = (address.postcode || '').match(/\d{6}/)?.[0] || defaultPincode;
        setLine1(detectedLine);
        setAddressArea(detectedArea);
        setAddressCity(detectedCity);
        setAddressState(address.state || 'Rajasthan');
        setPincode(detectedPincode);
        setCoordinates({ latitude, longitude, accuracy: position.coords.accuracy });
        setMessage(detectedPincode ? 'Current location detected.' : 'Location detected. Please enter your 6-digit pincode.');
      } catch {
        setLine1(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        if (/^[1-9][0-9]{5}$/.test(defaultPincode)) setPincode(defaultPincode);
        setCoordinates({ latitude, longitude });
        setMessage('GPS found, but address details were unavailable. Please complete the address and pincode.');
      } finally {
        setDetecting(false);
      }
    }, () => {
      setMessage('Please allow location access or choose another address.');
      setDetecting(false);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  };

  const pinManualAddress = async () => {
    if (line1.trim().length < 1 || addressArea.trim().length < 2 || addressCity.trim().length < 2 || !/^[1-9][0-9]{5}$/.test(pincode.trim())) {
      setMessage('Enter the full address, city and valid 6-digit pincode first.');
      return;
    }
    setGeocoding(true);
    setMessage('Finding this address on the map...');
    try {
      const query = encodeURIComponent([line1.trim(), addressArea.trim(), addressCity.trim(), pincode.trim(), 'India'].join(', '));
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&q=${query}`);
      if (!response.ok) throw new Error('address lookup failed');
      const results = await response.json() as { lat?: string; lon?: string }[];
      const result = results[0];
      const latitude = Number(result?.lat);
      const longitude = Number(result?.lon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error('address not found');
      setCoordinates({ latitude, longitude });
      setMessage('Address pinned on the map.');
    } catch {
      setCoordinates({});
      setMessage('Address saved. Map pin is unavailable, so the typed address will be used.');
    } finally {
      setGeocoding(false);
    }
  };

  return <section className="checkoutAddressSection">
    <div className="checkoutAddressHeading"><span>Service address</span><small>Where should we send the professional?</small></div>
    <div className="checkoutAddressChoices" role="group" aria-label="Choose service address">
      <button type="button" className={`checkoutAddressChoice ${mode === 'current' ? 'active' : ''}`} onClick={detectCurrent} disabled={detecting}><Icon name="pin" size={17} /><span><b>Current location</b><small>{detecting ? 'Detecting...' : 'Use GPS and pincode'}</small></span></button>
      <button type="button" className={`checkoutAddressChoice ${mode === 'manual' ? 'active' : ''}`} onClick={() => { setMode('manual'); setLine1(''); setPincode(''); setAddressState('Rajasthan'); setCoordinates({}); setMessage(''); }}><Icon name="home" size={17} /><span><b>Another address</b><small>Enter address manually</small></span></button>
    </div>
    {mode === 'current' ? <><div className="checkoutDetectedAddress"><Icon name="pin" size={16} /><span><b>{line1 || 'Tap current location to detect your address'}</b><small>{addressArea}, {addressCity} · {pincode || '6-digit pincode required'}</small></span><button type="button" onClick={detectCurrent} disabled={detecting}>{detecting ? '...' : 'Refresh'}</button></div>{!/^[1-9][0-9]{5}$/.test(pincode) && <label className="checkoutCurrentPincode">Confirm pincode<input value={pincode} onChange={event => { setPincode(event.target.value.replace(/\D/g, '').slice(0, 6)); setCoordinates({}); }} required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} placeholder="Enter your 6-digit pincode" /></label>}</> : <div className="checkoutManualAddress"><label>House no., street and landmark<input value={line1} onChange={event => { setLine1(event.target.value); setCoordinates({}); }} required minLength={1} placeholder="Flat / house, street, landmark" /></label><div className="checkoutAddressGrid"><label>Area / locality<input value={addressArea} onChange={event => { setAddressArea(event.target.value); setCoordinates({}); }} required minLength={2} placeholder="Area or locality" /></label><label>City<input value={addressCity} onChange={event => { setAddressCity(event.target.value); setCoordinates({}); }} required minLength={2} placeholder="City" /></label><label>Pincode<input value={pincode} onChange={event => { setPincode(event.target.value.replace(/\D/g, '').slice(0, 6)); setCoordinates({}); }} required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} placeholder="6-digit pincode" /></label></div><button type="button" className="checkoutLocateManual" onClick={pinManualAddress} disabled={geocoding}><Icon name="pin" size={15} />{geocoding ? 'Finding on map...' : 'Pin this address on map'}</button></div>}
    {message && <p className={`checkoutAddressMessage ${message.startsWith('Please') || message.includes('unavailable') || message.includes('not found') ? 'error' : ''}`}>{message}</p>}
  </section>;
}

function GridTimeSlotCheckoutModal({ items, area, city, onClose, onSuccess }: { items: CartItem[]; area: string; city: string; onClose: () => void; onSuccess: (orderId: string) => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const bookingSlots = availableBookingSlots(scheduledDate, now);
  const selectedSlot = bookingSlots.find(slot => slot.value === timeSlot);
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 60000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { if (timeSlot && !selectedSlot) setTimeSlot(''); }, [timeSlot, selectedSlot]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) { setStatus('error'); setMessage('Please enter your full name.'); return; }
    if (!/^\+?[0-9\s-]{10,15}$/.test(phone.trim())) { setStatus('error'); setMessage('Please enter a valid mobile number.'); return; }
    if (!scheduledDate) { setStatus('error'); setMessage('Please choose a service date.'); return; }
    if (scheduledDate < localDateValue()) { setStatus('error'); setMessage('Please choose today or a future date.'); return; }
    if (!selectedSlot) { setStatus('error'); setMessage('Please choose a one-hour time slot.'); return; }
    setStatus('saving'); setMessage('');
    try {
      const scheduledAt = new Date(`${scheduledDate}T${selectedSlot.start}:00`).toISOString();
      const response = await fetch(`${getApiUrl()}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customerName: name.trim(), phone: phone.trim(), area, city, scheduledDate, timeSlot: selectedSlot.value, slotStart: selectedSlot.start, slotEnd: selectedSlot.end, scheduledAt, amount: total, service: items.map(item => item.service).filter((value, index, values) => values.indexOf(value) === index).join(', '), items: orderItemsPayload(items) }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Order could not be confirmed');
      window.localStorage.setItem('myapp-customer', JSON.stringify({ name: name.trim(), phone: phone.trim() }));
      items.forEach(item => trackEvent('booking_success', item.service));
      setStatus('success'); setMessage(`Order ${payload.order?.id || ''} confirmed for ${scheduledDate} · ${selectedSlot.label}. Our team will call you shortly.`); onSuccess(payload.order?.id || '');
    } catch (error) { setStatus('error'); setMessage(error instanceof Error ? error.message : 'Order could not be confirmed'); }
  };
  return <div className="bookingBackdrop" role="dialog" aria-modal="true" aria-label="Confirm your order"><section className="bookingModal checkoutModal"><button className="bookingClose" onClick={onClose} aria-label="Close">×</button>{status === 'success' ? <div className="bookingSuccess"><span><Icon name="check" size={24} /></span><small>ORDER CONFIRMED</small><h2>You're all set.</h2><p>{message}</p><button onClick={onClose}>Back to services <Icon name="arrow" size={15} /></button></div> : <><span className="bookingKicker">QUICK LOGIN TO CONFIRM</span><h2>Almost there.</h2><p className="bookingIntro">Enter your name and correct phone number. Then choose a one-hour slot from 7 AM to 9 PM.</p><div className="checkoutSummary"><span>{items.length} plan{items.length > 1 ? 's' : ''} selected</span><b>{formatPrice(total)}</b></div><form onSubmit={submit}><label>Full name<input value={name} onChange={event => setName(event.target.value)} minLength={2} required placeholder="Enter your name" autoComplete="name" /></label><label>Phone number<input value={phone} onChange={event => setPhone(event.target.value)} required inputMode="tel" pattern="[+]?[0-9 -]{10,15}" placeholder="Correct 10 digit number" autoComplete="tel" /></label><label>Service date<input value={scheduledDate} onChange={event => setScheduledDate(event.target.value)} type="date" min={localDateValue()} required /></label><div className="timeSlotField"><div className="timeSlotHeading"><span>Choose a 1-hour slot</span><small>7:00 AM – 9:00 PM</small></div><div className="timeSlotGrid" role="group" aria-label="Available one-hour time slots">{bookingSlots.map(slot => <button type="button" key={slot.value} className={timeSlot === slot.value ? 'selected' : ''} aria-pressed={timeSlot === slot.value} onClick={() => setTimeSlot(slot.value)}>{slot.label}</button>)}</div></div><div className="checkoutLocation"><Icon name="pin" size={16} /><span>Booking at <b>{area}, {city}</b></span></div>{status === 'error' && <div className="bookingError">{message}</div>}<button className="bookingSubmit" disabled={status === 'saving'}>{status === 'saving' ? 'Confirming order...' : <>Confirm order <Icon name="arrow" size={16} /></>}</button></form><small className="bookingNote">No signup and no payment now. We will confirm availability for your selected date and slot.</small></>}</section></div>;
}

function TimeSlotCheckoutModal({ items, area, city, locationState, locationPincode, serviceArea, onClose, onSuccess }: { items: CartItem[]; area: string; city: string; locationState: string; locationPincode: string; serviceArea: ServiceAreaConfig; onClose: () => void; onSuccess: (booking: BookingRecord) => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [serviceAddress, setServiceAddress] = useState<ServiceAddress | null>(null);
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const availableSlots = availableBookingSlots(scheduledDate, now);
  const selectedSlot = availableSlots.find(slot => slot.value === timeSlot);
  const addressIsComplete = Boolean(serviceAddress && serviceAddress.line1.length >= 1 && serviceAddress.area.length >= 2 && serviceAddress.city.length >= 2 && /^[1-9][0-9]{5}$/.test(serviceAddress.pincode));
  const locationUnavailable = Boolean(addressIsComplete && serviceAddress && !isJaipurServiceLocation({ state: serviceAddress.state, city: serviceAddress.city, pincode: serviceAddress.pincode }, serviceArea));
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 30000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { if (timeSlot && !selectedSlot) setTimeSlot(''); }, [timeSlot, selectedSlot]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) { setStatus('error'); setMessage('Please enter your full name.'); return; }
    if (!/^\+?[0-9\s-]{10,15}$/.test(phone.trim())) { setStatus('error'); setMessage('Please enter a valid mobile number.'); return; }
    if (!scheduledDate) { setStatus('error'); setMessage('Please choose a service date.'); return; }
    if (scheduledDate < localDateValue()) { setStatus('error'); setMessage('Please choose today or a future date.'); return; }
    if (!selectedSlot) { setStatus('error'); setMessage('Please choose a one-hour time slot.'); return; }
    if (!serviceAddress || serviceAddress.line1.length < 1 || serviceAddress.area.length < 2 || serviceAddress.city.length < 2 || !/^[1-9][0-9]{5}$/.test(serviceAddress.pincode)) { setStatus('error'); setMessage('Please enter the address, city and valid 6-digit pincode.'); return; }
    if (!isJaipurServiceLocation({ state: serviceAddress.state, city: serviceAddress.city, pincode: serviceAddress.pincode }, serviceArea)) { setStatus('error'); setMessage(serviceAreaMessage(serviceArea)); return; }
    setStatus('saving'); setMessage('');
    try {
      const scheduledAt = new Date(`${scheduledDate}T${selectedSlot.start}:00`).toISOString();
      const response = await fetch(`${getApiUrl()}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customerName: name.trim(), phone: phone.trim(), area: serviceAddress.area, city: serviceAddress.city, serviceAddress, scheduledDate, timeSlot: selectedSlot.value, slotStart: selectedSlot.start, slotEnd: selectedSlot.end, scheduledAt, amount: total, service: items.map(item => item.service).filter((value, index, values) => values.indexOf(value) === index).join(', '), items: orderItemsPayload(items) }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Order could not be confirmed');
      window.localStorage.setItem('myapp-customer', JSON.stringify({ name: name.trim(), phone: phone.trim() }));
      items.forEach(item => trackEvent('booking_success', item.service));
      const orderId = payload.order?.id || `local-${Date.now()}`;
      const booking: BookingRecord = { id: orderId, services: [...new Set(items.map(item => item.service))], plans: items.map(item => item.planName), amount: total, scheduledDate, timeSlot: selectedSlot.label, address: `${serviceAddress.line1}, ${serviceAddress.area}, ${serviceAddress.city} · ${serviceAddress.pincode}`, status: 'Confirmed', createdAt: new Date().toISOString() };
      setStatus('success'); setMessage(`Order ${orderId} confirmed for ${scheduledDate} · ${selectedSlot.label}. Our team will call you shortly.`); onSuccess(booking);
    } catch (error) {
      setStatus('error');
      const rawMessage = error instanceof Error ? error.message : '';
      setMessage(rawMessage === 'Failed to fetch' || rawMessage === 'Load failed' ? 'Allvia services are temporarily unreachable. Please try again.' : rawMessage || 'Order could not be confirmed');
    }
  };
  return <div className="bookingBackdrop" role="dialog" aria-modal="true" aria-label="Confirm your order"><section className="bookingModal checkoutModal"><button className="bookingClose" onClick={onClose} aria-label="Close">×</button>{status === 'success' ? <div className="bookingSuccess"><span><Icon name="check" size={24} /></span><small>ORDER CONFIRMED</small><h2>You're all set.</h2><p>{message}</p><button onClick={onClose}>Back to services <Icon name="arrow" size={15} /></button></div> : <><span className="bookingKicker">QUICK LOGIN TO CONFIRM</span><h2>Almost there.</h2><p className="bookingIntro">Enter your name and correct phone number. Then select a date and one-hour time slot.</p><div className="checkoutSummary"><span>{items.length} plan{items.length > 1 ? 's' : ''} selected</span><b>{formatPrice(total)}</b></div><form onSubmit={submit}><label>Full name<input value={name} onChange={event => setName(event.target.value)} minLength={2} required placeholder="Enter your name" autoComplete="name" /></label><label>Phone number<input value={phone} onChange={event => setPhone(event.target.value)} required inputMode="tel" pattern="[+]?[0-9 -]{10,15}" placeholder="Correct 10 digit number" autoComplete="tel" /></label><label>Service date<input value={scheduledDate} onChange={event => setScheduledDate(event.target.value)} type="date" min={localDateValue()} required /></label><label className="timeSlotSelectField"><span>Time</span><select value={timeSlot} onChange={event => setTimeSlot(event.target.value)} required aria-label="Select a time slot"><option value="">Select a time slot</option>{availableSlots.map(slot => <option value={slot.value} key={slot.value}>{slot.label}</option>)}</select></label><CheckoutAddressSelector area={area} city={city} defaultState={locationState} defaultPincode={locationPincode} onChange={setServiceAddress} /><div className="checkoutLocation checkoutAddressSummary"><Icon name="pin" size={16} /><span><b>{serviceAddress?.line1 || 'Service address required'}</b><small>{serviceAddress ? `${serviceAddress.area}, ${serviceAddress.city} · ${serviceAddress.pincode || '6-digit pincode required'}` : 'Choose current location or enter another address'}</small></span></div>{locationUnavailable && <div className="bookingError locationAvailabilityError">{serviceAreaMessage(serviceArea)}</div>}{status === 'error' && !locationUnavailable && <div className="bookingError">{message}</div>}<button className="bookingSubmit" disabled={status === 'saving' || locationUnavailable}>{status === 'saving' ? 'Confirming order...' : locationUnavailable ? 'Not available at this location' : <>Confirm order <Icon name="arrow" size={16} /></>}</button></form><small className="bookingNote">No signup and no payment now. We will confirm availability for your selected date, slot and address.</small></>}</section></div>;
}

function ServiceDetailsModal({ service, onClose, onAdd }: { service: ServiceCatalogItem; onClose: () => void; onAdd: (item: CartItem) => void }) {
  const [subId, setSubId] = useState(service.subServices[0]?.id || '');
  const activeSub = service.subServices.find(item => item.id === subId) || service.subServices[0];
  const [childId, setChildId] = useState(activeSub?.children[0]?.id || '');
  const activeChild = activeSub?.children.find(item => item.id === childId) || activeSub?.children[0];
  useEffect(() => { setChildId(activeSub?.children[0]?.id || ''); }, [subId, activeSub]);
  const visual = serviceVisual(service.name, service.image);
  return <div className="catalogBackdrop" role="dialog" aria-modal="true" aria-label={`${service.name} service options`}><section className="serviceCatalogModal"><button className="catalogClose" onClick={onClose} aria-label="Close">×</button><div className="catalogModalHero"><span className="catalogModalImage" style={{ backgroundImage: `url(${visual.image})`, backgroundPosition: visual.position, backgroundSize: visual.size }} /><div><span className="catalogKicker">{service.category.toUpperCase()}</span><h2>{service.name}</h2><p>{service.description}</p></div></div><div className="subServiceTabs">{service.subServices.map(item => <button className={item.id === activeSub?.id ? 'active' : ''} key={item.id} onClick={() => setSubId(item.id)}>{item.name}<small>{item.children.length} options</small></button>)}</div>{activeSub && <div className="catalogBody"><div className="childServiceRail">{activeSub.children.map(item => <button className={item.id === activeChild?.id ? 'active' : ''} key={item.id} onClick={() => setChildId(item.id)}><b>{item.name}</b><small>{item.description}</small><span>›</span></button>)}</div><div className="planList"><div className="planListHeader"><div><span className="catalogKicker">SELECT A PLAN</span><h3>{activeChild?.name}</h3></div><span>Transparent pricing</span></div>{activeChild?.plans.map(plan => <article className="planCard" key={plan.id}><div className="planMain"><div><h4>{plan.name}</h4><p>{plan.description}</p><small>{plan.duration} · {plan.includes.slice(0, 2).join(' · ')}</small></div><div className="planPrice"><b>{formatPrice(plan.price)}</b>{plan.oldPrice && <del>{formatPrice(plan.oldPrice)}</del>}<button onClick={() => onAdd({ key: `${service.id}-${activeSub.id}-${activeChild?.id}-${plan.id}`, serviceId: service.id, service: service.name, subService: activeSub.name, subServiceId: activeSub.id, childService: activeChild?.name || '', childServiceId: activeChild?.id, planId: plan.id, planName: plan.name, price: plan.price, duration: plan.duration, quantity: 1 })}>Add to cart <Icon name="arrow" size={14} /></button></div></div></article>)}</div></div>}</section></div>;
}

function ServiceDetailsModalV2({ service, onClose, onAdd }: { service: ServiceCatalogItem; onClose: () => void; onAdd: (item: CartItem) => void }) {
  const [subId, setSubId] = useState(service.subServices[0]?.id || '');
  const activeSub = service.subServices.find(item => item.id === subId) || service.subServices[0];
  const [childId, setChildId] = useState(activeSub?.children[0]?.id || '');
  const activeChild = activeSub?.children.find(item => item.id === childId) || activeSub?.children[0];
  const isCarPooling = service.id === 'car-pooling' || service.name.toLowerCase() === 'car pooling';
  const [rideFrom, setRideFrom] = useState('Jaipur');
  const [rideTo, setRideTo] = useState('');
  const [rideSeats, setRideSeats] = useState('1');
  const [routeError, setRouteError] = useState('');
  useEffect(() => { setChildId(activeSub?.children[0]?.id || ''); }, [subId, activeSub]);
  const visual = serviceVisual(service.name, service.image);
  const routeReady = !isCarPooling || (rideFrom.trim().length > 1 && rideTo.trim().length > 1 && rideFrom.trim().toLowerCase() !== rideTo.trim().toLowerCase());
  const addPlan = (plan: ServicePlan) => {
    if (isCarPooling && !routeReady) { setRouteError('Enter different pickup and destination locations first.'); return; }
    onAdd({ key: `${service.id}-${activeSub?.id}-${activeChild?.id}-${plan.id}-${isCarPooling ? `${rideFrom}-${rideTo}-${rideSeats}` : ''}`, serviceId: service.id, service: service.name, subService: activeSub?.name || '', subServiceId: activeSub?.id, childService: activeChild?.name || '', childServiceId: activeChild?.id, planId: plan.id, planName: plan.name, price: plan.price, duration: plan.duration, quantity: 1, ...(isCarPooling ? { rideFrom: rideFrom.trim(), rideTo: rideTo.trim(), rideSeats: Number(rideSeats) } : {}) });
  };
  return <div className="catalogBackdrop" role="dialog" aria-modal="true" aria-label={`${service.name} service options`}><section className="serviceCatalogModal"><button className="catalogClose" onClick={onClose} aria-label="Close">×</button><div className="catalogModalHero"><span className="catalogModalImage" style={{ backgroundImage: `url(${visual.image})`, backgroundPosition: visual.position, backgroundSize: visual.size }} /><div><span className="catalogKicker">{service.category.toUpperCase()}</span><h2>{service.name}</h2><p>{service.description}</p></div></div>{isCarPooling && <div className="carPoolingTripForm"><div className="carPoolingTripHeading"><div><span className="catalogKicker">YOUR JOURNEY</span><h3>Where are you headed?</h3></div><small>Choose a route before selecting a seat</small></div><div className="carPoolingTripFields"><label>From<input value={rideFrom} onChange={event => { setRideFrom(event.target.value); setRouteError(''); }} placeholder="Pickup city or area" /></label><button type="button" className="carPoolingSwap" onClick={() => { setRideFrom(rideTo); setRideTo(rideFrom); setRouteError(''); }} aria-label="Swap locations">↔</button><label>To<input value={rideTo} onChange={event => { setRideTo(event.target.value); setRouteError(''); }} placeholder="Destination city or area" /></label><label>Seats<select value={rideSeats} onChange={event => setRideSeats(event.target.value)}><option value="1">1 seat</option><option value="2">2 seats</option><option value="3">3 seats</option><option value="4">4 seats</option></select></label></div>{routeError && <p className="carPoolingTripError">{routeError}</p>}</div>}<div className="subServiceTabs">{service.subServices.map(item => <button className={item.id === activeSub?.id ? 'active' : ''} key={item.id} onClick={() => setSubId(item.id)}>{item.name}<small>{item.children.length} options</small></button>)}</div>{activeSub && <div className="catalogBody"><div className="childServiceRail">{activeSub.children.map(item => <button className={item.id === activeChild?.id ? 'active' : ''} key={item.id} onClick={() => setChildId(item.id)}><b>{item.name}</b><small>{item.description}</small><span>›</span></button>)}</div><div className="planList"><div className="planListHeader"><div><span className="catalogKicker">SELECT A PLAN</span><h3>{activeChild?.name}</h3></div><span>Transparent pricing</span></div>{activeChild?.plans.map(plan => <article className="planCard" key={plan.id}><div className="planMain"><div><h4>{plan.name}</h4><p>{plan.description}</p><small>{plan.duration} · {plan.includes.slice(0, 2).join(' · ')}</small></div><div className="planPrice"><b>{formatPrice(plan.price)}</b>{plan.oldPrice && <del>{formatPrice(plan.oldPrice)}</del>}<button onClick={() => addPlan(plan)}>Add to cart <Icon name="arrow" size={14} /></button></div></div></article>)}</div></div>}</section></div>;
}

function CartDrawer({ items, onClose, onCheckout, onChange }: { items: CartItem[]; onClose: () => void; onCheckout: () => void; onChange: (key: string, delta: number) => void }) {
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return <div className="cartBackdrop" role="dialog" aria-modal="true" aria-label="Shopping cart"><aside className="cartDrawer"><div className="cartDrawerHead"><div><span className="catalogKicker">ALLVIA CART</span><h2>Your selected plans</h2></div><button onClick={onClose} aria-label="Close cart">×</button></div>{items.length ? <><div className="cartItems">{items.map(item => <article className="cartItem" key={item.key}><div><b>{item.planName}</b><small>{item.service} · {item.childService}</small><em>{item.duration}</em></div><div className="cartItemRight"><strong>{formatPrice(item.price * item.quantity)}</strong><div><button onClick={() => onChange(item.key, -1)}>−</button><span>{item.quantity}</span><button onClick={() => onChange(item.key, 1)}>+</button></div></div></article>)}</div><div className="cartTotal"><span>Total payable after confirmation</span><b>{formatPrice(total)}</b></div><button className="cartCheckout" onClick={onCheckout}>Continue to confirm <Icon name="arrow" size={16} /></button><small className="cartNote">Parts, if required, are quoted separately after inspection.</small></> : <div className="cartEmpty"><span><Icon name="cart" size={26} /></span><h3>Your cart is waiting.</h3><p>Select a service plan to start your order.</p><button onClick={onClose}>Explore services <Icon name="arrow" size={15} /></button></div>}</aside></div>;
}

function BookingsDrawer({ bookings, onClose, onExplore }: { bookings: BookingRecord[]; onClose: () => void; onExplore: () => void }) {
  const formatBookingDate = (value: string) => {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  return <div className="cartBackdrop" role="dialog" aria-modal="true" aria-label="Bookings"><aside className="cartDrawer bookingsDrawer"><div className="cartDrawerHead"><div><span className="catalogKicker">ALLVIA BOOKINGS</span><h2>Your bookings</h2></div><button onClick={onClose} aria-label="Close bookings">×</button></div>{bookings.length ? <div className="bookingHistoryList">{bookings.map(booking => <article className="bookingHistoryCard" key={booking.id}><div className="bookingHistoryTop"><span className="bookingHistoryIcon"><Icon name="calendar" size={17} /></span><span><b>{booking.services.join(' · ')}</b><small>{booking.status} · #{booking.id}</small></span><strong>{formatPrice(booking.amount)}</strong></div><div className="bookingHistoryMeta"><span><b>Date &amp; time</b>{formatBookingDate(booking.scheduledDate)} · {booking.timeSlot}</span><span><b>Service address</b>{booking.address}</span></div><div className="bookingHistoryPlans">{booking.plans.length > 2 ? `${booking.plans.slice(0, 2).join(' · ')} +${booking.plans.length - 2} more` : booking.plans.join(' · ')}</div></article>)}</div> : <div className="cartEmpty bookingEmpty"><span><Icon name="calendar" size={26} /></span><h3>No bookings yet</h3><p>Your confirmed services will appear here. Choose a plan to get started.</p><button onClick={onExplore}>Explore services <Icon name="arrow" size={15} /></button></div>}</aside></div>;
}

function CheckoutModal({ items, area, city, onClose, onSuccess }: { items: CartItem[]; area: string; city: string; onClose: () => void; onSuccess: (orderId: string) => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) { setStatus('error'); setMessage('Please enter your full name.'); return; }
    if (!/^\+?[0-9\s-]{10,15}$/.test(phone.trim())) { setStatus('error'); setMessage('Please enter a valid mobile number.'); return; }
    setStatus('saving'); setMessage('');
    try {
      const response = await fetch(`${getApiUrl()}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customerName: name.trim(), phone: phone.trim(), area, city, scheduledAt: scheduledAt || new Date().toISOString(), amount: total, service: items.map(item => item.service).filter((value, index, values) => values.indexOf(value) === index).join(', '), items: orderItemsPayload(items) }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Order could not be confirmed');
      window.localStorage.setItem('myapp-customer', JSON.stringify({ name: name.trim(), phone: phone.trim() }));
      items.forEach(item => trackEvent('booking_success', item.service));
      setStatus('success'); setMessage(`Order ${payload.order?.id || ''} confirmed. Our team will call you shortly.`); onSuccess(payload.order?.id || '');
    } catch (error) { setStatus('error'); setMessage(error instanceof Error ? error.message : 'Order could not be confirmed'); }
  };
  return <div className="bookingBackdrop" role="dialog" aria-modal="true" aria-label="Confirm your order"><section className="bookingModal checkoutModal"><button className="bookingClose" onClick={onClose} aria-label="Close">×</button>{status === 'success' ? <div className="bookingSuccess"><span><Icon name="check" size={24} /></span><small>ORDER CONFIRMED</small><h2>You're all set.</h2><p>{message}</p><button onClick={onClose}>Back to services <Icon name="arrow" size={15} /></button></div> : <><span className="bookingKicker">QUICK LOGIN TO CONFIRM</span><h2>Almost there.</h2><p className="bookingIntro">Enter your name and correct phone number. We will confirm availability at your selected location.</p><div className="checkoutSummary"><span>{items.length} plan{items.length > 1 ? 's' : ''} selected</span><b>{formatPrice(total)}</b></div><form onSubmit={submit}><label>Full name<input value={name} onChange={event => setName(event.target.value)} minLength={2} required placeholder="Enter your name" autoComplete="name" /></label><label>Phone number<input value={phone} onChange={event => setPhone(event.target.value)} required inputMode="tel" pattern="[+]?[0-9 -]{10,15}" placeholder="Correct 10 digit number" autoComplete="tel" /></label><label>Preferred date & time<input value={scheduledAt} onChange={event => setScheduledAt(event.target.value)} type="datetime-local" /></label><div className="checkoutLocation"><Icon name="pin" size={16} /><span>Booking at <b>{area}, {city}</b></span></div>{status === 'error' && <div className="bookingError">{message}</div>}<button className="bookingSubmit" disabled={status === 'saving'}>{status === 'saving' ? 'Confirming order...' : <>Confirm order <Icon name="arrow" size={16} /></>}</button></form><small className="bookingNote">No signup and no payment now. We call you to confirm the service.</small></>}</section></div>;
}

const serviceCardDetails: Record<string, { rating: string; reviews: string; duration: string }> = {
  "Women's salon": { rating: '4.86', reviews: '3.3M', duration: '60 MINS' },
  "Men's salon": { rating: '4.84', reviews: '2.1M', duration: '50 MINS' },
  'Home cleaning': { rating: '4.81', reviews: '10M', duration: '60 MINS' },
  'AC repair': { rating: '4.80', reviews: '1.2M', duration: '45 MINS' },
  Refrigerator: { rating: '4.82', reviews: '780K', duration: '60 MINS' },
  Microwave: { rating: '4.79', reviews: '410K', duration: '45 MINS' },
  'Washing machine': { rating: '4.83', reviews: '920K', duration: '60 MINS' },
  Geyser: { rating: '4.80', reviews: '330K', duration: '60 MINS' },
  'Water purifier': { rating: '4.81', reviews: '520K', duration: '45 MINS' },
  'Kitchen chimney': { rating: '4.78', reviews: '210K', duration: '60 MINS' },
  'Painting & waterproofing': { rating: '4.76', reviews: '145K', duration: '120 MINS' },
  'Hire a driver': { rating: '4.88', reviews: '180K', duration: '60 MINS' },
  'Car pooling': { rating: '4.87', reviews: '94K', duration: '60 MINS' },
};

function TrendingServices({ items = services, hero = defaultContent.hero, onSelect, onViewAll }: { items?: ServiceTuple[]; hero?: SiteContent['hero']; onSelect?: (service: string, price: string) => void; onViewAll?: () => void }) {
  const visibleItems = items.length > 8 ? items.slice(0, 8) : items;
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startScrollLeft: number } | null>(null);
  const dragMovedRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || visibleItems.length < 2) return;
    const timer = window.setInterval(() => {
      if (dragRef.current) return;
      const loopWidth = viewport.scrollWidth / 2;
      if (viewport.scrollLeft >= loopWidth - 8) viewport.scrollTo({ left: 0, behavior: 'auto' });
      else viewport.scrollBy({ left: 246, behavior: 'smooth' });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [visibleItems.length]);
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragRef.current = { startX: event.clientX, startScrollLeft: event.currentTarget.scrollLeft };
    dragMovedRef.current = false;
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const distance = event.clientX - dragRef.current.startX;
    if (Math.abs(distance) > 6) dragMovedRef.current = true;
    event.currentTarget.scrollLeft = dragRef.current.startScrollLeft - distance;
  };
  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const suppressDraggedClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!dragMovedRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    dragMovedRef.current = false;
  };
  return <section className="trendingSection">
    <div className="trendingHeader">
      <div>
        <span className="sectionKicker">{hero.kicker}</span>
        <h2>{hero.title} <i>{hero.emphasis}</i></h2>
        <p>{hero.subtitle}</p>
      </div>
      <div className="trendingBadge"><span className="liveDot" />Live near you <b>12 services</b></div>
    </div>
    <div ref={viewportRef} className={`trendingViewport${isDragging ? ' isDragging' : ''}`} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp} onClickCapture={suppressDraggedClick}>
      <div className="trendingTrack">
        {[...visibleItems, ...visibleItems].map(([title, description, image, price], index) => { const visual = serviceVisual(title, image); const details = serviceCardDetails[title] || { rating: '4.8', reviews: '100K', duration: '60 MINS' }; return <article className="trendCard" key={`${title}-${index}`}>
          <div className={`trendImage ${visual.image.includes('service-sheet-v2') ? 'trendSheetImage' : ''}`} style={{ backgroundImage: `url(${visual.image})`, backgroundPosition: visual.position, backgroundSize: visual.size }}>
            <span>{String((index % items.length) + 1).padStart(2, '0')}</span>
            <button type="button" className="trendAdd" aria-label={`Add ${title}`} onClick={() => { trackEvent('service_click', title); onSelect?.(title, price); }}>Add <Icon name="arrow" size={14} /></button>
          </div>
          <div className="trendInfo">
            <div className="trendInfoCopy"><h3>{title}</h3><p>{description}</p><span className="trendMeta"><b>★ {details.rating}</b> ({details.reviews}) <i>·</i> {details.duration}</span><small>Starts at</small></div>
            <strong>{price.replace(/^From\s*Rs?\s*/i, 'Rs ')}</strong>
          </div>
        </article>; })}
      </div>
    </div>
    <div className="trendingFooter"><span><b>Handpicked for you</b> · Verified experts · Fixed pricing</span><button type="button" onClick={onViewAll}>View all services <Icon name="arrow" size={15} /></button></div>
  </section>;
}

function AllServicesModal({ services: catalog, fallbackItems, onClose, onSelect }: { services: ServiceCatalogItem[]; fallbackItems: ServiceTuple[]; onClose: () => void; onSelect: (service: string, price: string) => void }) {
  const catalogEntries = catalog.filter(item => item.active).map(item => {
    const prices = item.subServices.flatMap(subService => subService.children.flatMap(childService => childService.plans.filter(plan => plan.active).map(plan => plan.price))).filter(price => Number.isFinite(price));
    return { id: item.id, name: item.name, description: item.description, image: item.image, price: prices.length ? `From ${formatPrice(Math.min(...prices))}` : 'View plans' };
  });
  const entries = catalogEntries.length ? catalogEntries : fallbackItems.map(([name, description, image, price], index) => ({ id: `fallback-${index}`, name, description, image, price }));

  return <div className="allServicesBackdrop" role="dialog" aria-modal="true" aria-label="All services" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="allServicesModal">
      <button type="button" className="allServicesClose" onClick={onClose} aria-label="Close services">×</button>
      <div className="allServicesHeader"><div><span className="catalogKicker">ALLVIA SERVICES</span><h2>Everything you need, <i>in one place.</i></h2><p>Choose a service to explore its available plans and transparent pricing.</p></div><span className="allServicesCount">{entries.length} services</span></div>
      <div className="allServicesGrid">{entries.map(entry => { const visual = serviceVisual(entry.name, entry.image); return <button type="button" className="allServiceItem" key={entry.id} onClick={() => { onSelect(entry.name, entry.price); onClose(); }}><span className="allServiceImage" style={{ backgroundImage: `url(${visual.image})`, backgroundPosition: visual.position, backgroundSize: visual.size }} /><span className="allServiceCopy"><b>{entry.name}</b><small>{entry.description}</small><em>{entry.price}</em></span><Icon name="arrow" size={16} /></button>; })}</div>
    </section>
  </div>;
}

function RestoredShowcase({ serviceItems = services, featureItems = featured, onSelect, onViewAll }: { serviceItems?: ServiceTuple[]; featureItems?: FeaturedTuple[]; onSelect?: (service: string, price: string) => void; onViewAll?: () => void }) {
  const [active, setActive] = useState(0);
  const sliderDragStart = useRef<number | null>(null);
  const sliderDragMoved = useRef(false);
  const controlIndexes = featureItems.length <= 5 ? featureItems.map((_, index) => index) : Array.from(new Set([0, Math.max(1, active - 1), active, Math.min(featureItems.length - 2, active + 1), featureItems.length - 1]));
  useEffect(() => {
    const images = Array.from(new Set(featureItems.map(item => optimizedImageSource(item[4])))).map(source => {
      const image = new Image();
      image.decoding = 'async';
      image.src = source;
      return image;
    });
    return () => images.forEach(image => { image.onload = null; image.onerror = null; });
  }, [featureItems]);
  useEffect(() => {
    const timer = setInterval(() => setActive(value => (value + 1) % featureItems.length), 5000);
    return () => clearInterval(timer);
  }, [featureItems.length]);
  const handleSliderPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    sliderDragStart.current = event.clientX;
    sliderDragMoved.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const handleSliderPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (sliderDragStart.current === null) return;
    if (Math.abs(event.clientX - sliderDragStart.current) > 8) sliderDragMoved.current = true;
  };
  const handleSliderPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (sliderDragStart.current === null) return;
    const distance = event.clientX - sliderDragStart.current;
    sliderDragStart.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (Math.abs(distance) < 45) return;
    setActive(value => (value + (distance < 0 ? 1 : featureItems.length - 1)) % featureItems.length);
  };
  const suppressSliderClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!sliderDragMoved.current) return;
    event.preventDefault();
    event.stopPropagation();
    sliderDragMoved.current = false;
  };
  const slide = featureItems[active % featureItems.length];
  const firstServices = serviceItems.slice(0, 8);
  const showcaseItems = [...firstServices, ...serviceItems.filter(([title]) => title.toLowerCase() === 'car pooling' && !firstServices.some(([firstTitle]) => firstTitle.toLowerCase() === 'car pooling'))];

  return <section className="showcase">
    <aside className="showcaseMenu">
      <div className="showcaseHeading"><div><span>ALLVIA SERVICES</span><h2>Explore <i>services</i></h2><p>Trusted care for your everyday needs</p></div><small>Near you</small></div>
      <div className="menuList">{showcaseItems.map(([title, , image, price], index) => { const visual = serviceVisual(title, image); return <button key={title} onClick={() => { trackEvent('service_click', title); onSelect?.(title, price); }}><span className="menuImage" style={{ backgroundImage: `url(${visual.image})`, backgroundPosition: visual.position, backgroundSize: visual.size }} /><span><b>{title}</b><small>{index < 2 ? 'At home' : price}</small></span><em>›</em></button>; })}</div>
      <button type="button" className="showAll" onClick={onViewAll}>View all services <Icon name="arrow" size={15} /></button>
    </aside>
    <div className="rightShowcase">
      <div className={`serviceSlider slide${active}`} onPointerDown={handleSliderPointerDown} onPointerMove={handleSliderPointerMove} onPointerUp={handleSliderPointerUp} onPointerCancel={handleSliderPointerUp} onClickCapture={suppressSliderClick}>
        <img
          className="serviceSliderImage"
          key={slide[5] || slide[0]}
          src={optimizedImageSource(slide[4])}
          alt=""
          style={{ objectPosition: (slide[5] || slide[0]).toLowerCase().includes('car pooling') ? 'center 26%' : 'center' }}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          sizes="(max-width: 900px) 100vw, 52vw"
        />
        <div className="serviceSliderOverlay" aria-hidden="true" />
        <div className="sliderCopy"><span className="sliderCount">{String(active + 1).padStart(2, '0')} / {String(featureItems.length).padStart(2, '0')}</span><small>{slide[0]}</small><h2>{slide[1]}</h2><p>{slide[2]}</p><button onClick={() => { const serviceName = slide[5] || slide[0]; trackEvent('booking_started', serviceName); onSelect?.(serviceName, 'Price after confirmation'); }}>{slide[3]} <Icon name="arrow" size={16} /></button></div>
        <div className="sliderControls"><button type="button" aria-label="Previous featured service" title="Previous featured service" onClick={() => setActive((active + featureItems.length - 1) % featureItems.length)}>‹</button>{controlIndexes.map(index => <button type="button" aria-label={`Show featured service ${index + 1}`} aria-current={index === active ? 'true' : undefined} className={index === active ? 'active' : ''} onClick={() => setActive(index)} key={index} />)}<button type="button" aria-label="Next featured service" title="Next featured service" onClick={() => setActive((active + 1) % featureItems.length)}>›</button></div>
      </div>
      <div className="miniPromises"><h2><span><Icon name="check" size={21} /></span>Care you can count on</h2><div><Icon name="check" size={17} />Trained & experienced professionals</div><div><Icon name="check" size={17} />Vetted & background-verified</div><div><Icon name="check" size={17} />Transparent & fixed pricing</div></div>
    </div>
  </section>;
}

function DriverPlansSection({ service, onBook }: { service: ServiceCatalogItem; onBook: (offer: DriverPlanOffer) => void }) {
  const offers: DriverPlanOffer[] = service.subServices.filter(subService => subService.active).flatMap(subService => subService.children.filter(childService => childService.active).flatMap(childService => childService.plans.filter(plan => plan.active).map(plan => ({ service, subService, childService, plan }))));
  if (!offers.length) return null;
  return <section className="driverPlansSection"><div className="driverPlansHeader"><div><span className="sectionKicker">DRIVER ON DEMAND</span><h2>Choose your <i>drive time.</i></h2><p>Verified drivers for city travel, full-day duties and longer journeys.</p></div><span className="driverPlansBadge"><span />Live plans · transparent pricing</span></div><div className="driverPlansGrid">{offers.map((offer, index) => <article className={`driverPlanCard ${index === 1 ? 'popular' : ''}`} key={`${offer.childService.id}-${offer.plan.id}`}><div className="driverPlanTop"><span className="driverPlanIcon"><Icon name="driver" size={20} /></span><small>{index === 1 ? 'MOST BOOKED' : offer.plan.duration}</small></div><h3>{offer.plan.name}</h3><p>{offer.plan.description}</p><div className="driverPlanIncludes">{offer.plan.includes.slice(0, 2).map(item => <span key={item}><Icon name="check" size={12} />{item}</span>)}</div><div className="driverPlanBottom"><div><small>Starting at</small><strong>{formatPrice(offer.plan.price)}</strong></div><button onClick={() => onBook(offer)}>Book now <Icon name="arrow" size={14} /></button></div></article>)}</div></section>;
}

function CarPoolingSection({ service, onBook }: { service: ServiceCatalogItem; onBook: (offer: DriverPlanOffer) => void }) {
  const offers: DriverPlanOffer[] = service.subServices.filter(subService => subService.active).flatMap(subService => subService.children.filter(childService => childService.active).flatMap(childService => childService.plans.filter(plan => plan.active).map(plan => ({ service, subService, childService, plan }))));
  if (!offers.length) return null;
  return <section className="carPoolingSection">
    <article className="carPoolingHero">
      <div className="carPoolingHeroCopy"><span className="sectionKicker light">CAR POOLING · JAIPUR</span><h2>Share the ride.<br /><i>Split the journey.</i></h2><p>Verified shared rides for daily commutes and intercity travel. Choose a plan and reserve your seat before you travel.</p><div className="carPoolingRouteStrip"><span><Icon name="pin" size={15} /> Jaipur</span><b>↔</b><span>Nearby routes</span><small>Verified route matching</small></div><button onClick={() => onBook(offers[0])}>Explore ride plans <Icon name="arrow" size={15} /></button></div>
      <div className="carPoolingHeroBadge"><Icon name="driver" size={26} /><span>SHARED RIDES</span><b>{String(offers.length).padStart(2, '0')}</b><small>plans ready to book</small></div>
    </article>
    <div className="carPoolingPlans"><div className="washingMachinePlansHeader"><div><span className="sectionKicker">CAR POOLING PLANS</span><h2>Travel together, <i>pay smarter.</i></h2><p>City, intercity and recurring commute options with clear pricing.</p></div><span className="driverPlansBadge"><span />Verified drivers · transparent fares</span></div><div className="driverPlansGrid carPoolingPlansGrid">{offers.map((offer, index) => <article className={`driverPlanCard carPoolPlanCard ${index === 0 ? 'popular' : ''}`} key={`${offer.childService.id}-${offer.plan.id}`}><div className="driverPlanTop"><span className="driverPlanIcon"><Icon name="driver" size={20} /></span><small>{index === 0 ? 'MOST BOOKED' : offer.plan.duration}</small></div><h3>{offer.plan.name}</h3><p>{offer.plan.description}</p><div className="driverPlanIncludes">{offer.plan.includes.slice(0, 2).map(item => <span key={item}><Icon name="check" size={12} />{item}</span>)}</div><div className="driverPlanBottom"><div><small>Starting at</small><strong>{formatPrice(offer.plan.price)}</strong></div><button onClick={() => onBook(offer)}>Book now <Icon name="arrow" size={14} /></button></div></article>)}</div></div>
  </section>;
}

function WashingMachinePlansSection({ service, onBook, showHero = true }: { service: ServiceCatalogItem; onBook: (offer: DriverPlanOffer) => void; showHero?: boolean }) {
  const offers: DriverPlanOffer[] = service.subServices.filter(subService => subService.active).flatMap(subService => subService.children.filter(childService => childService.active).flatMap(childService => childService.plans.filter(plan => plan.active).map(plan => ({ service, subService, childService, plan }))));
  if (!offers.length) return null;
  return <section className="washingMachineSection">
    {showHero && <article className="washingMachineHero">
      <div className="washingMachineHeroCopy"><span className="sectionKicker light">APPLIANCE CARE</span><h2>Washing care,<br /><i>handled.</i></h2><p>Get your washing machine serviced, repaired or installed by a verified professional at home.</p><button onClick={() => onBook(offers[0])}>Book washing machine care <Icon name="arrow" size={15} /></button></div>
      <div className="washingMachineHeroBadge"><span>WASHING MACHINE CARE</span><b>{String(offers.length).padStart(2, '0')}</b><small>live plans available</small></div>
    </article>}
    <div className="washingMachinePlans"><div className="washingMachinePlansHeader"><div><span className="sectionKicker">WASHING MACHINE PLANS</span><h2>Choose the right <i>care plan.</i></h2><p>Transparent pricing for repair, cleaning and installation.</p></div><span className="driverPlansBadge"><span />Verified experts · fixed pricing</span></div><div className="driverPlansGrid washingPlansGrid">{offers.map((offer, index) => <article className={`driverPlanCard washingPlanCard ${index === 0 ? 'popular' : ''}`} key={`${offer.childService.id}-${offer.plan.id}`}><div className="driverPlanTop"><span className="driverPlanIcon"><Icon name="appliance" size={20} /></span><small>{index === 0 ? 'MOST BOOKED' : offer.plan.duration}</small></div><h3>{offer.plan.name}</h3><p>{offer.plan.description}</p><div className="driverPlanIncludes">{offer.plan.includes.slice(0, 2).map(item => <span key={item}><Icon name="check" size={12} />{item}</span>)}</div><div className="driverPlanBottom"><div><small>Starting at</small><strong>{formatPrice(offer.plan.price)}</strong></div><button onClick={() => onBook(offer)}>Book now <Icon name="arrow" size={14} /></button></div></article>)}</div></div>
  </section>;
}

function AcPlansSection({ service, onBook }: { service: ServiceCatalogItem; onBook: (offer: DriverPlanOffer) => void }) {
  const offers: DriverPlanOffer[] = service.subServices.filter(subService => subService.active).flatMap(subService => subService.children.filter(childService => childService.active).flatMap(childService => childService.plans.filter(plan => plan.active).map(plan => ({ service, subService, childService, plan }))));
  if (!offers.length) return null;
  return <section className="washingMachineSection acServiceSection">
    <article className="washingMachineHero acServiceHero" style={{ backgroundImage: "linear-gradient(90deg, #111214f5 0%, #111214df 34%, #11121488 59%, #1112141a 100%), url('/services/optimized/ac-care-hero.webp')" }}>
      <div className="washingMachineHeroCopy"><span className="sectionKicker light">APPLIANCE CARE</span><h2>AC care,<br /><i>handled.</i></h2><p>Get your air conditioner serviced, repaired or installed by a verified professional at home.</p><button onClick={() => onBook(offers[0])}>Book AC care <Icon name="arrow" size={15} /></button></div>
      <div className="washingMachineHeroBadge"><span>AC REPAIR CARE</span><b>{String(offers.length).padStart(2, '0')}</b><small>live plans available</small></div>
    </article>
    <div className="washingMachinePlans"><div className="washingMachinePlansHeader"><div><span className="sectionKicker">AC REPAIR PLANS</span><h2>Choose the right <i>cooling plan.</i></h2><p>Transparent pricing for AC service, repair and installation.</p></div><span className="driverPlansBadge"><span />Verified experts · fixed pricing</span></div><div className="driverPlansGrid washingPlansGrid">{offers.map((offer, index) => <article className={`driverPlanCard washingPlanCard ${index === 0 ? 'popular' : ''}`} key={`${offer.childService.id}-${offer.plan.id}`}><div className="driverPlanTop"><span className="driverPlanIcon"><Icon name="appliance" size={20} /></span><small>{index === 0 ? 'MOST BOOKED' : offer.plan.duration}</small></div><h3>{offer.plan.name}</h3><p>{offer.plan.description}</p><div className="driverPlanIncludes">{offer.plan.includes.slice(0, 2).map(item => <span key={item}><Icon name="check" size={12} />{item}</span>)}</div><div className="driverPlanBottom"><div><small>Starting at</small><strong>{formatPrice(offer.plan.price)}</strong></div><button onClick={() => onBook(offer)}>Book now <Icon name="arrow" size={14} /></button></div></article>)}</div></div>
  </section>;
}

export default function Page() {
  const [showLocation, setShowLocation] = useState(true);
  const [locating, setLocating] = useState(false);
  const [city, setCity] = useState('Your city');
  const [locationState, setLocationState] = useState('Rajasthan');
  const [locationPincode, setLocationPincode] = useState('');
  const [locationCountry, setLocationCountry] = useState('India');
  const [area, setArea] = useState('Choose your location');
  const [locationCandidate, setLocationCandidate] = useState<ResolvedLocation | null>(null);
  const initialLocationStarted = useRef(false);
  const [query, setQuery] = useState('');
  const [deliveryEta, setDeliveryEta] = useState('50 mins');
  const [content, setContent] = useState<SiteContent>(defaultContent);
  const [serviceCatalog, setServiceCatalog] = useState<ServiceCatalogItem[]>([]);
  const [contentLoading, setContentLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [selectedService, setSelectedService] = useState<ServiceCatalogItem | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [bookingHistory, setBookingHistory] = useState<BookingRecord[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [bookingsOpen, setBookingsOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutItems, setCheckoutItems] = useState<CartItem[]>([]);
  const [allServicesOpen, setAllServicesOpen] = useState(false);
  const [serviceArea, setServiceArea] = useState<ServiceAreaConfig>(DEFAULT_SERVICE_AREA);
  const homeScrollGuardAdded = useRef(false);

  useEffect(() => {
    try {
      const savedCart = JSON.parse(localStorage.getItem('myapp_cart') || '[]');
      if (Array.isArray(savedCart)) setCart(savedCart as CartItem[]);
    } catch {
      localStorage.removeItem('myapp_cart');
    }

    try {
      const savedBookings = JSON.parse(localStorage.getItem('allvia_bookings') || '[]');
      if (Array.isArray(savedBookings)) setBookingHistory(savedBookings as BookingRecord[]);
    } catch {
      localStorage.removeItem('allvia_bookings');
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('openCart') === '1') {
      if (params.get('from') === 'landing') setShowLocation(false);
      setCartOpen(true);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (homeScrollGuardAdded.current || window.location.pathname !== '/' || window.location.search) return;
    const handleScroll = () => {
      if (homeScrollGuardAdded.current || window.scrollY <= 8) return;
      homeScrollGuardAdded.current = true;
      const currentState = window.history.state && typeof window.history.state === 'object'
        ? window.history.state
        : {};
      window.history.pushState({ ...currentState, allviaHomeScrollGuard: true }, '', window.location.href);
    };

    const handleHomeBack = () => {
      if (!homeScrollGuardAdded.current) return;
      homeScrollGuardAdded.current = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('popstate', handleHomeBack);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('popstate', handleHomeBack);
    };
  }, []);

  const activeServices: ServiceTuple[] = useMemo(() => content.services.filter(item => item.active).map(item => [item.name, item.description, item.image, item.price]), [content.services]);
  const catalogSliderServices = useMemo(() => catalogServiceRows(serviceCatalog), [serviceCatalog]);
  const sliderServices = useMemo(() => catalogSliderServices.length ? catalogSliderServices : (activeServices.length ? activeServices : services), [catalogSliderServices, activeServices]);
  const sliderServiceNames = useMemo(() => new Set(['washing machine', 'ac repair', 'geyser', 'hire a driver', 'car pooling']), []);
  const serviceSlides = useMemo(() => serviceFeatureSlides(sliderServices.filter(([name]) => sliderServiceNames.has(name.toLowerCase()))), [sliderServices, sliderServiceNames]);
  const activeFeatured: FeaturedTuple[] = useMemo(() => serviceSlides.length ? serviceSlides : serviceFeatureSlides(services.filter(([name]) => sliderServiceNames.has(name.toLowerCase()))), [serviceSlides, sliderServiceNames]);
  const driverService = serviceCatalog.find(item => item.name.toLowerCase() === 'hire a driver' && item.active);
  const carPoolingService = serviceCatalog.find(item => item.name.toLowerCase() === 'car pooling' && item.active);
  const washingMachineService = serviceCatalog.find(item => item.name.toLowerCase() === 'washing machine' && item.active);
  const acService = serviceCatalog.find(item => item.name.toLowerCase() === 'ac repair' && item.active);
  const pageDataLoading = contentLoading || catalogLoading;
  const searchTerm = query.trim().toLowerCase();
  const searchResults: ServicePlanSearchResult[] = useMemo(() => searchTerm ? serviceCatalog.flatMap(service => service.active ? service.subServices.filter(subService => subService.active).flatMap(subService => subService.children.filter(childService => childService.active).flatMap(childService => childService.plans.filter(plan => plan.active).map(plan => ({ service, subService, childService, plan })))) : []).filter(result => [result.service.name, result.service.category, result.service.description, result.subService.name, result.childService.name, result.childService.description, result.plan.name, result.plan.description, result.plan.includes.join(' ')].join(' ').toLowerCase().includes(searchTerm)).slice(0, 8) : [], [searchTerm, serviceCatalog]);
  const openBooking = (service: string, price: string) => {
    trackEvent('booking_started', service);
    const match = serviceCatalog.find(item => item.name.toLowerCase() === service.toLowerCase());
    if (match) { setSelectedService(match); return; }
    const contentService = content.services.find(item => item.name.toLowerCase() === service.toLowerCase());
    const amount = Number(price.replace(/[^0-9]/g, '')) || 0;
    setSelectedService({ id: service.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: service, category: contentService?.category || 'Services', description: contentService?.description || 'Choose a verified service plan.', image: contentService?.image || '', active: true, subServices: [{ id: 'quick-plan', name: 'Available plans', description: 'Transparent pricing', active: true, children: [{ id: 'quick-option', name: service, description: 'Professional service at home.', active: true, plans: [{ id: 'quick-plan', name: 'Standard visit', price: amount, duration: 'As scheduled', description: 'A verified professional will confirm the scope before work.', includes: ['Professional visit', 'Transparent quote'], active: true }] }] }] });
  };
  const openSearchPlan = (result: ServicePlanSearchResult) => { trackEvent('service_click', result.service.name); setQuery(''); setSelectedService(result.service); };
  const addToCart = (item: CartItem) => {
    setCart(current => {
      const next = current.find(value => value.key === item.key)
        ? current.map(value => value.key === item.key ? { ...value, quantity: value.quantity + 1 } : value)
        : [...current, item];
      localStorage.setItem('myapp_cart', JSON.stringify(next));
      return next;
    });
    setSelectedService(null);
    setCartOpen(true);
  };
  const bookDriverPlan = (offer: DriverPlanOffer) => { trackEvent('booking_started', offer.service.name); addToCart({ key: `${offer.service.id}-${offer.subService.id}-${offer.childService.id}-${offer.plan.id}`, serviceId: offer.service.id, service: offer.service.name, subService: offer.subService.name, subServiceId: offer.subService.id, childService: offer.childService.name, childServiceId: offer.childService.id, planId: offer.plan.id, planName: offer.plan.name, price: offer.plan.price, duration: offer.plan.duration, quantity: 1 }); };
  const changeCart = (key: string, delta: number) => setCart(current => {
    const next = current.flatMap(item => item.key === key ? (item.quantity + delta > 0 ? [{ ...item, quantity: item.quantity + delta }] : []) : [item]);
    localStorage.setItem('myapp_cart', JSON.stringify(next));
    return next;
  });
  const openCheckout = () => { if (!cart.length) return; setCheckoutItems(cart); setCartOpen(false); setCheckoutOpen(true); };
  const saveBooking = (booking: BookingRecord) => {
    setBookingHistory(current => {
      const next = [booking, ...current.filter(item => item.id !== booking.id)].slice(0, 20);
      localStorage.setItem('allvia_bookings', JSON.stringify(next));
      return next;
    });
    setCart([]);
    localStorage.removeItem('myapp_cart');
  };
  const openAllServices = () => { trackEvent('view_all_services'); setAllServicesOpen(true); };

  const openManualLocation = () => {
    setShowLocation(false);
    window.setTimeout(() => window.dispatchEvent(new Event('myapp-open-location-picker')), 0);
  };

  const confirmLocation = () => {
    if (!locationCandidate) return;
    localStorage.setItem('myapp_location', JSON.stringify(locationCandidate));
    setShowLocation(false);
  };

  const applyDetectedLocation = (place: ResolvedLocation, autoAdvance = false) => {
    setArea(place.area);
    setCity(place.city);
    setLocationState(place.state);
    setLocationPincode(place.pincode || '');
    setLocationCountry(place.country || 'India');
    setLocationCandidate(place);
    if (autoAdvance) {
      localStorage.setItem('myapp_location', JSON.stringify(place));
      setShowLocation(false);
    }
  };

  const locate = async () => {
    setLocating(true);
    setLocationCandidate(null);
    const openManualAfterFailure = () => {
      setArea('Location unavailable');
      setCity('Select your city');
      setLocationState('Search your area manually');
      setLocationPincode('');
      setLocationCountry('India');
      setLocating(false);
      openManualLocation();
    };

    if (!navigator.geolocation) {
      openManualAfterFailure();
      return;
    }

    // A previously denied permission is known immediately. Do not leave the user
    // on a loading screen waiting for getCurrentPosition's timeout.
    try {
      if (navigator.permissions?.query) {
        const permission = await navigator.permissions.query({ name: 'geolocation' });
        if (permission.state === 'denied') {
          openManualAfterFailure();
          return;
        }
      }
    } catch {
      // Older browsers may not expose the Permissions API; geolocation below is
      // still the source of truth.
    }

    navigator.geolocation.getCurrentPosition(async position => {
      const { latitude, longitude } = position.coords;
      let reverseGeocodeTimer: number | undefined;
      try {
        // Reverse geocoding must return a real area and city before we accept
        // the position as the selected service location.
        const place = await new Promise<ResolvedLocation>((resolve, reject) => {
          reverseGeocodeTimer = window.setTimeout(() => reject(new Error('Reverse geocoding timed out')), 10000);
          reverseGeocode(latitude, longitude).then(resolve, reject);
        });
        if (!place.area || !place.city || /^(your city|india|current coordinates)$/i.test(place.city.trim())) {
          throw new Error('Location details were incomplete');
        }
        applyDetectedLocation(place, true);
      } catch {
        // Never present raw coordinates as a user's address. Let them choose a
        // verified area manually when reverse geocoding is unavailable.
        openManualAfterFailure();
      } finally {
        if (reverseGeocodeTimer) window.clearTimeout(reverseGeocodeTimer);
        setLocating(false);
      }
    }, openManualAfterFailure, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  };

  useEffect(() => {
    if (initialLocationStarted.current) return;
    initialLocationStarted.current = true;
    const saved = localStorage.getItem('myapp_location');
    if (saved) {
      try {
        const place = JSON.parse(saved) as Partial<ResolvedLocation>;
        if (place.area && place.city) {
          setArea(place.area);
          setCity(place.city);
          setLocationState(place.state || 'Rajasthan');
          setLocationPincode(place.pincode || '');
          setLocationCountry(place.country || 'India');
          setLocating(false);
          setShowLocation(false);
          return;
        }
      } catch {
        localStorage.removeItem('myapp_location');
      }
    }
    // Start location detection automatically on the first visit. If permission
    // is denied, locate() switches to the manual picker immediately.
    const timer = window.setTimeout(() => { void locate(); }, 100);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    const syncLocation = (event: Event) => {
      const place = (event as CustomEvent<{ area?: string; city?: string; state?: string; pincode?: string; country?: string; lat?: number; lon?: number }>).detail;
      if (!place) return;
      setArea(place.area || 'Current location');
      setCity(place.city || 'Your city');
      setLocationState(place.state || 'Rajasthan');
      setLocationPincode(place.pincode || '');
      setLocationCountry(place.country || 'India');
      setLocating(false);
      setLocationCandidate(place.area && place.city ? { area: place.area, city: place.city, state: place.state || 'Rajasthan', pincode: place.pincode, country: place.country || 'India', label: formatLocationLabel({ area: place.area, city: place.city, state: place.state || 'Rajasthan', pincode: place.pincode, country: place.country || 'India' }), lat: place.lat, lon: place.lon } : null);
      setShowLocation(false);
    };
    window.addEventListener('myapp-location-change', syncLocation);
    return () => window.removeEventListener('myapp-location-change', syncLocation);
  }, []);
  useEffect(() => { trackEvent('page_view'); }, []);
  useEffect(() => {
    const etaOptions = ['50 mins', '1 hr 10 mins', '1 hr 30 mins', '1 hr 45 mins'];
    const refreshEta = () => setDeliveryEta(etaOptions[Math.floor(Math.random() * etaOptions.length)]);
    refreshEta();
    const timer = window.setInterval(refreshEta, 60000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (showLocation) return;
    let cancelled = false;
    const loadHomeData = async () => {
      const responses = await Promise.allSettled([
        fetch(`${getApiUrl()}/api/service-area`, { cache: 'no-store' }),
        fetch(`${getApiUrl()}/api/service-catalog`),
        fetch(`${getApiUrl()}/api/content/home`),
      ]);
      if (cancelled) return;
      const readJson = async <T,>(result: PromiseSettledResult<Response>) => {
        if (result.status !== 'fulfilled' || !result.value.ok) return null;
        try { return await result.value.json() as T; } catch { return null; }
      };
      const areaPayload = await readJson<{ serviceArea?: ServiceAreaConfig }>(responses[0]);
      const catalogPayload = await readJson<{ services?: ServiceCatalogItem[] }>(responses[1]);
      const contentPayload = await readJson<{ content?: SiteContent }>(responses[2]);
      if (areaPayload?.serviceArea?.pinCodes?.length) setServiceArea(areaPayload.serviceArea);
      if (Array.isArray(catalogPayload?.services)) setServiceCatalog(catalogPayload.services);
      if (contentPayload?.content) setContent(contentPayload.content);
      setCatalogLoading(false);
      setContentLoading(false);
    };
    void loadHomeData();
    return () => { cancelled = true; };
  }, [showLocation]);

  const currentLocationLabel = locating ? 'Finding services near you...' : formatLocationLabel({ area, city, state: locationState, country: locationCountry });
  const locationIsUnavailable = Boolean(!locating && locationPincode && !isJaipurServiceLocation({ state: locationState, city, pincode: locationPincode }, serviceArea));
  return <>
    <AppOverlays />
    <LocationExperience visible={showLocation} locating={locating} detected={Boolean(locationCandidate)} state={locationState} city={city} area={area} pincode={locationPincode} country={locationCountry} onConfirm={confirmLocation} onUseCurrent={locate} onManual={openManualLocation} />
    {!showLocation && <main id="home" className="premiumApp">
      {pageDataLoading ? <PremiumPageSkeleton compact /> : <>
      <header className="premiumHeader"><Link href="/" className="premiumBrand" aria-label="Allvia home" onClick={event => { if (window.location.pathname === '/') { event.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); } }}><b>A</b><span>{content.brand.split(' ')[0]}<span>{content.brand.split(' ').slice(1).join(' ')}</span></span></Link><button type="button" className="addressButton" onClick={locate} aria-label="Choose service location"><Icon name="pin" size={17} />{!locationIsUnavailable && <span><small>In {deliveryEta}</small><strong>{currentLocationLabel}</strong></span>}{locationIsUnavailable && <span><strong>{currentLocationLabel}</strong></span>}<i>⌄</i></button><div className="premiumSearch"><Icon name="search" size={19} /><input value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') setQuery(''); }} placeholder="Search services, repairs, beauty..." aria-label="Search service plans" aria-autocomplete="list" aria-expanded={Boolean(query.trim())} aria-controls={query.trim() ? 'service-search-results' : undefined} />{query.trim() && <div className="searchResults" id="service-search-results" role="listbox">{searchResults.length ? searchResults.map(result => <button type="button" role="option" aria-selected="false" className="searchResult" key={`${result.service.id}-${result.subService.id}-${result.childService.id}-${result.plan.id}`} onClick={() => openSearchPlan(result)}><span className="searchResultIcon"><Icon name="search" size={15} /></span><span><b>{result.plan.name}</b><small>{result.service.name} · {result.childService.name}</small></span><strong>{formatPrice(result.plan.price)}</strong></button>) : <div className="searchResultEmpty">{serviceCatalog.length ? <>No matching service plans.<small>Try washing machine, AC repair or salon.</small></> : 'Loading service plans...'}</div>}</div>}</div><button type="button" className="cartButton" onClick={() => setCartOpen(true)} aria-label="Open cart"><Icon name="cart" size={19} />{cart.length > 0 && <b>{cart.reduce((sum, item) => sum + item.quantity, 0)}</b>}</button></header>
      <RestoredShowcase serviceItems={activeServices.length ? activeServices : services} featureItems={activeFeatured.length ? activeFeatured : featured} onSelect={openBooking} onViewAll={openAllServices} />
      <TrendingServices items={activeServices.length ? activeServices : services} hero={content.hero} onSelect={openBooking} onViewAll={openAllServices} />
      <section className="belowGrid"><article className="driverPanel"><div><div className="sectionKicker light">YOUR TIME MATTERS</div><h2>Go further.<br /><i>Drive less.</i></h2><p>Hire a verified professional driver by the hour, day or trip.</p><button onClick={() => openBooking('Hire a driver', 'From Rs 699')}>Hire a driver <Icon name="arrow" size={15} /></button></div><div className="driverVisual"><span>DRIVER ON DEMAND</span><b>08</b></div></article><article className="trustPanel"><div className="sectionKicker">WHY ALLVIA</div><h2>Good work.<br /><i>Guaranteed.</i></h2><div className="trustItem"><Icon name="check" size={19} /><span><b>Verified professionals</b><small>Background checked and trained</small></span></div><div className="trustItem"><Icon name="check" size={19} /><span><b>Transparent pricing</b><small>Know what you pay before you book</small></span></div></article></section>
       {driverService && <DriverPlansSection service={driverService} onBook={bookDriverPlan} />}
       {carPoolingService && <CarPoolingSection service={carPoolingService} onBook={offer => setSelectedService(offer.service)} />}
       {acService && <AcPlansSection service={acService} onBook={bookDriverPlan} />}
        {washingMachineService && <WashingMachinePlansSection service={washingMachineService} onBook={bookDriverPlan} showHero={false} />}
      <footer className="siteFooter"><div className="footerTop"><div className="footerBrandBlock"><div className="premiumBrand"><b>A</b><span>Allvia</span></div><p>Thoughtful services for real life. Trusted professionals, transparent pricing and care that comes to your doorstep.</p><div className="footerLocation"><Icon name="pin" size={15} /><span>Serving your neighbourhood<br /><b>{area}, {city}</b></span></div><a className="footerSupportLink" href="mailto:careallvia@gmail.com">Need help? <b>careallvia@gmail.com</b></a><a className="footerSupportLink" href="tel:+919376618102">Call for help or enquiry: <b>9376618102</b></a></div><div className="footerColumn"><h3>Explore</h3><a href="#services">All services</a><a href="#services">Home cleaning</a><a href="#services">Salon at home</a><a href="#services">Appliance repair</a><a href="#services">Hire a driver</a></div><div className="footerColumn"><h3>Allvia</h3><a href="#about">About us</a><a href="#care">How it works</a><a href="#care">Our professionals</a><a href="mailto:careallvia@gmail.com">Help &amp; support</a><a href="#care">Careers</a></div><div className="footerNewsletter"><span className="footerKicker">STAY IN THE LOOP</span><h3>Good care, delivered.</h3><p>Get useful home-care tips, fresh offers and service updates in your inbox.</p><div className="footerSubscribe"><input type="email" placeholder="Your email address" aria-label="Your email address" /><button>Join</button></div><small>By subscribing, you agree to our updates.</small></div></div><div className="footerBottom"><span>© 2026 Allvia. All rights reserved.</span><div><a href="/privacy">Privacy</a><a href="#terms">Terms</a><a href="#safety">Safety</a><span className="footerMade">Made for everyday life</span></div></div></footer>
     </>}
     </main>}
    {!showLocation && !pageDataLoading && <MobileBottomNav cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)} onOpenCart={() => setCartOpen(true)} onOpenBookings={() => setBookingsOpen(true)} />}
    {allServicesOpen && <AllServicesModal services={serviceCatalog} fallbackItems={activeServices.length ? activeServices : services} onClose={() => setAllServicesOpen(false)} onSelect={openBooking} />}
    {selectedService && <ServiceDetailsModalV2 service={selectedService} onClose={() => setSelectedService(null)} onAdd={addToCart} />}
    {cartOpen && <CartDrawer items={cart} onClose={() => setCartOpen(false)} onCheckout={openCheckout} onChange={changeCart} />}
    {bookingsOpen && <BookingsDrawer bookings={bookingHistory} onClose={() => setBookingsOpen(false)} onExplore={() => { setBookingsOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
    {checkoutOpen && <TimeSlotCheckoutModal items={checkoutItems} area={area} city={city} locationState={locationState} locationPincode={locationPincode} serviceArea={serviceArea} onClose={() => { setCheckoutOpen(false); setCheckoutItems([]); }} onSuccess={saveBooking} />}
  </>;
}
