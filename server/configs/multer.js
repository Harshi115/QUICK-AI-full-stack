import multer from 'multer';
import {MAX_FILE_BYTES} from '../services/validation.js';
import {AppError} from '../services/errors.js';
const allowed=new Set(['image/png','image/jpeg','image/webp','application/pdf']);
export const upload=multer({
  storage:multer.memoryStorage(),limits:{fileSize:MAX_FILE_BYTES,files:1,fields:4,fieldSize:4096,parts:5},
  fileFilter(req,file,cb){if(!allowed.has(file.mimetype))return cb(new AppError(400,'Choose a JPG, PNG, WEBP or PDF file.','INVALID_FILE'));cb(null,true);}
});
