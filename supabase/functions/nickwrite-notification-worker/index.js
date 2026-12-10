// Sandbox only: service-role authorization, fixed test recipient, no customer queue mutations or real delivery.
const subjects={"new_request":"New customer request","new_message":"New conversation message","quote_offered":"Your quotation is ready","quote_accepted":"Customer accepted your quotation","quote_declined":"Customer declined your quotation","status_changed":"Your request has been updated","guest_inquiry":"New guest inquiry"};
function payload(kind){
 if(!Object.prototype.hasOwnProperty.call(subjects,kind))throw new Error("Invalid event");
 return {sender:{name:"Nickwrite",email:"nickwritesupport@gmail.com"},to:[{email:"wickyme740@gmail.com"}],subject:"[Sandbox] "+subjects[kind],textContent:"Synthetic Nickwrite notification test. No customer information or payment details. Visit https://nickwrite.vercel.app/account for the portal.",headers:{"X-Sib-Sandbox":"drop"}};
}
async function handle(req,env,fetcher){
 if(req.method!=="POST")return {status:405,body:{error:"method_not_allowed"}};
 const role=env("SUPABASE_SERVICE_ROLE_KEY");
 if(!role||req.headers.get("authorization")!=="Bearer "+role)return {status:403,body:{error:"forbidden"}};
 let data;try{data=await req.json()}catch{return {status:400,body:{error:"invalid_json"}}}
 if(!data||typeof data!=="object"||Array.isArray(data)||Object.keys(data).length!==1||typeof data.event!=="string"||!Object.prototype.hasOwnProperty.call(subjects,data.event))return {status:400,body:{error:"invalid_event"}};
 const key=env("BREVO_API_KEY");
 if(!key)return {status:503,body:{error:"missing_brevo_api_key"}};
 try{
  const r=await fetcher("https://api.brevo.com/v3/smtp/email",{method:"POST",redirect:"error",headers:{"api-key":key,"content-type":"application/json",accept:"application/json"},body:JSON.stringify(payload(data.event))});
  if(r.status!==201)return {status:502,body:{error:"brevo_rejected",providerStatus:r.status,mode:"sandbox",delivered:false}};
  const j=await r.json();
  if(typeof j.messageId!=="string"||!j.messageId)return {status:502,body:{error:"missing_provider_confirmation",mode:"sandbox",delivered:false}};
  return {status:200,body:{mode:"sandbox",event:data.event,providerAccepted:true,delivered:false,queueModified:false}};
 }catch{return {status:502,body:{error:"provider_unavailable",mode:"sandbox",delivered:false}}}
}
Deno.serve(async req=>{const r=await handle(req,k=>Deno.env.get(k),(url,opts)=>fetch(url,{...opts,signal:AbortSignal.timeout(10000)}));return Response.json(r.body,{status:r.status,headers:{'Cache-Control':'no-store'}});});
