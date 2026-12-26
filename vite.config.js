import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {names,sourcePath,inputFor} from './src/inputs.js'

export default defineConfig(({command})=>{
 const plugins=[vue(),ui({
  router:false,colorMode:false,dts:false,autoImport:false,
  experimental:{componentDetection:true},
  ui:{colors:{primary:'amber',secondary:'cyan',neutral:'slate'}},
  icon:{clientBundle:{scan:true}}
 })]
 if(command!=='build')return {plugins}
 const source=JSON.stringify(Object.fromEntries(names.map(k=>[k,inputFor(k,JSON.parse(readFileSync('public/'+sourcePath(k),'utf8')))])))
 const id=createHash('sha256').update(source).digest('hex').slice(0,16)
 const fileName='assets/flight-'+id+'.json'
 return {
  define:{__FLIGHT_DATA__:JSON.stringify(fileName)},
  plugins:[...plugins,{name:'flight-inputs',generateBundle(){this.emitFile({type:'asset',fileName,source})}}]
 }
})
