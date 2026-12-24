'use client';
import {useEffect,useState} from 'react';
const empty={total:0,byId:{},latest:null};

export function useCustomerReplies(db,uid,rows,tab){
 const [summary,setSummary]=useState(empty);
 const ids=JSON.stringify(rows.map(r=>r.id));
 useEffect(()=>{
  const list=JSON.parse(ids);
  if(!uid||!db||!list.length){setSummary(empty);return;}
  let active=true,busy=false;
  async function refresh(){
   if(busy||document.visibilityState==='hidden')return;
   busy=true;
   try{
    const byId={};let total=0,latest=null,stamp=-1;
    for(let i=0;i<list.length;i+=50){
     const {data,error}=await db.from('request_unread_counts')
      .select('request_id,unread_count,latest_unread_at').in('request_id',list.slice(i,i+50)).gt('unread_count',0);
     if(!active)return;
     if(error)throw error;
     for(const row of data){
      total+=Number(row.unread_count);
      byId[row.request_id]=Number(row.unread_count);
      const time=Date.parse(row.latest_unread_at);
      if(time>stamp){latest=row.request_id;stamp=time;}
     }
    }
    if(active)setSummary({uid,ids,total,byId,latest});
   }catch{if(active)setSummary(empty);}
   finally{busy=false;}
  }
  refresh();
  const timer=setInterval(refresh,20000);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('nickwrite-read',refresh);
  return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('nickwrite-read',refresh);};
 },[db,uid,ids,tab]);
 return summary.uid===uid&&summary.ids===ids?summary:empty;
}
