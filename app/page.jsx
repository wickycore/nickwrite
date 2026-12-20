import GuestChat from './components/guest-chat';
import SampleGallery from './components/sample-gallery';
import PublicHeader from './components/public-header';
export const metadata={alternates:{canonical:'https://nickwrite.vercel.app'}};
const whatsapp='https://wa.me/17787445160?text=Hi%21%20I%20need%20help%20with%20my%20coursework.';
const categories=[
 {name:'Coursework & tutoring',desc:'Projects, study preparation and subject guidance.',group:'coursework',tone:'blue'},
 {name:'Writing & research',desc:'Essays, research papers and draft feedback.',group:'writing',tone:'sand'},
 {name:'Dissertations & PhD',desc:'Proposal, methodology and defense support.',group:'doctoral',tone:'violet'},
 {name:'STEM & data',desc:'Programming, labs, mathematics and statistics.',group:'stem',tone:'teal'},
 {name:'Presentations',desc:'Slides, posters and delivery coaching.',group:'presentation',tone:'rose'},
 {name:'Explore all services',desc:'Healthcare, business, editing and more.',group:'all',tone:'ink'}
];
const faq=[
 ['How much does support cost?','Pricing depends on the subject, type of support and time required. We agree on a quotation before any paid service.'],
 ['Can I get help with a deadline?','Share your preferred date so we can discuss a suitable plan for guidance and feedback.'],
 ['Can you complete my graded assignment or quiz?','No. Nickwrite offers tutoring, explanations, research guidance and constructive feedback on your own work.'],
 ['Do I need an account?','No. You can prepare a quotation inquiry and send it by website chat or WhatsApp. Create an account later if you want a full workspace.'],
 ['Can I make a payment?','Not yet. Nickwrite is in testing mode and paid bookings are disabled.']
];
export default function Home(){
 return <div className="site-v10 site-v11 nw32 nw32-home">
  <PublicHeader/>
  <main>
   <div className="testing-strip">Testing release · Use fictional information only · No paid bookings</div>
   <section className="nw32-hero" aria-labelledby="home-heading">
    <div className="nw32-hero-inner">
     <h1 id="home-heading">Academic support,<br/><em>made personal.</em></h1>
     <p>Expert guidance for your coursework, projects and research. Get the clarity you need to move forward with your own work.</p>
     <a className="button nw32-primary" href="/request">Get academic help <span aria-hidden="true">→</span></a>
     <small>No account required · Request a quotation</small>
    </div>
   </section>
   <section className="nw32-section nw32-services" id="services" aria-labelledby="services-heading">
    <div className="nw32-section-heading"><div><h2 id="services-heading">How can we help?</h2><p>Find the right support for your subject.</p></div><a className="nw32-link" href="/services">View all services <span aria-hidden="true">→</span></a></div>
    <div className="nw32-category-grid">{categories.map(({name,desc,group,tone})=><a key={group} className={'nw32-category tone-'+tone} href={group==='all'?'/services':'/services?category='+group}><div className="nw32-category-content"><h3>{name}</h3><p>{desc}</p></div><span className="nw32-category-arrow" aria-hidden="true">↗</span></a>)}</div>
   </section>
   <section className="nw32-section nw32-process" id="process" aria-labelledby="process-heading">
    <h2 id="process-heading">A simple way to get support.</h2>
    <div className="nw32-process-grid">
      <article><span className="nw32-process-step">1</span><h3>Tell us what you need</h3><p>Choose a subject and share the guidance you need.</p></article>
      <article><span className="nw32-process-step">2</span><h3>Discuss your quotation</h3><p>Agree on the scope and price before booking.</p></article>
      <article><span className="nw32-process-step">3</span><h3>Get personalized guidance</h3><p>Learn, develop your ideas and improve your own work.</p></article>
    </div>
   </section>
   <section className="nw32-section nw32-research" aria-labelledby="research-heading">
     <div><h2 id="research-heading">From proposal to defense.</h2><p>Dedicated support for master's and doctoral researchers, from research planning to methodology, analysis and viva preparation.</p><a className="nw32-link" href="/research">Explore research support <span aria-hidden="true">→</span></a></div>
     <div className="nw32-example"><SampleGallery compact/></div>
   </section>
   <section className="nw32-section nw32-faq" id="faq" aria-labelledby="faq-heading">
    <div><h2 id="faq-heading">Questions?</h2><p>Everything you need to get started.</p></div><div>{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
   </section>
   <section className="nw32-contact"><div><h2>Need to speak with us?</h2><p>Ask a question about your learning needs.</p></div><div className="nw32-contact-actions"><a className="button" href="/request">Start an inquiry</a><a className="nw32-secondary" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp us ↗</a></div></section>
  </main>
  <footer className="nw32-footer"><a className="brand" href="/"><b>N</b>nick<span>write.</span></a><div><a href="/services">Services</a><a href="/track">Track inquiry</a><a href="/privacy">Privacy</a><a href="/terms">Testing terms</a></div><small>© 2026 Nickwrite · v0.32.0</small></footer>
  <GuestChat/>
 </div>;
}
