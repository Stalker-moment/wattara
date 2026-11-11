import fs from 'node:fs/promises';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
for(const [url,name,selector] of [['/realtime','monitor','.monitor'],['/riwayat','history','.history-table-panel'],['/raw-data','raw','.raw-viewer']]){
 await page.goto('http://localhost:3001'+url);await page.waitForTimeout(4500);
 if(name==='monitor')await page.locator('.workspace-grid').screenshot({path:'ui-monitor.png'});
 if(name==='history')await page.locator('.history-table-panel').screenshot({path:'ui-history.png'});
 if(name==='raw')await page.locator('.raw-viewer').screenshot({path:'ui-raw.png'});
}
const data=await(await page.request.get('http://localhost:3001/api/kos/disaggregation?granularity=minutely&date=2026-11-09&hour=7')).json();await fs.writeFile('sensor-hour.json',JSON.stringify(data));
console.log(JSON.stringify({points:data.points?.length,metadata:data.metadata,breakdown:data.applianceBreakdown?.map(x=>({name:x.name,energy:x.totalKwh}))}));
await browser.close();
