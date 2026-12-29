import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import SeoLanding from '../../../../components/SeoLanding';
import {buildSeoMetadata} from '../../../../lib/seo-metadata';
import {findCity,findLocality,findService,findServiceLocality,getSeoStore,getServiceCatalog} from '../../../../lib/seo';
import type {SeoFaq,SeoKeywordMap} from '../../../../lib/seo';

export const revalidate=60;
export const dynamicParams=true;

type Props={params:Promise<{city:string;slug:string;service:string}>};

function pendingServiceLocality(city:{cityName:string;citySlug:string},locality:{name:string;slug:string},service:{serviceId:string;slug:string;h1:string;faqs:SeoFaq[];keywords?:SeoKeywordMap},brand:string){
  const serviceName=service.h1.replace(/\s+in\s+Jaipur$/i,'');
  return {
    id:`pending-service-locality-${city.citySlug}-${locality.slug}-${service.serviceId}`,
    citySlug:city.citySlug,
    localitySlug:locality.slug,
    serviceId:service.serviceId,
    serviceSlug:service.slug,
    title:`${serviceName} in ${locality.name}, ${city.cityName} | ${brand}`,
    metaDescription:`Explore ${serviceName.toLowerCase()} options in ${locality.name}, ${city.cityName}. Area coverage is being verified before booking is opened.`,
    h1:`${serviceName} in ${locality.name}, ${city.cityName}`,
    intro:`Review ${serviceName.toLowerCase()} plan information for ${locality.name}. Booking availability will be confirmed after the operations team verifies this area.`,
    published:true,
    indexable:false,
    canonical:undefined,
    ogImage:undefined,
    faqs:service.faqs,
    keywords:service.keywords,
  };
}

async function pageData(citySlug:string,localitySlug:string,serviceSlug:string){
  const store=await getSeoStore();
  if(!store)return null;
  const city=findCity(store,citySlug);
  const locality=findLocality(store,citySlug,localitySlug);
  const serviceMeta=findService(store,serviceSlug);
  const serviceLocality=findServiceLocality(store,citySlug,localitySlug,serviceSlug)||(city&&locality&&serviceMeta&&locality.coverageStatus==='pending'?pendingServiceLocality(city,locality,serviceMeta,store.config.brandName):undefined);
  if(!city||!locality||!serviceMeta||!serviceLocality)return null;
  const catalog=await getServiceCatalog();
  const service={meta:serviceMeta,catalog:catalog.find(item=>item.id===serviceMeta.serviceId)};
  if(!service.catalog?.active)return null;
  const availableIds=new Set(locality.availableServiceIds);
  const related=store.services.filter(meta=>meta.serviceId!==serviceMeta.serviceId&&meta.published&&availableIds.has(meta.serviceId)&&findServiceLocality(store,citySlug,localitySlug,meta.slug)).map(meta=>({meta,catalog:catalog.find(item=>item.id===meta.serviceId)})).filter(item=>item.catalog?.active).slice(0,6);
  return {store,city,locality,service,serviceLocality,related};
}

export async function generateStaticParams(){
  const store=await getSeoStore();
  const catalog=await getServiceCatalog();
  if(!store)return [];
  return store.serviceLocalities.filter(item=>item.published&&item.indexable&&catalog.some(row=>row.id===item.serviceId&&row.active)&&store.localities.some(locality=>locality.citySlug===item.citySlug&&locality.slug===item.localitySlug&&locality.published&&locality.indexable&&locality.coverageStatus==='verified')).map(item=>({city:item.citySlug,slug:item.localitySlug,service:item.serviceSlug}));
}

export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {city,slug,service}=await params;
  const data=await pageData(city,slug,service);
  if(!data)return {};
  const title=data.serviceLocality.title||`${data.service.catalog?.name||data.service.meta.h1} in ${data.locality.name}, ${data.city.cityName} | ${data.store.config.brandName}`;
  const description=data.serviceLocality.metaDescription||data.service.meta.metaDescription;
  return buildSeoMetadata(data.store,{title,description,path:data.serviceLocality.canonical||`/${city}/${slug}/${service}`,indexable:data.serviceLocality.indexable&&data.serviceLocality.published&&data.locality.indexable&&data.locality.coverageStatus==='verified',image:data.serviceLocality.ogImage||data.service.meta.ogImage||data.service.catalog?.image});
}

export default async function LocalServicePage({params}:Props){
  const {city,slug,service}=await params;
  const data=await pageData(city,slug,service);
  if(!data)notFound();
  return <SeoLanding store={data.store} pageType="service-locality" city={data.city} service={data.service} serviceLocality={data.serviceLocality} locality={data.locality} services={data.related} categories={data.store.categories} localities={data.store.localities} breadcrumbs={[{name:data.city.cityName,href:`/${data.city.citySlug}`},{name:data.locality.name,href:`/${data.city.citySlug}/${data.locality.slug}`},{name:data.service.catalog?.name||data.service.meta.h1,href:`/${data.city.citySlug}/${data.locality.slug}/${data.service.meta.slug}`}]}/>;
}
