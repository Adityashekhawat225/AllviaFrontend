import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import SeoLanding from '../../components/SeoLanding';
import {buildSeoMetadata} from '../../lib/seo-metadata';
import {findCity,getSeoStore,getServiceCatalog} from '../../lib/seo';

export const revalidate=60;
export const dynamicParams=false;

type Props={params:Promise<{city:string}>};

async function pageData(citySlug:string){
  const store=await getSeoStore();
  if(!store)return null;
  const city=findCity(store,citySlug);
  if(!city)return null;
  const catalog=await getServiceCatalog();
  const services=store.services.filter(meta=>catalog.some(item=>item.id===meta.serviceId&&item.active)).map(meta=>({meta,catalog:catalog.find(item=>item.id===meta.serviceId)}));
  return {store,city,catalog,services};
}

export async function generateStaticParams(){
  const store=await getSeoStore();
  return store?.cities.filter(city=>city.published).map(city=>({city:city.citySlug}))||[];
}

export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {city:citySlug}=await params;
  const data=await pageData(citySlug);
  if(!data)return {};
  return buildSeoMetadata(data.store,{title:data.city.title,description:data.city.metaDescription,path:data.city.canonical||`/${data.city.citySlug}`,indexable:data.city.indexable,image:data.city.ogImage});
}

export default async function CityPage({params}:Props){
  const {city:citySlug}=await params;
  const data=await pageData(citySlug);
  if(!data)notFound();
  const {store,city,services}=data;
  return <SeoLanding store={store} pageType="city" city={city} services={services} categories={store.categories} localities={store.localities} breadcrumbs={[{name:city.cityName,href:`/${city.citySlug}`}]}/>;
}
