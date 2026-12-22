// Ship the package notices alongside the browser assets. Run after a dependency update.
import {readFileSync,writeFileSync} from 'node:fs'
const packages=[
 ['three','Three.js'],['lucide','Lucide and Feather'],
 ['@fontsource-variable/inter','Inter'],['@fontsource/ibm-plex-mono','IBM Plex Mono']
]
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const body=packages.map(([name,title])=>{
 const root='node_modules/'+name+'/'
 const version=JSON.parse(read(root+'package.json')).version
 return title+'   ·   '+name+' '+version+'\n\n'+read(root+'LICENSE').trim().replace(/[ \t]+$/gm,'')
}).join('\n\n'+'='.repeat(72)+'\n\n')+'\n'
if(process.argv.includes('--check')){
 if(read('public/third-party-notices.txt')!==body)throw Error('Update notices with node scripts/notices.mjs')
}else writeFileSync(new URL('../public/third-party-notices.txt',import.meta.url),body)
