import test from 'node:test';
import assert from 'node:assert/strict';
import {checkPushTest} from '../lib/check-push-test.mjs';
const now=async()=>{};
test('waits through a network error and pending status before acceptance',async()=>{
  let n=0;
  const result=await checkPushTest(async()=>{
    if(++n===1)throw Error();
    return {outcome:n===2?'pending':'accepted'};
  },()=>true,now);
  assert.equal(result,'accepted');
  assert.equal(n,3);
});
test('stops on failure, expired registration or timeout',async()=>{
  for(const outcome of ['failed','unregistered','unknown']){
    assert.equal(await checkPushTest(async()=>({outcome}),()=>true,now),outcome);
  }
  assert.equal(await checkPushTest(async()=>({outcome:'pending'}),()=>true,now),'unknown');
});
test('leaving settings cancels further checks',async()=>{
  let reads=0;
  assert.equal(await checkPushTest(()=>reads++,()=>false,now),null);
  assert.equal(reads,0);
});
