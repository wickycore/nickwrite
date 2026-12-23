'use client';
import {useEffect,useState} from 'react';
import {watchInquiries} from '../../lib/inquiry-alerts.mjs';
import styles from './inquiry-alerts.module.css';

export default function InquiryAlerts({db,uid,onOpen}){
  const [feed,setFeed]=useState({rows:[],count:0});
  const [live,setLive]=useState(false);
  const [offline,setOffline]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>watchInquiries(db,uid,setFeed,setLive,setOffline),[db,uid]);
  useEffect(()=>{
    if(!feed.count)return;
    const title=document.title;
    document.title='('+feed.count+') Nickwrite inquiries';
    return ()=>{document.title=title;};
  },[feed.count]);

  async function dismiss(row){
    setError('');
    try{
      const {error}=await db.from('admin_inquiry_alerts').update({dismissed:true})
        .eq('recipient_id',uid).eq('id',row.id).eq('revision',row.revision);
      if(error)throw error;
      setFeed(old=>old.rows.some(r=>r.revision===row.revision)
        ?{rows:old.rows.filter(r=>r.revision!==row.revision),count:Math.max(0,old.count-1)}:old);
    }catch{setError('Could not dismiss the alert. Please try again.');}
  }
  const first=feed.rows[0];
  if(!first&&!offline&&!error)return null;
  return <section aria-label="Inquiry alerts" className={styles.alerts}>
    <div role="status" aria-live="polite" aria-atomic="true">
      {first&&<strong key={first.revision}>{feed.count} {feed.count===1?'conversation needs':'conversations need'} attention</strong>}
      <small>{offline?'Alerts unavailable. Retrying…':live?'Live alerts':'Checking every 15 seconds'}</small>
    </div>
    {error&&<p role="alert">{error}</p>}
    {feed.rows.map(row=><div key={row.id} className={styles.row}>
      <span>{row.guest_id?'Guest chat':'Customer request'} · {new Date(row.received_at).toLocaleString()}</span>
      <button type="button" className="button" onClick={()=>onOpen(row)}>{row.guest_id?'Open chat':'Open request'}</button>
      <button type="button" className="outline" onClick={()=>dismiss(row)}>Dismiss</button>
    </div>)}
    {feed.count>feed.rows.length&&<small>Showing the latest alerts. Dismiss reviewed items to see older ones.</small>}
  </section>;
}
