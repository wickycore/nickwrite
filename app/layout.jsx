import './globals.css';
import './premium.css';
import './public.css';
export const metadata={metadataBase:new URL('https://nickwrite.vercel.app'),title:'Nickwrite — Assignment & Coursework Support',description:'Academic guidance for coursework, research papers, dissertations, theses, doctoral research, lab reports and study preparation. Request help or contact Nickwrite.',applicationName:'Nickwrite',robots:{index:false,follow:false},openGraph:{siteName:'Nickwrite',title:'Nickwrite — Get the right academic help',description:'Research guidance, tutoring, editing and feedback on your own work.',type:'website',locale:'en_US'},twitter:{card:'summary_large_image',title:'Nickwrite — Get the right academic help',description:'Research guidance, tutoring, editing and feedback.'}};
export default function Layout({children}){return <html lang="en"><body><a className="skip-link" href="#main-content">Skip to content</a><div id="main-content" tabIndex={-1}>{children}</div></body></html>;}
