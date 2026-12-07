'use client';
import {useEffect,useState} from 'react';
const closed=['completed','cancelled'];
export function reference(row){return row.request_number!=null?'NW-'+String(row.request_number).padStart(6,'0'):'NW-'+row.id;}
function dayNumber(date){const [y,m,d]=date.split('-').map(Number);return Date.UTC(y,m-1,d)/86400000;}
export function dateInfo(row){
 if(!row.preferred_date)return {label:'Flexible date',tone:'neutral'};
 if(closed.includes(row.status))return {label:'Preferred date: '+row.preferred_date,tone:'neutral'};
 const now=new Date(),today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000;
 const diff=dayNumber(row.preferred_date)-today;
 return diff<0?{label:'Preferred date passed · '+Math.abs(diff)+'d',tone:'late'}:diff===0?{label:'Preferred date today',tone:'soon'}:diff<=3?{label:'Preferred date in '+diff+'d',tone:'soon'}:{label:'Preferred date in '+diff+'d',tone:'neutral'};
}
export function RequestReference({row}){const [copied,setCopied]=useState(false);const d=dateInfo(row);async function copy(){try{await navigator.clipboard.writeText(reference(row));setCopied(true);}catch{setCopied(false);}}return <div className="request-meta"><button type="button" className="reference-copy" onClick={copy} title="Copy request reference">{reference(row)} {copied?'✓':'⧉'}</button><span className={'date-pill '+d.tone}>{d.label}</span></div>;}
const labels={request_created:'Request submitted',quote_offered:'Quotation issued',quote_accepted:'Quotation accepted',quote_declined:'Quotation declined'};
export default function RequestActivity({db,row,defaultOpen=false}){
 const [open,setOpen]=useState(defaultOpen),[events,setEvents]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
 useEffect(()=>{if(!open)return;let active=true;setBusy(true);setError('');setEvents([]);async function load(){try{const {data,error}=await db.from('request_activity').select('id,kind,previous_status,new_status,created_at').eq('request_id',row.id).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(50);if(!active)return;if(error)setError('Unable to load activity.');else setEvents(data??[]);}catch{if(active)setError('Connection interrupted.');}finally{if(active)setBusy(false);}}load();return()=>{active=false;};},[db,row.id,row.status,open,refresh]);
 return <section className="documents activity-panel"><button className="textbutton" type="button" aria-expanded={open} onClick={()=>setOpen(x=>!x)}>{open?'− Hide activity timeline':'+ Activity timeline'}</button>{open&&<div className="documentbody"><div className="chatheader"><strong>Request history</strong><button className="outline" disabled={busy} onClick={()=>setRefresh(n=>n+1)}>Refresh history</button></div>{busy?<p role="status">Loading history…</p>:error?<p role="alert">{error}</p>:events.length===0?<p>No recorded activity.</p>:<ol className="activity-list">{events.map(e=><li key={e.id}><span className="activity-dot"/><div><strong>{e.kind==='status_changed'?'Status updated: '+(e.new_status??'').replaceAll('_',' '):labels[e.kind]??'Request updated'}</strong>{e.kind==='status_changed'&&<small>Previously {(e.previous_status??'').replaceAll('_',' ')}</small>}<small>{new Date(e.created_at).toLocaleString()}</small></div></li>)}</ol>}<small>Latest 50 recorded events. Earlier status changes may predate history tracking.</small></div>}</section>;
}
