import type {Metadata} from 'next';
import type {SeoStore} from './seo';
import {absoluteUrl} from './seo';

export function buildSeoMetadata(store:SeoStore,input:{title:string;description:string;path:string;indexable:boolean;image?:string}):Metadata{
  const image=input.image||store.config.defaultOgImage;
  const canonical=absoluteUrl(store,input.path);
  let metadataBase:URL|undefined;
  try{metadataBase=new URL(canonical)}catch{metadataBase=undefined}
  return {
    title:input.title,
    description:input.description,
    metadataBase,
    alternates:{canonical},
    robots:{index:input.indexable,follow:true,googleBot:{index:input.indexable,follow:true,'max-image-preview':'large','max-snippet':-1,'max-video-preview':-1}},
    openGraph:{type:'website',siteName:store.config.websiteName,title:input.title,description:input.description,url:canonical,images:image?[{url:absoluteUrl(store,image),alt:input.title}]:undefined},
    twitter:{card:'summary_large_image',title:input.title,description:input.description,images:image?[absoluteUrl(store,image)]:undefined},
  };
}
