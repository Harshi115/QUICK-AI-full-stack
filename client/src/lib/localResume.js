import { analyzeResume } from './resumeAnalysis.js';
export async function readPdfText(file){
 if(!file||file.size>4*1024*1024)throw new Error('Choose a PDF up to 4 MB.');
 const [pdfjs,worker]=await Promise.all([import('pdfjs-dist'),import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
 pdfjs.GlobalWorkerOptions.workerSrc=worker.default;
 const data=new Uint8Array(await file.arrayBuffer());
 if(new TextDecoder().decode(data.subarray(0,5))!=='%PDF-')throw new Error('Choose a valid PDF file.');
 let task;
 try{
  task=pdfjs.getDocument({data,isEvalSupported:false,disableFontFace:true,useSystemFonts:false,enableXfa:false});
  const pdf=await task.promise;
  if(pdf.numPages>10)throw new Error('Choose a résumé with 10 pages or fewer.');
  const pages=[];let size=0;
  for(let i=1;i<=pdf.numPages;i++){
   const page=await pdf.getPage(i);
   const content=await page.getTextContent();
   const text=content.items.map(item=>typeof item.str==='string'?item.str+(item.hasEOL?'\n':' '):'').join('');
   size+=text.length;
   if(size>60000)throw new Error('The résumé contains too much text. Export a shorter PDF.');
   pages.push(text);
  }
  const text=pages.join('\n\n').trim();
  if(text.replace(/\s/g,'').length<40)throw new Error('This PDF has too little selectable text. Export a text-based PDF.');
  return {text,pageCount:pdf.numPages};
 }catch(error){
  if(error?.name==='PasswordException')throw new Error('This PDF is password-protected. Please export an unlocked copy.');
  if(error?.message?.includes('résumé')||error?.message?.includes('selectable text'))throw error;
  throw new Error('Could not read this PDF in your browser. Try an unlocked, text-based PDF.');
 }finally{if(task)await task.destroy().catch(()=>{});}
}

export async function reviewPdfLocally(file){
 const {text,pageCount}=await readPdfText(file);
 return analyzeResume(text,{pageCount});
}
