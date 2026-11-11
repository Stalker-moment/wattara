import {chromium} from 'playwright';
const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});const p=await b.newPage();p.on('pageerror',e=>console.log('PAGEERROR',e.stack));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,1200))});await p.goto('http://localhost:3002/dashboard/power-alin');await p.waitForTimeout(10000);console.log('URL',p.url());console.log((await p.locator('body').innerText()).slice(0,500));await b.close();

