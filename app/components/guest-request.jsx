'use client';
import {useEffect,useRef,useState} from 'react';
import {groups,levels,findTopic} from '../../lib/service-catalog.mjs';
import {guestSelection,guestSummary,accountLink,whatsappLink} from '../../lib/guest-request.mjs';
import {localDate} from '../../lib/customer-journey.mjs';
import GuestChat from './guest-chat';
const empty={topic:'',service:'',level:'',date:'',details:'',integrity:false};
const steps=['Service','Details','Review'];
export default function GuestRequest(){
 const [form,setForm]=useState(empty),[today,setToday]=useState(''),[step,setStep]=useState(0),[notice,setNotice]=useState(''),[review,setReview]=useState(null),[chat,setChat]=useState(false);
 const heading=useRef(null);
 useEffect(()=>{const date=localDate();setToday(date);const selection=guestSelection(new URLSearchParams(window.location.search),date);setForm(f=>({...f,...selection}));},[]);
 function update(name,value){setForm(f=>({...f,[name]:value}));setNotice('');}
 function go(n){setStep(n);setNotice('');requestAnimationFrame(()=>heading.current?.focus());}
 function prepare(e){e.preventDefault();if(step===0){if(!findTopic(form.topic)){setNotice('Choose a service to continue.');return;}go(1);return;}const result=guestSummary(form,localDate());if(result.error){setNotice(result.error);return;}setReview({body:result.body,account:accountLink(form)});setChat(false);go(2);}
 function edit(){setChat(false);setReview(null);go(1);}
 const selected=findTopic(form.topic);
 return <section className="nw32-inquiry">
  <div className="nw32-inquiry-intro"><a href="/" className="nw32-link">← Back to Nickwrite</a><h1>Tell us what you need.</h1><p>Prepare a quotation inquiry in a few short steps. No account or payment is required.</p></div>
  <div className="guest-intake-card nw32-inquiry-card" data-ready={today?'true':'false'}>
   <ol className="nw32-steps" aria-label="Inquiry progress">{steps.map((label,i)=><li key={label} aria-current={i===step?'step':undefined} className={i===step?'current':i<step?'done':''}><span aria-hidden="true">{i<step?'✓':i+1}</span>{label}</li>)}</ol>
   {step===2&&review?<><h2 ref={heading} tabIndex={-1}>Review your inquiry</h2><p className="subtle">Your inquiry is prepared, not submitted. Choose how to send it.</p><pre className="guest-summary">{review.body}</pre><div className="guest-send-actions"><button className="button" disabled={chat} onClick={()=>setChat(true)}>{chat?'Website chat opened':'Continue in website chat →'}</button><a className="wa-button" href={whatsappLink(review.body)} target="_blank" rel="noopener noreferrer">Open WhatsApp to send ↗</a><button className="textbutton" onClick={edit}>Edit details</button></div>{chat&&<GuestChat key={review.body} embedded initialBody={review.body}/>}<div className="guest-after"><h3>Want a full workspace?</h3><p>An account is optional. You can create one to manage requests, documents and quotations, and archive your unexpired website conversation from this tab.</p><a className="outline" href={review.account}>Create an account (optional)</a></div></>:<>
    <h2 ref={heading} tabIndex={-1}>{step===0?'Choose your support':'Describe your needs'}</h2>
    <form className="requestform" onSubmit={prepare}>
    {step===0?<><label>What do you need help with?<select required value={form.topic} onChange={e=>{const t=findTopic(e.target.value);setForm(f=>({...f,topic:t?.id??'',service:t?.service??''}));setNotice('');}}><option value="">Choose a service</option>{groups.map(g=><optgroup key={g.id} label={g.title}>{g.items.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>)}</select></label><label>Academic level (optional)<select value={form.level} onChange={e=>update('level',e.target.value)}><option value="">Select your level</option>{levels.map(l=><option key={l}>{l}</option>)}</select></label><button className="button" disabled={!selected||!today}>Continue <span aria-hidden="true">→</span></button><a className="nw32-link nw32-browse-link" href="/services">Browse all support services</a></>:<>
     <div className="catalog-selection"><span>{selected?.title}</span><button type="button" className="textbutton" onClick={()=>go(0)}>Change</button></div>
     <label>What guidance do you need?<textarea required maxLength={600} rows={4} value={form.details} onChange={e=>update('details',e.target.value)} placeholder="Describe a fictional topic and the support you need."/></label><small className="nw32-char-count">{form.details.length}/600 characters</small>
     <label>Preferred date (optional)<input type="date" min={today||undefined} value={form.date} onChange={e=>update('date',e.target.value)}/></label>
     <label className="checkline"><input type="checkbox" required checked={form.integrity} onChange={e=>update('integrity',e.target.checked)}/> I am requesting tutoring, guidance or feedback on my own work.</label>
     <div className="nw32-step-actions"><button type="button" className="outline" onClick={()=>go(0)}>Back</button><button className="button" disabled={!form.topic||!form.details.trim()||!form.integrity}>Continue as guest →</button></div>
    </>}{notice&&<p role="alert" className="notice">{notice}</p>}
    </form>
   </>}
  </div>
  <div className="nw32-inquiry-foot"><p>Use fictional information during testing. Website chat access expires after 24 hours in the original browser tab.</p><a className="nw32-link" href="/track">Track an existing inquiry →</a></div>
 </section>;
}
