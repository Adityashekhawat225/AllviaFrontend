'use client';

import {useEffect, useState} from 'react';
import {formatLocationLabel, reverseGeocode, type ResolvedLocation} from './location-utils';

type Place = ResolvedLocation;
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function LocationPicker({openOnMount=false}:{openOnMount?:boolean}){
  const [open,setOpen]=useState(openOnMount);
  const [query,setQuery]=useState('');
  const [results,setResults]=useState<Place[]>([]);
  const [loading,setLoading]=useState(false);
  const [currentLoading,setCurrentLoading]=useState(false);
  const [message,setMessage]=useState('');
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

  const selectPlace=(place:Place)=>apply(place);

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
  },[query]);

  if(!open)return null;
  return <div className="locationPickerBackdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setOpen(false)}}>
    <section className="locationPicker" role="dialog" aria-modal="true" aria-labelledby="location-title">
      <button className="locationClose" type="button" aria-label="Close location search" onClick={()=>setOpen(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
      <div className="locationSearchRow"><button className="locationBack" type="button" aria-label="Close location search" onClick={()=>setOpen(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M10 6l-6 6 6 6" /></svg></button><input id="location-title" autoFocus value={query} onChange={event=>{setQuery(event.target.value);setMessage('')}} placeholder="Search for your location/society/apartment" />{query&&<button className="locationClear" type="button" aria-label="Clear search" onClick={()=>{setQuery('');setResults([])}}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>}</div>
      <button className="useCurrent" type="button" onClick={useCurrent} disabled={loading}><span className="locationTarget" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg></span>{loading?'Finding your location...':'Use current location'}</button>
      {currentLoading ? <div className="locationSkeletonScreen" aria-live="polite" aria-label="Finding your current location"><div className="locationSkeletonHeading"><span className="locationSkeletonIcon" /><span className="locationSkeletonText wide" /></div><span className="locationSkeletonText medium" /><span className="locationSkeletonText short" /><div className="locationSkeletonCard"><span className="locationSkeletonCircle" /><span><i className="locationSkeletonText medium" /><i className="locationSkeletonText short" /></span></div><p>Finding your exact location...</p></div> : <><div className="locationPickerDivider" />{message&&<div className="locationMessage">{message}</div>}{results.length>0&&<div className="locationResults">{results.map((place,index)=><button key={place.label+index} type="button" onClick={()=>selectPlace(place)}><span className="locationResultPin">⌖</span><span><b>{place.area}</b><small>{place.label}</small></span><em>›</em></button>)}</div>}{query&&!loading&&!results.length&&!message&&<div className="locationNoResults"><b>No matching location found</b><span>Try adding a city or locality, for example “Mansarovar, Jaipur”.</span></div>}{!query&&<div className="locationSearchHint">Search your city, locality, society or apartment</div>}</>}
      <div className="locationProviderAttribution"><span>Location data by OpenStreetMap</span></div>
    </section>
  </div>;
}
