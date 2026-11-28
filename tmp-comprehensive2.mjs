
import { chromium } from "@playwright/test";
import fs from "fs";
const base="http://127.0.0.1:3000";
const email=process.env.TEST_EMAIL, pass=process.env.TEST_PASS;
const O={log:[],err:[],orders:[],shots:[],net:[]};
const log=s=>{console.log(s); O.log.push(s);};
async function shot(page,name){const p="test-results/comprehensive2-"+name+".png"; try{await page.screenshot({path:p,fullPage:true}); O.shots.push(p); log("SHOT "+p);}catch(e){log("SE "+e.message)}}
function save(){fs.writeFileSync("test-results/comprehensive2.json",JSON.stringify(O,null,2));}
async function login(p){await p.goto(base+"/admin/login",{waitUntil:"domcontentloaded",timeout:60000}); await p.waitForTimeout(1000); if(!p.url().includes("/admin/login")) return true; await p.fill("input[type="email"],input[name="email"]", email); await p.fill("input[type="password"],input[name="password"]", pass); await Promise.all([p.waitForURL(u=>!u.toString().includes("/admin/login"),{timeout:20000}).catch(()=>null), p.locator("button[type="submit"]").first().click()]); await p.waitForTimeout(1500); return !p.url().includes("/admin/login");}

const browser=await chromium.launch({headless:false, slowMo:60});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:"ar-EG"});
const page=await ctx.newPage();
page.on("console",m=>{if(["error","pageerror"].includes(m.type())) O.err.push("["+m.type()+"] "+m.text().slice(0,300));});
page.on("pageerror",e=>O.err.push("[pageerror] "+e.message.slice(0,300)));
page.on("response",async r=>{if(r.status()>=400){let b="";try{b=(await r.text()).slice(0,200)}catch{} O.net.push("["+r.status()+"] "+r.url()+" :: "+b);}});

async function clickProduct(page){
  await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  await page.locator("article, [class*='menu-item'], [class*='MenuItem'], .card").filter({hasText:"ملوك"}).first().click({timeout:5000}); await page.waitForTimeout(1500);
  await page.locator("button.btn-add-cart").first().click({timeout:8000}); await page.waitForTimeout(1500);
  await page.keyboard.press("Escape").catch(()=>{}); await page.waitForTimeout(500);
  await page.locator(".floating-cart-btn").first().click({timeout:8000}); await page.waitForTimeout(1000);
}

async function checkout(page, type, zoneName, addr){
  await page.locator(".cart-drawer button.btn-checkout, .cart-drawer button:has-text('إتمام الطلب'), button.btn-checkout:visible").first().click({timeout:8000}); await page.waitForTimeout(1500);
  if(type==="DELIVERY"){
    await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
    await page.locator("button.order-type-card:has-text('توصيل'), button:has-text('توصيل للمنزل')").filter({visible:true}).first().click({timeout:8000}); await page.waitForTimeout(300);
    await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
    const modal = page.locator(".checkout-panel").filter({visible:true}).first();
    const sel = modal.locator("select").first();
    await sel.waitFor({state:"visible",timeout:10000});
    const opts = await sel.locator("option").allTextContents();
    const match = opts.find(o=>o.includes(zoneName));
    await sel.selectOption(match ? {label:match} : {index:1}); await page.waitForTimeout(600);
    await page.locator("input[id="customerName"]").filter({visible:true}).first().fill("عميل اختبار");
    await page.locator("input[id="customerPhone"]").filter({visible:true}).first().fill("01024994092");
    await page.locator("textarea[id="deliveryAddress"]").filter({visible:true}).first().fill(addr);
    await page.waitForTimeout(400);
  } else {
    await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
    await page.locator("button.order-type-card:has-text('استلام'), button:has-text('استلام من الفرع')").filter({visible:true}).first().click({timeout:8000}); await page.waitForTimeout(300);
    await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
    await page.locator("input[id="customerName"]").filter({visible:true}).first().fill("عميل اختبار");
    await page.locator("input[id="customerPhone"]").filter({visible:true}).first().fill("01024994092");
    await page.waitForTimeout(400);
  }
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  const confirmHtml = await page.locator(".checkout-panel").filter({visible:true}).first().innerText().catch(()=>"");
  await page.locator(".checkout-panel button:has-text('تأكيد الطلب'), .checkout-panel button:has-text('Place Order')").filter({visible:true}).last().click({timeout:15000});
  await page.waitForTimeout(10000);
  const body = await page.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  return {orderNo: m?m[0]:null, confirmHtml};
}

const browser=await chromium.launch({headless:false, slowMo:60});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:"ar-EG"});
const page=await ctx.newPage();
page.on("console",m=>{if(["error","pageerror"].includes(m.type())) O.err.push("["+m.type()+"] "+m.text().slice(0,300));});
page.on("pageerror",e=>O.err.push("[pageerror] "+e.message.slice(0,300)));
page.on("response",async r=>{if(r.status()>=400){let b="";try{b=(await r.text()).slice(0,200)}catch{} O.net.push("["+r.status()+"] "+r.url()+" :: "+b);}});

try{
  // 1. DELIVERY with FIXED offer
  log("== DELIVERY WITH FIXED OFFER ==");
  await clickProduct(page);
  const r1 = await checkout(page, "DELIVERY", "الأماني", "شارع الاختبار");
  log("DELIVERY ORDER: "+r1.orderNo);
  if(r1.orderNo) O.orders.push({type:"DELIVERY",orderNumber:r1.orderNo});

  // 2. TAKEAWAY
  log("== TAKEAWAY ==");
  await clickProduct(page);
  const r2 = await checkout(page, "TAKEAWAY", "", "");
  log("TAKEAWAY ORDER: "+r2.orderNo);
  if(r2.orderNo) O.orders.push({type:"TAKEAWAY",orderNumber:r2.orderNo});

  // 3. Check admin orders
  await login(page);
  await page.goto(base+"/admin/orders",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  const ordersHtml = await page.content();
  for(const o of O.orders){
    const found = ordersHtml.includes(o.orderNumber);
    log("ADMIN ORDER "+o.orderNumber+": "+(found?"FOUND":"NOT FOUND"));
  }

} catch(e){ log("FATAL "+e.message+"\n"+e.stack); O.err.push("FATAL "+e.message); }
await browser.close();
fs.writeFileSync("test-results/comprehensive2.json",JSON.stringify(O,null,2));
console.log("DONE");
