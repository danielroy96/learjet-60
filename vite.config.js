import {defineConfig} from 'vite'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {names,sourcePath} from './src/inputs.js'

export default defineConfig(({command})=>{
 if(command!=='build')return {}
 const source=JSON.stringify(Object.fromEntries(names.map(k=>[k,JSON.parse(readFileSync('public/'+sourcePath(k),'utf8'))])))
 const id=createHash('sha256').update(source).digest('hex').slice(0,16)
 const fileName='assets/flight-'+id+'.json'
 return {
  define:{__FLIGHT_DATA__:JSON.stringify(fileName)},
  plugins:[{name:'flight-inputs',generateBundle(){this.emitFile({type:'asset',fileName,source})}}]
 }
})
