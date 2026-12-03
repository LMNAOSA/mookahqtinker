// Passcode gate checks, desktop Chromium and iPhone WebKit, against a local build only.
// From mooka-hq-starter, after `npm run build`:
//   SITE_GATE=on SITE_PASSCODE=gate-qa-code npm run start -- -p 3000 &
//   SITE_GATE=on SITE_PASSCODE= npm run start -- -p 3001 &
//   GATE_QA_CODE=gate-qa-code npx playwright test -c playwright.gate.config.mjs
// The QA passcode is a throwaway value for the local server, never the real one.
import {test,expect} from '@playwright/test';

const base=process.env.GATE_BASE||'http://localhost:3000';
const unsetBase=process.env.GATE_UNSET_BASE||'http://localhost:3001';
const code=process.env.GATE_QA_CODE||'gate-qa-code';
for(const origin of [base,unsetBase]){
 const u=new URL(origin);
 if(u.hostname!=='127.0.0.1'&&u.hostname!=='localhost')throw new Error('Gate QA runs against a local server only.');
}

async function typeInto(page,text,isMobile){
 const field=page.locator('#gate-passcode');
 await expect(field).toBeEditable();
 if(isMobile)await field.tap();else await field.click();
 await page.keyboard.type(text);
 return field;
}

test('gate: the passcode field takes typing, Show reveals it, and a wrong code says so',async({page,isMobile})=>{
 await page.goto(base+'/stones');
 await expect(page).toHaveURL(/\/passcode\?next=%2Fstones$/);
 const field=await typeInto(page,'not-the-code',isMobile);
 await expect(field).toHaveValue('not-the-code');
 await expect(field).toHaveAttribute('type','password');
 await page.getByRole('button',{name:'Show'}).click();
 await expect(field).toHaveAttribute('type','text');
 await expect(field).toHaveValue('not-the-code');
 await page.getByRole('button',{name:'Enter the compound'}).click();
 await expect(page).toHaveURL(/\/passcode\?e=wrong/);
 await expect(page.locator('#gate-message')).toContainText("didn't work");
 await expect(page.locator('#gate-passcode')).toBeEditable();
});

test('gate: the right code opens the site, with phone keyboard spacing tolerated',async({page,context,isMobile})=>{
 await page.goto(base+'/stones');
 await typeInto(page,` ${code} `,isMobile);
 await page.keyboard.press('Enter');
 await expect(page).toHaveURL(base+'/stones');
 const cookies=await context.cookies();
 expect(cookies.some(c=>c.name==='mb_gate'&&c.httpOnly)).toBe(true);
 await page.goto(base+'/passcode');
 await expect(page).toHaveURL(base+'/');
});

test('gate: with no passcode set, the field still types and the page names the cause',async({page,isMobile})=>{
 await page.goto(unsetBase+'/');
 await expect(page.locator('#gate-message')).toContainText('SITE_PASSCODE');
 const field=await typeInto(page,'anything',isMobile);
 await expect(field).toHaveValue('anything');
 await expect(page.getByRole('button',{name:'Enter the compound'})).toBeEnabled();
});

// Named login (Eric). The real password is never in the repo, so CI checks the panel and a
// wrong login; the right login is checked by hand against a local build.
test('named login: /passcode/eric greets Eric, takes a username and password, and rejects a wrong one',async({page,isMobile})=>{
 await page.goto(base+'/passcode/eric');
 await expect(page.getByRole('heading',{level:1})).toHaveText('Welcome, Eric');
 const user=page.locator('#gate-username');
 if(isMobile)await user.tap();else await user.click();
 await page.keyboard.type('EricOlsen');
 const pass=page.locator('#gate-password');
 if(isMobile)await pass.tap();else await pass.click();
 await page.keyboard.type('not-the-password');
 await expect(pass).toHaveAttribute('type','password');
 await page.getByRole('button',{name:'Enter the compound'}).click();
 await expect(page).toHaveURL(/\/passcode\/eric\?e=wrong/);
 await expect(page.locator('#gate-message')).toContainText("username or password didn't work");
});

test('named login: an unknown name is a 404 and the shared gate is unchanged',async({page})=>{
 const res=await page.goto(base+'/passcode/nobody');
 expect(res.status()).toBe(404);
 await page.goto(base+'/passcode');
 await expect(page.getByRole('heading',{level:1})).toHaveText('Mooka Boys HQ');
});
