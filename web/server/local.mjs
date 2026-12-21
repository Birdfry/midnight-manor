import {sqlite} from './sqlite.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {api} from './api.mjs'
const DB=sqlite('manor.sqlite')
const mime={html:'text/html',css:'text/css',mjs:'text/javascript',webp:'image/webp',ttf:'font/ttf',txt:'text/plain',svg:'image/svg+xml'}
const port=Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1])||4173
createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost')
    if(url.pathname==='/api'){
      let body=''
      for await(const buf of req){body+=buf;if(body.length>10000)throw Error('size')}
      const r=await api(new Request(url,{method:req.method,headers:req.headers,body:req.method==='POST'?body:undefined}),{DB,BALANCE_KEY:process.env.BALANCE_KEY,TESSER_TEST_CODE:process.env.TESSER_TEST_CODE})
      res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());return
    }
    const f=url.pathname==='/'?'index.html':url.pathname.slice(1)
    if(!/^[\w.-]+$/.test(f))throw Error('path')
    const file=await readFile(new URL('../client/'+f,import.meta.url))
    res.writeHead(200,{'Content-Type':mime[f.split('.').pop()]||'application/octet-stream','Cache-Control':'no-store'})
    res.end(file)
  }catch{res.writeHead(404);res.end()}
}).listen(port,process.env.HOST||'0.0.0.0',()=>console.log('Midnight Manor · http://localhost:'+port))
