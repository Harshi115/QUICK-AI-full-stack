import sql from '../configs/db.js';
import {AppError,databaseError,sendError} from '../services/errors.js';
export function createUserControllers(query=sql){
  return {
    getUserCreations:async(req,res)=>{try{const {userId}=req.auth();const creations=await query`SELECT * FROM creations WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 200`;res.json({success:true,creations});}catch(e){sendError(res, e instanceof AppError?e:databaseError());}},
    getPublishedCreations:async(req,res)=>{try{const creations=await query`SELECT id,prompt,content,type,created_at,COALESCE(likes,ARRAY[]::text[]) AS likes FROM creations WHERE publish = true AND type = 'image' ORDER BY created_at DESC LIMIT 200`;res.json({success:true,creations});}catch(e){sendError(res,e instanceof AppError?e:databaseError());}},
    toggleLikeCreation:async(req,res)=>{try{
      const {userId}=req.auth();const id=req.body?.id;
      if(typeof id!=='number'&&typeof id!=='string'||!/^\d+$/.test(String(id)))throw new AppError(400,'Invalid creation identifier.','INVALID_INPUT');
      const [row]=await query`UPDATE creations SET likes = CASE WHEN ${userId} = ANY(COALESCE(likes,ARRAY[]::text[])) THEN array_remove(COALESCE(likes,ARRAY[]::text[]),${userId}) ELSE array_append(COALESCE(likes,ARRAY[]::text[]),${userId}) END WHERE id = ${id} AND publish = true AND type = 'image' RETURNING likes`;
      if(!row)throw new AppError(404,'Published image not found.','NOT_FOUND');
      res.json({success:true,likes:row.likes,message:row.likes.includes(userId)?'Creation liked':'Creation unliked'});
    }catch(e){sendError(res,e instanceof AppError?e:databaseError());}}
  };
}
export const {getUserCreations,getPublishedCreations,toggleLikeCreation}=createUserControllers();
