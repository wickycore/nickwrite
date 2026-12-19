import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('./index.js',import.meta.url),'utf8');
const secret='a'.repeat(43)+'=';
const fixture=({workerSecret=secret,brevo='fake-api-key',status=201,providerBody={messageId:'fake-id'},reject=false,now=Date.parse('2026-12-20T00:00:00Z')}={})=>{
 let handler;const calls=[];
 runInNewContext(source,{Date:class extends Date {static now(){return now}},TextEncoder,Uint8Array,crypto,Response,AbortSignal,Promise,Deno:{env:{get:k=>({NICKWRITE_WORKER_SECRET:workerSecret,BREVO_API_KEY:brevo})[k]},serve:fn=>handler=fn},fetch:async(url,opts)=>{calls.push({url,opts});if(reject)throw Error('mock network failure');return {status,json:async()=>providerBody}}});
 const send=async({token=secret,body=JSON.stringify({event:'new_request'}),method='POST',headers={}}={})=>{
 const h=new Headers(headers);if(token!==null)h.set('x-nickwrite-worker-secret',token);
 const res=await handler(new Request('https://example.invalid/test',{method,headers:h,...(method==='POST'?{body}:{})}));
 return {status:res.status,body:await res.json(),cache:res.headers.get('cache-control')};
 };return {send,calls};
};
test('authorized request: sandbox only, fixed recipient, no queue changes',async()=>{const f=fixture();const r=await f.send();assert.equal(r.status,200);assert.deepEqual(r.body,{mode:'sandbox',event:'new_request',providerAccepted:true,delivered:false,queueModified:false});assert.equal(r.cache,'no-store');assert.equal(f.calls.length,1);const p=JSON.parse(f.calls[0].opts.body);assert.equal(f.calls[0].url,'https://api.brevo.com/v3/smtp/email');assert.equal(p.headers['X-Sib-Sandbox'],'drop');assert.equal(p.to[0].email,'wickyme740@gmail.com');assert.equal(f.calls[0].opts.headers['api-key'],'fake-api-key');});
for(const [name,token,opts] of [['missing secret header',null,{}],['wrong same-length secret','b'.repeat(43)+'=',{}],['short secret','short',{}],['oversize secret','a'.repeat(257),{}],['legacy bearer only',null,{headers:{authorization:'Bearer fake-role'}}]]){test(name,async()=>{const f=fixture();assert.equal((await f.send({token,...opts})).status,403);assert.equal(f.calls.length,0);});}
test('missing environment secret fails closed',async()=>{const f=fixture({workerSecret:null});assert.equal((await f.send()).status,403);assert.equal(f.calls.length,0);});
test('weak environment secret fails closed',async()=>{const f=fixture({workerSecret:'weak'});assert.equal((await f.send({token:'weak'})).status,403);assert.equal(f.calls.length,0);});
test('GET is rejected',async()=>{const f=fixture();assert.equal((await f.send({method:'GET'})).status,405);assert.equal(f.calls.length,0);});
test('invalid JSON',async()=>{const f=fixture();assert.equal((await f.send({body:'{'})).status,400);assert.equal(f.calls.length,0);});
test('event allowlist enforced',async()=>{const f=fixture();assert.equal((await f.send({body:JSON.stringify({event:'bogus'})})).status,400);assert.equal(f.calls.length,0);});
test('cannot supply arbitrary destination',async()=>{const f=fixture();assert.equal((await f.send({body:JSON.stringify({event:'new_request',to:'other@example.invalid'})})).status,400);assert.equal(f.calls.length,0);});
test('all seven supported events remain sandbox-only',async()=>{for(const event of ['new_request','new_message','quote_offered','quote_accepted','quote_declined','status_changed','guest_inquiry']){const f=fixture();const r=await f.send({body:JSON.stringify({event})});assert.equal(r.status,200);assert.equal(r.body.delivered,false);assert.equal(JSON.parse(f.calls[0].opts.body).headers['X-Sib-Sandbox'],'drop');}});
test('missing Brevo secret returns 503',async()=>{const f=fixture({brevo:null});assert.equal((await f.send()).status,503);assert.equal(f.calls.length,0);});
test('provider rejection returns sanitized 502',async()=>{const f=fixture({status:401});const r=await f.send();assert.equal(r.status,502);assert.equal(r.body.providerStatus,401);assert.equal(r.body.delivered,false);});
test('missing provider confirmation returns 502',async()=>{const f=fixture({providerBody:{}});assert.equal((await f.send()).status,502);});
test('provider network failure returns 502 without exposing secrets',async()=>{const f=fixture({reject:true});const r=await f.send();assert.equal(r.status,502);assert.equal(r.body.error,'provider_unavailable');});
test('explicit live test uses only fixed owner and no sandbox header',async()=>{const f=fixture();const r=await f.send({body:JSON.stringify({event:'delivery_test'})});assert.equal(r.status,200);assert.deepEqual(r.body,{mode:'live_test',event:'delivery_test',providerAccepted:true,delivered:null,queueModified:false,deliveryStatus:'awaiting_inbox_confirmation'});assert.equal(f.calls.length,1);const p=JSON.parse(f.calls[0].opts.body);assert.deepEqual(p.to,[{email:'wickyme740@gmail.com'}]);assert.equal(p.sender.email,'nickwritesupport@gmail.com');assert.equal(p.subject,'Nickwrite | Live email delivery test');assert.equal(p.headers['X-Sib-Sandbox'],undefined);assert.match(p.headers.idempotencyKey,/^[0-9a-f-]{36}$/);});
test('live test unauthorized is forbidden',async()=>{const f=fixture();assert.equal((await f.send({token:null,body:JSON.stringify({event:'delivery_test'})})).status,403);assert.equal(f.calls.length,0);});
test('live test cannot override recipient or payload',async()=>{const f=fixture();assert.equal((await f.send({body:JSON.stringify({event:'delivery_test',to:'other@example.invalid'})})).status,400);assert.equal(f.calls.length,0);});
test('live test expires and fails closed',async()=>{const f=fixture({now:Date.parse('2026-12-22T00:00:00Z')});assert.equal((await f.send({body:JSON.stringify({event:'delivery_test'})})).status,410);assert.equal(f.calls.length,0);});
test('live test provider timeout does not claim delivery',async()=>{const f=fixture({reject:true});const r=await f.send({body:JSON.stringify({event:'delivery_test'})});assert.equal(r.status,502);assert.equal(r.body.delivered,null);});
test('normal event cannot activate live delivery through mode field',async()=>{const f=fixture();assert.equal((await f.send({body:JSON.stringify({event:'new_request',mode:'live_test'})})).status,400);assert.equal(f.calls.length,0);});
test('live test duplicates share the same idempotency key',async()=>{const f=fixture();await f.send({body:JSON.stringify({event:'delivery_test'})});await f.send({body:JSON.stringify({event:'delivery_test'})});assert.equal(JSON.parse(f.calls[0].opts.body).headers.idempotencyKey,JSON.parse(f.calls[1].opts.body).headers.idempotencyKey);});
