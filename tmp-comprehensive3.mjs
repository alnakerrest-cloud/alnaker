
import { chromium } from "playwright";
import fs from "fs";
const base="http://127.0.0.1:3000";
const email="ibrahimshoeib255@gmail.com", pass="Test1234";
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
  await p.waitForTimeout(2500);
  await p.locator("article, [class*='menu-item'], [class*='MenuItem'], .card").filter({hasText:"ملوك"}).first().click({timeout:5000}); await p.waitForTimeout(1500);
  await p.locator("button.btn-add-cart").first().click({timeout:8000}); await p.waitForTimeout(1500);
  await p.keyboard.press("Escape").catch(()=>{}); await p.waitForTimeout(500);
  await p.locator(".floating-cart-btn").first().click({timeout:8000}); await p.waitForTimeout(1000);
}

async function checkout(page, type, zoneName, addr){
  await p.locator(".cart-drawer button.btn-checkout, .cart-drawer button:has-text('إتمام الطلب'), button.btn-checkout:visible").first().click({timeout:8000}); await p.waitForTimeout(1500);
  if(type==="DELIVERY"){
    await p.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await p.waitForTimeout(1200);
    await p.locator("button.order-type-card:has-text('توصيل'), button:has-text('توصيل للمنزل')").filter({visible:true}).first().click({timeout:8000}); await p.waitForTimeout(300);
    await p.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await p.waitForTimeout(1200);
    const modal = p.locator(".checkout-panel").filter({visible:true}).first();
    const sel = modal.locator("select").first();
    await sel.waitFor({state:"visible",timeout:10000});
    const opts = await sel.locator("option").allTextContents();
    const match = opts.find(o=>o.includes(zoneName));
    await sel.selectOption(match ? {label:match} : {index:1}); await p.waitForTimeout(600);
    await p.locator("input[id="customerName"]").filter({visible:true}).first().fill("عميل اختبار");
    await p.locator("input[id="customerPhone"]").filter({visible:true}).first().fill("01024994092");
    await p.locator("textarea[id="deliveryAddress"]").filter({visible:true}).first().fill(addr);
    await p.waitForTimeout(400);
  } else {
    await p.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await p.waitForTimeout(1200);
    await p.locator("button.order-type-card:has-text('استلام'), button:has-text('استلام من الفرع')").filter({visible:true}).first().click({timeout:8000}); await p.waitForTimeout(300);
    await p.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await p.waitForTimeout(1200);
    await p.locator("input[id="customerName"]").filter({visible:true}).first().fill("عميل اختبار");
    await p.locator("input[id="customerPhone"]").filter({visible:true}).first().fill("01024994092");
    await p.waitForTimeout(400);
  }
  await p.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await p.waitForTimeout(1200);
  await p.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await p.waitForTimeout(1200);
  const confirmHtml = await p.locator(".checkout-panel").filter({visible:true}).first().innerText().catch(()=>"");
  await p.locator(".checkout-panel button:has-text('تأكيد الطلب'), .checkout-panel button:has-text('Place Order')").filter({visible:true}).last().click({timeout:15000});
  await p.waitForTimeout(10000);
  const body = await p.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  return {orderNo: m?m[0]:null, confirmHtml};
}

const browser=await chromium.launch({headless:false, slowMo:60});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:"ar-EG"});
const page=await ctx.newPage();
p = page;
p.on("console",m=>{if(["error","pageerror"].includes(m.type())) O.err.push("["+m.type()+"] "+m.text().slice(0,300));});
p.on("pageerror",e=>O.err.push("[pageerror] "+e.message.slice(0,300)));
p.on("response",async r=>{if(r.status()>=400){let b="";try{b=(await r.text()).slice(0,200)}catch{} O.net.push("["+r.status()+"] "+r.url()+" :: "+b);}});

try{
  await clickProduct(p);
  const r1 = await checkout(p, "DELIVERY", "الأماني", "شارع الاختبار");
  log("DELIVERY ORDER: "+r1.orderNo);
  if(r1.orderNo) O.orders.push({type:"DELIVERY",orderNumber:r1.orderNo});

  await clickProduct(p);
  const r2 = await checkout(p, "TAKEAWAY", "", "");
  log("TAKEAWAY ORDER: "+r2.orderNo);
  if(r2.orderNo) O.orders.push({type:"TAKEAWAY",orderNumber:r2.orderNo});

  await login(p);
  await p.goto(base+"/admin/orders",{waitUntil:"domcontentloaded",timeout:60000});
  await p.waitForTimeout(2500);
  const ordersHtml = await p.content();
  for(const o of O.orders){
    const found = ordersHtml.includes(o.orderNumber);
    log("ADMIN ORDER "+o.orderNumber+": "+(found?"FOUND":"NOT FOUND"));
  }

  fs.writeFileSync("test-results/comprehensive2.json",JSON.stringify(O,null,2));
} catch(e){ log("FATAL "+e.message+"\n"+e.stack); O.err.push("FATAL "+e.message); }
await browser.close();
fs.writeFileSync("test-results/comprehensive2.json",JSON.stringify(O,null,2));
console.log("DONE");
