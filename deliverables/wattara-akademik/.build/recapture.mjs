import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
await page.goto('http://localhost:3001/realtime');
await page.waitForFunction(()=>{const a=document.querySelector('.trace-stats strong');return a && /\d/.test(a.textContent)}, {timeout:25000}).catch(()=>{});
await page.locator('.trace-panel').screenshot({path:'ui-monitor.png'});
console.log((await page.locator('.trace-source').textContent()));await browser.close();
