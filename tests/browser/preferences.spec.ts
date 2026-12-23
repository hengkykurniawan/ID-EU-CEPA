import {test,expect} from '@playwright/test';
test('observed GSP CN8 data, filters, source breakdown and export',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('#preferences');
 await expect(page.getByTestId('observed-pur')).toHaveText('76.86%');
 await page.getByLabel('Search CN8 or product',{exact:true}).fill('18040000');
 await expect(page.getByTestId('observed-pur')).toHaveText('94.98%');
 await expect(page.getByRole('cell',{name:'140,696,776',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'18040000',exact:true}).click();await expect(page.getByText('Procedure and regime breakdown',{exact:false})).toBeVisible();
 await page.getByRole('combobox',{name:'Preference observation period',exact:true}).selectOption('202610');await expect(page.getByTestId('observed-pur')).toHaveText('100.00%');
 await page.getByRole('button',{name:'Reset selection',exact:true}).click();await expect(page.getByTestId('observed-pur')).toHaveText('77.88%');
 await page.getByRole('combobox',{name:'Importing market',exact:true}).selectOption('EU27_2020');await expect(page.getByTestId('observed-pur')).toHaveText('74.58%');
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Product CSV ↓',exact:true}).click();expect((await download).suggestedFilename()).toMatch(/gsp-EU27_2020-202610.*\.csv/);
 await page.getByLabel('Search CN8 or product',{exact:true}).fill('nonexistent-code');await expect(page.getByTestId('observed-pur')).toHaveText('—');
 expect(errors).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width+1);
});

test('confirmed calendar and launch claim guidance are not presented as full entry into force',async({page})=>{
 await page.goto('#tariffs');await expect(page.getByRole('option',{name:'Year 0 · 2027 · provisional application'})).toHaveCount(1);
 await page.goto('#origin');await page.getByLabel('Search HS code or product',{exact:true}).fill('09012100');
 await expect(page.getByRole('option',{name:'Importer knowledge: unavailable until 23 Dec 2027'})).toHaveAttribute('disabled','');
 await expect(page.getByText('Transition from GSP to CEPA on 1 January 2027',{exact:true})).toBeVisible();
});
