import { chromium } from "@playwright/test";
import fs from "fs";
const base="http://127.0.0.1:3000";
const O={log:[],err:[],orders:[],shots:[],net:[]};
const log=s=>{console.log(s); O.log.push(s);};
async function shot(page,name){const p="test-results/offers-final-"+name+".png"; try{await page.screenshot({path:p,fullPage:true}); O.shots.push(p); log("SHOT "+p);}catch(e){log("SE "+e.message)}}
function save(){fs.writeFileSync("test-results/offers-final.json",JSON.stringify(O,null,2));}

const browser=await chromium.launch({headless:false, slowMo:60});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:"ar-EG"});
const page=await ctx.newPage();
page.on("console",m=>{if(["error","pageerror"].includes(m.type())) O.err.push("["+m.type()+"] "+m.text().slice(0,300));});
page.on("pageerror",e=>O.err.push("[pageerror] "+e.message.slice(0,300)));
page.on("response",async r=>{if(r.status()>=400){let b="";try{b=(await r.text()).slice(0,200)}catch{} O.net.push("["+r.status()+"] "+r.url()+" :: "+b);}});

async function clickProductWithOffers(page){
  await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  // Find product "صينية الملوك"
  const cards = page.locator("article, [class*=\'menu-item\'], [class*=\'MenuItem\'], .card");
  const count = await cards.count();
  for(let i=0;i<Math.min(count,25);i++){
    const text = await cards.nth(i).textContent().catch(()=>"");
    if(text && text.includes("ملوك")){
      await cards.nth(i).click({timeout:5000}); await page.waitForTimeout(1500);
      log("Clicked product with ملوك at index "+i);
      return true;
    }
  }
  // fallback - click first product
  await cards.first().click({timeout:5000}); await page.waitForTimeout(1500);
  log("Fallback: clicked first product");
  return false;
}

try{
  // 1. Check menu for active offers
  log("== MENU CHECK ==");
  await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(3000);
  await shot(page,"01-menu");
  const menuHtml = await page.content();
  for(const offerName of ["E2E TEST Active Now", "E2E TEST Date Boundary"]){
    const found = menuHtml.includes(offerName);
    log("MENU OFFER "+offerName+": "+(found?"FOUND":"NOT FOUND"));
  }
  
  // 2. Click product with offers
  log("== CLICK PRODUCT WITH OFFERS ==");
  await clickProductWithOffers(page);
  await page.waitForTimeout(1500);
  await shot(page,"02-product-modal");
  const modalHtml = await page.content();
  const hasOfferBadge = modalHtml.includes("خصم") || modalHtml.includes("Discount") || modalHtml.includes("25") || modalHtml.includes("15") || modalHtml.includes("20%") || modalHtml.includes("15%");
  log("PRODUCT MODAL HAS OFFER INDICATION: "+hasOfferBadge);
  await page.keyboard.press("Escape").catch(()=>{}); await page.waitForTimeout(500);
  
  // 3. Add to cart
  await page.locator("button.btn-add-cart, button:has-text(\'إضافة إلى الطلب\')").first().click({timeout:5000}); await page.waitForTimeout(1500);
  await page.keyboard.press("Escape").catch(()=>{}); await page.waitForTimeout(500);
  await page.locator(".floating-cart-btn").first().click({timeout:8000}); await page.waitForTimeout(1000);
  await shot(page,"03-cart");
  
  const cartHtml = await page.content();
  const hasDiscountInCart = cartHtml.includes("خصم") || cartHtml.includes("Discount") || cartHtml.includes("25") || cartHtml.includes("15");
  log("CART HAS DISCOUNT: "+hasDiscountInCart);
  const cartText = await page.locator(".cart-drawer, [class*=\'cart\']").first().innerText().catch(()=>"");
  log("CART TEXT: "+cartText.replace(/\s+/g," ").slice(0,500));
  
  // 4. Checkout
  await page.locator(".cart-drawer button.btn-checkout, .cart-drawer button:has-text(\'إتمام الطلب\'), button.btn-checkout:visible").first().click({timeout:8000}); await page.waitForTimeout(1500);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await page.locator("button.order-type-card:has-text(\'توصيل\'), button:has-text(\'توصيل للمنزل\')").filter({visible:true}).first().click({timeout:8000}); await page.waitForTimeout(300);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  const modal = page.locator(".checkout-panel").filter({visible:true}).first();
  const sel = modal.locator("select").first();
  await sel.waitFor({state:"visible",timeout:10000});
  await sel.selectOption({index:1}); await page.waitForTimeout(600);
  await page.locator("input[id=\"customerName\"]").filter({visible:true}).first().fill("عميل اختبار عروض");
  await page.locator("input[id=\"customerPhone\"]").filter({visible:true}).first().fill("01024994092");
  await page.locator("textarea[id=\"deliveryAddress\"]").filter({visible:true}).first().fill("شارع الاختبار");
  await page.waitForTimeout(400);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({timeout:8000}); await page.waitForTimeout(1200);
  await shot(page,"04-checkout-confirm");
  
  const confirmHtml = await page.locator(".checkout-panel").filter({visible:true}).first().innerText().catch(()=>"");
  log("CHECKOUT HAS DISCOUNT: "+(confirmHtml.includes("خصم") || confirmHtml.includes("Discount") || confirmHtml.includes("25") || confirmHtml.includes("15")));
  log("CHECKOUT TEXT: "+confirmHtml.replace(/\s+/g," ").slice(0,600));
  
  await page.locator(".checkout-panel button:has-text(\'تأكيد الطلب\'), .checkout-panel button:has-text(\'Place Order\')").filter({visible:true}).last().click({timeout:15000});
  await page.waitForTimeout(10000);
  await shot(page,"05-after-submit");
  const body = await page.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  const orderNo = m?m[0]:null;
  log("ORDER CREATED: "+orderNo);
  
  save();
} catch(e){ log("FATAL "+e.message+"\n"+e.stack); O.err.push("FATAL "+e.message); await shot(page,"fatal"); save(); }
await browser.close();
console.log("DONE");
