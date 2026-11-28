import { chromium } from "@playwright/test";
import fs from "fs";
const base="http://127.0.0.1:3000";
const O={log:[],err:[],orders:[],shots:[],net:[]};
const log=s=>{console.log(s); O.log.push(s); fs.appendFileSync("test-results/runtime-price-final.log",s+"\n");};
async function shot(page,name){const p="test-results/rp-"+name+".png"; try{await page.screenshot({path:p,fullPage:true}); O.shots.push(p); log("SHOT "+p);}catch(e){log("SE "+e.message)}}
function save(){fs.writeFileSync("test-results/runtime-price-final.json",JSON.stringify(O,null,2));}

const browser=await chromium.launch({headless:false, slowMo:60});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:"ar-EG"});
const page=await ctx.newPage();
page.on("console",m=>{if(["error","pageerror"].includes(m.type())) O.err.push("["+m.type()+"] "+m.text().slice(0,300));});
page.on("pageerror",e=>O.err.push("[pageerror] "+e.message.slice(0,300)));
page.on("response",async r=>{if(r.status()>=400){let b="";try{b=(await r.text()).slice(0,200)}catch{} O.net.push("["+r.status()+"] "+r.url()+" :: "+b);}});

async function addAndCheckout(page, zoneName, addr){
  await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  const cards = page.locator("article, [class*=\'menu-item\'], [class*=\'MenuItem\'], .card").filter({hasNotText:/صينية|صواني/});
  await cards.first().click({timeout:5000}); await page.waitForTimeout(1500);
  await page.locator("button.btn-add-cart, button:has-text(\'إضافة إلى الطلب\')").first().click({timeout:5000}); await page.waitForTimeout(1500);
  await page.keyboard.press("Escape").catch(()=>{}); await page.waitForTimeout(500);
  await page.locator(".floating-cart-btn").first().click({timeout:8000}); await page.waitForTimeout(1000);
  await page.locator(".cart-drawer button.btn-checkout, .cart-drawer button:has-text(\'إتمام الطلب\'), button.btn-checkout:visible").first().click({timeout:8000}); await page.waitForTimeout(1500);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await page.locator("button.order-type-card:has-text(\'توصيل\'), button:has-text(\'توصيل للمنزل\')").filter({visible:true}).first().click({timeout:8000}); await page.waitForTimeout(300);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  const modal = page.locator(".checkout-panel").filter({visible:true}).first();
  const sel = modal.locator("select").first();
  await sel.waitFor({state:"visible",timeout:10000});
  const opts = await sel.locator("option").allTextContents();
  log("ZONES: "+opts.join(" | "));
  const match = opts.find(o=>o.includes(zoneName));
  await sel.selectOption(match ? {label:match} : {index:1}); await page.waitForTimeout(600);
  await page.locator("input[id=\"customerName\"]").filter({visible:true}).first().fill("عميل اختبار قبول");
  await page.locator("input[id=\"customerPhone\"]").filter({visible:true}).first().fill("01024994092");
  await page.locator("textarea[id=\"deliveryAddress\"]").filter({visible:true}).first().fill(addr);
  await page.waitForTimeout(400);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await shot(page, zoneName+"-confirm");
  const confirmText = await page.locator(".checkout-panel").filter({visible:true}).first().innerText().catch(()=>"");
  log("CONFIRM: "+confirmText.replace(/\s+/g," ").slice(0,400));
  await page.locator(".checkout-panel button:has-text(\'تأكيد الطلب\'), .checkout-panel button:has-text(\'Place Order\')").filter({visible:true}).last().click({timeout:15000});
  await page.waitForTimeout(10000);
  const body = await page.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  const orderNo = m?m[0]:null;
  log("ORDER: "+orderNo);
  return {orderNo, confirmText};
}

try{
  const r1 = await addAndCheckout(page,"الأماني","شارع الاختبار الأماني مبنى 1");
  if(r1.orderNo) O.orders.push({type:"DELIVERY",zone:"الأماني",fee:35,orderNumber:r1.orderNo,confirmText:r1.confirmText});
  save();

  // Restore to 20
  const pg = require("pg"); const fs = require("fs");
  const t=fs.readFileSync(".env.local","utf8");
  const url=t.match(/^DATABASE_URL=(.*)$/m)[1].trim().replace(/^["'"']|["'"']$/g,"");
  const pool=new pg.Pool({connectionString:url, ssl:{rejectUnauthorized:false}});
  await pool.query("UPDATE \"BranchDeliveryZone\" SET \"deliveryFee\"=20 WHERE \"deliveryZoneId\"=(SELECT id FROM \"DeliveryZone\" WHERE \"nameAr\"=\'الأماني\') AND \"branchId\"=\'7fa2be20-67bd-4060-a83a-81ded2550018\'");
  console.log("Restored to 20");
  await pool.end();

  // Verify 20 again
  const r2 = await addAndCheckout(page,"الأماني","شارع الاختبار الأماني مبنى 1");
  if(r2.orderNo) O.orders.push({type:"DELIVERY",zone:"الأماني",fee:20,orderNumber:r2.orderNo,confirmText:r2.confirmText});
  save();

} catch(e){ log("FATAL "+e.message+"\n"+e.stack); O.err.push("FATAL "+e.message); await shot(page,"fatal"); save(); }
await browser.close();
console.log("DONE");
