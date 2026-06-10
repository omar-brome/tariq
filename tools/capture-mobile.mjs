// Mobile demo video (390x844) featuring the dark-mode toggle, plus
// dark-mode screenshots for the README.
//   -> docs/media/demo-mobile.webm, 13-15 *.png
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
  await page.locator('input[placeholder="••••••"]').pressSequentially(code, { delay: 90 });
  await page.getByRole("button", { name: /Verify/ }).click();
  await page.waitForURL("**/dashboard", { timeout: 10000 });
}

function nonRamiRideCard(page) {
  return page.locator('a[href*="/rides/"]').filter({ hasNotText: "Rami Khoury" }).first();
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();

// ------------------------------------------------ dark-mode README screenshots
{
  console.log("Dark screenshots…");
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  await page.addInitScript(() => localStorage.setItem("tariq_theme", "dark"));

  await page.goto(BASE);
  await sleep(2800);
  await page.screenshot({ path: path.join(OUT, "13-dark-mobile-landing.png") });
  console.log("  📸 13-dark-mobile-landing.png");

  await page.goto(`${BASE}/search?from=Saida&to=Beirut`);
  await sleep(2400);
  await page.screenshot({ path: path.join(OUT, "14-dark-mobile-search.png") });
  console.log("  📸 14-dark-mobile-search.png");
  await ctx.close();

  const dctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2,
  });
  const dpage = await dctx.newPage();
  await dpage.addInitScript(() => localStorage.setItem("tariq_theme", "dark"));
  await dpage.goto(`${BASE}/search?from=Saida&to=Beirut`);
  await sleep(2500);
  await dpage.screenshot({ path: path.join(OUT, "15-dark-search.png") });
  console.log("  📸 15-dark-search.png");
  await dctx.close();
}

// ------------------------------------------------------- mobile demo recording
{
  console.log("Mobile demo recording…");
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: OUT, size: { width: 390, height: 844 } },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  // Fresh context starts light by default; the in-app toggle persists dark
  // via localStorage for the rest of the recording.

  // 1. Landing in light, then flip to dark via the navbar toggle
  await page.goto(BASE);
  await sleep(3200);
  await page.locator('button[aria-label="Toggle theme"]').click();
  await sleep(2200);
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, 700);
    await sleep(800);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await sleep(1300);

  // 2. Phone OTP login (dark)
  await login(page);
  await sleep(1800);

  // 3. Search: cards, then the mobile map toggle
  await page.goto(`${BASE}/search?from=Saida&to=Beirut`);
  await sleep(2800);
  await page.getByRole("button", { name: /Map/ }).first().click();
  await sleep(2300);
  await page.mouse.wheel(0, 500);
  await sleep(1300);

  // 4. Ride detail + booking via the bottom sheet
  await nonRamiRideCard(page).click();
  await page.waitForURL("**/rides/**");
  await sleep(2400);
  await page.mouse.wheel(0, 600);
  await sleep(1300);
  await page.locator('button[aria-label^="Seat"]:not([disabled])').first().click();
  await sleep(1000);
  await page.getByRole("button", { name: /Book now|Request to book/ }).click();
  await sleep(2600); // let the bottom-sheet spring fully settle
  for (let i = 0; i < 3; i++) {
    // force: framer-motion springs keep micro-animating transforms, which
    // makes Playwright's stability hit-test flaky on the sheet buttons
    await page.getByRole("button", { name: "Next", exact: true }).click({ force: true });
    await sleep(1100);
  }
  await page.getByRole("button", { name: /Confirm booking/ }).click({ force: true });
  await sleep(3800);
  await page.getByRole("button", { name: /Close/ }).click({ force: true });
  await sleep(800);

  // 5. Chat with quick template
  await page.goto(`${BASE}/messages`);
  await sleep(1500);
  await page.locator("aside button").first().click();
  await sleep(1500);
  await page.getByRole("button", { name: "At the pickup point", exact: true }).click();
  await sleep(2000);

  // 6. Finale: landing with bottom nav
  await page.goto(BASE);
  await sleep(3000);

  const video = page.video();
  await ctx.close();
  await copyFile(await video.path(), path.join(OUT, "demo-mobile.webm"));
  console.log("  🎬 demo-mobile.webm");
}

await browser.close();
console.log("Done.");
