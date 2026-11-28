import { chromium } from '@playwright/test';
import fs from 'fs';
const base='http://127.0.0.1:3000', email=process.env.TEST_EMAIL, pass=process.env.TEST_PASS;
const browser=await chromium.launch({headless:true});
const ctx=await browser.newContext({viewport:{width:1440,height:900}});
const page=await ctx.newPage();
await page.goto(base+'/admin/login',{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForTimeout(1000);
if(page.url().includes('/admin/login')){
  await page.fill('input[type="email"]',email); await page.fill('input[type="password"]',pass);
  await Promise.all([page.waitForURL(u=>!u.toString().includes('/admin/login'),{timeout:15000}).catch(()=>null), page.click('button[type="submit"]')]);
}
await page.goto(base+'/admin/delivery-zones',{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForTimeout(2500);
const info = await page.evaluate(()=>{
  const inputs=[...document.querySelectorAll('input[placeholder="الاسم بالعربية"]')];
  return {count:inputs.length, lastVal:inputs[inputs.length-1]?.value, cards: document.querySelectorAll('div[style*="border"]').length};
});
console.log(info);
await browser.close();
