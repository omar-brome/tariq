// Captures README media from the running app:
//   screenshots  -> docs/media/*.png
//   gif source   -> docs/media/gif-source.webm   (tight 18s loop)
//   demo video   -> docs/media/demo.webm         (full walkthrough)
// Requires: backend on :8000, frontend dev server (BASE below), `npm i` in tools/.
import { chromium } from "playwright";
import { mkdir, copyFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const BASE = process.env.TARIQ_BASE ?? "http://localhost:50996";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "docs", "media");
const DEMO_PHONE = "+961 3 100 100";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function login(page) {
  await page.goto(`${BASE}/login`);
  const phone = page.locator('input[placeholder="+961 3 123 456"]');
  await phone.click();
  await phone.press("Control+a");
  await phone.pressSequentially(DEMO_PHONE, { delay: 55 });
  await page.getByRole("button", { name: /Send code/ }).click();
  const code = (await page.locator("strong.tracking-widest").textContent({ timeout: 8000 })).trim();
  await page.type('input[placeholder="••••••"]', code, { delay: 90 });
  await page.getByRole("button", { name: /Verify/ }).click();
  await page.waitForURL("**/dashboard", { timeout: 10000 });
}

function nonRamiRideCard(page) {
  return page.locator('a[href*="/rides/"]').filter({ hasNotText: "Rami Khoury" }).first();
}

async function pickFreeSeat(page) {
  await page.locator('button[aria-label^="Seat"]:not([disabled])').first().click();
}

async function slowScroll(page, steps = 5, dy = 700, pause = 700) {
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, dy);
    await sleep(pause);
  }
}

async function shot(page, name, opts = {}) {
  await page.screenshot({ path: path.join(OUT, name), ...opts });
  console.log(`  📸 ${name}`);
}

// ---------------------------------------------------------------- screenshots
async function captureScreenshots(browser) {
  console.log("Screenshots…");
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();

  // Landing (hero + full page after reveals fire)
  await page.goto(BASE);
  await sleep(2800);
  await shot(page, "01-landing.png");
  await slowScroll(page, 7, 800, 450);
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(600);
  await shot(page, "02-landing-full.png", { fullPage: true });

  // Search results
  await page.goto(`${BASE}/search?from=Saida&to=Beirut`);
  await sleep(2500);
  await shot(page, "03-search.png");

  // Ride detail
  await nonRamiRideCard(page).click();
  await page.waitForURL("**/rides/**");
  await sleep(2400);
  await shot(page, "04-ride-detail.png");

  // Arabic RTL
  await page.evaluate(() => localStorage.setItem("tariq_lang", "ar"));
  await page.reload();
  await sleep(2400);
  await shot(page, "05-arabic-rtl.png");
  await page.evaluate(() => localStorage.setItem("tariq_lang", "en"));

  // Logged-in pages
  await login(page);
  await sleep(1600);
  await shot(page, "06-dashboard.png");

  // Booking modal (seat carried in from the page)
  await page.goto(`${BASE}/search?from=Saida&to=Beirut`);
  await sleep(1500);
  await nonRamiRideCard(page).click();
  await page.waitForURL("**/rides/**");
  await sleep(2000);
  await pickFreeSeat(page);
  await sleep(700);
  await page.getByRole("button", { name: /Book now|Request to book/ }).click();
  await sleep(1200);
  await shot(page, "07-booking-modal.png");
  await page.keyboard.press("Escape");

  await page.goto(`${BASE}/messages`);
  await sleep(1200);
  await page.locator("aside button").first().click();
  await sleep(1400);
  await shot(page, "08-messages.png");

  await page.goto(`${BASE}/post-ride`);
  await sleep(1800);
  await shot(page, "09-post-ride.png");

  await page.goto(`${BASE}/admin`);
  await sleep(2200);
  await shot(page, "10-admin.png");

  const state = await ctx.storageState();
  await ctx.close();

  // Mobile
  const mctx = await browser.newContext({
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const mpage = await mctx.newPage();
  await mpage.goto(BASE);
  await sleep(2800);
  await shot(mpage, "11-mobile-landing.png");
  await mpage.goto(`${BASE}/search?from=Saida&to=Beirut`);
  await sleep(2400);
  await shot(mpage, "12-mobile-search.png");
  await mctx.close();

  return state;
}

// -------------------------------------------------- recorded walkthroughs
async function recordGifSource(browser, state) {
  console.log("GIF source recording…");
  const ctx = await browser.newContext({
    viewport: { width: 1000, height: 625 },
    recordVideo: { dir: OUT, size: { width: 1000, height: 625 } },
    storageState: state,
  });
  const page = await ctx.newPage();

  await page.goto(BASE);
  await sleep(4200); // route ribbon draws, cars cruise
  await page.goto(`${BASE}/search?from=Saida&to=Beirut`);
  await sleep(3200); // cards stagger in
  await nonRamiRideCard(page).click();
  await page.waitForURL("**/rides/**");
  await sleep(2600);
  await pickFreeSeat(page);
  await sleep(900);
  await page.getByRole("button", { name: /Book now|Request to book/ }).click();
  await sleep(1300);
  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await sleep(900);
  }
  await page.getByRole("button", { name: /Confirm booking/ }).click();
  await sleep(3800); // confetti + route draw + car bounce

  const video = page.video();
  await ctx.close();
  await copyFile(await video.path(), path.join(OUT, "gif-source.webm"));
  console.log("  🎞 gif-source.webm");
}

async function recordDemo(browser) {
  console.log("Demo video recording…");
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: OUT, size: { width: 1280, height: 800 } },
  });
  const page = await ctx.newPage();

  // 1. Landing tour
  await page.goto(BASE);
  await sleep(3500);
  await slowScroll(page, 5, 750, 850);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await sleep(1500);

  // 2. Arabic flip and back
  await page.locator('button[aria-label="Toggle language"]').click();
  await sleep(2800);
  await page.locator('button[aria-label="Toggle language"]').click();
  await sleep(1200);

  // 3. Phone OTP login
  await login(page);
  await sleep(2200);

  // 4. Search
  await page.goto(`${BASE}/search?from=Saida&to=Beirut`);
  await sleep(3200);
  await page.mouse.wheel(0, 400);
  await sleep(1200);
  await page.mouse.wheel(0, -400);
  await sleep(800);

  // 5. Ride detail + booking
  await nonRamiRideCard(page).click();
  await page.waitForURL("**/rides/**");
  await sleep(2800);
  await page.mouse.wheel(0, 500);
  await sleep(1400);
  await page.mouse.wheel(0, -500);
  await sleep(1000);
  await pickFreeSeat(page);
  await sleep(1100);
  await page.getByRole("button", { name: /Book now|Request to book/ }).click();
  await sleep(1500);
  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await sleep(1100);
  }
  await page.getByRole("button", { name: /Confirm booking/ }).click();
  await sleep(4000); // success animation

  // 6. Dashboard tabs
  await page.getByRole("button", { name: /View my rides/ }).click();
  await page.waitForURL("**/dashboard");
  await sleep(2200);
  await page.getByRole("button", { name: /My Posts/ }).click();
  await sleep(1800);
  await page.getByRole("button", { name: /Earnings/ }).click();
  await sleep(2400);

  // 7. Chat
  await page.goto(`${BASE}/messages`);
  await sleep(1600);
  await page.locator("aside button").first().click();
  await sleep(1500);
  await page.getByRole("button", { name: "On my way 🚗", exact: true }).click();
  await sleep(2200);

  // 8. Admin + finale
  await page.goto(`${BASE}/admin`);
  await sleep(2800);
  await page.goto(BASE);
  await sleep(3500);

  const video = page.video();
  await ctx.close();
  await copyFile(await video.path(), path.join(OUT, "demo.webm"));
  console.log("  🎬 demo.webm");
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
try {
  const state = await captureScreenshots(browser);
  await recordGifSource(browser, state);
  await recordDemo(browser);
} finally {
  await browser.close();
}
console.log("Done.");
