// Ship notices for the modules that actually contributed code to the
// browser build, plus font files and the icon set bundled at compile time.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {build} from 'vite'

const packages=new Map([
 ['three','Three.js'],['lucide','Lucide and Feather'],
 ['@fontsource-variable/inter','Inter'],['@fontsource/ibm-plex-mono','IBM Plex Mono'],
 ['@fontsource/stix-two-math','STIX Two Math'],['@iconify-json/lucide','Lucide icons'],
 ['vue','Vue'],['@nuxt/ui','Nuxt UI'],['tailwindcss','Tailwind CSS']
])
const {output}=await build({base:'./',logLevel:'error',build:{write:false}})
const bundled=new Set()
for(const {modules} of output){
 for(const [file,meta] of Object.entries(modules||{})){
  if(!meta.renderedLength||!file.includes('/node_modules/'))continue
  const key=file.split('/node_modules/').at(-1)
  const name=key.split('/').slice(0,key.startsWith('@')?2:1).join('/')
  if(!packages.has(name))bundled.add(name)
 }
}
for(const name of [...bundled].sort())packages.set(name,name)
const url=path=>new URL('../'+path,import.meta.url)
const read=path=>readFileSync(url(path),'utf8')
const groups=new Map()
for(const [name,title] of packages){
 const root='node_modules/'+name+'/'
 const version=JSON.parse(read(root+'package.json')).version
 // Iconify packages the Lucide SVG data under the same upstream terms.
 const dir=name==='@iconify-json/lucide'?'node_modules/lucide/':root
 const file=readdirSync(url(dir)).find(x=>/^licen[cs]e(\.(md|txt))?$/i.test(x))
 if(!file)throw Error('Review the licence for '+name)
 const license=read(dir+file).trim().replace(/\r/g,'').replace(/[ \t]+$/gm,'')
 if(!groups.has(license))groups.set(license,[])
 groups.get(license).push((name===title?'':title+'   ·   ')+name+' '+version)
}
const body=[...groups].map(([license,names])=>names.join('\n')+'\n\n'+license).join('\n\n'+'='.repeat(72)+'\n\n')+'\n'
if(process.argv.includes('--check')){
 if(read('public/third-party-notices.txt')!==body)throw Error('Update notices with node scripts/notices.mjs')
}else writeFileSync(url('public/third-party-notices.txt'),body)
