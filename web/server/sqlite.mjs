import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
// A small D1 adapter for local play and deterministic tests / 本地开发与测试
export function sqlite(file=':memory:'){
  const db=new DatabaseSync(file)
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='players'").get())
    db.exec(readFileSync(new URL('../drizzle/0000_robust_princess_powerful.sql',import.meta.url),'utf8'))
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='feedback'").get())
    db.exec(readFileSync(new URL('../drizzle/0001_player_feedback.sql',import.meta.url),'utf8'))
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='tuning'").get())
    db.exec(readFileSync(new URL('../drizzle/0002_balance.sql',import.meta.url),'utf8'))
  return {prepare(sql){return {bind(...args){
    const stmt=db.prepare(sql)
    return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}
  }}},batch(list){
    db.exec('BEGIN IMMEDIATE')
    try{const results=list.map(q=>q.run());db.exec('COMMIT');return results}
    catch(e){db.exec('ROLLBACK');throw e}
  },close:()=>db.close()}
}
