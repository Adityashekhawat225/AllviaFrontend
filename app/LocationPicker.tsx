'use client';

import {useEffect, useRef, useState} from 'react';
import {formatLocationLabel, locationFromGoogleComponents, reverseGeocode, type ResolvedLocation} from './location-utils';

type Place = ResolvedLocation & {placeId?: string; prediction?: any};
const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function googleApi() {
  return (window as typeof window & {google?: any}).google;
}

async function googlePlacesLibrary() {
  const google=googleApi();
  if(!google?.maps?.importLibrary)return null;
  return google.maps.importLibrary('places');
}

export default function LocationPicker({openOnMount=false}:{openOnMount?:boolean}){
  const [open,setOpen]=useState(openOnMount);
  const [query,setQuery]=useState('');
  const [results,setResults]=useState<Place[]>([]);
  const [loading,setLoading]=useState(false);
  const [currentLoading,setCurrentLoading]=useState(false);
  const [message,setMessage]=useState('');
  const [googleReady,setGoogleReady]=useState(false);
  const sessionToken=useRef<any>(null);

  useEffect(()=>{
    if(!GOOGLE_KEY)return;
    if(googleApi()?.maps?.importLibrary){setGoogleReady(true);return;}
    let script=document.querySelector<HTMLScriptElement>('script[data-myapp-google-places]');
    if(!script){
      script=document.createElement('script');
      script.dataset.myappGooglePlaces='true';
      script.src=`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_KEY)}&libraries=places&v=weekly`;
      script.async=true;
      script.defer=true;
      document.head.appendChild(script);
    }
    const onLoad=()=>setGoogleReady(Boolean(googleApi()?.maps?.importLibrary));
    script.addEventListener('load',onLoad);
    return()=>script?.removeEventListener('load',onLoad);
  },[]);

  const apply=(place:Place)=>{
    const value={...place,state:place.state||'Rajasthan',country:place.country||'India',label:formatLocationLabel({...place,state:place.state||'Rajasthan',country:place.country||'India'})};
    localStorage.setItem('myapp_location',JSON.stringify(value));
    document.querySelectorAll('.addressButton strong').forEach(node=>{node.textContent=value.label||formatLocationLabel(value)});
    window.dispatchEvent(new CustomEvent('myapp-location-change',{detail:value}));
    setOpen(false);setQuery('');setResults([]);setMessage('');
  };

  const useCurrent=()=>{
    setLoading(true);setCurrentLoading(true);setMessage('Finding your exact location...');
    if(!navigator.geolocation){setMessage('Location is not available in this browser.');setLoading(false);setCurrentLoading(false);return}
    navigator.geolocation.getCurrentPosition(async position=>{
      try{apply(await reverseGeocode(position.coords.latitude,position.coords.longitude))}
      catch{setMessage('Could not read this location. Try searching your area.')}
      finally{setLoading(false);setCurrentLoading(false)}
    },()=>{setMessage('Please allow location access in your browser.');setLoading(false);setCurrentLoading(false)},{enableHighAccuracy:true,timeout:12000,maximumAge:0});
  };

  const selectGooglePlace=async(place:Place)=>{
    if(!place.placeId){apply(place);return}
    setLoading(true);setMessage('');
    try{
      const places=await googlePlacesLibrary();
      if(!places)throw new Error('Google Places is not ready');
      const detailPlace=place.prediction?.toPlace ? place.prediction.toPlace() : new places.Place({id:place.placeId});
      await detailPlace.fetchFields({fields:['addressComponents','formattedAddress','location']});
      const point=detailPlace.location;
      if(!point)throw new Error('Missing place coordinates');
      const resolved=locationFromGoogleComponents(detailPlace.addressComponents||[],detailPlace.formattedAddress||place.label,point.lat(),point.lng());
      sessionToken.current=null;apply(resolved);
    }catch{setMessage('This location could not be selected. Please try again.')}finally{setLoading(false)}
  };

  useEffect(()=>{
    const onClick=(event:MouseEvent)=>{const target=event.target as HTMLElement;if(target.closest('.addressButton')){event.preventDefault();event.stopPropagation();setOpen(true);setMessage('')}};
    const openManual=()=>{setOpen(true);setMessage('Choose your city or area to continue.');};
    document.addEventListener('click',onClick,true);window.addEventListener('myapp-open-location-picker',openManual);
    const saved=localStorage.getItem('myapp_location');
    if(saved){try{const place=JSON.parse(saved) as Place;setTimeout(()=>apply(place),0)}catch{localStorage.removeItem('myapp_location')}}
    return()=>{document.removeEventListener('click',onClick,true);window.removeEventListener('myapp-open-location-picker',openManual)};
  },[]);

  useEffect(()=>{
    if(query.trim().length<2){setResults([]);return}
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      setLoading(true);
      try{
        if(googleReady){
          const places=await googlePlacesLibrary();
          if(!places)throw new Error('Google Places is not ready');
          if(!sessionToken.current)sessionToken.current=new places.AutocompleteSessionToken();
          const response=await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({input:query,includedRegionCodes:['in'],sessionToken:sessionToken.current});
          if(controller.signal.aborted)return;
          const predictions=(response.suggestions||[]).map((suggestion:any)=>suggestion.placePrediction).filter(Boolean);
              setResults(predictions.slice(0,5).map((prediction:any)=>({placeId:prediction.placeId, prediction, area:prediction.mainText?.toString()||prediction.text?.toString()||'Location', city:prediction.secondaryText?.toString()||'India', state:'Rajasthan', country:'India', label:prediction.text?.toString()||prediction.description?.toString()||'Location'})));
          setLoading(false);
          return;
        }
        const response=await fetch(`${API_URL}/api/location/search?q=${encodeURIComponent(query)}`,{signal:controller.signal});
        if(response.ok){
          const payload=await response.json() as {places?:Place[]};
          if(Array.isArray(payload.places)&&payload.places.length){setResults(payload.places);setMessage('');setLoading(false);return;}
        }
        const fallbackResponse=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=5&q='+encodeURIComponent(query),{signal:controller.signal});
        if(!fallbackResponse.ok)throw new Error('Location search failed');
        const data=await fallbackResponse.json() as {display_name:string;lat:string;lon:string;address?:Record<string,string>}[];
        const places=data.map(item=>{const area=item.address?.suburb||item.address?.neighbourhood||item.address?.quarter||item.address?.city_district||item.address?.residential||item.address?.road||item.display_name.split(',')[0];const city=item.address?.city||item.address?.town||item.address?.village||item.address?.state_district||'India';const state=item.address?.state||'Rajasthan';const pincode=item.address?.postcode||'';const country=item.address?.country||'India';return{area,city,state,pincode,country,label:formatLocationLabel({area,city,state,pincode,country}),lat:Number(item.lat),lon:Number(item.lon)}});
        setResults(places);
        if(!places.length)setMessage('No matching location found. Try a nearby area or city name.');
      }catch(error){if((error as Error).name!=='AbortError')setMessage('Search is temporarily unavailable.')}finally{if(!controller.signal.aborted)setLoading(false)}
    },260);
    return()=>{clearTimeout(timer);controller.abort()};
  },[query,googleReady]);

  if(!open)return null;
  return <div className="locationPickerBackdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setOpen(false)}}>
    <section className="locationPicker" role="dialog" aria-modal="true" aria-labelledby="location-title">
      <button className="locationClose" type="button" aria-label="Close location search" onClick={()=>setOpen(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
      <div className="locationGoogleSearchRow"><button className="locationBack" type="button" aria-label="Close location search" onClick={()=>setOpen(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M10 6l-6 6 6 6" /></svg></button><input id="location-title" autoFocus value={query} onChange={event=>{setQuery(event.target.value);setMessage('')}} placeholder="Search for your location/society/apartment" />{query&&<button className="locationClear" type="button" aria-label="Clear search" onClick={()=>{setQuery('');setResults([])}}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>}</div>
      <button className="useCurrent" type="button" onClick={useCurrent} disabled={loading}><span className="locationTarget" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg></span>{loading?'Finding your location...':'Use current location'}</button>
      {currentLoading ? <div className="locationSkeletonScreen" aria-live="polite" aria-label="Finding your current location"><div className="locationSkeletonHeading"><span className="locationSkeletonIcon" /><span className="locationSkeletonText wide" /></div><span className="locationSkeletonText medium" /><span className="locationSkeletonText short" /><div className="locationSkeletonCard"><span className="locationSkeletonCircle" /><span><i className="locationSkeletonText medium" /><i className="locationSkeletonText short" /></span></div><p>Finding your exact location...</p></div> : <><div className="locationPickerDivider" />{message&&<div className="locationMessage">{message}</div>}{results.length>0&&<div className="locationResults">{results.map((place,index)=><button key={place.label+index} onClick={()=>selectGooglePlace(place)}><span className="locationResultPin">⌖</span><span><b>{place.area}</b><small>{place.label}</small></span><em>›</em></button>)}</div>}{query&&!loading&&!results.length&&!message&&<div className="locationNoResults"><b>No matching location found</b><span>Try adding a city or locality, for example “Mansarovar, Jaipur”.</span></div>}{!query&&<div className="locationSearchHint">Search your city, locality, society or apartment</div>}</>}
      <div className="locationGoogleAttribution"><span>powered by</span><strong><i>G</i><b>o</b><em>o</em><i>g</i><b>l</b><em>e</em></strong></div>
    </section>
  </div>;
}
