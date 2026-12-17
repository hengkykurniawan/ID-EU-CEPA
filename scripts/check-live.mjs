import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const url=process.env.PRODUCTION_URL || 'https://hengkykurniawan.github.io/ID-EU-CEPA/';
if(!url.startsWith('https://hengkykurniawan.github.io/ID-EU-CEPA/'))throw Error('Unexpected production URL');
const browser=await chromium.launch({channel:process.env.CI?'chrome':undefined,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
await fs.mkdir('test-results',{recursive:true});
try{
  for(const [name,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
    const page=await browser.newPage({viewport});
    const errors=[];const failures=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)failures.push(`${r.status()} ${r.url()}`);});
    await page.goto(url,{waitUntil:'networkidle',timeout:60000});
    await expect(page.getByRole('heading',{name:'Indonesia–EU CEPA',exact:true})).toBeVisible();
    await expect(page.locator('.error')).toHaveCount(0);
    await expect(page.locator('tbody tr .mono').first()).toBeVisible();
    await expect(page.locator('.notice')).toHaveCount(0);
    await expect(page.getByLabel('Comparison baseline',{exact:true})).toHaveValue('applied');
    await page.screenshot({path:`test-results/live-${name}.png`,fullPage:true});
    await page.goto(url+'#tariffs');
    await page.getByLabel('Search code or commodity',{exact:true}).fill('0901');
    await expect(page.locator('tbody tr').first()).toContainText('0901');
    await page.getByLabel('Implementation year',{exact:true}).selectOption('5');
    await page.goto(url+'#origin');
    await expect(page.getByText('HS rule groups',{exact:true})).toBeVisible();
    await page.getByLabel('Search HS code or product',{exact:true}).fill('09012100');
    await expect(page.getByRole('region',{name:'Matching origin rules'})).toContainText('Production from non-originating materials of any heading');
    await page.screenshot({path:`test-results/live-origin-${name}.png`,fullPage:true});
    if(errors.length||failures.length)throw Error(JSON.stringify({name,errors,failures}));
    if(await page.evaluate(()=>document.documentElement.scrollWidth)>viewport.width+1)throw Error('Horizontal page overflow: '+name);
    console.log('Verified live app, dataset, assets, search, year filter and viewport:',name,url);
    await page.close();
  }
}finally{await browser.close();}
