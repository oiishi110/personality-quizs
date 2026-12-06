import { createHmac, createHash, timingSafeEqual, scrypt as nativeScrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { landing, loginPage, unavailable, missing } from './views.js';
const scrypt=promisify(nativeScrypt),TTL=7*24*60*60,MAX_BODY=2048;
const HASH=/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/;
const security={
 'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store, max-age=0',
 'CDN-Cache-Control':'no-store','Vary':'Cookie','Pragma':'no-cache','Expires':'0',
 'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow, noarchive',
 'Referrer-Policy':'same-origin',
 'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
};
const equal=(a,b)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
const version=h=>createHash('sha256').update(h).digest('hex').slice(0,24);
function config(env){try{const secret=env.SESSION_SECRET,hashes=JSON.parse(env.QUIZ_PASSWORDS_JSON||'{}');if(typeof secret!=='string'||secret.length<43||secret.includes('REPLACE_')||!hashes||Array.isArray(hashes)||typeof hashes!=='object')return null;return {secret,hashes}}catch{return null}}
function sign(payload,secret){return createHmac('sha256',secret).update(payload).digest('base64url')}
export function issueSession(slug,hash,secret,now){const p=Buffer.from(JSON.stringify({q:slug,v:version(hash),iat:now,exp:now+TTL})).toString('base64url');return p+'.'+sign(p,secret)}
export function checkSession(token,slug,hash,secret,now){try{if(typeof token!=='string'||token.length>1024)return false;const parts=token.split('.');if(parts.length!==2||!equal(sign(parts[0],secret),parts[1]))return false;const p=JSON.parse(Buffer.from(parts[0],'base64url'));return p.q===slug&&p.v===version(hash)&&Number.isInteger(p.iat)&&Number.isInteger(p.exp)&&p.iat<=now&&p.exp>now&&p.exp-p.iat===TTL}catch{return false}}
function cookieName(slug){return 'quiz_access_'+slug}
function cookieFor(request,slug){const name=cookieName(slug)+'=';return (request.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name))?.slice(name.length)||''}
function setCookie(slug,path,token,secure,age=TTL){return `${cookieName(slug)}=${token}; Path=${path}; Max-Age=${age}; HttpOnly; SameSite=Strict${secure?'; Secure':''}`}
function reply(body,status=200,extra={},head=false){return new Response(head?null:body,{status,headers:{...security,...extra}})}
function redirect(path,extra={}){return reply('',303,{Location:path,...extra})}
async function passwordBody(request){if(Number(request.headers.get('content-length')||0)>MAX_BODY)throw Error('size');let size=0,chunks=[];const reader=request.body?.getReader();if(!reader)return '';try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BODY){await reader.cancel();throw Error('size')}chunks.push(value)}}finally{reader.releaseLock()}return new URLSearchParams(Buffer.concat(chunks).toString('utf8')).get('password')||''}
function attachExit(html,path){const panel=`<form action="${path}logout" method="post" style="text-align:center;margin:8px 20px 24px"><button type="submit" style="font:inherit;font-size:14px;border:1px solid #ddd1bf;border-radius:10px;padding:9px 16px;background:#fffdf9;color:#6c665c;cursor:pointer">退出本测试</button></form>`;return html.replace('</body>',panel+'</body>')}
// This limiter is per process/instance; configure platform WAF for distributed production throttling.
export function createGateway(catalog,{clock=()=>Math.floor(Date.now()/1000),maxAttempts=8,windowSeconds=900}={}){
 const attempts=new Map();let activeChecks=0;
 function permitted(ip,slug,now){const key=createHash('sha256').update(ip+'|'+slug).digest('hex');if(attempts.size>=5000){for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);if(attempts.size>=5000)return false}let entry=attempts.get(key);if(!entry||entry.until<=now){entry={count:0,until:now+windowSeconds};attempts.set(key,entry)}if(entry.count>=maxAttempts)return false;entry.count++;return true}
 return async function handle(request,env={},clientIp='unknown'){
  try{
   const url=new URL(request.url),path=url.pathname,method=request.method,now=clock(),head=method==='HEAD';
   const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname),secure=url.protocol==='https:';
   if(!secure&&!local)return reply(unavailable(),400);
   if(path==='/'||path==='/index.html')return ['GET','HEAD'].includes(method)?reply(landing(),200,{},head):reply('',405,{Allow:'GET, HEAD'});
   const m=path.match(/^\/t\/([a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?)(\/|\/(login|logout))?$/);
   if(!m||!Object.hasOwn(catalog,m[1]))return reply(missing(),404,{},head);
   const slug=m[1],entry=catalog[slug],base='/t/'+slug+'/',action=m[3];
   if(!['GET','HEAD','POST'].includes(method))return reply('',405,{Allow:'GET, HEAD, POST'});
   const cfg=config(env),hash=cfg?.hashes[slug];
   if(!cfg||typeof hash!=='string'||!HASH.test(hash))return reply(unavailable(),503,{},head);
   if(method==='POST'){
    if(!['login','logout'].includes(action))return reply('',405,{Allow:'GET, HEAD'});
    if(request.headers.get('origin')!==url.origin)return reply('请从本测试页面提交。',403);
    if(action==='logout')return redirect(base,{'Set-Cookie':setCookie(slug,base,'',secure,0)});
    if(!(request.headers.get('content-type')||'').toLowerCase().startsWith('application/x-www-form-urlencoded'))return reply('',415);
    if(!permitted(clientIp,slug,now))return reply(loginPage(entry.title,base,'尝试次数较多，请稍后再试。'),429,{'Retry-After':String(windowSeconds)});
    let password;try{password=await passwordBody(request)}catch{return reply(loginPage(entry.title,base,'提交内容过长，请重新输入。'),413)}
    if(typeof password!=='string'||password.length<8||password.length>128)return reply(loginPage(entry.title,base,'密码不正确，请核对收到的访问密码。'),401);
    if(activeChecks>=4)return reply(loginPage(entry.title,base,'当前访问较多，请稍后再试。'),503,{'Retry-After':'3'});
    const [,salt,expected]=hash.split('$');let actual;activeChecks++;try{actual=Buffer.from(await scrypt(password,salt,64)).toString('hex')}finally{activeChecks--}
    if(!equal(actual,expected))return reply(loginPage(entry.title,base,'密码不正确，请核对收到的访问密码。'),401);
    attempts.delete(createHash('sha256').update(clientIp+'|'+slug).digest('hex'));
    return redirect(base,{'Set-Cookie':setCookie(slug,base,issueSession(slug,hash,cfg.secret,now),secure)});
   }
   if(action)return reply('',405,{Allow:'POST'});
   if(path!==base)return redirect(base);
   if(!checkSession(cookieFor(request,slug),slug,hash,cfg.secret,now))return reply(loginPage(entry.title,base),200,{},head);
   return reply(attachExit(entry.html,base),200,{},head);
  }catch{return reply(unavailable(),503)}
 }
}
