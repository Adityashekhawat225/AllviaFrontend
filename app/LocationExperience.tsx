'use client';

type Props = {
  visible: boolean;
  locating: boolean;
  detected: boolean;
  state: string;
  city: string;
  area: string;
  pincode?: string;
  country: string;
  onConfirm: () => void;
  onUseCurrent: () => void;
  onManual: () => void;
};

export default function LocationExperience({ visible, locating, detected, state, city, area, pincode, country, onConfirm, onUseCurrent, onManual }: Props) {
  if (!visible) return null;

  const copyClass = locating ? 'locationCopyDetecting' : detected ? 'locationCopyDetected' : 'locationCopyStart';

  return <div className="locationExperience" role="dialog" aria-modal="true" aria-labelledby="location-experience-title">
    <div className="locationExperienceNoise" aria-hidden="true" />
    <section className="locationExperienceCard">
 <div className="locationExperienceTop"><span>ALLVIA</span><span>SECURE LOCATION</span></div>
      <div className="locationExperienceVisual" aria-hidden="true">
        <div className="locationExperienceMap"><span /><span /><span /></div>
        <div className={`locationExperiencePinHalo ${locating ? 'isLocating' : ''}`} />
        <div className={`locationExperiencePinDrop ${locating ? 'isLocating' : ''}`}>
          <div className="locationExperiencePin">
            <span className="locationExperiencePinShape" />
            <span className="locationExperiencePinHole" />
          </div>
        </div>
      </div>
      <div className={`locationExperienceCopy ${copyClass}`} aria-live="polite">
        <small>YOUR LOCATION</small>
        {locating ? <>
          <h1 id="location-experience-title">Finding services<br /><em>near you...</em></h1>
          <p>Checking nearby professionals and service availability.</p>
          <div className="locationLoading" aria-hidden="true">{[0, 1, 2].map(index => <i key={index} />)}</div>
        </> : detected ? <>
          <h1 id="location-experience-title">{area}<br /><em>{city}</em></h1>
          <p>{state}{pincode ? ` ${pincode}` : ''} · {country} · Exact location detected</p>
          <div className="locationExperienceFullLabel">{[area, city, [state, pincode].filter(Boolean).join(' '), country].filter(Boolean).join(' - ')}</div>
        </> : <>
          <h1 id="location-experience-title">Services made<br /><em>closer to you.</em></h1>
          <p>Use your current location or search an area to see nearby services.</p>
          <div className="locationLoading" aria-hidden="true">{[0, 1, 2].map(index => <i key={index} />)}</div>
        </>}
      </div>
      <div className="locationExperienceActions">
        {detected && !locating ? <button type="button" className="locationConfirmButton" onClick={onConfirm}>Confirm this location <b>→</b></button> : <button type="button" className="locationCurrentButton" onClick={onUseCurrent} disabled={locating}><span />{locating ? 'Detecting your location' : 'Use my current location'}</button>}
        <button type="button" className="locationManualButton" onClick={onManual}>Search location manually <b>←</b></button>
      </div>
    </section>
  </div>;
}
