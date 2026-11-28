import { chromium } from '@playwright/test';
import fs from 'fs';
const base='http://127.0.0.1:3000';
const browser=await chromium.launch({headless:true});
const ctx=await browser.newContext({viewport:{width:1440,height:900}, locale:'ar-EG'});
const page=await ctx.newPage();
await page.goto(base+'/ar',{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForTimeout(3000);
// click first product card
const cards = page.locator('article, .menu-card, [class*="product"], [class*="card"]').filter({hasText:/جنيه|EGP|LE|ج\.م/});
console.log('cards', await cards.count());
if(await cards.count()>0){ await cards.first().click({timeout:5000}).catch(e=>console.log('click err',e.message)); }
await page.waitForTimeout(2000);
const info = await page.evaluate(()=>{
  const btns=[...document.querySelectorAll('button')].map(b=>({t:b.textContent?.trim().slice(0,40), vis:b.offsetParent!==null, cls:b.className.slice(0,40)})).filter(b=>b.vis && b.t);
  const modals=[...document.querySelectorAll('[role="dialog"], .modal, [class*="modal"], [class*="Modal"]')].map(m=>({cls:m.className.slice(0,60), vis:getComputedStyle(m).display!=='none'}));
  return {btns:btns.slice(0,30), modals, url:location.href};
});
console.log(JSON.stringify(info,null,2));
await page.screenshot({path:'test-results/cp-dom.png',fullPage:true});
await browser.close();
