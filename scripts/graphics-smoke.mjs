import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await page.locator('#start').waitFor({timeout:120000});
 await page.waitForFunction(()=>!document.querySelector('#start')?.disabled,undefined,{timeout:120000});
 await page.locator('#qualitySelect').selectOption('medium');
 if(await page.locator('#mapSelect option[value="4"]').isEnabled())throw Error('Campaign final level must be locked initially');
 await page.locator('#campaignMode').selectOption('survival');
 await page.locator('#start').click();
 await page.waitForFunction(()=>document.querySelector('#menu')?.classList.contains('hidden'),undefined,{timeout:30000});
 await page.keyboard.down('w');await page.waitForTimeout(500);await page.keyboard.up('w');
 await page.keyboard.down('Space');await page.waitForTimeout(500);await page.keyboard.up('Space');
 await mkdir('test-results',{recursive:true});
 await page.screenshot({path:'test-results/ruined-city-gameplay.png'});
 const ammo=await page.locator('#ammo').innerText();if(!ammo)throw Error("Ammo HUD unavailable"); 
 await page.keyboard.press('Escape');
 if(!await page.locator('#menu').isVisible())throw Error('Pause screen did not open');
 await page.locator('#qualitySelect').selectOption('low');await page.screenshot({path:'test-results/pause.png'});
 await page.locator('#mapSelect').selectOption('2');await page.locator('#newMission').click();
 await page.waitForFunction(()=>document.querySelector('#mapName')?.textContent==='Forest Resistance');
 await page.screenshot({path:'test-results/forest-gameplay.png'});
 await page.keyboard.press('Escape');await page.locator('#mapSelect').selectOption('4');await page.locator('#newMission').click();await page.waitForFunction(()=>document.querySelector('#mapName')?.textContent==='Final Core Zone');await page.screenshot({path:'test-results/final-core.png'});
 if(errors.length)throw Error(errors.join('\n'));
 console.log('Rendered gameplay and menu smoke test passed. Ammo after fire: '+ammo);
}finally{await browser.close()}
