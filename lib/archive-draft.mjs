import {catalog,levels} from './service-catalog.mjs';
import {validDate} from './customer-journey.mjs';
// Only the customer's own message can seed a draft; staff replies are not copied.
export function archiveDraft(message,today){
 const empty={topic:'',level:'',title:'',description:'',date:''};
 if(!message||message.sender!=='guest'||typeof message.body!=='string')return empty;
 const body=message.body.trim();
 const match=/^Test quotation inquiry\nSupport: ([^\n]+)\n(?:Level: ([^\n]+)\n)?Preferred date: ([^\n]+)\nDetails: ([\s\S]+)$/.exec(body);
 if(!match)return {...empty,description:body.slice(0,4800)};
 const [,label,level,date,description]=match;
 const topic=catalog.find(x=>x.title===label);
 return {topic:topic?.id??'',level:levels.includes(level)?level:'',title:topic?.title??'',description:description.slice(0,4800),date:validDate(date,today)};
}
