import { chromium } from "@playwright/test";
const base="http://127.0.0.1:3000";
const browser=await chromium.launch({headless:true});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:"ar-EG"});
const page=await ctx.newPage();
await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
await page.waitForTimeout(2500);
const cards = page.locator("article, [class*=\"menu-item\"], [class*=\"MenuItem\"], .card").filter({hasNotText:/صينية|صواني/});
await cards.first().click({timeout:5000}); await page.waitForTimeout(1500);
await page.locator("button.btn-add-cart, button:has-text(\"إضافة إلى الطلب\")").first().click({timeout:5000}); await page.waitForTimeout(1500);
await page.keyboard.press("Escape").catch(()=>{}); await page.waitForTimeout(500);
await page.locator(".floating-cart-btn").first().click({timeout:5000}); await page.waitForTimeout(1000);
await page.locator("button.btn-checkout:visible").first().click({timeout:5000}); await page.waitForTimeout(1500);
// branch already selected - skip click
await page.locator("button.btn-next:visible").last().click({timeout:5000}); await page.waitForTimeout(1500);
await page.locator("button.order-type-card:has-text(\"توصيل\"), button:has-text(\"توصيل للمنزل\")").first().click({timeout:5000}); await page.waitForTimeout(300);
await page.locator("button.btn-next:visible").last().click({timeout:5000}); await page.waitForTimeout(1500);
// at details step - find the select
const sel = page.locator("select").first();
const html = await sel.innerHTML().catch(()=>"");
console.log("SELECT_HTML:", html.slice(0,500));
const opts = await sel.locator("option").allTextContents();
console.log("OPTS:", opts.join(" | "));
await page.screenshot({path:"test-results/details-step2.png",fullPage:true});
await browser.close();
