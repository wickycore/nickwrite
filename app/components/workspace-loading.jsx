'use client';
import {useState,useEffect} from 'react';

export default function WorkspaceLoading({admin=false}){
 const [slow,setSlow]=useState(false);
 useEffect(()=>{
  const timer=setTimeout(()=>setSlow(true),9000);
  return ()=>clearTimeout(timer);
 },[]);
 return <section className="workspace-loading">
  <span aria-hidden="true" className="workspace-spin"/>
  <div role="status">
   <strong>{admin?'Checking admin access…':'Opening your workspace…'}</strong>
   {slow&&<p>This is taking longer than usual. Check your connection or reload the page.</p>}
  </div>
  {slow&&<button type="button" className="outline" onClick={()=>window.location.reload()}>Reload page</button>}
 </section>;
}
