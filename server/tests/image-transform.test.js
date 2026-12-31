import test from 'node:test';
import assert from 'node:assert/strict';
import {createImageTransformer} from '../services/providers.js';
import {v2 as cloudinary} from 'cloudinary';

test('pending eager derivative is returned instead of re-uploading',async()=>{
 const derivative='https://res.cloudinary.com/demo/image/upload/e_background_removal/v1/test.png';
 const transform=createImageTransformer({upload:async(_buffer,options)=>{assert.equal(options.eager_async,true);assert.equal(options.eager[0].effect,'background_removal');return {secure_url:'https://res.cloudinary.com/demo/image/upload/v1/test.png',eager:[{status:'pending',secure_url:derivative}]};}});
 assert.equal(await transform(Buffer.from('test')),derivative);
});

test('object removal constructs a derivative when async response has no eager URL',async()=>{
 const derivative='https://res.cloudinary.com/demo/image/upload/e_gen_remove:prompt_blue%20square/v1/test.png';
 const transform=createImageTransformer({upload:async()=>({public_id:'test',version:1,secure_url:'https://res.cloudinary.com/demo/image/upload/v1/test.png'}),makeUrl:(id,options)=>{assert.equal(id,'test');assert.equal(options.transformation[0].raw_transformation,'e_gen_remove:prompt_blue%20square');return derivative;}});
 assert.equal(await transform(Buffer.from('test'),'blue square'),derivative);
});

test('never returns the original image as a successful transformation',async()=>{
 const transform=createImageTransformer({upload:async()=>({secure_url:'https://example.com/original.png',eager:[{secure_url:'https://example.com/original.png'}]})});
 await assert.rejects(transform(Buffer.from('test')),/processed image link/);
});

test('real SDK keeps the documented encoded single-prompt syntax',async()=>{
 const transform=createImageTransformer({upload:async()=>({public_id:'test',version:1,secure_url:'https://res.cloudinary.com/demo/image/upload/v1/test.png'}),makeUrl:(id,options)=>cloudinary.url(id,{...options,cloud_name:'demo',urlAnalytics:false})});
 const url=await transform(Buffer.from('test'),'blue square');
 assert.match(url,/e_gen_remove:prompt_blue%20square\/v1\/test\.png/);
});
