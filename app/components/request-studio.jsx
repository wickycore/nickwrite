'use client';
import {useState,useRef} from 'react';
import {validTopic,levels,groups,findTopic} from '../../lib/service-catalog.mjs';
import {validDate,localDate} from '../../lib/customer-journey.mjs';
export default function RequestStudio({services,initialService='',initialTopic='',initialLevel='',initialDate='',busy,onSubmit}){
 const custom=findTopic('custom-support');
 const initial=validTopic(initialTopic,initialService);
 const [step,setStep]=useState(0),[service,setService]=useState(Object.hasOwn(services,initialService)?initialService:custom.service),[topic,setTopic]=useState(initial?.id??(Object.hasOwn(services,initialService)?'':custom.id)),[level,setLevel]=useState(levels.includes(initialLevel)?initialLevel:''),[title,setTitle]=useState(''),[description,setDescription]=useState(''),[date,setDate]=useState(initialDate),[integrity,setIntegrity]=useState(false),[error,setError]=useState('');
 const heading=useRef(null);const today=localDate();const selected=validTopic(topic,service);
 const derivedTitle=title.trim()||description.trim().replace(/\s+/g,' ').slice(0,100);
 function go(n){setError('');setStep(n);requestAnimationFrame(()=>heading.current?.focus());}
 function advance(e){e.preventDefault();if(!derivedTitle||!description.trim()||derivedTitle.length>150||description.trim().length>4800||date&&!validDate(date,today)){setError('Enter your request details and a valid preferred date.');return;}go(1);}
 return <section className="request-studio nw33-studio"><div className="studio-content"><h3 ref={heading} tabIndex={-1}>{step===0?'What are you working on?':'Review your request'}</h3><p className="subtle">{step===0?'Describe the guidance you need in your own words.':'Check your details before submitting. No payment will be taken.'}</p>
 {step===0?<form className="requestform nw33-direct-form" onSubmit={advance}>
 <label>Describe your request<textarea required maxLength={4800} rows={6} value={description} onChange={e=>{setDescription(e.target.value);setError('');}} placeholder="For example: I need help understanding confidence intervals and interpreting my analysis."/></label>
 <div className="nw33-intake-meta"><small>{description.length}/4800</small>{selected?.id!=='custom-support'&&(selected||service!=='tutoring')&&<span className="nw33-selection">{selected?.title??services[service]}</span>}</div>
 <details className="nw33-optional"><summary>Add a title, service, level or deadline <span>Optional</span></summary><div className="nw33-optional-grid">
 <label>Subject / request title<input maxLength={150} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Biology lab report"/></label>
 <label>Support type (optional)<select value={topic} onChange={e=>{const item=findTopic(e.target.value)??custom;setService(item.service);setTopic(item.id);setError('');}}>{!topic&&<option value="">{services[service]}</option>}{groups.map(g=><optgroup key={g.id} label={g.title}>{g.items.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</optgroup>)}</select></label>
 <label>Academic level (optional)<select value={level} onChange={e=>setLevel(e.target.value)}><option value="">Not specified</option>{levels.map(l=><option key={l}>{l}</option>)}</select></label>
 <label>Preferred deadline (optional)<input type="date" min={today} value={date} onChange={e=>setDate(e.target.value)}/></label>
 </div></details>
 <div className="studio-actions"><button className="button nw33-action" disabled={!description.trim()}>Review request →</button></div></form>:<form onSubmit={onSubmit}><input type="hidden" name="service" value={service}/><input type="hidden" name="topic" value={selected?.id??''}/><input type="hidden" name="level" value={level}/><input type="hidden" name="title" value={derivedTitle}/><input type="hidden" name="description" value={description}/><input type="hidden" name="date" value={date}/><dl className="studio-review"><dt>Support</dt><dd>{selected?.title??services[service]}</dd><dt>Subject</dt><dd>{derivedTitle}</dd><dt>Details</dt><dd>{description}</dd>{level&&<><dt>Academic level</dt><dd>{level}</dd></>}<dt>Preferred date</dt><dd>{date||'Flexible'}</dd></dl><label className="checkline"><input type="checkbox" name="integrity" required checked={integrity} onChange={e=>setIntegrity(e.target.checked)}/> I am requesting guidance and feedback on my own work, not completion of assessed coursework.</label><div className="studio-actions"><button type="button" className="outline" disabled={busy} onClick={()=>go(0)}>Edit details</button><button className="button" disabled={busy||!integrity}>{busy?'Submitting…':'Submit test request →'}</button></div></form>}
 {error&&<p role="alert" className="notice">{error}</p>}</div><footer className="studio-footer">Next: attach test files, receive a quotation and discuss your request in Messages.</footer></section>;
}
