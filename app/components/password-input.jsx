'use client';
import {useState} from 'react';
export default function PasswordInput({login}){
 const [visible,setVisible]=useState(false);
 return <div className="nw-password">
  <label htmlFor="nw-password">{login?'Password':'New password'}</label>
  <div>
   <input id="nw-password" name="password" type={visible?'text':'password'} required minLength={login?1:12} maxLength={128}
    aria-describedby={login?undefined:'password-length'} autoComplete={login?'current-password':'new-password'}/>
   <button type="button" aria-controls="nw-password" aria-label={visible?'Hide password':'Show password'} onClick={()=>setVisible(v=>!v)}>{visible?'Hide':'Show'}</button>
  </div>
  {!login&&<small id="password-length">Use at least 12 characters.</small>}
 </div>;
}
