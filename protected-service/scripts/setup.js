import { readFile, writeFile, access } from 'node:fs/promises';
import { scryptSync, randomBytes } from 'node:crypto';
const root=new URL('../',import.meta.url),envPath=new URL('.env.local',root);
try{await access(envPath);throw Error('Existing .env.local found. Refusing to overwrite passwords.')}catch(e){if(e.code!=='ENOENT')throw e}
const catalog=JSON.parse((await readFile(new URL('cloud-functions/_lib/catalog.generated.js',root),'utf8')).split('export default ')[1].slice(0,-2)),hashes={},deliveries=[];
for(const slug of Object.keys(catalog)){const password=randomBytes(9).toString('base64url'),salt=randomBytes(16).toString('hex');hashes[slug]='scrypt$'+salt+'$'+scryptSync(password,salt,64).toString('hex');deliveries.push(`${catalog[slug].title}\n链接路径：/t/${slug}/\n共用访问密码：${password}\n`)}
const env=`SESSION_SECRET=${randomBytes(32).toString('base64url')}\nQUIZ_PASSWORDS_JSON='${JSON.stringify(hashes)}'\n`;
await writeFile(envPath,env,{mode:0o600,flag:'wx'});
await writeFile(new URL('merchant-private.txt',root),'商家私密配置：不要上传GitHub，不要发送整份文件给顾客。\n每次发货只发送对应商品的链接与密码。当前没有已部署的公开域名，以下是路径。\n\n'+deliveries.join('\n')+'\n后台环境变量在 .env.local 中。正式托管时仅配置到服务端环境变量，不要作为静态文件上传。\n',{mode:0o600,flag:'wx'});
console.log('Generated server settings and merchant-private.txt. Passwords were not printed or committed.');
