import {defineConfig,devices} from '@playwright/test';

export default defineConfig({
 testDir:'./tests',
 testMatch:'immersive-preview.spec.mjs',
 timeout:30000,
 expect:{timeout:10000},
 retries:process.env.CI?1:0,
 use:{trace:'retain-on-failure',screenshot:'only-on-failure'},
 projects:[
  {name:'Desktop Chromium',use:{browserName:'chromium',viewport:{width:1440,height:900}}},
  {name:'iPhone WebKit',use:{...devices['iPhone 13'],browserName:'webkit'}}
 ]
});
