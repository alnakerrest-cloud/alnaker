import { chromium } from '@playwright/test';
import fs from 'fs';
const base='http://127.0.0.1:3000';
const out={err:[],shots:[],orders:[],log:[]};
const log=s=>{console.log(s); out.log.push(s);};
async function shot(page,name){const p='test-results/cp2-'+name+'.png'; try{await page.screenshot({path:p,fullPage:true}); out.shots.push(p); log('SHOT '+p);}catch(e){log('SHOTERR '+e.message);}}
function save(){fs.writeFileSync('test-results/checkout-probe2.json',JSON.stringify(out,null,2));}

const browser=await chromium.launch({headless:false, slowMo:100});
const ctx=await browser.newContext({viewport:{width:1440,height:900}, locale:'ar-EG'});
const page=await ctx.newPage();
page.on('console',m=>{if(['error','pageerror'].includes(m.type())) out.err.push(`[console:${m.type()}] ${m.text().slice(0,500)}`);});
page.on('pageerror',e=>out.err.push(`[pageerror] ${e.message.slice(0,500)}`));
page.on('requestfailed',r=>{const f=r.failure()?.errorText||''; if(!f.includes('ERR_ABORTED')) out.err.push(`[reqfail] ${r.method()} ${r.url()} ${f}`);});
page.on('response',async r=>{ if(r.status()>=400){ let body=''; try{body=(await r.text()).slice(0,300);}catch{} out.err.push(`[${r.status()}] ${r.method()} ${r.url()} :: ${body}`); }});

async function addProduct(page){
  await page.goto(base+'/ar',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(2500);
  const card = page.locator('article, .menu-card, [class*="product"], [class*="card"]').filter({hasText:/جنيه|ج\.م/}).first();
  await card.click({timeout:8000});
  await page.waitForTimeout(1500);
  const addBtn = page.locator('button.btn-add-cart, button:has-text("إضافة إلى الطلب"), button:has-text("أضف للسلة"), button:has-text("Add to cart")').first();
  await addBtn.click({timeout:8000});
  await page.waitForTimeout(1200);
}

async function openCheckout(page){
  const cartFab = page.locator('.floating-cart-bar, [class*="floating-cart"], button:has-text("عرض السلة")').first();
  if(await cartFab.count()>0) await cartFab.click({timeout:5000});
  await page.waitForTimeout(1000);
  const checkout = page.locator('button.btn-checkout, button:has-text("إتمام الطلب"), button:has-text("Checkout")').first();
  await checkout.click({timeout:8000});
  await page.waitForTimeout(1500);
}

async function clickNext(page){
  const next = page.locator('.checkout-footer button, button:has-text("التالي"), button:has-text("Next"), button:has-text("متابعة"), button:has-text("مراجعة")').last();
  await next.click({timeout:8000});
  await page.waitForTimeout(1200);
}

try{
  await addProduct(page);
  await shot(page,'01-added');
  await openCheckout(page);
  await shot(page,'02-checkout-open');

  // Branch
  const branchOpts = page.locator('.branch-option');
  log('branchOpts='+await branchOpts.count());
  if(await branchOpts.count()>0) await branchOpts.first().click();
  await shot(page,'03-branch');
  await clickNext(page);
  await shot(page,'04-type');

  // DELIVERY
  await page.locator('.order-type-card:has-text("توصيل"), button:has-text("توصيل للمنزل")').first().click({timeout:5000});
  await clickNext(page);
  await shot(page,'05-details');

  // Details
  const selects = page.locator('select');
  log('selects='+await selects.count());
  for(let i=0;i<await selects.count();i++){
    const html = await selects.nth(i).innerHTML().catch(()=>'');
    if(html.includes('الأماني') || html.includes('منطقة')){
      const opts = await selects.nth(i).locator('option').allTextContents();
      log('zoneOpts='+opts.join('|'));
      const amany = opts.find(o=>o.includes('الأماني'));
      if(amany) await selects.nth(i).selectOption({label:amany});
    }
  }
  await page.locator('input[id="customerName"]').fill('عميل اختبار قبول');
  await page.locator('input[id="customerPhone"]').fill('01024994092');
  await page.locator('textarea[id="deliveryAddress"]').fill('شارع الاختبار بجوار الأماني مبنى 1');
  await page.waitForTimeout(500);
  await shot(page,'06-filled');
  await clickNext(page);
  await shot(page,'07-payment');

  await clickNext(page); // to confirm
  await shot(page,'08-confirm');
  const confirmText = await page.locator('.checkout-modal, [class*="checkout"]').first().innerText().catch(()=>'');
  log('confirmHas20='+confirmText.includes('20'));
  log('confirmHasAmany='+confirmText.includes('الأماني'));

  const submit = page.locator('button:has-text("تأكيد الطلب"), button:has-text("Place Order")').last();
  log('submit='+await submit.count());
  await submit.click({timeout:8000});
  await page.waitForTimeout(7000);
  await shot(page,'09-after-submit');
  const body = await page.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  log('ORDER='+ (m?m[0]:'NONE'));
  if(m) out.orders.push({type:'DELIVERY',zone:'الأماني',orderNumber:m[0]});
  save();
} catch(e){ log('FATAL '+e.message); out.err.push('FATAL '+e.message); await shot(page,'fatal'); save(); }
await browser.close();
console.log('DONE');
