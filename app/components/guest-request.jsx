'use client';
import {useEffect,useRef,useState} from 'react';
import {groups,levels,findTopic} from '../../lib/service-catalog.mjs';
import {guestSelection,guestSummary,accountLink,whatsappLink} from '../../lib/guest-request.mjs';
import {localDate} from '../../lib/customer-journey.mjs';
import GuestChat from './guest-chat';
const empty={topic:'custom-support',service:'tutoring',level:'',date:'',details:'',integrity:false};
export default function GuestRequest({compact=false}){
 const [form,setForm]=useState(empty),[today,setToday]=useState(''),[notice,setNotice]=useState(''),[review,setReview]=useState(null),[chat,setChat]=useState(false);
 const heading=useRef(null);
 useEffect(()=>{const date=localDate();setToday(date);if(!compact){const selection=guestSelection(new URLSearchParams(window.location.search),date);setForm(f=>({...f,...selection}));}},[compact]);
 function update(name,value){setForm(f=>({...f,[name]:value}));setNotice('');}
 function prepare(e){e.preventDefault();const result=guestSummary(form,localDate());if(result.error){setNotice(result.error);return;}setReview({body:result.body,account:accountLink(form)});setChat(false);requestAnimationFrame(()=>heading.current?.focus());}
 function edit(){setChat(false);setReview(null);setNotice('');requestAnimationFrame(()=>heading.current?.focus());}
 const selected=findTopic(form.topic);
 return <section className={compact?'nw33-home-intake':'nw32-inquiry nw33-inquiry'} aria-label="Request academic support">
  {!compact&&<div className="nw32-inquiry-intro"><a href="/" className="nw32-link">← Back to Nickwrite</a><h1>Tell us what you need.</h1><p>Describe your learning needs in your own words. No account or payment is required.</p></div>}
  <div className="guest-intake-card nw32-inquiry-card nw33-intake-card" data-ready={today?'true':'false'}>
   {review?<><h2 ref={heading} tabIndex={-1}>Review your inquiry</h2><p className="subtle">Not sent yet. Choose how to send your inquiry.</p><pre className="guest-summary">{review.body}</pre><div className="guest-send-actions"><button className="button" disabled={chat} onClick={()=>setChat(true)}>{chat?'Website chat opened':'Continue in website chat →'}</button><a className="wa-button" href={whatsappLink(review.body)} target="_blank" rel="noopener noreferrer">Open WhatsApp to send ↗</a><button className="textbutton" onClick={edit}>Edit details</button></div>{chat&&<GuestChat key={review.body} embedded initialBody={review.body}/>}<div className="guest-after"><h3>Prefer a full workspace?</h3><p>Create an account to manage documents, requests and quotations. You can archive your unexpired website conversation from this tab.</p><a className="outline" href={review.account}>Create an account (optional)</a></div></>:<>
    <h2 ref={heading} tabIndex={-1}>What are you working on?</h2>
    <p className="subtle nw33-intake-subtitle">Tell us what you need help understanding or improving.</p>
    <form className="requestform nw33-direct-form" onSubmit={prepare}>
     <label>Describe your request<textarea required maxLength={600} rows={4} value={form.details} onChange={e=>update('details',e.target.value)} placeholder="For example: I’m working on a research proposal and need feedback on my methodology…"/></label>
     <div className="nw33-intake-meta"><small>{form.details.length}/600</small>{selected?.id!=='custom-support'&&<span className="nw33-selection">{selected?.title}</span>}</div>
     <details className="nw33-optional"><summary>Add a service, level or preferred date <span>Optional</span></summary><div className="nw33-optional-grid">
       <label>Support type (optional)<select value={form.topic} onChange={e=>{const t=findTopic(e.target.value)??findTopic('custom-support');setForm(f=>({...f,topic:t.id,service:t.service}));setNotice('');}}>{groups.map(g=><optgroup key={g.id} label={g.title}>{g.items.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>)}</select></label>
       <label>Academic level (optional)<select value={form.level} onChange={e=>update('level',e.target.value)}><option value="">Not specified</option>{levels.map(l=><option key={l}>{l}</option>)}</select></label>
       <label>Preferred date (optional)<input type="date" min={today||undefined} value={form.date} onChange={e=>update('date',e.target.value)}/></label>
     </div></details>
     <label className="checkline"><input type="checkbox" required checked={form.integrity} onChange={e=>update('integrity',e.target.checked)}/> I am requesting tutoring, guidance or feedback on my own work.</label>
     <button className="button nw33-action" disabled={!today||!form.details.trim()||!form.integrity}>Review inquiry <span aria-hidden="true">→</span></button>
     <small className="nw33-form-note">No sign-up required · No payment taken</small>
     {notice&&<p role="alert" className="notice">{notice}</p>}
    </form>
   </>}
  </div>
  {!compact&&<div className="nw32-inquiry-foot"><p>Use fictional information during testing. New website inquiries have up to 7 days of access. Save the private access code if you want to return on another device.</p><a className="nw32-link" href="/track">Track an existing inquiry →</a></div>}
 </section>;
}
