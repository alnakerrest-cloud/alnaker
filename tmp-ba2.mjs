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

const browser=await chromium.launch({headless:false, slowMo:100});
const ctx=await browser.newContext({viewport:{width:1440,height:900}, locale:'ar-EG'});
const page=await ctx.newPage();
page.on('console',m=>{ if(['error','pageerror'].includes(m.type())) R.console.push(`[${m.type()}] ${m.text().slice(0,400)}`); });
page.on('pageerror',e=>R.console.push(`[pageerror] ${e.message.slice(0,400)}`));
page.on('requestfailed',r=>{const f=r.failure()?.errorText||''; if(!f.includes('ERR_ABORTED')) R.network.push(`[FAILED] ${r.url()} ${f}`);});
page.on('response',r=>{ if(r.status()>=500) R.network.push(`[${r.status()}] ${r.url()}`); });

async function login(p=page){
  await p.goto(base+'/admin/login',{waitUntil:'domcontentloaded',timeout:60000});
  await p.waitForTimeout(1200);
  if(!p.url().includes('/admin/login')) return;
  await p.fill('input[type="email"], input[name="email"]', email);
  await p.fill('input[type="password"], input[name="password"]', pass);
  await Promise.all([p.waitForURL(u=>!u.toString().includes('/admin/login'),{timeout:15000}).catch(()=>null), p.click('button[type="submit"]')]);
  await p.waitForTimeout(1500);
}

try{
  await login(page);
  // MENU DINE_IN check
  log('== MENU DINE_IN ==');
  await page.goto(base+'/ar',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(2500);
  await shot(page,'08-menu-ar');
  const menuText = await page.content();
  const hasDineIn = menuText.includes('DINE_IN') || menuText.includes('داخل المطعم') || menuText.includes('Dine In') || menuText.includes('تناول داخل المطعم');
  // check order type controls in checkout flow - open cart/add item
  // find first add button
  const addBtns = page.locator('button:has-text("أضف"), button:has-text("Add"), [aria-label*="Add"], .add-to-cart, button:has-text("+")');
  log('addBtns '+await addBtns.count());
  // click first visible product card
  const productCards = page.locator('[class*="product"], [class*="item-card"], article, .menu-item');
  log('productCards '+await productCards.count());
  await shot(page,'09-menu-top');

  // Try to open any product
  const clickable = page.locator('button, [role="button"]').filter({hasText:/أضف|Add|اطلب|Order/i});
  if(await clickable.count()>0){ await clickable.first().click(); await page.waitForTimeout(1500); }
  await shot(page,'10-after-product-click');
  // If product modal opened, add to cart
  const modalAdd = page.locator('button:has-text("أضف للسلة"), button:has-text("Add to cart"), button:has-text("أضف")').last();
  if(await modalAdd.count()>0){ try{ await modalAdd.click({timeout:3000}); await page.waitForTimeout(1000);}catch{} }
  await shot(page,'11-after-add');

  // Open cart
  const cartBtn = page.locator('button[aria-label*="cart"], button[aria-label*="سلة"], .cart-fab, button:has-text("السلة"), [class*="cart"] button').first();
  if(await cartBtn.count()>0){ try{ await cartBtn.click({timeout:3000}); await page.waitForTimeout(1200);}catch{} }
  await shot(page,'12-cart-open');
  // checkout button
  const checkoutBtn = page.locator('button:has-text("إتمام الطلب"), button:has-text("Checkout"), button:has-text("اطلب الآن"), button:has-text("متابعة")').first();
  if(await checkoutBtn.count()>0){ try{ await checkoutBtn.click({timeout:3000}); await page.waitForTimeout(1500);}catch{} }
  await shot(page,'13-checkout-open');
  const checkoutHtml = await page.content();
  const dineInInCheckout = checkoutHtml.includes('DINE_IN') || checkoutHtml.includes('تناول داخل المطعم') || checkoutHtml.includes('Dine In') || checkoutHtml.includes('داخل المطعم');
  if(!dineInInCheckout) PASS('DINE_IN not visible in customer checkout'); else FAIL('DINE_IN not visible in customer checkout','found DINE_IN text');
  const hasDelivery = checkoutHtml.includes('توصيل') || checkoutHtml.toLowerCase().includes('delivery');
  const hasTakeaway = checkoutHtml.includes('استلام') || checkoutHtml.toLowerCase().includes('takeaway') || checkoutHtml.includes('تيك أواي');
  if(hasDelivery) PASS('DELIVERY option visible'); else FAIL('DELIVERY option visible');
  if(hasTakeaway) PASS('TAKEAWAY option visible'); else FAIL('TAKEAWAY option visible');

  save();
} catch(e){ FAIL('Menu/checkout inspection', e.message); await shot(page,'fatal-menu'); save(); }
await browser.close();
console.log('DONE');
