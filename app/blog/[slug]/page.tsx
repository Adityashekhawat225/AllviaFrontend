import Link from 'next/link';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {getBlog,getBlogs} from '../../../lib/blog';
import {absoluteUrl,getSeoStore} from '../../../lib/seo';
import {buildSeoMetadata} from '../../../lib/seo-metadata';

export const revalidate=60;
type Props={params:Promise<{slug:string}>};

export async function generateStaticParams(){return (await getBlogs()).filter(post=>post.published).map(post=>({slug:post.slug}));}

export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {slug}=await params;
  const [post,store]=await Promise.all([getBlog(slug),getSeoStore()]);
  if(!post||!store)return {};
  return buildSeoMetadata(store,{title:post.title,description:post.metaDescription,path:post.canonical||`/blog/${post.slug}`,indexable:post.indexable&&post.published,image:post.ogImage});
}

export default async function BlogPostPage({params}:Props){
  const {slug}=await params;
  const [post,store]=await Promise.all([getBlog(slug),getSeoStore()]);
  if(!post||!store)notFound();
  const paragraphs=post.body.split(/\r?\n\r?\n/).map(value=>value.trim()).filter(Boolean);
  const url=absoluteUrl(store,`/blog/${post.slug}`);
  const schema={'@context':'https://schema.org','@type':'Article','headline':post.h1||post.title,'description':post.metaDescription,'datePublished':post.publishedAt,'dateModified':post.updatedAt||post.publishedAt,'author':{'@type':'Person','name':post.author||'Allvia editorial team'},'mainEntityOfPage':url};
  return <main className="seoSiteShell"><header className="seoTopbar"><Link href="/" className="seoBrand"><span>A</span><b>{store.config.brandName}</b></Link><div className="seoTopbarLinks"><Link href="/jaipur">Jaipur services</Link><Link href="/">Book a service</Link></div></header><div className="seoPageWrap"><nav className="seoBreadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span><i>›</i><Link href="/blog">Guides</Link></span><span><i>›</i><strong>{post.h1||post.title}</strong></span></nav><article className="blogArticle"><span className="seoKicker">JAIPUR SERVICE GUIDE</span><h1>{post.h1||post.title}</h1><div className="blogMeta">{post.author||'Allvia editorial team'} · {new Date(post.updatedAt||post.publishedAt).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}</div><p className="blogExcerpt">{post.excerpt}</p>{paragraphs.map((paragraph,index)=><p key={`${post.id}-${index}`}>{paragraph}</p>)}</article><footer className="seoFooter"><span>{store.config.brandName}</span><p>Read more service information or choose a service for your Jaipur area.</p><div><Link href="/blog">All guides</Link><Link href="/">Home</Link></div></footer></div><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}} /></main>;
}
