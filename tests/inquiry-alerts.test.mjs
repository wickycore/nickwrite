import test from 'node:test';
import assert from 'node:assert/strict';
import {watchInquiries} from '../lib/inquiry-alerts.mjs';

test('alerts refresh on insert, update and reconnect and stop on sign out',async t=>{
  const events={}, feeds=[], states=[], errors=[];
  let subscribed,removed,fail=false,reads=0;
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  const channel={
    on(name,options,callback){
      assert.equal(options.filter,'recipient_id=eq.admin');
      events[options.event]=callback;
      return this;
    },
    subscribe(fn){subscribed=fn;}
  };
  const db={
    channel:()=>channel,removeChannel:c=>{removed=c;},
    from:()=>db,select:()=>db,eq:()=>db,order:()=>db,
    limit:async()=>{reads++;return {data:[],count:0,error:fail};}
  };
  globalThis.document=new EventTarget();
  t.after(()=>{delete globalThis.document;});
  const stop=watchInquiries(db,'admin',f=>feeds.push(f),s=>states.push(s),s=>errors.push(s));
  try{
    events.INSERT();
    await tick();
    assert.equal(reads,2);
    fail=true;
    await events.UPDATE();
    assert.equal(errors.at(-1),true);
    fail=false;
    subscribed('CHANNEL_ERROR');
    subscribed('SUBSCRIBED');
    await tick();
    assert.deepEqual(states,[false,true]);
    assert.equal(errors.at(-1),false);
    assert.equal(feeds.length,3);
  }finally{stop();}
  assert.equal(removed,channel);
  await events.INSERT();
  assert.equal(reads,4);
});
