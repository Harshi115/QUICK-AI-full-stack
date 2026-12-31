import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {clerkMiddleware} from '@clerk/express';
import {pathToFileURL} from 'node:url';
import aiRouter from './routes/aiRoutes.js';
import userRouter from './routes/userRoutes.js';
import connectCloudinary from './configs/cloudinary.js';
import {checkDatabase} from './configs/db.js';
import {configured} from './services/providers.js';
import {requireSession} from './middlewares/auth.js';
import {AppError,sendError} from './services/errors.js';

const app=express();
app.disable('x-powered-by');
await connectCloudinary();
const allowed=(process.env.FRONTEND_ORIGIN||'https://quick-ai-full-stack-4aae.vercel.app,http://localhost:5173').split(',').map(s=>s.trim());
// Existing deployments may use multiple domains. Restrict only when explicitly configured.
app.use(cors(process.env.FRONTEND_ORIGIN?{origin:(origin,cb)=>cb(null,!origin||allowed.includes(origin))}:{}));
// Only résumé review needs a larger JSON limit, for bounded Unicode PDF text.
app.use('/api/ai/resume-review',express.json({limit:'192kb'}));
app.use(express.json({limit:'64kb'}));
app.get('/',(req,res)=>res.send('Server is Live!'));
app.get('/health',async(req,res)=>{
  const database=await Promise.race([checkDatabase(),new Promise(resolve=>setTimeout(()=>resolve('unavailable'),5000))]);
  const services=configured();
  res.status(database==='connected'&&Object.values(services).every(Boolean)?200:503).json({status:database==='connected'&&Object.values(services).every(Boolean)?'ok':'degraded',database,services:Object.fromEntries(Object.entries(services).map(([k,v])=>[k,v?'configured':'not_configured']))});
});
app.use('/api',(req,res,next)=>{
  if(!configured().clerk)return sendError(res,new AppError(503,'Authentication is not configured.','PROVIDER_CONFIG'));
  next();
},clerkMiddleware(),requireSession);
app.use('/api/ai',aiRouter);
app.use('/api/user',userRouter);
app.use((req,res)=>res.status(404).json({success:false,message:'Endpoint not found.'}));
app.use((err,req,res,next)=>{
  if(res.headersSent)return next(err);
  if(err.code==='LIMIT_FILE_SIZE')return sendError(res,new AppError(413,'File must be 4 MB or smaller.','FILE_TOO_LARGE'));
  if(err.code?.startsWith('LIMIT_'))return sendError(res,new AppError(400,'Invalid upload. Choose one file.','INVALID_FILE'));
  if(err.type==='entity.too.large')return sendError(res,new AppError(413,'Request is too large.','INVALID_INPUT'));
  if(err instanceof SyntaxError&&err.status===400)return sendError(res,new AppError(400,'Invalid request body.','INVALID_INPUT'));
  sendError(res,err);
});
if(process.env.VERCEL!=='1'&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const PORT=process.env.PORT||3000;
  app.listen(PORT,()=>console.log('Server is running on port',PORT));
}
export default app;
