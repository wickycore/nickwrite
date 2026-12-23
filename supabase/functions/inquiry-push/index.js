import push from 'npm:web-push@3.6.7';
function backendConfig(env){
 const url=env("SUPABASE_URL"),legacy=env("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!url.startsWith("https://"))return null;
 if(typeof legacy==="string"&&legacy.split(".").length===3)return {url:url.replace(/\/$/,""),key:legacy,jwt:true};
 let modern;try{modern=JSON.parse(env("SUPABASE_SECRET_KEYS")||"{}").default}catch{}
 if(typeof modern==="string"&&modern.startsWith("sb_secret_"))return {url:url.replace(/\/$/,""),key:modern,jwt:false};
 return null;
}
async function rpc(cfg,name,body,fetcher){
 const headers={"Content-Type":"application/json","apikey":cfg.key,accept:"application/json"};
 if(cfg.jwt)headers.Authorization="Bearer "+cfg.key;
 const r=await fetcher(cfg.url+"/rest/v1/rpc/"+name,{method:"POST",headers,body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error("database_rpc_failed");
 return await r.json();
}

const allowed=/^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)\/[a-zA-Z0-9_:.\/-]+$/;
function prepare(endpoint,keys){
 if(!allowed.test(endpoint))throw Error('unsupported');
 return push.generateRequestDetails({endpoint},null,{
   TTL:900,urgency:'high',topic:'nickwrite-inbox',
   vapidDetails:{subject:'https://nickwrite.vercel.app',...keys}
 });
}
Deno.serve(async request=>{
 if(request.method!=='POST')return new Response(null,{status:405});
 const token=request.headers.get('x-inquiry-token')||'';
 if(!/^[a-f0-9]{64}$/.test(token))return new Response(null,{status:401});
 const cfg=backendConfig(k=>Deno.env.get(k));
 const call=(name,args)=>rpc(cfg,name,args,fetch);
 try{
   // Only a one-use token issued by the database can select a delivery target.
   const job=await call('take_inquiry_push',{p_token:token});
   if(!job)return new Response(null,{status:403});
   if(job.setup){
     const keys=job.keys||push.generateVAPIDKeys();
     const sample=prepare('https://fcm.googleapis.com/wp/example',keys);
     if(!sample.headers.Authorization&&!sample.headers.authorization)throw Error('signing');
     if(!job.keys)await call('setup_inquiry_push',{p_keys:keys});
     return Response.json({ready:true});
   }
   const outcomes=await Promise.allSettled(job.devices.map(async device=>{
     const {headers}=prepare(device.endpoint,job.keys);
     const response=await fetch(device.endpoint,{method:'POST',headers,redirect:'error',signal:AbortSignal.timeout(8000)});
     await response.body?.cancel();
     if([404,410].includes(response.status))await call('expire_inquiry_push',{p_id:device.id});
     return response.ok;
   }));
   const sent=outcomes.filter(x=>x.status==='fulfilled'&&x.value).length;
   return Response.json({sent},{status:sent===outcomes.length?200:502});
 }catch{return Response.json({error:'dispatch failed'},{status:500});}
});
