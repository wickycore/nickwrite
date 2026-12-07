import test from 'node:test';
import assert from 'node:assert/strict';
import {guestSelection,guestSummary,guestLink,accountLink,whatsappLink} from '../lib/guest-request.mjs';
const today='2026-12-07';
const example={topic:'dissertation',service:'research_guidance',level:'PhD / doctorate',date:'2026-12-10',details:'Test methodology feedback',integrity:true};
test('guest link preserves research specialty without authentication',()=>{const url=guestLink('dissertation','PhD / doctorate');assert.ok(url.startsWith('/request?'));const selection=guestSelection(new URLSearchParams(url.split('?')[1]),today);assert.equal(selection.topic,'dissertation');assert.equal(selection.level,example.level);assert.equal(selection.service,'research_guidance');});
test('guest inquiry validates and fits existing chat limit',()=>{const r=guestSummary(example,today);assert.match(r.body,/Dissertation guidance/);assert.match(r.body,/PhD \/ doctorate/);assert.ok(r.body.length<=1000);for(const overrides of [{integrity:false},{details:' '},{details:'x'.repeat(601)},{date:'2026-12-06'},{level:'invalid'}])assert.ok(guestSummary({...example,...overrides},today).error);});
test('optional account handoff excludes private inquiry text',()=>{const url=accountLink(example);assert.ok(url.startsWith('/account?'));const p=new URLSearchParams(url.split('?')[1]);assert.equal(p.get('auth'),'register');assert.equal(p.get('topic'),'dissertation');assert.equal(p.get('date'),example.date);assert.ok(!url.includes('feedback'));});
test('WhatsApp link has fixed destination and encoded message',()=>{const body=guestSummary(example,today).body;const url=new URL(whatsappLink(body));assert.equal(url.hostname,'wa.me');assert.equal(url.pathname,'/17787445160');assert.equal(url.searchParams.get('text'),body);});
