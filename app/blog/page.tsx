import Link from 'next/link';
import type {Metadata} from 'next';
import {getBlogs} from '../../lib/blog';
import {getSeoStore,absoluteUrl} from '../../lib/seo';

export const revalidate=60;

export async function generateMetadata():Promise<Metadata>{
  const [store,posts]=await Promise.all([getSeoStore(),getBlogs()]);
  const canonical=new URL('/blog',store?.config.siteUrl||'http://localhost:3000').toString();
  return {title:`Jaipur service guides | ${store?.config.brandName||'Allvia'}`,description:'Practical guides for appliance care, home services, salon at home and everyday journeys in Jaipur.',alternates:{canonical},robots:{index:Boolean(posts.length),follow:true}};
}

export default async function BlogIndex(){
  const [posts,store]=await Promise.all([getBlogs(),getSeoStore()]);
  return <main className="seoSiteShell"><header className="seoTopbar"><Link href="/" className="seoBrand"><span>A</span><b>{store?.config.brandName||'Allvia'}</b></Link><div className="seoTopbarLinks"><Link href="/jaipur">Jaipur services</Link><Link href="/">Book a service</Link></div></header><div className="seoPageWrap"><nav className="seoBreadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span><i>›</i><strong>Guides</strong></span></nav><section className="blogIntro"><span className="seoKicker">JAIPUR SERVICE GUIDES</span><h1>Useful care, maintenance and booking guides.</h1><p>Read practical information before choosing a service. New posts should be published from the admin content workspace only after review.</p></section>{posts.length?<section className="blogGrid">{posts.map(post=><Link href={`/blog/${post.slug}`} className="blogCard" key={post.id}><span>{new Date(post.publishedAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</span><h2>{post.title}</h2><p>{post.excerpt}</p><b>Read guide →</b></Link>)}</section>:<section className="blogEmpty"><h2>No guides published yet.</h2><p>Blog pages are ready. Add a reviewed Jaipur-specific article from the admin panel before publishing it.</p></section>}<footer className="seoFooter"><span>{store?.config.brandName||'Allvia'}</span><p>Helpful service information without copied or mass-produced pages.</p><div><Link href="/privacy">Privacy policy</Link><Link href="/">Home</Link></div></footer></div></main>;
}
