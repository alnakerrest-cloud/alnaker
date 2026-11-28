import { chromium } from "@playwright/test";
import fs from "fs";
const base="http://127.0.0.1:3000";
const O={log:[],err:[],orders:[],shots:[],net:[]};
const log=s=>{console.log(s); O.log.push(s); fs.appendFileSync("test-results/offers-e2e.log",s+"\n");};
async function shot(page,name){const p="test-results/offers-"+name+".png"; try{await page.screenshot({path:p,fullPage:true}); O.shots.push(p); log("SHOT "+p);}catch(e){log("SE "+e.message)}}
function save(){fs.writeFileSync("test-results/offers-e2e.json",JSON.stringify(O,null,2));}

const browser=await chromium.launch({headless:false, slowMo:60});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:"ar-EG"});
const page=await ctx.newPage();
page.on("console",m=>{if(["error","pageerror"].includes(m.type())) O.err.push("["+m.type()+"] "+m.text().slice(0,300));});
page.on("pageerror",e=>O.err.push("[pageerror] "+e.message.slice(0,300)));
page.on("response",async r=>{if(r.status()>=400){let b="";try{b=(await r.text()).slice(0,200)}catch{} O.net.push("["+r.status()+"] "+r.url()+" :: "+b);}});

async function addProductAndOpenCart(page, label){
  await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  const cards = page.locator("article, [class*=\'menu-item\'], [class*=\'MenuItem\'], .card").filter({hasNotText:/صينية|صواني/});
  await cards.first().click({timeout:5000}); await page.waitForTimeout(1500);
  await page.locator("button.btn-add-cart, button:has-text(\'إضافة إلى الطلب\')").first().click({timeout:5000}); await page.waitForTimeout(1500);
  await page.keyboard.press("Escape").catch(()=>{}); await page.waitForTimeout(500);
  await page.locator(".floating-cart-btn").first().click({timeout:8000}); await page.waitForTimeout(1000);
  log("ADDED "+label);
}

try{
  // 1. Check menu for offers display
  log("== MENU OFFERS CHECK ==");
  await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(3000);
  await shot(page,"01-menu");
  const menuHtml = await page.content();
  const hasOffersSection = menuHtml.includes("E2E TEST") || menuHtml.includes("عروض") || menuHtml.includes("Offers");
  log("HAS OFFERS SECTION: "+hasOffersSection);
  
  // Check for specific test offers in menu
  for(const offerName of ["E2E TEST Future Offer", "E2E TEST Active Now", "E2E TEST Expired", "E2E TEST Date Boundary", "E2E TEST Time Boundary"]){
    const found = menuHtml.includes(offerName);
    log("MENU OFFER "+offerName+": "+(found?"FOUND":"NOT FOUND"));
  }
  
  // 2. Check product detail for offer badge
  log("== PRODUCT DETAIL OFFER CHECK ==");
  await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForTimeout(2500);
  const cards = page.locator("article, [class*=\'menu-item\'], [class*=\'MenuItem\'], .card").filter({hasNotText:/صينية|صواني/});
  await cards.first().click({timeout:5000}); await page.waitForTimeout(1500);
  await shot(page,"02-product-modal");
  const modalHtml = await page.content();
  const hasOfferBadge = modalHtml.includes("عرض") || modalHtml.includes("Offer") || modalHtml.includes("خصم") || modalHtml.includes("Discount");
  log("PRODUCT MODAL HAS OFFER BADGE: "+hasOfferBadge);
  await page.keyboard.press("Escape").catch(()=>{}); await page.waitForTimeout(500);
  
  // 3. Add to cart and check cart for offers
  log("== CART OFFER CHECK ==");
  await addProductAndOpenCart(page,"P1");
  await shot(page,"03-cart");
  const cartHtml = await page.content();
  const hasDiscountInCart = cartHtml.includes("خصم") || cartHtml.includes("Discount") || cartHtml.includes("offer") || cartHtml.includes("Offer");
  log("CART HAS DISCOUNT INDICATION: "+hasDiscountInCart);
  
  // Check cart items for applied offer
  const hasAppliedOffer = cartHtml.includes("appliedOffer") || cartHtml.includes("discountPerUnit") || cartHtml.includes("totalDiscount");
  log("CART HAS APPLIED OFFER DATA: "+hasAppliedOffer);
  
  // 4. Checkout and verify offer applied
  log("== CHECKOUT OFFER CHECK ==");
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
  log("CHECKOUT CONFIRM HAS DISCOUNT: "+(confirmHtml.includes("خصم") || confirmHtml.includes("Discount")));
  log("CHECKOUT CONFIRM TEXT: "+confirmHtml.replace(/\s+/g," ").slice(0,500));
  
  await page.locator(".checkout-panel button:has-text(\'تأكيد الطلب\'), .checkout-panel button:has-text(\'Place Order\')").filter({visible:true}).last().click({timeout:15000});
  await page.waitForTimeout(10000);
  await shot(page,"05-after-submit");
  const body = await page.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  const orderNo = m?m[0]:null;
  log("ORDER CREATED: "+orderNo);
  if(orderNo) O.orders.push({orderNumber:orderNo});
  
  save();
} catch(e){ log("FATAL "+e.message+"\n"+e.stack); O.err.push("FATAL "+e.message); await shot(page,"fatal"); save(); }
await browser.close();
console.log("DONE");
