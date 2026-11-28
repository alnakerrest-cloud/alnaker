/**
 * Comprehensive Admin Login, Dashboard, DB-Backed Routes, and RBAC E2E Test.
 */
import { chromium } from "playwright";

const BASE_URL = "http://127.0.0.1:3005";

const ACCOUNTS = [
  { email: "admin@naqer-restaurant.local", pwd: "NaqerOwner#2026!94", label: "OWNER-primary", expectedRole: "OWNER" },
  { email: "ibrahimshoeib255@gmail.com", pwd: "Test1234", label: "OWNER-ibrahim", expectedRole: "OWNER" },
  { email: "orders-staff@naqer-restaurant.local", pwd: "NaqerStaff#2026!OrdZ", label: "ORDERS_STAFF", expectedRole: "ORDERS_STAFF" },
];

async function run() {
  const browser = await chromium.launch({ headless: true });
  const results = {};

  for (const account of ACCOUNTS) {
    console.log(`\n--- Testing: ${account.label} (${account.email}) ---`);
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    const errors = { console: [], page: [], server5xx: [] };
    page.on("console", (m) => { if (m.type() === "error") errors.console.push(m.text()); });
    page.on("pageerror", (e) => errors.page.push(e.message));
    page.on("response", (res) => { if (res.status() >= 500) errors.server5xx.push(`${res.status()} ${res.url()}`); });

    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: "networkidle", timeout: 30000 });
    await page.fill('input[name="email"]', account.email);
    await page.fill('input[name="password"]', account.pwd);
    await page.click('button[type="submit"]');

    await Promise.race([
      page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 30000 }),
      page.locator(".admin-error").waitFor({ state: "visible", timeout: 30000 }),
    ]);

    await page.waitForLoadState("networkidle");
    const loginUrl = page.url();
    const errorText = await page.locator(".admin-error").textContent().catch(() => null);
    const loggedIn = !loginUrl.includes("/login");
    console.log(`  Logged in: ${loggedIn} | URL: ${loginUrl} | Error: ${errorText ?? "none"}`);

    const accResult = { loggedIn, loginUrl, errorText, routes: {}, errors };

    if (loggedIn && account.expectedRole === "OWNER") {
      for (const route of [
        "/admin/dashboard",
        "/admin/products",
        "/admin/categories",
        "/admin/branches",
        "/admin/orders",
        "/admin/addons",
        "/admin/settings",
        "/admin/users",
      ]) {
        const res = await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle", timeout: 30000 });
        const status = res ? res.status() : 0;
        const finalUrl = page.url();
        const rowCount = await page.locator("tbody tr, .admin-card, .product-row").count();
        accResult.routes[route] = {
          status,
          accessible: !finalUrl.includes("/login") && status < 400,
          finalUrl,
          elements: rowCount,
        };
        console.log(`  ${route} -> ${status} (${finalUrl}) elements=${rowCount}`);
      }
    } else if (loggedIn && account.expectedRole === "ORDERS_STAFF") {
      await page.goto(`${BASE_URL}/admin/orders`, { waitUntil: "networkidle", timeout: 30000 });
      accResult.routes["/admin/orders"] = { finalUrl: page.url(), allowed: page.url().includes("/admin/orders") };

      await page.goto(`${BASE_URL}/admin/users`, { waitUntil: "networkidle", timeout: 30000 });
      accResult.routes["/admin/users"] = { finalUrl: page.url(), blocked: !page.url().includes("/admin/users") };
      console.log(`  RBAC /admin/orders -> ${accResult.routes["/admin/orders"].finalUrl}`);
      console.log(`  RBAC /admin/users -> ${accResult.routes["/admin/users"].finalUrl} (blocked=${accResult.routes["/admin/users"].blocked})`);
    }

    await context.clearCookies();
    await page.goto(`${BASE_URL}/admin/dashboard`, { waitUntil: "networkidle", timeout: 20000 });
    accResult.unauthRedirectToLogin = page.url().includes("/admin/login");
    console.log(`  After clearCookies -> /admin/dashboard redirected to login: ${accResult.unauthRedirectToLogin}`);

    results[account.label] = accResult;
    await page.close();
    await context.close();
  }

  await browser.close();
  console.log("\n=== ADMIN E2E REPORT ===");
  console.log(JSON.stringify(results, null, 2));
}

run().catch((e) => { console.error("FATAL:", e); process.exit(1); });
