export function guestProgress(status,quote,messages=[]){
 if(status==='expired')return {hint:'Start a new chat to contact support.'};
 if(status==='closed')return {hint:'This chat has ended. Start a new one for another question.'};
 if(status==='new')return {hint:'Send a message or restore an inquiry with your private code.'};
 const steps=['Received','Discussion','Quote','Decision'];
 if(quote?.status==='accepted')return {steps,index:3,hint:'Check the conversation for next steps. No payment is due in testing.'};
 if(quote?.status==='declined')return {steps,index:3,hint:'Message support if you want to discuss a different scope.'};
 if(quote?.status==='offered')return {steps,index:2,hint:'Review the test quotation below and choose whether to accept it.'};
 if(messages.some(m=>m.sender==='staff')){
   const replied=messages.at(-1)?.sender==='staff';
   return {steps,index:1,title:replied?'Support replied':'Follow-up sent',hint:replied?'Read the reply below and continue the discussion.':'Waiting for support. Save your access code to return.'};
 }
 return {steps,index:0,hint:'Waiting for support. Save your access code to return. Quotes are optional.'};
}
