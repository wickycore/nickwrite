// A guest reference is not a credential. Only the full random 256-bit code can restore access.
export const guestStorageKey='nickwrite-guest-session-v1';
export const normalizeGuestCode=value=>typeof value==='string'&&/^[a-f0-9]{64}$/i.test(value.trim())?value.trim().toLowerCase():null;
export const canResume=data=>!!data&&['open','closed'].includes(data.status)&&/^G-[0-9A-F]{8}$/.test(data.reference??'')&&!!data.expires_at&&new Date(data.expires_at).getTime()>Date.now();
export const validRecordId=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)?value.toLowerCase():null;
export function receptionistPrompt(body){
 const s=String(body??'').toLowerCase();
 if(/\b(price|cost|quote|quotation|how much|payment|pay)\b/.test(s))return 'A staff member will review your requirements and prepare a quotation. No price or payment is confirmed here.';
 if(/\b(urgent|deadline|today|tomorrow|asap)\b/.test(s))return 'Let us know your preferred date and time zone. A staff member will confirm availability; no deadline is guaranteed.';
 return 'Tell us what you want to understand or improve. You can include your academic level and preferred date so our team can review your inquiry.';
}
export function intakeDetails({topic='',level='',date='',goal=''}={}){
 const values=[['Subject or topic',topic],['Academic level',level],['Preferred date / time zone',date],['Learning goal',goal]].map(([label,v])=>[label,String(v).trim().replace(/[\r\n]+/g,' ')]).filter(([,v])=>v);
 if(!values.length)return '';
 return ('Additional learning-support details:\n'+values.map(([label,v])=>label+': '+v.slice(0,200)).join('\n')).slice(0,1000);
}
