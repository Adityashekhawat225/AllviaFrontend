import './globals.css';
import './seo-pages.css';
import './seo-accessibility.css';
import './seo-performance.css';
import './performance.css';
import type {Metadata, Viewport} from 'next';
import {getSeoStore} from '../lib/seo';
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover'};
export async function generateMetadata():Promise<Metadata>{
  const store=await getSeoStore();
  const config=store?.config;
  let metadataBase:URL|undefined;
  try{metadataBase=new URL(config?.siteUrl||'http://localhost:3000')}catch{metadataBase=undefined}
  return {
    metadataBase,
 title:config?.defaultTitle||'At-home services in Jaipur | Allvia',
    description:config?.defaultDescription||'Explore at-home services in Jaipur.',
    alternates:{canonical:'/'},
 openGraph:{type:'website',siteName:config?.websiteName||'Allvia',title:config?.defaultTitle||'At-home services in Jaipur | Allvia',description:config?.defaultDescription||'Explore at-home services in Jaipur.',images:config?.defaultOgImage?[config.defaultOgImage]:undefined},
 twitter:{card:'summary_large_image',title:config?.defaultTitle||'At-home services in Jaipur | Allvia',description:config?.defaultDescription||'Explore at-home services in Jaipur.',images:config?.defaultOgImage?[config.defaultOgImage]:undefined},
  };
}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
