import {specs,invalidSetting} from './rules.mjs'
// Read only the two XML parts used by the template. No workbook, macro,
// external link or formula is executed or uploaded. 只在本机解析两段 XML。
const error=()=>{throw Error('请选择原版 .xlsx 文件，保留 C5、D 列和 H 列。')}
export async function xmlParts(file){
  if(!file.size||file.size>5e6)error()
  const buf=await file.arrayBuffer(),v=new DataView(buf),decoder=new TextDecoder()
  const u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true)
  let end=buf.byteLength-22
  while(end>=0&&end>=buf.byteLength-65557&&u32(end)!==0x06054b50)end--
  if(end<0||end<buf.byteLength-65557||u16(end+10)>400)error()
  const parts={}
  let pos=u32(end+16)
  for(let i=0;i<u16(end+10);i++){
    if(u32(pos)!==0x02014b50)error()
    const len=u16(pos+28),method=u16(pos+10),size=u32(pos+20),raw=u32(pos+24),off=u32(pos+42)
    const name=decoder.decode(new Uint8Array(buf,pos+46,len))
    pos+=46+len+u16(pos+30)+u16(pos+32)
    const key=name==='xl/sharedStrings.xml'?'strings':name==='xl/worksheets/sheet1.xml'?'sheet':''
    if(!key)continue
    if(parts[key]||raw>2e6||![0,8].includes(method)||u32(off)!==0x04034b50)error()
    const start=off+30+u16(off+26)+u16(off+28)
    let stream=new Blob([new Uint8Array(buf,start,size)]).stream()
    if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
    const reader=stream.getReader(),out=new Uint8Array(raw)
    let n=0
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      if(n+value.length>raw){await reader.cancel();error()}
      out.set(value,n);n+=value.length
    }
    if(n!==raw)error()
    parts[key]=decoder.decode(out)
    if(/<!DOCTYPE/i.test(parts[key]))error()
  }
  if(!parts.sheet)error()
  return parts
}
const tags=(el,name)=>Array.from(el.getElementsByTagNameNS('*',name))
const parse=text=>{
  const doc=new DOMParser().parseFromString(text,'application/xml')
  if(tags(doc,'parsererror').length)error()
  return doc
}
const plain=el=>tags(el,'t').map(t=>t.textContent).join('')
export async function readBook(file){
  const {sheet,strings}=await xmlParts(file)
  const shared=strings?tags(parse(strings),'si').map(plain):[]
  const cells=new Map()
  for(const c of tags(parse(sheet),'c')){
    const ref=c.getAttribute('r')
    if(!/^(C5|[DH]\d+)$/.test(ref))continue
    const type=c.getAttribute('t')||'n',v=tags(c,'v')[0]?.textContent
    const value=type==='s'?shared[Number(v)]:type==='inlineStr'?plain(c):v
    if(tags(c,'f').length)throw Error('请直接填写数字，移除公式 · '+ref)
    cells.set(ref,{value,type})
  }
  const values={}
  for(const [ref,cell] of cells){
    if(ref[0]!=='H'||!specs.some(s=>s.id===cell.value))continue
    const id=cell.value,num='D'+ref.slice(1),d=cells.get(num)
    if(Object.hasOwn(values,id)||d?.type!=='n'||!d.value?.trim())throw Error('请检查数值 · '+num)
    values[id]=Number(d.value)
  }
  const secret=cells.get('C5')?.value?.trim()
  if(!secret||invalidSetting(values)==='format')error()
  return {secret,values}
}
