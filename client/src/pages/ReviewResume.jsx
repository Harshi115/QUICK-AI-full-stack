import { AlertCircle, FileText, ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import api, { formatApiError, chooseFile } from '../lib/api';
import { TextResultActions } from '../components/ResultActions';
import { readPdfText, reviewPdfLocally } from '../lib/localResume';
import { useAuth } from '@clerk/clerk-react';
import Markdown from 'react-markdown';

const recoverable=new Set(['PROVIDER_AUTH','PROVIDER_ACCOUNT','PROVIDER_CONFIG','MODEL_UNAVAILABLE','PROVIDER_CREDITS','RATE_LIMIT','TIMEOUT','PROVIDER_UNAVAILABLE','INVALID_PROVIDER_INPUT','EMPTY_RESULT']);
function canRecover(error){
  const status=error.response?.status;
  const code=error.response?.data?.code;
  const message=error.response?.data?.message||'';
  if([401,403,413].includes(status)||['PREMIUM_REQUIRED','UNAUTHENTICATED','FREE_LIMIT','INVALID_FILE','FILE_TOO_LARGE','INVALID_PDF','EMPTY_PDF','CONTENT_BLOCKED'].includes(code))return false;
  return recoverable.has(code)||[500,502,503,504].includes(status)||['ERR_NETWORK','ECONNABORTED','ETIMEDOUT'].includes(error.code)
    ||(typeof message==='string'&&/Gemini (?:could not process|rejected|credentials|is temporarily unavailable)/i.test(message));
}

export default function ReviewResume(){
  const [input,setInput]=useState(null);
  const [mode,setMode]=useState('ai');
  const [loading,setLoading]=useState(false);
  const [stage,setStage]=useState('');
  const [result,setResult]=useState(null);
  const [error,setError]=useState('');
  const {getToken,has,isLoaded,isSignedIn}=useAuth();
  const premium=Boolean(isLoaded&&isSignedIn&&typeof has==='function'&&has({plan:'premium'}));

  async function checkLocally(file,automatic){
    setStage('Reading your PDF in your browser…');
    const content=await reviewPdfLocally(file);
    setResult({content,mode:'local',warning:automatic?'AI review is temporarily unavailable. Your document was checked using local text rules. This result is not saved to your dashboard.':'Your PDF was analyzed in your browser using text rules. No file was uploaded and this result is not saved to your dashboard.'});
  }

  async function onSubmit(e){
    e.preventDefault();
    if(loading)return;
    if(!input){setError('Choose a PDF first.');return;}
    setError('');setResult(null);setLoading(true);
    try {
      if(mode==='local'){
        if(!premium)throw new Error('Private résumé checks require the Premium plan.');
        await checkLocally(input,false);
      }else{
        setStage('Reading your PDF in your browser…');
        const {text,pageCount}=await readPdfText(input);
        if(text.length>30000)throw new Error('This résumé contains more than 30,000 characters. Export a shorter PDF for AI review.');
        setStage('Reviewing your résumé with Gemini…');
        try{
          const token=await getToken();
          if(!token)throw new Error('Your session expired. Sign in again.');
          const {data}=await api.post('/api/ai/resume-review',{resumeText:text,pageCount},{headers:{Authorization:'Bearer '+token}});
          if(!data.success)throw Object.assign(new Error(data.message||'Review failed.'),{response:{data}});
          setResult({content:data.content,mode:data.mode||'ai',warning:data.warning});
        }catch(cause){
          if(!premium||!canRecover(cause))throw cause;
          await checkLocally(input,true);
        }
      }
    }catch(cause){setError(formatApiError(cause));}
    finally{setLoading(false);setStage('');}
  }

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 text-slate-700">
      <div className="max-w-6xl grid grid-cols-1 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-5 items-start">
        <form onSubmit={onSubmit} className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-2.5"><Sparkles className="text-emerald-600 w-6 h-6"/></div>
            <div><h1 className="text-xl font-semibold">Resume Review</h1><p className="text-xs text-slate-500">Premium tool</p></div>
          </div>
          <label className="block mt-6 text-sm font-semibold" htmlFor="resume-pdf">Upload résumé</label>
          <input id="resume-pdf" disabled={loading} onChange={e=>{chooseFile(e,setInput,true);setResult(null);setError('');}} type="file" accept=".pdf,application/pdf" className="w-full p-3 mt-2 text-sm rounded-lg border border-slate-300" required/>
          <p className="text-xs text-slate-500 mt-2">Text-based PDF · up to 4 MB and 10 pages</p>
          {input&&<p className="text-xs text-emerald-700 mt-2">Ready to review · {(input.size/1024/1024).toFixed(2)} MB</p>}
          <fieldset className="mt-6 space-y-2" disabled={loading}>
            <legend className="text-sm font-semibold mb-2">Review method</legend>
            {[['ai','AI review','Extract text in your browser and send only the extracted text to Gemini for feedback. Document checks are a backup.'],['local','Private résumé checks','Analyze text in your browser without uploading your PDF.']].map(([value,label,description])=>(
              <label key={value} className={'flex items-start gap-3 border rounded-lg p-3 cursor-pointer '+(mode===value?'border-emerald-500 bg-emerald-50':'border-slate-200')}>
                <input className="mt-1 accent-emerald-600" type="radio" name="review-mode" value={value} checked={mode===value} onChange={()=>{setMode(value);setError('');}} disabled={value==='local'&&!premium}/>
                <span><span className="block text-sm font-medium">{label}</span><span className="block mt-0.5 text-xs text-slate-500">{description}</span>{value==='local'&&!premium&&isLoaded&&<span className="block text-xs text-slate-500 mt-1">Premium required</span>}</span>
              </label>
            ))}
          </fieldset>
          <button disabled={loading||!input} className="w-full mt-6 flex justify-center items-center gap-2 bg-gradient-to-r from-emerald-500 to-cyan-600 text-white px-4 py-3 rounded-lg text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer">
            {loading?<span className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"/>:<FileText className="w-5 h-5"/>}
            {loading?'Reviewing…':'Review Resume'}
          </button>
          {loading&&<p className="text-xs text-slate-500 mt-3" role="status">{stage}</p>}
          {error&&<div role="alert" className="mt-4 flex gap-2 p-3 rounded-lg bg-red-50 text-red-800 text-sm"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5"/><div>{error}{mode==='ai'&&premium&&<p className="mt-2">You can also select Private résumé checks to review a readable PDF without Gemini.</p>}</div></div>}
        </form>
        <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 min-h-96">
          <div className="flex flex-wrap items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600"/>
            <h2 className="text-xl font-semibold">Analysis Results</h2>
            {result&&<span className={'ml-auto text-xs rounded-full font-medium px-3 py-1 '+(result.mode==='local'?'bg-amber-100 text-amber-800':'bg-emerald-100 text-emerald-800')}>{result.mode==='local'?'Rule-based checks':'AI review'}</span>}
          </div>
          {result?<>
            {result.warning&&<div role="status" className="flex gap-2 bg-amber-50 text-amber-900 text-sm rounded-lg p-3 mt-4"><ShieldCheck className="w-5 h-5 shrink-0"/><p>{result.warning}</p></div>}
            <div className="reset-tw mt-4 text-sm leading-relaxed break-words"><Markdown>{result.content}</Markdown></div>
            <TextResultActions content={result.content}/>
          </>:<div className="flex flex-col items-center justify-center gap-4 py-24 text-slate-400 text-sm text-center"><FileText className="w-10 h-10"/><p>{loading?stage:'Choose a résumé and start your review.'}</p></div>}
        </section>
      </div>
    </div>
  );
}
