import { chromium } from "@playwright/test";
const base="http://127.0.0.1:3000";
const browser=await chromium.launch({headless:true});
const ctx=await browser.newContext({viewport:{width:1440,height:920}, locale:"ar-EG"});
const page=await ctx.newPage();
await page.goto(base+"/ar",{waitUntil:"domcontentloaded",timeout:60000});
await page.waitForTimeout(2500);
const cards = page.locator("article, [class*=\'menu-item\'], [class*=\'MenuItem\'], .card");
const count = await cards.count();
for(let i=0;i<Math.min(count,25);i++){
  const text = await cards.nth(i).textContent().catch(()=>"");
  if(text && text.includes("ملوك")){
    await cards.nth(i).click({timeout:5000}); await page.waitForTimeout(1500);
    const btns = await page.evaluate(()=>[...document.querySelectorAll("button")].filter(b=>b.offsetParent!==null).map(b=>({t:b.textContent?.trim().slice(0,60), cls:b.className.slice(0,60)})));
    console.log(JSON.stringify(btns,null,2));
    break;
  }
}
await browser.close();
