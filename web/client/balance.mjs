import {specs,invalidSetting} from './rules.mjs'
import {goldShape} from './coin.mjs'
import {readBook} from './workbook.mjs'
const $=id=>document.getElementById(id),fields=new Map(),groups=new Map()
let secret='',live=null,handle=null,busy=false,dirty=false,timer,watching=false,signature='',generation=0
const status=(msg,bad=false)=>{$('status').textContent=msg;$('status').className=bad?'bad':''}
const problem=e=>status(e.message||'操作失败，请重新连接。',true)
const canWatch=typeof window.showOpenFilePicker==='function'&&window.isSecureContext
const errors={denied:'管理码不正确。请检查 C5。',invalid:'数值超出范围，请检查表格。',conflict:'其他页面已更新。请刷新本页，核对数值后再编辑。',server:'无法连接游戏，请稍后重试。'}
async function request(op,extra={}){
  const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...extra}),signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error(errors.server)
  const data=await r.json()
  if(data.error)throw Object.assign(Error(errors[data.error]||errors.server),{kind:data.error})
  return data
}
function controls(){
  $('login').hidden=$('intro').hidden=!!secret
  $('link').hidden=!canWatch||!!handle
  $('upload').hidden=!!handle
  $('stop').hidden=!handle
  $('lock').hidden=!secret
  for(const el of fields.values())el.readOnly=!secret||!!handle
}
function sync(data,fill=true){
  if(live&&data.version<live.version)return
  live=data;$('version').textContent='Live · v'+live.version
  if(fill)for(const [id,el] of fields)el.value=live.values[id]
}
function validate(values){
  const id=invalidSetting(values)
  if(!id)return
  const s=specs.find(o=>o.id===id)
  if(id==='lootLow'&&values.lootLow>values.lootHigh)throw Error('探索最低值不能高于最高值。')
  throw Error(s?s.label+' · '+s.min+' – '+s.max+(s.integer?'，只填整数':''):'请检查表格格式。')
}
function disconnect(){
  handle=null;generation++;signature='';controls()
}
async function save(values,source){
  validate(values)
  if(!live||!secret||busy)throw Error('同步中，请稍后重试。')
  busy=true
  const gen=generation
  try{
    if(specs.some(s=>values[s.id]!==live.values[s.id])){
      status('正在同步 · Saving…')
      const data=await request('tune',{values,version:live.version,secret})
      if(gen!==generation)return
      sync(data,source)
    }
    status((source&&handle?'Excel 已连接，保存后自动同步':'已同步 · Saved')+'　'+new Date().toLocaleTimeString())
  }catch(e){
    if(e.kind==='conflict'||e.kind==='denied'){secret='';disconnect()}
    throw e
  }finally{busy=false}
}
async function edit(){
  clearTimeout(timer)
  if(!secret||handle||!dirty)return
  if(busy){timer=setTimeout(edit,300);return}
  const values=Object.fromEntries(Array.from(fields,([id,el])=>[id,el.valueAsNumber]))
  dirty=false
  try{await save(values,false)}catch(e){dirty=true;problem(e)}
}
for(const s of specs){
  if(!groups.has(s.group)){
    const row=$('grid').insertRow(),th=document.createElement('th')
    th.className='section';th.colSpan=4;th.textContent=s.group;row.append(th)
    groups.set(s.group,row);$('group').add(new Option(s.group,s.group))
  }
  const row=$('grid').insertRow()
  const name=row.insertCell()
  name.textContent=s.label
  const id=document.createElement('small')
  id.textContent=s.id;name.append(id)
  const input=document.createElement('input')
  Object.assign(input,{type:'number',inputMode:s.integer?'numeric':'decimal',min:s.min,max:s.max,step:s.integer?'1':'any',required:true,readOnly:true})
  input.setAttribute('aria-label',s.label)
  row.insertCell().append(input)
  row.insertCell().textContent=s.min+'–'+s.max+' '+s.unit
  row.insertCell().textContent=s.initial
  fields.set(s.id,input)
  input.oninput=()=>{dirty=true;status('等待同步…');clearTimeout(timer);timer=setTimeout(edit,850)}
  input.onchange=edit
  input.onkeydown=e=>{if(e.key==='Enter')input.blur()}
}
function filter(){
  const q=$('filter').value.toLowerCase().trim()
  for(const row of groups.values())row.hidden=true
  for(const s of specs){
    const show=(!$('group').value||$('group').value===s.group)&&(s.label+s.id+s.group).toLowerCase().includes(q)
    fields.get(s.id).closest('tr').hidden=!show
    if(show)groups.get(s.group).hidden=false
  }
}
$('filter').oninput=$('group').onchange=filter
$('login').onsubmit=async e=>{
  e.preventDefault()
  try{
    const code=$('code').value.trim()
    const data=await request('unlock',{secret:code})
    secret=code;$('code').value='';dirty=false
    sync(data);controls();status('已解锁，修改后自动保存 · Auto-save on')
  }catch(e){problem(e)}
}
$('lock').onclick=()=>{secret='';dirty=false;disconnect();sync(live);status('已锁定 · Read only')}
$('stop').onclick=()=>{disconnect();sync(live);status('已停止连接，可直接编辑。')}
const stamp=f=>f.lastModified+'-'+f.size
async function connect(file,watch){
  try{
    if(busy||dirty)throw Error('请先完成网页上的修改。')
    const book=await readBook(file)
    validate(book.values)
    const data=await request('unlock',{secret:book.secret})
    const diff=specs.filter(s=>book.values[s.id]!==data.values[s.id])
    if(diff.length&&!confirm('Excel 与线上有 '+diff.length+' 项不同。用 Excel 数值更新所有玩家？\n'+diff.slice(0,6).map(s=>s.label+'  '+data.values[s.id]+' → '+book.values[s.id]).join('\n')))return
    sync(data);secret=book.secret;handle=watch;signature=stamp(file);controls()
    await save(book.values,true)
  }catch(e){disconnect();problem(e)}
}
$('link').onclick=async()=>{
  try{
    const [watch]=await window.showOpenFilePicker({types:[{description:'Midnight Manor',accept:{'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':['.xlsx']}}],multiple:false})
    await connect(await watch.getFile(),watch)
  }catch(e){if(e.name!=='AbortError')status('此浏览器不支持文件连接，请尝试单次导入或 C5 解锁。',true)}
}
$('upload').onclick=()=>$('file').click()
$('file').onchange=e=>{
  const file=e.target.files[0];e.target.value=''
  if(file)connect(file,null)
}
async function poll(){
  if(busy||watching||dirty)return
  const gen=generation
  watching=true
  try{
    if(handle){
      const f=await handle.getFile()
      if(stamp(f)===signature)return
      const book=await readBook(f)
      if(gen!==generation)return
      if(secret!==book.secret)throw Error('文件已更换，请重新连接。')
      await save(book.values,true)
      if(gen===generation)signature=stamp(f)
    }else if(!document.hidden){
      const data=await request('balance')
      if(!handle&&!busy&&!dirty&&gen===generation&&(!live||data.version>live.version))sync(data)
    }
  }catch(e){
    if(e.name==='NotAllowedError'){disconnect();status('文件权限已失效，请重新连接。',true)}
    else problem(e)
  }finally{watching=false}
}
if(!canWatch)$('intro').firstElementChild.textContent='本浏览器可用 C5 的私人管理码直接修改，也可单次导入。自动读取本地文件请用电脑 Chrome 或 Edge。'
controls();poll();setInterval(poll,1600)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()})
const ctx=$('coin').getContext('2d')
let previous=-50
function animate(ms){
  if(ms-previous>40){ctx.clearRect(0,0,128,128);goldShape(ctx,64,64,124,ms/1000);previous=ms}
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
