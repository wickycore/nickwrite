import test from 'node:test';
import assert from 'node:assert/strict';
import {validDate,requestIntent,requestFields} from '../lib/customer-journey.mjs';
const services={research_guidance:'Research',tutoring:'Tutoring'},today='2026-12-07',saved={tab:'new',service:'tutoring',date:'2026-12-10'};
test('explicit navigation ignores stale saved intent',()=>{assert.deepEqual(requestIntent(new URLSearchParams('tab=new&service=research_guidance'),saved,services,today),{tab:'new',service:'research_guidance',date:''});assert.deepEqual(requestIntent(new URLSearchParams('tab=messages'),saved,services,today),{tab:'messages',service:'',date:''});});
test('same-tab confirmation may recover selected service and date',()=>assert.deepEqual(requestIntent(new URLSearchParams(),saved,services,today),saved));
test('date validation rejects nonexistent and past dates',()=>{for(const value of ['2026-02-30','2026-12-06','2026-13-01','not-a-date'])assert.equal(validDate(value,today),'');assert.equal(validDate('2026-12-07',today),today);});
test('submission validation rejects missing integrity, invalid service and stale date',()=>{const fields=new Map(Object.entries({service:'tutoring',title:' Test topic ',description:' Test guidance ',date:'2026-12-08',integrity:'on'}));assert.deepEqual(requestFields(fields,services,today).data,{service:'tutoring',title:'Test topic',description:'Test guidance',preferred_date:'2026-12-08'});fields.set('date','2026-12-06');assert.ok(requestFields(fields,services,today).error);fields.set('date','');fields.delete('integrity');assert.ok(requestFields(fields,services,today).error);fields.set('integrity','on');fields.set('service','invalid');assert.ok(requestFields(fields,services,today).error);});

test('guest archive destination survives same-tab confirmation without private details',()=>assert.deepEqual(requestIntent(new URLSearchParams(),{tab:'guest-archive'},services,today),{tab:'guest-archive',service:'',date:''}));
