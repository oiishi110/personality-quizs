import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { landing } from '../cloud-functions/_lib/views.js';
const root=new URL('../',import.meta.url),files=await readdir(new URL('content/',root)),catalog={};
for(const name of files){if(!/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?\.html$/.test(name))continue;
 const slug=name.slice(0,-5),html=await readFile(new URL('content/'+name,root),'utf8');
 if(!html.includes('<html')||!html.includes('</body>'))throw Error(`Invalid HTML: ${name}`);
 const title=(html.match(/<title>([^<]*)<\/title>/i)?.[1]||slug).split(' · ')[0];catalog[slug]={title,html};}
if(!Object.keys(catalog).length)throw Error('No private quiz content. Put HTML in content/ before building; never put it in public/.');
await writeFile(new URL('cloud-functions/_lib/catalog.generated.js',root),'// SERVER ONLY — do not publish as a static asset or commit to public GitHub.\nexport default '+JSON.stringify(catalog)+';\n');
await mkdir(new URL('dist/',root),{recursive:true});
if((await readdir(new URL('dist/',root))).some(name=>name!=='index.html'))throw Error('Unexpected files in dist/: refusing to publish unreviewed static assets.');
await writeFile(new URL('dist/index.html',root),landing());
console.log(`Prepared ${Object.keys(catalog).length} server-only quiz(es); static output contains no quiz payload.`);
