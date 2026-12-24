'use client';
import {useState,useRef,useEffect} from 'react';
import {groups,catalog,searchCatalog} from '../../lib/service-catalog.mjs';
import {guestLink} from '../../lib/guest-request.mjs';
export default function ServiceCatalog({onSelect,initialGroup='all',selected='',compact=false}){
 const [query,setQuery]=useState(''),[group,setGroup]=useState(initialGroup),[expanded,setExpanded]=useState({});
 const search=useRef(null),category=useRef(null);
 // Adopt any input entered while the server-rendered page was loading.
 useEffect(()=>{
  const sync=()=>{
   if(search.current)setQuery(search.current.value);
   if(category.current)setGroup(category.current.value);
  };
  sync();
  window.addEventListener('pageshow',sync);
  return ()=>window.removeEventListener('pageshow',sync);
 },[]);
 const results=searchCatalog(query,group);const count=results.reduce((n,g)=>n+g.items.length,0);
 return <div className={'service-catalog'+(compact?' compact-catalog':'')}><div className="catalog-controls"><label>Search academic services<input type="search" ref={search} defaultValue="" onInput={e=>setQuery(e.target.value)} placeholder="Try dissertation, SPSS, nursing…"/></label><label>Category<select ref={category} defaultValue={initialGroup} onChange={e=>setGroup(e.target.value)}><option value="all">All categories</option>{groups.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label></div><p className="catalog-count" role="status">{count} of {catalog.length} support options</p>
 {(query||group!=='all')&&<button type="button" className="reset-catalog" onClick={()=>{search.current.value='';category.current.value='all';setQuery('');setGroup('all');setExpanded({});search.current?.focus();}}>Clear filters ✕</button>}
 <div className="catalog-grid" data-single={results.length===1}>{results.map(g=>{const full=!!query.trim()||group!=='all'||expanded[g.id];const limit=compact?2:4;const items=full?g.items:g.items.slice(0,limit);return <article className={'catalog-category '+(g.id==='doctoral'?'doctoral-category':'')} key={g.id}><div className="catalog-category-top"><small>{g.items.length} {g.items.length===1?'option':'options'}</small>{g.id==='doctoral'&&<span>POSTGRADUATE</span>}</div><h3>{g.title}</h3><p>{g.description}</p><div className="catalog-items">{items.map(item=>onSelect?<button type="button" key={item.id} className={selected===item.id?'chosen':''} aria-pressed={selected===item.id} onClick={()=>onSelect(item)}>{item.title}<span aria-hidden="true">{selected===item.id?'✓':'›'}</span></button>:<a key={item.id} href={guestLink(item.id)}>{item.title}<span aria-hidden="true">›</span></a>)}</div>{!query.trim()&&group==='all'&&g.items.length>limit&&<button type="button" className="textbutton" aria-expanded={!!expanded[g.id]} onClick={()=>setExpanded(old=>({...old,[g.id]:!old[g.id]}))}>{expanded[g.id]?'Show fewer':'View all '+g.items.length+' options'} {expanded[g.id]?'−':'+'}</button>}</article>})}</div>{count===0&&<div className="empty"><strong>No exact match</strong><p>{group!=='all'?'Try clearing the category or describe the support you need.':'Try a shorter phrase or describe what you need.'}</p>{onSelect?<button type="button" className="button" onClick={()=>onSelect(catalog.find(i=>i.id==='custom-support'))}>Custom support</button>:<a className="button" href={guestLink('custom-support')}>Custom support →</a>}</div>}</div>;
}
