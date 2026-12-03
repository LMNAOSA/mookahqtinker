import {defineConfig,devices} from '@playwright/test';

// Passcode gate QA. See tests/passcode-gate.spec.mjs for how to run it locally.
export default defineConfig({
 testDir:'./tests',
 testMatch:'passcode-gate.spec.mjs',
 timeout:30000,
 expect:{timeout:10000},
 retries:process.env.CI?1:0,
 workers:1,
 use:{trace:'off',screenshot:'only-on-failure'},
 projects:[
  {name:'Desktop Chromium',use:{browserName:'chromium',viewport:{width:1440,height:900}}},
  {name:'iPhone WebKit',use:{...devices['iPhone 13'],browserName:'webkit'}}
 ]
});
