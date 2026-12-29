'use client';

import {useEffect} from 'react';

export default function LocationMotion(){
  useEffect(()=>{
    const splash=document.querySelector<HTMLElement>('.locationSplash');
    if(!splash)return;
    const fallback=window.setTimeout(()=>{
      splash.classList.remove('show');
      document.querySelector('.premiumApp')?.classList.remove('blurred');
    },12000);
    return()=>window.clearTimeout(fallback);
  },[]);
  return null;
}
