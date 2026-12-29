import 'dotenv/config';
import {neon} from '@neondatabase/serverless';
import {databaseError} from '../services/errors.js';
let client;
export default function sql(strings,...values){
  const url=process.env.DATABASE_URL?.trim();
  if(!url)throw databaseError();
  client ||= neon(url);
  return client(strings,...values);
}
export async function checkDatabase(){
  if(!process.env.DATABASE_URL?.trim())return 'not_configured';
  try {
    const rows=await sql`SELECT to_regclass('public.creations') IS NOT NULL AS ready`;
    return rows[0]?.ready?'connected':'schema_missing';
  }catch{return 'unavailable';}
}
