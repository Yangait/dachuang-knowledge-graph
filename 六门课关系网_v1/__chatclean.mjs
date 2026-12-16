import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors=[]; page.on("pageerror",e=>errors.push(e.message));
await page.goto("http://localhost:4176/chat", { waitUntil:"load" });
await page.waitForTimeout(500);
await page.screenshot({path:"C:/Users/30275/Desktop/大创二dsh/__chat-clean-empty.png"});
console.log("intro", await page.locator('.intro').count(), "hint", await page.locator('.bar-hint').count());
await page.locator('textarea').fill('用一句话解释进程和线程的区别');
await page.locator('.send').click();
try { await page.waitForFunction(()=>{const b=document.querySelectorAll('.markdown'); return b.length>0 && b[b.length-1].textContent.trim().length>0}, {timeout:30000}); } catch {}
await page.screenshot({path:"C:/Users/30275/Desktop/大创二dsh/六门课关系网_v1/预览-问答.png"});
console.log("answer", (await page.locator('.markdown').last().textContent()).slice(0,40), "errors", errors);
await browser.close();
