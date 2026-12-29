import type {MetadataRoute} from 'next';
import {getSeoStore} from '../lib/seo';

export const revalidate=60;

export default async function robots():Promise<MetadataRoute.Robots>{
  const store=await getSeoStore();
  const base=process.env.NEXT_PUBLIC_SITE_URL||store?.config.siteUrl||'http://localhost:3000';
  return {rules:{userAgent:'*',allow:'/',disallow:['/admin','/login','/api','/account','/checkout']},sitemap:`${base.replace(/\/$/,'')}/sitemap.xml`};
}
