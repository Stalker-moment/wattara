import {test,expect} from '@playwright/test';
import {selectCustom} from './ui-helpers';
test('detailed minute samples use raw timestamps and distinguish unavailable logs', async({page})=>{
 await page.route('**/api/kos/disaggregation?**',route=>route.fulfill({json:{metadata:{},points:[{label:'00:00',actualPower:42,actualVoltage:220,actualCurrent:0.2,usageKwh:0.001,sampleCount:19},{label:'00:01',actualPower:43,actualVoltage:220,actualCurrent:0.2,usageKwh:0.001,sampleCount:20}]}}));
 let requests=0;
 await page.route('**/api/kos/raw-logs*',route=>{requests++;return route.fulfill({json:{points:[{createdAt:'2026-11-08T17:00:03Z',power:41,voltage:220,current:0.2,pf:0.93,frequency:50,energy:72},{createdAt:'2026-11-08T17:00:06Z',power:43,voltage:220,current:0.2,energy:72}],coverage:{oldest:'2026-11-08T17:00:03Z',newest:'2026-11-08T17:00:06Z'}}});});
 await page.goto('/raw-data');
 await selectCustom(page,'Tampilan data','detailed');
 await expect(page.locator('.raw-detailed tbody tr')).toHaveCount(2);
 await page.getByRole('button',{name:'Lihat sampel 00:00',exact:true}).click();
 await expect(page.locator('.raw-samples tbody tr')).toHaveCount(2);
 await expect(page.locator('.raw-samples time').first()).toHaveAttribute('dateTime','2026-11-08T17:00:03Z');
 await page.getByRole('button',{name:'JSON sampel',exact:true}).click();
 await expect(page.locator('.raw-samples .raw-json')).toContainText('2026-11-08T17:00:03Z');
 await page.getByRole('button',{name:'Lihat sampel 00:01',exact:true}).click();
 await expect(page.locator('.raw-samples')).toContainText('Tidak ada log menit ini dalam cakupan terbaru');
 expect(requests).toBe(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
