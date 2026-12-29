import { AppError } from './errors.js';
export const MAX_FILE_BYTES=4*1024*1024;
export function textInput(value,name,max=2000){
  if(typeof value!=='string'||!value.trim()) throw new AppError(400,name+' is required.','INVALID_INPUT');
  if(value.trim().length>max) throw new AppError(400,name+' must be '+max+' characters or fewer.','INVALID_INPUT');
  return value.trim();
}
export function articleTokens(length) {
  const n=Number(length);
  if(![800,1200,1600].includes(n)) throw new AppError(400,'Choose a valid article length.','INVALID_INPUT');
  return Math.ceil(n*2.3);
}
export function objectPrompt(value) {
  const prompt=textInput(value,'Object description',100);
  if(!/^[\p{L}\p{N}\s'-]+$/u.test(prompt)) throw new AppError(400,'Describe an object using letters, numbers and spaces.','INVALID_INPUT');
  return prompt.replace(/\s+/g,' ');
}
export function validateFile(file,kind) {
  if(!file?.buffer||!file.size) throw new AppError(400,'Choose a '+(kind==='pdf'?'PDF résumé':'JPG, PNG or WEBP image')+'.','INVALID_FILE');
  if(file.size>MAX_FILE_BYTES) throw new AppError(413,'File must be 4 MB or smaller.','FILE_TOO_LARGE');
  const b=file.buffer;
  const pdf=b.subarray(0,5).toString()==='%PDF-';
  const png=b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpeg=b[0]===255&&b[1]===216&&b[2]===255;
  const webp=b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP';
  if(kind==='pdf'&&file.mimetype==='application/pdf'&&pdf) return file;
  if(kind==='image'&&((file.mimetype==='image/png'&&png)||(file.mimetype==='image/jpeg'&&jpeg)||(file.mimetype==='image/webp'&&webp))) return file;
  throw new AppError(400,'Invalid file format. Upload a '+(kind==='pdf'?'PDF résumé':'JPG, PNG or WEBP image')+'.','INVALID_FILE');
}
