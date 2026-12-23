export async function checkPushTest(read,active,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
  for(const delay of [1000,1500,2500,4000,5000,6000,7000]){
    await wait(delay);
    if(!active())return null;
    try{
      const {outcome}=await read();
      if(!active())return null;
      if(outcome!=='pending')return outcome||'unknown';
    }catch{
      // A transient network failure should not result in a second push.
    }
  }
  return active()?'unknown':null;
}
