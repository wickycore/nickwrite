'use client';
import {useEffect,useRef,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import {GuestQuote} from './guest-quote';
import {guestProgress} from '../../lib/guest-progress.mjs';
import {guestStage} from '../../lib/guest-quote.mjs';
import {guestStorageKey as key,normalizeGuestCode,canResume,receptionistPrompt,intakeDetails} from '../../lib/guest-resume.mjs';
const wa='https://wa.me/17787445160?text=Hi%21%20I%20need%20help%20with%20my%20coursework.';
let client;
function getClient(){return client??=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'nickwrite-guest-auth-v1'}});}
function token(){let value=normalizeGuestCode(sessionStorage.getItem(key));if(!value){value=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');sessionStorage.setItem(key,value);}return value;}
const blank={topic:'',level:'',date:'',goal:''};
function Receptionist({messages,body,onPrepare,disabled}){
 const [details,setDetails]=useState(blank),[expanded,setExpanded]=useState(false),[message,setMessage]=useState('');
 const latest=messages.filter(m=>m.sender==='guest').at(-1)?.body??body;
 const update=(name,value)=>{setDetails(s=>({...s,[name]:value}));setMessage('');};
 function prepare(){const additional=intakeDetails(details);if(!additional)return;const next=body.trim()?[body.trim(),additional].join('\n\n'):additional;if(next.length>1000){setMessage('Your draft is too long to append these details. Shorten it or send the details separately.');return;}onPrepare(next);setDetails(blank);setExpanded(false);setMessage('Details added to your draft. Review them and press Send message.');}
 return <section className="nw35-reception" aria-label="Automated receptionist"><div className="nw35-reception-title"><strong>Nickwrite receptionist</strong><span>Automated · not staff</span></div><p>{messages.length?'Thanks! Your inquiry is available to our support team. ': 'Welcome! I can help you prepare your inquiry. '}{receptionistPrompt(latest)}</p><button className="textbutton" disabled={disabled} type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Hide guided questions':'Answer a few optional questions →'}</button>{expanded&&<div className="nw35-reception-fields"><label>Subject or topic<input value={details.topic} maxLength={120} onChange={e=>update('topic',e.target.value)} placeholder="e.g. Statistics"/></label><label>Academic level<select value={details.level} onChange={e=>update('level',e.target.value)}><option value="">Not specified</option><option>High school</option><option>College / diploma</option><option>Undergraduate</option><option>Master’s</option><option>PhD / doctorate</option><option>Other</option></select></label><label>Preferred date / time zone<input maxLength={100} value={details.date} onChange={e=>update('date',e.target.value)} placeholder="e.g. Friday, Eastern time"/></label><label>What would you like to understand or improve?<textarea value={details.goal} maxLength={200} rows={2} onChange={e=>update('goal',e.target.value)} placeholder="e.g. Learn to interpret a regression output"/></label><button type="button" className="outline" disabled={disabled||!intakeDetails(details)} onClick={prepare}>Add details to message</button></div>}{message&&<small role="status">{message}</small>}</section>;
}
export default function GuestChat({embedded=false,initialBody='',tracking=false}){
 const [open,setOpen]=useState(embedded),[session,setSession]=useState(''),[messages,setMessages]=useState([]),[status,setStatus]=useState('new'),[body,setBody]=useState(initialBody),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[reference,setReference]=useState(''),[expires,setExpires]=useState(''),[quote,setQuote]=useState(null),[loaded,setLoaded]=useState(false);
 const [showCode,setShowCode]=useState(false),[restoring,setRestoring]=useState(false),[enteredCode,setEnteredCode]=useState(''),[resumeNotice,setResumeNotice]=useState(''),[copied,setCopied]=useState(false);
 const lock=useRef(false),generation=useRef(0),resumeInput=useRef(null);
 const [unread,setUnread]=useState([]),[checkingFailed,setCheckingFailed]=useState(false);
 const readGeneration=useRef(0),logRef=useRef(null);
 const visibleUnread=messages.filter(m=>m.sender==='staff'&&unread.includes(m.id));
 async function checkReplies(code,seen=[]){
  const seq=++readGeneration.current;
  try{
   const {data,error}=await getClient().rpc('guest_reply_state',{p_token:code,p_seen:seen});
   if(seq!==readGeneration.current)return;
   if(error||!Array.isArray(data))throw Error();
   setUnread(data);
   setCheckingFailed(false);
  }catch{if(seq===readGeneration.current)setCheckingFailed(true);}
 }
 useEffect(()=>{
  setUnread([]);
  setCheckingFailed(false);
  return ()=>{readGeneration.current++;};
 },[session]);
 useEffect(()=>{
  if(open){
   if(session&&reference&&messages.some(m=>m.sender==='staff'))checkReplies(session);
   return;
  }
  let code;
  try{code=normalizeGuestCode(sessionStorage.getItem(key));}catch{}
  if(!code)return;
  function poll(){if(document.visibilityState==='visible')checkReplies(code);}
  poll();
  const timer=setInterval(poll,30000);
  document.addEventListener('visibilitychange',poll);
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',poll);readGeneration.current++;};
 },[open,session,reference,messages]);
 function jumpToReply(){
  const node=logRef.current?.querySelector('[data-unread="true"]');
  node?.scrollIntoView({block:'center'});
  node?.focus({preventScroll:true});
 }
 const firstVisit=useRef(true);
 function apply(data){if(firstVisit.current&&tracking&&data.status==='new')setRestoring(true);firstVisit.current=false;setLoaded(true);setStatus(data.status);setMessages(data.messages??[]);setReference(data.reference??'');setExpires(data.expires_at??'');setQuote(data.quote??null);if(!data.reference)setShowCode(false);}
 useEffect(()=>{if(!open)return;try{setSession(token());}catch{setNotice('Browser storage is unavailable. Please use WhatsApp.');}},[open]);
 async function exchange(text=null){if(!session)return;if(lock.current){if(text!==null)setNotice('Chat is refreshing. Please try sending again.');return;}const seq=generation.current;lock.current=true;setBusy(true);try{const {data,error}=await getClient().rpc('guest_chat',{p_token:session,p_body:text});if(seq!==generation.current)return;if(error||!data)throw Error();apply(data);setNotice('');if(text!==null&&data.status==='open'){setBody('');setSent(true);}}catch{if(seq===generation.current)setNotice('Chat temporarily unavailable or message limit reached. Refresh or use WhatsApp.');}finally{lock.current=false;setBusy(false);}}
 useEffect(()=>{if(!open||!session)return;exchange();const timer=setInterval(()=>{if(document.visibilityState==='visible')exchange();},20000);return()=>clearInterval(timer);},[open,session]);
 async function restore(e){e.preventDefault();if(lock.current)return;const code=normalizeGuestCode(enteredCode);if(!code){setResumeNotice('Enter the full 64-character private access code, not the inquiry reference.');return;}lock.current=true;setBusy(true);setResumeNotice('');try{const {data,error}=await getClient().rpc('guest_chat',{p_token:code,p_body:null});if(error)throw Error();if(!canResume(data)){setResumeNotice('This code is unavailable or expired. Check that you copied the full code.');return;}sessionStorage.setItem(key,code);generation.current++;setSession(code);apply(data);setSent(false);setBody('');setNotice('');setEnteredCode('');setRestoring(false);setShowCode(false);setCopied(false);setResumeNotice('Private conversation restored.');}catch{setResumeNotice('Could not restore the conversation. Please try again.');}finally{lock.current=false;setBusy(false);}}
 async function copyCode(){try{await navigator.clipboard.writeText(session);setCopied(true);}catch{resumeInput.current?.select();setCopied(false);setResumeNotice('Select and copy the code manually.');}}
 async function respond(decision){if(lock.current||!quote||status!=='open')return;lock.current=true;setBusy(true);setNotice('');try{const {data,error}=await getClient().rpc('respond_guest_quote',{p_token:session,p_quote:quote.id,p_decision:decision});if(error||data!==decision)throw Error();setQuote(q=>q?{...q,status:data}:q);setNotice('Test quotation response recorded. No payment taken.');}catch{setNotice('Response not confirmed. Refresh before retrying.');}finally{lock.current=false;setBusy(false);}}
 function reset(){if(lock.current)return;try{sessionStorage.removeItem(key);generation.current++;setSession(token());setStatus('new');setLoaded(false);setReference('');setExpires('');setQuote(null);setMessages([]);setBody(initialBody);setSent(false);setNotice('');setShowCode(false);setCopied(false);setRestoring(false);setEnteredCode('');setResumeNotice('');}catch{setNotice('Could not start another session. Use WhatsApp.');}}
 const progress=guestProgress(status,quote,messages);
 const panel=useRef(null);
 const Panel=embedded?'section':'dialog';
 useEffect(()=>{
  if(embedded||!open)return;
  const dialog=panel.current;
  dialog.showModal();
  return ()=>dialog.close();
 },[embedded,open]);
 function dismiss(){
  panel.current.close();
  setOpen(false);
  setShowCode(false);
  setCopied(false);
  setRestoring(false);
  setEnteredCode('');
  setResumeNotice('');
 }
 return <>{!embedded&&<button type="button" className="floating-chat guest-launch" aria-label={unread.length?`Chat, ${unread.length} unread`:"Chat"} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>
  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M20 11.5a8.5 8.5 0 0 1-12 7.75L3 21l1.75-5A8.5 8.5 0 1 1 20 11.5Z"/><path d="M8 10h8m-8 4h5"/></svg>Chat{unread.length>0&&<span className="nw-reply-count" aria-label={unread.length+' unread replies'}>{unread.length}</span>}
 </button>}{open&&<Panel ref={panel} className={embedded?'guest-inline guest-widget':'guest-widget'} aria-label="Guest support chat" onCancel={embedded?undefined:e=>{e.preventDefault();dismiss();}}>
 <div className="guest-header"><div><strong>Nickwrite support</strong><small>Guest chat · replies when staff are available</small></div>{!embedded&&<button type="button" aria-label="Close chat" onClick={dismiss}>×</button>}</div>
 <p className="guest-note">Testing only. Do not share private information or documents. New inquiries are accessible for up to 7 days. Save your private access code to return on another device.</p>
 {loaded&&<div className="guest-tracking-status"><strong>{progress.title||guestStage(status,quote)}</strong>
 {progress.steps&&<ol className="nw-guest-steps" aria-label="Inquiry progress">{progress.steps.map((label,i)=><li key={label} aria-current={progress.index===i?'step':undefined} data-reached={i<=progress.index}>{label}</li>)}</ol>}
 <span>{progress.hint}</span>{reference&&<small>Reference: {reference}</small>}{expires&&<small>Access until {new Date(expires).toLocaleString()}</small>}</div>}
 {!loaded&&<p className="guest-note" role="status">{notice?'Session unavailable':'Checking guest session…'}</p>}
 <div className="nw35-resume">
 {reference&&status!=='expired'&&<><button type="button" className="outline" aria-expanded={showCode} onClick={()=>{setShowCode(v=>!v);setCopied(false);}}>{showCode?'Hide private access code':'Save private access code'}</button>{showCode&&<div className="nw35-code-panel"><p>Anyone with this code can access this guest conversation until it expires or is saved to an account. Keep it private. Never send it to support.</p><label>Private access code<input ref={resumeInput} type="text" readOnly value={session} autoComplete="off" spellCheck={false} onFocus={e=>e.target.select()}/></label><button type="button" className="button" onClick={copyCode}>{copied?'Copied':'Copy access code'}</button><small>To return, open Track inquiry and enter this code. The reference alone cannot unlock the conversation.</small></div>}</>}
 <button type="button" className="textbutton" disabled={busy} aria-expanded={restoring} onClick={()=>{setRestoring(v=>!v);setEnteredCode('');setResumeNotice('');}}>{restoring?(tracking&&status==='new'?'Start a new conversation':'Cancel restore'):'Restore an existing inquiry'}</button>
 {restoring&&<form className="nw35-restore-form" onSubmit={restore}><label>Private access code<input type="password" value={enteredCode} onChange={e=>setEnteredCode(e.target.value)} maxLength={70} autoComplete="off" spellCheck={false} required placeholder="Enter your 64-character code"/></label>{reference&&<small>Restoring replaces the conversation in this tab. Save your current access code first if you need it later.</small>}<button className="button" disabled={busy||!enteredCode.trim()}>{busy?'Restoring…':'Restore conversation'}</button></form>}
 {resumeNotice&&<p role="status" className="guest-note">{resumeNotice}</p>}</div>
 {quote&&<GuestQuote key={quote.id} quote={quote} busy={busy} closed={status!=='open'} onRespond={respond}/>}
 {visibleUnread.length>0&&<div className="nw-reply-actions"><button type="button" className="textbutton" onClick={jumpToReply}>View {visibleUnread.length} unread {visibleUnread.length===1?'reply':'replies'} ↓</button><button type="button" className="outline" onClick={()=>checkReplies(session,visibleUnread.map(m=>m.id))}>Mark as read</button></div>}
 {checkingFailed&&reference&&<small role="status">Unread count unavailable. Refresh to try again.</small>}
 {notice&&<p role="status" className="guest-note">{notice}</p>}
 {!(tracking&&status==='new'&&(restoring||(!loaded&&!notice)))&&<><div ref={logRef} className="guest-log" role="log" aria-live="polite">{messages.length===0?<p>Hi! What academic guidance can we help you with?</p>:messages.map(m=><div key={m.id} tabIndex={-1} data-unread={unread.includes(m.id)} className={'guest-bubble '+(m.sender==='guest'?'mine':'theirs')}><small>{m.sender==='guest'?'You':unread.includes(m.id)?'Nickwrite · Unread':'Nickwrite'}</small><p>{m.body}</p></div>)}</div>
 {sent&&<p className="guest-sent" role="status">Message received in this guest conversation. Staff can reply here when available.</p>}
 {messages.length>0&&status!=='expired'&&<p className="guest-note"><a href="/account?tab=guest-archive&auth=register">Save conversation to an account (optional)</a> · Saving closes guest access. First restore this conversation in this tab if you are on another device.</p>}

 {['closed','expired'].includes(status)?<button className="outline" disabled={busy} onClick={reset}>Start a new chat</button>:<><Receptionist key={session} messages={messages} body={body} onPrepare={setBody} disabled={busy}/><form onSubmit={e=>{e.preventDefault();if(body.trim())exchange(body.trim());}}><label className="guest-label">Your message<textarea value={body} onChange={e=>setBody(e.target.value)} maxLength={1000} rows={2} required placeholder="Ask about tutoring or feedback"/></label><button className="button" disabled={busy||!loaded||!session||!body.trim()}>{busy?'Sending…':'Send message'}</button></form></>}
 </>}
 <div className="guest-bottom"><button className="textbutton" disabled={busy} onClick={()=>exchange()}>Refresh</button>{!tracking&&<a href="/track">Track inquiry</a>}<a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp instead ↗</a></div></Panel>}</>;
}
