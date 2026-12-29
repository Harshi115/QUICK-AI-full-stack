export class AppError extends Error {
  constructor(status, message, code='REQUEST_FAILED') { super(message); this.status=status; this.code=code; }
}
export function providerError(provider,error) {
  if(error instanceof AppError) return error;
  const status=Number(error?.status||error?.response?.status||error?.http_code||error?.error?.http_code||0);
  // Log only service and status; never prompts, credentials, or provider response bodies.
  console.warn('Provider failure',provider,status||error?.code||'unknown');
  if(status===401||status===403) return new AppError(503,provider+' credentials or account permissions need attention.','PROVIDER_AUTH');
  if(status===402) return new AppError(503,provider+' has no available credits. Ask the project owner to check the account.','PROVIDER_CREDITS');
  if(status===429) return new AppError(429,provider+' rate limit reached. Please try again later.','RATE_LIMIT');
  if(status===423||status===420) return new AppError(503,provider+' is still processing the image. Try again later.','PROCESSING');
  if(status===400||status===422) return new AppError(422,provider+' could not process this request. Check the input or provider configuration.','INVALID_PROVIDER_INPUT');
  if(error?.code==='ECONNABORTED'||error?.code==='ETIMEDOUT'||error?.name==='APIConnectionTimeoutError') return new AppError(504,provider+' took too long to respond. Please try again.','TIMEOUT');
  return new AppError(503,provider+' is temporarily unavailable. Please try again later.','PROVIDER_UNAVAILABLE');
}
export function sendError(res,error) {
  if(error instanceof AppError) return res.status(error.status).json({success:false,message:error.message,code:error.code});
  console.warn('QuickAI request failed',error?.name||'Error',error?.code||'');
  return res.status(500).json({success:false,message:'Something went wrong. Please try again.','code':'INTERNAL_ERROR'});
}
export const databaseError=()=>new AppError(503,'Saved creations are unavailable. Check the database connection and creations table.','DATABASE_UNAVAILABLE');
