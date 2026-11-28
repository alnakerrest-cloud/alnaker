import { chromium } from "@playwright/test";
import fs from "fs";
const base="http://127.0.0.1:3000";
const email=process.env.TEST_EMAIL, pass=process.env.TEST_PASS;
const O={log:[],err:[],orders:[],shots:[],net:[]};
const log=s=>{console.log(s); O.log.push(s);};
async function shot(page,name){const p="test-results/comprehensive-"+name+".png"; try{await page.screenshot({path:p,fullPage:true}); O.shots.push(p); log("SHOT "+p);}catch(e){log("SE "+e.message)}}
function save(){fs.writeFileSync("test-results/comprehensive.json",JSON.stringify(O,null,2));}
async function login(p){await p.goto(base+"/admin/login",{waitUntil:"domcontentloaded",timeout:60000}); await p.waitForTimeout(1000); if(!p.url().includes("/admin/login")) return true; await p.fill("input[type=\"email\"],input[name=\"email\"]", email); await p.fill("input[type=\"password\"],input[name=\"password\"]", pass); await Promise.all([p.waitForURL(u=>!u.toString().includes("/admin/login"),{timeout:20000}).catch(()=>null), p.locator("button[type=\"submit\"]").first().click()]); await p.waitForTimeout(1500); return !p.url().includes("/admin/login");}

const browser=await chromium.launch({headless:false, slowMo:60});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:"ar-EG"});
const page=await ctx.newPage();
page.on("console",m=>{if(["error","pageerror"].includes(m.type())) O.err.push("["+m.type()+"] "+m.text().slice(0,300));});
page.on("pageerror",e=>O.err.push("[pageerror] "+e.message.slice(0,300)));
page.on("response",async r=>{if(r.status()>=400){let b="";try{b=(await r.text()).slice(0,200)}catch{} O.net.push("["+r.status()+"] "+r.url()+" :: "+b);}});

try{
  // 1. Admin login and offers page
  log("== ADMIN OFFERS ==");
  await login(page);
  await page.goto(base+"/admin/offers",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  await shot(page,"01-admin-offers");
  const adminHtml = await page.content();
  for(const offerName of ["E2E TEST Future Offer", "E2E TEST Active Now", "E2E TEST Expired", "E2E TEST Date Boundary", "E2E TEST Time Boundary"]){
    const found = adminHtml.includes(offerName);
    log("ADMIN OFFER "+offerName+": "+(found?"FOUND":"NOT FOUND"));
  }
  
  // 2. Customer menu - check which offers show
  log("== CUSTOMER MENU ==");
  await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(3000);
  await shot(page,"02-menu");
  const menuHtml = await page.content();
  for(const offerName of ["E2E TEST Future Offer", "E2E TEST Active Now", "E2E TEST Expired", "E2E TEST Date Boundary", "E2E TEST Time Boundary"]){
    const found = menuHtml.includes(offerName);
    log("MENU OFFER "+offerName+": "+(found?"FOUND":"NOT FOUND"));
  }
  
  // 3. Test product with offers - add to cart and checkout
  log("== CHECKOUT WITH OFFERS ==");
  await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  await page.locator("article, [class*=\'menu-item\'], [class*=\'MenuItem\'], .card").filter({hasText:"ملوك"}).first().click({timeout:5000}); await page.waitForTimeout(1500);
  await page.locator("button.btn-add-cart").first().click({timeout:8000}); await page.waitForTimeout(1500);
  await page.keyboard.press("Escape").catch(()=>{}); await page.waitForTimeout(500);
  await page.locator(".floating-cart-btn").first().click({timeout:8000}); await page.waitForTimeout(1000);
  await shot(page,"03-cart");
  
  const cartHtml = await page.content();
  const hasDiscountInCart = cartHtml.includes("خصم") || cartHtml.includes("Discount") || cartHtml.includes("15") || cartHtml.includes("25");
  log("CART HAS DISCOUNT: "+hasDiscountInCart);
  
  // Checkout
  await page.locator(".cart-drawer button.btn-checkout, .cart-drawer button:has-text(\'إتمام الطلب\'), button.btn-checkout:visible").first().click({timeout:8000}); await page.waitForTimeout(1500);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await page.locator("button.order-type-card:has-text(\'توصيل\'), button:has-text(\'توصيل للمنزل\')").filter({visible:true}).first().click({timeout:8000}); await page.waitForTimeout(300);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  const modal = page.locator(".checkout-panel").filter({visible:true}).first();
  const sel = modal.locator("select").first();
  await sel.waitFor({state:"visible",timeout:10000});
  await sel.selectOption({index:1}); await page.waitForTimeout(600);
  await page.locator("input[id=\"customerName\"]").filter({visible:true}).first().fill("عميل اختبار شامل");
  await page.locator("input[id=\"customerPhone\"]").filter({visible:true}).first().fill("01024994092");
  await page.locator("textarea[id=\"deliveryAddress\"]").filter({visible:true}).first().fill("شارع الاختبار");
  await page.waitForTimeout(400);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await shot(page,"04-checkout-confirm");
  
  const confirmHtml = await page.locator(".checkout-panel").filter({visible:true}).first().innerText().catch(()=>"");
  log("CHECKOUT SUBTOTAL: "+confirmHtml.includes("1785"));
  log("CHECKOUT HAS DISCOUNT TEXT: "+(confirmHtml.includes("خصم") || confirmHtml.includes("Discount")));
  
  await page.locator(".checkout-panel button:has-text(\'تأكيد الطلب\'), .checkout-panel button:has-text(\'Place Order\')").filter({visible:true}).last().click({timeout:15000});
  await page.waitForTimeout(10000);
  await shot(page,"05-after-submit");
  const body = await page.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  const orderNo = m?m[0]:null;
  log("ORDER CREATED: "+orderNo);
  if(orderNo) O.orders.push({orderNumber:orderNo});
  
  // 4. Verify order in admin
  log("== ADMIN ORDER VERIFICATION ==");
  await page.goto(base+"/admin/orders",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  await shot(page,"06-admin-orders");
  const ordersHtml = await page.content();
  const orderFound = ordersHtml.includes(orderNo || "");
  log("ORDER IN ADMIN: "+orderFound);
  
  save();
} catch(e){ log("FATAL "+e.message+"\n"+e.stack); O.err.push("FATAL "+e.message); await shot(page,"fatal"); save(); }
await browser.close();
console.log("DONE");
