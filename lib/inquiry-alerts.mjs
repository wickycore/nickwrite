// Subscribe only to the signed-in admin's alerts. Re-read through RLS on each change.
export function watchInquiries(db,uid,show,connection,offline){
  let active=true,loading=false,again=false;
  async function refresh(){
    if(!active)return;
    if(loading){again=true;return;}
    loading=true;
    try{
      const {data,count,error}=await db.from('admin_inquiry_alerts')
        .select('id,revision,guest_id,request_id,received_at',{count:'exact'})
        .eq('recipient_id',uid).eq('dismissed',false)
        .order('received_at',{ascending:false}).limit(3);
      if(!active)return;
      if(error)throw error;
      show({rows:data,count:count??data.length});
      offline(false);
    }catch{if(active)offline(true);}
    finally{
      loading=false;
      if(again){again=false;refresh();}
    }
  }
  const channel=db.channel('inquiry-alerts:'+uid);
  for(const event of ['INSERT','UPDATE']){
    channel.on('postgres_changes',{event,schema:'public',table:'admin_inquiry_alerts',filter:'recipient_id=eq.'+uid},refresh);
  }
  channel.subscribe(status=>{
    if(!active)return;
    connection(status==='SUBSCRIBED');
    if(status==='SUBSCRIBED')refresh();
  });
  refresh();
  const timer=setInterval(refresh,15000);
  const resume=()=>{if(document.visibilityState==='visible')refresh();};
  document.addEventListener('visibilitychange',resume);
  return ()=>{
    active=false;
    clearInterval(timer);
    document.removeEventListener('visibilitychange',resume);
    db.removeChannel(channel);
  };
}
