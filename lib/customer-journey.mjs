// Pure helpers for the customer request journey.
export function validDate(value,today){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
 const parsed=new Date(value+'T00:00:00Z');
 if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==value||value<today)return '';
 return value;
}
export function requestIntent(query,saved,services,today){
 const explicit=query.get('tab');
 const tab=explicit??(saved?.tab==='new'?'new':'overview');
 if(tab!=='new')return {tab,service:'',date:''};
 const service=explicit!==null?query.get('service'):saved?.service;
 const date=explicit!==null?query.get('date'):saved?.date;
 return {tab:'new',service:typeof service==='string'&&Object.hasOwn(services,service)?service:'',date:validDate(date,today)};
}
export function localDate(now=new Date()){return now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');}
export function requestFields(form,services,today){
 const service=form.get('service'),title=String(form.get('title')??'').trim(),description=String(form.get('description')??'').trim(),rawDate=form.get('date')??'';
 if(typeof service!=='string'||!Object.hasOwn(services,service)||!title||title.length>150||!description||description.length>5000||form.get('integrity')!=='on')return {error:'Complete all required fields and confirm the academic support policy.'};
 const date=validDate(rawDate,today);
 if(rawDate&&!date)return {error:'Choose a valid preferred date that is not in the past.'};
 return {data:{service,title,description,preferred_date:date||null}};
}
