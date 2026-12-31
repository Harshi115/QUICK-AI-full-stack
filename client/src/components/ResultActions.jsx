import { useEffect, useState } from 'react'
import { Copy, Download, ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'

export function TextResultActions({content,filename='quickai-result.txt'}){
  const copy=async()=>{try{await navigator.clipboard.writeText(content);toast.success('Copied to clipboard')}catch{toast.error('Copy unavailable. Select the text manually.')}};
  const download=()=>{
    const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  return <div className='flex flex-wrap gap-2 mt-3'><button type='button' onClick={copy} className='flex items-center gap-2 border rounded-md px-3 py-1.5 text-sm'><Copy size={16}/> Copy</button><button type='button' onClick={download} className='flex items-center gap-2 border rounded-md px-3 py-1.5 text-sm'><Download size={16}/> Download text</button></div>
}
const retryDelays=[3000,6000,12000,20000,30000];
export function ImageResult({content}){
  const [attempt,setAttempt]=useState(0);
  const [request,setRequest]=useState(0);
  const [failed,setFailed]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const valid=typeof content==='string'&&/^https:\/\//i.test(content);
  useEffect(()=>{
    if(!valid||!failed||attempt>=retryDelays.length)return;
    const timer=setTimeout(()=>{
      setAttempt(a=>a+1);
      setRequest(r=>r+1);
      setFailed(false);
    },retryDelays[attempt]);
    return ()=>clearTimeout(timer);
  },[valid,attempt,failed]);
  const retry=()=>{setAttempt(0);setRequest(r=>r+1);setLoaded(false);setFailed(false);};
  if(!valid)return <p className='text-sm text-red-600 mt-3'>The service returned an invalid image link.</p>;
  return <div className='mt-3 space-y-3'>
    {!loaded&&!failed&&<p role='status' className='text-sm text-slate-600'>Loading the processed image…</p>}
    {failed?
      <div role='status' className='rounded-lg bg-amber-50 p-3 text-sm text-amber-900'>
        {attempt<retryDelays.length?'The image provider may still be processing this result. Checking again automatically…':'The preview is still unavailable. Check the result directly or retry the preview. No new generation is requested.'}
      </div>:
      <img key={request} src={content} alt='Generated or processed result' className={'rounded-lg object-contain max-h-[560px] w-full bg-slate-50 '+(loaded?'':'opacity-0')} onLoad={()=>setLoaded(true)} onError={()=>{setLoaded(false);setFailed(true)}}/>}
    <div className='flex flex-wrap gap-2'>
      <a href={content} target='_blank' rel='noopener noreferrer' className='inline-flex gap-2 items-center border rounded-md px-3 py-1.5 text-sm'><ExternalLink size={16}/> Open image</a>
      {failed&&<button type='button' onClick={retry} className='border rounded-md px-3 py-1.5 text-sm'>Retry preview</button>}
    </div>
  </div>;
}
