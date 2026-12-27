import {defineConfig} from 'playwright/test'
export default defineConfig({
  testDir:'./tests',workers:1,timeout:45000,
  reporter:[['list'],['html',{open:'never'}]],
  use:{baseURL:'http://127.0.0.1:18974',channel:'msedge',locale:'ru-RU',
    trace:'retain-on-failure',screenshot:'only-on-failure'},
  webServer:{command:'"'+process.env.PHP_BIN+'" -S 127.0.0.1:18974 -t public',
    cwd:'./site',url:'http://127.0.0.1:18974/orders',reuseExistingServer:false,stderr:'ignore'}
})

