import {test,expect} from '@playwright/test';
import fs from 'node:fs';
const published=JSON.parse(fs.readFileSync('public/data/observatory.json','utf8'));
const expectedTradeLines=published.trade.filter((r:{code:string})=>/^\d{8}$/.test(r.code)).length.toLocaleString('en-US');
test('all modules load, preferences and filters work without console errors',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('');await expect(page.getByRole('heading',{name:'Indonesia–EU CEPA',exact:true})).toBeVisible();
  await expect(page.getByRole('status')).not.toContainText('Loading official data');
  await expect(page.getByRole('status')).toContainText('checked against official PDFs');
  await expect(page.getByRole('status')).toContainText(expectedTradeLines);
  await page.goto('#trade');
  await page.getByLabel('EU member state',{exact:true}).selectOption('NL');
  await page.getByLabel('Trade observation year',{exact:true}).selectOption('2023');
  await page.getByLabel('Search code or commodity',{exact:true}).fill('coffee');
  await expect(page.locator('.panel tbody tr').first()).toContainText('0901');
  await page.getByLabel('Trade observation year',{exact:true}).selectOption('2024');
  await expect(page.getByText('Years with eight-digit observations for this selection:',{exact:false})).toContainText('2023');
  await page.getByRole('button',{name:'Reset filters',exact:true}).click();
  await page.getByLabel('EU member state',{exact:true}).selectOption('EU27_2020');
  for(const [route,title] of [['tariffs','Tariff explorer'],['comparison','Before vs after CEPA'],['winners','Winners and losers'],['commodities','Commodity analysis'],['sectors','Sectoral analysis'],['timeline','Liberalisation timeline'],['trade','Bilateral trade'],['weighted','Trade-weighted tariffs'],['impact','Economic impact & duty savings'],['origin','Rules of origin'],['regulation','EUDR & CBAM'],['nontariff','Non-tariff benefits'],['data','Data centre'],['methodology','Methodology & references']]){
    await page.goto('#'+route);await expect(page.locator('.page-heading h2')).toHaveText(title);
  }
  await page.goto('#tariffs');await page.getByLabel('Trade direction',{exact:true}).selectOption('EU-ID');
  await page.getByLabel('Implementation year',{exact:true}).selectOption('5');
  await page.getByLabel('Comparison baseline',{exact:true}).selectOption('gsp');
  await page.getByLabel('Search code or commodity',{exact:true}).fill('0901');
  await page.getByRole('button',{name:'Reset filters',exact:true}).click();
  await page.getByRole('button',{name:'ID',exact:true}).click();await expect(page.locator('html')).toHaveAttribute('lang','id');
  await page.getByRole('button',{name:'Gelap',exact:true}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.getByRole('button',{name:'Terang',exact:true}).click();await page.getByRole('button',{name:'EN',exact:true}).click();
  expect(errors).toEqual([]);
  const width=page.viewportSize()!.width;expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await page.goto('#dashboard');await page.screenshot({path:`test-results/${info.project.name}-dashboard.png`,fullPage:true});
});
test('validated import supports before-after, CSV and real Excel export',async({page})=>{
  await page.goto('#data');
  const fixture={schemaVersion:1,generatedAt:'2026-12-07T00:00:00Z',status:'test',rows:[{id:'EU:01012100',jurisdiction:'EU',code:'01012100',description:'Integration test fixture',classification:'CN2023',base:12,rawDuty:'12',stage:'B3',mfn:null,gsp:null,review:'parsed',page:1,source:'https://example.org/test',notes:''}],trade:[],sources:[],coverage:{EU:{observed:1,expected:null,verified:false},ID:{observed:0,expected:null,verified:false}},limitations:['Test fixture; never distributed as official data']};
  await page.getByLabel('Import research dataset (JSON)').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await expect(page.getByRole('status')).toContainText('Local research import');
  await page.goto('#comparison');await expect(page.getByRole('heading',{name:/Integration test fixture/})).toBeVisible();
  await expect(page.getByRole('cell',{name:'9',exact:true}).first()).toBeVisible();
  const csv=page.waitForEvent('download');await page.getByRole('button',{name:'CSV ↓',exact:true}).click();expect((await csv).suggestedFilename()).toMatch(/\.csv$/);
  const excel=page.waitForEvent('download');await page.getByRole('button',{name:'Excel ↓',exact:true}).click();expect((await excel).suggestedFilename()).toMatch(/\.xlsx$/);
  await page.getByLabel('Implementation year',{exact:true}).selectOption('3');await expect(page.getByRole('cell',{name:'0',exact:true}).first()).toBeVisible();
});
