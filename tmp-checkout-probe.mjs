import { chromium } from '@playwright/test';
import fs from 'fs';
const base='http://127.0.0.1:3000';
const email=process.env.TEST_EMAIL, pass=process.env.TEST_PASS;
const out={ok:[],err:[],shots:[],orders:[]};
const log=s=>{console.log(s); fs.appendFileSync('test-results/checkout-probe.log',s+'\n');};
async function shot(page,name){const p='test-results/cp-'+name+'.png'; try{await page.screenshot({path:p,fullPage:true}); out.shots.push(p); log('SHOT '+p);}catch(e){log('SHOTERR '+e.message);}}
function save(){fs.writeFileSync('test-results/checkout-probe.json',JSON.stringify(out,null,2));}

const browser=await chromium.launch({headless:false, slowMo:120});
const ctx=await browser.newContext({viewport:{width:1440,height:900}, locale:'ar-EG'});
const page=await ctx.newPage();
page.on('console',m=>{if(['error','pageerror'].includes(m.type())) out.err.push(`[console:${m.type()}] ${m.text().slice(0,500)}`);});
page.on('pageerror',e=>out.err.push(`[pageerror] ${e.message.slice(0,500)}`));
page.on('requestfailed',r=>{const f=r.failure()?.errorText||''; if(!f.includes('ERR_ABORTED')) out.err.push(`[reqfail] ${r.method()} ${r.url()} ${f}`);});
page.on('response',async r=>{ if(r.status()>=400){ let body=''; try{body=(await r.text()).slice(0,300);}catch{} out.err.push(`[${r.status()}] ${r.method()} ${r.url()} :: ${body}`); }});

try{
  // 1. Menu
  log('GOTO MENU');
  await page.goto(base+'/ar',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(3000);
  await shot(page,'01-menu');

  // 2. Add product - click first product card
  log('CLICK PRODUCT');
  const card = page.locator('article, .menu-card, [class*="product"], [class*="card"]').filter({hasText:/جنيه|EGP|LE|ج\.م/}).first();
  if(await card.count()>0){ await card.click({timeout:5000}); log('card clicked'); }
  else {
    // fallback: click any visible image/card in menu
    await page.locator('img').nth(2).click({timeout:5000}).catch(()=>{});
  }
  await page.waitForTimeout(1500);
  await shot(page,'02-after-product-click');

  // 3. Add to cart in modal
  const addBtn = page.locator('button:has-text("أضف للسلة"), button:has-text("Add to cart"), button:has-text("أضف إلى السلة")').first();
  log('ADD BTN '+await addBtn.count());
  if(await addBtn.count()>0){ await addBtn.click({timeout:5000}); await page.waitForTimeout(1200); }
  await shot(page,'03-after-add');

  // 4. Open cart
  const cartFab = page.locator('.floating-cart-bar, [class*="floating-cart"], button:has-text("عرض السلة"), button:has-text("السلة")').first();
  log('CART FAB '+await cartFab.count());
  if(await cartFab.count()>0){ await cartFab.click({timeout:5000}); await page.waitForTimeout(1200); }
  await shot(page,'04-cart');

  // 5. Checkout
  const checkout = page.locator('button:has-text("إتمام الطلب"), button:has-text("Checkout")').first();
  log('CHECKOUT BTN '+await checkout.count());
  if(await checkout.count()>0){ await checkout.click({timeout:5000}); await page.waitForTimeout(1500); }
  await shot(page,'05-checkout-open');

  // 6. Branch step
  const branchOpts = page.locator('.branch-option, button[role="radio"]');
  log('BRANCH OPTS '+await branchOpts.count());
  if(await branchOpts.count()>0){ await branchOpts.first().click(); await page.waitForTimeout(400); }
  await shot(page,'06-branch-selected');
  let next = page.locator('button:has-text("التالي"), button:has-text("Next")').last();
  if(await next.count()>0){ await next.click(); await page.waitForTimeout(1000); }
  await shot(page,'07-type-step');

  // 7. DELIVERY
  const delivery = page.locator('button:has-text("توصيل"), button:has-text("Delivery")').first();
  log('DELIVERY BTN '+await delivery.count());
  if(await delivery.count()>0){ await delivery.click(); await page.waitForTimeout(400); }
  next = page.locator('button:has-text("التالي"), button:has-text("Next")').last();
  if(await next.count()>0){ await next.click(); await page.waitForTimeout(1200); }
  await shot(page,'08-details-step');

  // 8. Fill details
  await page.locator('input[placeholder*="010"], input[type="tel"], input[id="customerPhone"]').first().fill('01024994092').catch(e=>log('phone err '+e.message));
  await page.locator('input[placeholder*="أحمد"], input[id="customerName"]').first().fill('عميل اختبار قبول').catch(e=>log('name err '+e.message));
  // zone
  const selects = page.locator('select');
  log('SELECTS '+await selects.count());
  for(let i=0;i<await selects.count();i++){
    const txt = await selects.nth(i).innerHTML().catch(()=>'');
    log('SELECT '+i+' hasZone='+txt.includes('منطقة')+' opts='+ (txt.match(/<option/g)||[]).length);
    if(txt.includes('منطقة') || txt.includes('الأماني')){
      const opts = await selects.nth(i).locator('option').allTextContents();
      log('ZONE OPTS: '+opts.join(' | '));
      const amany = opts.find(o=>o.includes('الأماني'));
      if(amany){ await selects.nth(i).selectOption({label:amany}); log('selected amany'); }
      else if(opts.length>1){ await selects.nth(i).selectOption({index:1}); log('selected index 1'); }
    }
  }
  await page.waitForTimeout(600);
  await page.locator('textarea[id="deliveryAddress"], textarea[placeholder*="العنوان"]').first().fill('شارع الاختبار، الأماني، مبنى 1، شقة 2').catch(e=>log('addr err '+e.message));
  await shot(page,'09-details-filled');
  next = page.locator('button:has-text("التالي"), button:has-text("Next")').last();
  if(await next.count()>0){ await next.click(); await page.waitForTimeout(1200); }
  await shot(page,'10-payment-step');

  // 9. Payment next
  next = page.locator('button:has-text("التالي"), button:has-text("Next"), button:has-text("مراجعة")').last();
  if(await next.count()>0){ await next.click(); await page.waitForTimeout(1200); }
  await shot(page,'11-confirm-step');
  const confirmHtml = await page.content();
  log('HAS20 '+confirmHtml.includes('20'));
  log('HAS_TOTAL '+confirmHtml.includes('الإجمالي'));

  // 10. Submit
  const submit = page.locator('button:has-text("تأكيد الطلب"), button:has-text("Place Order"), button:has-text("إرسال")').last();
  log('SUBMIT '+await submit.count());
  if(await submit.count()>0){ await submit.click(); await page.waitForTimeout(6000); }
  await shot(page,'12-after-submit');
  const finalHtml = await page.content();
  const m = finalHtml.match(/ORD-\d{8}-[A-Z0-9]+/);
  log('ORDER='+ (m?m[0]:'NONE'));
  if(m) out.orders.push({type:'DELIVERY',zone:'الأماني',orderNumber:m[0]});
  out.ok.push('flow-complete');
  save();
} catch(e){ log('FATAL '+e.message); out.err.push('FATAL '+e.message); await shot(page,'fatal'); save(); }
await browser.close();
console.log('DONE');
