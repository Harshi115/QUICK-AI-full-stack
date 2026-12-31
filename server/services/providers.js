import 'dotenv/config';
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
const GEMINI_ENDPOINT='https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_GEMINI_MODEL='gemini-3.8-flash';
const FALLBACK_GEMINI_MODEL='gemini-3.5-flash-lite';
function geminiError(error){
  if(error instanceof AppError)return error;
  const response=error?.response;
  const info=response?.data?.error;
  const reasons=Array.isArray(info?.details)?info.details.map(d=>d?.reason):[];
  const status=Number(response?.status||error?.status||0);
  // Never include a raw provider error, request, API key, or résumé in logs or responses.
  if(reasons.some(r=>['API_KEY_INVALID','API_KEY_EXPIRED','API_KEY_SERVICE_BLOCKED','API_KEY_IP_ADDRESS_BLOCKED','API_KEY_HTTP_REFERRER_BLOCKED'].includes(r))||status===401||/api key (?:not valid|invalid|expired|was reported as leaked)/i.test(info?.message||'')){
    console.warn('Gemini credential rejected',status);
    return new AppError(503,'Gemini rejected the server API key. The project owner needs to update or authorize GEMINI_API_KEY.','PROVIDER_AUTH');
  }
  if(info?.status==='FAILED_PRECONDITION'||reasons.includes('BILLING_DISABLED')){
    console.warn('Gemini account prerequisite not met',status);
    return new AppError(503,'Gemini account access is restricted. Check the Google AI Studio project, region or billing settings.','PROVIDER_ACCOUNT');
  }
  if(status===404)return new AppError(503,'The configured Gemini models are unavailable for this API key. Check the model access in Google AI Studio.','MODEL_UNAVAILABLE');
  if(status===400){
    console.warn('Gemini rejected request parameters',status);
    return new AppError(422,'Gemini rejected the generation request. Try a shorter input; if it persists, check Gemini model configuration.','INVALID_PROVIDER_INPUT');
  }
  return providerError('Gemini',error);
}
export function createGeminiGenerator({post=(...args)=>axios.post(...args),apiKey,model}={}){
  return async function generateText(prompt,maxTokens){
    const key=apiKey||requireConfig('GEMINI_API_KEY','Gemini');
    const preferred=(model||process.env.GEMINI_MODEL?.trim()||DEFAULT_GEMINI_MODEL).replace(/^models\//,'');
    if(!/^[a-zA-Z0-9._-]+$/.test(preferred))throw new AppError(503,'The Gemini model configuration is invalid.','PROVIDER_CONFIG');
    // Retry once on model or transient service problems, never on credential/quota failures.
    const models=[...new Set([preferred,FALLBACK_GEMINI_MODEL])];
    const outputBudget=Math.max(1024,Math.min(16384,Math.ceil(Number(maxTokens)||1800)+1536));
    for(let i=0;i<models.length;i++){
      const selected=models[i];
      try{
        // Native Gemini REST API: Gemini 3.8 supports LOW, MEDIUM, HIGH, not disabled reasoning.
        // For custom/older models leave the model's default thinking setting intact.
        const generationConfig={maxOutputTokens:outputBudget};
        if(i===0&&selected!==FALLBACK_GEMINI_MODEL&&/^gemini-(3\.|4-|helium)/.test(selected))generationConfig.thinkingConfig={thinkingLevel:'LOW',includeThoughts:false};
        const result=await post(GEMINI_ENDPOINT+'/'+encodeURIComponent(selected)+':generateContent',{
          contents:[{role:'user',parts:[{text:prompt}]}],
          generationConfig
        },{headers:{'x-goog-api-key':key,'Content-Type':'application/json'},timeout:20000,maxContentLength:2*1024*1024});
        const data=result?.data;
        const candidate=data?.candidates?.[0];
        if(data?.promptFeedback?.blockReason||['SAFETY','RECITATION','BLOCKLIST','PROHIBITED_CONTENT','SPII'].includes(candidate?.finishReason)){
          throw new AppError(422,'Gemini could not return content for this input. Try rephrasing or removing sensitive details.','CONTENT_BLOCKED');
        }
        const content=(candidate?.content?.parts||[]).filter(p=>typeof p.text==='string'&&!p.thought).map(p=>p.text).join('\n').trim();
        if(!content)throw new AppError(422,'Gemini returned no text. Try a shorter or more specific input.','EMPTY_RESULT');
        return candidate?.finishReason==='MAX_TOKENS'?content+'\n\n*Result reached the output limit; try a shorter request for a complete answer.*':content;
      }catch(error){
        const mapped=geminiError(error);
        if(i<models.length-1&&['MODEL_UNAVAILABLE','INVALID_PROVIDER_INPUT','PROVIDER_UNAVAILABLE','TIMEOUT'].includes(mapped.code))continue;
        throw mapped;
      }
    }
  };
}
export const generateText=createGeminiGenerator();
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
export function createImageTransformer({upload=uploadImage,makeUrl=(...args)=>cloudinary.url(...args)}={}){
  return async function transformImage(buffer,object){
    // For a single phrase Cloudinary expects a URL-encoded prompt, not a multi-prompt list.
    // raw_transformation avoids the SDK's expression normalization of spaces to underscores.
    const transformation=object?{raw_transformation:'e_gen_remove:prompt_'+encodeURIComponent(object).replace(/'/g,'%27')}:{effect:'background_removal'};
    // Cloudinary may need additional time for an eager generative derivative.
    // Return only a derivative URL and let the browser retry the same preview.
    const result=await upload(buffer,{eager:[{...transformation,format:'png'}],eager_async:true});
    const eager=result.eager?.[0];
    if(['failed','error'].includes(eager?.status))throw new AppError(503,'Cloudinary could not complete the transformation. Check the image or account features.','PROVIDER_UNAVAILABLE');
    const derivative=eager?.secure_url||(result.public_id?makeUrl(result.public_id,{secure:true,resource_type:'image',version:result.version,format:'png',transformation:[transformation]}):null);
    if(!derivative||derivative===result.secure_url)throw new AppError(503,'Cloudinary did not return a processed image link.','EMPTY_RESULT');
    return derivative;
  };
}
export const transformImage=createImageTransformer();
export async function extractPdf(buffer){
  try{
    const parsed=await pdf(buffer);
    const content=parsed.text?.trim();
    if(!content)throw new AppError(422,'This PDF has no selectable text. Export a text-based résumé instead of a scanned image.','EMPTY_PDF');
    return content.slice(0,30000);
  }catch(error){if(error instanceof AppError)throw error;throw new AppError(422,'Could not read this PDF. Try an unlocked, text-based PDF.','INVALID_PDF');}
}
