import test from 'node:test';
import assert from 'node:assert/strict';
import {guestProgress} from '../lib/guest-progress.mjs';
import {emailPayload} from '../supabase/functions/nickwrite-notification-dispatcher/index.js';
const id='7182e7fc-1222-4efe-9230-e53deef10001';
const job={job_id:id,recipient_email:'fictional@example.invalid',staff_recipient:false,test_job:false,event_kind:'new_message',request_id:id};
test('registered reply routes to the account conversation without message text',()=>{
 const p=emailPayload({...job,body:'private test content'});
 assert.ok(p.textContent.includes('/account?tab=messages&conversation='+id));
 assert.ok(!p.textContent.includes('private test content'));
 assert.ok(!emailPayload({...job,request_id:'bad'}).textContent.includes('conversation='));
});
test('guest tracking distinguishes waiting and staff replies',()=>{
 const msgs=[{sender:'guest'}];
 assert.equal(guestProgress('open',null,msgs).index,0);
 msgs.push({sender:'staff'});
 assert.equal(guestProgress('open',null,msgs).title,'Support replied');
 msgs.push({sender:'guest'});
 assert.equal(guestProgress('open',null,msgs).title,'Follow-up sent');
});
test('guest decisions respect expiry and do not imply payment',()=>{
 assert.equal(guestProgress('open',{status:'offered'}).index,2);
 assert.equal(guestProgress('open',{status:'declined'}).index,3);
 assert.match(guestProgress('open',{status:'accepted'}).hint,/No payment/);
 for(const state of ['new','closed','expired'])assert.equal(guestProgress(state,{status:'accepted'}).steps,undefined);
});