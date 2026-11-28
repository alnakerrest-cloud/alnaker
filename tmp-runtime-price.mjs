import { chromium } from "@playwright/test";
import fs from "fs";
const base="http://127.0.0.1:3000";
const email=process.env.TEST_EMAIL, pass=process.env.TEST_PASS;
const O={log:[],err:[],orders:[],shots:[],net:[]};
const log=s=>{console.log(s); O.log.push(s); fs.appendFileSync("test-results/runtime-price.log",s+"\n");};
async function shot(page,name){const p="test-results/rp-"+name+".png"; try{await page.screenshot({path:p,fullPage:true}); O.shots.push(p); log("SHOT "+p);}catch(e){log("SE "+e.message)}}
function save(){fs.writeFileSync("test-results/runtime-price.json",JSON.stringify(O,null,2));}
async function login(p){await p.goto(base+"/admin/login",{waitUntil:"domcontentloaded",timeout:60000}); await p.waitForTimeout(1000); if(!p.url().includes("/admin/login")) return true; await p.fill('input[type="email"],input[name="email"]', email); await p.fill('input[type="password"],input[name="password"]', pass); await Promise.all([p.waitForURL(u=>!u.toString().includes("/admin/login"),{timeout:20000}).catch(()=>null), p.locator("button[type=\"submit\"]").first().click()]); await p.waitForTimeout(1500); return !p.url().includes("/admin/login");}

const browser=await chromium.launch({headless:false, slowMo:60});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:"ar-EG"});
const page=await ctx.newPage();
page.on("console",m=>{if(["error","pageerror"].includes(m.type())) O.err.push("["+m.type()+"] "+m.text().slice(0,300));});
page.on("pageerror",e=>O.err.push("[pageerror] "+e.message.slice(0,300)));
page.on("response",async r=>{if(r.status()>=400){let b="";try{b=(await r.text()).slice(0,200)}catch{} O.net.push("["+r.status()+"] "+r.url()+" :: "+b);}});

try{
  await login(page);
  await page.goto(base+"/admin/delivery-zones",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  await shot(page,"01-zones-before");

  // Change الأماني fee to 35 for branch 1
  const zoneCards = page.locator("xpath=//div[contains(@style,\"border: 1px solid\") and .//input[@placeholder=\"الاسم بالعربية\"]]");
  let found=false;
  for(let i=0;i<await zoneCards.count();i++){
    const card=zoneCards.nth(i);
    const txt=await card.innerText().catch(()=>"");
    if(txt.includes("الأماني")){
      // find the first branch fee input (first branch in table)
      const feeInputs = card.locator("input[type=\"number\"]");
      const count = await feeInputs.count();
      if(count>0){
        await feeInputs.first().fill("35");
        found=true;
      }
      break;
    }
  }
  if(found){
    await page.locator("button:has-text(\"حفظ التغييرات\")").first().click();
    await page.waitForTimeout(3000);
    log("Changed الأماني to 35");
  } else { log("FAIL: zone not found"); }

  await page.reload({waitUntil:"domcontentloaded",timeout:60000}); await page.waitForTimeout(2000);
  await shot(page,"02-zones-after-35");

  // Verify in customer checkout
  await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  // add product and checkout
  const cards = page.locator("article, [class*=\'menu-item\'], [class*=\'MenuItem\'], .card").filter({hasNotText:/صينية|صواني/});
  await cards.first().click({timeout:5000}); await page.waitForTimeout(1500);
  await page.locator("button.btn-add-cart, button:has-text(\"إضافة إلى الطلب\")").first().click({timeout:5000}); await page.waitForTimeout(1500);
  await page.keyboard.press("Escape").catch(()=>{}); await page.waitForTimeout(500);
  await page.locator(".floating-cart-btn").first().click({timeout:8000}); await page.waitForTimeout(1000);
  await page.locator(".cart-drawer button.btn-checkout, .cart-drawer button:has-text(\"إتمام الطلب\"), button.btn-checkout:visible").first().click({timeout:8000}); await page.waitForTimeout(1500);
  // branch already selected
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await page.locator("button.order-type-card:has-text(\"توصيل\"), button:has-text(\"توصيل للمنزل\")").filter({visible:true}).first().click({timeout:8000}); await page.waitForTimeout(300);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  const modal = page.locator(".checkout-panel").filter({visible:true}).first();
  const sel = modal.locator("select").first();
  await sel.waitFor({state:"visible",timeout:10000});
  const opts = await sel.locator("option").allTextContents();
  log("ZONES: "+opts.join(" | "));
  const match = opts.find(o=>o.includes("الأماني"));
  await sel.selectOption(match ? {label:match} : {index:1}); await page.waitForTimeout(600);
  await page.locator(\'input[id="customerName"]\').filter({visible:true}).first().fill("عميل اختبار قبول");
  await page.locator(\'input[id="customerPhone"]\').filter({visible:true}).first().fill("01024994092");
  await page.locator(\'textarea[id="deliveryAddress"]\').filter({visible:true}).first().fill("شارع الاختبار الأماني مبنى 1");
  await page.waitForTimeout(400);
  await shot(page,"03-checkout-35");
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await shot(page,"04-confirm-35");
  const confirmText = await page.locator(".checkout-panel").filter({visible:true}).first().innerText().catch(()=>"");
  log("CONFIRM 35: "+confirmText.replace(/\s+/g," ").slice(0,400));
  const has35 = /35\s*(ج\.?م|EGP|جنيه)/.test(confirmText);
  log("HAS 35: "+has35);
  await page.locator(".checkout-panel button:has-text(\"تأكيد الطلب\"), .checkout-panel button:has-text(\"Place Order\")").filter({visible:true}).last().click({timeout:15000});
  await page.waitForTimeout(10000);
  await shot(page,"05-submitted-35");
  const body = await page.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  const orderNo = m?m[0]:null;
  log("ORDER 35: "+orderNo);
  if(orderNo) O.orders.push({type:"DELIVERY",zone:"الأماني",fee:35,orderNumber:orderNo});

  // Restore to 20
  await page.goto(base+"/admin/delivery-zones",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  const zoneCards2 = page.locator("xpath=//div[contains(@style,\"border: 1px solid\") and .//input[@placeholder=\"الاسم بالعربية\"]]");
  for(let i=0;i<await zoneCards2.count();i++){
    const card=zoneCards2.nth(i); const txt=await card.innerText().catch(()=>"");
    if(txt.includes("الأماني")){
      const feeInputs = card.locator("input[type=\"number\"]");
      if(await feeInputs.count()>0) await feeInputs.first().fill("20");
      break;
    }
  }
  await page.locator("button:has-text(\"حفظ التغييرات\")").first().click(); await page.waitForTimeout(3000);
  log("Restored الأماني to 20");

  // Verify customer sees 20 again
  await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  // add product and checkout
  await page.locator("article, [class*=\'menu-item\'], [class*=\'MenuItem\'], .card").filter({hasNotText:/صينية|صواني/}).first().click({timeout:5000}); await page.waitForTimeout(1500);
  await page.locator("button.btn-add-cart, button:has-text(\"إضافة إلى الطلب\")").first().click({timeout:5000}); await page.waitForTimeout(1500);
  await page.keyboard.press("Escape").catch(()=>{}); await page.waitForTimeout(500);
  await page.locator(".floating-cart-btn").first().click({timeout:8000}); await page.waitForTimeout(1000);
  await page.locator(".cart-drawer button.btn-checkout, .cart-drawer button:has-text(\"إتمام الطلب\"), button.btn-checkout:visible").first().click({timeout:8000}); await page.waitForTimeout(1500);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await page.locator("button.order-type-card:has-text(\"توصيل\"), button:has-text(\"توصيل للمنزل\")").filter({visible:true}).first().click({timeout:8000}); await page.waitForTimeout(300);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  const modal = page.locator(".checkout-panel").filter({visible:true}).first();
  const sel = modal.locator("select").first();
  await sel.waitFor({state:"visible",timeout:10000});
  const match = (await sel.locator("option").allTextContents()).find(o=>o.includes("الأماني"));
  await sel.selectOption(match ? {label:match} : {index:1}); await page.waitForTimeout(600);
  await page.locator(\'input[id="customerName"]\').filter({visible:true}).first().fill("عميل اختبار قبول");
  await page.locator(\'input[id="customerPhone"]\').filter({visible:true}).first().fill("01024994092");
  await page.locator(\'textarea[id="deliveryAddress"]\').filter({visible:true}).first().fill("شارع الاختبار الأماني مبنى 1");
  await page.waitForTimeout(400);
  await shot(page,"06-checkout-restored");
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await shot(page,"07-confirm-restored");
  const confirmText2 = await page.locator(".checkout-panel").filter({visible:true}).first().innerText().catch(()=>"");
  log("CONFIRM RESTORED: "+confirmText2.replace(/\s+/g," ").slice(0,400));
  const has20 = /20\s*(ج\.?م|EGP|جنيه)/.test(confirmText2);
  log("HAS 20: "+has20);

  save();
} catch(e){ log("FATAL "+e.message+"\n"+e.stack); O.err.push("FATAL "+e.message); await shot(page,"fatal"); save(); }
await browser.close();
console.log("DONE");
