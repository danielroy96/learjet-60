// Run after Pages promotes a production build. Check the document first on
// each host. Never request new immutable URLs while a prior release is active.
import {readdirSync,readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'

const origins=['https://learjet-60.pages.dev','https://learjet60.danroy.uk','https://n722bd.danroy.uk']
const read=path=>readFileSync('dist/'+path)
const files=readdirSync('dist',{recursive:true,withFileTypes:true})
 .filter(f=>f.isFile()&&f.name!=='_headers')
 .map(f=>(f.parentPath+'/'+f.name).replaceAll('\\','/').slice(5))
const token=Date.now()
async function check(origin,path,probe=false){
 const miss=path==='404.html'
 const pathname=miss?'assets/missing-'+token+'.js':path==='index.html'?'':path
 const query=probe?'?build-check='+token:''
 const res=await fetch(origin+'/'+pathname+query,{redirect:'error',signal:AbortSignal.timeout(25000)})
 const name=origin+'/'+pathname
 if(res.status!==(miss?404:200))throw Error(name+' returned '+res.status)
 const type=res.headers.get('content-type')||''
 if(!miss&&/\.js$/.test(path)&&!type.includes('javascript'))throw Error(name+' is '+type)
 if(path.endsWith('.css')&&!type.includes('text/css'))throw Error(name+' is '+type)
 if(path.startsWith('assets/')&&/immutable/.test(res.headers.get('cache-control')||''))throw Error(name+' has stale cache policy')
 const bytes=Buffer.from(await res.arrayBuffer())
 if(!isDeepStrictEqual(bytes,read(path)))throw Error(name+' differs from dist/'+path)
}
async function pool(list,n=6){
 const pending=list.slice()
 await Promise.all(Array.from({length:n},async()=>{
  while(pending.length)await check(...pending.shift())
 }))
}
const index=read('index.html').toString()
const js=index.match(/src="\.\/(assets\/index-[^"]+\.js)"/)?.[1]
if(!js||!files.includes(js))throw Error('Run npm run build first')
await pool(origins.map(o=>[o,'index.html']))
await pool(origins.flatMap(o=>files.filter(p=>p.startsWith('assets/')).map(p=>[o,p,true])))
console.log('Three matching homepages and versioned files',js)
if(!process.argv.includes('--ready')){
 await pool(origins.flatMap(o=>files.filter(p=>p!=='index.html').map(p=>[o,p])))
 console.log(files.length*origins.length+' file checks passed, including a missing script returning 404 on each host.')
}
