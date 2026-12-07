import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveDraft} from '../lib/archive-draft.mjs';
const today='2026-12-07';
test('structured guest inquiry restores specialty, level and details',()=>{const body='Test quotation inquiry\nSupport: Dissertation guidance\nLevel: PhD / doctorate\nPreferred date: 2026-12-10\nDetails: Methodology feedback';assert.deepEqual(archiveDraft({sender:'guest',body},today),{topic:'dissertation',level:'PhD / doctorate',title:'Dissertation guidance',description:'Methodology feedback',date:'2026-12-10'});});
test('expired date is not carried into new request',()=>{const body='Test quotation inquiry\nSupport: Dissertation guidance\nPreferred date: 2026-12-06\nDetails: Test';assert.equal(archiveDraft({sender:'guest',body},today).date,'');});
test('unstructured own messages are editable but staff replies are never imported',()=>{assert.equal(archiveDraft({sender:'guest',body:'Explain a concept'},today).description,'Explain a concept');assert.equal(archiveDraft({sender:'staff',body:'Private reply'},today).description,'');});
