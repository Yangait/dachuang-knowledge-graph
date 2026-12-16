import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto("http://127.0.0.1:4176/", { waitUntil: "load" });
await page.waitForSelector('#graph-status[data-loading="false"]', { timeout: 60000 });
await page.waitForTimeout(1000);
await page.screenshot({ path: "C:/Users/30275/Desktop/大创二dsh/__t5.png" });
await browser.close();
