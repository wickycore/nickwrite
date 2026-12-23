import PublicHeader from '../components/public-header';
import ServiceCatalog from '../components/service-catalog';
import {groups} from '../../lib/service-catalog.mjs';
import GuestChat from '../components/guest-chat';
export const metadata={title:'Explore academic support services | Nickwrite',description:'Browse tutoring, research guidance, feedback and academic support options.',robots:{index:false,follow:false}};
export default async function Services({searchParams}){
 const query=await searchParams;
 const initialGroup=groups.some(g=>g.id===query?.category)?query.category:'all';
 return <div className="site-v10 site-v11 nw32 nw32-directory"><PublicHeader/><main><div className="testing-strip">Testing release · Use fictional information only · No paid bookings</div><section className="nw32-section"><a className="nw32-link" href="/">← Home</a><h1>Academic support services.</h1><p>Explore the complete catalog by subject, or search for the guidance you need.</p><ServiceCatalog initialGroup={initialGroup}/><div className="nw32-directory-help"><a className="button" href="/request">Describe your own request →</a><a className="nw32-link" href="/research">Research center →</a></div></section></main><footer className="nw32-footer"><a className="brand" href="/"><b>N</b>nick<span>write.</span></a><div><a href="/track">Track inquiry</a><a href="/privacy">Privacy</a><a href="/terms">Testing terms</a></div><GuestChat/></footer></div>;
}
