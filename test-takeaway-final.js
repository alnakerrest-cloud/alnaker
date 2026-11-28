import { chromium } from "playwright";
import fs from "fs";
const base = "http://127.0.0.1:3002";
const O = { log: [], err: [], orders: [], shots: [], net: [] };
const log = s => { console.log(s); O.log.push(s); };
async function shot(page, name) { const p = "test-results/takeaway-final-" + name + ".png"; try { await page.screenshot({ path: p, fullPage: true }); O.shots.push(p); log("SHOT " + p); } catch (e) { log("SE " + e.message); } }
function save() { fs.writeFileSync("test-results/takeaway-final.json", JSON.stringify(O, null, 2)); }
const browser = await chromium.launch({ headless: false, slowMo: 60 });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 920 }, locale: "ar-EG" });
const page = await ctx.newPage();
page.on("console", m => { if (["error", "pageerror"].includes(m.type())) O.err.push("[" + m.type() + "] " + m.text().slice(0, 300)); });
page.on("pageerror", e => O.err.push("[pageerror] " + e.message.slice(0, 300)));
page.on("response", async r => { if (r.status() >= 400) { let b = ""; try { b = (await r.text()).slice(0, 200) } catch {} O.net.push("[" + r.status() + "] " + r.url() + " :: " + b); } });
async function clickProduct(page) {
  await page.goto(base + "/ar", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2500);
  await page.locator("article, [class*='menu-item'], [class*='MenuItem'], .card").first().click({ timeout: 5000 }); await page.waitForTimeout(1500);
  await page.locator("button.btn-add-cart").first().click({ timeout: 8000 }); await page.waitForTimeout(1500);
  await page.keyboard.press("Escape").catch(() => {}); await page.waitForTimeout(500);
  await page.locator(".floating-cart-btn").first().click({ timeout: 8000 }); await page.waitForTimeout(1000);
}
async function checkout(page) {
  await page.locator(".cart-drawer button.btn-checkout, .cart-drawer button:has-text('\u0625\u062a\u0645\u0627\u0645 \u0627\u0644\u062a\u0644\u0628'), button.btn-checkout:visible").first().click({ timeout: 8000 }); await page.waitForTimeout(1500);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({ timeout: 8000 }); await page.waitForTimeout(1200);
  await page.locator("button.order-type-card:has-text('\u0627\u0633\u062a\u0644\u0627\u0645'), button:has-text('\u0627\u0633\u062a\u0644\u0627\u0645 \u0645\u0646 \u0627\u0644\u0641\u0631\u062f')").filter({ visible: true }).first().click({ timeout: 8000 }); await page.waitForTimeout(300);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({ timeout: 8000 }); await page.waitForTimeout(1200);
  await page.locator("input[id=\"customerName\"]").filter({ visible: true }).first().fill("???? ??????");
  await page.locator("input[id=\"customerPhone\"]").filter({ visible: true }).first().fill("01024994092");
  await page.waitForTimeout(400);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({ timeout: 8000 }); await page.waitForTimeout(1200);
  await page.locator(".checkout-panel .btn-next, button.btn-next:visible").last().click({ timeout: 8000 }); await page.waitForTimeout(1200);
  const confirmHtml = await page.locator(".checkout-panel").filter({ visible: true }).first().innerText().catch(() => "");
  await page.locator(".checkout-panel button:has-text('\u062a\u0623\u0643\u064a\u062f \u0627\u0644\u0627\u0644\u062b'), .checkout-panel button:has-text('Place Order')").filter({ visible: true }).last().click({ timeout: 15000 });
  await page.waitForTimeout(10000);
  const body = await page.content();
  const m = body.match(/ORD-\d{8}-[A-Z0-9]+/);
  return { orderNo: m ? m[0] : null };
}
try {
  log("== TAKEAWAY E2E ==");
  await clickProduct(page);
  const r2 = await checkout(page, "TAKEAWAY", "", "");
  log("TAKEAWAY ORDER: " + r2.orderNo);
  if (r2.orderNo) O.orders.push({ type: "TAKEAWAY", orderNumber: r2.orderNo });
  await page.close();
  save();
} catch (e) { log("FATAL " + e.message + "\n" + e.stack); O.err.push("FATAL " + e.message); }
await browser.close();
console.log("DONE");
