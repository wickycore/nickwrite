'use client';
import {useEffect,useRef,useState} from 'react';

import {checkPushTest} from '../../lib/check-push-test.mjs';

function applicationKey(value){
  const base64=value.replace(/-/g,'+').replace(/_/g,'/');
  return Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
}

export default function PushSettings({db}){
  const [state,setState]=useState('checking');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [retry,setRetry]=useState(0);
  const current=useRef(null);
  async function device(action,sub){
    const {data,error}=await db.rpc('admin_push_device',{p_action:action,p_endpoint:sub?.endpoint??null});
    if(error||!data)throw Error('Device unavailable');
    return data;
  }

  useEffect(()=>{
    let active=true;
    async function check(){
      if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
        setState('unsupported');return;
      }
      try{
        const reg=await navigator.serviceWorker.register('/admin-push.js',{scope:'/admin'});
        const sub=await reg.pushManager.getSubscription();
        const result=await device('status',sub);
        if(!active)return;
        current.current={reg,sub,key:result.key};
        setState(result.enabled?'on':Notification.permission==='denied'?'blocked':'off');
      }catch{if(active)setState('error');}
    }
    check();
    return ()=>{active=false;current.current=null;};
  },[db,retry]);

  async function change(action){
    if(busy||!current.current)return;
    const session=current.current;
    setBusy(true);
    setMessage('');
    try{
      if(action==='enable'){
        const permission=await Notification.requestPermission();
        if(permission!=='granted'){
          setState(permission==='denied'?'blocked':'off');
          setMessage('Notifications were not enabled.');
          return;
        }
        await navigator.serviceWorker.ready;
        session.sub=await session.reg.pushManager.subscribe({
          userVisibleOnly:true,applicationServerKey:applicationKey(session.key)
        });
        const result=await device('enable',session.sub);
        if(!result.enabled)throw Error();
        setState('on');
        setMessage('Enabled. Send a test to check delivery.');
      }else if(action==='disable'){
        await device('disable',session.sub);
        setState('off');
        await session.sub.unsubscribe().catch(()=>false);
        session.sub=null;
        setMessage('Alerts are off for this browser.');
      }else{
        await device('test',session.sub);
        setMessage('Test queued. Checking the push service…');
        const result=await checkPushTest(()=>device('result',session.sub),()=>current.current===session);
        if(!result)return;
        if(result==='unregistered'){
          setState('off');
          setMessage('This registration is no longer active. Enable alerts again.');
        }else if(result==='accepted'){
          setMessage('The push service accepted the test. Look for Nickwrite on your phone. If nothing appears, check that Chrome can show notifications in Android settings.');
        }else if(result==='failed'){
          setMessage('The push service could not send the test. Wait 30 seconds and retry.');
        }else{
          setMessage('Test status unavailable. Check your phone before trying again.');
        }
      }
    }catch{
      setMessage(action==='test'?'Could not queue a test. Wait 30 seconds and try again.':'Could not update alerts. Check site permissions and try again.');
    }finally{setBusy(false);}
  }

  return <section aria-label="Device alerts" style={{padding:'16px',border:'1px solid #d6e1e6',borderRadius:14,marginBottom:18}}>
    <h3>Phone notifications</h3>
    <p>Get a private alert for new inquiries and replies, even when this tab is closed. Alerts stay on after sign-out. Enable them only on a personal device.</p>
    {state==='checking'&&<p>Checking this browser…</p>}
    {state==='unsupported'&&<p>Open the admin dashboard in Chrome on Android to set up alerts.</p>}
    {state==='blocked'&&<p>Allow notifications for this site in your browser settings, then reload.</p>}
    {state==='error'&&<button className="outline" onClick={()=>{setState('checking');setRetry(n=>n+1);}}>Retry device check</button>}
    {state==='off'&&<button disabled={busy} className="button" onClick={()=>change('enable')}>Enable phone alerts</button>}
    {state==='on'&&<>
      <p>{Notification.permission==='granted'?'On for this browser':'Allow notifications in browser settings to receive alerts.'}</p>
      <div className="inbox-top">
        <button className="button" disabled={busy||Notification.permission!=='granted'} onClick={()=>change('test')}>Send test alert</button>
        <button className="outline" disabled={busy} onClick={()=>change('disable')}>Turn off on this device</button>
      </div>
    </>}
    <div role="status">{message||(busy?'Updating…':'')}</div>
  </section>;
}
