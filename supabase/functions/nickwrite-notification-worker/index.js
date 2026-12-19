// All customer events remain sandbox-only. Explicit, time-limited delivery_test sends only to the fixed admin inbox.
// Do not enable customer delivery or queue mutations in this test worker.
// Deploy with verify_jwt=false: the handler authenticates every POST using NICKWRITE_WORKER_SECRET.
const subjects={"new_request":"New customer request","new_message":"New conversation message","quote_offered":"Your quotation is ready","quote_accepted":"Customer accepted your quotation","quote_declined":"Customer declined your quotation","status_changed":"Your request has been updated","guest_inquiry":"New guest inquiry"};
const liveTestExpiration=Date.parse("2026-12-22T00:00:00Z");
const liveTestIdempotencyKey="eaa5aaf0-7d1c-4be2-baf7-18e14833264c";
function payload(kind){
 if(kind==="delivery_test"){
  return {sender:{name:"Nickwrite",email:"nickwritesupport@gmail.com"},to:[{email:"wickyme740@gmail.com"}],subject:"Nickwrite | Live email delivery test",textContent:"Hi Wickliff,\n\nThis is a real email from Nickwrite's notification system. If you received it, the email delivery connection is working.\n\nThis is an admin-only test; no customer notification was sent.\n\nNickwrite Support",headers:{idempotencyKey:liveTestIdempotencyKey}};
 }
 if(!Object.prototype.hasOwnProperty.call(subjects,kind))throw new Error("Invalid event");
 return {sender:{name:"Nickwrite",email:"nickwritesupport@gmail.com"},to:[{email:"wickyme740@gmail.com"}],subject:"[Sandbox] "+subjects[kind],textContent:"Synthetic Nickwrite notification test. No customer information or payment details. Visit https://nickwrite.vercel.app/account for the portal.",headers:{"X-Sib-Sandbox":"drop"}};
}
async function authorized(supplied,expected){
 if(typeof expected!=="string"||expected.length<32||expected.length>256||
    typeof supplied!=="string"||supplied.length<32||supplied.length>256)return false;
 const encoder=new TextEncoder();
 const [a,b]=await Promise.all([crypto.subtle.digest("SHA-256",encoder.encode(supplied)),crypto.subtle.digest("SHA-256",encoder.encode(expected))]);
 const x=new Uint8Array(a),y=new Uint8Array(b);
 let diff=0;
 for(let i=0;i<x.length;i++)diff|=x[i]^y[i];
 return diff===0;
}
async function handle(req,env,fetcher){
 if(req.method!=="POST")return {status:405,body:{error:"method_not_allowed"}};
 const secret=env("NICKWRITE_WORKER_SECRET");
 if(!await authorized(req.headers.get("x-nickwrite-worker-secret"),secret))return {status:403,body:{error:"forbidden"}};
 let data;try{data=await req.json()}catch{return {status:400,body:{error:"invalid_json"}}}
 if(!data||typeof data!=="object"||Array.isArray(data)||Object.keys(data).length!==1||typeof data.event!=="string"||(data.event!=="delivery_test"&&!Object.prototype.hasOwnProperty.call(subjects,data.event)))return {status:400,body:{error:"invalid_event"}};
 const live=data.event==="delivery_test";
 if(live&&Date.now()>=liveTestExpiration)return {status:410,body:{error:"live_test_expired"}};
 const mode=live?"live_test":"sandbox";
 const key=env("BREVO_API_KEY");
 if(!key)return {status:503,body:{error:"missing_brevo_api_key"}};
 try{
  const r=await fetcher("https://api.brevo.com/v3/smtp/email",{method:"POST",redirect:"error",headers:{"api-key":key,"content-type":"application/json",accept:"application/json"},body:JSON.stringify(payload(data.event))});
  if(r.status!==201)return {status:502,body:{error:"brevo_rejected",providerStatus:r.status,mode,delivered:false}};
  const j=await r.json();
  if(typeof j.messageId!=="string"||!j.messageId)return {status:502,body:{error:"missing_provider_confirmation",mode,delivered:live?null:false}};
  return {status:200,body:{mode,event:data.event,providerAccepted:true,delivered:live?null:false,queueModified:false,...(live?{deliveryStatus:"awaiting_inbox_confirmation"}:{})}};
 }catch{return {status:502,body:{error:"provider_unavailable",mode,delivered:live?null:false}}}
}
Deno.serve(async req=>{const r=await handle(req,k=>Deno.env.get(k),(url,opts)=>fetch(url,{...opts,signal:AbortSignal.timeout(10000)}));return Response.json(r.body,{status:r.status,headers:{'Cache-Control':'no-store'}});});
