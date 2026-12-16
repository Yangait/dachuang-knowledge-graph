import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors=[]; page.on("pageerror",e=>errors.push(e.message));
await page.goto("http://127.0.0.1:4176/", { waitUntil:"load" });
await page.waitForSelector('#graph-status[data-loading="false"]', {timeout:60000});
await page.getByRole('tab', {name:'专题', exact:true}).click();
const tabs=await page.locator('[data-theme-scope]').evaluateAll(els=>els.map(e=>e.getAttribute('data-theme-scope')));
console.log("themes",tabs.length,tabs);
for (const [id,file] of [["software_cloud","__topic-cloud.png"],["math_physics","__topic-math.png"]]) {
  await page.locator(`[data-theme-scope="${id}"]`).click();
  await page.waitForSelector('#graph-status[data-loading="false"]');
  await page.waitForTimeout(1200);
  await page.screenshot({path:`C:/Users/30275/Desktop/大创二dsh/${file}`});
  console.log(id,await page.locator('#graph-status').getAttribute('data-nodes'),await page.locator('#graph-status').getAttribute('data-relations'));
}
console.log("errors",errors);
await browser.close();
