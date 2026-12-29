import { useAuth, useUser } from '@clerk/clerk-react'
import { useCallback, useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import api, {formatApiError} from '../lib/api'
import toast from 'react-hot-toast'

export default function Community(){
  const {user}=useUser(),{getToken,isLoaded,isSignedIn}=useAuth();
  const [creations,setCreations]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[pending,setPending]=useState([]);
  const fetchCreations=useCallback(async()=>{
    setLoading(true);setError('');
    try{
      const {data}=await api.get('/api/user/get-published-creations',{headers:{Authorization:'Bearer '+await getToken()}});
      if(!data.success)throw new Error(data.message);
      setCreations(Array.isArray(data.creations)?data.creations:[]);
    }catch(err){setError(formatApiError(err))}
    finally{setLoading(false)}
  },[getToken]);
  useEffect(()=>{if(isLoaded&&isSignedIn)fetchCreations()},[isLoaded,isSignedIn,fetchCreations]);
  const toggle=async(id)=>{
    if(pending.includes(id))return;
    setPending(p=>[...p,id]);
    try{
      const {data}=await api.post('/api/user/toggle-like-creation',{id},{headers:{Authorization:'Bearer '+await getToken()}});
      if(!data.success)throw new Error(data.message);
      await fetchCreations();
    }catch(err){toast.error(formatApiError(err))}
    finally{setPending(p=>p.filter(x=>x!==id))}
  };
  return <div className='h-full overflow-y-auto p-6 text-slate-700'>
    <h1 className='text-2xl font-semibold mb-2'>Community</h1>
    <p className='text-sm text-slate-500 mb-5'>Explore images shared by creators.</p>
    {loading?<p role='status'>Loading creations…</p>:error?<div role='alert' className='p-4 bg-white rounded-xl border'><p>{error}</p><button onClick={fetchCreations} className='mt-3 text-blue-600 underline'>Retry</button></div>:creations.length===0?<div className='p-8 bg-white rounded-xl border text-center'>No public images yet. Publish an image from the image generator to share it here.</div>:<div className='grid sm:grid-cols-2 lg:grid-cols-3 gap-4'>{creations.map(c=>{
      const likes=Array.isArray(c.likes)?c.likes:[],liked=likes.includes(user?.id);
      return <article key={c.id} className='rounded-xl border bg-white overflow-hidden'><img loading='lazy' src={c.content} alt={c.prompt||'Community creation'} className='w-full aspect-square object-cover bg-slate-100'/><div className='p-3 flex items-center gap-3 justify-between'><p className='text-sm line-clamp-2'>{c.prompt}</p><button type='button' disabled={pending.includes(c.id)} aria-pressed={liked} aria-label={liked?'Unlike image':'Like image'} className='flex items-center gap-1 text-sm disabled:opacity-50' onClick={()=>toggle(c.id)}><Heart size={20} className={liked?'fill-red-500 text-red-500':'text-slate-500'}/> {likes.length}</button></div></article>
    })}</div>}
  </div>
}
