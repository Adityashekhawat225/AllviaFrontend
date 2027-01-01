export type SeoFaq={question:string;answer:string};
export type SeoKeywordMap={primary:string[];secondary:string[];longTail:string[];intent:string[]};
export type SeoConfig={websiteName:string;brandName:string;logoUrl:string;brandDescription:string;socialProfiles:string[];siteUrl:string;defaultTitle:string;defaultDescription:string;defaultOgImage:string};
export type SeoCategory={id:string;name:string;slug:string;catalogCategory:string;title:string;metaDescription:string;h1:string;intro:string;published:boolean;indexable:boolean;canonical?:string;ogImage?:string;keywords?:SeoKeywordMap};
export type SeoCity={id:string;countrySlug:string;countryName:string;stateSlug:string;stateName:string;citySlug:string;cityName:string;title:string;metaDescription:string;h1:string;intro:string;published:boolean;indexable:boolean;canonical?:string;ogImage?:string};
export type SeoLocality={id:string;citySlug:string;slug:string;name:string;title:string;metaDescription:string;h1:string;intro:string;coverageStatus:'pending'|'verified';published:boolean;indexable:boolean;nearbyLocalities:string[];pincodes:string[];availableServiceIds:string[];postalVerificationStatus?:'verified'|'conflicting'|'unverified';postalSources?:string[];verificationNote?:string;canonical?:string;ogImage?:string};
export type SeoService={id:string;serviceId:string;slug:string;title:string;metaDescription:string;h1:string;intro:string;published:boolean;indexable:boolean;canonical?:string;ogImage?:string;faqs:SeoFaq[];keywords?:SeoKeywordMap};
export type SeoServiceLocality={id:string;citySlug:string;localitySlug:string;serviceId:string;serviceSlug:string;title:string;metaDescription:string;h1:string;intro:string;published:boolean;indexable:boolean;canonical?:string;ogImage?:string;faqs:SeoFaq[];keywords?:SeoKeywordMap};
export type SeoStore={config:SeoConfig;categories:SeoCategory[];cities:SeoCity[];localities:SeoLocality[];services:SeoService[];serviceLocalities:SeoServiceLocality[]};
export type CatalogPlan={id:string;name:string;price:number;oldPrice?:number;duration:string;description:string;includes:string[];active:boolean};
export type CatalogChild={id:string;name:string;description:string;plans:CatalogPlan[];active:boolean};
export type CatalogSub={id:string;name:string;description:string;children:CatalogChild[];active:boolean};
export type CatalogService={id:string;name:string;category:string;description:string;image:string;active:boolean;subServices:CatalogSub[]};

const API_URL=process.env.NEXT_PUBLIC_API_URL||'http://localhost:4000';
const PUBLIC_SITE_URL=process.env.NEXT_PUBLIC_SITE_URL||'';
const SERVER_CACHE_TTL=60_000;
let seoStoreCache:{value:SeoStore;expiresAt:number}|undefined;
let serviceCatalogCache:{value:CatalogService[];expiresAt:number}|undefined;
let seoStoreLoad:Promise<SeoStore|null>|undefined;
let serviceCatalogLoad:Promise<CatalogService[]>|undefined;

async function fetchJson<T>(path:string):Promise<T|null>{
  try{
    const response=await fetch(`${API_URL}${path}`,{cache:'no-store'});
    if(!response.ok)return null;
    return await response.json() as T;
  }catch{return null}
}

export async function getSeoStore():Promise<SeoStore|null>{
  if(seoStoreCache&&seoStoreCache.expiresAt>Date.now())return seoStoreCache.value;
  if(seoStoreLoad)return seoStoreLoad;
  seoStoreLoad=(async()=>{
    const data=await fetchJson<{success:boolean;websiteName?:string;config?:SeoConfig;categories:SeoCategory[];cities:SeoCity[];localities:SeoLocality[];services:SeoService[];serviceLocalities?:SeoServiceLocality[]}>('/api/seo');
    if(!data)return null;
    const store={config:data.config||{
 websiteName:data.websiteName||'Allvia',brandName:data.websiteName||'Allvia',logoUrl:'',brandDescription:'At-home services for your home, beauty and everyday journeys.',socialProfiles:[],siteUrl:'http://localhost:3000',defaultTitle:'At-home services in Jaipur | Allvia',defaultDescription:'Explore at-home services in Jaipur.',defaultOgImage:'/services/optimized/appliance-service-sheet-v2.png'
    },categories:data.categories||[],cities:data.cities||[],localities:data.localities||[],services:data.services||[],serviceLocalities:data.serviceLocalities||[]};
    seoStoreCache={value:store,expiresAt:Date.now()+SERVER_CACHE_TTL};
    return store;
  })();
  try{return await seoStoreLoad;}finally{seoStoreLoad=undefined;}
}

export async function getServiceCatalog():Promise<CatalogService[]>{
  if(serviceCatalogCache&&serviceCatalogCache.expiresAt>Date.now())return serviceCatalogCache.value;
  if(serviceCatalogLoad)return serviceCatalogLoad;
  serviceCatalogLoad=(async()=>{
    const data=await fetchJson<{services:CatalogService[]}>('/api/service-catalog');
    const catalog=data?.services||[];
    if(data)serviceCatalogCache={value:catalog,expiresAt:Date.now()+SERVER_CACHE_TTL};
    return catalog;
  })();
  try{return await serviceCatalogLoad;}finally{serviceCatalogLoad=undefined;}
}

export function findCity(store:SeoStore,slug:string){return store.cities.find(city=>city.citySlug===slug);}
export function findCategory(store:SeoStore,slug:string){return store.categories.find(category=>category.slug===slug);}
export function findLocality(store:SeoStore,citySlug:string,slug:string){return store.localities.find(locality=>locality.citySlug===citySlug&&locality.slug===slug);}
export function findService(store:SeoStore,slug:string){return store.services.find(service=>service.slug===slug);}
export function findServiceLocality(store:SeoStore,citySlug:string,localitySlug:string,serviceSlug:string){return store.serviceLocalities.find(item=>item.citySlug===citySlug&&item.localitySlug===localitySlug&&item.serviceSlug===serviceSlug);}
export function findCatalogService(catalog:CatalogService[],serviceId:string){return catalog.find(service=>service.id===serviceId);}
export function absoluteUrl(store:SeoStore,path:string){
  const cleanPath=/^https?:\/\//i.test(path)?path:(path.startsWith('/')?path:`/${path}`);
  const base=(PUBLIC_SITE_URL||store.config.siteUrl||'http://localhost:3000').replace(/\/$/,'');
  try{return new URL(cleanPath,`${base}/`).toString();}catch{return cleanPath;}
}
export function minPlanPrice(service:CatalogService|undefined){
  if(!service)return undefined;
  const prices=service.subServices.flatMap(sub=>sub.children.flatMap(child=>child.plans.filter(plan=>plan.active).map(plan=>plan.price))).filter(price=>Number.isFinite(price));
  return prices.length?Math.min(...prices):undefined;
}
export function formatPrice(value:number|undefined){return value===undefined?'Price on selection':`From Rs ${value.toLocaleString('en-IN')}`;}
