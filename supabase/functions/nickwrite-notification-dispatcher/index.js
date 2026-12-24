// Nickwrite automatic email dispatcher. No client-controlled recipients or mail content.
// Scheduler tokens are generated in the database, valid for two minutes and atomically consumed once.
const SUPPORT_EMAIL="nickwritesupport@gmail.com";
const SITE="https://nickwrite.vercel.app";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EVENT_NAMES=new Set(["new_request","quote_offered","quote_accepted","quote_declined","new_message","status_changed","guest_inquiry"]);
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
function emailPayload(job){
 if(!EVENT_NAMES.has(job.event_kind)||typeof job.recipient_email!=="string"||job.recipient_email.length>254||!EMAIL.test(job.recipient_email)
   ||typeof job.staff_recipient!=="boolean"||typeof job.test_job!=="boolean"||!UUID.test(job.job_id))throw Error("invalid_job");
 if((job.test_job||["new_request","guest_inquiry","quote_accepted","quote_declined"].includes(job.event_kind))&&!job.staff_recipient)throw Error("invalid_recipient");
 const staff=job.staff_recipient;
 const specs={
  new_request:["New Nickwrite inquiry","A customer submitted a new support request."],
  guest_inquiry:["New Nickwrite guest inquiry","A visitor started a new support conversation."],
  quote_offered:["Your Nickwrite quotation is ready","A quotation is available for review in your Nickwrite account."],
  quote_accepted:["Nickwrite quotation accepted","A customer accepted their quotation."],
  quote_declined:["Nickwrite quotation declined","A customer declined their quotation."],
  new_message:staff?["New Nickwrite customer message","A customer sent a new message."]:["New message from Nickwrite","Your Nickwrite support team sent a new message."],
  status_changed:["Your Nickwrite request has been updated","Your request status has changed. Sign in for the latest details."]
 };
 let [subject,line]=specs[job.event_kind];
 const guestId=UUID.test(job.guest_thread_id??'')?job.guest_thread_id.toLowerCase():null;
 const requestId=UUID.test(job.request_id??'')?job.request_id.toLowerCase():null;
 const ref=(typeof job.request_reference==="number"||typeof job.request_reference==="string")&&/^\d{1,18}$/.test(String(job.request_reference))?"Reference: NW-"+String(job.request_reference).padStart(6,"0")+"\n\n":guestId?"Reference: G-"+guestId.slice(0,8).toUpperCase()+"\n\n":"";
 const destination=staff?(guestId?"/admin?guest="+guestId:requestId?"/admin?request="+requestId:"/admin"):job.event_kind==="new_message"&&requestId?"/account?tab=messages&conversation="+requestId:"/account";
 const intro=job.test_job?"This is an admin-only scheduled email test. No customer was contacted.\n\n":"";
 if(job.test_job)subject="[Automation test] "+subject;
 return {sender:{name:"Nickwrite",email:SUPPORT_EMAIL},replyTo:{name:"Nickwrite Support",email:SUPPORT_EMAIL},
 to:[{email:job.recipient_email}],subject,textContent:"Hello,\n\n"+intro+ref+line+"\n\nSign in to Nickwrite: "+SITE+destination+"\n\nNickwrite Support",
 headers:{idempotencyKey:job.job_id}};
}
async function sendJob(job,cfg,brevoKey,fetcher){
 if(!job||typeof job!=="object"||!UUID.test(job.job_id)||!UUID.test(job.lease_token))return "unrecorded";
 let outcome="failed",providerId=null,error="invalid_job";
 try{
  const payload=emailPayload(job);
  try{
   const resp=await fetcher("https://api.brevo.com/v3/smtp/email",{method:"POST",redirect:"error",signal:AbortSignal.timeout(10000),headers:{"api-key":brevoKey,"Content-Type":"application/json",accept:"application/json"},body:JSON.stringify(payload)});
   if(resp.status===201){
    let data;try{data=await resp.json()}catch{}
    if(typeof data?.messageId==="string"&&data.messageId.length>0&&data.messageId.length<=500){outcome="sent";providerId=data.messageId;error=null;}
    else error="provider_confirmation_missing_delivery_unknown";
   }else if(resp.status===429){outcome="retry";error="provider_429";}
   else error=Number.isInteger(resp.status)&&resp.status>=100&&resp.status<=599?"provider_"+resp.status:"provider_unknown";
  }catch{error="provider_unavailable_delivery_unknown";}
 }catch{}
 try{
  const ok=await rpc(cfg,"nickwrite_finish_email_job",{p_job:job.job_id,p_token:job.lease_token,p_outcome:outcome,p_provider_id:providerId,p_error:error},fetcher);
  return ok===true?outcome:"unrecorded";
 }catch{return "unrecorded";}
}
async function handle(req,env,fetcher){
 if(req.method!=="POST")return {status:405,body:{error:"method_not_allowed"}};
 const nonce=req.headers.get("x-nickwrite-dispatch-nonce");
 if(typeof nonce!=="string"||!/^[a-f0-9]{64}$/.test(nonce))return {status:403,body:{error:"forbidden"}};
 let input;try{input=await req.json()}catch{return {status:400,body:{error:"invalid_json"}}}
 if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).length!==1||input.action!=="dispatch")return {status:400,body:{error:"invalid_action"}};
 const cfg=backendConfig(env),brevoKey=env("BREVO_API_KEY");
 if(!cfg||!brevoKey)return {status:503,body:{error:"missing_backend_configuration"}};
 let consumed;try{consumed=await rpc(cfg,"nickwrite_consume_email_dispatch_nonce",{p_nonce:nonce},fetcher)}catch{return {status:502,body:{error:"authorization_unavailable"}}}
 if(consumed!==true)return {status:403,body:{error:"forbidden"}};
 let jobs;try{jobs=await rpc(cfg,"nickwrite_claim_email_batch_v2",{},fetcher)}catch{return {status:502,body:{error:"claim_failed"}}}
 if(!Array.isArray(jobs)||jobs.length>5)return {status:502,body:{error:"invalid_batch"}};
 const counts={claimed:jobs.length,sent:0,retry:0,failed:0,unrecorded:0};
 const results=await Promise.all(jobs.map(job=>sendJob(job,cfg,brevoKey,fetcher)));
 for(const r of results)counts[r]++;
 return {status:counts.unrecorded?502:200,body:counts};
}
export {emailPayload,handle};
if(typeof Deno!=="undefined")Deno.serve(async req=>{
 const result=await handle(req,k=>Deno.env.get(k),(url,opts)=>fetch(url,opts));
 return Response.json(result.body,{status:result.status,headers:{"Cache-Control":"no-store"}});
});
