import test from 'node:test';
import assert from 'node:assert/strict';
import {groups,catalog,findTopic,validTopic,searchCatalog,topicLink,levels} from '../lib/service-catalog.mjs';
import {requestIntent,requestFields} from '../lib/customer-journey.mjs';
const services={research_guidance:'Research',tutoring:'Tutoring',study_preparation:'Study',writing_editing:'Editing',presentation_coaching:'Presentation',citation_formatting:'Citations'};
test('catalog has unique stable IDs and existing database service mappings',()=>{assert.equal(groups.length,9);assert.equal(catalog.length,75);assert.equal(new Set(catalog.map(x=>x.id)).size,catalog.length);assert.ok(catalog.every(x=>Object.hasOwn(services,x.service)));assert.equal(groups.find(g=>g.id==='doctoral').items.length,20);});
test('search and category filters locate research specialties',()=>{assert.ok(searchCatalog('SPSS').flatMap(g=>g.items).some(i=>i.id==='spss'));assert.ok(searchCatalog('dissertation','doctoral').flatMap(g=>g.items).some(i=>i.id==='dissertation'));assert.equal(searchCatalog('zzzzzzz').length,0);assert.equal(validTopic('dissertation','tutoring'),null);});
test('specialty and doctoral level survive request intent and same-tab recovery',()=>{const query=new URLSearchParams(topicLink('phd-research','PhD / doctorate').split('?')[1]);const saved=requestIntent(query,{},services,'2026-12-07');assert.equal(saved.topic,'phd-research');assert.equal(saved.level,'PhD / doctorate');assert.deepEqual(requestIntent(new URLSearchParams(),saved,services,'2026-12-07'),saved);assert.equal(requestIntent(new URLSearchParams('tab=new&service=tutoring&topic=phd-research'),saved,services,'2026-12-07').topic,undefined);});
test('specific support option and level are retained in existing description',()=>{const fields=new Map(Object.entries({service:'research_guidance',topic:'dissertation',level:'PhD / doctorate',title:'Test research topic',description:'Need feedback on my method',date:'',integrity:'on'}));const result=requestFields(fields,services,'2026-12-07');assert.equal(result.data.description,'Support requested: Dissertation guidance\nAcademic level: PhD / doctorate\n\nNeed feedback on my method');fields.set('topic','spss');assert.ok(requestFields(fields,services,'2026-12-07').error);fields.set('topic','dissertation');fields.set('level','invalid');assert.ok(requestFields(fields,services,'2026-12-07').error);});

test('an exact service wins over a category description',()=>{
 const ids=q=>searchCatalog(q).flatMap(g=>g.items.map(i=>i.id));
 assert.deepEqual(ids('Essay feedback'),['essay-feedback']);
 assert.deepEqual(ids('  ESSAY-feedback '),['essay-feedback']);
 assert.ok(ids('SPSS').includes('spss'));
 assert.equal(searchCatalog('essay feedback','stem').length,0);
 assert.deepEqual(ids(''),catalog.map(i=>i.id));
});
