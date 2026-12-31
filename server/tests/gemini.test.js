import test from 'node:test';
import assert from 'node:assert/strict';
import {createGeminiGenerator} from '../services/providers.js';

const reply=(text='Generated response')=>({data:{candidates:[{finishReason:'STOP',content:{parts:[{text}]}}]}});
const fail=(status,details=[])=>Object.assign(new Error('raw error with private value'),{response:{status,data:{error:{details}}}});
test('Gemini uses native generateContent with model-supported low thinking',async()=>{
  const requests=[];
  const gen=createGeminiGenerator({apiKey:'test-only-key',model:'gemini-3.8-flash',post:async(...args)=>{requests.push(args);return reply()}});
  assert.equal(await gen('Review resume',1800),'Generated response');
  const [url,body,options]=requests[0];
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent');
  assert.deepEqual(body.contents,[{role:'user',parts:[{text:'Review resume'}]}]);
  assert.deepEqual(body.generationConfig.thinkingConfig,{thinkingLevel:'LOW',includeThoughts:false});
  assert.ok(body.generationConfig.maxOutputTokens>1800);
  assert.equal(options.headers['x-goog-api-key'],'test-only-key');
  assert.ok(!url.includes('test-only-key'));
});
test('unsupported model falls back to Flash-Lite on 404',async()=>{
  const urls=[];
  const gen=createGeminiGenerator({apiKey:'test',model:'unavailable-model',post:async(url)=>{urls.push(url);if(urls.length===1)throw fail(404);return reply('Fallback response')}});
  assert.equal(await gen('Test',800),'Fallback response');
  assert.match(urls[1],/gemini-3\.5-flash-lite:generateContent$/);
});
test('invalid key 400 is reported as credential failure, no retry or leakage',async()=>{
  let attempts=0;
  const gen=createGeminiGenerator({apiKey:'test',post:async()=>{attempts++;throw fail(400,[{reason:'API_KEY_INVALID'}])}});
  await assert.rejects(gen('Test',800),err=>err.code==='PROVIDER_AUTH'&&!err.message.includes('private value'));
  assert.equal(attempts,1);
});
test('plain 400 retries once; quota 429 does not switch models',async()=>{
  for(const status of [400,429]){
    let attempts=0;
    const gen=createGeminiGenerator({apiKey:'test',post:async()=>{attempts++;throw fail(status)}});
    await assert.rejects(gen('Test',800),err=>err.code===(status===400?'INVALID_PROVIDER_INPUT':'RATE_LIMIT'));
    assert.equal(attempts,status===400?2:1);
  }
});
test('native output assembles text parts and excludes thought summaries',async()=>{
 const gen=createGeminiGenerator({apiKey:'test',post:async()=>({data:{candidates:[{finishReason:'STOP',content:{parts:[{text:'private thought',thought:true},{text:'Heading'},{text:'Details'}]}}]}})});
 assert.equal(await gen('Test',800),'Heading\nDetails');
});
test('blocked or empty responses are not reported as a successful creation',async()=>{
 const blocked=createGeminiGenerator({apiKey:'test',post:async()=>({data:{promptFeedback:{blockReason:'SAFETY'}}})});
 const empty=createGeminiGenerator({apiKey:'test',post:async()=>reply('')});
 await assert.rejects(blocked('Test',800),{code:'CONTENT_BLOCKED'});
 await assert.rejects(empty('Test',800),{code:'EMPTY_RESULT'});
});
test('partial answers are visibly labeled',async()=>{
 const gen=createGeminiGenerator({apiKey:'test',post:async()=>({data:{candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'Partial'}]}}]}})});
 assert.match(await gen('Test',800),/output limit/);
});

test('rejected parameters recover using a simpler fallback request',async()=>{
 const requests=[];
 const gen=createGeminiGenerator({apiKey:'test',post:async(url,body)=>{requests.push({url,body});if(requests.length===1)throw fail(400);return reply('Actual fallback result')}});
 assert.equal(await gen('Review resume',1800),'Actual fallback result');
 assert.match(requests[1].url,/flash-lite:generateContent$/);
 assert.equal(requests[1].body.generationConfig.thinkingConfig,undefined);
});

test('temporary provider failure recovers on fallback, without leaking errors',async()=>{
 const urls=[];
 const gen=createGeminiGenerator({apiKey:'test',post:async(url)=>{urls.push(url);if(urls.length===1)throw fail(503);return reply('Recovered')}});
 assert.equal(await gen('Test',800),'Recovered');
 assert.match(urls[1],/flash-lite:generateContent$/);
});
