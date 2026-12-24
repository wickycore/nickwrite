'use client';
import {useEffect,useRef,useState} from 'react';
import {groups,levels,findTopic} from '../../lib/service-catalog.mjs';
import {guestSelection,guestSummary,accountLink,whatsappLink} from '../../lib/guest-request.mjs';
import {localDate} from '../../lib/customer-journey.mjs';
import GuestChat from './guest-chat';
import {inquiryExamples} from '../../lib/inquiry-examples.mjs';
const empty={topic:'custom-support',service:'tutoring',level:'',date:'',details:'',integrity:false};
export default function GuestRequest({compact=false}){
 const [form,setForm]=useState(empty),[today,setToday]=useState(''),[notice,setNotice]=useState(''),[review,setReview]=useState(null),[chat,setChat]=useState(false);
 const heading=useRef(null),detailsRef=useRef(null),guideRef=useRef(null);
 const [subject,setSubject]=useState(''),[goal,setGoal]=useState('');
 const addition=[subject.trim()&&'Topic: '+subject.trim(),goal.trim()&&'Learning goal: '+goal.trim()].filter(Boolean).join('\n');
 const combined=[form.details,addition].filter(Boolean).join('\n');
 function addToDraft(){
  if(!addition||combined.length>600)return;
  update('details',combined);
  setSubject('');setGoal('');
  guideRef.current.open=false;
  detailsRef.current.focus();
 }
 useEffect(()=>{
  const date=localDate();
  const selection=compact?{}:guestSelection(new URLSearchParams(window.location.search),date);
  const typed=detailsRef.current?.value??'';
  const topic=guideRef.current?.querySelector('input')?.value;
  const goalDraft=guideRef.current?.querySelector('textarea')?.value;
  if(topic)setSubject(topic);
  if(goalDraft)setGoal(goalDraft);
  setForm(f=>({...f,...selection,details:f.details||typed}));
  setToday(date);
  if(!compact)return;
  function focusDraft(){
   if(location.hash==='#start-inquiry') (detailsRef.current||heading.current)?.focus({preventScroll:true});
  }
  focusDraft();
  window.addEventListener('hashchange',focusDraft);
  return ()=>window.removeEventListener('hashchange',focusDraft);
 },[compact]);
 function update(name,value){setForm(f=>({...f,[name]:value}));setNotice('');}
 function prepare(e){e.preventDefault();if(addition){guideRef.current.open=true;guideRef.current.querySelector("summary").focus();setNotice("Add your answers to the draft or clear them before reviewing.");return;}const result=guestSummary(form,localDate());if(result.error){setNotice(result.error);if(form.date&&form.date<localDate())e.currentTarget.querySelector('input[type=date]').closest('details').open=true;return;}setReview({body:result.body,account:accountLink(form)});setChat(false);requestAnimationFrame(()=>heading.current?.focus());}
 function edit(){setChat(false);setReview(null);setNotice('');requestAnimationFrame(()=>heading.current?.focus());}
 function start(text){
  if(form.details.trim())return;
  update('details',text);
  requestAnimationFrame(()=>{
   const field=detailsRef.current;
   if(!field)return;
   field.focus();
   field.setSelectionRange(text.length,text.length);
  });
 }
 const selected=findTopic(form.topic);
 return <><section className={compact?'nw33-home-intake':'nw32-inquiry nw33-inquiry'} aria-label="Request academic support">
  {!compact&&<div className="nw32-inquiry-intro"><a href="/" className="nw32-link">← Back to Nickwrite</a><h1>{selected?.id!=='custom-support'?selected?.title:'Start an inquiry'}</h1><p>Describe your question, check the details and choose where to send it.</p></div>}
  <div className="guest-intake-card nw32-inquiry-card nw33-intake-card" data-ready={today?'true':'false'}>
   <ol className="inquiry-steps" aria-label="Inquiry steps">{['Details','Review','Send'].map((label,i)=>{
    const step=chat?2:review?1:0;
    return <li key={label} aria-current={step===i?'step':undefined} data-active={i<=step}><span aria-hidden="true">{i<step?'✓':i+1}</span>{label}</li>;
   })}</ol>
   {review?<><h2 ref={heading} tabIndex={-1}>{chat?'Website chat':'Review your inquiry'}</h2>{!chat&&<><p className="subtle">Choose website chat or WhatsApp. You’ll send the message in the next step.</p><pre className="guest-summary">{review.body}</pre><div className="guest-send-actions"><button className="button" disabled={chat} onClick={()=>{setChat(true);requestAnimationFrame(()=>document.getElementById('review-chat')?.focus());}}>{chat?'Website chat opened':'Continue in website chat →'}</button><a className="wa-button" href={whatsappLink(review.body)} target="_blank" rel="noopener noreferrer">Open WhatsApp to send ↗</a><button className="textbutton" onClick={edit}>Edit details</button></div></>}{chat&&<div id="review-chat" tabIndex={-1}><GuestChat key={review.body} embedded initialBody={review.body}/><button className="textbutton" type="button" onClick={edit}>← Back to inquiry details</button></div>}<div className="guest-after"><h3>Prefer a full workspace?</h3><p>Create an account to manage documents, requests and quotations. You can archive your unexpired website conversation from this tab.</p><a className="outline" href={review.account}>Create an account (optional)</a></div></>:<>
    <h2 ref={heading} tabIndex={-1}>What are you working on?</h2>
    
    <form className="requestform nw33-direct-form" onSubmit={prepare} onInvalidCapture={e=>{const section=e.target.closest('details');if(section)section.open=true;}}>
     <label className="nw-message-label"><span className="nw-hidden-label">Describe your request</span><textarea ref={detailsRef} id="inquiry-details" required maxLength={600} rows={4} value={form.details} onChange={e=>update('details',e.target.value)} placeholder="What would you like help with? Include your subject and where you’re stuck."/></label>
     <div className="nw33-intake-meta">
      {!form.details.trim()&&<div className="draft-starters" role="group" aria-label="Example prompts"><small>Try</small>{inquiryExamples(form.topic).map(([name,text])=><button key={name} type="button" disabled={!today} onClick={()=>start(text)}>{name}</button>)}</div>}
      {selected?.id!=='custom-support'&&<span className="nw33-selection">{selected?.title}</span>}
      <small>{form.details.length}/600</small>
     </div>
     <div className="nw-extra-fields" role="group" aria-label="Optional details">
     <details className="nw33-optional nw-guide" ref={guideRef}>
      <summary>Guide me with questions</summary>
      <div className="nw33-optional-grid" style={{gridTemplateColumns:'minmax(0,1fr)'}}>
       <small style={{color:'#385956',lineHeight:1.5}}>Automated receptionist · Add either answer to your draft. You can edit it before sending.</small>
       <label>What are you studying?<input type="text" maxLength={100} value={subject} onChange={e=>setSubject(e.target.value)} placeholder="e.g. Introductory statistics"/></label>
       <label>Where are you stuck?<textarea rows={3} maxLength={300} value={goal} onChange={e=>setGoal(e.target.value)} placeholder="e.g. I can calculate the mean, but when should I use the median?"/></label>
       {combined.length>600&&<small role="alert">Shorten your answers or draft by {combined.length-600} characters to fit.</small>}
       <button type="button" className="outline" disabled={!addition||combined.length>600} onClick={addToDraft}>Add to my draft ↓</button>
      </div>
     </details>
     <details className="nw33-optional"><summary>Service, level & date <span>Optional</span></summary><div className="nw33-optional-grid">
       <label>Support type (optional)<select value={form.topic} onChange={e=>{const t=findTopic(e.target.value)??findTopic('custom-support');setForm(f=>({...f,topic:t.id,service:t.service}));setNotice('');}}>{groups.map(g=><optgroup key={g.id} label={g.title}>{g.items.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>)}</select></label>
       <label>Academic level (optional)<select value={form.level} onChange={e=>update('level',e.target.value)}><option value="">Not specified</option>{levels.map(l=><option key={l}>{l}</option>)}</select></label>
       <label>Preferred date (optional)<input type="date" min={today||undefined} value={form.date} onChange={e=>update('date',e.target.value)}/></label>
     </div></details>
     </div>
     {addition&&<small role="status">Your guided answers are separate until you choose “Add to my draft”.</small>}
     <label className="checkline"><input type="checkbox" disabled={!today} required checked={form.integrity} onChange={e=>update('integrity',e.target.checked)}/> I’m asking for guidance or feedback on my own work.</label>
     <button className="button nw33-action" disabled={!today}>Review inquiry <span aria-hidden="true">→</span></button>
     <small className="nw33-form-note">No account or payment needed</small>
     {notice&&<p role="alert" className="notice">{notice}</p>}
    </form>
   </>}
  </div>
  {!compact&&<div className="nw32-inquiry-foot"><p>Use fictional information during testing. New website inquiries have up to 7 days of access. Save the private access code if you want to return on another device.</p><a className="nw32-link" href="/track">Track an existing inquiry →</a></div>}
 </section>
 {!chat&&<GuestChat/>}</>;
}
