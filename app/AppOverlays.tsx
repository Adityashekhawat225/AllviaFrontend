'use client';

import dynamic from 'next/dynamic';
import {useEffect,useState} from 'react';

const LocationPicker = dynamic(() => import('./LocationPicker'), {ssr:false, loading:() => null});
const LoginModal = dynamic(() => import('./LoginModal'), {ssr:false, loading:() => null});

export default function AppOverlays(){
  const [ready,setReady]=useState(false);
  const [locationOpen,setLocationOpen]=useState(false);
  const [loginOpen,setLoginOpen]=useState(false);
  useEffect(()=>{
    const load=(mode?:'location'|'login')=>{setReady(true);if(mode==='location')setLocationOpen(true);if(mode==='login')setLoginOpen(true)};
    const onClick=(event:MouseEvent)=>{const target=event.target as HTMLElement;if(target.closest('.profileButton'))load('login');else if(target.closest('.addressButton')){event.preventDefault();event.stopPropagation();load('location')}};
    const onLocationRequest=()=>load('location');
    document.addEventListener('click',onClick,true);
    window.addEventListener('myapp-open-location-picker',onLocationRequest);
    const idle=window.setTimeout(()=>load(),8000);
    return()=>{document.removeEventListener('click',onClick,true);window.removeEventListener('myapp-open-location-picker',onLocationRequest);window.clearTimeout(idle)};
  },[]);
  if(!ready)return null;
  return <><LocationPicker openOnMount={locationOpen}/><LoginModal openOnMount={loginOpen}/></>;
}
