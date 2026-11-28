import { chromium } from '@playwright/test';
import fs from 'fs';
const base='http://127.0.0.1:3000';
const O={log:[],err:[],orders:[],shots:[],net:[]};
const log=s=>{console.log(s); O.log.push(s); fs.appendFileSync('test-results/e2e.log',s+'\n');};
async function shot(page,name){const p='test-results/e2e-'+name+'.png'; try{await page.screenshot({path:p,fullPage:true}); O.shots.push(p); log('SHOT '+p);}catch(e){log('SE '+e.message)}}
function save(){fs.writeFileSync('test-results/e2e.json',JSON.stringify(O,null,2));}
const browser=await chromium.launch({headless:false, slowMo:60});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:'ar-EG'});
const page=await ctx.newPage();
page.on('console',m=>{if(['error','pageerror'].includes(m.type())) O.err.push('['+m.type()+'] '+m.text().slice(0,300));});
page.on('pageerror',e=>O.err.push('[pageerror] '+e.message.slice(0,300)));
page.on('requestfailed',r=>{const f=r.failure()?.errorText||''; if(!f.includes('ERR_ABORTED')) O.net.push('[FAILED] '+r.url()+' '+f);});
page.on('response',async r=>{if(r.status()>=500){let b='';try{b=(await r.text()).slice(0,200)}catch{} O.net.push(`[${r.status()}] ${r.url()} :: ${b}`);}});

async function addSimpleProduct(page, label){
  await page.goto(base+'/ar',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(2500);
  const cards = page.locator('article, [class*="menu-item"], [class*="MenuItem"], .card').filter({hasNotText:/صينية|صواني/});
  const count = await cards.count();
  for(let i=0;i<Math.min(count,15);i++){
    const c=cards.nth(i);
    await c.scrollIntoViewIfNeeded().catch(()=>{});
    await c.click({timeout:4000}).catch(()=>{});
    await page.waitForTimeout(1200);
    const add = page.locator('button.btn-add-cart, button:has-text("إضافة إلى الطلب"), button:has-text("أضف للسلة")').first();
    if(await add.count()>0 && await add.isVisible().catch(()=>false)){
      await add.click({timeout:5000}); await page.waitForTimeout(1000);
      await page.keyboard.press('Escape').catch(()=>{});
      await page.waitForTimeout(400);
      log('ADDED '+label+' idx='+i); return true;
    }
    await page.keyboard.press('Escape').catch(()=>{});
    await page.waitForTimeout(300);
  }
  log('NO ADD '+label); return false;
}

async function next(page){
  const btn = page.locator('.checkout-modal .btn-next, .checkout-panel .btn-next, button.btn-next:visible').last();
  if(await btn.count()>0) await btn.click({timeout:8000});
  else await page.locator('button:has-text("متابعة"), button:has-text("التالي"), button:has-text("Next")').last().click({timeout:8000});
  await page.waitForTimeout(1200);
}

async function checkout(page, type, zoneName, addr){
  await page.locator('.floating-cart-btn').first().click({timeout:8000});
  await page.waitForTimeout(1000);
  await page.locator('.cart-drawer button.btn-checkout, .cart-drawer button:has-text("إتمام الطلب"), button.btn-checkout:visible').first().click({timeout:8000});
  await page.waitForTimeout(1500);
  await shot(page, type+'-'+(zoneName||'')+'-open');

  // branch - check if already selected, if not click
  const branchOpt = page.locator(".branch-option, .branch-option-card").filter({visible:true}).first();
  const isSelected = await branchOpt.getAttribute("aria-checked").catch(()=>"false");
  if(isSelected !== "true") {
    await branchOpt.click({timeout:8000, force:true}).catch(async()=>{ await branchOpt.click({timeout:8000, force:true}); });
    await page.waitForTimeout(300);
  }
  await next(page);
  await shot(page, type+'-'+(zoneName||'')+'-type');

  // type
  if(type==='DELIVERY') await page.locator('button.order-type-card:has-text("توصيل"), button:has-text("توصيل للمنزل")').filter({visible:true}).first().click({timeout:8000});
  else await page.locator('button.order-type-card:has-text("استلام"), button:has-text("استلام من الفرع")').filter({visible:true}).first().click({timeout:8000});
  await page.waitForTimeout(300);
  await next(page);
  await shot(page, type+'-'+(zoneName||'')+'-details');

  if(type==='DELIVERY'){
    // scope to checkout panel
    const modal = page.locator('.checkout-panel').filter({visible:true}).first();
    const sel = modal.locator("select").first();
    await sel.waitFor({state:'visible',timeout:10000});
    const opts = await sel.locator('option').allTextContents();
    log('ZONE_OPTS_SCOPED='+opts.join('|'));
    log('ZONES='+opts.join('|'));
    const match = opts.find(o=>o.includes(zoneName));
    await sel.selectOption(match ? {label:match} : {index:1});
    await page.waitForTimeout(600);
  }
  await page.locator('input[id="customerName"]').filter({visible:true}).first().fill('عميل اختبار قبول');
  await page.locator('input[id="customerPhone"]').filter({visible:true}).first().fill('01024994092');
  if(type==='DELIVERY') await page.locator('textarea[id="deliveryAddress"]').filter({visible:true}).first().fill(addr);
  await page.waitForTimeout(400);
  await shot(page, type+'-'+(zoneName||'')+'-filled');
  await next(page);
  await shot(page, type+'-'+(zoneName||'')+'-payment');
  await next(page);
  await page.waitForTimeout(1000);
  await shot(page, type+'-'+(zoneName||'')+'-confirm');
  const confirmText = await page.locator('.checkout-panel').filter({visible:true}).first().innerText().catch(()=>'');
  log('CONFIRM '+type+' '+zoneName+' :: '+confirmText.replace(/\s+/g,' ').slice(0,400));
  const hasFee20 = /20\s*(ج\.?م|EGP|جنيه)/.test(confirmText);
  const hasFee25 = /25\s*(ج\.?م|EGP|جنيه)/.test(confirmText);
  const hasFee30 = /30\s*(ج\.?م|EGP|جنيه)/.test(confirmText);
  log('FEE_FLAGS 20='+hasFee20+' 25='+hasFee25+' 30='+hasFee30);
  await page.locator('button:has-text("تأكيد الطلب"), button:has-text("Place Order")').filter({visible:true}).last().click({timeout:10000});
  await page.waitForTimeout(8000);
  await shot(page, type+'-'+(zoneName||'')+'-submitted');
  const body = await page.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  const orderNo = m?m[0]:null;
  log('ORDER '+type+' '+zoneName+' = '+orderNo);
  return {orderNo, confirmText};
}

try{
  await addSimpleProduct(page,'D1');
  const r1 = await checkout(page,'DELIVERY','الأماني','شارع الاختبار الأماني مبنى 1');
  if(r1.orderNo) O.orders.push({type:'DELIVERY',zone:'الأماني',fee:20,orderNumber:r1.orderNo});
  save();

  await addSimpleProduct(page,'D2');
  const r2 = await checkout(page,'DELIVERY','المركزية','شارع الاختبار المركزية مبنى 2');
  if(r2.orderNo) O.orders.push({type:'DELIVERY',zone:'المركزية',fee:25,orderNumber:r2.orderNo});
  save();

  await addSimpleProduct(page,'D3');
  const r3 = await checkout(page,'DELIVERY','مشرفة','شارع الاختبار مشرفة مبنى 3');
  if(r3.orderNo) O.orders.push({type:'DELIVERY',zone:'مشرفة',fee:30,orderNumber:r3.orderNo});
  save();

  await addSimpleProduct(page,'T1');
  const r4 = await checkout(page,'TAKEAWAY','','');
  if(r4.orderNo) O.orders.push({type:'TAKEAWAY',orderNumber:r4.orderNo});
  save();

} catch(e){ log('FATAL '+e.message+'\n'+e.stack); O.err.push('FATAL '+e.message); await shot(page,'fatal'); save(); }
await browser.close();
console.log('DONE');
