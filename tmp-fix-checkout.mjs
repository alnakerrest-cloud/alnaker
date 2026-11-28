import { chromium } from '@playwright/test';
import fs from 'fs';
const base='http://127.0.0.1:3000';
const O={log:[],err:[],orders:[],shots:[]};
const log=s=>{console.log(s); O.log.push(s);};
async function shot(page,name){const p='test-results/fix-'+name+'.png'; try{await page.screenshot({path:p,fullPage:true}); O.shots.push(p); log('SHOT '+p);}catch(e){log('SE '+e.message)}}
function save(){fs.writeFileSync('test-results/fix-checkout.json',JSON.stringify(O,null,2));}
const browser=await chromium.launch({headless:false, slowMo:80});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:'ar-EG'});
const page=await ctx.newPage();
page.on('console',m=>{if(['error','pageerror'].includes(m.type())) O.err.push('['+m.type()+'] '+m.text().slice(0,300));});
page.on('pageerror',e=>O.err.push('[pageerror] '+e.message.slice(0,300)));
page.on('response',async r=>{if(r.status()>=400){let b='';try{b=(await r.text()).slice(0,250)}catch{} O.err.push(`[${r.status()}] ${r.url()} :: ${b}`)}});

async function addSimpleProduct(page){
  await page.goto(base+'/ar',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(2500);
  // pick a non-platter simple product - scroll to find a card with "أضف" or click card
  const cards = page.locator('article, [class*="menu-item"], [class*="MenuItem"]').filter({hasNotText:/صينية|صواني/});
  const count = await cards.count();
  log('cards='+count);
  let added=false;
  for(let i=0;i<Math.min(count,12);i++){
    const c=cards.nth(i);
    await c.scrollIntoViewIfNeeded().catch(()=>{});
    await c.click({timeout:4000}).catch(()=>{});
    await page.waitForTimeout(1200);
    const add = page.locator('button.btn-add-cart, button:has-text("إضافة إلى الطلب"), button:has-text("أضف للسلة")').first();
    if(await add.count()>0 && await add.isVisible().catch(()=>false)){
      await add.click({timeout:5000});
      await page.waitForTimeout(1200);
      // close modal if still open
      const close = page.locator('button.modal-close, button[aria-label="إغلاق"], button[aria-label="Close"], .modal-close').first();
      if(await close.count()>0 && await close.isVisible().catch(()=>false)) await close.click({timeout:2000}).catch(()=>{});
      await page.waitForTimeout(500);
      added=true; log('added idx='+i); break;
    } else {
      // close modal
      const close = page.locator('button.modal-close, button[aria-label="إغلاق"], .modal-close').first();
      if(await close.count()>0 && await close.isVisible().catch(()=>false)) await close.click({timeout:2000}).catch(()=>{});
      await page.keyboard.press('Escape').catch(()=>{});
      await page.waitForTimeout(400);
    }
  }
  if(!added) log('NO PRODUCT ADDED');
  return added;
}

async function checkoutFlow(page, type, zoneName, addr){
  // open cart
  await page.locator('.floating-cart-btn, button[aria-label*="عرض الطلب"], button[aria-label*="View order"]').first().click({timeout:8000});
  await page.waitForTimeout(1200);
  await shot(page, type+'-cart');
  await page.locator('button.btn-checkout, button:has-text("إتمام الطلب")').first().click({timeout:8000});
  await page.waitForTimeout(1500);
  await shot(page, type+'-checkout-open');
  // branch
  await page.locator('.branch-option').first().click({timeout:5000});
  await page.waitForTimeout(300);
  await page.locator('button:has-text("التالي"), button:has-text("Next")').last().click({timeout:5000});
  await page.waitForTimeout(1000);
  // type
  if(type==='DELIVERY') await page.locator('button:has-text("توصيل للمنزل"), .order-type-card:has-text("توصيل")').first().click({timeout:5000});
  else await page.locator('button:has-text("استلام من الفرع"), .order-type-card:has-text("استلام")').first().click({timeout:5000});
  await page.waitForTimeout(300);
  await page.locator('button:has-text("التالي"), button:has-text("Next")').last().click({timeout:5000});
  await page.waitForTimeout(1500);
  await shot(page, type+'-details');

  if(type==='DELIVERY'){
    const sel = page.locator('select').filter({has: page.locator('option:has-text("اختر منطقة")')}).first();
    const opts = await sel.locator('option').allTextContents();
    log('zoneOpts='+opts.join('|'));
    const match = opts.find(o=>o.includes(zoneName));
    if(match) await sel.selectOption({label:match}); else await sel.selectOption({index:1});
    await page.waitForTimeout(500);
  }
  await page.locator('input[id="customerName"]').fill('عميل اختبار قبول');
  await page.locator('input[id="customerPhone"]').fill('01024994092');
  if(type==='DELIVERY') await page.locator('textarea[id="deliveryAddress"]').fill(addr);
  await page.waitForTimeout(400);
  await shot(page, type+'-filled');
  await page.locator('button:has-text("التالي"), button:has-text("Next")').last().click({timeout:5000});
  await page.waitForTimeout(1200);
  await shot(page, type+'-payment');
  await page.locator('button:has-text("التالي"), button:has-text("Next"), button:has-text("مراجعة")').last().click({timeout:5000});
  await page.waitForTimeout(1200);
  await shot(page, type+'-confirm');
  const confirmText = await page.locator('.checkout-modal').innerText().catch(()=>'');
  log(type+' confirmFee20='+confirmText.includes('20')+' fee25='+confirmText.includes('25')+' fee30='+confirmText.includes('30')+' fee0='+confirmText.includes('0 ج'));
  if(type==='TAKEAWAY') log(type+' hasDeliveryFeeRow='+confirmText.includes('رسوم التوصيل'));
  await page.locator('button:has-text("تأكيد الطلب"), button:has-text("Place Order")').last().click({timeout:8000});
  await page.waitForTimeout(7000);
  await shot(page, type+'-after-submit');
  const body = await page.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  log('ORDER '+type+' = '+(m?m[0]:'NONE'));
  return m?m[0]:null;
}

try{
  const added = await addSimpleProduct(page);
  if(!added) throw new Error('no product added');
  const d1 = await checkoutFlow(page,'DELIVERY','الأماني','شارع الاختبار الأماني مبنى 1');
  if(d1) O.orders.push({type:'DELIVERY',zone:'الأماني',orderNumber:d1});
  save();
  // TAKEAWAY
  const added2 = await addSimpleProduct(page);
  if(added2){
    const t1 = await checkoutFlow(page,'TAKEAWAY','','');
    if(t1) O.orders.push({type:'TAKEAWAY',orderNumber:t1});
  }
  save();
} catch(e){ log('FATAL '+e.message); O.err.push('FATAL '+e.message); await shot(page,'fatal'); save(); }
await browser.close();
console.log('DONE');
