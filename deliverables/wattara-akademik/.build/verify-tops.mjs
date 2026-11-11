import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/kos/disaggregation?**',route=>route.fulfill({json:{metadata:{totalEnergyKwh:0.04,totalEnergyMeasuredKwh:0.05,estimatedCostIdr:72,reconstructionAccuracyPct:80},points:[{label:'07:00',actualPower:42,usageKwh:0.01,durationHours:1/60,powers:{kipas_angin:40}},{label:'07:01',actualPower:50,usageKwh:0.01,durationHours:1/60,powers:{kipas_angin:42}}],applianceBreakdown:[]}}));
 await page.route('**/api/kos/dates',route=>route.fulfill({json:{dates:['2026-11-09']}}));
 await page.route('**/api/kos/realtime',route=>route.fulfill({json:{status:'ONLINE',timestamp:new Date().toISOString(),telemetry:{powerWatt:42,apparentPowerVA:44,voltageVolt:220,currentAmpere:0.2,powerFactor:0.95,frequencyHz:50,reactivePowerVAR:13},estimatedAppliances:[]}}));
 await page.goto('http://localhost:3002/power-alin-regression-test');await page.waitForTimeout(6000);console.log('diagnostic',errors,await page.locator('.apexcharts-canvas').count(),(await page.locator('body').innerText()).slice(-600));
 assert.ok(await page.locator('.apexcharts-canvas').count()>=3,'History charts render');
 for(const name of ['Realtime','Teori KaTeX','Audit Log Mentah','Riwayat & ALIN']){
 await page.getByRole('button',{name,exact:true}).click();await page.waitForTimeout(1200);
 }
 assert.deepEqual(errors,[]);console.log('PASS',width,'history 3 charts + 4 tabs, no page errors');
 await page.screenshot({path:`tops-alin-fixed-${width}.png`,fullPage:true});await page.close();
}
await browser.close();

