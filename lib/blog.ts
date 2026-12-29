export type BlogPost={id:string;slug:string;title:string;metaDescription:string;h1:string;excerpt:string;body:string;author:string;publishedAt:string;updatedAt:string;published:boolean;indexable:boolean;canonical?:string;ogImage?:string;keywords:string[];relatedServiceIds:string[]};

const API_URL=process.env.NEXT_PUBLIC_API_URL||'http://localhost:4000';

async function fetchJson<T>(path:string):Promise<T|null>{
  try{const response=await fetch(`${API_URL}${path}`,{next:{revalidate:60}});if(!response.ok)return null;return await response.json() as T}catch{return null}
}

export async function getBlogs(){const data=await fetchJson<{posts:BlogPost[]}>('/api/blogs');return data?.posts||[];}
export async function getBlog(slug:string){const data=await fetchJson<{post:BlogPost}>(`/api/blogs/${encodeURIComponent(slug)}`);return data?.post||null;}
