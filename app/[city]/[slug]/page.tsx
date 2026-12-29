import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import SeoLanding from '../../../components/SeoLanding';
import {buildSeoMetadata} from '../../../lib/seo-metadata';
import {findCategory,findCity,findLocality,findService,getSeoStore,getServiceCatalog} from '../../../lib/seo';

export const revalidate=60;
export const dynamicParams=false;

type Props={params:Promise<{city:string;slug:string}>};

async function pageData(citySlug:string,slug:string){
  const store=await getSeoStore();
  if(!store)return null;
  const city=findCity(store,citySlug);
  if(!city)return null;
  const category=findCategory(store,slug);
  const serviceMeta=findService(store,slug);
  const locality=findLocality(store,citySlug,slug);
  if(!category&&!serviceMeta&&!locality)return null;
  const catalog=await getServiceCatalog();
  const allServices=store.services.filter(meta=>catalog.some(item=>item.id===meta.serviceId&&item.active)).map(meta=>({meta,catalog:catalog.find(item=>item.id===meta.serviceId)}));
  const services=locality&&locality.coverageStatus==='verified' ? allServices.filter(item=>locality.availableServiceIds.includes(item.meta.serviceId)) : allServices;
  const service=serviceMeta?services.find(item=>item.meta.serviceId===serviceMeta.serviceId):undefined;
  return {store,city,category,serviceMeta,service,locality,services};
}

export async function generateStaticParams(){
  const store=await getSeoStore();
  if(!store)return [];
  const paths:{city:string;slug:string}[]=[];
  for(const city of store.cities.filter(item=>item.published)){
    for(const category of store.categories.filter(item=>item.published))paths.push({city:city.citySlug,slug:category.slug});
    for(const service of store.services.filter(item=>item.published))paths.push({city:city.citySlug,slug:service.slug});
    for(const locality of store.localities.filter(item=>item.citySlug===city.citySlug&&(item.coverageStatus==='pending'||(item.published&&item.indexable&&item.coverageStatus==='verified'))))paths.push({city:city.citySlug,slug:locality.slug});
  }
  return paths;
}

export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {city:citySlug,slug}=await params;
  const data=await pageData(citySlug,slug);
  if(!data)return {};
  const entity=data.serviceMeta||data.category||data.locality;
  if(!entity)return {};
  const indexable=entity.indexable&&(!data.locality||data.locality.coverageStatus==='verified');
  return buildSeoMetadata(data.store,{title:entity.title,description:entity.metaDescription,path:entity.canonical||`/${citySlug}/${slug}`,indexable,image:entity.ogImage});
}

export default async function CityEntityPage({params}:Props){
  const {city:citySlug,slug}=await params;
  const data=await pageData(citySlug,slug);
  if(!data)notFound();
  const {store,city,category,serviceMeta,service,locality,services}=data;
  if(serviceMeta&&!service)notFound();
  const scopedServices=category?services.filter(item=>item.catalog?.category===category.catalogCategory):services;
  const breadcrumbs=[{name:city.cityName,href:`/${city.citySlug}`},{name:(serviceMeta?.h1||category?.name||locality?.name||slug),href:`/${city.citySlug}/${slug}`}];
  return <SeoLanding store={store} pageType={serviceMeta?'service':locality?'locality':'category'} city={city} category={category} service={service} locality={locality} services={scopedServices} categories={store.categories} localities={store.localities} breadcrumbs={breadcrumbs}/>;
}
