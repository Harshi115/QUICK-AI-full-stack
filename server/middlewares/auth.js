import {clerkClient} from '@clerk/express';
import {AppError,providerError,sendError} from '../services/errors.js';
export function requireSession(req,res,next){
  try{const auth=req.auth?.();if(!auth?.userId)return sendError(res,new AppError(401,'Sign in to continue.','UNAUTHENTICATED'));next();}
  catch{return sendError(res,new AppError(401,'Your session expired. Sign in again.','UNAUTHENTICATED'));}
}
export function createAuth(readUser=id=>clerkClient.users.getUser(id)){
  return async (req,res,next)=>{
    try{
      const {userId,has}=req.auth();
      if(!userId)throw new AppError(401,'Sign in to continue.','UNAUTHENTICATED');
      const premium=typeof has==='function'&&has({plan:'premium'});
      req.plan=premium?'premium':'free';
      req.free_usage=0;
      if(!premium){
        const user=await readUser(userId).catch(e=>{throw providerError('Clerk',e);});
        const count=Number(user.privateMetadata?.free_usage||0);
        req.free_usage=Number.isFinite(count)&&count>=0?Math.floor(count):0;
      }
      next();
    }catch(e){sendError(res,e);}
  };
}
export const auth=createAuth();
