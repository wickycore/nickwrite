import {validTopic,levels} from './service-catalog.mjs';
// Pure helpers for the customer request journey.
export function validDate(value,today){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
 const parsed=new Date(value+'T00:00:00Z');
 if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==value||value<today)return '';
 return value;
}
export function requestIntent(query,saved,services,today){
 const explicit=query.get('tab');
 const tab=explicit??(['new','guest-archive'].includes(saved?.tab)?saved.tab:'overview');
 if(tab!=='new')return {tab,service:'',date:''};
 const service=explicit!==null?query.get('service'):saved?.service;
 const date=explicit!==null?query.get('date'):saved?.date;
 const base=typeof service==='string'&&Object.hasOwn(services,service)?service:'';const topic=validTopic(explicit!==null?query.get('topic'):saved?.topic,base);const level=explicit!==null?query.get('level'):saved?.level;return {tab:'new',service:base,date:validDate(date,today),...(topic?{topic:topic.id}:{}),...(levels.includes(level)?{level}:{})};
}
export function localDate(now=new Date()){return now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');}
export function requestFields(form,services,today){
 const service=form.get('service'),title=String(form.get('title')??'').trim(),description=String(form.get('description')??'').trim(),rawDate=form.get('date')??'';
 if(typeof service!=='string'||!Object.hasOwn(services,service)||!title||title.length>150||!description||description.length>5000||form.get('integrity')!=='on')return {error:'Complete all required fields and confirm the academic support policy.'};
 const date=validDate(rawDate,today);
 if(rawDate&&!date)return {error:'Choose a valid preferred date that is not in the past.'};
 const rawTopic=form.get('topic'),rawLevel=form.get('level'),topic=validTopic(rawTopic,service);if(rawTopic&&!topic||rawLevel&&!levels.includes(rawLevel))return {error:'Choose a valid support option and academic level.'};const prefix=[topic?'Support requested: '+topic.title:'',rawLevel?'Academic level: '+rawLevel:''].filter(Boolean).join('\n');const details=prefix?prefix+'\n\n'+description:description;if(details.length>5000)return {error:'Shorten your support details before submitting.'};return {data:{service,title,description:details,preferred_date:date||null}};
}
