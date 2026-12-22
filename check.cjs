const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({channel:'chromium'});
  try {
    const page=await browser.newPage({viewport:{width:1320,height:890}});
    page.setDefaultTimeout(5000);
    await page.goto('file:///'+path.resolve(__dirname,'index.html').replaceAll('\\','/').replace(/^\//,''));
    assert.equal(await page.locator('#rows tr').count(),5);
    if(process.env.CAPTURE) await page.screenshot({path:'dashboard.png',fullPage:true});
    await page.selectOption('#filter','Overdue');
    assert.equal(await page.locator('#rows tr').count(),1);
    await page.selectOption('#filter','All tickets');
    await page.click('#assets');
    await page.fill('[name=code]','LT-888');await page.fill('[name=description]','Loaner laptop');
    await page.click('#assetForm .primary');await page.click('#inventory [data-close]');
    await page.click('#new');await page.fill('[name=subject]','Monitor not detected');
    await page.fill('[name=requester]','Alex');await page.selectOption('[name=asset]','LT-888');
    await page.click('#editor .primary');await page.reload();
    await page.fill('#search','LT-888');assert.equal(await page.locator('#rows tr').count(),1);
    await page.click('#rows button');await page.selectOption('[name=state]','Resolved');
    await page.click('#editor .primary');assert.match(await page.innerText('#error'),/owner/);
    await page.fill('[name=owner]','Sam');await page.click('#editor .primary');
    assert.match(await page.innerText('#error'),/resolution/);
    await page.fill('[name=note]','Replaced cable and confirmed display.');await page.click('#editor .primary');
    assert.match(await page.innerText('#rows'),/Met/);
    await page.click('#rows button');assert.match(await page.innerText('#history'),/Replaced cable/);
    await page.selectOption('[name=state]','Open');await page.click('#editor .primary');
    assert.match(await page.innerText('#rows'),/left/);
    console.log('PASS: overdue filter, inventory, ticket persistence, ownership, resolution, timeline, reopen');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
