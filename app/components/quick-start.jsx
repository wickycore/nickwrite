'use client';
import {useEffect,useState} from 'react';
const presets=[['Today',0],['Tomorrow',1],['Within 3 days',3],['Within a week',7],['Flexible',null]];
function dateAfter(days){const d=new Date();d.setDate(d.getDate()+days);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
export default function QuickStart({services}){
 const [option,setOption]=useState(''),[date,setDate]=useState(''),[choice,setChoice]=useState('Flexible'),[today,setToday]=useState('');
 useEffect(()=>{setToday(dateAfter(0));},[]);
 const service=services.find(s=>s.title===option)?.id??'';
 function choose(label,days){setChoice(label);setDate(days===null?'':dateAfter(days));}
 return <form action="/account" method="get" className="quick-start student-quick"><input type="hidden" name="tab" value="new"/><input type="hidden" name="service" value={service}/><p className="quick-label">01 · Select your service</p><div className="quick-services">{services.map(s=><button key={s.title} type="button" className={option===s.title?'chosen':''} aria-pressed={option===s.title} onClick={()=>setOption(s.title)}><strong>{s.title}</strong><span aria-hidden="true">{option===s.title?'✓':'›'}</span></button>)}</div><p className="quick-label">02 · When do you need support?</p><div className="deadline-options">{presets.map(([label,days])=><button key={label} type="button" aria-pressed={choice===label} className={choice===label?'chosen':''} onClick={()=>choose(label,days)}>{label}</button>)}</div><label className="quick-date">Or choose a preferred date<input name="date" type="date" min={today||undefined} value={date} onChange={e=>{setDate(e.target.value);setChoice(e.target.value?'Custom':'Flexible');}}/></label><button className="button quick-next" disabled={!service}>Get a quotation →</button><small>Sign in or create an account to submit your request. No payment required.</small></form>;
}