const {spawnSync}=require('node:child_process')
const fs=require('node:fs'), path=require('node:path'),os=require('node:os')
process.chdir(__dirname)
for(const part of ['views','sessions','cache/data']) fs.mkdirSync('site/storage/framework/'+part,{recursive:true})
const php=fs.existsSync('C:/xampp/php/php.exe')?'C:/xampp/php/php.exe':'php'
function run(cmd,args,cwd='.'){
  const r=spawnSync(cmd,args,{cwd,stdio:'inherit',windowsHide:true})
  if(r.error) throw r.error
  if(r.status!==0) process.exit(r.status||1)
}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bim-'))
const db=path.join(dir,'test.sqlite')
fs.writeFileSync(db,'')
Object.assign(process.env,{PHP_BIN:php,APP_ENV:'testing',APP_KEY:'base64:'+require('node:crypto').randomBytes(32).toString('base64'),DB_CONNECTION:'sqlite',DB_DATABASE:db,DB_URL:'',SESSION_DRIVER:'file',CACHE_STORE:'array',CACHE_DRIVER:'array',QUEUE_CONNECTION:'sync',APP_DEBUG:'false'})
run(php,['artisan','migrate','--quiet'],'site')
run(process.execPath,['node_modules/playwright/cli.js','test',...process.argv.slice(2)])

