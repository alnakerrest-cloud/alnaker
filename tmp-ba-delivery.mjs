import { chromium } from '@playwright/test';
import fs from 'fs';
const base='http://127.0.0.1:3000';
const email=process.env.TEST_EMAIL, pass=process.env.TEST_PASS;
const R=JSON.parse(fs.readFileSync('test-results/browser-acceptance.json','utf8'));
const log=s=>console.log(s);
const PASS=(n,d='')=>{R.pass.push({n,d});log('PASS '+n+(d?' - '+d:''));};
const FAIL=(n,d='')=>{R.fail.push({n,d});log('FAIL '+n+(d?' - '+d:''));};
const BLOCKED=(n,d='')=>{R.blocked.push({n,d});log('BLOCKED '+n+(d?' - '+d:''));};
async function shot(page,name){ const p=`test-results/ba-${name}.png`; try{await page.screenshot({path:p,fullPage:true}); R.shots.push(p); log('SHOT '+p);}catch(e){log('SHOTERR '+e.message);} }
function save(){ fs.writeFileSync('test-results/browser-acceptance.json',JSON.stringify(R,null,2)); }
async function login(p){ await p.goto(base+'/admin/login',{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForTimeout(1200); if(!p.url().includes('/admin/login')) return; await p.fill('input[type="email"], input[name="email"]', email); await p.fill('input[type="password"], input[name="password"]', pass); await Promise.all([p.waitForURL(u=>!u.toString().includes('/admin/login'),{timeout:15000}).catch(()=>null), p.click('button[type="submit"]')]); await p.waitForTimeout(1500); }

async function addFirstProduct(page){
  await page.goto(base+'/ar',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(2500);
  // click first product card
  const cards = page.locator('.menu-item, [class*="MenuItem"], article');
  if(await cards.count()>0){ await cards.first().click({timeout:5000}).catch(()=>{}); }
  await page.waitForTimeout(1200);
  // add to cart in modal
  const add = page.locator('button:has-text("أضف للسلة"), button:has-text("أضف إلى السلة"), button:has-text("Add to cart")').first();
  if(await add.count()>0){ await add.click({timeout:5000}).catch(()=>{}); await page.waitForTimeout(1000); }
}

async function openCheckout(page){
  const cartBtn = page.locator('[aria-label*="cart"], [aria-label*="سلة"], button:has-text("السلة"), .cart-fab, .floating-cart').first();
  if(await cartBtn.count()>0) await cartBtn.click({timeout:5000}).catch(()=>{});
  await page.waitForTimeout(1000);
  const ck = page.locator('button:has-text("إتمام الطلب"), button:has-text("Checkout"), button:has-text("متابعة")').first();
  if(await ck.count()>0) await ck.click({timeout:5000}).catch(()=>{});
  await page.waitForTimeout(1500);
}

async function selectBranch(page, idx=0){
  // branch step
  const branchOptions = page.locator('.branch-option, [role="radio"]');
  if(await branchOptions.count()>idx){ await branchOptions.nth(idx).click({timeout:5000}).catch(()=>{}); await page.waitForTimeout(300); }
  const next = page.locator('button:has-text("التالي"), button:has-text("Next"), button:has-text("متابعة")').last();
  if(await next.count()>0) await next.click({timeout:5000}).catch(()=>{});
  await page.waitForTimeout(800);
}

async function selectOrderType(page, type){
  const sel = type==='DELIVERY' ? 'button:has-text("توصيل"), button:has-text("Delivery")' : 'button:has-text("استلام"), button:has-text("Takeaway"), button:has-text("Pickup")';
  const btn = page.locator(sel).first();
  if(await btn.count()>0) await btn.click({timeout:5000}).catch(()=>{});
  await page.waitForTimeout(300);
  const next = page.locator('button:has-text("التالي"), button:has-text("Next"), button:has-text("متابعة")').last();
  if(await next.count()>0) await next.click({timeout:5000}).catch(()=>{});
  await page.waitForTimeout(800);
}

async function fillDetailsDelivery(page, zoneName, address){
  // select zone
  const zoneSelect = page.locator('select').filter({has: page.locator('option:has-text("اختر منطقة")')}).first();
  if(await zoneSelect.count()===0){
    const anySelect = page.locator('select').first();
    if(await anySelect.count()>0) await anySelect.selectOption({label: new RegExp(zoneName)}).catch(async()=>{ await anySelect.selectOption({index:1}).catch(()=>{}); });
  } else {
    const opts = await zoneSelect.locator('option').allTextContents();
    log('ZONE_OPTS '+opts.join(' | '));
    const match = opts.find(o=>o.includes(zoneName));
    if(match) await zoneSelect.selectOption({label: match}).catch(()=>{});
  }
  await page.waitForTimeout(500);
  await page.fill('input[id="customerName"], input[placeholder*="أحمد"]', 'عميل اختبار acceptance').catch(()=>{});
  await page.fill('input[id="customerPhone"], input[type="tel"]', '01024994092').catch(()=>{});
  await page.fill('textarea[id="deliveryAddress"], textarea[placeholder*="العنوان"]', address).catch(()=>{});
  await shot(page,`details-${zoneName}`);
  const next = page.locator('button:has-text("التالي"), button:has-text("Next"), button:has-text("متابعة")').last();
  if(await next.count()>0) await next.click({timeout:5000}).catch(()=>{});
  await page.waitForTimeout(800);
}

async function completeCheckout(page, label){
  // payment step - cash default, next
  let next = page.locator('button:has-text("التالي"), button:has-text("Next"), button:has-text("متابعة"), button:has-text("مراجعة")').last();
  if(await next.count()>0) await next.click({timeout:5000}).catch(()=>{});
  await page.waitForTimeout(800);
  await shot(page,`confirm-${label}`);
  // confirm/submit
  const submit = page.locator('button:has-text("تأكيد الطلب"), button:has-text("إرسال الطلب"), button:has-text("Place Order"), button:has-text("Confirm")').last();
  if(await submit.count()>0) await submit.click({timeout:8000}).catch(()=>{});
  await page.waitForTimeout(4000);
  await shot(page,`after-submit-${label}`);
  const body = await page.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  const orderNumber = m ? m[0] : null;
  log('ORDER '+label+' = '+orderNumber);
  if(orderNumber) R.orders.push({label, orderNumber});
  return orderNumber;
}

const browser=await chromium.launch({headless:false, slowMo:80});
const ctx=await browser.newContext({viewport:{width:1440,height:900}, locale:'ar-EG'});
const page=await ctx.newPage();
page.on('console',m=>{ if(['error','pageerror'].includes(m.type())) R.console.push(`[${m.type()}] ${m.text().slice(0,300)}`); });
page.on('pageerror',e=>R.console.push(`[pageerror] ${e.message.slice(0,300)}`));
page.on('requestfailed',r=>{const f=r.failure()?.errorText||''; if(!f.includes('ERR_ABORTED')) R.network.push(`[FAILED] ${r.url()} ${f}`);});
page.on('response',r=>{ if(r.status()>=500) R.network.push(`[${r.status()}] ${r.url()}`); });

try{
  await login(page);
  for(const zone of ['الأماني','المركزية','مشرفة']){
    log('== DELIVERY '+zone+' ==');
    await addFirstProduct(page);
    await openCheckout(page);
    await shot(page,`checkout-open-${zone}`);
    await selectBranch(page,0);
    await selectOrderType(page,'DELIVERY');
    await fillDetailsDelivery(page, zone, `شارع الاختبار، بجوار ${zone}، مبنى 1`);
    const html = await page.content();
    const fee = zone==='الأماني'? '20' : zone==='المركزية'? '25' : '30';
    if(html.includes(fee)) PASS(`Delivery fee ${fee} visible for ${zone}`); else FAIL(`Delivery fee ${fee} visible for ${zone}`,'fee not found in page');
    const orderNo = await completeCheckout(page, zone);
    if(orderNo) PASS(`DELIVERY order created ${zone} ${orderNo}`); else FAIL(`DELIVERY order created ${zone}`,'no order number found');
    await page.waitForTimeout(1000);
  }
  save();
} catch(e){ FAIL('DELIVERY E2E', e.message); await shot(page,'fatal-delivery'); save(); }
await browser.close();
console.log('DONE');
