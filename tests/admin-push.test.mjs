import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function worker(){
  const handlers={};
  const self={
    addEventListener:(type,fn)=>{handlers[type]=fn;},
    registration:{showNotification:async(title,opts)=>({title,...opts})},
    clients:{openWindow:async url=>url}
  };
  runInNewContext(readFileSync('public/admin-push.js','utf8'),{self});
  return handlers;
}

test('push alerts reveal no customer data or message content',async()=>{
  let result;
  worker().push({data:{text:()=> 'private message'},waitUntil:p=>{result=p;}});
  const notification=await result;
  assert.equal(notification.title,'Nickwrite');
  assert.equal(notification.tag,'nickwrite-inbox');
  assert.doesNotMatch(JSON.stringify(notification),/private message/);
});

test('notification taps open only the admin dashboard',async()=>{
  let opened,closed=false;
  worker().notificationclick({
    notification:{close(){closed=true;},data:{url:'https://example.org'}},
    waitUntil:p=>{opened=p;}
  });
  assert.equal(await opened,'/admin');
  assert.equal(closed,true);
});
