'use client';
import {useState} from 'react';
export default function QuickStart({services}){
 const [service,setService]=useState(''),[date,setDate]=useState('');
 const now=new Date();const today=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
 return <form action="/account" method="get" className="quick-start"><input type="hidden" name="tab" value="new"/><input type="hidden" name="service" value={service}/><p className="quick-label">01 · Choose your service</p><div className="quick-services">{services.map(s=><button key={s.id} type="button" className={service===s.id?'chosen':''} aria-pressed={service===s.id} onClick={()=>setService(s.id)}><strong>{s.title}</strong><span aria-hidden="true">{service===s.id?'✓':'›'}</span></button>)}</div><label className="quick-date">02 · Preferred deadline (optional)<input name="date" type="date" min={today} value={date} onChange={e=>setDate(e.target.value)}/></label><button className="button quick-next" disabled={!service}>Continue to request →</button><small>Sign in or create an account to submit. No payment required.</small></form>;
}