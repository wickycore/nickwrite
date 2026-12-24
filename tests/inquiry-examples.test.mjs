import test from 'node:test';
import assert from 'node:assert/strict';
import {inquiryExamples} from '../lib/inquiry-examples.mjs';
import {catalog} from '../lib/service-catalog.mjs';
import {guestSummary} from '../lib/guest-request.mjs';

test('every example fits the form and keeps the selected service in the review',()=>{
 for(const item of catalog){
  const examples=inquiryExamples(item.id);
  assert.ok(examples.length>=2);
  for(const [label,details] of examples){
   assert.ok(label&&details.length<=600);
   const form={topic:item.id,details,integrity:true};
   const {body}=guestSummary(form,'2026-12-24');
   assert.ok(body.includes(item.title)&&body.includes(details));
   assert.ok(guestSummary({...form,integrity:false},'2026-12-24').error);
  }
 }
});
test('unrecognized topics have the same examples as the homepage',()=>{
 assert.deepEqual(inquiryExamples('unknown-topic'),inquiryExamples('custom-support'));
});
