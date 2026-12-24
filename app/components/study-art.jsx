// Decorative linework for the homepage and subject navigation.
export function SubjectIcon({group}){
 const paths={
  coursework:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14',
  writing:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4M4 16l4 4M13 20h8',
  doctoral:'m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v8',
  stem:'M4 4v16h17M8 16v-4m5 4V6m5 10V9',
  presentation:'M2 4h20M4 4v12h16V4M8 21l4-5 4 5M8 12l3-3 3 2 3-4',
  all:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'
 };
 return <svg className="subject-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[group]||paths.all}/></svg>;
}

export default function StudyArt(){
 return <svg className="study-art" viewBox="0 0 500 175" aria-hidden="true" fill="none" stroke="#163747" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2">
  <defs>
   <pattern id="page-shade" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path stroke="#8aa59d" strokeWidth="1" d="M0 0v5"/></pattern>
   <linearGradient id="paper"><stop stopColor="#fffdf4"/><stop offset=".46" stopColor="#fffcf4"/><stop offset=".51" stopColor="#e5e2d1"/><stop offset=".56" stopColor="#fffef7"/></linearGradient>
  </defs>
  <ellipse cx="237" cy="153" rx="207" ry="11" fill="#a7cdc1" opacity=".52" stroke="none"/>
  <circle cx="293" cy="83" r="65" fill="#ffd886" stroke="none"/>
  <g stroke="#267e6e" strokeWidth="1.6">
   <path d="M135 142Q58 112 56 50Q91 60 95 105Q95 67 124 45Q143 81 116 113Q145 92 175 97L154 147Z" fill="#82bba5"/>
   <path d="M72 77l48 63m-1-70-12 53m50-18-37 28"/>
   <path d="M346 143Q375 86 422 88Q406 136 346 143Z" fill="#489887"/><path d="M353 142l54-46" stroke="#d8f4d9"/>
  </g>
  <path d="M42 148h414M17 148h12m440 0h9"/>
  <path d="M100 87l139-1 121-12 40 67-146 12-16 5-18-5-154-9Z" fill="#0c655e"/>
  <path d="M105 86 80 137q68-10 151 13l12 1q53-17 142-16l-34-58Z" fill="#f5dfb4"/>
  <path d="M82 128q85-9 152 18m14-1q64-21 133-15M88 121q65-7 110 10m103 2q42-9 77-8" strokeWidth="1.3" stroke="#886e54"/>
  <path d="M116 57Q194 46 237 87Q279 37 342 47L375 124Q303 114 237 148Q175 112 89 121Z" fill="url(#paper)"/>
  <path d="M123 63Q185 49 237 87L237 148Q181 110 92 117Z" fill="url(#page-shade)" stroke="none" opacity=".25"/>
  <path d="M237 87v61M111 69q54-17 110 14M259 81q28-22 67-21" strokeWidth="1.5"/>
  <g strokeWidth="1.4" stroke="#72878b">
   <path d="M133 78q44-9 82 10M129 87q44-9 85 10M126 96q44-9 85 10M124 105q22-4 49 0M268 87q32-19 62-15M262 100q34-19 73-16M259 112q41-20 81-17M259 122q24-13 51-15"/>
  </g>
  <path d="M153 111l-16 42 12-4 7 9 14-45" fill="#ef986e" strokeWidth="1.6"/>
  <g transform="translate(314 104) rotate(-45)">
   <path d="M0 0 22-9h95q11 9 0 18H22Z" fill="#ffcb64"/>
   <path d="M22-9 18 0l4 9L0 0Z" fill="#fff1d2"/><path d="M0 0 8-3v6Z" fill="#163747"/>
   <path d="M106-9h11q11 9 0 18h-11Z" fill="#e68b74"/><path d="M97-9h9V9h-9Z" fill="#fffdf5"/>
   <path d="M18 0h79M26 5h69" strokeWidth="1.2"/>
  </g>
  <path d="M177 39q17-38 54-17t-6 18q-26-13 27-28" strokeDasharray="4 5" stroke="#447a74" strokeWidth="1.5"/>
  <path d="M153 23v20m-10-10h20M429 50v22m-11-11h22M34 101v12m-6-6h12" stroke="#156e60" strokeWidth="2.6"/>
 </svg>;
}
