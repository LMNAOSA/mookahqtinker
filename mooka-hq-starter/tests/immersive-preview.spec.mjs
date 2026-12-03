// Preview-only browser checks. From mooka-hq-starter:
// npm install --no-save --package-lock=false @playwright/test
// npx playwright install chromium webkit
// MOOKA_PREVIEW_URL=https://<preview-host>.vercel.app npx playwright test tests/immersive-preview.spec.mjs
// For protected previews, use a locally configured Playwright storage state.
// Do not commit browser state, credentials, or screenshot artifacts.
import {test,expect} from '@playwright/test';

const url=new URL(process.env.MOOKA_PREVIEW_URL||'https://mookaboyshq-m7oxvkaxv-leemike.vercel.app');
const loopback=process.env.MOOKA_LOCAL_QA==='1'&&url.origin==='http://127.0.0.1:3000';
const vercel=url.protocol==='https:'&&/^mookaboyshq-[a-z0-9]+-leemike\.vercel\.app$/.test(url.hostname)&&!url.username&&!url.password&&!url.port;
if(!loopback&&!vercel)throw new Error('Use only the explicit local QA server or unique Mooka Boys Vercel preview.');
const base=url.origin;
const storageState=process.env.MOOKA_PREVIEW_STORAGE_STATE||undefined;

test.use({storageState});

  test('matrix drawer: inspect real demo photos, return and close',async({page},testInfo)=>{
   const checkoutAttempts=[];
   await page.route('**/api/catalog/checkout',async route=>{checkoutAttempts.push(route.request().url());await route.abort()});
   await page.goto(base+'/opal-sales');
   const scene=page.locator('.heritage-scene');
   await expect(scene).toBeVisible();
   const master=page.locator('img.heritage-master');
   await expect.poll(()=>master.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
   const original=await master.evaluate(img=>img.currentSrc);
   await page.getByRole('link',{name:/Tray \d+: Matrix$/i}).click();
   const drawer=page.locator('dialog.matrix-tray-dialog');
   await expect(drawer).toBeVisible();
   await expect(scene).toHaveClass(/heritage-scene--matrix-open/);
   await expect(page).toHaveURL(base+'/opal-sales');
   await expect(drawer.getByText(/demonstration listings only/i)).toBeVisible();
   await expect(drawer.locator('.cabinet-stone')).toHaveCount(2);
   await expect.poll(()=>drawer.locator('.cabinet-stone-photo img').first().evaluate(img=>img.naturalWidth>0)).toBe(true);
   await testInfo.attach('matrix-tray',{body:await page.screenshot({animations:'disabled'}),contentType:'image/png'});
   await drawer.locator('.cabinet-stone').nth(1).click();
   const detail=drawer.locator('.cabinet-specimen-focus');
   await expect(detail).toBeVisible();
   const first=await detail.locator('.cabinet-detail-main-photo').getAttribute('src');
   await detail.getByRole('button',{name:'Next photograph'}).click();
   await expect(detail.locator('.cabinet-detail-main-photo')).not.toHaveAttribute('src',first);
   await expect(detail.getByRole('button',{name:/CLAIM THIS OPAL/i})).toBeDisabled();
   await testInfo.attach('specimen-inspection',{body:await page.screenshot({animations:'disabled'}),contentType:'image/png'});
   await detail.getByRole('button',{name:/Back to specimens/i}).click();
   await expect(drawer.locator('.cabinet-stone')).toHaveCount(2);
   await drawer.getByRole('button',{name:/Return to showroom/i}).click();
   await expect(drawer).not.toBeVisible();
   await expect(scene).not.toHaveClass(/heritage-scene--matrix-open/);
   expect(await master.evaluate(img=>img.currentSrc)).toBe(original);
   expect(checkoutAttempts).toEqual([]);
  });
  test('all trays accessible through showroom navigation',async({page})=>{
   await page.goto(base+'/opal-sales');
   for(const label of ['Crystal','Matrix','All opals','Hard Matrix','Premium']){
    await page.getByRole('button',{name:'Open showroom navigation'}).click();
    const menu=page.locator('#heritage-menu');
    await menu.getByRole('link',{name:label,exact:true}).click();
    const drawer=page.locator('dialog.matrix-tray-dialog');
    await expect(drawer).toBeVisible();
    await expect(page).toHaveURL(base+'/opal-sales');
    await drawer.getByRole('button',{name:/Return to showroom/i}).click();
    await expect(drawer).not.toBeVisible();
   }
  });
  test('unfinished showroom exhibits identify Coming soon',async({page})=>{
   await page.goto(base+'/opal-sales');
   await page.getByRole('button',{name:'Explore mining relics'}).click();
   await expect(page.locator('dialog.heritage-dialog').getByText('Coming soon')).toBeVisible();
  });
  test('navigation links use typographic labels without arrow glyphs',async({page})=>{
   for(const path of ['/','/workshop','/opal-sales','/opal-sales/collection']){
    await page.goto(base+path);
    const texts=await page.locator('a').allTextContents();
    expect(texts.join(' ')).not.toMatch(/[←→↗↘↓↑➜➝➡⟶➔❯]/);
   }
  });
  test('placeholder workshop section displays Coming soon',async({page})=>{
   await page.goto(base+'/shed');
   await expect(page.getByRole('heading',{name:'Coming soon'})).toBeVisible();
  });
  test('CB8V and CB6V: verified models, tabs, product links and return to room',async({page},testInfo)=>{
   await page.goto(base+'/workshop');
   await expect(page.locator('.room-scene')).toBeVisible();
   for(const machine of [{model:'CB8V',code:'30507'},{model:'CB6V',code:'30500V'}]){
    await page.getByRole('button',{name:'Open navigation'}).click();
    await page.locator('#room-menu').getByRole('button',{name:'Highland Park '+machine.model}).click();
    const panel=page.locator('dialog.room-inspection--machine');
    await expect(panel).toBeVisible();
    await expect(panel.locator('.machine-panel__heading h2')).toHaveText(machine.model);
    await expect(panel.getByRole('link',{name:new RegExp('Buy now: Highland Park '+machine.model+' at Flatlap Australia')})).toHaveAttribute('href',new RegExp('flatlap\\.com\\.au/'+machine.code+'/'));
    await testInfo.attach('workshop-'+machine.model,{body:await page.screenshot({animations:'disabled'}),contentType:'image/png'});
    await panel.getByRole('tab',{name:'Videos'}).click();
    await expect(panel.getByText(/Coming soon/i)).toBeVisible();
    await panel.getByRole('tab',{name:'Reviews'}).click();
    await expect(panel.getByText(/Coming soon/i)).toBeVisible();
    await panel.getByRole('tab',{name:'Opals cut'}).click();
    await expect(panel.getByText(/Coming soon/i)).toBeVisible();
    await panel.getByRole('tab',{name:'Overview'}).click();
    await expect(panel.getByText(/grinding, shaping and polishing opal/i)).toBeVisible();
    await panel.getByRole('button',{name:'Return to workshop'}).click();
    await expect(panel).not.toBeVisible();
    await expect(page).toHaveURL(base+'/workshop');
   }
  });


  // Grading panel, using the preview-only demo stones' marked test values.
  test('grading panel: assigned grades, reference scales and observed colours only',async({page})=>{
   await page.goto(base+'/stones/demo-crystal-416');
   const panel=page.locator('#grading');
   await expect(panel).toBeVisible();
   // The grades are shown once, in the facts beside the price; the panel is the reference.
   await expect(page.getByTestId('grade-body-tone')).toHaveText('N3');
   await expect(page.getByTestId('grade-brightness')).toHaveText('B4');
   await expect(page.getByTestId('grade-body-tone')).toHaveCount(1);
   await expect(page.locator('.pdp__essentials')).toContainText('Treatment');
   await expect(page.getByRole('link',{name:'Ask about this stone'})).toHaveAttribute('href',/^mailto:/);
   await expect(panel.getByText(/Test values · preview only/i)).toBeVisible();
   await expect(panel.locator('.grading__scale--tone > li')).toHaveCount(9);
   // Explainers stay closed until the "i" button is pressed.
   await expect(panel.locator('.grading__def').first()).toBeHidden();
   const bInfo=panel.getByRole('button',{name:'About the brightness scale'});
   await expect(bInfo).toHaveAttribute('aria-expanded','false');
   await bInfo.click();
   await expect(panel.getByRole('button',{name:'Hide the brightness scale'})).toHaveAttribute('aria-expanded','true');
   await expect(panel.locator('.grading__def')).toHaveCount(5);
   await expect(panel.locator('.grading__def').first()).toBeVisible();
   await expect(panel.getByText('Black opal')).toBeHidden();
   await panel.getByRole('button',{name:'About the body tone scale'}).click();
   await expect(panel.getByText('Black opal')).toBeVisible();
   await expect(panel.locator('.grading__step[aria-current] .grading__label')).toHaveText(['N3']);
   await expect(panel.locator('.grading__def[aria-current] .grading__def-grade')).toHaveText('B4');
   await expect(panel.getByRole('img',{name:/Brightness B4, Very bright/})).toBeVisible();
   await expect(panel.locator('.gauge [data-state="on"]')).toHaveCount(1);
   await expect(panel.locator('.gauge [data-state="filled"]')).toHaveCount(3);
   await expect(panel.locator('.grading__colour-name')).toHaveText(['Red','Orange','Green','Blue']);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
   await page.goto(base+'/stones/demo-matrix-600g');
   await expect(page.locator('.grading__step[aria-current] .grading__label')).toHaveText(['N2']);
   await page.getByRole('button',{name:'About the brightness scale'}).click();
   await expect(page.locator('.grading__def[aria-current] .grading__def-grade')).toHaveText('B2');
   await expect(page.locator('.grading__colour-name')).toHaveText(['Blue','Violet']);
   await expect(page.locator('.grading__description')).toHaveCount(0);
   await page.goto(base+'/stones/demo-matrix-1kg');
   await expect(page.locator('.pdp__title')).toBeVisible();
   await expect(page.locator('#grading')).toHaveCount(0);
  });
