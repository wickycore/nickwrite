const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.NICKWRITE_UI_BASE||'http://127.0.0.1:3000';
const mockOrigin='https://nickwrite-ui-test.example.invalid';
const fakeId='12345678-1234-4234-8234-123456789012';
const requestId='23456789-2345-4345-8345-234567890123';
const user={id:fakeId,aud:'authenticated',role:'authenticated',email:'fictional-ui-test@example.invalid',app_metadata:{provider:'email',providers:['email']},user_metadata:{},created_at:'2026-12-01T00:00:00Z',email_confirmed_at:'2026-12-01T00:00:00Z'};
const fakeRow={id:requestId,user_id:fakeId,request_number:1001,service:'tutoring',title:'Fictional statistics request',description:'QA only — no real customer information.',preferred_date:null,status:'submitted',created_at:'2026-12-01T00:00:00Z'};
const encode=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const expiry=Math.floor(Date.now()/1000)+3600;
const session={access_token:encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:fakeId,role:'authenticated',aud:'authenticated',exp:expiry,iat:expiry-3600})+'.fictional',refresh_token:'fictional-mock-only',expires_at:expiry,expires_in:3600,token_type:'bearer',user};
const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,HEAD,OPTIONS','content-type':'application/json','content-range':'0-0/1'};
async function contextFor(browser,width,signedIn=false,admin=false){
 const context=await browser.newContext({viewport:{width,height:width===320?640:width===360?800:width===390?844:width===412?915:900},deviceScaleFactor:1,isMobile:width<800,hasTouch:width<800});
 // Never make a real backend request or send any external data. All mock traffic is intercepted.
 await context.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(!['GET','HEAD','OPTIONS'].includes(req.method()))return route.abort();
  if(url.origin===base)return route.continue();
  if(url.origin!==mockOrigin)return route.abort();
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  if(req.method()==='HEAD')return route.fulfill({status:200,headers:{...headers,'content-range':'*/0'}});
  let body=[];
  if(url.pathname.endsWith('/auth/v1/user'))body=user;
  else if(url.pathname.endsWith('/rest/v1/profiles'))body=[{id:fakeId,display_name:'Alex Morgan',created_at:'2026-12-01T00:00:00Z'}];
  else if(url.pathname.endsWith('/rest/v1/admin_members'))body=admin?[{user_id:fakeId}]:[];
  else if(url.pathname.endsWith('/rest/v1/support_requests'))body=[fakeRow];
  return route.fulfill({status:200,headers,json:body});
 });
 if(signedIn)await context.addInitScript(({session,key,base})=>{if(location.origin===base)localStorage.setItem(key,JSON.stringify(session));},{session,key:'sb-nickwrite-ui-test-auth-token',base});
 return context;
}
async function fits(page,width,label){const actual=await page.evaluate(()=>document.documentElement.scrollWidth);assert.ok(actual<=width+2,label+' overflows at '+width+': '+actual);console.log('PASS '+width+'px '+label);if(process.env.NICKWRITE_QA_SCREENSHOTS&&[320,390,412,1440].includes(width))await page.screenshot({path:process.env.NICKWRITE_QA_SCREENSHOTS+'/'+width+'-'+label.replace(/[^a-z0-9]+/gi,'-')+'.png'});}
async function go(page,path){const response=await page.goto(base+path,{waitUntil:'domcontentloaded'});assert.equal(response.status(),200);}
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  for(const width of [320,360,390,412,768,1440]){
   const c=await contextFor(browser,width),page=await c.newPage();page.setDefaultTimeout(15000);
   await go(page,'/');await page.getByRole('heading',{name:/Academic support, made personal/i}).waitFor();assert.equal(await page.locator('.nw32-category').count(),6);await fits(page,width,'home');
   await page.locator('.nw32-inquiry-card[data-ready="true"]').waitFor();
   if(width<=700){
    const layout=await page.evaluate(()=>({textareaTop:document.querySelector('textarea').getBoundingClientRect().top,buttonBottom:document.querySelector('.nw33-action').getBoundingClientRect().bottom,height:innerHeight}));
    assert.ok(layout.textareaTop<410,'Request field too low: '+JSON.stringify(layout));
    assert.ok(layout.buttonBottom<=layout.height+70,'Request action too far below first screen: '+JSON.stringify(layout));
    console.log('PASS '+width+'px first-screen request '+JSON.stringify(layout));
   }
   if(width<=850){
    await page.locator('.nw34-mobile-menu summary').click();
    await page.getByRole('navigation',{name:'Mobile site navigation'}).getByRole('link',{name:'Track inquiry'}).waitFor();
    await fits(page,width,'mobile navigation open');
    await page.locator('.nw34-mobile-menu summary').press('Escape');
    assert.equal(await page.locator('.nw34-mobile-menu').getAttribute('open'),null);
   }
   await page.getByLabel('Describe your request').fill('Fictional QA: Explain confidence intervals.');
   await page.getByRole('checkbox').check();
   await page.getByRole('button',{name:/Review inquiry/}).click();
   await page.getByRole('heading',{name:'Review your inquiry'}).waitFor();assert.ok((await page.locator('.guest-summary').textContent()).includes('Custom academic guidance'));await fits(page,width,'home free-text review');
   await page.getByRole('button',{name:'Edit details'}).click();assert.equal(await page.getByLabel('Describe your request').inputValue(),'Fictional QA: Explain confidence intervals.');
   await go(page,'/services?category=stem');await page.getByRole('heading',{name:'Academic support services.'}).waitFor();assert.equal(await page.locator('.catalog-controls select').inputValue(),'stem');await fits(page,width,'service directory');await page.getByRole('link',{name:/Statistics tutoring/}).click();
   await page.locator('.nw32-inquiry-card[data-ready="true"]').waitFor();await page.locator('.nw33-optional summary').click();assert.equal(await page.getByLabel('Support type (optional)').inputValue(),'statistics');await fits(page,width,'catalog to preselected inquiry');
   await page.getByLabel('Academic level (optional)').selectOption({label:'Undergraduate'});
   await page.getByLabel('Describe your request').fill('Fictional QA: Explain confidence intervals.');
   await page.getByRole('checkbox').check();await fits(page,width,'inquiry details');
   await page.getByRole('button',{name:/Review inquiry/}).click();
   await page.getByText(/Fictional QA: Explain confidence intervals/).first().waitFor();assert.ok((await page.locator('.guest-summary').textContent()).includes('Statistics tutoring'));await fits(page,width,'inquiry review');
   await page.getByRole('button',{name:'Edit details'}).click();assert.equal(await page.getByLabel('Describe your request').inputValue(),'Fictional QA: Explain confidence intervals.');await fits(page,width,'inquiry edit');
   await go(page,'/account');await page.getByRole('heading',{name:'Welcome back.'}).waitFor();await fits(page,width,'sign in');
   await go(page,'/track');await page.getByRole('heading',{name:/Track your guest inquiry/}).waitFor();await fits(page,width,'guest tracking');
   await go(page,'/admin');await page.getByRole('heading',{name:/Sign in required|Unable to verify access/}).waitFor();await fits(page,width,'restricted admin');
   await c.close();
   const signed=await contextFor(browser,width,true),dash=await signed.newPage();dash.setDefaultTimeout(15000);
   await go(dash,'/account');await dash.getByRole('heading',{name:/Welcome back, Alex Morgan!/}).waitFor();await dash.getByRole('heading',{name:'Fictional statistics request'}).waitFor();await fits(dash,width,'mock signed-in dashboard');
   if(width<=700){
    const nav=dash.getByRole('navigation',{name:'Mobile customer navigation'});
    assert.ok(await nav.getByRole('button',{name:'New',exact:true}).isVisible());
    const tap=await nav.getByRole('button',{name:'New',exact:true}).boundingBox();assert.ok(tap.height>=44&&tap.width>=44);
    await nav.getByRole('button',{name:'More',exact:true}).click();
    const more=dash.getByRole('region',{name:'More workspace pages'});
    for(const label of ['Quotations','Documents','Guest history','Notifications','Billing','My profile'])assert.ok(await more.getByRole('button',{name:label,exact:true}).isVisible(),label+' unavailable');
    await fits(dash,width,'mobile More navigation');
    await more.getByRole('button',{name:'Quotations',exact:true}).click();
    await dash.getByRole('heading',{name:'My quotations'}).waitFor();await fits(dash,width,'mobile quotations');
    await nav.getByRole('button',{name:'Requests',exact:true}).click();
    await dash.getByRole('button',{name:'Open request workspace →'}).click();
    await dash.getByRole('heading',{name:'Request workspace'}).waitFor();
    await fits(dash,width,'mobile request workspace');
    const sectionNav=dash.getByRole('navigation',{name:'Request sections'});
    for(const label of ['Overview','Files','Quotation','Messages','Activity']){const button=sectionNav.getByRole('button',{name:label,exact:true});assert.ok(await button.isVisible());assert.ok((await button.boundingBox()).height>=44);}
    await nav.getByRole('button',{name:'New',exact:true}).click();
   }else await dash.locator('.nw32-sidebar').getByRole('button',{name:/New request/}).click();
   await dash.getByRole('heading',{name:'New support request'}).waitFor();
   await dash.getByLabel('Describe your request').fill('Fictional details for UI review');
   await dash.getByRole('button',{name:/Review request/}).click();
   await dash.getByRole('heading',{name:'Review your request'}).waitFor();
   assert.equal(await dash.locator('input[name="topic"]').inputValue(),'custom-support');
   assert.equal(await dash.locator('input[name="service"]').inputValue(),'tutoring');
   assert.equal(await dash.locator('input[name="title"]').inputValue(),'Fictional details for UI review');
   await fits(dash,width,'mock signed-in request review');
   await signed.close();
   if(width<=700){const staff=await contextFor(browser,width,true,true),ap=await staff.newPage();ap.setDefaultTimeout(15000);await go(ap,'/admin');await ap.getByRole('heading',{name:'Command center'}).waitFor();await fits(ap,width,'mock signed-in admin');await ap.getByLabel('Admin workspace',{exact:true}).selectOption('requests');await ap.getByRole('heading',{name:'Manage requests'}).waitFor();await ap.getByRole('heading',{name:fakeRow.title}).waitFor();await fits(ap,width,'mock admin request details');await staff.close();}
  }
 }finally{await browser.close();}
 console.log('PASS: mobile and desktop responsive/navigation checks, including public, mocked customer and mocked admin. No real accounts or writes.');
})().catch(error=>{console.error(error);process.exitCode=1});
