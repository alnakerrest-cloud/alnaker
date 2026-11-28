import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = "http://127.0.0.1:3005";

async function run() {
  const report = {
    publicMenu: {},
    productDetails: {},
    checkoutGuard: {},
    admin: {},
    responsive: {},
    health: {
      consoleErrors: [],
      pageErrors: [],
      networkFailures: [],
      serverErrors: [],
      hydrationErrors: [],
      serverActionErrors: [],
    },
  };

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  const attachListeners = (p, label) => {
    p.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        report.health.consoleErrors.push(`[${label}] ${text}`);
        if (text.toLowerCase().includes("hydration")) report.health.hydrationErrors.push(`[${label}] ${text}`);
        if (text.includes("Failed to find Server Action")) report.health.serverActionErrors.push(`[${label}] ${text}`);
      }
    });
    p.on("pageerror", (err) => {
      report.health.pageErrors.push(`[${label}] ${err.message}`);
      if (err.message.includes("Failed to find Server Action")) report.health.serverActionErrors.push(`[${label}] ${err.message}`);
    });
    p.on("response", (res) => {
      const status = res.status();
      const url = res.url();
      if (status >= 500) {
        report.health.serverErrors.push(`[${label}] ${status} ${url}`);
      } else if (status >= 400 && !url.includes("/api/auth/login") && !url.includes("/api/checkout") && !url.includes("favicon")) {
        report.health.networkFailures.push(`[${label}] ${status} ${url}`);
      }
    });
  };

  attachListeners(page, "desktop");

  try {
    // 1. PUBLIC MENU (/ar)
    console.log("1. Testing Homepage /ar...");
    await page.goto(`${BASE_URL}/ar`, { waitUntil: "networkidle", timeout: 45000 });
    await page.locator(".bar").waitFor({ state: "visible", timeout: 15000 });
    const titleAr = await page.title();
    const dirAr = await page.getAttribute("html", "dir");
    const langAr = await page.getAttribute("html", "lang");
    const logoLoaded = await page.evaluate(() => {
      const img = document.querySelector("header img, .hero img, img[alt*='الناقر'], img[src*='logo']");
      return img ? img.complete && img.naturalWidth > 0 : false;
    });

    const catPills = await page.locator(".bar a, .cat-pill, .tab").count();
    const productCards = await page.locator(".card--platter, .card--meal, .card--side, .card--drink").count();
    const maintenanceBannerVisible = await page.locator("text=أعمال صيانة").isVisible().catch(() => false);

    // Check images loaded & Cloudinary sources
    const imageStats = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      let loaded = 0;
      let broken = [];
      let tifawhcs = 0;
      let damc = 0;
      for (const img of imgs) {
        const src = img.currentSrc || img.src || "";
        if (src.includes("tifawhcs")) tifawhcs++;
        if (src.includes("damc35hfo")) damc++;
        if (img.complete && img.naturalWidth > 0) loaded++;
        else if (img.loading !== "lazy") broken.push(src);
      }
      return { total: imgs.length, loaded, broken: broken.slice(0, 5), tifawhcs, damc };
    });

    report.publicMenu.homepageAr = {
      titleAr,
      dirAr,
      langAr,
      logoLoaded,
      catPills,
      productCards,
      maintenanceBannerVisible,
      imageStats,
    };

    // Switch to Drinks tab
    await page.locator(".tab").nth(1).click();
    await page.waitForTimeout(300);
    const drinkCards = await page.locator(".card--drink").count();
    await page.locator(".tab").nth(0).click();
    await page.waitForTimeout(300);
    report.publicMenu.drinkCards = drinkCards;

    // 2. PRODUCT DETAILS MODAL
    console.log("2. Testing Product Details Modal...");
    const firstPlatter = page.locator(".card--platter").first();
    const cardTitle = (await firstPlatter.locator("h3").first().innerText()).trim();
    await firstPlatter.click();
    const modal = page.locator(".modal-panel");
    await modal.waitFor({ state: "visible", timeout: 5000 });
    const modalTitle = (await modal.locator("#product-modal-title").innerText()).trim();
    const variantCount = await modal.locator(".variant-btn, .variant-pill, [data-variant]").count();
    const addToCartVisible = await modal.locator(".btn-add-cart").isVisible().catch(() => false);
    const addToCartDisabled = addToCartVisible
      ? await modal.locator(".btn-add-cart").isDisabled().catch(() => false)
      : null;

    let cartTest = { addToCartVisible, addToCartDisabled, mode: "DISPLAY_ONLY_CHECK" };
    if (addToCartVisible && !addToCartDisabled) {
      await modal.locator(".btn-add-cart").click();
      await modal.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {});
      const floatingVisible = await page.locator(".floating-cart-wrapper").isVisible().catch(() => false);
      const badge = floatingVisible
        ? (await page.locator(".floating-cart-badge").innerText().catch(() => "")).trim()
        : null;
      cartTest = { ...cartTest, added: true, floatingVisible, badge };
    } else {
      await page.keyboard.press("Escape");
      await modal.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {});
    }
    report.productDetails = { opened: true, titleMatches: modalTitle === cardTitle, modalTitle, variantCount, cartTest };

    // 2b. RECEIPT PAGE (DB SiteData verification)
    console.log("2b. Testing Receipt page...");
    const receiptRes = await page.goto(`${BASE_URL}/ar/receipt/ORD-20261122-CEEB17?token=d8daa066b5322ba872e5371f4e12ee85`, {
      waitUntil: "networkidle",
      timeout: 30000,
    });
    const receiptStatus = receiptRes ? receiptRes.status() : 0;
    const receiptText = await page.locator("body").innerText().catch(() => "");
    report.receiptPage = {
      status: receiptStatus,
      hasOrderNumber: receiptText.includes("ORD-20261122-CEEB17"),
      hasBrandName: receiptText.includes("الناقر"),
    };

    // 3. LANGUAGE SWITCHING (/en LTR)
    console.log("3. Testing /en (LTR)...");
    await page.goto(`${BASE_URL}/en`, { waitUntil: "networkidle", timeout: 45000 });
    const dirEn = await page.getAttribute("html", "dir");
    const langEn = await page.getAttribute("html", "lang");
    const productCardsEn = await page.locator(".card--platter, .card--meal, .card--side, .card--drink").count();
    report.publicMenu.homepageEn = { dirEn, langEn, productCardsEn };

    // 4. CHECKOUT MAINTENANCE GUARD (Zero-write API check)
    console.log("4. Testing /api/checkout maintenance guard...");
    const checkoutResp = await page.evaluate(async () => {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: "Test Check",
          customerPhone: "01012345678",
          orderType: "TAKEAWAY",
          branchId: "6d6528bd-dbd4-4672-aa5f-953063d3a36e",
          items: [{ productId: "dummy", quantity: 1 }],
        }),
      });
      return { status: res.status, body: await res.json().catch(() => null) };
    });
    report.checkoutGuard = checkoutResp;

    // 5. RESPONSIVE CHECKS
    console.log("5. Testing Responsive viewports...");
    for (const vp of [
      { name: "desktop", width: 1280, height: 800 },
      { name: "tablet", width: 768, height: 1024 },
      { name: "mobile", width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE_URL}/ar`, { waitUntil: "networkidle", timeout: 30000 });
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      }));
      report.responsive[vp.name] = overflow;
    }

    // 6. ADMIN LOGIN & PROTECTED ROUTES
    console.log("6. Testing Admin Login & Protected Routes...");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: "networkidle", timeout: 30000 });

    // Invalid login
    await page.fill('input[name="email"]', "invalid@naqer.com");
    await page.fill('input[name="password"]', "WrongPassword123");
    await page.click('button[type="submit"]');
    await page.waitForTimeout(1500);
    report.admin.invalidLoginBlocked = page.url().includes("/admin/login");

    // Valid login — use manager@naqer.com from credentials/production-staff-credentials.json
    const credsPath = path.join(process.cwd(), "credentials", "production-staff-credentials.json");
    if (fs.existsSync(credsPath)) {
      const creds = JSON.parse(fs.readFileSync(credsPath, "utf8"));
      const manager = creds.accounts.find((a) => a.email === "manager@naqer.com");
      if (manager) {
        await page.fill('input[name="email"]', manager.email);
        await page.fill('input[name="password"]', manager.temporaryPassword);
        await page.click('button[type="submit"]');
        await Promise.race([
          page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 25000 }),
          page.locator(".admin-error").waitFor({ state: "visible", timeout: 25000 }),
        ]);
        await page.waitForLoadState("networkidle");
        const loginUrl = page.url();
        const loginErr = await page.locator(".admin-error").textContent().catch(() => null);
        report.admin.managerLoginUrl = loginUrl;
        report.admin.managerLoginSuccess = !loginUrl.includes("/login");
        report.admin.managerRedirectedToChangePassword = loginUrl.includes("/admin/change-password");
        report.admin.managerLoginError = loginErr;
      }
    }

    // Logout & verify protected route
    await context.clearCookies();
    await page.goto(`${BASE_URL}/admin/dashboard`, { waitUntil: "networkidle", timeout: 20000 });
    report.admin.protectedRouteRedirected = page.url().includes("/admin/login");
  } catch (err) {
    console.error("E2E ERROR:", err);
    report.fatalError = err.message;
  } finally {
    await browser.close();
  }

  console.log("\n=== FULL E2E BROWSER REPORT ===");
  console.log(JSON.stringify(report, null, 2));
}

run();
