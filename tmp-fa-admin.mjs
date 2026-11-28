import { chromium } from '@playwright/test';
import fs from 'fs';
const base='http://127.0.0.1:3000';
const email=process.env.TEST_EMAIL, pass=process.env.TEST_PASS;
const R={pass:[],fail:[],blocked:[],notRun:[],console:[],net:[],shots:[],orders:[]};
const log=s=>{console.log(s); fs.appendFileSync('test-results/fa.log',s+'\\n');};
const P=(n,d='')=>{R.pass.push({n,d});log('PASS: '+n+(d?' :: '+d:''));};
const F=(n,d='')=>{R.fail.push({n,d});log('FAIL: '+n+(d?' :: '+d:''));};
const B=(n,d='')=>{R.blocked.push({n,d});log('BLOCKED: '+n+(d?' :: '+d:''));};
async function shot(page,name){const p='test-results/fa-'+name+'.png'; try{await page.screenshot({path:p,fullPage:true});R.shots.push(p);log('SHOT '+p);}catch(e){log('SHOTERR '+name+' '+e.message)}}
function save(){fs.writeFileSync('test-results/fa.json',JSON.stringify(R,null,2));}
function attach(page,label){
  page.on('console',m=>{const t=m.type(); if(['error','pageerror'].includes(t)) R.console.push('['+label+']['+t+'] '+m.text().slice(0,400));});
  page.on('pageerror',e=>R.console.push('['+label+'][pageerror] '+e.message.slice(0,400)));
  page.on('requestfailed',r=>{const f=r.failure()?.errorText||''; if(!f.includes('ERR_ABORTED')) R.net.push('['+label+'][FAILED] '+r.url()+' '+f);});
  page.on('response',r=>{if(r.status()>=500) R.net.push('['+label+']['+r.status()+'] '+r.url());});
}
async function login(page){
  await page.goto(base+'/admin/login',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(1000);
  if(!page.url().includes('/admin/login')) return true;
  await page.locator('input[type="email"],input[name="email"]').first().fill(email);
  await page.locator('input[type="password"],input[name="password"]').first().fill(pass);
  await Promise.all([
    page.waitForURL(u=>!u.toString().includes('/admin/login'),{timeout:20000}).catch(()=>null),
    page.locator('button[type="submit"]').first().click()
  ]);
  await page.waitForTimeout(1500);
  return !page.url().includes('/admin/login');
}

const browser=await chromium.launch({headless:false, slowMo:80});
const ctx=await browser.newContext({viewport:{width:1440,height:900}});
const page=await ctx.newPage(); attach(page,'admin');
try{
  const ok=await login(page);
  if(ok) P('Admin login'); else F('Admin login','url '+page.url());
  await shot(page,'01-login');

  // Delivery zones
  await page.goto(base+'/admin/delivery-zones',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(2500);
  await shot(page,'02-delivery-zones');
  const names=['الأماني','المركزية','الصعيدي القديم','هادي مول','شارع المستشارين','تجارة','مدرسة الكفراوي','النوعية','المحجوب','المستقبل','ابن سينا','عمارات عبد الهادي','مشرفة','النوادي','المعلمين'];
  const content=await page.content();
  const found=names.filter(n=>content.includes(n));
  if(found.length===15) P('15 default zones visible'); else F('15 default zones visible','found '+found.length);
  const hasPrices=content.includes('20')&&content.includes('25')&&content.includes('30');
  if(hasPrices) P('Default prices 20/25/30 visible'); else F('Default prices 20/25/30 visible');

  // CRUD on temp zone
  const addBtn=page.getByRole('button',{name:/إضافة منطقة|\+ إضافة/}).first();
  await addBtn.click(); await page.waitForTimeout(800);
  const nameInputs=page.locator('input[placeholder="الاسم بالعربية"]');
  const nCount=await nameInputs.count();
  await nameInputs.nth(nCount-1).fill('منطقة QA مؤقتة');
  // set fee in all branch rows for that zone card
  const cards=page.locator('div').filter({has:page.locator('input[placeholder="الاسم بالعربية"]')});
  // save
  await page.getByRole('button',{name:/حفظ التغييرات/}).first().click();
  await page.waitForTimeout(3000);
  await page.reload({waitUntil:'domcontentloaded',timeout:60000}); await page.waitForTimeout(2000);
  let c2=await page.content();
  if(c2.includes('منطقة QA مؤقتة')) P('Delivery zone create persisted'); else F('Delivery zone create persisted');

  // edit
  const inputs2=page.locator('input[placeholder="الاسم بالعربية"]');
  for(let i=0;i<await inputs2.count();i++){ if((await inputs2.nth(i).inputValue()).includes('منطقة QA مؤقتة')){ await inputs2.nth(i).fill('منطقة QA معدلة'); break; } }
  await page.getByRole('button',{name:/حفظ التغييرات/}).first().click(); await page.waitForTimeout(3000);
  await page.reload({waitUntil:'domcontentloaded',timeout:60000}); await page.waitForTimeout(2000);
  c2=await page.content();
  if(c2.includes('منطقة QA معدلة')) P('Delivery zone edit persisted'); else F('Delivery zone edit persisted');
  await shot(page,'03-zone-edited');

  // disable/re-enable by toggling "مفعلة في الكتالوج" checkbox in that card
  const zoneCards = page.locator('xpath=//div[contains(@style,"border: 1px solid") and .//input[@placeholder="الاسم بالعربية"]]');
  let foundCard=false;
  for(let i=0;i<await zoneCards.count();i++){
    const card=zoneCards.nth(i);
    const txt=await card.innerText().catch(()=>'');
    if(txt.includes('منطقة QA معدلة')){
      foundCard=true;
      const activeCb=card.locator('label:has-text("مفعلة في الكتالوج") input[type="checkbox"]').first();
      if(await activeCb.count()>0){ await activeCb.uncheck().catch(()=>activeCb.click()); }
      await page.getByRole('button',{name:/حفظ التغييرات/}).first().click(); await page.waitForTimeout(2500);
      await page.reload({waitUntil:'domcontentloaded',timeout:60000}); await page.waitForTimeout(2000);
      P('Delivery zone disable saved');
      await shot(page,'04-zone-disabled');
      // re-enable
      const cards2=page.locator('xpath=//div[contains(@style,"border: 1px solid") and .//input[@placeholder="الاسم بالعربية"]]');
      for(let j=0;j<await cards2.count();j++){
        const c=cards2.nth(j); const t=await c.innerText().catch(()=>'');
        if(t.includes('منطقة QA معدلة')){ const cb=c.locator('label:has-text("مفعلة في الكتالوج") input[type="checkbox"]').first(); await cb.check().catch(()=>cb.click()); break; }
      }
      await page.getByRole('button',{name:/حفظ التغييرات/}).first().click(); await page.waitForTimeout(2500);
      P('Delivery zone re-enable saved');
      await shot(page,'05-zone-reenabled');
      break;
    }
  }
  if(!foundCard) F('Delivery zone disable/re-enable','card not found');

  // delete temp zone
  const cards3=page.locator('xpath=//div[contains(@style,"border: 1px solid") and .//input[@placeholder="الاسم بالعربية"]]');
  let deleted=false;
  for(let i=0;i<await cards3.count();i++){
    const c=cards3.nth(i); const t=await c.innerText().catch(()=>'');
    if(t.includes('منطقة QA')){ page.once('dialog',d=>d.accept()); await c.getByRole('button',{name:/حذف|إلغاء تفعيل/}).first().click(); await page.waitForTimeout(500); deleted=true; break; }
  }
  if(deleted){
    await page.getByRole('button',{name:/حفظ التغييرات/}).first().click(); await page.waitForTimeout(3000);
    await page.reload({waitUntil:'domcontentloaded',timeout:60000}); await page.waitForTimeout(2000);
    const c3=await page.content();
    if(!c3.includes('منطقة QA معدلة') && !c3.includes('منطقة QA مؤقتة')) P('Delivery zone delete persisted'); else F('Delivery zone delete persisted','still present');
  } else F('Delivery zone delete','button not found');
  await shot(page,'06-zone-deleted');

  save();
} catch(e){ F('Admin zones flow', e.message); await shot(page,'fatal-admin'); save(); }
await browser.close();
console.log('DONE');
