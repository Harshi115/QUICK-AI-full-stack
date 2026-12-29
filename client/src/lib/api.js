import axios from 'axios';
import toast from 'react-hot-toast';

const api=axios.create({baseURL:import.meta.env.VITE_BASE_URL,timeout:100000});
api.interceptors.request.use(config=>{
  if(!config.baseURL)throw new Error('API URL is not configured. Set VITE_BASE_URL in the frontend deployment.');
  if(/Bearer (null|undefined|\s*)$/.test(config.headers?.Authorization||''))throw new Error('Your session expired. Sign in again.');
  return config;
});
export function formatApiError(error){
  const message=error.response?.data?.message;
  if(typeof message==='string'&&message.trim())return message;
  if(error.response?.status===413)return 'File is too large. Choose a file under 4 MB.';
  if(error.response?.status===401)return 'Your session expired. Sign in again.';
  if(error.response?.status===429)return 'Rate limit reached. Please wait and try again.';
  if(error.code==='ECONNABORTED'||error.code==='ETIMEDOUT')return 'The service took too long. Try again in a moment.';
  if(error.code==='ERR_NETWORK')return 'Cannot reach QuickAI’s server. Check your connection or try again shortly.';
  return error.message||'Something went wrong. Please try again.';
}
export function showWarning(data){if(data.warning)toast(data.warning,{duration:7000});}
export function chooseFile(event,setFile,pdf=false){
  const file=event.target.files?.[0];
  if(!file){setFile(null);return;}
  const allowed=pdf?['application/pdf']:['image/jpeg','image/png','image/webp'];
  if(!allowed.includes(file.type)||file.size>4*1024*1024||file.size===0){
    event.target.value='';setFile(null);
    toast.error('Choose a '+(pdf?'PDF':'JPG, PNG or WEBP image')+' under 4 MB.');
    return;
  }
  setFile(file);
}
export default api;
