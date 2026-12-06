import http from 'node:http';
import { Readable } from 'node:stream';
import { gateway } from './cloud-functions/_lib/gateway.js';
const port=Number(process.env.PORT||8787),host=process.env.HOST||'127.0.0.1';
const origin=process.env.PUBLIC_ORIGIN||`http://127.0.0.1:${port}`;
const parsed=new URL(origin);if(parsed.origin!==origin||(!['127.0.0.1','localhost','[::1]'].includes(parsed.hostname)&&parsed.protocol!=='https:'))throw Error('PUBLIC_ORIGIN must be an exact HTTPS origin in production');
const server=http.createServer(async(req,res)=>{try{
 // Reconstruct against configured origin; do not trust forwarded host/protocol headers.
 const url=new URL(req.url,origin);if(url.origin!==origin){res.writeHead(400);res.end();return}
 const controller=new AbortController();req.on('aborted',()=>controller.abort());
 const request=new Request(url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:Readable.toWeb(req),duplex:'half',signal:controller.signal});
 const response=await gateway(request,process.env,req.socket.remoteAddress||'unknown');
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
}catch{res.writeHead(503,{'Cache-Control':'no-store'});res.end('Service unavailable')}});
server.requestTimeout=15000;server.headersTimeout=10000;server.maxHeadersCount=40;
server.listen(port,host,()=>console.log(`Preview: ${origin}/t/luoxiaohei/`));
