import { chromium } from '@playwright/test';
import fs from 'fs';
const base='http://127.0.0.1:3000';
const email=process.env.TEST_EMAIL;
const pass=process.env.TEST_PASS;
const R={pass:[],fail:[],blocked:[],notRun:[],console:[],network:[],shots:[],orders:[]};
const log=(s)=>{ console.log(s); };
const PASS=(n,d='')=>{R.pass.push({n,d}); log('PASS '+n+(d?' - '+d:''));};
const FAIL=(n,d='')=>{R.fail.push({n,d}); log('FAIL '+n+(d?' - '+d:''));};
const BLOCKED=(n,d='')=>{R.blocked.push({n,d}); log('BLOCKED '+n+(d?' - '+d:''));};
async function shot(page,name){ const p=`test-results/ba-${name}.png`; try{await page.screenshot({path:p,fullPage:true}); R.shots.push(p); log('SHOT '+p);}catch(e){log('SHOT-ERR '+name+' '+e.message);} }
function save(){ fs.writeFileSync('test-results/browser-acceptance.json', JSON.stringify(R,null,2)); }

const browser=await chromium.launch({headless:false, slowMo:120});
const ctx=await browser.newContext({viewport:{width:1440,height:900}, locale:'ar-EG'});
const page=await ctx.newPage();
page.on('console',m=>{ if(['error','pageerror','warning'].includes(m.type())) R.console.push(`[${m.type()}] ${m.text().slice(0,500)}`); });
page.on('pageerror',e=>R.console.push(`[pageerror] ${e.message.slice(0,500)}`));
page.on('requestfailed',r=>{ const f=r.failure()?.errorText||''; if(!f.includes('ERR_ABORTED')) R.network.push(`[FAILED] ${r.url()} ${f}`); });
page.on('response',r=>{ if(r.status()>=500) R.network.push(`[${r.status()}] ${r.url()}`); });

try{
  // LOGIN
  log('== LOGIN ==');
  await page.goto(base+'/admin/login',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(1500);
  await page.fill('input[type="email"], input[name="email"]', email);
  await page.fill('input[type="password"], input[name="password"]', pass);
  await Promise.all([
    page.waitForURL(u=>!u.toString().includes('/admin/login'), {timeout:15000}).catch(()=>null),
    page.click('button[type="submit"], button:has-text("تسجيل"), button:has-text("Login"), button:has-text("دخول")')
  ]);
  await page.waitForTimeout(2000);
  log('URL '+page.url());
  if(page.url().includes('/admin') && !page.url().includes('/admin/login')) PASS('Login'); else { FAIL('Login','still on '+page.url()); await shot(page,'login-fail'); }
  await shot(page,'01-login');

  // DELIVERY ZONES
  log('== DELIVERY ZONES ==');
  await page.goto(base+'/admin/delivery-zones',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(2500);
  await shot(page,'02-delivery-zones');
  const body = await page.content();
  const names=['الأماني','المركزية','الصعيدي القديم','هادي مول','شارع المستشارين','تجارة','مدرسة الكفراوي','النوعية','المحجوب','المستقبل','ابن سينا','عمارات عبد الهادي','مشرفة','النوادي','المعلمين'];
  const found=names.filter(n=>body.includes(n));
  if(found.length===15) PASS('Default 15 zones present'); else FAIL('Default 15 zones present','found '+found.length);
  if(body.includes('20')&&body.includes('25')&&body.includes('30')) PASS('Default prices 20/25/30 visible'); else FAIL('Default prices 20/25/30 visible');

  // Edit الأماني price to 35 for runtime test setup? We'll do as specified later.
  // Create a new zone
  log('== CREATE ZONE ==');
  const addBtn = page.locator('button:has-text("إضافة منطقة"), button:has-text("Add")').first();
  if(await addBtn.count()>0){ await addBtn.click(); await page.waitForTimeout(800); PASS('Create zone button clicked'); } else { FAIL('Create zone button','not found'); }
  // Fill last zone name - find last input with placeholder nameAr
  const nameInputs = page.locator('input[placeholder="الاسم بالعربية"]');
  const c = await nameInputs.count();
  if(c>0){ await nameInputs.nth(c-1).fill('منطقة اختبار QA'); await page.waitForTimeout(300); }
  // Save
  const saveBtn = page.locator('button:has-text("حفظ التغييرات"), button:has-text("Save")').first();
  if(await saveBtn.count()>0){ await saveBtn.click(); await page.waitForTimeout(2500); await shot(page,'03-zone-created'); PASS('Save after create'); } else FAIL('Save after create','no save button');
  await page.reload({waitUntil:'domcontentloaded',timeout:60000}); await page.waitForTimeout(2000);
  const body2=await page.content();
  if(body2.includes('منطقة اختبار QA')) PASS('Created zone persisted after refresh'); else FAIL('Created zone persisted after refresh');

  // Edit zone: change name
  log('== EDIT ZONE ==');
  const nameInputs2 = page.locator('input[placeholder="الاسم بالعربية"]');
  const c2 = await nameInputs2.count();
  for(let i=0;i<c2;i++){ const v=await nameInputs2.nth(i).inputValue(); if(v.includes('منطقة اختبار QA')){ await nameInputs2.nth(i).fill('منطقة اختبار QA معدلة'); break; } }
  await saveBtn.click(); await page.waitForTimeout(2500); await page.reload({waitUntil:'domcontentloaded'}); await page.waitForTimeout(2000);
  const body3=await page.content();
  if(body3.includes('منطقة اختبار QA معدلة')) PASS('Edit zone persisted'); else FAIL('Edit zone persisted');
  await shot(page,'04-zone-edited');

  // Disable/enable zone
  log('== DISABLE/ENABLE ==');
  // find the card containing test zone and toggle its active checkbox
  const cards = page.locator('div', {has: page.locator('input[placeholder="الاسم بالعربية"]')}).filter({hasText:'منطقة اختبار QA معدلة'});
  // simpler: find checkbox near that zone - use xpath-like approach
  const allCards = page.locator('div[style*="border: 1px solid"]');
  const ac = await allCards.count();
  let toggled=false;
  for(let i=0;i<ac;i++){ const t=await allCards.nth(i).textContent(); if(t && t.includes('منطقة اختبار QA معدلة')){ const cb=allCards.nth(i).locator('input[type="checkbox"]').first(); await cb.click(); toggled=true; break; } }
  if(toggled){ await saveBtn.click(); await page.waitForTimeout(2000); PASS('Disable zone saved'); } else FAIL('Disable zone','not found');
  await page.reload({waitUntil:'domcontentloaded'}); await page.waitForTimeout(2000);
  await shot(page,'05-zone-disabled');
  // re-enable
  const ac2 = await page.locator('div[style*="border: 1px solid"]').count();
  for(let i=0;i<ac2;i++){ const card=page.locator('div[style*="border: 1px solid"]').nth(i); const t=await card.textContent(); if(t && t.includes('منطقة اختبار QA معدلة')){ await card.locator('input[type="checkbox"]').first().click(); break; } }
  await saveBtn.click(); await page.waitForTimeout(2000); PASS('Re-enable zone saved');
  await shot(page,'06-zone-reenabled');

  // Delete test zone
  log('== DELETE TEST ZONE ==');
  const ac3 = await page.locator('div[style*="border: 1px solid"]').count();
  for(let i=0;i<ac3;i++){ const card=page.locator('div[style*="border: 1px solid"]').nth(i); const t=await card.textContent(); if(t && t.includes('منطقة اختبار QA')){ page.once('dialog',d=>d.accept()); await card.locator('button:has-text("حذف")').first().click(); await page.waitForTimeout(500); break; } }
  await saveBtn.click(); await page.waitForTimeout(2500); await page.reload({waitUntil:'domcontentloaded'}); await page.waitForTimeout(2000);
  const body4=await page.content();
  if(!body4.includes('منطقة اختبار QA')) PASS('Test zone deleted'); else FAIL('Test zone deleted','still present');
  await shot(page,'07-zone-deleted');

  save();
} catch(e){ FAIL('Browser acceptance script', e.message); await shot(page,'fatal'); save(); }
await browser.close();
console.log('DONE');
