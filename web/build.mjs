// Emit one self-contained Worker. Client files stay readable in the repository.
import {readFileSync as read,readdirSync as files,mkdirSync,writeFileSync as write,existsSync,copyFileSync} from 'node:fs'
const assets={}
const types={html:'text/html; charset=utf-8',css:'text/css',mjs:'text/javascript',webp:'image/webp',ttf:'font/ttf',txt:'text/plain',svg:'image/svg+xml'}
for(const f of files('client')){
  const ext=f.split('.').pop()
  if(!types[ext])continue
  const bin=['ttf','webp'].includes(ext)
  assets['/'+f]=[types[ext],read('client/'+f,bin?'base64':'utf8'),bin]
}
const js=['client/rules.mjs','client/engine.mjs','server/api.mjs'].map(f=>read(f,'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
const worker=js+'\nconst assets='+JSON.stringify(assets)+'\n'+`
export default {async fetch(request,env){
  const path=new URL(request.url).pathname
  if(path==='/api')return api(request,env)
  const f=assets[path==='/'?'/index.html':path]
  if(!f)return new Response('Not found',{status:404})
  return new Response(f[2]?Uint8Array.from(atob(f[1]),ch=>ch.charCodeAt(0)):f[1],
    {headers:{'content-type':f[0],'cache-control':f[2]?'public, max-age=86400':'no-cache','x-content-type-options':'nosniff'}})
}}
`
mkdirSync('dist/server',{recursive:true})
write('dist/server/index.js',worker)
if(existsSync('.openai/hosting.json')){
  mkdirSync('dist/.openai',{recursive:true})
  copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
}
