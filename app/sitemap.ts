import type {MetadataRoute} from 'next';
import {absoluteUrl,getSeoStore,getServiceCatalog} from '../lib/seo';

export const revalidate=60;

export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const store=await getSeoStore();
  if(!store){return [{url:process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000/',changeFrequency:'daily',priority:1}]}
  const catalog=await getServiceCatalog();
  const entries:MetadataRoute.Sitemap=[];
  const seen=new Set<string>();
  const add=(entry:MetadataRoute.Sitemap[number])=>{if(!seen.has(entry.url)){seen.add(entry.url);entries.push(entry)}};
  add({url:absoluteUrl(store,'/'),changeFrequency:'daily',priority:1});
  add({url:absoluteUrl(store,'/privacy'),changeFrequency:'yearly',priority:.2});
  for(const city of store.cities.filter(item=>item.published&&item.indexable)){
    add({url:absoluteUrl(store,`/${city.citySlug}`),changeFrequency:'daily',priority:.9});
    for(const category of store.categories.filter(item=>item.published&&item.indexable))add({url:absoluteUrl(store,`/${city.citySlug}/${category.slug}`),changeFrequency:'weekly',priority:.7});
    for(const service of store.services.filter(item=>item.published&&item.indexable&&catalog.some(row=>row.id===item.serviceId&&row.active)))add({url:absoluteUrl(store,`/${city.citySlug}/${service.slug}`),changeFrequency:'weekly',priority:.8,images:service.ogImage?[absoluteUrl(store,service.ogImage)]:undefined});
    for(const locality of store.localities.filter(item=>item.published&&item.indexable&&item.coverageStatus==='verified'&&item.citySlug===city.citySlug)){
      add({url:absoluteUrl(store,locality.canonical||`/${city.citySlug}/${locality.slug}`),changeFrequency:'weekly',priority:.6});
      for(const pair of store.serviceLocalities.filter(item=>item.published&&item.indexable&&item.citySlug===city.citySlug&&item.localitySlug===locality.slug&&catalog.some(row=>row.id===item.serviceId&&row.active)))add({url:absoluteUrl(store,pair.canonical||`/${city.citySlug}/${locality.slug}/${pair.serviceSlug}`),changeFrequency:'weekly',priority:.5,images:pair.ogImage?[absoluteUrl(store,pair.ogImage)]:undefined});
    }
  }
  return entries;
}
