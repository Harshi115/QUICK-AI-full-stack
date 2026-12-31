import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeResume} from '../services/resumeAnalysis.js';
import {analyzeResume as analyzeClient} from '../../client/src/lib/resumeAnalysis.js';
import {createControllers} from '../controllers/aiController.js';
import {AppError} from '../services/errors.js';

const sample='Demo Person\ndemo@example.test | +1 555 010 1234\nhttps://github.com/demo\nEducation\nComputer Science\nSkills\nPython, React, PostgreSQL\nProjects\nBuilt a web app and reduced response time by 30%.';
const file={buffer:Buffer.from('%PDF-1.5'),mimetype:'application/pdf',size:8};
const res=()=>({statusCode:200,status(n){this.statusCode=n;return this},json(body){this.body=body;return this}});

test('real evidence-based résumé checks and client/server parity',()=>{
 const result=analyzeResume(sample);
 assert.equal(result,analyzeClient(sample));
 assert.match(result,/Education, Skills, Projects/);
 assert.match(result,/Quantified-result patterns:\*\* 1/);
 assert.match(result,/Python, React, PostgreSQL/);
 assert.match(result,/7 of 7 signals/);
 assert.doesNotMatch(result,/demo@example\.test|555 010/);
 assert.match(result,/not an AI review, ATS score/);
 assert.throws(()=>analyzeResume(''),/selectable text/);
});

test('premium user receives genuine rule-based results on Gemini failure, saved privately',async()=>{
 const saves=[];
 const controllers=createControllers({extractPdf:async()=>sample,generateText:async()=>{throw new AppError(422,'provider bad request','INVALID_PROVIDER_INPUT')},save:async record=>saves.push(record)});
 const r=res();
 await controllers.resumeReview({auth:()=>({userId:'test'}),plan:'premium',file},r);
 assert.equal(r.body.success,true);
 assert.equal(r.body.mode,'local');
 assert.match(r.body.content,/7 of 7 signals/);
 assert.match(r.body.warning,/not an AI-generated review/);
 assert.equal(saves.length,1);
 assert.equal(saves[0].publish,false);
 const denied=res();
 await controllers.resumeReview({auth:()=>({userId:'test'}),plan:'free',file},denied);
 assert.equal(denied.statusCode,403);
 assert.equal(saves.length,1);
});

test('blocked content is not silently routed to fallback',async()=>{
 const c=createControllers({extractPdf:async()=>sample,generateText:async()=>{throw new AppError(422,'blocked','CONTENT_BLOCKED')},save:async()=>assert.fail('not saved')});
 const r=res();
 await c.resumeReview({auth:()=>({userId:'test'}),plan:'premium',file},r);
 assert.equal(r.body.code,'CONTENT_BLOCKED');
});


test('browser-extracted résumé text receives an AI review without invoking the legacy PDF parser',async()=>{
 const saved=[];
 const c=createControllers({extractPdf:async()=>assert.fail('legacy parser must not run'),generateText:async(prompt)=>{assert.ok(prompt.includes(sample));return 'Real provider feedback';},save:async(value)=>saved.push(value)});
 const r=res();
 await c.resumeReview({auth:()=>({userId:'test'}),plan:'premium',body:{resumeText:sample,pageCount:1}},r);
 assert.equal(r.body.success,true);
 assert.equal(r.body.mode,'ai');
 assert.equal(r.body.content,'Real provider feedback');
 assert.equal(saved[0].publish,false);
 for(const body of [{resumeText:'short',pageCount:1},{resumeText:'X'.repeat(30001),pageCount:1},{resumeText:sample,pageCount:11},{resumeText:sample,pageCount:'1'},{resumeText:123,pageCount:1}]){
  const invalid=res();await c.resumeReview({auth:()=>({userId:'test'}),plan:'premium',body},invalid);assert.equal(invalid.body.success,false);assert.ok([400,422].includes(invalid.statusCode));
 }
 assert.equal(saved.length,1);
});
