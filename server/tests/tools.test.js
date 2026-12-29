import test from 'node:test';
import assert from 'node:assert/strict';
import {createControllers} from '../controllers/aiController.js';
import {createUserControllers} from '../controllers/userController.js';
import {createAuth,requireSession} from '../middlewares/auth.js';
import {AppError,providerError} from '../services/errors.js';
import {objectPrompt,validateFile,MAX_FILE_BYTES} from '../services/validation.js';
import app from '../server.js';
const response=()=>({statusCode:200,status(n){this.statusCode=n;return this},json(data){this.body=data;return this}});
const png=Buffer.from([137,80,78,71,13,10,26,10,0,0]);
const pdf=Buffer.from('%PDF-1.5');
const file=(buffer,mimetype)=>({buffer,mimetype,size:buffer.length});
const req=(body={},extra={})=>({auth:()=>({userId:'test-user'}),plan:'premium',free_usage:0,body,...extra});
const fixtures=()=>{
 const saves=[],increments=[],calls=[];
 const controllers=createControllers({generateText:async(p,n)=>{calls.push({p,n});return 'Test result'},createImage:async()=> 'https://example.com/generated.png',transformImage:async(b,o)=>{calls.push(o);return 'https://example.com/processed.png'},extractPdf:async()=> 'Resume contents',save:async(c)=>saves.push(c),increment:async(...a)=>increments.push(a)});
 return {saves,increments,calls,controllers};
};
for(const [method,body,upload,type] of [
 ['generateArticle',{prompt:'Topic',length:800},null,'article'],
 ['generateBlogTitle',{prompt:'Keyword'},null,'blog-title'],
 ['generateImage',{prompt:'A mountain',publish:true},null,'image'],
 ['removeImageBackground',{},file(png,'image/png'),'image'],
 ['removeImageObject',{object:'red car'},file(png,'image/png'),'image'],
 ['resumeReview',{},file(pdf,'application/pdf'),'resume-review']
]){
 test(method+' returns provider result and saves creation',async()=>{
  const {controllers,saves}=fixtures(),res=response();
  await controllers[method](req(body,{file:upload}),res);
  assert.equal(res.body.success,true);
  assert.equal(res.body.saved,true);
  assert.equal(saves[0].type,type);
  assert.equal(saves[0].publish,method==='generateImage');
 });
}
test('free limit and premium gates prevent provider calls',async()=>{
 const {controllers,calls}=fixtures();
 let res=response();await controllers.generateArticle(req({prompt:'Topic',length:800},{plan:'free',free_usage:10}),res);assert.equal(res.statusCode,429);
 res=response();await controllers.generateImage(req({prompt:'A mountain'},{plan:'free'}),res);assert.equal(res.statusCode,403);assert.equal(calls.length,0);
});
test('free result updates usage',async()=>{
 const {controllers,increments}=fixtures(),res=response();await controllers.generateBlogTitle(req({prompt:'Topic'},{plan:'free',free_usage:2}),res);
 assert.deepEqual(increments,[['test-user',3]]);
});
test('save failure does not discard successful result',async()=>{
 const c=createControllers({generateText:async()=> 'Generated!',save:async()=>{throw Error('database failure')}});
 const r=response();await c.generateArticle(req({prompt:'Topic',length:800}),r);
 assert.equal(r.body.success,true);assert.equal(r.body.saved,false);assert.ok(r.body.warning);
});
test('invalid uploads, sizes and object prompts rejected',()=>{
 assert.equal(objectPrompt(' red   car '),'red car');
 assert.throws(()=>objectPrompt('x(y)'),AppError);
 assert.throws(()=>validateFile(file(pdf,'image/png'),'image'),AppError);
 assert.throws(()=>validateFile({...file(png,'image/png'),size:MAX_FILE_BYTES+1},'image'),AppError);
 assert.equal(validateFile(file(png,'image/png'),'image').buffer,png);
});
test('missing session returns 401',()=>{
 const r=response();requireSession({auth:()=>({})},r,()=>assert.fail('should not proceed'));assert.equal(r.statusCode,401);
});
test('free user plan reads existing usage, premium skips it',async()=>{
 let reads=0;const middleware=createAuth(async()=>{reads++;return {privateMetadata:{free_usage:4}}});
 const free=req({}, {auth:()=>({userId:'test-user',has:()=>false})});
 await middleware(free,response(),()=>{});assert.equal(free.free_usage,4);
 const premium=req({}, {auth:()=>({userId:'test-user',has:()=>true})});
 await middleware(premium,response(),()=>{});assert.equal(premium.plan,'premium');assert.equal(reads,1);
});
test('private or missing images cannot be liked',async()=>{
 let sql='';const c=createUserControllers(async(strings)=>{sql=strings.join('?');return []});
 const r=response();await c.toggleLikeCreation(req({id:1}),r);assert.equal(r.statusCode,404);assert.match(sql,/publish = true AND type = 'image'/);assert.match(sql,/COALESCE/);
});
test('provider errors sanitized',()=>{
 const e=providerError('Gemini',{status:401,message:'secret'});assert.equal(e.status,503);assert.ok(!e.message.includes('secret'));
});
test('HTTP root and readiness route are reachable',async()=>{
 const server=app.listen(0);
 try{
  const root='http://127.0.0.1:'+server.address().port;
  assert.equal((await fetch(root)).status,200);
  const health=await fetch(root+'/health');assert.ok([200,503].includes(health.status));assert.ok((await health.json()).database);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
});
