import { chromium } from '@playwright/test';
import fs from 'fs';
const base='http://127.0.0.1:3000';
const email=process.env.TEST_EMAIL;
const pass=process.env.TEST_PASS;
const out={steps:[],console:[],network:[],screenshots:[]};
function log(s){ out.steps.push(s); console.log(s); }
async function shot(page,name){ const p=`test-results/acceptance-${name}.png`; await page.screenshot({path:p,fullPage:true}); out.screenshots.push(p); log('SHOT '+p); }

const browser=await chromium.launch({headless:false, slowMo:150});
const context=await browser.newContext({viewport:{width:1400,height:900}});
const page=await context.newPage();
page.on('console',m=>{ if(['error','warning'].includes(m.type())) out.console.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror',e=>out.console.push(`[pageerror] ${e.message}`));
page.on('requestfailed',r=>out.network.push(`[FAILED] ${r.url()} ${r.failure()?.errorText}`));
page.on('response',r=>{ if(r.status()>=400) out.network.push(`[${r.status()}] ${r.url()}`); });
try{
  log('LOGIN start');
  await page.goto(base+'/admin/login',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(1500);
  await shot(page,'01-login-page');
  await page.fill('input[type="email"], input[name="email"]', email);
  await page.fill('input[type="password"], input[name="password"]', pass);
  await page.click('button[type="submit"], button:has-text("تسجيل"), button:has-text("Login")');
  await page.waitForTimeout(3000);
  await shot(page,'02-after-login');
  log('URL after login '+page.url());

  await page.goto(base+'/admin/delivery-zones',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(2500);
  await shot(page,'03-delivery-zones');
  const body=await page.content();
  const has15=['الأماني','المركزية','الصعيدي القديم','هادي مول','شارع المستشارين','تجارة','مدرسة الكفراوي','النوعية','المحجوب','المستقبل','ابن سينا','عمارات عبد الهادي','مشرفة','النوادي','المعلمين'].filter(z=>body.includes(z));
  log('ZONES_FOUND '+has15.length+'/15');
  log('HAS20 '+body.includes('20'));
  log('HAS25 '+body.includes('25'));
  log('HAS30 '+body.includes('30'));

  fs.writeFileSync('test-results/acceptance-part1.json', JSON.stringify(out,null,2));
} catch(e){ log('ERR '+e.message); await shot(page,'err'); fs.writeFileSync('test-results/acceptance-part1.json', JSON.stringify(out,null,2)); }
await browser.close();
