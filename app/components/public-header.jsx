'use client';
import {useEffect,useRef} from 'react';
import {usePathname} from 'next/navigation';

const links=[['/services','Services'],['/#process','How it works'],['/research','Research'],['/track','Track inquiry'],['/request','Start an inquiry']];
export default function PublicHeader(){
 const path=usePathname();
 const menu=useRef(null);
 const close=()=>menu.current?.removeAttribute('open');
 useEffect(()=>{
  function outside(e){if(!menu.current?.contains(e.target))close();}
  document.addEventListener('pointerdown',outside);
  document.addEventListener('focusin',outside);
  return ()=>{
   document.removeEventListener('pointerdown',outside);
   document.removeEventListener('focusin',outside);
  };
 },[]);
 const link=([href,label])=><a key={href} href={href} aria-current={path===href?'page':undefined} onClick={close}>{label}</a>;
 return <header className="home-header nw32-header">
  <a className="brand" href="/" aria-label="Nickwrite home"><b>N</b>nick<span>write.</span></a>
  <nav aria-label="Main navigation">{links.slice(0,3).map(link)}</nav>
  <div className="header-actions">
   <a href="/track" className="nw32-track-link" aria-current={path==='/track'?'page':undefined}>Track inquiry</a>
   <a href="/account" className="nw32-signin">Sign in <span aria-hidden="true">↗</span></a>
   <details ref={menu} className="nw34-mobile-menu" onKeyDown={e=>{
    if(e.key==='Escape'){close();menu.current.querySelector('summary')?.focus();}
   }}>
    <summary aria-label="Menu"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M2 5h16M2 10h16M2 15h16"/></svg></summary>
    <nav aria-label="Mobile site navigation">{links.map(link)}</nav>
   </details>
  </div>
 </header>;
}
