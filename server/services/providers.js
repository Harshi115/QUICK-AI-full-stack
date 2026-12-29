import 'dotenv/config';
import OpenAI from 'openai';
import axios from 'axios';
import { v2 as cloudinary } from 'cloudinary';
import pdf from 'pdf-parse/lib/pdf-parse.js';
import { AppError,providerError } from './errors.js';
const requireConfig=(name,label)=>{const key=process.env[name]?.trim();if(!key)throw new AppError(503,label+' is not configured.','PROVIDER_CONFIG');return key;};
export const configured=()=>({
  gemini:!!process.env.GEMINI_API_KEY?.trim(),
  clipdrop:!!process.env.CLIPDROP_API_KEY?.trim(),
  cloudinary: ['CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET'].every(k=>!!process.env[k]?.trim()),
  clerk:['CLERK_PUBLISHABLE_KEY','CLERK_SECRET_KEY'].every(k=>!!process.env[k]?.trim())
});
export async function generateText(prompt,maxTokens){
  const apiKey=requireConfig('GEMINI_API_KEY','Gemini');
  const client=new OpenAI({apiKey,baseURL:'https://generativelanguage.googleapis.com/v1beta/openai/',timeout:45000,maxRetries:0});
  // Retain the configured Gemini model; the fallback is only for a model-not-found response.
  const preferred=process.env.GEMINI_MODEL?.trim()||'gemini-3.8-flash';
  const models=[...new Set([preferred,'gemini-3.6-flash'])];
  for(let i=0;i<models.length;i++){
    try{
      const result=await client.chat.completions.create({model:models[i],messages:[{role:'user',content:prompt}],max_tokens:maxTokens,temperature:0.7,reasoning_effort:'none'});
      const content=result.choices?.[0]?.message?.content;
      if(typeof content!=='string'||!content.trim())throw new AppError(422,'Gemini returned no text. Try a more specific prompt.','EMPTY_RESULT');
      return content.trim();
    }catch(error){
      if(Number(error?.status)===404&&i<models.length-1)continue;
      throw providerError('Gemini',error);
    }
  }
}
function checkCloudinary(){
  if(!configured().cloudinary)throw new AppError(503,'Cloudinary is not configured.','PROVIDER_CONFIG');
}
export function uploadImage(buffer,options={}){
  checkCloudinary();
  return new Promise((resolve,reject)=>{
    cloudinary.uploader.upload_stream({resource_type:'image',folder:'quickai',timeout:45000,...options},(error,result)=>{
      if(error)return reject(providerError('Cloudinary',error));
      if(!result?.secure_url)return reject(new AppError(503,'Cloudinary returned no image URL.','EMPTY_RESULT'));
      resolve(result);
    }).end(buffer);
  });
}
export async function createImage(prompt){
  checkCloudinary();
  const key=requireConfig('CLIPDROP_API_KEY','Clipdrop');
  const form=new FormData();form.append('prompt',prompt);
  let response;
  try{
    response=await axios.post('https://clipdrop-api.co/text-to-image/v1',form,{headers:{'x-api-key':key},responseType:'arraybuffer',timeout:45000,maxContentLength:20*1024*1024});
  }catch(error){throw providerError('Clipdrop',error);}
  const type=response.headers?.['content-type']||'';
  if(!type.toLowerCase().startsWith('image/')||!response.data?.byteLength)throw new AppError(503,'Clipdrop did not return an image.','EMPTY_RESULT');
  return (await uploadImage(Buffer.from(response.data))).secure_url;
}
export async function transformImage(buffer,object){
  const effect=object?'gen_remove:prompt_('+object+')':'background_removal';
  // Eager generation returns the processed derivative, never the original.
  const result=await uploadImage(buffer,{eager:[{effect,format:'png'}],eager_async:false});
  const eager=result.eager?.[0];
  if(!eager?.secure_url||eager.status==='pending')throw new AppError(503,'The image transformation is not ready. Check Cloudinary generative features or retry later.','PROCESSING');
  return eager.secure_url;
}
export async function extractPdf(buffer){
  try{
    const parsed=await pdf(buffer);
    const content=parsed.text?.trim();
    if(!content)throw new AppError(422,'This PDF has no selectable text. Export a text-based résumé instead of a scanned image.','EMPTY_PDF');
    return content.slice(0,30000);
  }catch(error){if(error instanceof AppError)throw error;throw new AppError(422,'Could not read this PDF. Try an unlocked, text-based PDF.','INVALID_PDF');}
}
