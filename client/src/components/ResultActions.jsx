import { useState } from 'react'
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
export function ImageResult({content}){
  const [failed,setFailed]=useState(false);
  if(!/^https:\/\//i.test(content))return <p className='text-sm text-red-600 mt-3'>The service returned an invalid image link.</p>;
  return <div className='mt-3 space-y-3'>{failed?<p className='text-sm text-slate-600'>The image preview could not load. Try opening the result directly.</p>:<img src={content} alt='Generated or processed result' className='rounded-lg object-contain max-h-[560px] w-full bg-slate-50' onError={()=>setFailed(true)}/>}<a href={content} target='_blank' rel='noopener noreferrer' className='inline-flex gap-2 items-center border rounded-md px-3 py-1.5 text-sm'><ExternalLink size={16}/> Open image</a></div>
}
